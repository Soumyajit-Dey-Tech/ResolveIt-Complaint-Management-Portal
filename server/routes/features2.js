const express = require('express');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');
const crypto = require('crypto');
const router = express.Router();

// ---- Request logging (morgan) ----
// (applied in index.js)

// ---- Maintenance mode middleware handled in index.js ----

// ---- Account lockout helpers (used in auth) ----

// ---- Announcements ----
router.get('/announcements', (req, res) => {
  const rows = db.prepare('SELECT * FROM announcements WHERE active = 1 ORDER BY created_at DESC').all();
  res.json({ announcements: rows });
});
router.post('/announcements', authRequired, requireRole('admin'), (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'Title and body required' });
  const info = db.prepare('INSERT INTO announcements (title, body, created_by) VALUES (?,?,?)').run(title, body, req.user.id);
  res.status(201).json({ id: info.lastInsertRowid });
});
router.delete('/announcements/:id', authRequired, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM announcements WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ---- FAQ management ----
router.get('/faq', (req, res) => {
  res.json({ faq: db.prepare('SELECT * FROM faq ORDER BY sort_order, id').all() });
});
router.post('/faq', authRequired, requireRole('admin'), (req, res) => {
  const { question, answer, sort_order } = req.body || {};
  if (!question || !answer) return res.status(400).json({ error: 'Question and answer required' });
  const info = db.prepare('INSERT INTO faq (question, answer, sort_order) VALUES (?,?,?)').run(question, answer, sort_order || 0);
  res.status(201).json({ id: info.lastInsertRowid });
});
router.delete('/faq/:id', authRequired, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM faq WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ---- Complaint upvotes ----
router.post('/complaints/:id/vote', authRequired, (req, res) => {
  try {
    db.prepare('INSERT INTO complaint_votes (complaint_id, user_id) VALUES (?,?)').run(Number(req.params.id), req.user.id);
    db.prepare('UPDATE complaints SET vote_count = vote_count + 1 WHERE id = ?').run(Number(req.params.id));
  } catch (e) { /* already voted */ }
  const c = db.prepare('SELECT vote_count FROM complaints WHERE id = ?').get(Number(req.params.id));
  res.json({ vote_count: c ? c.vote_count : 0 });
});
router.delete('/complaints/:id/vote', authRequired, (req, res) => {
  const info = db.prepare('DELETE FROM complaint_votes WHERE complaint_id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  if (info.changes) db.prepare('UPDATE complaints SET vote_count = MAX(vote_count-1,0) WHERE id = ?').run(Number(req.params.id));
  const c = db.prepare('SELECT vote_count FROM complaints WHERE id = ?').get(Number(req.params.id));
  res.json({ vote_count: c ? c.vote_count : 0 });
});

// ---- Comment replies (threading) ----
router.post('/comments/:id/replies', authRequired, (req, res) => {
  const { content } = req.body || {};
  if (!content) return res.status(400).json({ error: 'Content required' });
  const info = db.prepare('INSERT INTO comment_replies (comment_id, user_id, content) VALUES (?,?,?)').run(Number(req.params.id), req.user.id, content);
  res.status(201).json({ id: info.lastInsertRowid });
});
router.get('/comments/:id/replies', authRequired, (req, res) => {
  const rows = db.prepare('SELECT r.*, u.name, u.role FROM comment_replies r JOIN users u ON u.id = r.user_id WHERE r.comment_id = ? ORDER BY r.created_at').all(Number(req.params.id));
  res.json({ replies: rows });
});

// ---- Notification preferences ----
router.get('/notification-prefs', authRequired, (req, res) => {
  let row = db.prepare('SELECT * FROM notification_prefs WHERE user_id = ?').get(req.user.id);
  if (!row) { db.prepare('INSERT INTO notification_prefs (user_id) VALUES (?)').run(req.user.id); row = db.prepare('SELECT * FROM notification_prefs WHERE user_id = ?').get(req.user.id); }
  res.json({ prefs: row });
});
router.put('/notification-prefs', authRequired, (req, res) => {
  const { in_app, email, sms } = req.body || {};
  db.prepare('INSERT INTO notification_prefs (user_id, in_app, email, sms) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET in_app=excluded.in_app, email=excluded.email, sms=excluded.sms').run(req.user.id, in_app ? 1 : 0, email ? 1 : 0, sms ? 1 : 0);
  res.json({ success: true });
});

// ---- Anonymous complaint toggle ----
router.post('/complaints/:id/anonymous', authRequired, (req, res) => {
  const c = db.prepare('SELECT creator_id FROM complaints WHERE id = ?').get(Number(req.params.id));
  if (!c || (c.creator_id !== req.user.id && req.user.role !== 'admin')) return res.status(403).json({ error: 'Access denied' });
  db.prepare('UPDATE complaints SET anonymous = ? WHERE id = ?').run(req.body?.anonymous ? 1 : 0, Number(req.params.id));
  res.json({ success: true });
});

// ---- Bulk status update ----
router.post('/complaints/bulk-status', authRequired, requireRole('admin', 'authority'), (req, res) => {
  const { ids, status } = req.body || {};
  if (!Array.isArray(ids) || !status) return res.status(400).json({ error: 'ids and status required' });
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  let count = 0;
  for (const id of ids) {
    const c = db.prepare('SELECT * FROM complaints WHERE id = ?').get(Number(id));
    if (!c) continue;
    if (req.user.role === 'authority' && c.department_id !== req.user.department_id) continue;
    db.prepare('UPDATE complaints SET status = ?, updated_at = ? WHERE id = ?').run(status, now, Number(id));
    db.prepare('INSERT INTO complaint_status_history (complaint_id, old_status, new_status, changed_by, remarks) VALUES (?,?,?,?,?)').run(Number(id), c.status, status, req.user.id, 'Bulk update');
    count++;
  }
  audit(req.user, 'bulk_status_update', 'complaint', null, { count, status }, req.ip);
  res.json({ updated: count });
});

// ---- Bulk delete ----
router.post('/complaints/bulk-delete', authRequired, requireRole('admin'), (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'ids required' });
  let count = 0;
  for (const id of ids) {
    const info = db.prepare('DELETE FROM complaints WHERE id = ?').run(Number(id));
    count += info.changes;
  }
  audit(req.user, 'bulk_delete', 'complaint', null, { count }, req.ip);
  res.json({ deleted: count });
});

// ---- Archive ----
router.post('/complaints/:id/archive', authRequired, requireRole('admin'), (req, res) => {
  db.prepare('UPDATE complaints SET archived = 1, updated_at = datetime(\'now\') WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});
router.get('/complaints/archived', authRequired, requireRole('admin'), (req, res) => {
  const rows = db.prepare('SELECT * FROM complaints WHERE archived = 1 ORDER BY created_at DESC').all();
  res.json({ complaints: rows });
});

// ---- Import JSON ----
router.post('/admin/import-json', authRequired, requireRole('admin'), (req, res) => {
  const items = req.body;
  if (!Array.isArray(items)) return res.status(400).json({ error: 'Array required' });
  let imported = 0;
  for (const it of items) {
    const deptId = db.prepare("SELECT id FROM departments WHERE name = ?").get(it.category || 'Other')?.id || db.prepare("SELECT id FROM departments WHERE name = 'General Administration'").get().id;
    const ref = `RIT-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9000)+1000)}`;
    db.prepare('INSERT INTO complaints (reference_number, title, description, category, priority, status, creator_id, department_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,datetime(\'now\'),datetime(\'now\'))')
      .run(ref, it.title || 'Imported', it.description || '', it.category || 'Other', it.priority || 'Medium', it.status || 'Received', req.user.id, deptId);
    imported++;
  }
  audit(req.user, 'import_json', 'system', null, { imported }, req.ip);
  res.json({ imported });
});

// ---- Webhook retry (simple) ----
router.post('/webhooks/:id/retry', authRequired, requireRole('admin'), (req, res) => {
  const hook = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(Number(req.params.id));
  if (!hook) return res.status(404).json({ error: 'Webhook not found' });
  const https = require('https'); const http = require('http');
  const url = new URL(hook.url);
  const lib = url.protocol === 'https:' ? https : http;
  const payload = JSON.stringify({ event: 'test', timestamp: new Date().toISOString() });
  const opts = { method: 'POST', hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } };
  const r = lib.request(opts, (resp) => {
    db.prepare('INSERT INTO webhook_deliveries (webhook_id, event, payload, status, attempts) VALUES (?,?,?,?,?)').run(hook.id, 'test', payload, resp.statusCode, 1);
    res.json({ status: resp.statusCode });
  });
  r.on('error', (e) => {
    db.prepare('INSERT INTO webhook_deliveries (webhook_id, event, payload, status, attempts, last_error) VALUES (?,?,?,?,?,?)').run(hook.id, 'test', payload, 0, 1, e.message);
    res.status(500).json({ error: e.message });
  });
  r.write(payload); r.end();
});

// ---- Login history (per user) ----
router.get('/auth/login-history', authRequired, (req, res) => {
  const rows = db.prepare('SELECT * FROM login_attempts WHERE email = (SELECT email FROM users WHERE id = ?) ORDER BY created_at DESC LIMIT 20').all(req.user.id);
  res.json({ history: rows });
});

// ---- Maintenance mode check ----
router.get('/maintenance', (req, res) => {
  const s = db.prepare("SELECT value FROM settings WHERE key = 'maintenance_mode'").get();
  res.json({ maintenance: s && s.value === '1' });
});

// ---- Feature flags ----
router.get('/feature-flags', (req, res) => {
  const s = db.prepare("SELECT value FROM settings WHERE key = 'feature_flags'").get();
  let flags = {};
  try { flags = JSON.parse(s ? s.value : '{}'); } catch (e) {}
  res.json({ flags });
});

// ---- Admin: user activity log ----
router.get('/admin/activity', authRequired, requireRole('admin'), (req, res) => {
  const rows = db.prepare('SELECT a.*, u.name, u.email FROM activity_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT 100').all();
  res.json({ activity: rows });
});

// ---- Workload: least busy officer in department ----
router.get('/departments/:id/least-busy-officer', authRequired, (req, res) => {
  const officer = db.prepare(`SELECT u.id, u.name, COUNT(c.id) AS load FROM users u LEFT JOIN complaints c ON c.assigned_officer_id = u.id AND c.status NOT IN ('Resolved','Closed') WHERE u.role = 'authority' AND u.department_id = ? GROUP BY u.id ORDER BY load ASC LIMIT 1`).get(Number(req.params.id));
  res.json({ officer: officer || null });
});

// ---- Password strength (server-side check) ----
router.post('/auth/check-password-strength', (req, res) => {
  const { password } = req.body || {};
  let score = 0;
  if (!password) return res.json({ score: 0, label: 'none' });
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const labels = ['very weak', 'weak', 'fair', 'good', 'strong', 'very strong'];
  res.json({ score, label: labels[score] });
});

module.exports = router;