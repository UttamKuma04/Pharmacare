import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Breadcrumbs, Button, Card, Section, TrustStrip, cx } from '../components/ui';
import usePageTitle from '../hooks/usePageTitle';

const FAQS = [
  {
    q: 'How do I order a prescription medicine?',
    a: 'Upload a photo of your prescription from the Upload prescription page. Our reader extracts the medicine names, matches them to products in the catalogue, and a registered pharmacist verifies the prescription before your order is dispensed.',
  },
  {
    q: 'When will my order arrive?',
    a: 'Orders placed before 6pm are dispatched the same day in metro cities. Most deliveries land within 24–48 hours; you can follow the status from My orders in your account.',
  },
  {
    q: 'Is delivery free?',
    a: 'Delivery is free on orders above ₹499. Below that a flat ₹49 delivery fee applies, shown in your bill summary before you pay.',
  },
  {
    q: 'Can I return a medicine?',
    a: 'Unopened, undamaged items can be returned within 7 days of delivery. For safety reasons we cannot accept returns of opened medicines, refrigerated products or items without their original packaging.',
  },
  {
    q: 'How do you keep my health data private?',
    a: 'Prescription images and order history are stored against your account only and are used solely to fulfil your orders. We do not sell health data, and transfers are encrypted in transit.',
  },
  {
    q: 'Can I talk to a pharmacist?',
    a: 'Yes. Open the chat assistant in the bottom-right corner any day of the week, or call 1800 000 000. For urgent medical concerns please contact your doctor or local emergency services.',
  },
];

