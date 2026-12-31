import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import { Badge, Button, Price, QuantityStepper, RxBadge } from './ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function ProductCard({ product, compact = false }) {
  const { addItem, setQuantity, quantityOf, isPending, cart } = useCart();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [wished, setWished] = useState(false);

  const inCartQty = quantityOf(product.id);
  const cartItem = cart.items.find((item) => item.product.id === product.id);
  const busy = isPending(`product:${product.id}`) || isPending(`item:${cartItem?.id}`);
  const href = `/product/${product.slug}`;

  const handleAdd = () => {
    if (product.requires_prescription && !isAuthenticated) {
      toast.info('Sign in to order prescription medicines');
      navigate(`/login?next=${encodeURIComponent(href)}`);
      return;
    }
    addItem(product);
  };

  return (
    <article className="product-card">
      <div className="product-card__flags">
        {product.discount_percent > 0 ? (
          <Badge className="badge--discount">{product.discount_percent}% off</Badge>
        ) : (
          <span />
        )}
        {product.requires_prescription && <RxBadge />}
      </div>

      <Link to={href} className="product-card__media" aria-label={product.name}>
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <span className="product-card__placeholder">
            <Icon name="pill" size={44} strokeWidth={1.2} />
          </span>
        )}
      </Link>

      <div className="product-card__body">
        {!compact && product.category && (
          <span className="product-card__category">{product.category}</span>
        )}

        <Link to={href} className="product-card__name clamp-2">
          {product.name}
        </Link>

        <Price
          now={product.price}
          was={product.mrp}
          off={product.discount_percent}
        />

        <span
          className="product-card__stock"
          style={{
            color: product.in_stock ? 'var(--c-success-500)' : 'var(--c-danger-500)',
          }}
        >
          {product.in_stock
            ? product.stock <= 5
              ? `Only ${product.stock} left`
              : 'In stock'
            : 'Out of stock'}
        </span>

        <div className="product-card__actions">
          {inCartQty > 0 ? (
            <QuantityStepper
              value={inCartQty}
              size="sm"
              disabled={busy}
              onChange={(next) => setQuantity(cartItem.id, next)}
            />
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon="cart"
              onClick={handleAdd}
              loading={busy}
              disabled={!product.in_stock}
            >
              {product.in_stock ? 'Add' : 'Notify me'}
            </Button>
          )}

          {!compact && (
            <button
              type="button"
              className="product-card__wish"
              aria-pressed={wished}
              aria-label={wished ? 'Remove from wishlist' : 'Save for later'}
              onClick={() => setWished((w) => !w)}
            >
              <Icon name="heart" size={16} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
