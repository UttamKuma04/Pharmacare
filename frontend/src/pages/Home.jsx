import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import {
  Button,
  ProductCardSkeleton,
  Section,
  TrustStrip,
} from '../components/ui';
import { api } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';

/** Icon per category slug, with a sensible fallback for anything new. */
const CATEGORY_ICONS = {
  medicines: 'pill',
  vitamins: 'sparkle',
  diabetes: 'activity',
  devices: 'stethoscope',
  ayurveda: 'leaf',
  'baby-care': 'baby',
  'personal-care': 'heart',
  'lab-tests': 'flask',
};

const STEPS = [
  {
    title: 'Search or upload',
    text: 'Find a medicine by name, or photograph your prescription and let our reader pull out the names for you.',
  },
  {
    title: 'Pharmacist review',
    text: 'A registered pharmacist checks every prescription order before it is dispensed and packed.',
  },
  {
    title: 'Delivered to you',
    text: 'Tamper-proof, temperature-aware packaging with tracking from our shelf to your door.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Uploaded a handwritten prescription at 9pm and the whole order was at my door the next afternoon. The pharmacist even called to confirm a dosage.',
    name: 'Ananya R.',
    meta: 'Bengaluru · Verified buyer',
  },
  {
    quote:
      'I refill my father’s diabetes medication every month. Reordering takes under a minute and the prices are consistently lower than our local chemist.',
    name: 'Mohit S.',
    meta: 'Pune · Verified buyer',
  },
  {
    quote:
      'The reminders and order history make managing three family members’ medicines genuinely simple. Packaging has always arrived sealed.',
    name: 'Fatima K.',
    meta: 'Hyderabad · Verified buyer',
  },
];

