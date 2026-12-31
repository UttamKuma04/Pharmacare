import Icon from './Icon';

const BENEFITS = [
  {
    icon: 'package',
    title: 'One-tap reorders',
    text: 'Your order history keeps every past medicine ready to re-add.',
  },
  {
    icon: 'file',
    title: 'Prescriptions on file',
    text: 'Upload once and reuse it for refills without re-sending photos.',
  },
  {
    icon: 'truck',
    title: 'Live delivery tracking',
    text: 'Know exactly when a pharmacist dispatched your order.',
  },
  {
    icon: 'percent',
    title: 'Member pricing',
    text: 'Account holders see discounted prices across the catalogue.',
  },
];

/** The reassurance column shown beside sign-in and registration forms. */
export default function AuthAside({ title, text }) {
  return (
    <aside className="auth__aside">
      <h1 className="auth__title">{title}</h1>
      <p className="auth__text">{text}</p>

      <div className="auth__benefits">
        {BENEFITS.map((benefit) => (
          <div className="auth__benefit" key={benefit.title}>
            <span className="auth__benefit-icon">
              <Icon name={benefit.icon} size={19} />
            </span>
            <div>
              <div className="auth__benefit-title">{benefit.title}</div>
              <div className="auth__benefit-text">{benefit.text}</div>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
