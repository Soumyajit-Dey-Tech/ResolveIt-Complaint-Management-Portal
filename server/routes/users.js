const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, requireRole('admin'), (req, res) => {
  const { role, department_id, search } = req.query;
  let sql = 'SELECT id, email, name, role, department_id, created_at FROM users WHERE 1=1';
  const params = [];
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (department_id) { sql += ' AND department_id = ?'; params.push(Number(department_id)); }
  if (search) { sql += ' AND (name LIKE ? OR email LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC';
  const users = db.prepare(sql).all(...params);
  res.json({ users });
});

router.post('/', authRequired, requireRole('admin'), (req, res) => {
  const { name, email, password, role, department_id } = req.body || {};
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });
  const r = role || 'user';
  if (!['user', 'authority', 'admin'].includes(r)) return res.status(400).json({ error: 'Invalid role' });
  if (r === 'authority' && !department_id) return res.status(400).json({ error: 'Authority must be assigned to a department' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already in use' });
  const pwd = password || 'ChangeMe@123';
  if (pwd.length < 6) return res.status(400).json({ error: 'Password too short' });
  const hash = bcrypt.hashSync(pwd, 10);
  const did = department_id ? Number(department_id) : null;
  const info = db.prepare('INSERT INTO users (email, name, role, password_hash, department_id) VALUES (?,?,?,?,?)')
    .run(String(email).toLowerCase(), name.trim(), r, hash, did);
  const user = db.prepare('SELECT id, email, name, role, department_id, created_at FROM users WHERE id = ?').get(info.lastInsertRowid);
  audit(req.user, 'create_user', 'user', user.id, { email: user.email, role: r }, req.ip);
  res.status(201).json({ user });
});

router.put('/:id', authRequired, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'User not found' });
  const { name, role, department_id, password } = req.body || {};
  if (role && !['user', 'authority', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  if (role === 'authority' && (department_id === undefined ? existing.department_id : department_id) == null) {
    return res.status(400).json({ error: 'Authority must be assigned to a department' });
  }
  const newName = name !== undefined ? name.trim() : existing.name;
  const newRole = role !== undefined ? role : existing.role;
  const newDept = department_id !== undefined ? (department_id ? Number(department_id) : null) : existing.department_id;
  db.prepare('UPDATE users SET name = ?, role = ?, department_id = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(newName, newRole, newDept, id);
  if (password) {
    if (password.length < 6) return res.status(400).json({ error: 'Password too short' });
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), id);
  }
  const user = db.prepare('SELECT id, email, name, role, department_id, created_at FROM users WHERE id = ?').get(id);
  audit(req.user, 'update_user', 'user', id, { role: newRole }, req.ip);
  res.json({ user });
});

router.delete('/:id', authRequired, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'Cannot delete your own account' });
  const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'User not found' });
  audit(req.user, 'delete_user', 'user', id, null, req.ip);
  res.json({ success: true });
});

module.exports = router;