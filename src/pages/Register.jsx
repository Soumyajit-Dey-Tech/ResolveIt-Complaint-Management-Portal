import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [strength, setStrength] = useState(null);

  useEffect(() => {
    if (!password) { setStrength(null); return; }
    const t = setTimeout(() => {
      api.post('/auth/check-password-strength', { password }).then(d => setStrength(d)).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [password]);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await register(name, email, password);
      nav('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="container" style={{ maxWidth: 420, padding: '64px 16px' }}>
      <div className="card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Create account</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 24 }}>Join ResolveIT to submit and track complaints.</p>
        <form onSubmit={submit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full name</label>
            <input id="reg-name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="reg-password">Password (min 6 chars)</label>
            <input id="reg-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            {strength && <div style={{ fontSize: 12, marginTop: 4, color: 'var(--color-text-secondary)' }}>Strength: {strength.label} ({strength.score}/5)</div>}
          </div>
          {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating…' : 'Register'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 14, color: 'var(--color-text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Log in</Link>
        </p>
      </div>
    </div>
  );
}