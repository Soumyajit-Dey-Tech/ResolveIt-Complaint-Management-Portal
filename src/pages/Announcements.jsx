import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Announcements() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const load = () => api.get('/announcements').then(d => setItems(d.announcements)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/announcements', { title, body }); setTitle(''); setBody(''); load(); } catch (e) { alert(e.message); }
  };
  const del = async (id) => { try { await api.del(`/announcements/${id}`); load(); } catch (e) { alert(e.message); } };
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 720 }}>
      <div className="page-header"><h1>Announcements</h1><p>System-wide notices.</p></div>
      {user?.role === 'admin' && (
        <div className="card" style={{ padding: 24, marginBottom: 16 }}>
          <form onSubmit={add}>
            <div className="form-group"><label>Title</label><input value={title} onChange={e => setTitle(e.target.value)} required /></div>
            <div className="form-group"><label>Body</label><textarea value={body} onChange={e => setBody(e.target.value)} required /></div>
            <button className="btn btn-primary btn-sm" type="submit">Post</button>
          </form>
        </div>
      )}
      {items.map(a => (
        <div className="card" style={{ padding: 16, marginBottom: 10 }} key={a.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <strong>{a.title}</strong>
            {user?.role === 'admin' && <button className="btn btn-danger btn-sm" onClick={() => del(a.id)}>Delete</button>}
          </div>
          <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginTop: 4, whiteSpace: 'pre-wrap' }}>{a.body}</div>
          <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 6 }}>{a.created_at?.slice(0, 16).replace('T', ' ')}</div>
        </div>
      ))}
      {items.length === 0 && <div className="empty-state"><h3>No announcements</h3></div>}
    </div>
  );
}