/**
 * Design-system primitives.
 *
 * These wrap the component classes in styles/components.css so pages compose
 * named components rather than re-deriving class strings.
 */

import { Link } from 'react-router-dom';
import Icon from './Icon';

export const cx = (...parts) => parts.filter(Boolean).join(' ');

/* -------------------------------------------------------------- Button -- */

export function Button({
  variant = 'primary',
  size,
  block,
  loading,
  icon,
  iconAfter,
  as,
  className,
  children,
  ...rest
}) {
  const classes = cx(
    'btn',
    variant !== 'primary' && `btn--${variant}`,
    size && `btn--${size}`,
    block && 'btn--block',
    loading && 'btn--loading',
    !children && 'btn--icon',
    className,
  );

  const content = (
    <>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children}
      {iconAfter && <Icon name={iconAfter} size={size === 'sm' ? 15 : 17} />}
    </>
  );

  if (as === 'link') {
    const { to, ...linkRest } = rest;
    return (
      <Link to={to} className={classes} {...linkRest}>
        {content}
      </Link>
    );
  }
  if (as === 'a') {
    return (
      <a className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={classes} disabled={loading || rest.disabled} {...rest}>
      {content}
    </button>
  );
}

/* --------------------------------------------------------------- Badge -- */

export function Badge({ tone, pill, icon, className, children }) {
  return (
    <span className={cx('badge', tone && `badge--${tone}`, pill && 'badge--pill', className)}>
      {icon && <Icon name={icon} size={11} strokeWidth={2.4} />}
      {children}
    </span>
  );
}

export const RxBadge = () => (
  <Badge tone="rx" icon="file">
    Rx
  </Badge>
);

/* ---------------------------------------------------------------- Card -- */

export function Card({ as: As = 'div', variant, className, children, ...rest }) {
  return (
    <As className={cx('card', variant && `card--${variant}`, className)} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, action, children }) {
  return (
    <div className="card__header">
      {title ? <h3 className="card__title">{title}</h3> : children}
      {action}
    </div>
  );
}

/* ------------------------------------------------------------- Section -- */

export function Section({ title, subtitle, action, actionTo, className, children }) {
  return (
    <section className={cx('section', className)}>
      {(title || action) && (
        <header className="section__head">
          <div className="section__titles">
            {title && <h2 className="section__title">{title}</h2>}
            {subtitle && <p className="section__subtitle">{subtitle}</p>}
          </div>
          {actionTo && (
            <Link to={actionTo} className="section__action">
              {action ?? 'View all'}
              <Icon name="chevronRight" size={15} />
            </Link>
          )}
        </header>
      )}
      {children}
    </section>
  );
}

/* --------------------------------------------------------------- Field -- */

export function Field({ label, htmlFor, required, hint, error, children }) {
  return (
    <div className="field">
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field__required">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="field__error">
          <Icon name="alert" size={13} strokeWidth={2.2} />
          {error}
        </p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  );
}

export function Input({ invalid, className, ...rest }) {
  return <input className={cx('input', invalid && 'input--invalid', className)} {...rest} />;
}

export function Textarea({ invalid, className, ...rest }) {
  return (
    <textarea className={cx('textarea', invalid && 'textarea--invalid', className)} {...rest} />
  );
}

export function Select({ invalid, className, children, ...rest }) {
  return (
    <select className={cx('select', invalid && 'select--invalid', className)} {...rest}>
      {children}
    </select>
  );
}

/* --------------------------------------------------------------- Alert -- */

