import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Skeleton,
  cx,
  formatPrice,
} from '../components/ui';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';

const NAV = [
  { to: '/account', label: 'Profile', icon: 'user', end: true },
  { to: '/account/orders', label: 'My orders', icon: 'package' },
  { to: '/account/prescriptions', label: 'Prescriptions', icon: 'file' },
  { to: '/account/addresses', label: 'Addresses', icon: 'pin' },
];

const STATUS_TONE = {
  pending: 'warning',
  processing: 'info',
  shipped: 'brand',
  delivered: 'success',
  cancelled: 'danger',
};

const TIMELINE = ['pending', 'processing', 'shipped', 'delivered'];

export default function Account() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const initials = (
    (user?.first_name?.[0] ?? '') + (user?.last_name?.[0] ?? '')
  ).toUpperCase() || user?.username?.[0]?.toUpperCase() || '?';

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <div className="container page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'My account' }]} />

      <div className="account-layout">
        <nav className="account-nav" aria-label="Account sections">
          <div className="account-nav__head">
            <span className="account-nav__avatar">{initials}</span>
            <div style={{ minWidth: 0 }}>
              <div className="account-nav__name">
                {[user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
                  user?.username}
              </div>
              <div className="account-nav__since">
                Member since{' '}
                {user?.date_joined
                  ? new Date(user.date_joined).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—'}
              </div>
            </div>
          </div>

          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cx('account-nav__item', isActive && 'is-active')}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </NavLink>
          ))}

          <button type="button" className="account-nav__item" onClick={handleLogout}>
            <Icon name="logout" size={17} />
            Sign out
          </button>
        </nav>

        <div>
          <Routes>
            <Route index element={<ProfilePanel />} />
            <Route path="orders" element={<OrdersPanel />} />
            <Route path="orders/:id" element={<OrdersPanel />} />
            <Route path="prescriptions" element={<PrescriptionsPanel />} />
            <Route path="addresses" element={<AddressesPanel />} />
            <Route path="*" element={<ProfilePanel />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- Profile -- */

function ProfilePanel() {
  usePageTitle('My profile');
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    email: user?.email ?? '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setForm({
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
    });
    setErrors({});
    setEditing(false);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated');
      setEditing(false);
      setErrors({});
    } catch (err) {
      setErrors({ ...err.fieldErrors, detail: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack-lg">
      <Card>
        <div className="card__header">
          <h2 className="card__title">Account information</h2>
          {!editing && (
            <Button variant="outline" size="sm" icon="user" onClick={() => setEditing(true)}>
              Edit details
            </Button>
          )}
        </div>
        <div className="card__body">
          {errors.detail && (
            <div style={{ marginBottom: 'var(--sp-5)' }}>
              <Alert tone="danger">{errors.detail}</Alert>
            </div>
          )}

          <form onSubmit={save}>
            <div className="checkout-grid">
              <Field label="First name" htmlFor="first_name" error={errors.first_name}>
                <Input
                  id="first_name"
                  value={form.first_name}
                  disabled={!editing}
                  invalid={Boolean(errors.first_name)}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                />
              </Field>
              <Field label="Last name" htmlFor="last_name" error={errors.last_name}>
                <Input
                  id="last_name"
                  value={form.last_name}
                  disabled={!editing}
                  invalid={Boolean(errors.last_name)}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                />
              </Field>
            </div>

            <div style={{ marginTop: 'var(--sp-4)' }}>
              <Field
                label="Email address"
                htmlFor="email"
                error={errors.email}
                hint={editing ? 'Order updates are sent to this address.' : undefined}
              >
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  disabled={!editing}
                  invalid={Boolean(errors.email)}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
            </div>

            <div style={{ marginTop: 'var(--sp-4)' }}>
              <Field label="Username" htmlFor="username" hint="Your username cannot be changed.">
                <Input id="username" value={user?.username ?? ''} disabled />
              </Field>
            </div>

            {editing && (
              <div className="row" style={{ marginTop: 'var(--sp-6)', gap: 'var(--sp-3)' }}>
                <Button type="submit" loading={saving} icon="check">
                  Save changes
                </Button>
                <Button type="button" variant="ghost" onClick={reset}>
                  Cancel
                </Button>
              </div>
            )}
          </form>
        </div>
      </Card>

      <Card>
        <div className="card__header">
          <h2 className="card__title">Security</h2>
        </div>
        <div className="card__body">
          <div className="row row--between row--wrap" style={{ gap: 'var(--sp-4)' }}>
            <div>
              <div className="fw-semibold">Password</div>
              <p className="text-sm text-muted">
                Change it through the emailed reset link for extra safety.
              </p>
            </div>
            <Button as="link" to="/forgot-password" variant="outline" icon="lock">
              Reset password
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------ Orders -- */

function OrdersPanel() {
  usePageTitle('My orders');
  const { addItem } = useCart();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .orders()
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <Alert tone="danger">{error}</Alert>;

  if (orders === null) {
    return (
      <div className="stack-lg">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} variant="block" height={190} />
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="package"
          title="No orders yet"
          actions={
            <Button as="link" to="/medicines" icon="pill">
              Start shopping
            </Button>
          }
        >
          When you place an order it will appear here with its delivery status and a
          one-tap reorder button.
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className="stack-lg">
      {orders.map((order) => {
        const stage = TIMELINE.indexOf(order.status);
        return (
          <Card key={order.id}>
            <div className="order-card__head">
              <div>
                <div className="order-card__id">Order #{order.id}</div>
                <div className="order-card__date">
                  Placed on{' '}
                  {new Date(order.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </div>
              </div>
              <div className="row" style={{ gap: 'var(--sp-4)' }}>
                <Badge tone={STATUS_TONE[order.status] ?? 'info'} pill>
                  {order.status}
                </Badge>
                <span className="fw-bold">{formatPrice(order.total_price)}</span>
              </div>
            </div>

            {order.status !== 'cancelled' && (
              <div className="timeline">
                {TIMELINE.map((step, index) => (
                  <div
                    key={step}
                    className={cx('timeline__step', index <= stage && 'timeline__step--done')}
                  >
                    <span className="timeline__dot">
                      {index <= stage ? (
                        <Icon name="check" size={13} strokeWidth={3} />
                      ) : (
                        <Icon name="clock" size={13} />
                      )}
                    </span>
                    <span className="timeline__label">{step}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="order-card__items">
              {order.items.map((item) => (
                <div className="order-card__item" key={item.id}>
                  <span style={{ minWidth: 0 }}>
                    <span className="order-card__item-qty">{item.quantity}×</span>
                    <Link to={`/product/${item.slug}`} className="link">
                      {item.name}
                    </Link>
                  </span>
                  <span className="summary-row__value">{formatPrice(item.price)}</span>
                </div>
              ))}
            </div>

            <div className="card__footer">
              <div className="row row--between row--wrap" style={{ gap: 'var(--sp-3)' }}>
                <span className="text-xs text-subtle" style={{ whiteSpace: 'pre-line' }}>
                  <strong>Delivering to:</strong> {order.shipping_address}
                </span>
                <ReorderButton order={order} onReorder={addItem} />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/** Re-add every line of a past order, reporting the result once. */
function ReorderButton({ order, onReorder }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const reorder = async () => {
    setBusy(true);
    let added = 0;
    for (const item of order.items) {
      // eslint-disable-next-line no-await-in-loop -- sequential keeps the
      // server-side cart merge deterministic and the toast count accurate.
      const ok = await onReorder(
        { id: item.product_id, name: item.name },
        item.quantity,
        { silent: true },
      );
      if (ok) added += 1;
    }
    setBusy(false);
    if (added === order.items.length) toast.success('Order added back to your cart');
    else if (added > 0) toast.info(`${added} of ${order.items.length} items added to your cart`);
  };

  return (
    <Button variant="secondary" size="sm" icon="refresh" loading={busy} onClick={reorder}>
      Reorder
    </Button>
  );
}

/* ----------------------------------------------- Prescriptions / addresses -- */

function PrescriptionsPanel() {
  usePageTitle('My prescriptions');
  return (
    <Card>
      <EmptyState
        icon="file"
        title="No prescriptions saved yet"
        actions={
          <Button as="link" to="/upload-prescription" icon="upload">
            Upload a prescription
          </Button>
        }
      >
        Upload a prescription and our reader pulls out the medicine names, then matches them
        to products you can add to your cart in one go.
      </EmptyState>
    </Card>
  );
}

function AddressesPanel() {
  usePageTitle('My addresses');
  return (
    <Card>
      <EmptyState
        icon="pin"
        title="No saved addresses"
        actions={
          <Button as="link" to="/medicines" variant="secondary">
            Browse medicines
          </Button>
        }
      >
        Addresses are captured at checkout for each order. A saved address book is on the
        way.
      </EmptyState>
    </Card>
  );
}
