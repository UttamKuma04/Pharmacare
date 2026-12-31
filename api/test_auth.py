"""End-to-end tests for sign-up, activation, sign-in and password reset."""

import re
from decimal import Decimal
from unittest import mock

from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from django.test import Client, TestCase
from django.utils import timezone

from products.models import Category, Product

PASSWORD = 'Sup3rSecret!42'
SIGN_UP = {
    'username': 'newbie',
    'first_name': 'New',
    'last_name': 'Bie',
    'email': 'newbie@example.com',
    'password': PASSWORD,
}


class AuthTestCase(TestCase):
    def setUp(self):
        cache.clear()               # throttle counters live in the cache

    def post(self, path, data=None, client=None, **extra):
        return (client or self.client).post(
            f'/api/v1/auth/{path}', data or {},
            content_type='application/json', **extra,
        )

    def link(self, kind):
        """The (uid, token) pair from the most recent email."""
        return re.search(rf'/{kind}/([^/\s"]+)/([^/\s"<]+)', mail.outbox[-1].body).groups()

    def current_user(self):
        return self.client.get('/api/v1/auth/me/').json()['user']


class ActivationTests(AuthTestCase):
    def test_register_activate_then_sign_in(self):
        response = self.post('register/', SIGN_UP)
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.json()['email_sent'])
        self.assertEqual(mail.outbox[0].to, ['newbie@example.com'])

        uid, token = self.link('activate')
        self.assertEqual(self.post(f'activate/{uid}/{token}/').status_code, 200)
        self.assertEqual(self.current_user()['username'], 'newbie')

        self.post('logout/')
        self.assertIsNone(self.current_user())
        credentials = {'username': 'newbie', 'password': PASSWORD}
        self.assertEqual(self.post('login/', credentials).status_code, 200)

    def test_activation_link_works_once(self):
        self.post('register/', SIGN_UP)
        uid, token = self.link('activate')
        self.post(f'activate/{uid}/{token}/')
        self.assertEqual(
            self.post(f'activate/{uid}/{token}/', client=Client()).status_code, 400)

    def test_tampered_link_is_rejected(self):
        self.post('register/', SIGN_UP)
        uid, _ = self.link('activate')
        self.assertEqual(self.post(f'activate/{uid}/abc-123/').status_code, 400)
        self.assertEqual(self.post('activate/!!!/abc-123/').status_code, 400)
        self.assertFalse(User.objects.get().is_active)

    def test_guest_cart_survives_activation(self):
        product = Product.objects.create(
            category=Category.objects.create(name='Medicines', slug='medicines'),
            name='Paracetamol', slug='paracetamol', description='x',
            price=Decimal('40.00'), stock=10,
        )
        self.client.post('/api/v1/cart/items/', {'product_id': product.id},
                         content_type='application/json')
        self.post('register/', SIGN_UP)
        uid, token = self.link('activate')
        self.post(f'activate/{uid}/{token}/')
        self.assertEqual(self.client.get('/api/v1/cart/').json()['item_count'], 1)

    def test_mail_outage_is_reported_and_recoverable(self):
        with mock.patch('api.views.send_mail', side_effect=OSError('relay down')):
            with self.assertLogs('api.views', 'ERROR'):
                response = self.post('register/', SIGN_UP)
            self.assertEqual(response.status_code, 201)
            self.assertFalse(response.json()['email_sent'])
            with self.assertLogs('api.views', 'ERROR'):
                self.assertEqual(self.post(
                    'resend-activation/', {'username': 'newbie'}).status_code, 503)

        self.assertEqual(self.post(
            'resend-activation/', {'username': 'newbie'}).status_code, 200)
        uid, token = self.link('activate')
        self.assertEqual(self.post(f'activate/{uid}/{token}/').status_code, 200)

    def test_resend_accepts_the_uid_from_an_expired_link(self):
        self.post('register/', SIGN_UP)
        uid, _ = self.link('activate')
        self.assertEqual(self.post('resend-activation/', {'uid': uid}).status_code, 200)
        self.assertEqual(len(mail.outbox), 2)

    def test_resend_only_emails_accounts_awaiting_activation(self):
        User.objects.create_user('active', 'a@example.com', PASSWORD)
        User.objects.create_user('banned', 'b@example.com', PASSWORD,
                                 is_active=False, last_login=timezone.now())
        for username in ('active', 'banned', 'nobody'):
            response = self.post('resend-activation/', {'username': username})
            self.assertEqual(response.status_code, 200)
        self.assertEqual(mail.outbox, [])
        self.assertEqual(self.post('resend-activation/', {}).status_code, 400)
        self.assertEqual(
            self.post('resend-activation/', {'username': ['x']}).status_code, 400)

    def test_resend_is_throttled_per_client(self):
        codes = [
            self.post('resend-activation/', {'username': 'nobody'},
                      HTTP_X_FORWARDED_FOR=f'10.0.0.{n}, 203.0.113.9').status_code
            for n in range(6)
        ]
        self.assertEqual(codes, [200] * 5 + [429], 'spoofed hops must not reset it')
        self.assertEqual(
            self.post('resend-activation/', {'username': 'nobody'},
                      HTTP_X_FORWARDED_FOR='203.0.113.10').status_code, 200)


