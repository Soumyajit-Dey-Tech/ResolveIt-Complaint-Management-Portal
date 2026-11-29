import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = async () => {
    const d = await api.get('/notifications');
    setNotifications(d.notifications);
    setUnreadCount(d.unreadCount);
  };
  useEffect(() => { load(); }, []);

  const markRead = async (id) => { await api.patch(`/notifications/${id}/read`); load(); };
  const markAll = async () => { await api.post('/notifications/read-all'); load(); };

  return (
    <div className="container" style={{ padding: '32px 16px', maxWidth: 720 }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h1>Notifications</h1><p>{unreadCount} unread</p></div>
        <button className="btn btn-ghost btn-sm" onClick={markAll}>Mark all read</button>
      </div>
      {notifications.length === 0 ? (
        <div className="empty-state"><h3>No notifications</h3></div>
      ) : (
        notifications.map(n => (
          <div key={n.id} className="card" style={{ padding: 16, marginBottom: 10, opacity: n.read ? .7 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{n.title}</div>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 2 }}>{n.message}</div>
                <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 4 }}>{n.created_at?.slice(0, 16).replace('T', ' ')}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {n.link && <Link to={n.link} className="btn btn-ghost btn-sm">Open</Link>}
                {!n.read && <button className="btn btn-ghost btn-sm" onClick={() => markRead(n.id)}>Mark read</button>}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}