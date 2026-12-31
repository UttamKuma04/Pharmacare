import Icon from '../components/Icon';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Price,
  Section,
  TrustStrip,
} from '../components/ui';
import usePageTitle from '../hooks/usePageTitle';

const PACKAGES = [
  {
    name: 'Full body checkup — Essential',
    price: 1299,
    mrp: 2600,
    tests: ['Complete blood count', 'Lipid profile', 'Liver function', 'Kidney function', 'Blood sugar (fasting)'],
    count: 58,
  },
  {
    name: 'Diabetes care panel',
    price: 749,
    mrp: 1400,
    tests: ['HbA1c', 'Fasting glucose', 'Post-prandial glucose', 'Urine microalbumin'],
    count: 12,
    popular: true,
  },
  {
    name: 'Thyroid profile — Total',
    price: 499,
    mrp: 900,
    tests: ['T3 total', 'T4 total', 'TSH ultrasensitive'],
    count: 3,
  },
  {
    name: 'Vitamin deficiency panel',
    price: 999,
    mrp: 2100,
    tests: ['Vitamin D (25-OH)', 'Vitamin B12', 'Iron studies', 'Calcium'],
    count: 9,
  },
  {
    name: 'Women’s wellness',
    price: 1899,
    mrp: 3800,
    tests: ['Full body essential', 'Thyroid profile', 'Iron studies', 'Vitamin D & B12'],
    count: 72,
  },
  {
    name: 'Heart health screen',
    price: 1499,
    mrp: 2900,
    tests: ['Lipid profile', 'hs-CRP', 'Homocysteine', 'Apolipoprotein A1/B'],
    count: 21,
  },
];

const STEPS = [
  { icon: 'flask', title: 'Pick a package', text: 'Choose a panel or build your own from individual tests.' },
  { icon: 'clock', title: 'Book a slot', text: 'Morning collection slots from 6am, seven days a week.' },
  { icon: 'home', title: 'Sample at home', text: 'A trained phlebotomist visits you — no clinic queue.' },
  { icon: 'file', title: 'Digital reports', text: 'NABL-accredited results in your account within 48 hours.' },
];

export default function LabTests() {
  usePageTitle('Lab tests at home');

  return (
    <div className="container page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Lab tests' }]} />

      <section className="hero" style={{ paddingTop: 0 }}>
        <div className="hero__main">
          <span className="hero__eyebrow">
            <Icon name="flask" size={13} />
            NABL-accredited partner labs
          </span>
          <h1 className="hero__title">Lab tests, collected at home</h1>
          <p className="hero__text">
            Book a diagnostic panel and a trained phlebotomist comes to you. Digital reports
            land in your account, reviewed and ready to share with your doctor.
          </p>
          <div className="hero__actions">
            <Button as="link" to="/help" size="lg" variant="accent" iconAfter="chevronRight">
              Talk to a care advisor
            </Button>
          </div>
        </div>

        <aside className="hero__aside">
          <div className="hero-card hero-card--rx">
            <span className="hero-card__icon">
              <Icon name="clock" size={21} />
            </span>
            <div>
              <div className="hero-card__title">Free home collection</div>
              <p className="hero-card__text">On every package, with no minimum order value.</p>
            </div>
          </div>
          <div className="hero-card hero-card--offer">
            <span className="hero-card__icon">
              <Icon name="percent" size={21} />
            </span>
            <div>
              <div className="hero-card__title">Up to 50% off</div>
              <p className="hero-card__text">Package pricing against individual test rates.</p>
            </div>
          </div>
        </aside>
      </section>

      <div style={{ marginTop: 'var(--sp-6)' }}>
        <TrustStrip
          items={[
            { icon: 'shield', title: 'NABL accredited', text: 'Partner labs audited quarterly' },
            { icon: 'clock', title: 'Reports in 48h', text: 'Most panels same-day' },
            { icon: 'home', title: 'Home collection', text: 'Free, seven days a week' },
            { icon: 'lock', title: 'Private by default', text: 'Reports visible only to you' },
          ]}
        />
      </div>

      <Section
        title="Popular health packages"
        subtitle="Curated panels covering the checks doctors ask for most"
      >
        <div className="package-grid">
          {PACKAGES.map((pkg) => (
            <article className="package-card" key={pkg.name}>
              <div className="row row--between">
                <span className="badge badge--brand badge--pill">{pkg.count} parameters</span>
                {pkg.popular && <span className="badge badge--discount">Most booked</span>}
              </div>

              <h3 className="card__title">{pkg.name}</h3>

              <div className="package-card__tests">
                {pkg.tests.map((test) => (
                  <span className="package-card__test" key={test}>
                    <Icon name="check" size={14} strokeWidth={2.6} />
                    {test}
                  </span>
                ))}
                {pkg.count > pkg.tests.length && (
                  <span className="text-xs text-subtle">
                    + {pkg.count - pkg.tests.length} more parameters
                  </span>
                )}
              </div>

              <Price
                now={pkg.price}
                was={pkg.mrp}
                off={Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100)}
              />

              <Button as="link" to="/help" variant="secondary" block icon="flask">
                Enquire about this package
              </Button>
            </article>
          ))}
        </div>
      </Section>

      <Section title="How home collection works">
        <div className="steps-grid">
          {STEPS.map((step, index) => (
            <div className="step-card" key={step.title}>
              <div className="step-card__num">
                <Icon name={step.icon} size={16} />
              </div>
              <h3 className="step-card__title">
                {index + 1}. {step.title}
              </h3>
              <p className="step-card__text">{step.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Card style={{ marginBottom: 'var(--sp-8)' }}>
        <div className="card__body">
          <Alert tone="info" title="Booking is handled by our care team">
            Online slot booking is not live in this build. Choose a package and our care
            advisors will call to confirm your address and collection time — or reach us on{' '}
            <a href="tel:+911800000000" className="link">
              1800 000 000
            </a>
            .
          </Alert>
        </div>
      </Card>
    </div>
  );
}
