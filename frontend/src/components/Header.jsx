import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from './Icon';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { cx } from './ui';

const NAV_LINKS = [
  { to: '/medicines', label: 'Medicines', icon: 'pill' },
  { to: '/medicines?category=vitamins', label: 'Vitamins', icon: 'sparkle' },
  { to: '/medicines?category=diabetes', label: 'Diabetes', icon: 'activity' },
  { to: '/medicines?category=devices', label: 'Devices', icon: 'stethoscope' },
  { to: '/medicines?category=ayurveda', label: 'Ayurveda', icon: 'leaf' },
  { to: '/medicines?category=baby-care', label: 'Baby care', icon: 'baby' },
];

export default function Header() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, logout } = useAuth();
  const { count } = useCart();
  const toast = useToast();

  const [term, setTerm] = useState(searchParams.get('q') ?? '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const searchRef = useRef(null);
  const accountRef = useRef(null);

  // Keep the field in sync when the catalogue page changes the query itself.
  useEffect(() => {
    setTerm(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the suggestion list / account menu on an outside click.
  useEffect(() => {
    const onClick = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Debounced type-ahead against the catalogue endpoint.
  useEffect(() => {
    const query = term.trim();
    if (query.length < 2) {
      setSuggestions([]);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api
        .products({ q: query, page_size: 6 }, controller.signal)
        .then((data) => setSuggestions(data.results))
        .catch(() => {
          /* aborted or offline — the field keeps working without hints */
        });
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [term]);

  const submitSearch = (event) => {
    event.preventDefault();
    setShowSuggestions(false);
    const query = term.trim();
    navigate(query ? `/medicines?q=${encodeURIComponent(query)}` : '/medicines');
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await logout();
      toast.success('Signed out');
      navigate('/');
    } catch {
      toast.error('Could not sign you out. Please try again.');
    }
  };

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-bar__inner">
          <span className="utility-bar__highlight">
            <Icon name="truck" size={14} />
            Free delivery on orders above ₹499
          </span>
          <nav className="utility-bar__links">
            <Link to="/upload-prescription">Upload prescription</Link>
            <Link to="/lab-tests">Lab tests</Link>
            <Link to="/help">Help centre</Link>
            <a href="tel:+911800000000">
              <Icon name="phone" size={12} style={{ display: 'inline', marginRight: 4 }} />
              1800 000 000
            </a>
          </nav>
        </div>
      </div>

      <header className={cx('site-header', scrolled && 'site-header--scrolled')}>
        <div className="container site-header__inner">
          <Link to="/" className="brand">
            <span className="brand__mark">
              <Icon name="pill" size={19} strokeWidth={2.2} />
            </span>
            <span>
              <span className="brand__name">PharmaCare</span>
              <span className="brand__tagline">Licensed pharmacy</span>
            </span>
          </Link>

          <button type="button" className="locator">
            <Icon name="pin" size={17} />
            <span>
              <span className="locator__label">Deliver to</span>
              <span className="locator__value">851112</span>
            </span>
            <Icon name="chevronDown" size={13} />
          </button>

          <div className="search" ref={searchRef}>
            <form className="search__field" onSubmit={submitSearch} role="search">
              <span className="search__icon">
                <Icon name="search" size={17} />
              </span>
              <input
                className="search__input"
                type="search"
                value={term}
                placeholder="Search for medicines, health products and more"
                aria-label="Search products"
                onChange={(e) => {
                  setTerm(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
              />
              {term && (
                <button
                  type="button"
                  className="search__clear"
                  onClick={() => {
                    setTerm('');
                    setSuggestions([]);
                  }}
                  aria-label="Clear search"
                >
                  <Icon name="close" size={15} />
                </button>
              )}
              <button type="submit" className="search__submit">
                <Icon name="search" size={16} />
                <span>Search</span>
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div className="search__suggestions">
                {suggestions.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="search__suggestion"
                    onClick={() => {
                      setShowSuggestions(false);
                      navigate(`/product/${product.slug}`);
                    }}
                  >
                    <span className="search__suggestion-thumb">
                      {product.image ? (
                        <img src={product.image} alt="" />
                      ) : (
                        <Icon name="pill" size={18} />
                      )}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="search__suggestion-name clamp-2">{product.name}</span>
                      <span className="search__suggestion-meta">
                        {product.category} · ₹{product.price}
                      </span>
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  className="search__suggestion"
                  onClick={submitSearch}
                  style={{ justifyContent: 'center', color: 'var(--c-primary-600)', fontWeight: 600 }}
                >
                  See all results for “{term.trim()}”
                </button>
              </div>
            )}
          </div>

          <div className="header-actions">
            <Link to="/upload-prescription" className="header-action">
              <Icon name="upload" size={19} />
              <span>Upload Rx</span>
            </Link>

            {isAuthenticated ? (
              <div className="account" ref={accountRef}>
                <button
                  type="button"
                  className="header-action"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <Icon name="user" size={19} />
                  <span>{user.first_name || 'Account'}</span>
                </button>

                {menuOpen && (
                  <div className="account__menu" role="menu">
                    <div className="account__head">
                      <div className="account__name">
                        {[user.first_name, user.last_name].filter(Boolean).join(' ') ||
                          user.username}
                      </div>
                      <div className="account__email">{user.email}</div>
                    </div>
                    <Link
                      to="/account"
                      className="account__item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name="user" size={16} /> My profile
                    </Link>
                    <Link
                      to="/account/orders"
                      className="account__item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name="package" size={16} /> My orders
                    </Link>
                    <Link
                      to="/upload-prescription"
                      className="account__item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name="file" size={16} /> Prescriptions
                    </Link>
                    <div className="account__divider" />
                    <button
                      type="button"
                      className="account__item account__item--danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <Icon name="logout" size={16} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="header-action">
                <Icon name="user" size={19} />
                <span>Sign in</span>
              </Link>
            )}

            <Link to="/cart" className="header-action" aria-label={`Cart, ${count} items`}>
              <Icon name="cart" size={19} />
              <span>Cart</span>
              {count > 0 && <span className="header-action__badge">{count > 99 ? '99+' : count}</span>}
            </Link>
          </div>
        </div>
      </header>

      <nav className="category-nav" aria-label="Product categories">
        <div className="container category-nav__inner scroll-rail">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              className={({ isActive }) =>
                cx('category-nav__link', isActive && link.to === '/medicines' && 'is-active')
              }
              end={link.to === '/medicines'}
            >
              <Icon name={link.icon} size={15} />
              {link.label}
            </NavLink>
          ))}
          <NavLink to="/lab-tests" className="category-nav__link">
            <Icon name="flask" size={15} />
            Lab tests
          </NavLink>
          <NavLink to="/offers" className="category-nav__link category-nav__link--accent">
            <Icon name="percent" size={15} />
            Offers
          </NavLink>
        </div>
      </nav>
    </>
  );
}
