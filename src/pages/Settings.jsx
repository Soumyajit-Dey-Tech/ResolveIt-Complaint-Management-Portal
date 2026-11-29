import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Settings() {
  const [settings, setSettings] = useState({});
  const [msg, setMsg] = useState('');
  useEffect(() => { api.get('/settings').then(d => setSettings(d.settings)).catch(() => {}); }, []);
  const save = async (e) => {
    e.preventDefault();
    try { await api.put('/settings', settings); setMsg('Saved.'); } catch (e) { setMsg(e.message); }
  };
  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 560 }}>
      <div className="page-header"><h1>System Settings</h1><p>Configure SLA, retention, and upload limits.</p></div>
      <div className="card" style={{ padding: 24 }}>
        <form onSubmit={save}>
          {Object.keys(settings).map(k => (
            <div className="form-group" key={k}>
              <label>{k}</label>
              <input value={settings[k]} onChange={e => setSettings({ ...settings, [k]: e.target.value })} />
            </div>
          ))}
          <button className="btn btn-primary btn-sm" type="submit">Save</button>
          {msg && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--color-success)' }}>{msg}</div>}
        </form>
      </div>
    </div>
  );
}