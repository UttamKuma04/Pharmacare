/**
 * Thin fetch wrapper around the Django JSON API.
 *
 * The SPA is served from the same origin as the API, so authentication is
 * just the session cookie. Every unsafe method needs the CSRF token Django
 * put in the `csrftoken` cookie.
 */

const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(message, { status, data } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data ?? {};
  }

  /** Field-level errors keyed by field name, as DRF returns them. */
  get fieldErrors() {
    const out = {};
    for (const [key, value] of Object.entries(this.data)) {
      if (key === 'detail') continue;
      out[key] = Array.isArray(value) ? value.join(' ') : String(value);
    }
    return out;
  }
}

function readCookie(name) {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1')}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfPrimed = false;

async function ensureCsrf() {
  if (csrfPrimed || readCookie('csrftoken')) {
    csrfPrimed = true;
    return;
  }
  await fetch(`${BASE}/csrf/`, { credentials: 'same-origin' });
  csrfPrimed = true;
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  if (unsafe) await ensureCsrf();

  const headers = { Accept: 'application/json' };
  if (unsafe) headers['X-CSRFToken'] = readCookie('csrftoken') ?? '';

  let payload = body;
  if (body != null && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: payload,
      credentials: 'same-origin',
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Network error — check your connection and try again.', {
      status: 0,
    });
  }

  if (response.status === 204) return null;

  const isJson = (response.headers.get('content-type') || '').includes(
    'application/json',
  );
  const data = isJson ? await response.json().catch(() => ({})) : {};

  if (!response.ok) {
    throw new ApiError(firstMessage(data, response.status), {
      status: response.status,
      data,
    });
  }
  return data;
}

function firstMessage(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    const first = Object.values(data).find(
      (v) => Array.isArray(v) && typeof v[0] === 'string',
    );
    if (first) return first[0];
  }
  if (status === 403) return 'You need to sign in to do that.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status >= 500) return 'Something went wrong on our side. Please retry.';
  return 'That request could not be completed.';
}

function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, value);
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export const api = {
  // catalogue
  storefront: () => request('/storefront/'),
  categories: () => request('/categories/'),
  products: (params, signal) => request(`/products/${toQuery(params)}`, { signal }),
  product: (slug) => request(`/products/${encodeURIComponent(slug)}/`),

  // auth
  me: () => request('/auth/me/'),
  updateMe: (body) => request('/auth/me/update/', { method: 'PATCH', body }),
  login: (body) => request('/auth/login/', { method: 'POST', body }),
  register: (body) => request('/auth/register/', { method: 'POST', body }),
  logout: () => request('/auth/logout/', { method: 'POST' }),
  activate: (uid, token) =>
    request(`/auth/activate/${uid}/${token}/`, { method: 'POST' }),
  resendActivation: (body) =>
    request('/auth/resend-activation/', { method: 'POST', body }),
  requestPasswordReset: (email) =>
    request('/auth/password-reset/', { method: 'POST', body: { email } }),
  confirmPasswordReset: (uid, token, password) =>
    request(`/auth/password-reset/${uid}/${token}/`, {
      method: 'POST',
      body: { password },
    }),

  // cart
  cart: () => request('/cart/'),
  addToCart: (productId, quantity = 1) =>
    request('/cart/items/', {
      method: 'POST',
      body: { product_id: productId, quantity },
    }),
  setCartQuantity: (itemId, quantity) =>
    request(`/cart/items/${itemId}/`, { method: 'PATCH', body: { quantity } }),
  removeCartItem: (itemId) =>
    request(`/cart/items/${itemId}/`, { method: 'DELETE' }),

  // orders
  orders: () => request('/orders/'),
  order: (id) => request(`/orders/${id}/`),
  checkout: (body) => request('/checkout/', { method: 'POST', body }),

  // prescriptions
  analyzePrescription: (file) => {
    const form = new FormData();
    form.append('rx_image', file);
    return request('/prescriptions/analyze/', { method: 'POST', body: form });
  },
};

/** The chatbot lives outside /api/v1 — it predates this API. */
export async function sendChatMessage({ message, language, file }) {
  await ensureCsrf();
  const isUpload = Boolean(file);

  const response = await fetch('/chatbot/api/chat/', {
    method: 'POST',
    credentials: 'same-origin',
    headers: isUpload
      ? { 'X-CSRFToken': readCookie('csrftoken') ?? '' }
      : {
          'Content-Type': 'application/json',
          'X-CSRFToken': readCookie('csrftoken') ?? '',
        },
    body: isUpload
      ? buildChatForm({ message, language, file })
      : JSON.stringify({ message, language }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || 'The assistant is unavailable right now.', {
      status: response.status,
      data,
    });
  }
  return data.response;
}

function buildChatForm({ message, language, file }) {
  const form = new FormData();
  form.append('message', message ?? '');
  form.append('language', language ?? 'en');
  form.append('file', file);
  return form;
}