export function Alert({ tone = 'info', title, icon, children }) {
  const fallbackIcon =
    icon ?? { success: 'checkCircle', danger: 'alert', warning: 'alert', info: 'info' }[tone];
  return (
    <div className={cx('alert', `alert--${tone}`)} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className="alert__icon">
        <Icon name={fallbackIcon} size={17} />
      </span>
      <div>
        {title && <div className="alert__title">{title}</div>}
        <div>{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Breadcrumbs -- */

export function Breadcrumbs({ trail }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {trail.map((crumb, i) => {
        const last = i === trail.length - 1;
        return (
          <span key={`${crumb.label}-${i}`} className="row" style={{ gap: 'var(--sp-2)' }}>
            {i > 0 && (
              <span className="breadcrumbs__sep" aria-hidden="true">
                <Icon name="chevronRight" size={13} />
              </span>
            )}
            {last || !crumb.to ? (
              <span className="breadcrumbs__current" aria-current={last ? 'page' : undefined}>
                {crumb.label}
              </span>
            ) : (
              <Link to={crumb.to}>{crumb.label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------- Stepper -- */

export function QuantityStepper({ value, min = 1, max = 99, onChange, size, disabled }) {
  return (
    <div className={cx('stepper', size === 'sm' && 'stepper--sm')}>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Icon name="minus" size={14} strokeWidth={2.4} />
      </button>
      <span className="stepper__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Icon name="plus" size={14} strokeWidth={2.4} />
      </button>
    </div>
  );
}

/* --------------------------------------------------------------- Price -- */

export const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function Price({ now, was, off, size }) {
  const showWas = was && Number(was) > Number(now);
  return (
    <span className={cx('price', size === 'lg' && 'price--lg')}>
      <span className="price__now">{formatPrice(now)}</span>
      {showWas && <span className="price__was">{formatPrice(was)}</span>}
      {showWas && off > 0 && <span className="price__off">{off}% off</span>}
    </span>
  );
}

/* ------------------------------------------------------------ Skeleton -- */

export function Skeleton({ variant = 'text', width, height, style, className }) {
  return (
    <div
      className={cx('skeleton', `skeleton--${variant}`, className)}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card card--flat" style={{ overflow: 'hidden' }}>
      <Skeleton variant="block" style={{ aspectRatio: '1 / 1', borderRadius: 0 }} />
      <div style={{ padding: 'var(--sp-4)' }}>
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="90%" style={{ marginTop: 8 }} />
        <Skeleton variant="text" width="60%" style={{ marginTop: 6 }} />
        <Skeleton variant="block" height={38} style={{ marginTop: 16 }} />
      </div>
    </div>
  );
}

/* --------------------------------------------------------- EmptyState -- */

export function EmptyState({ icon = 'box', title, children, actions }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">
        <Icon name={icon} size={30} strokeWidth={1.6} />
      </div>
      <h3 className="empty-state__title">{title}</h3>
      {children && <p className="empty-state__text">{children}</p>}
      {actions && <div className="empty-state__actions">{actions}</div>}
    </div>
  );
}

/* --------------------------------------------------------- TrustStrip -- */

const DEFAULT_PROMISES = [
  { icon: 'shield', title: '100% genuine', text: 'Sourced from licensed distributors' },
  { icon: 'truck', title: 'Fast delivery', text: 'Same-day dispatch in metro cities' },
  { icon: 'percent', title: 'Everyday savings', text: 'Up to 25% off on medicines' },
  { icon: 'stethoscope', title: 'Pharmacist support', text: 'Talk to an expert, any day' },
];

export function TrustStrip({ items = DEFAULT_PROMISES }) {
  return (
    <div className="trust-strip">
      {items.map((item) => (
        <div className="trust-strip__item" key={item.title}>
          <span className="trust-strip__icon">
            <Icon name={item.icon} size={19} />
          </span>
          <div>
            <div className="trust-strip__title">{item.title}</div>
            <div className="trust-strip__text">{item.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------ ProgressSteps -- */

export function ProgressSteps({ steps, current }) {
  return (
    <div className="progress-steps">
      {steps.map((label, i) => (
        <Fragmentish key={label}>
          {i > 0 && (
            <span
              className={cx('progress-steps__line', i <= current && 'progress-steps__line--done')}
            />
          )}
          <span
            className={cx(
              'progress-step',
              i < current && 'progress-step--done',
              i === current && 'progress-step--active',
            )}
          >
            <span className="progress-step__dot">
              {i < current ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}
            </span>
            {label}
          </span>
        </Fragmentish>
      ))}
    </div>
  );
}

// Small helper so ProgressSteps can emit two siblings per iteration.
function Fragmentish({ children }) {
  return <>{children}</>;
}
