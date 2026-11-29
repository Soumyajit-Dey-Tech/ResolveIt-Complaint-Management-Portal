const express = require('express');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const depts = db.prepare('SELECT * FROM departments ORDER BY name').all();
  // attach counts
  const withCounts = depts.map(d => {
    const total = db.prepare('SELECT COUNT(*) AS c FROM complaints WHERE department_id = ?').get(d.id).c;
    const open = db.prepare("SELECT COUNT(*) AS c FROM complaints WHERE department_id = ? AND status NOT IN ('Resolved','Closed')").get(d.id).c;
    const officers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE department_id = ? AND role = 'authority'").get(d.id).c;
    return { ...d, total_complaints: total, open_complaints: open, officers };
  });
  res.json({ departments: withCounts });
});

router.post('/', authRequired, requireRole('admin'), (req, res) => {
  const { name, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Department name is required' });
  try {
    const info = db.prepare('INSERT INTO departments (name, description) VALUES (?,?)').run(name.trim(), description || null);
    const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(info.lastInsertRowid);
    audit(req.user, 'create_department', 'department', dept.id, { name }, req.ip);
    res.status(201).json({ department: dept });
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({ error: 'Department already exists' });
    res.status(500).json({ error: 'Failed to create department' });
  }
});

router.put('/:id', authRequired, requireRole('admin'), (req, res) => {
  const { name, description } = req.body || {};
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Department not found' });
  db.prepare('UPDATE departments SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?')
    .run(name !== undefined ? name.trim() : null, description !== undefined ? description : null, id);
  const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
  audit(req.user, 'update_department', 'department', id, { name }, req.ip);
  res.json({ department: dept });
});

router.delete('/:id', authRequired, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const inUse = db.prepare('SELECT COUNT(*) AS c FROM complaints WHERE department_id = ?').get(id).c;
  if (inUse > 0) return res.status(400).json({ error: 'Cannot delete department with existing complaints' });
  const info = db.prepare('DELETE FROM departments WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Department not found' });
  audit(req.user, 'delete_department', 'department', id, null, req.ip);
  res.json({ success: true });
});

module.exports = router;