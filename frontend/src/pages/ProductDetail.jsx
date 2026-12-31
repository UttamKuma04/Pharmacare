import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  Price,
  QuantityStepper,
  RxBadge,
  Section,
  Skeleton,
  cx,
  formatPrice,
} from '../components/ui';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';
import NotFound from './NotFound';

const TABS = [
  { id: 'description', label: 'Description' },
  { id: 'details', label: 'Product details' },
  { id: 'safety', label: 'Safety advice' },
];

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem, setQuantity, quantityOf, cart, isPending } = useCart();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [quantity, setLocalQuantity] = useState(1);
  const [tab, setTab] = useState('description');

  const product = data?.product;
  usePageTitle(product?.name);

  useEffect(() => {
    setData(null);
    setMissing(false);
    setLocalQuantity(1);
    setTab('description');

    api
      .product(slug)
      .then(setData)
      .catch((err) => {
        if (err.status === 404) setMissing(true);
        else toast.error(err.message);
      });
  }, [slug, toast]);

  if (missing) return <NotFound />;
  if (!product) return <DetailSkeleton />;

  const inCartQty = quantityOf(product.id);
  const cartItem = cart.items.find((item) => item.product.id === product.id);
  const busy = isPending(`product:${product.id}`) || isPending(`item:${cartItem?.id}`);
  const savings = product.mrp ? Number(product.mrp) - Number(product.price) : 0;

  const requireSignIn = () => {
    toast.info('Sign in to order prescription medicines');
    navigate(`/login?next=${encodeURIComponent(`/product/${product.slug}`)}`);
  };

  const handleAdd = async () => {
    if (product.requires_prescription && !isAuthenticated) return requireSignIn();
    await addItem(product, quantity);
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) return requireSignIn();
    // Already in the cart: go straight there rather than stacking another unit.
    if (inCartQty > 0) return navigate('/cart');
    if (await addItem(product, quantity)) navigate('/cart');
  };

  return (
    <div className="container page">
      <Breadcrumbs
        trail={[
          { label: 'Home', to: '/' },
          { label: 'Medicines', to: '/medicines' },
          ...(product.category_slug
            ? [{ label: product.category, to: `/medicines?category=${product.category_slug}` }]
            : []),
          { label: product.name },
        ]}
      />

      <div className="pdp">
        <div className="pdp__gallery">
          <div className="pdp__stage">
            <div className="pdp__stage-flags">
              {product.discount_percent > 0 && (
                <Badge className="badge--discount">{product.discount_percent}% off</Badge>
              )}
              {product.requires_prescription && <RxBadge />}
            </div>
            {product.image ? (
              <img src={product.image} alt={product.name} />
            ) : (
              <Icon name="pill" size={96} strokeWidth={0.9} className="text-subtle" />
            )}
          </div>
        </div>

        <div>
          {product.category_slug && (
            <Link
              to={`/medicines?category=${product.category_slug}`}
              className="eyebrow"
            >
              {product.category}
            </Link>
          )}
          <h1 className="pdp__title">{product.name}</h1>

          <div className="pdp__meta">
            <span className="row" style={{ gap: 'var(--sp-1)' }}>
              <Icon name="star" size={14} className="text-brand" />
              <strong>4.6</strong> (2,184 ratings)
            </span>
            <span>·</span>
            <span>SKU PC-{String(product.id).padStart(5, '0')}</span>
          </div>

          {product.requires_prescription && (
            <div style={{ marginTop: 'var(--sp-4)' }}>
              <Alert tone="warning" title="Prescription required" icon="file">
                A registered pharmacist will verify your prescription before this item is
                dispensed. You can upload it at checkout or from{' '}
                <Link to="/upload-prescription" className="link">
                  Upload prescription
                </Link>
                .
              </Alert>
            </div>
          )}

          <div className="pdp__price-block">
            <Price
              now={product.price}
              was={product.mrp}
              off={product.discount_percent}
              size="lg"
            />
            {savings > 0 && (
              <p className="text-sm text-success fw-semibold" style={{ marginTop: 'var(--sp-1)' }}>
                You save {formatPrice(savings)} on this item
              </p>
            )}
            <p className="text-xs text-subtle" style={{ marginTop: 'var(--sp-1)' }}>
              Inclusive of all taxes
            </p>

            <div
              className="row"
              style={{ gap: 'var(--sp-2)', marginTop: 'var(--sp-4)' }}
            >
              <Icon
                name={product.in_stock ? 'checkCircle' : 'alert'}
                size={16}
                className={product.in_stock ? 'text-success' : 'text-danger'}
              />
              <span
                className={cx('fw-semibold', product.in_stock ? 'text-success' : 'text-danger')}
              >
                {product.in_stock
                  ? product.stock <= 5
                    ? `Hurry — only ${product.stock} left in stock`
                    : 'In stock, ready to dispatch'
                  : 'Currently out of stock'}
              </span>
            </div>

            <div className="pdp__buy-row">
              {inCartQty > 0 ? (
                <>
                  <QuantityStepper
                    value={inCartQty}
                    max={Math.max(product.stock, 1)}
                    disabled={busy}
                    onChange={(next) => setQuantity(cartItem.id, next)}
                  />
                  <Button as="link" to="/cart" icon="cart">
                    Go to cart
                  </Button>
                </>
              ) : (
                <>
                  <QuantityStepper
                    value={quantity}
                    max={Math.max(product.stock, 1)}
                    disabled={!product.in_stock}
                    onChange={setLocalQuantity}
                  />
                  <Button
                    variant="secondary"
                    icon="cart"
                    onClick={handleAdd}
                    loading={busy}
                    disabled={!product.in_stock}
                  >
                    Add to cart
                  </Button>
                  <Button
                    variant="accent"
                    onClick={handleBuyNow}
                    disabled={!product.in_stock}
                    iconAfter="chevronRight"
                  >
                    Buy now
                  </Button>
                </>
              )}
            </div>

            <div className="pdp__delivery">
              <div className="pdp__delivery-item">
                <Icon name="truck" size={18} />
                <span>
                  <strong>Delivery by tomorrow</strong>
                  Order within the next 6 hours · Free over ₹499
                </span>
              </div>
              <div className="pdp__delivery-item">
                <Icon name="shield" size={18} />
                <span>
                  <strong>100% genuine, sealed packaging</strong>
                  Sourced directly from licensed distributors
                </span>
              </div>
              <div className="pdp__delivery-item">
                <Icon name="refresh" size={18} />
                <span>
                  <strong>Easy returns within 7 days</strong>
                  Unopened items, subject to our return policy
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="tabs" role="tablist">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="pdp__tabpanel" role="tabpanel">
              {tab === 'description' && (
                <p>{product.description || 'No description has been provided for this product.'}</p>
              )}

              {tab === 'details' && (
                <table className="spec-table">
                  <tbody>
                    <tr>
                      <th scope="row">Product name</th>
                      <td>{product.name}</td>
                    </tr>
                    <tr>
                      <th scope="row">Category</th>
                      <td>{product.category}</td>
                    </tr>
                    <tr>
                      <th scope="row">Prescription</th>
                      <td>{product.requires_prescription ? 'Required' : 'Not required'}</td>
                    </tr>
                    <tr>
                      <th scope="row">MRP</th>
                      <td>{product.mrp ? formatPrice(product.mrp) : formatPrice(product.price)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Selling price</th>
                      <td>{formatPrice(product.price)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Availability</th>
                      <td>{product.in_stock ? `${product.stock} units` : 'Out of stock'}</td>
                    </tr>
                    <tr>
                      <th scope="row">Country of origin</th>
                      <td>India</td>
                    </tr>
                  </tbody>
                </table>
              )}

              {tab === 'safety' && (
                <div className="stack">
                  <Alert tone="info" title="Before you take this medicine">
                    Read the label carefully, check the expiry date, and follow the dose your
                    doctor prescribed. Do not exceed the stated dose.
                  </Alert>
                  <ul className="prose">
                    <li>
                      Tell your doctor about other medicines, supplements or herbal products you
                      are taking.
                    </li>
                    <li>
                      Avoid alcohol while on prescription medication unless your doctor has said
                      it is safe.
                    </li>
                    <li>
                      Stop use and seek medical help if you notice a rash, swelling or difficulty
                      breathing.
                    </li>
                    <li>Store below 30&deg;C, away from direct sunlight and out of reach of children.</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {data.related.length > 0 && (
        <Section
          title="Similar products"
          subtitle={`More from ${product.category}`}
          actionTo={`/medicines?category=${product.category_slug}`}
        >
          <div className="product-grid">
            {data.related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="container page">
      <Skeleton variant="text" width="30%" />
      <div className="pdp" style={{ marginTop: 'var(--sp-6)' }}>
        <Skeleton variant="block" style={{ aspectRatio: '1 / 1' }} />
        <div>
          <Skeleton variant="text" width="25%" />
          <Skeleton variant="title" width="75%" style={{ marginTop: 12 }} />
          <Skeleton variant="text" width="45%" style={{ marginTop: 12 }} />
          <Skeleton variant="block" height={220} style={{ marginTop: 24 }} />
          <Skeleton variant="block" height={140} style={{ marginTop: 24 }} />
        </div>
      </div>
    </div>
  );
}
