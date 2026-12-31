from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.auth import views as auth_views
from django.urls import include, path, re_path

from .views import healthz, spa

urlpatterns = [
    path('healthz/', healthz, name='healthz'),
    path('admin/', admin.site.urls),

    # JSON API the React frontend talks to.
    path('api/v1/', include('api.urls')),

    # Chatbot endpoints (chat, TTS, transcription) used by the chat widget.
    path('chatbot/', include('Chatbot.urls')),

    # The original server-rendered UI, kept reachable while the SPA is the
    # primary experience. Mounted under /legacy/ so the SPA owns the real URLs.
    path('legacy/', include('products.urls')),
    path('legacy/cart/', include('cart.urls')),
    path('legacy/accounts/', include('accounts.urls')),
    path('legacy/accounts/password_reset/', auth_views.PasswordResetView.as_view(
        html_email_template_name='registration/password_reset_email.html'
    ), name='password_reset'),
    path('legacy/accounts/', include('django.contrib.auth.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Catch-all: anything not matched above is a client-side route, so hand the
# React shell to the browser and let the router sort it out. Must stay last.
urlpatterns += [
    re_path(r'^(?!api/|admin/|static/|media/|healthz).*$', spa, name='spa'),
]
