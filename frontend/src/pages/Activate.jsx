import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Button, Card } from '../components/ui';
import ResendActivation from '../components/ResendActivation';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';

export default function Activate() {
  usePageTitle('Activating your account');
  const { uid, token } = useParams();
  const { setUser } = useAuth();

  const [state, setState] = useState({ status: 'working' });

  // The link works once, and StrictMode runs effects twice in development.
  const requested = useRef(null);

  useEffect(() => {
    if (requested.current === token) return;
    requested.current = token;
    api
      .activate(uid, token)
      .then((data) => {
        setUser(data.user);
        setState({ status: 'done', user: data.user });
      })
      .catch((err) => setState({ status: 'failed', message: err.message }));
  }, [uid, token, setUser]);

  return (
    <div className="container container--tight page">
      <Card variant="raised" className="auth__card text-center">
        {state.status === 'working' && (
          <>
            <div className="rx-analysing__spinner" />
            <h1 className="auth__card-title">Activating your account…</h1>
            <p className="auth__card-sub">This only takes a moment.</p>
          </>
        )}

        {state.status === 'done' && (
          <>
            <div
              className="empty-state__icon"
              style={{
                marginInline: 'auto',
                background: 'var(--c-success-50)',
                color: 'var(--c-success-500)',
              }}
            >
              <Icon name="checkCircle" size={30} />
            </div>
            <h1 className="auth__card-title">You are all set</h1>
            <p className="auth__card-sub">
              Welcome to PharmaCare, {state.user.first_name || state.user.username}. Your
              account is active and you are signed in.
            </p>
            <div className="empty-state__actions" style={{ justifyContent: 'center' }}>
              <Button as="link" to="/medicines" size="lg">
                Start shopping
              </Button>
              <Button as="link" to="/account" size="lg" variant="secondary">
                View my account
              </Button>
            </div>
          </>
        )}

        {state.status === 'failed' && (
          <>
            <div
              className="empty-state__icon"
              style={{
                marginInline: 'auto',
                background: 'var(--c-danger-50)',
                color: 'var(--c-danger-500)',
              }}
            >
              <Icon name="alert" size={30} />
            </div>
            <h1 className="auth__card-title">That link did not work</h1>
            <p className="auth__card-sub">{state.message}</p>
            <p className="text-sm text-muted">
              Activation links expire and work only once. Sign in if your account is already
              active, or get a new link below.
            </p>
            <ResendActivation account={{ uid }} />
            <div
              className="empty-state__actions"
              style={{ justifyContent: 'center', marginTop: 'var(--sp-5)' }}
            >
              <Link to="/login" className="btn btn--outline btn--lg">
                Sign in
              </Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
