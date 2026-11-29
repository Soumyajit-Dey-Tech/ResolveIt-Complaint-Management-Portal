import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [totpMsg, setTotpMsg] = useState('');

  useEffect(() => { setName(user?.name || ''); }, [user]);

  const saveName = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      const d = await api.put('/auth/profile', { name });
      setUser(d.user);
      setMsg('Profile updated.');
    } catch (e) { setErr(e.message); }
  };

  const changePw = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.post('/auth/change-password', { current_password: current, new_password: next });
      setCurrent(''); setNext('');
      setMsg('Password changed.');
    } catch (e) { setErr(e.message); }
  };

  const setup2fa = async () => {
    setTotpMsg('');
    try {
      const d = await api.post('/auth/2fa/setup');
      setTotpSecret(d.secret);
      setTotpMsg('Scan secret in authenticator app, then enter code to verify.');
    } catch (e) { setTotpMsg(e.message); }
  };
  const verify2fa = async () => {
    try {
      await api.post('/auth/2fa/verify', { token: totpCode });
      setTotpMsg('2FA enabled.');
      setTotpSecret('');
      setTotpCode('');
    } catch (e) { setTotpMsg(e.message); }
  };
  const disable2fa = async () => {
    try { await api.post('/auth/2fa/disable'); setTotpMsg('2FA disabled.'); } catch (e) { setTotpMsg(e.message); }
  };

  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 560 }}>
      <div className="page-header"><h1>Profile</h1><p>Manage your account.</p></div>
      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Account info</h3>
        <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginBottom: 12 }}>
          <div>Email: {user?.email}</div>
          <div>Role: {user?.role}</div>
        </div>
        <form onSubmit={saveName}>
          <div className="form-group">
            <label>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <button className="btn btn-primary btn-sm" type="submit">Save name</button>
        </form>
      </div>
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ marginTop: 0 }}>Change password</h3>
        <form onSubmit={changePw}>
          <div className="form-group">
            <label>Current password</label>
            <input type="password" value={current} onChange={e => setCurrent(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>New password (min 6)</label>
            <input type="password" value={next} onChange={e => setNext(e.target.value)} required minLength={6} />
          </div>
          <button className="btn btn-primary btn-sm" type="submit">Change password</button>
        </form>
      </div>
      <div className="card" style={{ padding: 24, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Two-Factor Authentication</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={setup2fa}>Setup 2FA</button>
          <button className="btn btn-ghost btn-sm" onClick={disable2fa}>Disable 2FA</button>
        </div>
        {totpSecret && (
          <>
            <div style={{ fontSize: 12, fontFamily: 'monospace', background: 'var(--color-bg)', padding: 8, borderRadius: 6, marginBottom: 8, wordBreak: 'break-all' }}>{totpSecret}</div>
            <input value={totpCode} onChange={e => setTotpCode(e.target.value)} placeholder="Enter 6-digit code" style={{ marginBottom: 8 }} />
            <button className="btn btn-primary btn-sm" onClick={verify2fa}>Verify</button>
          </>
        )}
        {totpMsg && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--color-text-secondary)' }}>{totpMsg}</div>}
      </div>

      {(msg || err) && <div style={{ marginTop: 12 }} className={err ? 'form-error' : 'form-success'}>{err || msg}</div>}
    </div>
  );
}