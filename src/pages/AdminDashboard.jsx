import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from 'recharts';
import { useReveal } from '../hooks/useReveal';

function badgeClass(s) {
  const map = { 'Received': 'received', 'Assigned': 'assigned', 'In Progress': 'inprogress', 'Awaiting User Information': 'awaiting', 'Resolved': 'resolved', 'Reopened': 'reopened', 'Closed': 'closed', 'Rejected': 'rejected' };
  return `badge badge-${map[s] || 'received'}`;
}

const COLORS = ['#24483F', '#4a7c6f', '#6E7972', '#b8860b', '#b33a3a', '#2f5f7a', '#8a6a1f'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cFilters, setCFilters] = useState({ search: '', status: '', priority: '', department_id: '', dateFrom: '', dateTo: '' });
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [selected, setSelected] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, c, u, d] = await Promise.all([
        api.get('/stats/overview'),
        api.get('/complaints?limit=100'),
        api.get('/users'),
        api.get('/departments'),
      ]);
      setStats(s); setComplaints(c.complaints); setUsers(u.users); setDepartments(d.departments);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadAll(); }, []);
  useReveal('.reveal', [loading]);
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(loadAll, 30000);
    return () => clearInterval(t);
  }, [autoRefresh]);

  const loadComplaints = async () => {
    const params = new URLSearchParams({ limit: '100' });
    if (cFilters.search) params.set('search', cFilters.search);
    if (cFilters.status) params.set('status', cFilters.status);
    if (cFilters.priority) params.set('priority', cFilters.priority);
    if (cFilters.department_id) params.set('department_id', cFilters.department_id);
    const d = await api.get('/complaints?' + params.toString());
    let rows = d.complaints;
    if (cFilters.dateFrom) rows = rows.filter(c => (c.created_at || '') >= cFilters.dateFrom);
    if (cFilters.dateTo) rows = rows.filter(c => (c.created_at || '').slice(0,10) <= cFilters.dateTo);
    setComplaints(rows);
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try { await api.del(`/users/${id}`); await loadAll(); } catch (e) { alert(e.message); }
  };

  const deleteDept = async (id) => {
    if (!confirm('Delete this department?')) return;
    try { await api.del(`/departments/${id}`); await loadAll(); } catch (e) { alert(e.message); }
  };

  const addDept = async () => {
    const name = prompt('Department name:');
    if (!name) return;
    const description = prompt('Description (optional):') || '';
    try { await api.post('/departments', { name, description }); await loadAll(); } catch (e) { alert(e.message); }
  };

  const addUser = async () => {
    const name = prompt('User name:');
    if (!name) return;
    const email = prompt('Email:');
    if (!email) return;
    const role = prompt('Role (user/authority/admin):', 'user');
    let department_id = null;
    if (role === 'authority') {
      const did = prompt('Department ID:');
      department_id = did ? Number(did) : null;
    }
    try { await api.post('/users', { name, email, role, department_id, password: 'ChangeMe@123' }); await loadAll(); alert('Created with password ChangeMe@123'); } catch (e) { alert(e.message); }
  };

  const exportCsv = () => {
    window.open('/api/complaints/export/csv', '_blank');
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 48 }}><span className="spinner" /></div>;

  const deptChartData = (stats?.departmentDistribution || []).map(d => ({ name: d.department, count: d.count }));
  const prioData = Object.entries(stats?.byPriority || {}).map(([name, value]) => ({ name, value }));
  const trendData = (stats?.trends || []).map(t => ({ date: t.d?.slice(5), count: t.count }));

  return (
    <div>
      <div className="page-header">
        <h1>Administrator Dashboard</h1>
        <p>Manage complaints, users, departments, and reports.</p>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {['overview', 'complaints', 'users', 'departments'].map(t => (
          <button key={t} className={tab === t ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
        <label style={{ marginLeft: 'auto', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
          <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-refresh
        </label>
        <button className="btn btn-secondary btn-sm" onClick={exportCsv}>Export CSV</button>
        <button className="btn btn-ghost btn-sm" onClick={async () => { try { const r = await api.post('/complaints/escalate-overdue'); alert(`Escalated ${r.escalated} complaint(s).`); await loadAll(); } catch (e) { alert(e.message); } }}>Escalate overdue</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { const days = prompt('Purge complaints older than how many days? (min 30)', '365'); if (!days) return; api.post('/admin/purge', { days: Number(days) }).then(r => { alert(`Purged ${r.purged} complaint(s).`); loadAll(); }).catch(e => alert(e.message)); }}>Purge old</button>
        <button className="btn btn-ghost btn-sm" onClick={async () => {
          try {
            const token = localStorage.getItem('resolveit_token');
            const res = await fetch('/api/admin/backup', { headers: { Authorization: `Bearer ${token}` } });
            if (!res.ok) throw new Error('Backup failed');
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'resolveit-backup.db'; a.click();
            URL.revokeObjectURL(url);
          } catch (e) { alert(e.message); }
        }}>Backup DB</button>
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid grid-4" style={{ marginBottom: 24 }}>
            <div className="card stat-card reveal"><div className="label">Total complaints</div><div className="value">{stats?.total ?? 0}</div></div>
            <div className="card stat-card"><div className="label">Pending/New</div><div className="value">{stats?.awaiting ?? 0}</div></div>
            <div className="card stat-card"><div className="label">In progress</div><div className="value">{stats?.inProgress ?? 0}</div></div>
            <div className="card stat-card"><div className="label">Resolved</div><div className="value">{stats?.resolved ?? 0}</div></div>
            <div className="card stat-card"><div className="label">Overdue</div><div className="value" style={{ color: 'var(--color-danger)' }}>{stats?.overdue ?? 0}</div></div>
            <div className="card stat-card"><div className="label">Reopened</div><div className="value">{stats?.reopened ?? 0}</div></div>
            <div className="card stat-card"><div className="label">Avg resolution (hrs)</div><div className="value">{stats?.avgResolutionHours ?? '—'}</div></div>
            <div className="card stat-card"><div className="label">Users</div><div className="value">{users.length}</div></div>
          </div>
          <div className="grid grid-2" style={{ marginBottom: 24 }}>
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ marginTop: 0 }}>Department distribution</h3>
              {deptChartData.length === 0 ? <div className="empty-state"><p>No data</p></div> : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={deptChartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#24483F" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ marginTop: 0 }}>Priority distribution</h3>
              {prioData.length === 0 ? <div className="empty-state"><p>No data</p></div> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={prioData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {prioData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>Department performance</h3>
            {(stats?.departmentPerformance || []).length === 0 ? <div className="empty-state"><p>No data</p></div> : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Department</th><th>Total</th><th>Resolved</th><th>Avg resolution (hrs)</th></tr></thead>
                  <tbody>
                    {stats.departmentPerformance.map(d => (
                      <tr key={d.department}>
                        <td style={{ fontWeight: 600 }}>{d.department}</td>
                        <td>{d.total}</td>
                        <td>{d.resolved}</td>
                        <td>{d.avgResolutionHours ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>Complaint trends (last 14 days)</h3>
            {trendData.length === 0 ? <div className="empty-state"><p>No data</p></div> : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#24483F" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}

      {tab === 'complaints' && (
        <div>
          <div className="card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 10 }}>
              <input placeholder="Search…" value={cFilters.search} onChange={e => setCFilters({ ...cFilters, search: e.target.value })} />
              <select value={cFilters.status} onChange={e => setCFilters({ ...cFilters, status: e.target.value })}>
                <option value="">All statuses</option>
                {['Received','Assigned','In Progress','Awaiting User Information','Resolved','Reopened','Closed'].map(s => <option key={s}>{s}</option>)}
              </select>
              <select value={cFilters.priority} onChange={e => setCFilters({ ...cFilters, priority: e.target.value })}>
                <option value="">All priorities</option>
                {['Low','Medium','High','Urgent'].map(p => <option key={p}>{p}</option>)}
              </select>
              <select value={cFilters.department_id} onChange={e => setCFilters({ ...cFilters, department_id: e.target.value })}>
                <option value="">All departments</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input type="date" value={cFilters.dateFrom} onChange={e => setCFilters({ ...cFilters, dateFrom: e.target.value })} title="From date" />
              <input type="date" value={cFilters.dateTo} onChange={e => setCFilters({ ...cFilters, dateTo: e.target.value })} title="To date" />
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={loadComplaints}>Apply</button>
              <button className="btn btn-ghost btn-sm" onClick={() => { window.location.href = '/api/complaints/export/xlsx'; }}>Export XLSX</button>
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                Import CSV
                <input type="file" accept=".csv" style={{ display: 'none' }} onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  const fd = new FormData(); fd.append('file', f);
                  try { const r = await api.post('/admin/import-csv', fd); alert(`Imported ${r.imported} rows.`); loadAll(); } catch (err) { alert(err.message); }
                  e.target.value = '';
                }} />
              </label>
              <button className="btn btn-ghost btn-sm" onClick={async () => {
                const src = prompt('Source complaint ID to merge:'); if (!src) return;
                const tgt = prompt('Target complaint ID:'); if (!tgt) return;
                try { await api.post(`/complaints/${tgt}/merge`, { source_id: Number(src) }); alert('Merged.'); loadAll(); } catch (e) { alert(e.message); }
              }}>Merge complaints</button>
            </div>
          </div>
          {selected.length > 0 && (
            <div style={{ marginBottom: 10, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13 }}>{selected.length} selected</span>
              <select onChange={async (e) => {
                const st = e.target.value; if (!st) return;
                try { await api.post('/complaints/bulk-status', { ids: selected, status: st }); setSelected([]); loadComplaints(); } catch (err) { alert(err.message); }
                e.target.value = '';
              }}>
                <option value="">Bulk status…</option>
                {['Received','Assigned','In Progress','Awaiting User Information','Resolved','Rejected','Reopened','Closed'].map(s => <option key={s}>{s}</option>)}
              </select>
              <button className="btn btn-danger btn-sm" onClick={async () => {
                if (!confirm(`Delete ${selected.length} complaints?`)) return;
                try { await api.post('/complaints/bulk-delete', { ids: selected }); setSelected([]); loadComplaints(); } catch (e) { alert(e.message); }
              }}>Bulk delete</button>
            </div>
          )}
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th><input type="checkbox" onChange={e => setSelected(e.target.checked ? complaints.map(c => c.id) : [])} /></th><th>Reference</th><th>Title</th><th>Dept</th><th>Priority</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {complaints.map(c => (
                    <tr key={c.id}>
                      <td><input type="checkbox" checked={selected.includes(c.id)} onChange={e => setSelected(s => e.target.checked ? [...s, c.id] : s.filter(x => x !== c.id))} /></td>
                      <td style={{ color: 'var(--color-primary)', fontWeight: 600 }}>{c.reference_number}</td>
                      <td>{c.title}</td>
                      <td>{c.department?.name}</td>
                      <td className={`prio-${c.priority}`}>{c.priority}</td>
                      <td><span className={badgeClass(c.status)}>{c.status}</span></td>
                      <td><Link to={`/complaints/${c.id}`} className="btn btn-ghost btn-sm">View</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div>
          <div style={{ marginBottom: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={addUser}>Add user</button>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th></th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>{departments.find(d => d.id === u.department_id)?.name || '—'}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'departments' && (
        <div>
          <div style={{ marginBottom: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={addDept}>Add department</button>
          </div>
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Description</th><th>Complaints</th><th>Open</th><th>Officers</th><th></th></tr></thead>
                <tbody>
                  {departments.map(d => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>{d.name}</td>
                      <td style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{d.description}</td>
                      <td>{d.total_complaints}</td>
                      <td>{d.open_complaints}</td>
                      <td>{d.officers}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteDept(d.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
