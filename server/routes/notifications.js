const express = require('express');
const db = require('../db');
const { authRequired, audit } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const { unread } = req.query;
  let sql = 'SELECT * FROM notifications WHERE user_id = ?';
  const params = [req.user.id];
  if (unread === 'true') { sql += ' AND read = 0'; }
  sql += ' ORDER BY created_at DESC LIMIT 50';
  const notifications = db.prepare(sql).all(...params);
  const unreadCount = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read = 0').get(req.user.id).c;
  res.json({ notifications, unreadCount });
});

router.patch('/:id/read', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ success: true });
});

router.post('/read-all', authRequired, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

module.exports = router;