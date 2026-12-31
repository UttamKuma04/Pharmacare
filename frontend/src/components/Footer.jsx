import { Link } from 'react-router-dom';
import Icon from './Icon';

const PROMISES = [
  {
    icon: 'shield',
    title: 'Only genuine products',
    text: 'Every batch sourced from licensed distributors',
  },
  {
    icon: 'truck',
    title: 'Delivered to your door',
    text: 'Temperature-safe packaging, tracked dispatch',
  },
  {
    icon: 'stethoscope',
    title: 'Pharmacist verified',
    text: 'Prescriptions reviewed before fulfilment',
  },
  {
    icon: 'lock',
    title: 'Private and secure',
    text: 'Health data encrypted end to end',
  },
];

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: 'All medicines', to: '/medicines' },
      { label: 'Vitamins & supplements', to: '/medicines?category=vitamins' },
      { label: 'Diabetes care', to: '/medicines?category=diabetes' },
      { label: 'Devices & monitors', to: '/medicines?category=devices' },
      { label: 'Offers of the week', to: '/offers' },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'Upload prescription', to: '/upload-prescription' },
      { label: 'Book lab tests', to: '/lab-tests' },
      { label: 'Ask a pharmacist', to: '/help' },
      { label: 'Order tracking', to: '/account/orders' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About PharmaCare', to: '/about' },
      { label: 'Help centre', to: '/help' },
      { label: 'Terms of use', to: '/legal/terms' },
      { label: 'Privacy policy', to: '/legal/privacy' },
      { label: 'Return policy', to: '/legal/returns' },
    ],
  },
];

const SOCIAL = [
  { icon: 'facebook', label: 'Facebook' },
  { icon: 'twitter', label: 'Twitter' },
  { icon: 'instagram', label: 'Instagram' },
  { icon: 'linkedin', label: 'LinkedIn' },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__promise">
          {PROMISES.map((promise) => (
            <div className="promise" key={promise.title}>
              <span className="promise__icon">
                <Icon name={promise.icon} size={19} />
              </span>
              <div>
                <div className="promise__title">{promise.title}</div>
                <div className="promise__text">{promise.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="site-footer__grid">
          <div className="footer-col footer-about">
            <Link to="/" className="brand">
              <span className="brand__mark">
                <Icon name="pill" size={19} strokeWidth={2.2} />
              </span>
              <span className="brand__name">PharmaCare</span>
            </Link>
            <p className="footer-about__text">
              A licensed online pharmacy delivering prescription medicines, everyday
              health essentials and diagnostic tests — with a pharmacist checking
              every order before it leaves the shelf.
            </p>
            <div className="footer-social">
              {SOCIAL.map((item) => (
                <a key={item.label} href="#" aria-label={item.label}>
                  <Icon name={item.icon} size={16} />
                </a>
              ))}
            </div>
          </div>

          {COLUMNS.map((column) => (
            <div className="footer-col" key={column.title}>
              <h4 className="footer-col__title">{column.title}</h4>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="site-footer__legal">
          <span>&copy; {new Date().getFullYear()} PharmaCare. All rights reserved.</span>
          <span className="row" style={{ gap: 'var(--sp-4)' }}>
            <span className="row" style={{ gap: 'var(--sp-1)' }}>
              <Icon name="shield" size={13} /> Licensed pharmacy
            </span>
            <span className="row" style={{ gap: 'var(--sp-1)' }}>
              <Icon name="wallet" size={13} /> Secure payments
            </span>
          </span>
        </div>
      </div>

      <div className="site-footer__disclaimer">
        <div className="container">
          <strong>Health disclaimer:</strong> Information on this site is for general
          awareness and is not a substitute for professional medical advice. Always
          consult a qualified doctor before starting, stopping or changing any
          medication. Prescription medicines are dispensed only against a valid
          prescription from a registered medical practitioner.
        </div>
      </div>
    </footer>
  );
}
