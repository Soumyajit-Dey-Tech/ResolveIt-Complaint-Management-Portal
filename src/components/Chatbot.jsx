import { useState } from 'react';

const FAQ = [
  { q: 'how to submit', a: 'Go to Submit Complaint, fill title, description, category, priority, then submit. You will receive a reference ID like RIT-2026-0001.' },
  { q: 'track', a: 'Use Track Complaint or your dashboard to search/filter and open details with a progress timeline.' },
  { q: 'status', a: 'Statuses: Received → Assigned → In Progress → Awaiting User Information → Resolved → Reopened → Closed.' },
  { q: 'priority', a: 'Priorities: Low, Medium, High, Urgent. Choose based on urgency.' },
  { q: 'department', a: 'Complaints are auto-routed by category to the relevant department (IT, Facilities, Academic, etc.).' },
  { q: 'feedback', a: 'Once resolved, open complaint details and submit a rating and comments.' },
  { q: 'login', a: 'Use your registered email and password. Demo: user@resolveit.local / User@123.' },
];

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'Hi! Ask me about submitting, tracking, or statuses.' }]);

  const send = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const q = input.trim();
    setMsgs(m => [...m, { from: 'user', text: q }]);
    setInput('');
    const lower = q.toLowerCase();
    const match = FAQ.find(f => lower.includes(f.q));
    const reply = match ? match.a : 'I can help with submitting, tracking, status, priority, departments, feedback, and login. Try one of those topics.';
    setTimeout(() => setMsgs(m => [...m, { from: 'bot', text: reply }]), 300);
  };

  return (
    <>
      <button onClick={() => setOpen(o => !o)} style={{ position: 'fixed', bottom: 20, right: 20, width: 52, height: 52, borderRadius: '50%', background: 'var(--color-primary)', color: '#fff', border: 'none', fontSize: 22, cursor: 'pointer', zIndex: 200, boxShadow: 'var(--shadow-md)' }}>
        {open ? '×' : '💬'}
      </button>
      {open && (
        <div style={{ position: 'fixed', bottom: 80, right: 20, width: 320, height: 420, background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 12, display: 'flex', flexDirection: 'column', zIndex: 200, boxShadow: 'var(--shadow-md)' }}>
          <div style={{ padding: 12, fontWeight: 600, borderBottom: '1px solid var(--color-border)', color: 'var(--color-primary)' }}>ResolveIT Assistant</div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 12, fontSize: 13 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ marginBottom: 8, textAlign: m.from === 'user' ? 'right' : 'left' }}>
                <span style={{ display: 'inline-block', padding: '6px 10px', borderRadius: 8, background: m.from === 'user' ? 'var(--color-primary)' : 'var(--color-bg)', color: m.from === 'user' ? '#fff' : 'var(--color-text)' }}>{m.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={send} style={{ display: 'flex', borderTop: '1px solid var(--color-border)' }}>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask a question…" style={{ flex: 1, border: 'none', padding: 10, fontSize: 13, background: 'transparent' }} />
            <button type="submit" className="btn btn-primary btn-sm" style={{ borderRadius: 0 }}>Send</button>
          </form>
        </div>
      )}
    </>
  );
}