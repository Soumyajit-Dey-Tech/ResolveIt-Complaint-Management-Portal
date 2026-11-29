import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

const STATUSES = ['Received', 'Assigned', 'In Progress', 'Awaiting User Information', 'Resolved', 'Reopened', 'Closed'];

function badgeClass(s) {
  const map = { 'Received': 'received', 'Assigned': 'assigned', 'In Progress': 'inprogress', 'Awaiting User Information': 'awaiting', 'Resolved': 'resolved', 'Reopened': 'reopened', 'Closed': 'closed', 'Rejected': 'rejected' };
  return `badge badge-${map[s] || 'received'}`;
}

export default function ComplaintDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [internal, setInternal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resolution, setResolution] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComments, setFeedbackComments] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const d = await api.get(`/complaints/${id}`);
      setComplaint(d.complaint);
      setNewStatus(d.complaint.status);
      setResolution(d.complaint.resolution_details || '');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  const isStaff = user && (user.role === 'authority' || user.role === 'admin');

  const submitStatus = async () => {
    try {
      await api.patch(`/complaints/${id}/status`, { status: newStatus, remarks, resolution_details: resolution });
      await load();
      setRemarks('');
    } catch (e) { alert(e.message); }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await api.post(`/complaints/${id}/comments`, { content: comment, is_internal: internal });
      setComment('');
      await load();
    } catch (e) { alert(e.message); }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      await api.post(`/complaints/${id}/feedback`, { rating: feedbackRating, comments: feedbackComments });
      await load();
    } catch (e) { alert(e.message); }
    finally { setSubmittingFeedback(false); }
  };

  if (loading) return <div className="container" style={{ padding: 48, textAlign: 'center' }}><span className="spinner" /></div>;
  if (error || !complaint) return <div className="container" style={{ padding: 48 }}><div className="empty-state"><h3>{error || 'Not found'}</h3></div></div>;

  const c = complaint;
  const STATUS_ORDER = ['Received', 'Assigned', 'In Progress', 'Awaiting User Information', 'Resolved', 'Closed'];
  const currentIdx = STATUS_ORDER.indexOf(c.status === 'Reopened' ? 'Received' : c.status);

  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 960 }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Link to="/track" style={{ color: 'var(--color-primary)', fontSize: 14 }}>← Back to complaints</Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={async () => { try { await api.post(`/complaints/${id}/watch`); alert('Watching this complaint.'); } catch (e) { alert(e.message); } }}>Watch</button>
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / Export PDF</button>
        </div>
      </div>
      <div className="card" style={{ padding: 28, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{c.reference_number}</div>
            <h1 style={{ fontSize: 24, margin: '4px 0 6px' }}>{c.title}</h1>
            <span className={badgeClass(c.status)}>{c.status}</span>
          </div>
          <div style={{ textAlign: 'right', fontSize: 13, color: 'var(--color-text-secondary)' }}>
            <div>Priority: <span className={`prio-${c.priority}`}>{c.priority}</span></div>
            <div>Category: {c.category}</div>
            <div>Department: {c.department?.name}</div>
          </div>
        </div>
        <p style={{ color: 'var(--color-text)', marginTop: 12, whiteSpace: 'pre-wrap' }}>{c.description}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 16, fontSize: 13, color: 'var(--color-text-secondary)' }}>
          <div><strong>Location:</strong> {c.location || '—'}</div>
          <div><strong>Submitted:</strong> {c.created_at?.slice(0, 16).replace('T', ' ')}</div>
          <div><strong>Updated:</strong> {c.updated_at?.slice(0, 16).replace('T', ' ')}</div>
          <div><strong>Creator:</strong> {c.creator?.name}</div>
          <div><strong>Assigned officer:</strong> {c.assigned_officer?.name || '—'}</div>
          <div><strong>Due:</strong> {c.due_date?.slice(0, 10) || '—'}{c.due_date ? ` (${Math.ceil((new Date(c.due_date) - new Date()) / 86400000)} days left)` : ''}</div>
        </div>
        {c.resolution_details && (
          <div style={{ marginTop: 16, padding: 14, background: 'var(--color-primary-light)', borderRadius: 8 }}>
            <div style={{ fontWeight: 600, color: 'var(--color-primary)', marginBottom: 4 }}>Resolution details</div>
            <div style={{ fontSize: 14 }}>{c.resolution_details}</div>
          </div>
        )}
        {c.attachments?.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 14 }}>Attachments</div>
            {c.attachments.map(a => (
              <div key={a.id} style={{ marginBottom: 12 }}>
                <a href={`/api/complaints/attachments/${a.id}`} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: 'var(--color-primary)' }}>
                  {a.original_name} ({Math.round((a.size || 0) / 1024)} KB)
                </a>
                {(a.mime_type || '').startsWith('image/') && (
                  <div style={{ marginTop: 6 }}>
                    <img src={`/api/complaints/attachments/${a.id}`} alt={a.original_name} style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, border: '1px solid var(--color-border)' }} />
                  </div>
                )}
                {a.mime_type === 'application/pdf' && (
                  <div style={{ marginTop: 6 }}>
                    <iframe src={`/api/complaints/attachments/${a.id}`} title={a.original_name} style={{ width: '100%', height: 300, border: '1px solid var(--color-border)', borderRadius: 8 }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="card" style={{ padding: 28, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Progress timeline</h3>
        <div className="progress-track">
          {STATUS_ORDER.map((s, i) => {
            const done = i < currentIdx;
            const current = i === currentIdx;
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i < STATUS_ORDER.length - 1 ? 1 : 0, gap: 6 }}>
                <div className="progress-step">
                  <div className={`progress-dot ${done ? 'done' : ''} ${current ? 'current' : ''}`}>{done ? '✓' : i + 1}</div>
                  <div className="progress-label">{s}</div>
                </div>
                {i < STATUS_ORDER.length - 1 && <div className={`progress-line ${done ? 'done' : ''}`} />}
              </div>
            );
          })}
        </div>
        {c.history?.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>Status history</div>
            {c.history.map(h => (
              <div key={h.id} style={{ fontSize: 13, padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
                <strong>{h.new_status}</strong> {h.old_status && <span style={{ color: 'var(--color-text-secondary)' }}>(from {h.old_status})</span>}
                <span style={{ color: 'var(--color-text-secondary)', marginLeft: 8 }}>by {h.name || 'System'} · {h.created_at?.slice(0, 16).replace('T', ' ')}</span>
                {h.remarks && <div style={{ color: 'var(--color-text-secondary)', marginTop: 2 }}>{h.remarks}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Comments */}
      <div className="card" style={{ padding: 28, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Remarks & discussion</h3>
        {c.comments?.length === 0 && <p style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>No remarks yet.</p>}
        {c.comments?.map(cm => (
          <div key={cm.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{cm.name} <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', fontSize: 12 }}>({cm.role}){cm.is_internal ? ' · internal' : ''}</span></div>
            <div style={{ fontSize: 14, marginTop: 2, whiteSpace: 'pre-wrap' }}>{cm.content}</div>
            <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 2 }}>{cm.created_at?.slice(0, 16).replace('T', ' ')}</div>
            <div style={{ marginTop: 4, display: 'flex', gap: 6 }}>
              {['👍', '❤️', '⚠️'].map(r => (
                <button key={r} className="btn btn-ghost btn-sm" style={{ padding: '2px 6px', fontSize: 12 }} onClick={async () => { try { await api.post(`/comments/${cm.id}/react`, { reaction: r }); } catch (e) { alert(e.message); } }}>{r}</button>
              ))}
            </div>
          </div>
        ))}
        <form onSubmit={submitComment} style={{ marginTop: 16 }}>
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Add a remark…" style={{ width: '100%', padding: 10, border: '1px solid var(--color-border)', borderRadius: 6 }} />
          {isStaff && (
            <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, margin: '8px 0' }}>
              <input type="checkbox" checked={internal} onChange={e => setInternal(e.target.checked)} /> Internal note (hidden from user)
            </label>
          )}
          <button className="btn btn-primary btn-sm" type="submit">Post remark</button>
        </form>
      </div>

      {/* Feedback */}
      {['Resolved', 'Closed'].includes(c.status) && (
        <div className="card" style={{ padding: 28, marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Feedback</h3>
          {c.feedback ? (
            <div>
              <div style={{ fontSize: 14, marginBottom: 4 }}>Rating: {'★'.repeat(c.feedback.rating)}{'☆'.repeat(5 - c.feedback.rating)} ({c.feedback.rating}/5)</div>
              {c.feedback.comments && <div style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>{c.feedback.comments}</div>}
              <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 4 }}>by {c.feedback.name} · {c.feedback.created_at?.slice(0, 16).replace('T', ' ')}</div>
            </div>
          ) : (
            (user && (user.id === c.creator?.id || user.role === 'admin')) ? (
              <form onSubmit={submitFeedback}>
                <div className="form-group">
                  <label>Rating</label>
                  <select value={feedbackRating} onChange={e => setFeedbackRating(Number(e.target.value))}>
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} star{n>1?'s':''}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Comments (optional)</label>
                  <textarea value={feedbackComments} onChange={e => setFeedbackComments(e.target.value)} rows={3} />
                </div>
                <button className="btn btn-primary btn-sm" type="submit" disabled={submittingFeedback}>
                  {submittingFeedback ? 'Submitting…' : 'Submit feedback'}
                </button>
              </form>
            ) : (
              <p style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>No feedback yet.</p>
            )
          )}
        </div>
      )}

      {/* Reopen */}
      {['Resolved', 'Closed', 'Rejected'].includes(c.status) && (user && (user.id === c.creator?.id || user.role !== 'user')) && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <button className="btn btn-ghost btn-sm" onClick={async () => {
            const reason = prompt('Reason for reopening (optional):') || '';
            try {
              await api.post(`/complaints/${id}/reopen`, { reason });
              await load();
            } catch (e) { alert(e.message); }
          }}>Reopen complaint</button>
        </div>
      )}

      {/* Staff status update */}
      {isStaff && (
        <div className="card" style={{ padding: 28 }}>
          <h3 style={{ marginTop: 0 }}>Update status</h3>
          <div className="grid grid-2">
            <div className="form-group">
              <label>Status</label>
              <select value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Resolution details</label>
              <input value={resolution} onChange={e => setResolution(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Remarks</label>
            <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} />
          </div>
          <button className="btn btn-primary" onClick={submitStatus}>Update status</button>
        </div>
      )}
    </div>
  );
}
