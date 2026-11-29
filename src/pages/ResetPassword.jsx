import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../api';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.post('/auth/reset-password', { token, new_password: pw });
      setMsg('Password reset. You can now log in.');
    } catch (e) { setErr(e.message); }
  };
  const forgot = async (e) => {
    e.preventDefault();
    const email = prompt('Enter your email:');
    if (!email) return;
    try {
      await api.post('/auth/forgot-password', { email });
      setMsg('If the email exists, a reset link has been sent.');
    } catch (e) { setErr(e.message); }
  };
  return (
    <div className="container" style={{ maxWidth: 420, padding: '64px 16px' }}>
      <div className="card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Reset Password</h1>
        {token ? (
          <form onSubmit={submit}>
            <div className="form-group">
              <label>New password</label>
              <input type="password" value={pw} onChange={e => setPw(e.target.value)} required minLength={6} />
            </div>
            {err && <div className="form-error" style={{ marginBottom: 12 }}>{err}</div>}
            {msg && <div className="form-success" style={{ marginBottom: 12 }}>{msg}</div>}
            <button className="btn btn-primary" style={{ width: '100%' }} type="submit">Reset</button>
          </form>
        ) : (
          <>
            <p style={{ color: 'var(--color-text-secondary)' }}>Request a reset link by email.</p>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={forgot}>Send reset link</button>
            {msg && <div className="form-success" style={{ marginTop: 12 }}>{msg}</div>}
            {err && <div className="form-error" style={{ marginTop: 12 }}>{err}</div>}
          </>
        )}
        <p style={{ marginTop: 16, fontSize: 14 }}><Link to="/login" style={{ color: 'var(--color-primary)' }}>Back to login</Link></p>
      </div>
    </div>
  );
}