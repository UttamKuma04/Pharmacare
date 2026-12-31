import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import AuthAside from '../components/AuthAside';
import ResendActivation from '../components/ResendActivation';
import { Alert, Button, Card, Field, Input } from '../components/ui';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';

const EMPTY = {
  first_name: '',
  last_name: '',
  username: '',
  email: '',
  password: '',
  confirm: '',
};

export default function Register() {
  usePageTitle('Create an account');
  const [searchParams] = useSearchParams();
  const { isAuthenticated, loading } = useAuth();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  const next = searchParams.get('next') || '/';

  if (!loading && isAuthenticated) return <Navigate to={next} replace />;

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined, detail: undefined }));
  };

  const validate = () => {
    const next_ = {};
    if (!form.first_name.trim()) next_.first_name = 'Enter your first name.';
    if (!form.last_name.trim()) next_.last_name = 'Enter your last name.';
    if (form.username.trim().length < 3)
      next_.username = 'Pick a username of at least 3 characters.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim()))
      next_.email = 'Enter a valid email address.';
    if (form.password.length < 8)
      next_.password = 'Use at least 8 characters.';
    if (form.password !== form.confirm)
      next_.confirm = 'The two passwords do not match.';
    setErrors(next_);
    return Object.keys(next_).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await api.register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setDone(result);
    } catch (err) {
      setErrors({ ...err.fieldErrors, detail: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="container container--tight page">
        <Card variant="raised" className="auth__card text-center">
          <div className="empty-state__icon" style={{ marginInline: 'auto' }}>
            <Icon name={done.email_sent ? 'mail' : 'alert'} size={28} />
          </div>
          <h1 className="auth__card-title">
            {done.email_sent ? 'Check your inbox' : 'One more step'}
          </h1>
          <p className="auth__card-sub">{done.detail}</p>
          {done.email_sent && (
            <p className="text-sm text-muted">
              We sent an activation link to <strong>{form.email}</strong>. Open it to finish
              setting up your account.
            </p>
          )}
          <ResendActivation account={{ username: form.username.trim() }} />
          <Button as="link" to="/login" block size="lg" style={{ marginTop: 'var(--sp-6)' }}>
            Go to sign in
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="auth">
        <AuthAside
          title="Create your account"
          text="One account for prescriptions, refills and deliveries — with a pharmacist reviewing every order."
        />

        <Card variant="raised" className="auth__card">
          <h1 className="auth__card-title">Create an account</h1>
          <p className="auth__card-sub">It takes under a minute.</p>

          {errors.detail && (
            <div style={{ marginBottom: 'var(--sp-5)' }}>
              <Alert tone="danger">{errors.detail}</Alert>
            </div>
          )}

          <form onSubmit={submit} noValidate>
            <div className="checkout-grid">
              <Field label="First name" htmlFor="first_name" required error={errors.first_name}>
                <Input
                  id="first_name"
                  value={form.first_name}
                  onChange={update('first_name')}
                  invalid={Boolean(errors.first_name)}
                  autoComplete="given-name"
                />
              </Field>
              <Field label="Last name" htmlFor="last_name" required error={errors.last_name}>
                <Input
                  id="last_name"
                  value={form.last_name}
                  onChange={update('last_name')}
                  invalid={Boolean(errors.last_name)}
                  autoComplete="family-name"
                />
              </Field>
            </div>

            <Field label="Username" htmlFor="username" required error={errors.username}>
              <Input
                id="username"
                value={form.username}
                onChange={update('username')}
                invalid={Boolean(errors.username)}
                autoComplete="username"
              />
            </Field>

            <Field
              label="Email address"
              htmlFor="email"
              required
              error={errors.email}
              hint="We send the activation link and order updates here."
            >
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={update('email')}
                invalid={Boolean(errors.email)}
                autoComplete="email"
              />
            </Field>

            <Field
              label="Password"
              htmlFor="password"
              required
              error={errors.password}
              hint="At least 8 characters, not entirely numeric."
            >
              <div className="input-group">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  invalid={Boolean(errors.password)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-group__action"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
            </Field>

            <Field label="Confirm password" htmlFor="confirm" required error={errors.confirm}>
              <Input
                id="confirm"
                type={showPassword ? 'text' : 'password'}
                value={form.confirm}
                onChange={update('confirm')}
                invalid={Boolean(errors.confirm)}
                autoComplete="new-password"
              />
            </Field>

            <Button
              type="submit"
              block
              size="lg"
              loading={submitting}
              style={{ marginTop: 'var(--sp-5)' }}
            >
              Create account
            </Button>

            <p className="text-xs text-subtle text-center" style={{ marginTop: 'var(--sp-3)' }}>
              By creating an account you agree to our{' '}
              <Link to="/legal/terms" className="link">
                terms
              </Link>{' '}
              and{' '}
              <Link to="/legal/privacy" className="link">
                privacy policy
              </Link>
              .
            </p>
          </form>

          <p className="auth__foot">
            Already registered?{' '}
            <Link to={`/login?next=${encodeURIComponent(next)}`} className="link">
              Sign in instead
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
