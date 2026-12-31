"""Tests for the JSON API the React frontend runs on."""

from decimal import Decimal

from django.contrib.auth.models import User
from django.test import TestCase

from cart.models import Cart, CartItem
from products.models import Category, Order, Product


def make_product(name='Paracetamol 500mg', price='40.00', mrp='50.00', **extra):
    category = extra.pop('category', None) or Category.objects.get_or_create(
        slug='medicines', defaults={'name': 'Medicines'}
    )[0]
    defaults = {
        'category': category,
        'description': 'A test product.',
        'price': Decimal(price),
        'mrp': Decimal(mrp) if mrp else None,
        'stock': 10,
    }
    defaults.update(extra)
    return Product.objects.create(
        name=name,
        slug=name.lower().replace(' ', '-').replace('.', ''),
        **defaults,
    )


class CatalogueApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.otc = make_product('Paracetamol 500mg', '40.00', '50.00')
        cls.rx = make_product(
            'Amoxicillin 250mg', '120.00', None, requires_prescription=True
        )
        make_product('Hidden Item', '10.00', None, active=False)

    def test_product_list_excludes_inactive(self):
        data = self.client.get('/api/v1/products/').json()
        names = {row['name'] for row in data['results']}
        self.assertEqual(data['count'], 2)
        self.assertNotIn('Hidden Item', names)

    def test_search_matches_name(self):
        data = self.client.get('/api/v1/products/?q=paracetamol').json()
        self.assertEqual(data['count'], 1)
        self.assertEqual(data['results'][0]['name'], 'Paracetamol 500mg')

    def test_rx_filter(self):
        rx_only = self.client.get('/api/v1/products/?rx=required').json()
        self.assertEqual([r['name'] for r in rx_only['results']], ['Amoxicillin 250mg'])

        otc_only = self.client.get('/api/v1/products/?rx=otc').json()
        self.assertEqual([r['name'] for r in otc_only['results']], ['Paracetamol 500mg'])

    def test_price_sort_and_range(self):
        data = self.client.get('/api/v1/products/?sort=price_low').json()
        prices = [Decimal(r['price']) for r in data['results']]
        self.assertEqual(prices, sorted(prices))

        data = self.client.get('/api/v1/products/?min_price=100').json()
        self.assertEqual(data['count'], 1)

    def test_discount_percent_derives_from_mrp(self):
        data = self.client.get(f'/api/v1/products/{self.otc.slug}/').json()
        self.assertEqual(data['product']['discount_percent'], 20)
        # No MRP means no discount badge, not a crash.
        data = self.client.get(f'/api/v1/products/{self.rx.slug}/').json()
        self.assertEqual(data['product']['discount_percent'], 0)

    def test_product_detail_404(self):
        self.assertEqual(self.client.get('/api/v1/products/nope/').status_code, 404)

    def test_storefront_payload_shape(self):
        data = self.client.get('/api/v1/storefront/').json()
        self.assertEqual(
            set(data), {'featured', 'deals', 'newest', 'categories'}
        )


class AuthApiTests(TestCase):
    def test_me_is_null_when_anonymous(self):
        self.assertIsNone(self.client.get('/api/v1/auth/me/').json()['user'])

    def test_login_and_logout(self):
        User.objects.create_user('kiran', 'kiran@example.com', 'Sup3rSecret!42')

        response = self.client.post(
            '/api/v1/auth/login/',
            {'username': 'kiran', 'password': 'Sup3rSecret!42'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user']['username'], 'kiran')
        self.assertEqual(self.client.get('/api/v1/auth/me/').json()['user']['username'], 'kiran')

        self.client.post('/api/v1/auth/logout/')
        self.assertIsNone(self.client.get('/api/v1/auth/me/').json()['user'])

    def test_login_rejects_bad_password(self):
        User.objects.create_user('kiran', 'kiran@example.com', 'Sup3rSecret!42')
        response = self.client.post(
            '/api/v1/auth/login/',
            {'username': 'kiran', 'password': 'wrong'},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)

    def test_register_creates_inactive_user(self):
        response = self.client.post(
            '/api/v1/auth/register/',
            {
                'username': 'newbie',
                'first_name': 'New',
                'last_name': 'Bie',
                'email': 'newbie@example.com',
                'password': 'Sup3rSecret!42',
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username='newbie')
        self.assertFalse(user.is_active)

    def test_register_rejects_duplicate_username(self):
        User.objects.create_user('taken', 'taken@example.com', 'Sup3rSecret!42')
        response = self.client.post(
            '/api/v1/auth/register/',
            {
                'username': 'taken',
                'first_name': 'A',
                'last_name': 'B',
                'email': 'other@example.com',
                'password': 'Sup3rSecret!42',
            },
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('username', response.json())

    def test_password_reset_does_not_leak_account_existence(self):
        known = self.client.post(
            '/api/v1/auth/password-reset/',
            {'email': 'nobody@example.com'},
            content_type='application/json',
        )
        self.assertEqual(known.status_code, 200)
        self.assertIn('If that email', known.json()['detail'])


class CartApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.product = make_product('Paracetamol 500mg', '40.00', '50.00')

    def test_guest_cart_is_session_scoped(self):
        response = self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 2},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)

        cart = self.client.get('/api/v1/cart/').json()
        self.assertEqual(cart['item_count'], 2)
        self.assertEqual(Decimal(cart['subtotal']), Decimal('80.00'))

        # A different session must not see it.
        self.assertEqual(self.client.__class__().get('/api/v1/cart/').json()['item_count'], 0)

    def test_adding_same_product_twice_accumulates(self):
        for _ in range(2):
            self.client.post(
                '/api/v1/cart/items/',
                {'product_id': self.product.id, 'quantity': 1},
                content_type='application/json',
            )
        cart = self.client.get('/api/v1/cart/').json()
        self.assertEqual(len(cart['items']), 1)
        self.assertEqual(cart['item_count'], 2)

    def test_quantity_zero_removes_the_line(self):
        self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 3},
            content_type='application/json',
        )
        item_id = self.client.get('/api/v1/cart/').json()['items'][0]['id']

        cart = self.client.patch(
            f'/api/v1/cart/items/{item_id}/',
            {'quantity': 0},
            content_type='application/json',
        ).json()
        self.assertEqual(cart['item_count'], 0)

    def test_guest_cart_merges_into_user_cart_on_login(self):
        user = User.objects.create_user('kiran', 'kiran@example.com', 'Sup3rSecret!42')
        existing = Cart.objects.create(user=user)
        CartItem.objects.create(cart=existing, product=self.product, quantity=1)

        self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 2},
            content_type='application/json',
        )
        self.client.post(
            '/api/v1/auth/login/',
            {'username': 'kiran', 'password': 'Sup3rSecret!42'},
            content_type='application/json',
        )

        cart = self.client.get('/api/v1/cart/').json()
        self.assertEqual(len(cart['items']), 1, 'the two carts should fold into one line')
        self.assertEqual(cart['item_count'], 3, 'quantities should add up')

    def test_unknown_product_is_404(self):
        response = self.client.post(
            '/api/v1/cart/items/',
            {'product_id': 999999, 'quantity': 1},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 404)


class CheckoutApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.product = make_product('Paracetamol 500mg', '40.00', '50.00')

    def setUp(self):
        User.objects.create_user('kiran', 'kiran@example.com', 'Sup3rSecret!42')
        self.client.login(username='kiran', password='Sup3rSecret!42')

    ADDRESS = {
        'full_name': 'Kiran R',
        'phone': '9876543210',
        'address_line': 'Flat 402, Lotus Residency',
        'city': 'Pune',
        'state': 'Maharashtra',
        'pincode': '411001',
        'payment_method': 'cod',
    }

    def test_checkout_creates_order_and_clears_cart(self):
        self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 2},
            content_type='application/json',
        )

        response = self.client.post(
            '/api/v1/checkout/', self.ADDRESS, content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)

        order = response.json()
        self.assertEqual(Decimal(order['total_price']), Decimal('80.00'))
        self.assertEqual(len(order['items']), 1)
        self.assertEqual(order['items'][0]['product_id'], self.product.id)
        self.assertIn('411001', order['shipping_address'])

        self.assertEqual(self.client.get('/api/v1/cart/').json()['item_count'], 0)
        self.assertEqual(Order.objects.count(), 1)

    def test_checkout_rejects_empty_cart(self):
        response = self.client.post(
            '/api/v1/checkout/', self.ADDRESS, content_type='application/json'
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_checkout_validates_address(self):
        self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 1},
            content_type='application/json',
        )
        response = self.client.post(
            '/api/v1/checkout/',
            {**self.ADDRESS, 'pincode': ''},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('pincode', response.json())

    def test_orders_are_scoped_to_their_owner(self):
        self.client.post(
            '/api/v1/cart/items/',
            {'product_id': self.product.id, 'quantity': 1},
            content_type='application/json',
        )
        order_id = self.client.post(
            '/api/v1/checkout/', self.ADDRESS, content_type='application/json'
        ).json()['id']

        User.objects.create_user('other', 'other@example.com', 'Sup3rSecret!42')
        self.client.logout()
        self.client.login(username='other', password='Sup3rSecret!42')

        self.assertEqual(self.client.get('/api/v1/orders/').json(), [])
        self.assertEqual(self.client.get(f'/api/v1/orders/{order_id}/').status_code, 404)

    def test_checkout_requires_authentication(self):
        self.client.logout()
        response = self.client.post(
            '/api/v1/checkout/', self.ADDRESS, content_type='application/json'
        )
        self.assertEqual(response.status_code, 403)


class SpaRoutingTests(TestCase):
    def test_unknown_path_falls_through_to_the_spa(self):
        """Client-side routes must not 404 on a hard refresh."""
        response = self.client.get('/some/deep/client-route')
        # 200 when the bundle is built, 503 with build instructions when not —
        # either way the catch-all handled it rather than raising a 404.
        self.assertIn(response.status_code, (200, 503))

    def test_api_paths_are_not_swallowed_by_the_catch_all(self):
        self.assertEqual(self.client.get('/api/v1/nope/').status_code, 404)
