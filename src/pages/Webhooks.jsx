import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Webhooks() {
  const [hooks, setHooks] = useState([]);
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState('status_changed,resolved');
  const load = () => api.get('/webhooks').then(d => setHooks(d.webhooks)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/webhooks', { url, events: events.split(',').map(s => s.trim()) }); setUrl(''); load(); } catch (e) { alert(e.message); }
  };
  const del = async (id) => { try { await api.del(`/webhooks/${id}`); load(); } catch (e) { alert(e.message); } };
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 720 }}>
      <div className="page-header"><h1>Webhooks</h1><p>Notify external systems on events.</p></div>
      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <form onSubmit={add} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com/hook" style={{ flex: 2 }} />
          <input value={events} onChange={e => setEvents(e.target.value)} placeholder="events comma-separated" style={{ flex: 1 }} />
          <button className="btn btn-primary btn-sm" type="submit">Add</button>
        </form>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>URL</th><th>Events</th><th>Active</th><th></th></tr></thead>
            <tbody>
              {hooks.map(h => (
                <tr key={h.id}>
                  <td style={{ fontSize: 12 }}>{h.url}</td>
                  <td style={{ fontSize: 12 }}>{h.events}</td>
                  <td>{h.active ? 'Yes' : 'No'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => del(h.id)}>Delete</button></td>
                </tr>
              ))}
              {hooks.length === 0 && <tr><td colSpan={4}><div className="empty-state"><p>No webhooks</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}