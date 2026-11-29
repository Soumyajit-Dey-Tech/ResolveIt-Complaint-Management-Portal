import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  useEffect(() => { api.get('/admin/audit-logs?limit=100').then(d => { setLogs(d.logs); setTotal(d.total); }).catch(() => {}); }, []);
  return (
    <div className="container" style={{ padding: '32px 16px' }}>
      <div className="page-header"><h1>Audit Logs</h1><p>{total} entries</p></div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td style={{ fontSize: 12 }}>{l.created_at?.slice(0, 16).replace('T', ' ')}</td>
                  <td>{l.name || l.user_id || '—'}</td>
                  <td>{l.action}</td>
                  <td>{l.entity_type} {l.entity_id}</td>
                  <td style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.details}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={5}><div className="empty-state"><p>No logs</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}