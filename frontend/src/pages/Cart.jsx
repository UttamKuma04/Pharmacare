import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  QuantityStepper,
  RxBadge,
  Skeleton,
  TrustStrip,
  formatPrice,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import usePageTitle from '../hooks/usePageTitle';

const DELIVERY_FEE = 49;
const FREE_DELIVERY_FROM = 499;

export default function Cart() {
  usePageTitle('Your cart');
  const navigate = useNavigate();
  const { cart, loading, subtotal, setQuantity, removeItem, isPending, count } = useCart();
  const { isAuthenticated } = useAuth();

  const savings = cart.items.reduce((total, item) => {
    const mrp = Number(item.product.mrp || 0);
    if (mrp <= Number(item.product.price)) return total;
    return total + (mrp - Number(item.product.price)) * item.quantity;
  }, 0);

  const delivery = subtotal >= FREE_DELIVERY_FROM || subtotal === 0 ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;
  const toFreeDelivery = Math.max(FREE_DELIVERY_FROM - subtotal, 0);
  const needsRx = cart.items.some((item) => item.product.requires_prescription);

  const goToCheckout = () => {
    navigate(isAuthenticated ? '/checkout' : '/login?next=%2Fcheckout');
  };

  if (loading) {
    return (
      <div className="container page">
        <Skeleton variant="title" />
        <div className="order-layout" style={{ marginTop: 'var(--sp-6)' }}>
          <Skeleton variant="block" height={320} />
          <Skeleton variant="block" height={260} />
        </div>
      </div>
    );
  }

  if (count === 0) {
    return (
      <div className="container page">
        <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />
        <Card>
          <EmptyState
            icon="cart"
            title="Your cart is empty"
            actions={
              <>
                <Button as="link" to="/medicines" icon="pill">
                  Browse medicines
                </Button>
                <Button as="link" to="/upload-prescription" variant="secondary" icon="upload">
                  Upload a prescription
                </Button>
              </>
            }
          >
            Add medicines and health essentials to your cart, or upload a prescription and
            we will find the matching products for you.
          </EmptyState>
        </Card>
        <div style={{ marginTop: 'var(--sp-8)' }}>
          <TrustStrip />
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />

      <div className="row row--between" style={{ marginBottom: 'var(--sp-5)' }}>
        <h1>Your cart</h1>
        <span className="text-muted">
          {count} item{count === 1 ? '' : 's'}
        </span>
      </div>

      <div className="order-layout">
        <div className="stack">
          {toFreeDelivery > 0 && (
            <Alert tone="info" icon="truck">
              Add <strong>{formatPrice(toFreeDelivery)}</strong> more to unlock free delivery.
            </Alert>
          )}

          {needsRx && (
            <Alert tone="warning" title="Prescription needed for some items" icon="file">
              A pharmacist will contact you to verify your prescription before dispatch. You
              can also{' '}
              <Link to="/upload-prescription" className="link">
                upload it now
              </Link>{' '}
              to speed things up.
            </Alert>
          )}

          <Card>
            {cart.items.map((item) => {
              const busy = isPending(`item:${item.id}`);
              return (
                <div className="cart-line" key={item.id}>
                  <Link to={`/product/${item.product.slug}`} className="cart-line__thumb">
                    {item.product.image ? (
                      <img src={item.product.image} alt={item.product.name} />
                    ) : (
                      <Icon name="pill" size={30} className="text-subtle" />
                    )}
                  </Link>

                  <div style={{ minWidth: 0 }}>
                    <Link to={`/product/${item.product.slug}`} className="cart-line__name">
                      {item.product.name}
                    </Link>
                    <div
                      className="row row--wrap text-sm text-subtle"
                      style={{ gap: 'var(--sp-2)', marginTop: 4 }}
                    >
                      <span>{formatPrice(item.product.price)} each</span>
                      {item.product.requires_prescription && <RxBadge />}
                      {!item.product.in_stock && (
                        <span className="badge badge--danger">Out of stock</span>
                      )}
                    </div>

                    <div className="cart-line__controls">
                      <QuantityStepper
                        value={item.quantity}
                        size="sm"
                        disabled={busy}
                        onChange={(next) => setQuantity(item.id, next)}
                      />
                      <button
                        type="button"
                        className="cart-line__remove"
                        onClick={() => removeItem(item.id)}
                        disabled={busy}
                      >
                        <Icon name="trash" size={14} />
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="cart-line__total">{formatPrice(item.subtotal)}</div>
                </div>
              );
            })}
          </Card>

          <div className="row row--between row--wrap">
            <Button as="link" to="/medicines" variant="ghost" icon="chevronLeft">
              Continue shopping
            </Button>
          </div>
        </div>

        <div className="order-summary">
          <Card>
            <div className="card__header">
              <h3 className="card__title">Bill summary</h3>
            </div>
            <div className="card__body">
              {/* Anchored on MRP so the discount line actually subtracts to
                  the payable amount, rather than being decorative. */}
              <div className="summary-row">
                <span>
                  {savings > 0 ? 'MRP total' : 'Item total'} ({count} item
                  {count === 1 ? '' : 's'})
                </span>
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
                block
                size="lg"
                className="mt-4"
                style={{ marginTop: 'var(--sp-5)' }}
                onClick={goToCheckout}
                iconAfter="chevronRight"
              >
                Proceed to checkout
              </Button>

              {!isAuthenticated && (
                <p className="text-xs text-subtle text-center" style={{ marginTop: 'var(--sp-3)' }}>
                  You will be asked to sign in before payment.
                </p>
              )}

              {savings > 0 && (
                <div
                  className="alert alert--success"
                  style={{ marginTop: 'var(--sp-4)', fontSize: 'var(--fs-sm)' }}
                >
                  <span className="alert__icon">
                    <Icon name="percent" size={15} />
                  </span>
                  <div>
                    You are saving <strong>{formatPrice(savings)}</strong> on this order.
                  </div>
                </div>
              )}
            </div>
            <div className="card__footer">
              <div className="row text-xs text-subtle" style={{ gap: 'var(--sp-2)' }}>
                <Icon name="lock" size={14} />
                Secure checkout · Your health data stays private
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
