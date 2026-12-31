import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Button } from '../components/ui';
import usePageTitle from '../hooks/usePageTitle';

const SUGGESTIONS = [
  { to: '/medicines', label: 'Browse all medicines', icon: 'pill' },
  { to: '/upload-prescription', label: 'Upload a prescription', icon: 'upload' },
  { to: '/lab-tests', label: 'Book a lab test', icon: 'flask' },
  { to: '/help', label: 'Visit the help centre', icon: 'info' },
];

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <div className="container container--narrow page">
      <div className="result-hero">
        <div
          className="result-hero__icon"
          style={{ background: 'var(--c-primary-50)', color: 'var(--c-primary-400)' }}
        >
          <Icon name="search" size={36} strokeWidth={1.5} />
        </div>
        <h1 className="result-hero__title">We could not find that page</h1>
        <p className="result-hero__text">
          The link may be out of date, or the product you were looking for is no longer
          stocked. Try searching the catalogue instead.
        </p>

        <div className="empty-state__actions" style={{ justifyContent: 'center' }}>
          <Button as="link" to="/" size="lg" icon="home">
            Back to home
          </Button>
          <Button as="link" to="/medicines" size="lg" variant="secondary" icon="search">
            Search medicines
          </Button>
        </div>
      </div>

      <div className="trust-strip" style={{ marginTop: 'var(--sp-6)' }}>
        {SUGGESTIONS.map((item) => (
          <Link className="trust-strip__item" to={item.to} key={item.to}>
            <span className="trust-strip__icon">
              <Icon name={item.icon} size={18} />
            </span>
            <span className="trust-strip__title">{item.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
