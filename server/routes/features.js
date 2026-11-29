const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');
const { sendEmail } = require('../utils/mailer');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ---- Settings ----
router.get('/settings', authRequired, (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  res.json({ settings: Object.fromEntries(rows.map(r => [r.key, r.value])) });
});
router.put('/settings', authRequired, requireRole('admin'), (req, res) => {
  const entries = req.body || {};
  const stmt = db.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?,?,datetime(\'now\')) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at');
  for (const k in entries) stmt.run(k, String(entries[k]));
  audit(req.user, 'update_settings', 'system', null, entries, req.ip);
  res.json({ success: true });
});

// ---- Tags ----
router.get('/tags', authRequired, (req, res) => {
  res.json({ tags: db.prepare('SELECT * FROM tags ORDER BY name').all() });
});
router.post('/tags', authRequired, requireRole('admin'), (req, res) => {
  const { name, color } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Name required' });
  try {
    const info = db.prepare('INSERT INTO tags (name, color) VALUES (?,?)').run(name.trim(), color || '#24483F');
    res.status(201).json({ tag: { id: info.lastInsertRowid, name: name.trim(), color: color || '#24483F' } });
  } catch (e) { res.status(409).json({ error: 'Tag exists' }); }
});
router.post('/complaints/:id/tags', authRequired, (req, res) => {
  const { tag_id } = req.body || {};
  db.prepare('INSERT OR IGNORE INTO complaint_tags (complaint_id, tag_id) VALUES (?,?)').run(Number(req.params.id), Number(tag_id));
  res.json({ success: true });
});
router.delete('/complaints/:id/tags/:tagId', authRequired, (req, res) => {
  db.prepare('DELETE FROM complaint_tags WHERE complaint_id = ? AND tag_id = ?').run(Number(req.params.id), Number(req.params.tagId));
  res.json({ success: true });
});
router.get('/complaints/:id/tags', authRequired, (req, res) => {
  const tags = db.prepare('SELECT t.* FROM tags t JOIN complaint_tags ct ON ct.tag_id = t.id WHERE ct.complaint_id = ?').all(Number(req.params.id));
  res.json({ tags });
});

