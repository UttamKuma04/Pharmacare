from django.urls import path

from . import views

app_name = 'api'

urlpatterns = [
    # session
    path('csrf/', views.csrf, name='csrf'),

    # catalogue
    path('storefront/', views.storefront, name='storefront'),
    path('categories/', views.category_list, name='category-list'),
    path('products/', views.product_list, name='product-list'),
    path('products/<slug:slug>/', views.product_detail, name='product-detail'),

    # auth
    path('auth/me/', views.me, name='me'),
    path('auth/me/update/', views.update_me, name='me-update'),
    path('auth/login/', views.login_view, name='login'),
    path('auth/register/', views.register_view, name='register'),
    path('auth/logout/', views.logout_view, name='logout'),
    path('auth/activate/<uidb64>/<token>/', views.activate, name='activate'),
    path('auth/resend-activation/', views.resend_activation,
         name='resend-activation'),
    path('auth/password-reset/', views.password_reset, name='password-reset'),
    path('auth/password-reset/<uidb64>/<token>/',
         views.password_reset_confirm, name='password-reset-confirm'),

    # cart
    path('cart/', views.cart_detail, name='cart'),
    path('cart/items/', views.cart_add, name='cart-add'),
    path('cart/items/<int:item_id>/', views.cart_item, name='cart-item'),

    # orders
    path('orders/', views.order_list, name='order-list'),
    path('orders/<int:order_id>/', views.order_detail, name='order-detail'),
    path('checkout/', views.checkout, name='checkout'),

    # prescriptions
    path('prescriptions/analyze/', views.analyze_prescription, name='rx-analyze'),
]
