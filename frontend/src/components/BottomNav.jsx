import { NavLink } from 'react-router-dom';
import Icon from './Icon';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { cx } from './ui';

/** Thumb-reachable navigation for phones; hidden from 768px up by CSS. */
export default function BottomNav() {
  const { count } = useCart();
  const { isAuthenticated } = useAuth();

  const items = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/medicines', label: 'Shop', icon: 'pill' },
    { to: '/upload-prescription', label: 'Upload Rx', icon: 'camera' },
    { to: '/cart', label: 'Cart', icon: 'cart', badge: count },
    {
      to: isAuthenticated ? '/account' : '/login',
      label: isAuthenticated ? 'Account' : 'Sign in',
      icon: 'user',
    },
  ];

  return (
    <nav className="bottom-nav" aria-label="Primary">
      <div className="bottom-nav__inner">
        {items.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cx('bottom-nav__item', isActive && 'is-active')}
          >
            <Icon name={item.icon} size={20} />
            {item.label}
            {item.badge > 0 && (
              <span className="bottom-nav__badge">{item.badge > 9 ? '9+' : item.badge}</span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
