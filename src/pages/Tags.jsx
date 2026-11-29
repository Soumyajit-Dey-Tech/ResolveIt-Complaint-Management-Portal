import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Tags() {
  const [tags, setTags] = useState([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#24483F');
  const load = () => api.get('/tags').then(d => setTags(d.tags)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/tags', { name, color }); setName(''); load(); } catch (e) { alert(e.message); }
  };
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 560 }}>
      <div className="page-header"><h1>Tags</h1><p>Manage complaint tags (admin).</p></div>
      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <form onSubmit={add} style={{ display: 'flex', gap: 8 }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Tag name" style={{ flex: 1 }} />
          <input type="color" value={color} onChange={e => setColor(e.target.value)} />
          <button className="btn btn-primary btn-sm" type="submit">Add</button>
        </form>
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tags.map(t => (
            <span key={t.id} style={{ background: t.color, color: '#fff', padding: '4px 10px', borderRadius: 999, fontSize: 13 }}>{t.name}</span>
          ))}
          {tags.length === 0 && <span style={{ color: 'var(--color-text-secondary)' }}>No tags</span>}
        </div>
      </div>
    </div>
  );
}