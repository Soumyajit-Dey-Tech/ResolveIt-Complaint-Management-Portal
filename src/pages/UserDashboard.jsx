import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

function badgeClass(s) {
  const map = { 'Received': 'received', 'Assigned': 'assigned', 'In Progress': 'inprogress', 'Awaiting User Information': 'awaiting', 'Resolved': 'resolved', 'Reopened': 'reopened', 'Closed': 'closed', 'Rejected': 'rejected' };
  return `badge badge-${map[s] || 'received'}`;
}

export default function UserDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const load = () => {
    api.get('/stats/overview').then(setStats).catch(() => {});
    api.get('/complaints?limit=5').then(d => setRecent(d.complaints)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [autoRefresh]);

  return (
    <div>
      <div className="page-header">
        <h1>Welcome, {user?.name}</h1>
        <p>Here's an overview of your complaints.</p>
      </div>
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <div className="card stat-card"><div className="label">Total submitted</div><div className="value">{stats?.total ?? '—'}</div></div>
        <div className="card stat-card"><div className="label">Awaiting action</div><div className="value">{stats?.awaiting ?? '—'}</div></div>
        <div className="card stat-card"><div className="label">In progress</div><div className="value">{stats?.inProgress ?? '—'}</div></div>
        <div className="card stat-card"><div className="label">Resolved</div><div className="value">{stats?.resolved ?? '—'}</div></div>
      </div>
      <div style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
        <Link to="/submit" className="btn btn-primary">Submit New Complaint</Link>
        <label style={{ fontSize: 13 }}><input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-refresh</label>
      </div>
      <div className="card" style={{ padding: 20 }}>
        <h3 style={{ marginTop: 0 }}>Recent complaints</h3>
        {recent.length === 0 ? (
          <div className="empty-state"><h3>No complaints yet</h3><p>Submit your first complaint to get started.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Reference</th><th>Title</th><th>Department</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {recent.map(c => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{c.reference_number}</td>
                    <td><Link to={`/complaints/${c.id}`}>{c.title}</Link></td>
                    <td>{c.department?.name}</td>
                    <td className={`prio-${c.priority}`}>{c.priority}</td>
                    <td><span className={badgeClass(c.status)}>{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
