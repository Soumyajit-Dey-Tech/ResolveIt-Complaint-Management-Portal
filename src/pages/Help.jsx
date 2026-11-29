export default function Help() {
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 820 }}>
      <div className="page-header">
        <h1>Help & Documentation</h1>
        <p>Guides for users, staff, and administrators.</p>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>User Manual</h3>
        <ul style={{ color: 'var(--color-text-secondary)', fontSize: 14, lineHeight: 1.8 }}>
          <li>Register an account with your name, email, and password.</li>
          <li>Log in to access your dashboard and submit complaints.</li>
          <li>Submit a complaint: title, description, category, priority, optional location/contact/attachment.</li>
          <li>Track complaints via "Track Complaint"; filter by status, priority, category; open details for timeline, remarks, attachments.</li>
          <li>Receive in-app notifications on submission, assignment, status change, and resolution.</li>
          <li>Submit feedback (rating + comments) once a complaint is resolved.</li>
        </ul>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Staff / Authority Manual</h3>
        <ul style={{ color: 'var(--color-text-secondary)', fontSize: 14, lineHeight: 1.8 }}>
          <li>Log in with your department authority account.</li>
          <li>View complaints assigned to your department; filter by status/priority/search.</li>
          <li>Open a complaint to review details, attachments, and history.</li>
          <li>Update status (In Progress, Awaiting User Information, Resolved, Rejected, Reopened, Closed) with remarks and resolution details.</li>
          <li>Add internal or public remarks; reassign to another department/officer when authorized.</li>
          <li>Escalate overdue complaints from the admin/authority dashboard.</li>
        </ul>
      </div>

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Administrator Manual</h3>
        <ul style={{ color: 'var(--color-text-secondary)', fontSize: 14, lineHeight: 1.8 }}>
          <li>Manage users (create/delete, assign roles and departments) and departments.</li>
          <li>View all complaints; filter by status, priority, category, department, date range.</li>
          <li>Reassign complaints; escalate overdue; purge records older than N days (data retention).</li>
          <li>Export complaints to CSV; download a database backup.</li>
          <li>Monitor dashboards: totals, overdue, department distribution, priority, trends, avg resolution time.</li>
        </ul>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ marginTop: 0 }}>Frequently Asked Questions</h3>
        {[
          { q: 'Who can submit a complaint?', a: 'Any registered user — students, faculty, or staff.' },
          { q: 'How is my complaint routed?', a: 'Automatically assigned to the department matching your selected category.' },
          { q: 'Can I track my complaint?', a: 'Yes, via Track Complaint or your dashboard.' },
          { q: 'Who can change a complaint status?', a: 'Only authorized department officers and administrators.' },
          { q: 'How do I provide feedback?', a: 'Once your complaint is resolved, open its details and submit a rating and comments.' },
        ].map(f => (
          <div key={f.q} style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>{f.q}</div>
            <div style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>{f.a}</div>
          </div>
        ))}
      </div>
    </div>
  );
}