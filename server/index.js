require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const db = require('./db');
require('./seed'); // idempotent seed

const authRoutes = require('./routes/auth');
const deptRoutes = require('./routes/departments');
const userRoutes = require('./routes/users');
const complaintRoutes = require('./routes/complaints').router;
const notifRoutes = require('./routes/notifications');
const statsRoutes = require('./routes/stats');
const adminRoutes = require('./routes/admin');
const featuresRoutes = require('./routes/features');
const features2Routes = require('./routes/features2');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true, credentials: true }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });
}
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// uploads
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (req, res) => {
  try {
    const db = require('./db');
    db.prepare('SELECT 1').get();
    res.json({ ok: true, service: 'ResolveIT API', db: 'connected', uptime: Math.round(process.uptime()) });
  } catch (e) {
    res.status(500).json({ ok: false, db: 'error', error: e.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/departments', deptRoutes);
app.use('/api/users', userRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/notifications', notifRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/admin', adminRoutes);
// maintenance mode
app.use('/api', (req, res, next) => {
  if (req.path === '/maintenance' || req.path === '/health') return next();
  try {
    const db = require('./db');
    const s = db.prepare("SELECT value FROM settings WHERE key = 'maintenance_mode'").get();
    if (s && s.value === '1') return res.status(503).json({ error: 'System under maintenance' });
  } catch (e) {}
  next();
});
app.use('/api', featuresRoutes);
app.use('/api', features2Routes);

// request logging
const morgan = require('morgan');
app.use(morgan('combined'));

// Serve built frontend in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads')) return res.status(404).end();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large (max 5MB)' });
  res.status(400).json({ error: err.message || 'Request failed' });
});

app.listen(PORT, () => {
  console.log(`ResolveIT API running on http://localhost:${PORT}`);
});