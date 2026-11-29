import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

const CATEGORIES = ['IT Services', 'Facilities & Maintenance', 'Academic Affairs', 'Administration', 'Accounts & Finance', 'Student Support', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function SubmitComplaint() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('IT Services');
  const [priority, setPriority] = useState('Medium');
  const [location, setLocation] = useState('');
  const [contact, setContact] = useState('');
  const [file, setFile] = useState(null);
  const [suggest, setSuggest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      if (title || description) {
        api.get(`/complaints/suggest-category?text=${encodeURIComponent(title + ' ' + description)}`)
          .then(d => { if (d.suggested) setSuggest(d.suggested); }).catch(() => {});
        api.get(`/complaints/suggest-priority?text=${encodeURIComponent(title + ' ' + description)}`)
          .then(d => { if (d.suggested) setPriority(d.suggested); }).catch(() => {});
      }
    }, 400);
    return () => clearTimeout(t);
  }, [title, description]);

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError(''); setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', description);
      fd.append('category', category);
      fd.append('priority', priority);
      if (location) fd.append('location', location);
      if (contact) fd.append('contact_info', contact);
      if (file) fd.append('attachment', file);
      const d = await api.post('/complaints', fd);
      setResult(d);
    } catch (err) {
      setError(err.message);
    } finally { setSubmitting(false); }
  };

  if (result) {
    return (
      <div className="container" style={{ maxWidth: 640, padding: '48px 16px' }}>
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✓</div>
          <h2 style={{ marginBottom: 8 }}>Complaint submitted</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 20 }}>Your complaint has been received and routed.</p>
          <div style={{ background: 'var(--color-bg)', padding: 16, borderRadius: 8, marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Reference number</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-primary)' }}>{result.reference_number}</div>
          </div>
          <div style={{ fontSize: 14, marginBottom: 24 }}>
            Assigned department: <strong>{result.assigned_department}</strong>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => nav(`/complaints/${result.complaint.id}`)}>View details</button>
            <button className="btn btn-ghost" onClick={() => { setResult(null); setTitle(''); setDescription(''); }}>Submit another</button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container" style={{ maxWidth: 480, padding: '64px 16px' }}>
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <h2>Please log in</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>You need an account to submit a complaint.</p>
          <a href="/login" className="btn btn-primary">Log in</a>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 720, padding: '32px 16px' }}>
      <div className="page-header">
        <h1>Submit a Complaint</h1>
        <p>Describe your issue. We’ll route it to the right department.</p>
      </div>
      <div className="card" style={{ padding: 28 }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Quick templates</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { title: 'Wi-Fi not working', desc: 'Unable to connect to campus Wi-Fi on my floor.', cat: 'IT Services', prio: 'High' },
              { title: 'Classroom projector broken', desc: 'The projector in the classroom is not working.', cat: 'Facilities & Maintenance', prio: 'Medium' },
              { title: 'Fee receipt issue', desc: 'I have not received my fee payment receipt.', cat: 'Accounts & Finance', prio: 'Medium' },
            ].map(tpl => (
              <button key={tpl.title} type="button" className="btn btn-ghost btn-sm" onClick={() => { setTitle(tpl.title); setDescription(tpl.desc); setCategory(tpl.cat); setPriority(tpl.prio); }}>
                {tpl.title}
              </button>
            ))}
          </div>
        </div>
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Complaint title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required maxLength={120} />
          </div>
          <div className="form-group">
            <label>Detailed description *</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} required rows={5} />
            {suggest && suggest !== category && (
              <div style={{ marginTop: 6, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Suggested category: <button type="button" style={{ color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, padding: 0 }} onClick={() => setCategory(suggest)}>{suggest}</button>
              </div>
            )}
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label>Category *</label>
              <select value={category} onChange={e => setCategory(e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)}>
                {PRIORITIES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label>Location / building (optional)</label>
              <input value={location} onChange={e => setLocation(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Contact info (optional)</label>
              <input value={contact} onChange={e => setContact(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Attachment (optional, max 5MB)</label>
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
          </div>
          {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit Complaint'}
          </button>
        </form>
      </div>
    </div>
  );
}