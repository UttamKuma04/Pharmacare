import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import {
  Alert,
  Button,
  Card,
  Skeleton,
  TrustStrip,
  formatPrice,
} from '../components/ui';
import { api } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';

const PAYMENT_LABELS = {
  cod: 'Cash on delivery',
  upi: 'UPI',
  card: 'Credit / debit card',
};

export default function OrderConfirmation() {
  usePageTitle('Order confirmed');
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .order(id)
      .then(setOrder)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <div className="container container--narrow page">
        <Alert tone="danger" title="Could not load that order">
          {error}{' '}
          <Link to="/account/orders" className="link">
            See all your orders
          </Link>
          .
        </Alert>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container container--narrow page">
        <Skeleton variant="block" height={320} />
      </div>
    );
  }

  const expected = new Date(order.created_at);
  expected.setDate(expected.getDate() + 2);

  return (
    <div className="container container--narrow page">
      <div className="result-hero">
        <div className="result-hero__icon">
          <Icon name="checkCircle" size={38} strokeWidth={1.6} />
        </div>
        <h1 className="result-hero__title">Order confirmed</h1>
        <p className="result-hero__text">
          Thanks — order <strong>#{order.id}</strong> is with our pharmacy team. We will
          email you as soon as it is dispatched.
        </p>
      </div>

      <Card>
        <div className="card__header">
          <h2 className="card__title">Order summary</h2>
          <span className="badge badge--brand badge--pill">{order.status}</span>
        </div>

        <div className="card__body">
          <div className="checkout-grid" style={{ marginBottom: 'var(--sp-6)' }}>
            <div>
              <div className="filter-group__title">Delivering to</div>
              <p className="text-sm text-muted" style={{ whiteSpace: 'pre-line' }}>
                {order.shipping_address}
              </p>
            </div>
            <div>
              <div className="filter-group__title">Delivery & payment</div>
              <p className="text-sm text-muted">
                Expected by{' '}
                <strong>
                  {expected.toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'long',
                  })}
                </strong>
                <br />
                Paid via {PAYMENT_LABELS[order.payment_method] ?? 'Cash on delivery'}
              </p>
            </div>
          </div>

          <hr />

          <div className="stack-sm" style={{ marginTop: 'var(--sp-4)' }}>
            {order.items.map((item) => (
              <div className="order-card__item" key={item.id}>
                <span style={{ minWidth: 0 }}>
                  <span className="order-card__item-qty">{item.quantity}×</span>
                  <Link to={`/product/${item.slug}`} className="link">
                    {item.name}
                  </Link>
                </span>
                <span className="summary-row__value">
                  {formatPrice(Number(item.price) * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="summary-row summary-row--total">
            <span>Total paid</span>
            <span className="summary-row__value">{formatPrice(order.total_price)}</span>
          </div>
        </div>

        <div className="card__footer">
          <div className="row row--wrap" style={{ gap: 'var(--sp-3)' }}>
            <Button as="link" to="/account/orders" variant="secondary" icon="package">
              Track this order
            </Button>
            <Button as="link" to="/medicines" variant="ghost" iconAfter="chevronRight">
              Continue shopping
            </Button>
          </div>
        </div>
      </Card>

      <div style={{ marginTop: 'var(--sp-8)' }}>
        <TrustStrip />
      </div>
    </div>
  );
}
