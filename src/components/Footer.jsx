export default function Footer() {
  return (
    <footer className="footer">
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <strong style={{ color: 'var(--color-text)' }}>ResolveIT</strong>
          <div style={{ marginTop: 4 }}>Every concern deserves a response.</div>
        </div>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: 6 }}>Help</div>
            <div>support@resolveit.local</div>
            <div>Privacy Policy</div>
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--color-text)', marginBottom: 6 }}>Portal</div>
            <div>Submit Complaint</div>
            <div>Track Complaint</div>
          </div>
        </div>
        <div style={{ alignSelf: 'flex-end' }}>© {new Date().getFullYear()} ResolveIT — Complaint Management Portal</div>
      </div>
    </footer>
  );
}