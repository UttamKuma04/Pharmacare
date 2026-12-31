import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Alert, Button, Card, Field, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';
import AuthAside from '../components/AuthAside';
import ResendActivation from '../components/ResendActivation';

export default function Login() {
  usePageTitle('Sign in');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated, loading } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // Username of an account that exists but was never activated.
  const [pending, setPending] = useState(null);

  const next = searchParams.get('next') || '/';

  if (!loading && isAuthenticated) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setPending(null);
    setSubmitting(true);
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.first_name || user.username}`);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.data?.code === 'not_activated') setPending(form.username);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="auth">
        <AuthAside
          title="Welcome back"
          text="Sign in to reorder medicines in a tap, track live deliveries and keep every prescription in one place."
        />

        <Card variant="raised" className="auth__card">
          <h1 className="auth__card-title">Sign in</h1>
          <p className="auth__card-sub">Use your PharmaCare account to continue.</p>

          {error && (
            <div style={{ marginBottom: 'var(--sp-5)' }}>
              <Alert tone="danger">{error}</Alert>
            </div>
          )}

          {pending && <ResendActivation key={pending} account={{ username: pending }} />}

          <form onSubmit={submit} noValidate>
            <Field label="Username" htmlFor="username" required>
              <Input
                id="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                autoComplete="username"
                autoFocus
                placeholder="Your username"
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="input-group">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  autoComplete="current-password"
                  placeholder="••••••••"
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

            <div className="row row--between" style={{ marginTop: 'var(--sp-3)' }}>
              <span />
              <Link to="/forgot-password" className="link text-sm">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              block
              size="lg"
              loading={submitting}
              style={{ marginTop: 'var(--sp-5)' }}
            >
              Sign in
            </Button>
          </form>

          <p className="auth__foot">
            New to PharmaCare?{' '}
            <Link to={`/register?next=${encodeURIComponent(next)}`} className="link">
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
