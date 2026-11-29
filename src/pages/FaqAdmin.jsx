import { useEffect, useState } from 'react';
import { api } from '../api';

export default function FaqAdmin() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const load = () => api.get('/faq').then(d => setItems(d.faq)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/faq', { question: q, answer: a }); setQ(''); setA(''); load(); } catch (e) { alert(e.message); }
  };
  const del = async (id) => { try { await api.del(`/faq/${id}`); load(); } catch (e) { alert(e.message); } };
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 720 }}>
      <div className="page-header"><h1>FAQ Management</h1></div>
      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <form onSubmit={add}>
          <div className="form-group"><label>Question</label><input value={q} onChange={e => setQ(e.target.value)} required /></div>
          <div className="form-group"><label>Answer</label><textarea value={a} onChange={e => setA(e.target.value)} required /></div>
          <button className="btn btn-primary btn-sm" type="submit">Add</button>
        </form>
      </div>
      {items.map(f => (
        <div className="card" style={{ padding: 16, marginBottom: 8 }} key={f.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <strong>{f.question}</strong>
            <button className="btn btn-danger btn-sm" onClick={() => del(f.id)}>Delete</button>
          </div>
          <div style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginTop: 4 }}>{f.answer}</div>
        </div>
      ))}
    </div>
  );
}