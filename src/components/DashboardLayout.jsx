import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ navItems }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="sidebar-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link to="/">ResolveIT</Link>
        </div>
        {navItems.map((section, i) => (
          <div key={i}>
            {section.title && <div className="sidebar-section">{section.title}</div>}
            <nav>
              {section.items.map(it => (
                <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => isActive ? 'active' : ''}>
                  {it.label}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
        <div style={{ marginTop: 'auto', padding: '16px 12px', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 8 }}>{user?.email}</div>
          <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={() => { logout(); nav('/'); }}>Logout</button>
        </div>
      </aside>
      <main className="main-area">
        <Outlet />
      </main>
    </div>
  );
}