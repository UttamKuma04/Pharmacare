"""JSON API backing the React single-page frontend.

Authentication is session based: the SPA is served from the same origin, so
Django's session cookie plus the CSRF cookie are all the browser needs.
"""

import base64
import json
import logging
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Count, Q
from django.middleware.csrf import get_token
from django.template.loader import render_to_string
from django.utils.encoding import force_bytes, force_str
from django.utils.html import strip_tags
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    throttle_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle

from cart.models import Cart, CartItem
from products.models import Category, Order, OrderItem, Product

from .serializers import (
    CartSerializer,
    CategorySerializer,
    CheckoutSerializer,
    LoginSerializer,
    OrderSerializer,
    ProductSerializer,
    RegisterSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)

SORT_FIELDS = {
    'newest': '-created_at',
    'price_low': 'price',
    'price_high': '-price',
    'name': 'name',
}


# --------------------------------------------------------------------------
# Session plumbing
# --------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([AllowAny])
def csrf(request):
    """Seed the csrftoken cookie before the SPA issues its first write."""
    return Response({'csrfToken': get_token(request)})


# --------------------------------------------------------------------------
# Catalogue
# --------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([AllowAny])
def category_list(request):
    categories = Category.objects.annotate(
        product_count=Count('product', filter=Q(product__active=True))
    ).order_by('name')
    return Response(CategorySerializer(categories, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def product_list(request):
    """Paginated catalogue with search, category, price and Rx filters."""
    products = Product.objects.select_related('category').filter(active=True)

    query = request.GET.get('q', '').strip()
    if query:
        products = products.filter(
            Q(name__icontains=query) | Q(description__icontains=query)
        )

    category = request.GET.get('category', '').strip()
    if category:
        products = products.filter(category__slug=category)

    min_price = _as_decimal(request.GET.get('min_price'))
    max_price = _as_decimal(request.GET.get('max_price'))
    if min_price is not None:
        products = products.filter(price__gte=min_price)
    if max_price is not None:
        products = products.filter(price__lte=max_price)

    rx = request.GET.get('rx')
    if rx == 'required':
        products = products.filter(requires_prescription=True)
    elif rx == 'otc':
        products = products.filter(requires_prescription=False)

    if request.GET.get('in_stock') == '1':
        products = products.filter(stock__gt=0)

    products = products.order_by(
        SORT_FIELDS.get(request.GET.get('sort'), '-created_at'), 'id'
    )

    try:
        page_size = min(max(int(request.GET.get('page_size', 24)), 1), 60)
    except (TypeError, ValueError):
        page_size = 24

    paginator = Paginator(products, page_size)
    page = paginator.get_page(request.GET.get('page'))

    return Response({
        'results': ProductSerializer(
            page.object_list, many=True, context={'request': request}
        ).data,
        'count': paginator.count,
        'page': page.number,
        'num_pages': paginator.num_pages,
        'has_next': page.has_next(),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def product_detail(request, slug):
    product = Product.objects.select_related('category').filter(
        slug=slug, active=True
    ).first()
    if product is None:
        return Response({'detail': 'Product not found.'},
                        status=status.HTTP_404_NOT_FOUND)

    related = Product.objects.select_related('category').filter(
        category=product.category, active=True
    ).exclude(pk=product.pk)[:6]

    ctx = {'request': request}
    return Response({
        'product': ProductSerializer(product, context=ctx).data,
        'related': ProductSerializer(related, many=True, context=ctx).data,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def storefront(request):
    """Everything the home page needs in a single round trip."""
    active = Product.objects.select_related('category').filter(active=True)
    ctx = {'request': request}

    # One product per category first, so the featured rail reads as a tour of
    # the catalogue rather than eight variants of the same thing.
    featured, seen = [], set()
    for product in active.order_by('-created_at'):
        if product.category_id not in seen:
            featured.append(product)
            seen.add(product.category_id)
        if len(featured) == 8:
            break

    categories = Category.objects.annotate(
        product_count=Count('product', filter=Q(product__active=True))
    ).order_by('name')

    return Response({
        'featured': ProductSerializer(featured, many=True, context=ctx).data,
        'deals': ProductSerializer(
            active.exclude(mrp=None).order_by('-mrp')[:8], many=True, context=ctx
        ).data,
        'newest': ProductSerializer(
            active.order_by('-created_at')[:8], many=True, context=ctx
        ).data,
        'categories': CategorySerializer(categories, many=True).data,
    })


# --------------------------------------------------------------------------
# Authentication
# --------------------------------------------------------------------------

class AuthEmailThrottle(SimpleRateThrottle):
    """Caps how often one client can make us send account emails."""

    scope = 'auth_email'

    def get_cache_key(self, request, view):
        return self.cache_format % {
            'scope': self.scope, 'ident': self.get_ident(request),
        }


@api_view(['GET'])
@permission_classes([AllowAny])
def me(request):
    if not request.user.is_authenticated:
        return Response({'user': None})
    return Response({'user': UserSerializer(request.user).data})


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_me(request):
    serializer = UserSerializer(request.user, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response({'user': serializer.data})


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    user = authenticate(
        request,
        username=serializer.validated_data['username'],
        password=serializer.validated_data['password'],
    )
    if user is None:
        # authenticate() also returns None for inactive accounts. Only someone
        # who knows the password is told that activation is what is missing.
        pending = User.objects.filter(
            username=serializer.validated_data['username']
        ).first()
        if (
            pending is not None
            and _awaiting_activation(pending)
            and pending.check_password(serializer.validated_data['password'])
        ):
            return Response(
                {
                    'detail': 'Your account is not activated yet. Open the '
                              'activation link we emailed you, or request a new one.',
                    'code': 'not_activated',
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(
            {'detail': 'Incorrect username or password.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    _merge_session_cart(request, user)
    login(request, user)
    return Response({'user': UserSerializer(user).data})


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    user = User.objects.create_user(
        username=data['username'],
        email=data['email'],
        password=data['password'],
        first_name=data['first_name'],
        last_name=data['last_name'],
        is_active=False,          # flipped on by the activation link
    )

    sent = _send_activation_email(request, user)
    return Response(
        {
            'detail': (
                'Account created. Check your inbox for the activation link.'
                if sent else
                'Account created, but the activation email could not be sent. '
                'Try sending it again in a few minutes.'
            ),
            'email_sent': sent,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def logout_view(request):
    logout(request)
    return Response({'detail': 'Signed out.'})


@api_view(['POST'])
@permission_classes([AllowAny])
def activate(request, uidb64, token):
    user = _user_from_uid(uidb64)
    if (
        user is None
        or not _awaiting_activation(user)
        or not default_token_generator.check_token(user, token)
    ):
        return Response({'detail': 'That activation link is invalid or expired.'},
                        status=status.HTTP_400_BAD_REQUEST)

    user.is_active = True
    user.save(update_fields=['is_active'])
    _merge_session_cart(request, user)
    login(request, user)
    return Response({'user': UserSerializer(user).data})


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthEmailThrottle])
def resend_activation(request):
    """Email a fresh activation link, looked up by username or link uid."""
    username = request.data.get('username')
    uid = request.data.get('uid')
    if isinstance(username, str) and username.strip():
        user = User.objects.filter(username=username.strip()).first()
    elif isinstance(uid, str) and uid:
        user = _user_from_uid(uid)
    else:
        return Response({'username': ['Enter your username.']},
                        status=status.HTTP_400_BAD_REQUEST)

    if user is not None and _awaiting_activation(user):
        if not _send_activation_email(request, user):
            return Response(
                {'detail': 'We could not send the email right now. '
                           'Please try again in a few minutes.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

    return Response({
        'detail': 'If that account still needs activating, a new link is on its way.'
    })


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthEmailThrottle])
def password_reset(request):
    email = (request.data.get('email') or '').strip()
    if not email:
        return Response({'email': ['Enter your email address.']},
                        status=status.HTTP_400_BAD_REQUEST)

    # Older accounts can share an address; each one gets its own link.
    for user in User.objects.filter(email__iexact=email, is_active=True):
        _send_mail_safely(
            subject='Reset your PharmaCare password',
            template='accounts/emails/password_reset.html',
            context={
                'user': user,
                'reset_url': request.build_absolute_uri(
                    '/reset-password/'
                    + urlsafe_base64_encode(force_bytes(user.pk))
                    + '/' + default_token_generator.make_token(user)
                ),
            },
            recipient=user.email,
        )

    # Always the same answer, so the endpoint cannot be used to discover
    # which email addresses have accounts.
    return Response(
        {'detail': 'If that email has an account, a reset link is on its way.'}
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def password_reset_confirm(request, uidb64, token):
    user = _user_from_uid(uidb64)
    if user is None or not default_token_generator.check_token(user, token):
        return Response({'detail': 'That reset link is invalid or expired.'},
                        status=status.HTTP_400_BAD_REQUEST)

    password = request.data.get('password') or ''
    try:
        validate_password(password, user)
    except DjangoValidationError as exc:
        return Response({'password': list(exc.messages)},
                        status=status.HTTP_400_BAD_REQUEST)

    user.set_password(password)
    user.save(update_fields=['password'])
    return Response({'detail': 'Password updated. You can sign in now.'})


def _awaiting_activation(user):
    """True for a new sign-up, False for an account an admin deactivated.

    Activating signs the user in, so anyone who ever got in has a last_login.
    """
    return not user.is_active and user.last_login is None


def _user_from_uid(uidb64):
    try:
        return User.objects.get(pk=force_str(urlsafe_base64_decode(uidb64)))
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None


# --------------------------------------------------------------------------
# Cart
# --------------------------------------------------------------------------

def _get_cart(request, create=True):
    """Return this visitor's cart, keyed by user when signed in else session."""
    if request.user.is_authenticated:
        cart = Cart.objects.filter(user=request.user).order_by('-id').first()
        if cart is None and create:
            cart = Cart.objects.create(user=request.user)
        return cart

    if not request.session.session_key:
        if not create:
            return None
        request.session.create()

    cart = Cart.objects.filter(
        session_key=request.session.session_key, user__isnull=True
    ).order_by('-id').first()
    if cart is None and create:
        cart = Cart.objects.create(session_key=request.session.session_key)
    return cart


def _merge_session_cart(request, user):
    """Fold an anonymous cart into the user's cart on sign-in."""
    session_key = request.session.session_key
    if not session_key:
        return

    guest = Cart.objects.filter(
        session_key=session_key, user__isnull=True
    ).order_by('-id').first()
    if guest is None:
        return

    target = (
        Cart.objects.filter(user=user).order_by('-id').first()
        or Cart.objects.create(user=user)
    )

    for item in guest.items.select_related('product'):
        existing = target.items.filter(product=item.product).first()
        if existing:
            existing.quantity += item.quantity
            existing.save(update_fields=['quantity'])
        else:
            item.cart = target
            item.save(update_fields=['cart'])

    guest.delete()


def _cart_payload(request, cart):
    return CartSerializer(cart, context={'request': request}).data


@api_view(['GET'])
@permission_classes([AllowAny])
def cart_detail(request):
    cart = _get_cart(request, create=False)
    if cart is None:
        return Response({'id': None, 'items': [], 'subtotal': '0', 'item_count': 0})
    return Response(_cart_payload(request, cart))


@api_view(['POST'])
@permission_classes([AllowAny])
def cart_add(request):
    product = Product.objects.filter(
        pk=_as_int(request.data.get('product_id')), active=True
    ).first()
    if product is None:
        return Response({'detail': 'Product not found.'},
                        status=status.HTTP_404_NOT_FOUND)

    quantity = max(_as_int(request.data.get('quantity')) or 1, 1)

    cart = _get_cart(request)
    item, created = CartItem.objects.get_or_create(
        cart=cart, product=product, defaults={'quantity': quantity}
    )
    if not created:
        item.quantity += quantity
        item.save(update_fields=['quantity'])

    return Response(_cart_payload(request, cart), status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([AllowAny])
def cart_item(request, item_id):
    cart = _get_cart(request, create=False)
    if cart is None:
        return Response({'detail': 'Cart is empty.'}, status=status.HTTP_404_NOT_FOUND)

    item = cart.items.filter(pk=item_id).first()
    if item is None:
        return Response({'detail': 'Item not in cart.'},
                        status=status.HTTP_404_NOT_FOUND)

    if request.method == 'DELETE':
        item.delete()
        return Response(_cart_payload(request, cart))

    quantity = _as_int(request.data.get('quantity'))
    if quantity is None:
        return Response({'quantity': ['Enter a whole number.']},
                        status=status.HTTP_400_BAD_REQUEST)

    if quantity <= 0:
        item.delete()
    else:
        item.quantity = quantity
        item.save(update_fields=['quantity'])

    return Response(_cart_payload(request, cart))


def _as_decimal(value):
    try:
        number = Decimal(value)
    except (TypeError, ValueError, InvalidOperation):
        return None
    return number if number.is_finite() else None


def _as_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


# --------------------------------------------------------------------------
# Orders
# --------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_list(request):
    orders = Order.objects.filter(user=request.user).prefetch_related(
        'items__product'
    ).order_by('-created_at')
    return Response(OrderSerializer(orders, many=True).data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_detail(request, order_id):
    order = Order.objects.filter(
        pk=order_id, user=request.user
    ).prefetch_related('items__product').first()
    if order is None:
        return Response({'detail': 'Order not found.'},
                        status=status.HTTP_404_NOT_FOUND)
    return Response(OrderSerializer(order).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def checkout(request):
    serializer = CheckoutSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    cart = _get_cart(request, create=False)
    items = list(cart.items.select_related('product')) if cart else []
    if not items:
        return Response({'detail': 'Your cart is empty.'},
                        status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        order = Order.objects.create(
            user=request.user,
            total_price=cart.get_total(),
            shipping_address=serializer.to_address(),
            full_name=serializer.validated_data['full_name'],
            contact_phone=serializer.validated_data['phone'],
            payment_method=serializer.validated_data['payment_method'],
        )
        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=item.product,
                quantity=item.quantity,
                price=item.product.price,
            )
            for item in items
        ])
        cart.items.all().delete()

    return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


# --------------------------------------------------------------------------
# Prescription upload
# --------------------------------------------------------------------------

RX_PROMPT = """Analyze this prescription image and extract ONLY actual pharmaceutical medicine/drug names.

IMPORTANT RULES:
- Return ONLY a valid JSON list of strings (e.g. ["Medicine A", "Medicine B"])
- ONLY include actual medicine names (like "Paracetamol", "Amoxicillin", "Metformin")
- IGNORE instructions, patient details, doctor details, dates, addresses and clinic names
- If no actual medicine names are found, return an empty list []

Do not include any other text or markdown formatting."""

NON_MEDICAL_TERMS = (
    'backtesting', 'paper trading', 'trading alerts', 'algorithmic trading',
    'buy', 'sell', 'signal', 'indicator', 'strategy', 'test', 'demo',
)


@api_view(['POST'])
@permission_classes([AllowAny])
def analyze_prescription(request):
    """Run the uploaded Rx image through the vision model and match products."""
    from Chatbot.utils import (
        NVIDIA_MODEL,
        NVIDIA_VISION_FALLBACK_MODEL,
        nvidia_chat_with_fallback,
    )

    image_file = request.FILES.get('rx_image')
    if image_file is None:
        return Response({'detail': 'Attach a prescription image.'},
                        status=status.HTTP_400_BAD_REQUEST)

    if not settings.NVIDIA_API_KEY:
        return Response(
            {'detail': 'Prescription reading is unavailable: NVIDIA_API_KEY is not set.'},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    encoded = base64.b64encode(image_file.read()).decode('utf-8')
    messages = [{
        'role': 'user',
        'content': [
            {'type': 'text', 'text': RX_PROMPT},
            {'type': 'image_url',
             'image_url': {'url': 'data:image/jpeg;base64,' + encoded}},
        ],
    }]

    try:
        raw = nvidia_chat_with_fallback(
            messages,
            primary=NVIDIA_MODEL,
            fallback=NVIDIA_VISION_FALLBACK_MODEL,
            temperature=0.1,
            max_tokens=1024,
        )
    except Exception as exc:                       # noqa: BLE001 - surfaced to the UI
        logger.exception('Prescription analysis failed')
        return Response({'detail': 'Could not read the prescription: %s' % exc},
                        status=status.HTTP_502_BAD_GATEWAY)

    medicines = _parse_medicine_list(raw)
    matched, seen = [], set()
    for name in medicines:
        for product in Product.objects.select_related('category').filter(
            name__icontains=name, active=True
        ):
            if product.pk not in seen:
                seen.add(product.pk)
                matched.append(product)

    return Response({
        'detected_medicines': medicines,
        'matched_products': ProductSerializer(
            matched, many=True, context={'request': request}
        ).data,
    })


def _parse_medicine_list(raw):
    """Coerce the model's reply into a clean list of medicine-name strings."""
    text = (raw or '').strip()
    if text.startswith('```'):
        text = text.strip('`').strip()
        if text.lower().startswith('json'):
            text = text[4:]

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        logger.error('Unparseable prescription response: %s', raw)
        return []

    if isinstance(parsed, dict):
        parsed = next((v for v in parsed.values() if isinstance(v, list)), [])
    if not isinstance(parsed, list):
        return []

    names = []
    for entry in parsed:
        # The fallback model sometimes wraps names in objects.
        if isinstance(entry, dict):
            entry = next((v for v in entry.values() if isinstance(v, str)), '')
        if not isinstance(entry, str) or len(entry) < 3:
            continue
        lowered = entry.lower()
        if any(term in lowered for term in NON_MEDICAL_TERMS):
            continue
        names.append(entry)
    return names


# --------------------------------------------------------------------------
# Email helpers
# --------------------------------------------------------------------------

def _send_activation_email(request, user):
    return _send_mail_safely(
        subject='Activate your PharmaCare account',
        template='accounts/emails/activation.html',
        context={
            'user': user,
            'activation_url': request.build_absolute_uri(
                '/activate/'
                + urlsafe_base64_encode(force_bytes(user.pk))
                + '/' + default_token_generator.make_token(user)
            ),
        },
        recipient=user.email,
    )


def _send_mail_safely(subject, template, context, recipient):
    html = render_to_string(template, context)
    try:
        send_mail(
            subject=subject,
            message=strip_tags(html),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[recipient],
            html_message=html,
            fail_silently=False,
        )
        return True
    except Exception:                               # noqa: BLE001 - email is best effort
        logger.exception('Failed to send %r to %s', subject, recipient)
        return False