// ---- Watchers ----
router.post('/complaints/:id/watch', authRequired, (req, res) => {
  db.prepare('INSERT OR IGNORE INTO complaint_watchers (complaint_id, user_id) VALUES (?,?)').run(Number(req.params.id), req.user.id);
  res.json({ watching: true });
});
router.delete('/complaints/:id/watch', authRequired, (req, res) => {
  db.prepare('DELETE FROM complaint_watchers WHERE complaint_id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ watching: false });
});

// ---- Comment reactions ----
router.post('/comments/:id/react', authRequired, (req, res) => {
  const { reaction } = req.body || {};
  if (!reaction) return res.status(400).json({ error: 'Reaction required' });
  db.prepare('INSERT INTO comment_reactions (comment_id, user_id, reaction) VALUES (?,?,?) ON CONFLICT(comment_id,user_id) DO UPDATE SET reaction=excluded.reaction').run(Number(req.params.id), req.user.id, reaction);
  res.json({ success: true });
});

// ---- Saved filters ----
router.get('/saved-filters', authRequired, (req, res) => {
  const rows = db.prepare('SELECT * FROM saved_filters WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ filters: rows.map(r => ({ ...r, filters: JSON.parse(r.filters) })) });
});
router.post('/saved-filters', authRequired, (req, res) => {
  const { name, filters } = req.body || {};
  if (!name || !filters) return res.status(400).json({ error: 'Name and filters required' });
  const info = db.prepare('INSERT INTO saved_filters (user_id, name, filters) VALUES (?,?,?)').run(req.user.id, name, JSON.stringify(filters));
  res.status(201).json({ id: info.lastInsertRowid });
});
router.delete('/saved-filters/:id', authRequired, (req, res) => {
  db.prepare('DELETE FROM saved_filters WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ success: true });
});

// ---- Webhooks ----
router.get('/webhooks', authRequired, requireRole('admin'), (req, res) => {
  res.json({ webhooks: db.prepare('SELECT id, url, events, active, created_at FROM webhooks ORDER BY created_at DESC').all() });
});
router.post('/webhooks', authRequired, requireRole('admin'), (req, res) => {
  const { url, events } = req.body || {};
  if (!url || !events) return res.status(400).json({ error: 'URL and events required' });
  const secret = crypto.randomBytes(16).toString('hex');
  const info = db.prepare('INSERT INTO webhooks (url, events, secret, created_by) VALUES (?,?,?,?)').run(url, Array.isArray(events) ? events.join(',') : events, secret, req.user.id);
  res.status(201).json({ id: info.lastInsertRowid, secret });
});
router.delete('/webhooks/:id', authRequired, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM webhooks WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ---- Password reset ----
router.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body || {};
  const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(String(email || '').toLowerCase());
  // always respond success to avoid enumeration
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000).toISOString().slice(0, 19).replace('T', ' ');
    db.prepare('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?,?,?)').run(user.id, token, expires);
    const link = `${process.env.APP_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    sendEmail(user.email, 'ResolveIT password reset', `Reset your password: ${link}\nExpires in 1 hour.`).catch(() => {});
  }
  res.json({ success: true, message: 'If the email exists, a reset link has been sent.' });
});
router.post('/auth/reset-password', (req, res) => {
  const { token, new_password } = req.body || {};
  if (!token || !new_password || new_password.length < 6) return res.status(400).json({ error: 'Invalid request' });
  const row = db.prepare('SELECT * FROM password_resets WHERE token = ? AND used = 0').get(token);
  if (!row) return res.status(400).json({ error: 'Invalid or used token' });
  if (new Date(row.expires_at) < new Date()) return res.status(400).json({ error: 'Token expired' });
  const bcrypt = require('bcryptjs');
  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(bcrypt.hashSync(new_password, 10), row.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(row.id);
  res.json({ success: true });
});

// ---- 2FA (TOTP) ----
let otplib = null;
try { otplib = require('otplib'); } catch (e) { otplib = null; }
router.post('/auth/2fa/setup', authRequired, (req, res) => {
  if (!otplib) return res.status(501).json({ error: '2FA not available (otplib missing)' });
  const secret = otplib.authenticator.generateSecret();
  db.prepare('INSERT INTO totp_secrets (user_id, secret, enabled) VALUES (?,?,0) ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret, enabled=0').run(req.user.id, secret);
  const otpauth = otplib.authenticator.keyuri(req.user.email, 'ResolveIT', secret);
  res.json({ secret, otpauth });
});
router.post('/auth/2fa/verify', authRequired, (req, res) => {
  if (!otplib) return res.status(501).json({ error: '2FA not available' });
  const { token } = req.body || {};
  const row = db.prepare('SELECT secret FROM totp_secrets WHERE user_id = ?').get(req.user.id);
  if (!row) return res.status(400).json({ error: '2FA not set up' });
  const ok = otplib.authenticator.verify({ token, secret: row.secret });
  if (!ok) return res.status(400).json({ error: 'Invalid code' });
  db.prepare('UPDATE totp_secrets SET enabled = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ success: true, enabled: true });
});
router.post('/auth/2fa/disable', authRequired, (req, res) => {
  db.prepare('DELETE FROM totp_secrets WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

// ---- Audit logs viewer ----
router.get('/admin/audit-logs', authRequired, requireRole('admin'), (req, res) => {
  const { limit = 50, offset = 0 } = req.query;
  const rows = db.prepare('SELECT a.*, u.name, u.email FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT ? OFFSET ?').all(Number(limit), Number(offset));
  const total = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;
  res.json({ logs: rows, total });
});

// ---- Sessions ----
router.get('/admin/sessions', authRequired, requireRole('admin'), (req, res) => {
  const rows = db.prepare('SELECT s.*, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id ORDER BY s.last_seen DESC LIMIT 100').all();
  res.json({ sessions: rows });
});
router.delete('/admin/sessions/:id', authRequired, requireRole('admin'), (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true });
});

// ---- Merge complaints ----
router.post('/complaints/:id/merge', authRequired, requireRole('admin'), (req, res) => {
  const targetId = Number(req.params.id);
  const { source_id } = req.body || {};
  if (!source_id) return res.status(400).json({ error: 'source_id required' });
  const t = db.prepare('SELECT * FROM complaints WHERE id = ?').get(targetId);
  const s = db.prepare('SELECT * FROM complaints WHERE id = ?').get(Number(source_id));
  if (!t || !s) return res.status(404).json({ error: 'Complaint not found' });
  // move comments, history, attachments to target
  for (const col of ['complaint_comments', 'complaint_status_history', 'attachments', 'complaint_tags']) {
    db.prepare(`UPDATE ${col} SET complaint_id = ? WHERE complaint_id = ?`).run(targetId, Number(source_id));
  }
  db.prepare('INSERT INTO complaint_comments (complaint_id, user_id, content, is_internal) VALUES (?,?,?,?)')
    .run(targetId, req.user.id, `Merged complaint ${s.reference_number} into ${t.reference_number}.`, 1);
  // delete source
  db.prepare('DELETE FROM complaints WHERE id = ?').run(Number(source_id));
  audit(req.user, 'merge_complaints', 'complaint', targetId, { source: source_id }, req.ip);
  res.json({ success: true, target: targetId });
});

// ---- Excel export ----
router.get('/complaints/export/xlsx', authRequired, (req, res) => {
  if (req.user.role === 'user') return res.status(403).json({ error: 'Not permitted' });
  let q = db.prepare('SELECT c.reference_number, c.title, c.category, c.priority, c.status, c.location, c.created_at, c.updated_at, c.resolved_at, u.name AS creator, d.name AS department FROM complaints c JOIN users u ON u.id = c.creator_id JOIN departments d ON d.id = c.department_id ORDER BY c.created_at DESC');
  const rows = q.all();
  let XLSX;
  try { XLSX = require('xlsx'); } catch (e) { return res.status(500).json({ error: 'xlsx module missing' }); }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Complaints');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="complaints-export.xlsx"');
  res.send(buf);
});

// ---- CSV import (admin) ----
router.post('/admin/import-csv', authRequired, requireRole('admin'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File required' });
  const text = req.file.buffer.toString('utf8');
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return res.status(400).json({ error: 'Empty CSV' });
  const header = lines[0].split(',').map(h => h.trim().toLowerCase());
  const idx = (name) => header.indexOf(name);
  let imported = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const title = cols[idx('title')] || cols[1];
    const description = cols[idx('description')] || cols[2] || title;
    const category = cols[idx('category')] || 'Other';
    const priority = cols[idx('priority')] || 'Medium';
    if (!title) continue;
    const deptId = db.prepare('SELECT id FROM departments WHERE name = ?').get(category)?.id || db.prepare("SELECT id FROM departments WHERE name = 'General Administration'").get().id;
    const ref = `RIT-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9000)+1000)}`;
    db.prepare('INSERT INTO complaints (reference_number, title, description, category, priority, status, creator_id, department_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,datetime(\'now\'),datetime(\'now\'))')
      .run(ref, title, description, category, priority, 'Received', req.user.id, deptId);
    imported++;
  }
  audit(req.user, 'import_csv', 'system', null, { imported }, req.ip);
  res.json({ imported });
});

// ---- Satisfaction analytics ----
router.get('/stats/satisfaction', authRequired, (req, res) => {
  const rows = db.prepare('SELECT f.rating, c.department_id, d.name AS department FROM feedback f JOIN complaints c ON c.id = f.complaint_id JOIN departments d ON d.id = c.department_id').all();
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0;
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of rows) dist[r.rating]++;
  const byDept = {};
  for (const r of rows) {
    if (!byDept[r.department]) byDept[r.department] = { sum: 0, count: 0 };
    byDept[r.department].sum += r.rating;
    byDept[r.department].count++;
  }
  const deptAvg = Object.entries(byDept).map(([d, v]) => ({ department: d, avg: Math.round((v.sum / v.count) * 10) / 10, count: v.count }));
  res.json({ total: rows.length, average: Math.round(avg * 10) / 10, distribution: dist, byDepartment: deptAvg });
});

// ---- SLA settings helper ----
router.get('/sla', authRequired, (req, res) => {
  const sla = db.prepare("SELECT value FROM settings WHERE key = 'sla_days'").get();
  res.json({ sla_days: Number(sla ? sla.value : 7) });
});

module.exports = router;