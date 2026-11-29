const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');

const router = express.Router();

// Download a SQLite backup (admin only)
router.get('/backup', authRequired, requireRole('admin'), (req, res) => {
  const backupPath = path.join(__dirname, '..', 'data', `backup-${Date.now()}.db`);
  const dir = path.dirname(backupPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  db.backup(backupPath).then(() => {
    res.download(backupPath, 'resolveit-backup.db', (err) => {
      // cleanup after send
      try { fs.unlinkSync(backupPath); } catch (e) {}
    });
    audit(req.user, 'backup_download', 'system', null, null, req.ip);
  }).catch((e) => {
    res.status(500).json({ error: 'Backup failed: ' + e.message });
  });
});

// Purge complaints older than N days (admin only) - data retention
router.post('/purge', authRequired, requireRole('admin'), (req, res) => {
  const days = Number(req.body && req.body.days) || 365;
  if (days < 30) return res.status(400).json({ error: 'Retention period must be at least 30 days' });
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 19).replace('T', ' ');
  // delete subrecords then complaints
  const old = db.prepare('SELECT id FROM complaints WHERE created_at < ?').all(cutoff);
  const ids = old.map(r => r.id);
  if (ids.length === 0) return res.json({ purged: 0 });
  const placeholders = ids.map(() => '?').join(',');
  for (const col of ['complaint_status_history', 'complaint_comments', 'attachments', 'complaint_assignments', 'feedback']) {
    db.prepare(`DELETE FROM ${col} WHERE complaint_id IN (${placeholders})`).run(...ids);
  }
  const info = db.prepare(`DELETE FROM complaints WHERE created_at < ?`).run(cutoff);
  db.prepare('DELETE FROM notifications WHERE created_at < ?').run(cutoff);
  audit(req.user, 'purge_old_records', 'system', null, { days, count: info.changes }, req.ip);
  res.json({ purged: info.changes, cutoff });
});

module.exports = router;