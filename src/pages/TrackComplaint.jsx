import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const STATUSES = ['Received', 'Assigned', 'In Progress', 'Awaiting User Information', 'Resolved', 'Reopened', 'Closed'];

function badgeClass(s) {
  const map = { 'Received': 'received', 'Assigned': 'assigned', 'In Progress': 'inprogress', 'Awaiting User Information': 'awaiting', 'Resolved': 'resolved', 'Reopened': 'reopened', 'Closed': 'closed', 'Rejected': 'rejected' };
  return `badge badge-${map[s] || 'received'}`;
}

export default function TrackComplaint() {
  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [savedFilters, setSavedFilters] = useState([]);

  const loadSaved = async () => {
    try { const d = await api.get('/saved-filters'); setSavedFilters(d.filters); } catch (e) {}
  };
  useEffect(() => { loadSaved(); }, []);

  const saveCurrentFilter = async () => {
    const name = prompt('Name for this filter preset:');
    if (!name) return;
    try { await api.post('/saved-filters', { name, filters: { search, status, priority, category } }); loadSaved(); } catch (e) { alert(e.message); }
  };

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (category) params.set('category', category);
      const d = await api.get('/complaints?' + params.toString());
      setComplaints(d.complaints);
      setTotal(d.total);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="container" style={{ padding: '32px 16px' }}>
      <div className="page-header">
        <h1>Track Complaints</h1>
        <p>Search and filter complaints you have access to.</p>
      </div>
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 10 }}>
          <input placeholder="Search by title, reference, description…" value={search} onChange={e => setSearch(e.target.value)} />
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="">All priorities</option>
            {['Low','Medium','High','Urgent'].map(p => <option key={p}>{p}</option>)}
          </select>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {['IT Services','Facilities & Maintenance','Academic Affairs','Administration','Accounts & Finance','Student Support','Other'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-sm" onClick={load}>Apply filters</button>
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setStatus(''); setPriority(''); setCategory(''); setTimeout(load, 0); }}>Clear</button>
          <button className="btn btn-ghost btn-sm" onClick={saveCurrentFilter}>Save preset</button>
          {savedFilters.length > 0 && (
            <select onChange={e => {
              const f = savedFilters.find(x => x.id === Number(e.target.value));
              if (!f) return;
              setSearch(f.filters.search || ''); setStatus(f.filters.status || ''); setPriority(f.filters.priority || ''); setCategory(f.filters.category || '');
            }}>
              <option value="">Load preset…</option>
              {savedFilters.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--color-text-secondary)', alignSelf: 'center' }}>{total} result(s)</span>
        </div>
      </div>

      {loading ? <div style={{ textAlign: 'center', padding: 48 }}><span className="spinner" /></div> : (
        complaints.length === 0 ? (
          <div className="empty-state">
            <h3>No complaints found</h3>
            <p>Try different filters or submit a new complaint.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {complaints.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{c.reference_number}</td>
                    <td>{c.title}</td>
                    <td>{c.category}</td>
                    <td className={`prio-${c.priority}`}>{c.priority}</td>
                    <td><span className={badgeClass(c.status)}>{c.status}</span>{c.escalated ? <span className="badge badge-rejected" style={{ marginLeft: 4 }}>Escalated</span> : null}</td>
                    <td style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{c.updated_at?.slice(0, 16).replace('T', ' ')}</td>
                    <td><Link to={`/complaints/${c.id}`} className="btn btn-ghost btn-sm">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
