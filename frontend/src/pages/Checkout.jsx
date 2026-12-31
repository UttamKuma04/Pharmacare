import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Field,
  Input,
  ProgressSteps,
  RxBadge,
  formatPrice,
} from '../components/ui';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';

const DELIVERY_FEE = 49;
const FREE_DELIVERY_FROM = 499;

const PAYMENT_METHODS = [
  {
    value: 'cod',
    title: 'Cash on delivery',
    desc: 'Pay the courier when your order arrives',
    icon: 'wallet',
  },
  {
    value: 'upi',
    title: 'UPI',
    desc: 'Pay instantly from any UPI app',
    icon: 'phone',
  },
  {
    value: 'card',
    title: 'Credit / debit card',
    desc: 'Visa, Mastercard, RuPay and Amex',
    icon: 'wallet',
  },
];

const EMPTY_FORM = {
  full_name: '',
  phone: '',
  address_line: '',
  city: '',
  state: '',
  pincode: '',
};

export default function Checkout() {
  usePageTitle('Checkout');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, subtotal, count, loading, refresh } = useCart();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [payment, setPayment] = useState('cod');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Prefill the name from the signed-in profile once it is available.
  useEffect(() => {
    if (!user) return;
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ');
    if (name) setForm((f) => (f.full_name ? f : { ...f, full_name: name }));
  }, [user]);

  // An empty cart cannot be checked out; send people back to fill it.
  useEffect(() => {
    if (!loading && count === 0) navigate('/cart', { replace: true });
  }, [loading, count, navigate]);

  const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;
  const needsRx = cart.items.some((item) => item.product.requires_prescription);

  const savings = cart.items.reduce((sum, item) => {
    const mrp = Number(item.product.mrp || 0);
    if (mrp <= Number(item.product.price)) return sum;
    return sum + (mrp - Number(item.product.price)) * item.quantity;
  }, 0);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim()) next.full_name = 'Enter the recipient’s full name.';
    if (!/^[0-9+\-\s]{8,15}$/.test(form.phone.trim()))
      next.phone = 'Enter a valid contact number.';
    if (form.address_line.trim().length < 6)
      next.address_line = 'Enter the house number, street and area.';
    if (!form.city.trim()) next.city = 'Enter your city.';
    if (!form.state.trim()) next.state = 'Enter your state.';
    if (!/^[0-9]{6}$/.test(form.pincode.trim()))
      next.pincode = 'Enter a 6-digit pin code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (!validate()) {
      toast.error('Please correct the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await api.checkout({ ...form, payment_method: payment });
      await refresh();
      toast.success('Order placed successfully');
      navigate(`/order/${order.id}`, { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page">
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Cart', to: '/cart' }, { label: 'Checkout' }]}
      />

      <h1 style={{ marginBottom: 'var(--sp-5)' }}>Checkout</h1>
      <div style={{ marginBottom: 'var(--sp-6)', overflowX: 'auto' }}>
        <ProgressSteps steps={['Cart', 'Delivery details', 'Payment', 'Confirmation']} current={1} />
      </div>

      <form className="order-layout" onSubmit={placeOrder} noValidate>
        <div className="stack-lg">
          <Card>
            <div className="card__header">
              <h3 className="card__title">
                <span className="row" style={{ gap: 'var(--sp-2)' }}>
                  <Icon name="truck" size={18} className="text-brand" />
                  Delivery address
                </span>
              </h3>
            </div>
            <div className="card__body">
              <div className="checkout-grid">
                <Field label="Full name" htmlFor="full_name" required error={errors.full_name}>
                  <Input
                    id="full_name"
                    value={form.full_name}
                    onChange={update('full_name')}
                    invalid={Boolean(errors.full_name)}
                    autoComplete="name"
                    placeholder="e.g. Priya Sharma"
                  />
                </Field>

                <Field label="Phone number" htmlFor="phone" required error={errors.phone}>
                  <Input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={update('phone')}
                    invalid={Boolean(errors.phone)}
                    autoComplete="tel"
                    placeholder="10-digit mobile number"
                  />
                </Field>
              </div>

              <div className="checkout-grid checkout-grid--full" style={{ marginTop: 'var(--sp-4)' }}>
                <Field
                  label="Address"
                  htmlFor="address_line"
                  required
                  error={errors.address_line}
                  hint="House or flat number, building, street and locality"
                >
                  <Input
                    id="address_line"
                    value={form.address_line}
                    onChange={update('address_line')}
                    invalid={Boolean(errors.address_line)}
                    autoComplete="street-address"
                    placeholder="Flat 402, Lotus Residency, MG Road"
                  />
                </Field>
              </div>

              <div
                className="checkout-grid"
                style={{ marginTop: 'var(--sp-4)', gridTemplateColumns: '1fr 1fr 1fr' }}
              >
                <Field label="City" htmlFor="city" required error={errors.city}>
                  <Input
                    id="city"
                    value={form.city}
                    onChange={update('city')}
                    invalid={Boolean(errors.city)}
                    autoComplete="address-level2"
                  />
                </Field>
                <Field label="State" htmlFor="state" required error={errors.state}>
                  <Input
                    id="state"
                    value={form.state}
                    onChange={update('state')}
                    invalid={Boolean(errors.state)}
                    autoComplete="address-level1"
                  />
                </Field>
                <Field label="Pin code" htmlFor="pincode" required error={errors.pincode}>
                  <Input
                    id="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pincode}
                    onChange={update('pincode')}
                    invalid={Boolean(errors.pincode)}
                    autoComplete="postal-code"
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <div className="card__header">
              <h3 className="card__title">
                <span className="row" style={{ gap: 'var(--sp-2)' }}>
                  <Icon name="wallet" size={18} className="text-brand" />
                  Payment method
                </span>
              </h3>
            </div>
            <div className="card__body">
              <div className="payment-options" role="radiogroup" aria-label="Payment method">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method.value}
                    type="button"
                    role="radio"
                    className="option-tile"
                    aria-checked={payment === method.value}
                    onClick={() => setPayment(method.value)}
                  >
                    <span className="option-tile__radio" aria-hidden="true" />
                    <span style={{ flex: 1 }}>
                      <span className="option-tile__title">{method.title}</span>
                      <span className="option-tile__desc">{method.desc}</span>
                    </span>
                    <Icon name={method.icon} size={18} className="text-subtle" />
                  </button>
                ))}
              </div>

              {payment !== 'cod' && (
                <div style={{ marginTop: 'var(--sp-4)' }}>
                  <Alert tone="info" title="Payment on delivery for now">
                    Online payment is not wired to a gateway in this build — your order will be
                    recorded with {payment === 'upi' ? 'UPI' : 'card'} as the chosen method and
                    collected on delivery.
                  </Alert>
                </div>
              )}
            </div>
          </Card>

          {needsRx && (
            <Alert tone="warning" title="Prescription verification" icon="file">
              Your order contains prescription-only medicines. A pharmacist will review your
              prescription before dispatch — you can{' '}
              <Link to="/upload-prescription" className="link">
                upload it here
              </Link>
              .
            </Alert>
          )}
        </div>

        <div className="order-summary">
          <Card>
            <div className="card__header">
              <h3 className="card__title">Order summary</h3>
              <Link to="/cart" className="section__action">
                Edit
              </Link>
            </div>
            <div className="card__body">
              <div className="stack-sm" style={{ marginBottom: 'var(--sp-4)' }}>
                {cart.items.map((item) => (
                  <div className="order-card__item" key={item.id}>
                    <span style={{ minWidth: 0 }}>
                      <span className="order-card__item-qty">{item.quantity}×</span>
                      <span className="clamp-2">{item.product.name}</span>
                      {item.product.requires_prescription && (
                        <span style={{ marginLeft: 6 }}>
                          <RxBadge />
                        </span>
                      )}
                    </span>
                    <span className="summary-row__value">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <hr />

              <div className="summary-row" style={{ marginTop: 'var(--sp-3)' }}>
                <span>{savings > 0 ? 'MRP total' : 'Item total'}</span>
                <span className="summary-row__value">
                  {formatPrice(subtotal + savings)}
                </span>
              </div>
              {savings > 0 && (
                <div className="summary-row summary-row--save">
                  <span>Discount on MRP</span>
                  <span className="summary-row__value">− {formatPrice(savings)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery</span>
                <span className="summary-row__value">
                  {delivery === 0 ? (
                    <span className="text-success fw-semibold">FREE</span>
                  ) : (
                    formatPrice(delivery)
                  )}
                </span>
              </div>
              <div className="summary-row summary-row--total">
                <span>To pay</span>
                <span className="summary-row__value">{formatPrice(total)}</span>
              </div>

              <Button
                type="submit"
                block
                size="lg"
                loading={submitting}
                style={{ marginTop: 'var(--sp-5)' }}
                icon="lock"
              >
                Place order
              </Button>

              <p className="text-xs text-subtle text-center" style={{ marginTop: 'var(--sp-3)' }}>
                By placing this order you agree to our{' '}
                <Link to="/legal/terms" className="link">
                  terms of use
                </Link>
                .
              </p>
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
}
