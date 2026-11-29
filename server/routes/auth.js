const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, authRequired, audit } = require('../middleware/auth');

const router = express.Router();

// Register (only 'user' role allowed from public registration)
router.post('/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
  if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) return res.status(400).json({ error: 'Invalid email address' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (email, name, role, password_hash) VALUES (?,?,?,?)')
    .run(email.toLowerCase(), name.trim(), 'user', hash);
  const user = db.prepare('SELECT id, email, name, role, department_id FROM users WHERE id = ?').get(info.lastInsertRowid);
  const token = signToken(user);
  audit(user, 'register', 'user', user.id, { email: user.email }, req.ip);
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const emailL = String(email).toLowerCase();
  // lockout check
  const recentFails = db.prepare("SELECT COUNT(*) AS c FROM login_attempts WHERE email = ? AND success = 0 AND created_at > datetime('now','-15 minutes')").get(emailL).c;
  if (recentFails >= 5) return res.status(429).json({ error: 'Account temporarily locked. Try again later.' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(emailL);
  const ok = user && bcrypt.compareSync(password, user.password_hash);
  db.prepare('INSERT INTO login_attempts (email, ip, success) VALUES (?,?,?)').run(emailL, req.ip, ok ? 1 : 0);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
  const safe = { id: user.id, email: user.email, name: user.name, role: user.role, department_id: user.department_id };
  const token = signToken(safe);
  try {
    db.prepare('INSERT INTO sessions (user_id, ip, user_agent) VALUES (?,?,?)').run(safe.id, req.ip, req.headers['user-agent'] || null);
  } catch (e) {}
  audit(safe, 'login', 'user', safe.id, null, req.ip);
  res.json({ token, user: safe });
});

router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

router.put('/profile', authRequired, (req, res) => {
  const { name } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
  db.prepare('UPDATE users SET name = ?, updated_at = datetime(\'now\') WHERE id = ?').run(name.trim(), req.user.id);
  const user = db.prepare('SELECT id, email, name, role, department_id FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

router.post('/change-password', authRequired, (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password) return res.status(400).json({ error: 'Both passwords are required' });
  if (new_password.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
  const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  const bcrypt = require('bcryptjs');
  if (!bcrypt.compareSync(current_password, u.password_hash)) return res.status(401).json({ error: 'Current password is incorrect' });
  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(bcrypt.hashSync(new_password, 10), req.user.id);
  res.json({ success: true });
});

module.exports = router;