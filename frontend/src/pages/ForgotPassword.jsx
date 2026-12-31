import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Alert, Button, Card, Field, Input } from '../components/ui';
import { api } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';

export default function ForgotPassword() {
  usePageTitle('Reset your password');

  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container container--tight page">
      <Card variant="raised" className="auth__card">
        {sent ? (
          <div className="text-center">
            <div className="empty-state__icon" style={{ marginInline: 'auto' }}>
              <Icon name="mail" size={28} />
            </div>
            <h1 className="auth__card-title">Check your email</h1>
            <p className="auth__card-sub">
              If an account exists for <strong>{email}</strong>, a reset link is on its way.
              It expires in a few hours.
            </p>
            <Button as="link" to="/login" block size="lg">
              Back to sign in
            </Button>
          </div>
        ) : (
          <>
            <h1 className="auth__card-title">Reset your password</h1>
            <p className="auth__card-sub">
              Enter the email address on your account and we will send you a link to set a
              new password.
            </p>

            {error && (
              <div style={{ marginBottom: 'var(--sp-5)' }}>
                <Alert tone="danger">{error}</Alert>
              </div>
            )}

            <form onSubmit={submit} noValidate>
              <Field label="Email address" htmlFor="email" required>
                <div className="input-group">
                  <span className="input-group__icon">
                    <Icon name="mail" size={17} />
                  </span>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    autoFocus
                    placeholder="you@example.com"
                  />
                </div>
              </Field>

              <Button
                type="submit"
                block
                size="lg"
                loading={submitting}
                disabled={!email.trim()}
                style={{ marginTop: 'var(--sp-5)' }}
              >
                Send reset link
              </Button>
            </form>

            <p className="auth__foot">
              Remembered it?{' '}
              <Link to="/login" className="link">
                Back to sign in
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