class SignInTests(AuthTestCase):
    def test_unactivated_account_is_told_why(self):
        self.post('register/', SIGN_UP)
        response = self.post('login/', {'username': 'newbie', 'password': PASSWORD})
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()['code'], 'not_activated')

    def test_wrong_password_does_not_reveal_an_unactivated_account(self):
        self.post('register/', SIGN_UP)
        response = self.post('login/', {'username': 'newbie', 'password': 'wrong'})
        self.assertEqual(response.status_code, 400)
        self.assertNotIn('code', response.json())

    def test_deactivated_account_cannot_reactivate_itself(self):
        user = User.objects.create_user('banned', 'b@example.com', PASSWORD,
                                        last_login=timezone.now())
        self.post('password-reset/', {'email': 'b@example.com'})
        uid, token = self.link('reset-password')
        user.is_active = False
        user.save()

        self.assertEqual(self.post(f'activate/{uid}/{token}/').status_code, 400)
        response = self.post('login/', {'username': 'banned', 'password': PASSWORD})
        self.assertEqual(response.status_code, 400)

    def test_csrf_token_flow(self):
        User.objects.create_user('kiran', 'k@example.com', PASSWORD)
        browser = Client(enforce_csrf_checks=True)
        browser.get('/api/v1/csrf/')
        self.post('login/', {'username': 'kiran', 'password': PASSWORD}, client=browser)
        self.assertEqual(self.post('logout/', client=browser).status_code, 403)
        token = browser.cookies['csrftoken'].value
        self.assertEqual(self.post(
            'logout/', client=browser, HTTP_X_CSRFTOKEN=token).status_code, 200)


class PasswordResetTests(AuthTestCase):
    def test_reset_then_sign_in_with_the_new_password(self):
        User.objects.create_user('kiran', 'k@example.com', PASSWORD)
        self.post('password-reset/', {'email': 'K@example.com'})
        uid, token = self.link('reset-password')
        path = f'password-reset/{uid}/{token}/'

        self.assertIn('password', self.post(path, {'password': '123'}).json())
        self.assertEqual(self.post(path, {'password': 'Br4nd-New!77'}).status_code, 200)
        self.assertEqual(self.post(path, {'password': 'Br4nd-New!78'}).status_code, 400)

        old = self.post('login/', {'username': 'kiran', 'password': PASSWORD})
        new = self.post('login/', {'username': 'kiran', 'password': 'Br4nd-New!77'})
        self.assertEqual((old.status_code, new.status_code), (400, 200))

    def test_accounts_sharing_an_address_each_get_a_link(self):
        User.objects.create_user('one', 'same@example.com', PASSWORD)
        User.objects.create_user('two', 'same@example.com', PASSWORD)
        self.post('password-reset/', {'email': 'same@example.com'})
        self.assertEqual(len(mail.outbox), 2)


class ProfileTests(AuthTestCase):
    def patch(self, data):
        return self.client.patch('/api/v1/auth/me/update/', data,
                                 content_type='application/json')

    def test_email_must_stay_unique(self):
        User.objects.create_user('other', 'taken@example.com', PASSWORD)
        self.client.force_login(User.objects.create_user('kiran', 'k@example.com', PASSWORD))

        self.assertEqual(self.patch({'email': 'Taken@example.com'}).status_code, 400)
        self.assertEqual(self.patch({'email': ''}).status_code, 400)
        self.assertEqual(self.patch(
            {'first_name': 'Kiran', 'email': 'k@example.com'}).status_code, 200)

    def test_anonymous_cannot_update(self):
        self.assertEqual(self.patch({'first_name': 'x'}).status_code, 403)


class CatalogueInputTests(TestCase):
    def test_malformed_price_filter_is_ignored(self):
        for value in ('abc', 'NaN', 'Infinity'):
            response = self.client.get(f'/api/v1/products/?min_price={value}')
            self.assertEqual(response.status_code, 200, value)
