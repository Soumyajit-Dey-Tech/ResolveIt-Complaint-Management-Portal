import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

function badgeClass(s) {
  const map = { 'Received': 'received', 'Assigned': 'assigned', 'In Progress': 'inprogress', 'Awaiting User Information': 'awaiting', 'Resolved': 'resolved', 'Reopened': 'reopened', 'Closed': 'closed', 'Rejected': 'rejected' };
  return `badge badge-${map[s] || 'received'}`;
}

export default function AuthorityDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (search) params.set('search', search);
      const [s, c] = await Promise.all([api.get('/stats/overview'), api.get('/complaints?' + params.toString())]);
      setStats(s); setComplaints(c.complaints);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Authority Dashboard</h1>
        <p>Department: {user?.department_id ? 'your department' : '—'}. Manage assigned complaints.</p>
      </div>
      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        <div className="card stat-card"><div className="label">Total assigned</div><div className="value">{stats?.total ?? '—'}</div></div>
        <div className="card stat-card"><div className="label">Newly received</div><div className="value">{stats?.byStatus?.Received ?? 0}</div></div>
        <div className="card stat-card"><div className="label">High/Urgent</div><div className="value">{(stats?.byPriority?.High ?? 0) + (stats?.byPriority?.Urgent ?? 0)}</div></div>
        <div className="card stat-card"><div className="label">Overdue</div><div className="value" style={{ color: 'var(--color-danger)' }}>{stats?.overdue ?? 0}</div></div>
        <div className="card stat-card"><div className="label">In progress</div><div className="value">{stats?.inProgress ?? '—'}</div></div>
        <div className="card stat-card"><div className="label">Resolved</div><div className="value">{stats?.resolved ?? '—'}</div></div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10 }}>
          <input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['Received','Assigned','In Progress','Awaiting User Information','Resolved','Reopened','Closed'].map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="">All priorities</option>
            {['Low','Medium','High','Urgent'].map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div style={{ marginTop: 10 }}>
          <button className="btn btn-primary btn-sm" onClick={load}>Apply</button>
        </div>
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 48 }}><span className="spinner" /></div> : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Reference</th><th>Title</th><th>Priority</th><th>Status</th><th>Created</th><th></th></tr></thead>
              <tbody>
                {complaints.map(c => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{c.reference_number}</td>
                    <td>{c.title}</td>
                    <td className={`prio-${c.priority}`}>{c.priority}</td>
                    <td><span className={badgeClass(c.status)}>{c.status}</span></td>
                    <td style={{ fontSize: 12 }}>{c.created_at?.slice(0, 10)}</td>
                    <td><Link to={`/complaints/${c.id}`} className="btn btn-ghost btn-sm">Manage</Link></td>
                  </tr>
                ))}
                {complaints.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No complaints</h3></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
