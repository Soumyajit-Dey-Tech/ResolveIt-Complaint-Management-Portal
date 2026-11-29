import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const u = await login(email, password);
      if (u.role === 'admin') nav('/admin');
      else if (u.role === 'authority') nav('/authority');
      else nav('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="container" style={{ maxWidth: 420, padding: '64px 16px' }}>
      <div className="card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: 24, marginBottom: 4 }}>Welcome back</h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 24 }}>Log in to your ResolveIT account.</p>
        <form onSubmit={submit}>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}
          <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in…' : 'Log In'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: 14, color: 'var(--color-text-secondary)' }}>
          No account? <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Register</Link>
        </p>
        <div style={{ marginTop: 20, padding: 12, background: 'var(--color-bg)', borderRadius: 8, fontSize: 12, color: 'var(--color-text-secondary)' }}>
          Demo: admin@resolveit.local / Admin@123 · it@resolveit.local / Authority@123 · user@resolveit.local / User@123
        </div>
      </div>
    </div>
  );
}