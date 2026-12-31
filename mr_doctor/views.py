"""Views owned by the project itself rather than any one app."""

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.template import TemplateDoesNotExist
from django.shortcuts import render
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie


def healthz(request):
    return JsonResponse({'status': 'ok'})


@never_cache
@ensure_csrf_cookie
def spa(request):
    """Serve the React shell for every client-side route.

    `ensure_csrf_cookie` means the very first page load already carries a
    csrftoken cookie, so the SPA can POST without a warm-up request.
    """
    try:
        return render(request, 'index.html')
    except TemplateDoesNotExist:
        return HttpResponse(_build_missing_message(), status=503,
                            content_type='text/html; charset=utf-8')


def _build_missing_message():
    """Readable guidance instead of a 500 when the bundle has not been built."""
    return (
        '<!doctype html><html><head><meta charset="utf-8">'
        '<title>Frontend not built</title>'
        '<style>body{font-family:system-ui,sans-serif;max-width:40rem;'
        'margin:4rem auto;padding:0 1.5rem;line-height:1.6;color:#1b2a35}'
        'code{background:#eef2f3;padding:.15rem .4rem;border-radius:4px}'
        'h1{font-size:1.4rem}</style></head><body>'
        '<h1>The React frontend has not been built yet</h1>'
        '<p>Django could not find <code>frontend/dist/index.html</code>. '
        'Build the bundle, then restart the server:</p>'
        '<pre><code>cd frontend\nnpm install\nnpm run build</code></pre>'
        '<p>For local development run <code>npm run dev</code> instead and open '
        'the Vite dev server, which proxies the API to this Django process.</p>'
        f'<p>Looking in: <code>{settings.FRONTEND_DIST}</code></p>'
        '</body></html>'
    )