export default function Home() {
  usePageTitle('Trusted online pharmacy');

  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api
      .storefront()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  const categories = data?.categories ?? [];

  return (
    <>
      <div className="container">
        <section className="hero">
          <div className="hero__main">
            <span className="hero__eyebrow">
              <Icon name="shield" size={13} />
              Licensed pharmacy · 1M+ orders delivered
            </span>
            <h1 className="hero__title">Medicines you can trust, at your door</h1>
            <p className="hero__text">
              Genuine prescription medicines, everyday health essentials and lab tests —
              checked by registered pharmacists and delivered with tracking.
            </p>
            <div className="hero__actions">
              <Button as="link" to="/medicines" size="lg" variant="accent" iconAfter="chevronRight">
                Browse medicines
              </Button>
              <Button as="link" to="/upload-prescription" size="lg" variant="secondary" icon="upload">
                Upload prescription
              </Button>
            </div>
            <div className="hero__stats">
              <div>
                <div className="hero__stat-value">25% off</div>
                <div className="hero__stat-label">on medicine orders</div>
              </div>
              <div>
                <div className="hero__stat-value">4.8 / 5</div>
                <div className="hero__stat-label">from 60k+ reviews</div>
              </div>
              <div>
                <div className="hero__stat-value">18,000+</div>
                <div className="hero__stat-label">pin codes served</div>
              </div>
            </div>
          </div>

          <aside className="hero__aside">
            <Link to="/upload-prescription" className="hero-card hero-card--rx">
              <span className="hero-card__icon">
                <Icon name="camera" size={21} />
              </span>
              <div>
                <div className="hero-card__title">Order with a prescription</div>
                <p className="hero-card__text">
                  Snap a photo — we read the medicine names and build your cart.
                </p>
              </div>
              <span className="hero-card__cta">
                Upload now <Icon name="chevronRight" size={14} />
              </span>
            </Link>

            <Link to="/lab-tests" className="hero-card hero-card--offer">
              <span className="hero-card__icon">
                <Icon name="flask" size={21} />
              </span>
              <div>
                <div className="hero-card__title">Full body checkup</div>
                <p className="hero-card__text">
                  70+ parameters with free home sample collection.
                </p>
              </div>
              <span className="hero-card__cta">
                Book a test <Icon name="chevronRight" size={14} />
              </span>
            </Link>
          </aside>
        </section>

        <div style={{ marginTop: 'var(--sp-6)' }}>
          <TrustStrip />
        </div>

        <Section
          title="Shop by category"
          subtitle="Everything from daily medication to home diagnostics"
        >
          {categories.length > 0 ? (
            <div className="category-tiles">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/medicines?category=${category.slug}`}
                  className="category-tile"
                >
                  <span className="category-tile__icon">
                    <Icon name={CATEGORY_ICONS[category.slug] ?? 'pill'} size={24} />
                  </span>
                  <span>
                    <span className="category-tile__name">{category.name}</span>
                    <span className="category-tile__count">
                      {category.product_count} product{category.product_count === 1 ? '' : 's'}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="category-tiles">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton skeleton--block" style={{ height: 140 }} />
              ))}
            </div>
          )}
        </Section>

        <ProductSection
          title="Featured products"
          subtitle="A hand-picked selection across every aisle"
          products={data?.featured}
          failed={failed}
        />

        <section className="section">
          <div className="promo">
            <div>
              <h2 className="promo__title">Book a full body checkup from home</h2>
              <p className="promo__text">
                NABL-accredited labs, a phlebotomist at your door, and digital reports in
                24–48 hours. Includes thyroid, vitamin, lipid and diabetes panels.
              </p>
              <div className="promo__points">
                <span className="promo__point">
                  <Icon name="check" size={15} strokeWidth={2.6} /> Free home collection
                </span>
                <span className="promo__point">
                  <Icon name="check" size={15} strokeWidth={2.6} /> 70+ parameters
                </span>
                <span className="promo__point">
                  <Icon name="check" size={15} strokeWidth={2.6} /> Reports in 48 hours
                </span>
              </div>
            </div>
            <Button as="link" to="/lab-tests" size="lg" iconAfter="chevronRight">
              Book a test
            </Button>
          </div>
        </section>

        {data?.deals?.length > 0 && (
          <ProductSection
            title="Deals of the week"
            subtitle="Biggest savings across the catalogue"
            actionTo="/offers"
            products={data.deals}
          />
        )}

        <Section title="How PharmaCare works" subtitle="Three steps from prescription to doorstep">
          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <div className="step-card" key={step.title}>
                <div className="step-card__num">{index + 1}</div>
                <h3 className="step-card__title">{step.title}</h3>
                <p className="step-card__text">{step.text}</p>
              </div>
            ))}
          </div>
        </Section>

        {data?.newest?.length > 0 && (
          <ProductSection
            title="New arrivals"
            subtitle="Just added to the catalogue"
            actionTo="/medicines?sort=newest"
            products={data.newest}
          />
        )}

        <Section title="What our customers say">
          <div className="testimonials">
            {TESTIMONIALS.map((item) => (
              <figure className="testimonial" key={item.name}>
                <div className="testimonial__stars" aria-label="Rated 5 out of 5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Icon key={i} name="star" size={15} />
                  ))}
                </div>
                <blockquote className="testimonial__quote">“{item.quote}”</blockquote>
                <figcaption className="testimonial__author">
                  <span className="testimonial__avatar">{item.name.charAt(0)}</span>
                  <span>
                    <span className="testimonial__name">{item.name}</span>
                    <span className="testimonial__meta" style={{ display: 'block' }}>
                      {item.meta}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      </div>
    </>
  );
}

function ProductSection({ title, subtitle, actionTo, products, failed }) {
  if (failed) {
    return (
      <Section title={title} subtitle={subtitle}>
        <div className="alert alert--danger">
          <span className="alert__icon">
            <Icon name="alert" size={17} />
          </span>
          <div>Could not load products right now. Refresh the page to try again.</div>
        </div>
      </Section>
    );
  }

  return (
    <Section title={title} subtitle={subtitle} actionTo={actionTo ?? '/medicines'}>
      <div className="product-grid">
        {products
          ? products.map((product) => <ProductCard key={product.id} product={product} />)
          : Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </Section>
  );
}