const LEGAL = {
  terms: {
    title: 'Terms of use',
    sections: [
      {
        heading: 'Using this service',
        body: 'By placing an order you confirm the details you give us are accurate and that any prescription you upload was issued to you by a registered medical practitioner. Accounts are personal; do not share your sign-in details.',
      },
      {
        heading: 'Prescription medicines',
        body: 'Prescription-only medicines are dispensed solely against a valid prescription. We may contact you or your prescriber to verify a prescription, and we may decline to dispense where verification fails or where a request appears unsafe.',
      },
      {
        heading: 'Pricing and availability',
        body: 'Prices shown include applicable taxes. Stock levels change constantly — if an item becomes unavailable after you order, we will contact you with alternatives or refund that line.',
      },
      {
        heading: 'Limitation',
        body: 'Content on this site is for general awareness and is not medical advice. Always consult a qualified doctor before starting, stopping or changing medication.',
      },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    sections: [
      {
        heading: 'What we collect',
        body: 'Your name, contact details, delivery addresses, order history and any prescription images you upload. We also keep basic technical logs needed to run and secure the service.',
      },
      {
        heading: 'How we use it',
        body: 'To dispense and deliver your orders, verify prescriptions, respond to your enquiries, and meet the record-keeping obligations that apply to a licensed pharmacy.',
      },
      {
        heading: 'Who sees it',
        body: 'Our pharmacy team, the delivery partner handling your parcel, and partner labs when you book a diagnostic test. We do not sell your data or share it for advertising.',
      },
      {
        heading: 'Your choices',
        body: 'You can view and correct your profile from My account, and request deletion of your account at any time. Some dispensing records must be retained for the period the law requires.',
      },
    ],
  },
  returns: {
    title: 'Return policy',
    sections: [
      {
        heading: 'What can be returned',
        body: 'Unopened, undamaged products in their original packaging, within 7 days of delivery. Raise the request from My orders or through the chat assistant.',
      },
      {
        heading: 'What cannot be returned',
        body: 'Opened medicines, refrigerated or cold-chain products, and items where the batch or expiry label has been removed. This restriction exists for patient safety, not convenience.',
      },
      {
        heading: 'Wrong or damaged items',
        body: 'If we sent the wrong item, or it arrived damaged, tell us within 48 hours with a photo and we will replace it or refund you in full — including delivery charges.',
      },
      {
        heading: 'Refund timelines',
        body: 'Approved refunds are issued to the original payment method within 5–7 working days of the item reaching our warehouse. Cash-on-delivery orders are refunded by bank transfer.',
      },
    ],
  },
};

export default function StaticPage({ page }) {
  if (page === 'about') return <About />;
  if (page === 'help') return <Help />;
  return <Legal />;
}

/* ------------------------------------------------------------- About -- */

function About() {
  usePageTitle('About PharmaCare');

  return (
    <div className="container page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'About' }]} />

      <div className="section__head">
        <div className="section__titles">
          <h1 className="section__title">About PharmaCare</h1>
          <p className="section__subtitle">
            A licensed online pharmacy built around one idea: getting the right medicine to
            the right person should be simple, safe and affordable.
          </p>
        </div>
      </div>

      <TrustStrip />

      <Section title="What we do">
        <div className="prose">
          <p>
            PharmaCare dispenses prescription medicines, over-the-counter health products
            and home-collected diagnostic tests. Every prescription order is reviewed by a
            registered pharmacist before it is packed, and every product we stock is sourced
            from licensed distributors with batch and expiry traceability.
          </p>
          <p>
            We built the prescription reader because handwritten prescriptions are the
            hardest part of ordering online. Photograph the page, and we extract the
            medicine names and match them against our catalogue so you are not typing drug
            names you cannot read.
          </p>
          <h2>How we keep orders safe</h2>
          <ul>
            <li>Pharmacist verification on every prescription-only item.</li>
            <li>Batch and expiry tracking from distributor to doorstep.</li>
            <li>Tamper-evident, temperature-aware packaging for sensitive products.</li>
            <li>Health data stored against your account only, never sold or brokered.</li>
          </ul>
          <h2>Talk to us</h2>
          <p>
            Our care team answers seven days a week on{' '}
            <a href="tel:+911800000000" className="link">
              1800 000 000
            </a>{' '}
            or through the chat assistant in the corner of every page.
          </p>
        </div>
      </Section>
    </div>
  );
}

/* -------------------------------------------------------------- Help -- */

function Help() {
  usePageTitle('Help centre');
  const [open, setOpen] = useState(0);

  return (
    <div className="container page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Help centre' }]} />

      <div className="section__head">
        <div className="section__titles">
          <h1 className="section__title">Help centre</h1>
          <p className="section__subtitle">
            Answers to the questions we get most. Still stuck? Our pharmacists are a message
            away.
          </p>
        </div>
      </div>

      <div className="order-layout">
        <Card>
          <div className="card__body">
            {FAQS.map((faq, index) => (
              <div className="faq-item" key={faq.q}>
                <button
                  type="button"
                  className="faq-item__q"
                  aria-expanded={open === index}
                  onClick={() => setOpen(open === index ? -1 : index)}
                >
                  {faq.q}
                  <Icon
                    name="chevronDown"
                    size={17}
                    style={{
                      transform: open === index ? 'rotate(180deg)' : 'none',
                      transition: 'transform var(--dur-fast) var(--ease-out)',
                      flexShrink: 0,
                    }}
                  />
                </button>
                {open === index && <p className="faq-item__a">{faq.a}</p>}
              </div>
            ))}
          </div>
        </Card>

        <div className="order-summary">
          <Card>
            <div className="card__header">
              <h2 className="card__title">Still need help?</h2>
            </div>
            <div className="card__body stack">
              <div className="row" style={{ gap: 'var(--sp-3)' }}>
                <span className="trust-strip__icon">
                  <Icon name="phone" size={18} />
                </span>
                <div>
                  <div className="trust-strip__title">Call our care team</div>
                  <a href="tel:+911800000000" className="link text-sm">
                    1800 000 000
                  </a>
                </div>
              </div>

              <div className="row" style={{ gap: 'var(--sp-3)' }}>
                <span className="trust-strip__icon">
                  <Icon name="mail" size={18} />
                </span>
                <div>
                  <div className="trust-strip__title">Email us</div>
                  <a href="mailto:care@pharmacare.example" className="link text-sm">
                    care@pharmacare.example
                  </a>
                </div>
              </div>

              <div className="row" style={{ gap: 'var(--sp-3)' }}>
                <span className="trust-strip__icon">
                  <Icon name="chat" size={18} />
                </span>
                <div>
                  <div className="trust-strip__title">Chat with a pharmacist</div>
                  <div className="trust-strip__text">
                    Use the assistant in the bottom-right corner.
                  </div>
                </div>
              </div>

              <hr />

              <Button as="link" to="/upload-prescription" variant="secondary" block icon="upload">
                Upload a prescription
              </Button>
              <Button as="link" to="/account/orders" variant="outline" block icon="package">
                Track an order
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Legal -- */

function Legal() {
  const { slug } = useParams();
  const content = LEGAL[slug];
  usePageTitle(content?.title ?? 'Legal');

  if (!content) {
    return (
      <div className="container container--narrow page">
        <Card>
          <div className="card__body text-center">
            <h1 className="auth__card-title">Page not found</h1>
            <p className="auth__card-sub">We do not have a legal page at that address.</p>
            <div className="row" style={{ justifyContent: 'center', gap: 'var(--sp-3)' }}>
              {Object.entries(LEGAL).map(([key, value]) => (
                <Link key={key} to={`/legal/${key}`} className="link">
                  {value.title}
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container container--narrow page">
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: content.title }]} />

      <h1 style={{ marginBottom: 'var(--sp-6)' }}>{content.title}</h1>

      <Card>
        <div className="card__body">
          <div className="prose">
            {content.sections.map((section) => (
              <div key={section.heading}>
                <h2>{section.heading}</h2>
                <p>{section.body}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <nav className={cx('row', 'row--wrap')} style={{ marginTop: 'var(--sp-6)', gap: 'var(--sp-4)' }}>
        {Object.entries(LEGAL)
          .filter(([key]) => key !== slug)
          .map(([key, value]) => (
            <Link key={key} to={`/legal/${key}`} className="link text-sm">
              {value.title}
            </Link>
          ))}
      </nav>
    </div>
  );
}
