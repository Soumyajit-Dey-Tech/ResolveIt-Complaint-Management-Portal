export default function ApiDocs() {
  const endpoints = [
    ['POST', '/api/auth/register', 'Register user'],
    ['POST', '/api/auth/login', 'Login'],
    ['GET', '/api/auth/me', 'Current user'],
    ['PUT', '/api/auth/profile', 'Update profile'],
    ['POST', '/api/auth/change-password', 'Change password'],
    ['POST', '/api/auth/forgot-password', 'Request reset'],
    ['POST', '/api/auth/reset-password', 'Reset password'],
    ['POST', '/api/auth/2fa/setup', '2FA setup'],
    ['POST', '/api/auth/2fa/verify', '2FA verify'],
    ['GET', '/api/complaints', 'List complaints (scoped)'],
    ['POST', '/api/complaints', 'Create complaint (multipart)'],
    ['GET', '/api/complaints/:id', 'Get complaint'],
    ['PATCH', '/api/complaints/:id/status', 'Update status'],
    ['PATCH', '/api/complaints/:id/assign', 'Reassign'],
    ['POST', '/api/complaints/:id/reopen', 'Reopen'],
    ['POST', '/api/complaints/:id/comments', 'Add remark'],
    ['POST', '/api/complaints/:id/feedback', 'Submit feedback'],
    ['POST', '/api/complaints/:id/watch', 'Watch'],
    ['GET', '/api/complaints/export/csv', 'Export CSV'],
    ['GET', '/api/complaints/export/xlsx', 'Export XLSX'],
    ['GET', '/api/stats/overview', 'Dashboard stats'],
    ['GET', '/api/stats/public', 'Public stats'],
    ['GET', '/api/stats/satisfaction', 'Satisfaction analytics'],
    ['GET', '/api/admin/audit-logs', 'Audit logs'],
    ['GET', '/api/admin/backup', 'DB backup'],
    ['POST', '/api/admin/purge', 'Purge old records'],
    ['POST', '/api/admin/import-csv', 'Import CSV'],
    ['GET/POST', '/api/settings', 'System settings'],
    ['GET/POST', '/api/tags', 'Tags'],
    ['GET/POST/DELETE', '/api/webhooks', 'Webhooks'],
    ['GET/POST/DELETE', '/api/saved-filters', 'Saved filters'],
  ];
  return (
    <div className="container" style={{ padding: '32px 16px' }}>
      <div className="page-header"><h1>API Documentation</h1><p>REST endpoints (Bearer token auth).</p></div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Method</th><th>Endpoint</th><th>Description</th></tr></thead>
            <tbody>
              {endpoints.map((e, i) => (
                <tr key={i}><td style={{ fontWeight: 600 }}>{e[0]}</td><td style={{ fontFamily: 'monospace', fontSize: 12 }}>{e[1]}</td><td>{e[2]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}