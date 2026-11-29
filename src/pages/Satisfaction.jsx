import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Satisfaction() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/stats/satisfaction').then(setData).catch(() => {}); }, []);
  if (!data) return <div className="container" style={{ padding: 48, textAlign: 'center' }}><span className="spinner" /></div>;
  return (
    <div className="container" style={{ padding: '32px 16px' }}>
      <div className="page-header"><h1>Satisfaction Analytics</h1><p>{data.total} feedback entries · average {data.average}/5</p></div>
      <div className="grid grid-2">
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>Rating distribution</h3>
          {[5,4,3,2,1].map(r => (
            <div key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ width: 40 }}>{r} ★</span>
              <div style={{ flex: 1, height: 12, background: 'var(--color-bg)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ width: `${data.total ? (data.distribution[r] / data.total) * 100 : 0}%`, height: '100%', background: 'var(--color-primary)' }} />
              </div>
              <span style={{ width: 30, fontSize: 12 }}>{data.distribution[r]}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ marginTop: 0 }}>By department</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Department</th><th>Avg rating</th><th>Count</th></tr></thead>
              <tbody>
                {data.byDepartment.map(d => (
                  <tr key={d.department}><td>{d.department}</td><td>{d.avg}</td><td>{d.count}</td></tr>
                ))}
                {data.byDepartment.length === 0 && <tr><td colSpan={3}><div className="empty-state"><p>No data</p></div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}