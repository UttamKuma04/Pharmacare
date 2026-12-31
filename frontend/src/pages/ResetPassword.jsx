import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Alert, Button, Card, Field, Input } from '../components/ui';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';

export default function ResetPassword() {
  usePageTitle('Choose a new password');
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();

    if (password.length < 8) {
      setErrors({ password: 'Use at least 8 characters.' });
      return;
    }
    if (password !== confirm) {
      setErrors({ confirm: 'The two passwords do not match.' });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await api.confirmPasswordReset(uid, token, password);
      toast.success('Password updated — sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrors({ ...err.fieldErrors, detail: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container container--tight page">
      <Card variant="raised" className="auth__card">
        <h1 className="auth__card-title">Choose a new password</h1>
        <p className="auth__card-sub">
          Pick something you have not used on PharmaCare before.
        </p>

        {errors.detail && (
          <div style={{ marginBottom: 'var(--sp-5)' }}>
            <Alert tone="danger">
              {errors.detail}{' '}
              <Link to="/forgot-password" className="link">
                Request a fresh link
              </Link>
              .
            </Alert>
          </div>
        )}

        <form onSubmit={submit} noValidate>
          <Field
            label="New password"
            htmlFor="password"
            required
            error={errors.password}
            hint="At least 8 characters, not entirely numeric."
          >
            <div className="input-group">
              <Input
                id="password"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                invalid={Boolean(errors.password)}
                autoComplete="new-password"
                autoFocus
              />
              <button
                type="button"
                className="input-group__action"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                <Icon name={show ? 'eyeOff' : 'eye'} size={17} />
              </button>
            </div>
          </Field>

          <Field label="Confirm new password" htmlFor="confirm" required error={errors.confirm}>
            <Input
              id="confirm"
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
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
            Update password
          </Button>
        </form>
      </Card>
    </div>
  );
}
