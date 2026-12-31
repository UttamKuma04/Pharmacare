import { useState } from 'react';
import { Alert, Button } from './ui';
import { api } from '../api/client';

/** Requests a fresh activation link. `account` is `{ username }` or `{ uid }`. */
export default function ResendActivation({ account }) {
  const [result, setResult] = useState(null);
  const [sending, setSending] = useState(false);

  const resend = async () => {
    setSending(true);
    setResult(null);
    try {
      const data = await api.resendActivation(account);
      setResult({ tone: 'success', text: data.detail });
    } catch (err) {
      setResult({ tone: 'danger', text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ marginBlock: 'var(--sp-5)' }}>
      {result && (
        <div style={{ marginBottom: 'var(--sp-3)' }}>
          <Alert tone={result.tone}>{result.text}</Alert>
        </div>
      )}
      <Button type="button" variant="secondary" block loading={sending} onClick={resend}>
        Send a new activation link
      </Button>
    </div>
  );
}
