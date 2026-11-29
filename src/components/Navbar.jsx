import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { api } from '../api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t, lang, setLanguage } = useI18n();
  const nav = useNavigate();
  const [unread, setUnread] = useState(0);
  const [dark, setDark] = useState(localStorage.getItem('resolveit_theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('resolveit_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    if (!user) { setUnread(0); return; }
    const load = () => api.get('/notifications').then(d => setUnread(d.unreadCount)).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [user]);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="logo-mark">R</span>
          ResolveIT
        </Link>
        <nav className="navbar-links">
          <Link to="/">{t('home')}</Link>
          <Link to="/#how">How It Works</Link>
          <Link to="/submit">{t('submit')}</Link>
          <Link to="/track">{t('track')}</Link>
          <Link to="/help">{t('help')}</Link>
          {user ? (
            <>
              <Link to="/dashboard">{t('dashboard')}</Link>
              <Link to="/notifications">{t('notifications')}{unread > 0 ? ` (${unread})` : ''}</Link>
              <Link to="/profile">Profile</Link>
              <button onClick={() => { logout(); nav('/'); }}>{t('logout')}</button>
            </>
          ) : (
            <>
              <Link to="/login">{t('login')}</Link>
              <Link to="/register">{t('register')}</Link>
            </>
          )}
          <select value={lang} onChange={e => setLanguage(e.target.value)} style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--color-border)', background: 'transparent' }}>
            <option value="en">EN</option>
            <option value="hi">HI</option>
            <option value="bn">BN</option>
          </select>
          <button onClick={() => setDark(d => !d)} className="btn btn-ghost btn-sm" title="Toggle theme">{dark ? '☀' : '☾'}</button>
          <Link to="/submit" className="cta btn-primary btn">{t('raise')}</Link>
        </nav>
      </div>
    </header>
  );
}