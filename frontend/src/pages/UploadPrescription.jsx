import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Section,
  cx,
} from '../components/ui';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];

const TIPS = [
  'Lay the prescription flat and capture the whole page, including the doctor’s details.',
  'Use daylight or a bright lamp — avoid shadows falling across the writing.',
  'Make sure the medicine names and dosages are readable before uploading.',
  'JPG, PNG or WebP up to 8 MB. One prescription per upload.',
];

export default function UploadPrescription() {
  usePageTitle('Upload a prescription');
  const toast = useToast();
  const { addItem } = useCart();

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [addingAll, setAddingAll] = useState(false);

  const inputRef = useRef(null);

  // Revoke the object URL when the preview changes or the page unmounts.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const accept = (candidate) => {
    if (!candidate) return;
    if (!ACCEPTED.includes(candidate.type) && !candidate.type.startsWith('image/')) {
      setError('That file is not an image. Upload a JPG, PNG or WebP photo.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError('That image is larger than 8 MB. Try a smaller photo.');
      return;
    }
    setError(null);
    setResult(null);
    setFile(candidate);
  };

  const analyse = async (event) => {
    event.preventDefault();
    if (!file) return;

    setAnalysing(true);
    setError(null);
    try {
      setResult(await api.analyzePrescription(file));
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalysing(false);
    }
  };

  const addAll = async () => {
    setAddingAll(true);
    let added = 0;
    for (const product of result.matched_products) {
      // eslint-disable-next-line no-await-in-loop -- sequential keeps the cart
      // response authoritative between adds.
      if (await addItem(product, 1, { silent: true })) added += 1;
    }
    setAddingAll(false);
    toast.success(`${added} item${added === 1 ? '' : 's'} added to your cart`);
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="container page">
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Upload prescription' }]}
      />

      <div className="section__head">
        <div className="section__titles">
          <h1 className="section__title">Order with a prescription</h1>
          <p className="section__subtitle">
            Photograph your prescription — we read the medicine names and match them to
            products you can add to your cart.
          </p>
        </div>
      </div>

      <div className="rx-layout">
        <div className="stack-lg">
          <Card>
            <div className="card__body">
              <form onSubmit={analyse}>
                <div
                  className={cx('dropzone', dragging && 'is-dragging')}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    accept(e.dataTransfer.files?.[0]);
                  }}
                >
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Prescription image"
                    onChange={(e) => accept(e.target.files?.[0])}
                  />
                  <span className="dropzone__icon">
                    <Icon name="upload" size={26} />
                  </span>
                  <div className="dropzone__title">
                    {file ? 'Choose a different photo' : 'Drop your prescription here'}
                  </div>
                  <p className="dropzone__text">
                    or click to browse — JPG, PNG or WebP, up to 8 MB
                  </p>
                </div>

                {file && (
                  <div className="rx-preview" style={{ marginTop: 'var(--sp-4)' }}>
                    {preview && (
                      <img className="rx-preview__thumb" src={preview} alt="Prescription preview" />
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="fw-semibold truncate">{file.name}</div>
                      <div className="text-xs text-subtle">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={reset}>
                      <Icon name="close" size={16} />
                    </Button>
                  </div>
                )}

                {error && (
                  <div style={{ marginTop: 'var(--sp-4)' }}>
                    <Alert tone="danger" title="Upload failed">
                      {error}
                    </Alert>
                  </div>
                )}

                <Button
                  type="submit"
                  block
                  size="lg"
                  icon="sparkle"
                  disabled={!file}
                  loading={analysing}
                  style={{ marginTop: 'var(--sp-5)' }}
                >
                  Read prescription &amp; find medicines
                </Button>

                <p className="text-xs text-subtle text-center" style={{ marginTop: 'var(--sp-3)' }}>
                  A registered pharmacist reviews every prescription order before dispatch.
                </p>
              </form>
            </div>
          </Card>

          {result && (
            <Card>
              <div className="card__header">
                <h2 className="card__title">Detected medicines</h2>
                <Button variant="ghost" size="sm" icon="refresh" onClick={reset}>
                  Upload another
                </Button>
              </div>
              <div className="card__body">
                {result.detected_medicines.length > 0 ? (
                  <div className="rx-detected">
                    {result.detected_medicines.map((name) => (
                      <div className="rx-detected__item" key={name}>
                        <Icon name="checkCircle" size={17} />
                        {name}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Alert tone="warning" title="No medicine names were recognised">
                    The photo may be blurred or cropped. Retake it in better light with the
                    whole page in frame, or{' '}
                    <Link to="/medicines" className="link">
                      search the catalogue
                    </Link>{' '}
                    directly.
                  </Alert>
                )}
              </div>
            </Card>
          )}
        </div>

        <aside className="stack-lg">
          <Card>
            <div className="card__header">
              <h2 className="card__title">
                <span className="row" style={{ gap: 'var(--sp-2)' }}>
                  <Icon name="camera" size={17} className="text-brand" />
                  For the best read
                </span>
              </h2>
            </div>
            <div className="card__body">
              <ul className="prose">
                {TIPS.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <div className="card__body">
              <div className="row" style={{ gap: 'var(--sp-3)', marginBottom: 'var(--sp-3)' }}>
                <span className="trust-strip__icon">
                  <Icon name="lock" size={18} />
                </span>
                <div>
                  <div className="trust-strip__title">Your prescription stays private</div>
                  <div className="trust-strip__text">
                    Images are used only to identify medicines for your order.
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted">
                Need a hand? Ask our pharmacist through the chat assistant in the corner, or
                call{' '}
                <a href="tel:+911800000000" className="link">
                  1800 000 000
                </a>
                .
              </p>
            </div>
          </Card>
        </aside>
      </div>

      {result && (
        <Section
          title="Matching products"
          subtitle={
            result.matched_products.length > 0
              ? `${result.matched_products.length} product${
                  result.matched_products.length === 1 ? '' : 's'
                } in our catalogue match your prescription`
              : undefined
          }
        >
          {result.matched_products.length > 0 ? (
            <>
              <div className="row row--between" style={{ marginBottom: 'var(--sp-4)' }}>
                <span />
                <Button
                  variant="secondary"
                  size="sm"
                  icon="cart"
                  loading={addingAll}
                  onClick={addAll}
                >
                  Add all {result.matched_products.length} to cart
                </Button>
              </div>
              <div className="product-grid">
                {result.matched_products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          ) : (
            <Card>
              <EmptyState
                icon="search"
                title="No catalogue matches yet"
                actions={
                  <>
                    <Button as="link" to="/medicines" variant="secondary">
                      Browse all medicines
                    </Button>
                    <Button variant="outline" icon="refresh" onClick={reset}>
                      Try another photo
                    </Button>
                  </>
                }
              >
                We could not match the detected names to products we stock. Search the
                catalogue by name, or ask our pharmacist for an equivalent.
              </EmptyState>
            </Card>
          )}
        </Section>
      )}

      {analysing && (
        <div className="rx-analysing" role="status" aria-live="polite">
          <div>
            <div className="rx-analysing__spinner" />
            <h2>Reading your prescription…</h2>
            <p className="text-muted" style={{ marginTop: 'var(--sp-2)' }}>
              Our reader is pulling out the medicine names. This usually takes a few seconds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
