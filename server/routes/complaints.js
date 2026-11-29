const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { authRequired, requireRole, audit } = require('../middleware/auth');
const { departmentIdForCategory, departmentNameForCategory, CATEGORIES, suggestCategory } = require('../utils/routing');
const { isConfigured: emailConfigured, sendEmail } = require('../utils/mailer');
const { isConfigured: smsConfigured, sendSms } = require('../utils/sms');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, safe);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('File type not allowed'));
  },
});

const router = express.Router();

const STATUSES = ['Received', 'Assigned', 'In Progress', 'Awaiting User Information', 'Resolved', 'Rejected', 'Reopened', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

function nextReferenceNumber() {
  const year = new Date().getFullYear();
  const prefix = `RIT-${year}-`;
  const last = db.prepare("SELECT reference_number FROM complaints WHERE reference_number LIKE ? ORDER BY id DESC LIMIT 1")
    .get(prefix + '%');
  let n = 1;
  if (last) {
    const m = last.reference_number.match(/-(\d+)$/);
    if (m) n = parseInt(m[1], 10) + 1;
  }
  return `${prefix}${String(n).padStart(4, '0')}`;
}

function canViewComplaint(user, complaint) {
  if (user.role === 'admin') return true;
  if (user.role === 'authority') {
    return user.department_id === complaint.department_id;
  }
  return complaint.creator_id === user.id;
}

function enrich(complaint) {
  if (!complaint) return null;
  const creator = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(complaint.creator_id);
  const dept = db.prepare('SELECT id, name FROM departments WHERE id = ?').get(complaint.department_id);
  const officer = complaint.assigned_officer_id ? db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(complaint.assigned_officer_id) : null;
  const attachments = db.prepare('SELECT id, original_name, mime_type, size, created_at FROM attachments WHERE complaint_id = ?').all(complaint.id);
  const comments = db.prepare(`SELECT c.id, c.content, c.is_internal, c.created_at, u.id AS user_id, u.name, u.role
    FROM complaint_comments c JOIN users u ON u.id = c.user_id WHERE c.complaint_id = ? ORDER BY c.created_at ASC`).all(complaint.id);
  const history = db.prepare(`SELECT h.id, h.old_status, h.new_status, h.remarks, h.created_at, u.id AS user_id, u.name
    FROM complaint_status_history h LEFT JOIN users u ON u.id = h.changed_by WHERE h.complaint_id = ? ORDER BY h.created_at ASC`).all(complaint.id);
  const fb = db.prepare('SELECT id, rating, comments, created_at, user_id FROM feedback WHERE complaint_id = ?').get(complaint.id);
  return { ...complaint, creator, department: dept, assigned_officer: officer, attachments, comments, history, feedback: fb || null };
}

// List complaints (role-scoped)
router.get('/', authRequired, (req, res) => {
  const { status, priority, category, department_id, search, page = 1, limit = 20, sort = 'created_at', order = 'desc' } = req.query;
  const allowedSort = ['created_at', 'updated_at', 'priority', 'status', 'title'];
  const sortCol = allowedSort.includes(sort) ? sort : 'created_at';
  const sortDir = order === 'asc' ? 'ASC' : 'DESC';

  // Auto-escalate complaints overdue by more than 7 days (once)
  try {
    const overdueRows = db.prepare("SELECT id, reference_number, creator_id, department_id FROM complaints WHERE due_date < datetime('now','-7 days') AND status NOT IN ('Resolved','Closed','Rejected') AND escalated = 0").all();
    for (const c of overdueRows) {
      db.prepare('UPDATE complaints SET escalated = 1, last_escalated_at = datetime(\'now\'), updated_at = datetime(\'now\') WHERE id = ?').run(c.id);
      const officers = db.prepare("SELECT id FROM users WHERE role = 'authority' AND department_id = ?").all(c.department_id);
      for (const o of officers) {
        db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)').run(o.id, 'escalated', 'Complaint auto-escalated', `Complaint ${c.reference_number} is severely overdue and has been escalated.`, `/authority/complaints/${c.id}`);
      }
      db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)').run(c.creator_id, 'escalated', 'Complaint auto-escalated', `Your complaint ${c.reference_number} is severely overdue and has been escalated.`, `/complaints/${c.id}`);
    }
  } catch (e) { /* ignore */ }

  let where = [];
  const params = [];
  if (req.user.role === 'user') {
    where.push('c.creator_id = ?'); params.push(req.user.id);
  } else if (req.user.role === 'authority') {
    where.push('c.department_id = ?'); params.push(req.user.department_id);
  }
  if (status) { where.push('c.status = ?'); params.push(status); }
  if (priority) { where.push('c.priority = ?'); params.push(priority); }
  if (category) { where.push('c.category = ?'); params.push(category); }
  if (department_id && req.user.role === 'admin') { where.push('c.department_id = ?'); params.push(Number(department_id)); }
  if (search) {
    where.push('(c.title LIKE ? OR c.description LIKE ? OR c.reference_number LIKE ? OR c.location LIKE ? OR c.id IN (SELECT complaint_id FROM complaint_comments WHERE content LIKE ?))');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare(`SELECT COUNT(*) AS c FROM complaints c ${whereSql}`).get(...params).c;
  const offset = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(limit));
  const lim = Math.min(100, Number(limit));
  const rows = db.prepare(`SELECT c.* FROM complaints c ${whereSql} ORDER BY c.${sortCol} ${sortDir} LIMIT ? OFFSET ?`)
    .all(...params, lim, offset);
  const complaints = rows.map(enrich);
  res.json({ complaints, total, page: Number(page), limit: lim });
});

// Suggest category
router.get('/suggest-category', authRequired, (req, res) => {
  const { text } = req.query;
  const suggested = suggestCategory(text || '');
  res.json({ suggested });
});

router.get('/suggest-priority', authRequired, (req, res) => {
  const { text } = req.query;
  const { suggestPriority } = require('../utils/routing');
  res.json({ suggested: suggestPriority(text || '') });
});

// Get single
router.get('/:id', authRequired, (req, res) => {
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(Number(req.params.id));
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (!canViewComplaint(req.user, complaint)) return res.status(403).json({ error: 'Access denied' });
  // hide internal comments for non-staff
  const enriched = enrich(complaint);
  if (req.user.role === 'user') {
    enriched.comments = enriched.comments.filter(c => !c.is_internal);
  }
  res.json({ complaint: enriched });
});

// Create
router.post('/', authRequired, upload.single('attachment'), (req, res) => {
  // parse fields (multipart or json)
  const body = req.body || {};
  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  const category = body.category;
  const priority = body.priority || 'Medium';
  const location = body.location ? String(body.location).trim() : null;
  const contact_info = body.contact_info ? String(body.contact_info).trim() : null;

  if (!title) return res.status(400).json({ error: 'Title is required' });
  if (!description) return res.status(400).json({ error: 'Description is required' });
  if (!CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category' });
  if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });

  // duplicate-click guard: recent identical submission by same user within 30s
  const recent = db.prepare(`SELECT id FROM complaints WHERE creator_id = ? AND title = ? AND created_at > datetime('now', '-30 seconds')`).get(req.user.id, title);
  if (recent) return res.status(409).json({ error: 'Duplicate submission detected. Please wait.' });

  const department_id = departmentIdForCategory(category);
  const reference_number = nextReferenceNumber();

  // due date: urgent 2 days, high 5, medium 10, low 14
  const days = { Urgent: 2, High: 5, Medium: 10, Low: 14 }[priority] || 10;
  const due = new Date(Date.now() + days * 86400000).toISOString().slice(0, 19).replace('T', ' ');

  const info = db.prepare(`INSERT INTO complaints
    (reference_number, title, description, category, priority, status, location, contact_info, creator_id, department_id, due_date)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(reference_number, title, description, category, priority, 'Received', location, contact_info, req.user.id, department_id, due);

  const complaintId = info.lastInsertRowid;

  // assignment record
  db.prepare('INSERT INTO complaint_assignments (complaint_id, department_id, assigned_by, note) VALUES (?,?,?,?)')
    .run(complaintId, department_id, req.user.id, 'Auto-routed by category');

  // status history
  db.prepare('INSERT INTO complaint_status_history (complaint_id, old_status, new_status, changed_by, remarks) VALUES (?,?,?,?,?)')
    .run(complaintId, null, 'Received', req.user.id, 'Complaint submitted');

  // attachment
  if (req.file) {
    db.prepare('INSERT INTO attachments (complaint_id, filename, original_name, mime_type, size, path, uploaded_by) VALUES (?,?,?,?,?,?,?)')
      .run(complaintId, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, req.file.path, req.user.id);
  }

  // notifications: to creator
  db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
    .run(req.user.id, 'submitted', 'Complaint submitted', `Your complaint ${reference_number} has been received and routed to ${departmentNameForCategory(category)}.`, `/complaints/${complaintId}`);

  if (emailConfigured()) {
    sendEmail(req.user.email, `Complaint ${reference_number} received`, `Your complaint "${title}" has been received and routed to ${departmentNameForCategory(category)}.\nReference: ${reference_number}`).catch(() => {});
  }

  // notify department authorities
  const officers = db.prepare("SELECT id FROM users WHERE role = 'authority' AND department_id = ?").all(department_id);
  for (const o of officers) {
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(o.id, 'assigned', 'New complaint assigned', `New complaint ${reference_number}: ${title}`, `/authority/complaints/${complaintId}`);
  }

  audit(req.user, 'create_complaint', 'complaint', complaintId, { reference_number, category, priority }, req.ip);

  const complaint = enrich(db.prepare('SELECT * FROM complaints WHERE id = ?').get(complaintId));
  res.status(201).json({
    complaint,
    reference_number,
    assigned_department: departmentNameForCategory(category),
  });
});

// Update status (authority/admin)
router.patch('/:id/status', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (req.user.role === 'user') return res.status(403).json({ error: 'Not permitted' });
  if (req.user.role === 'authority' && req.user.department_id !== complaint.department_id) return res.status(403).json({ error: 'Access denied' });

  const { status, remarks, resolution_details } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const old = complaint.status;
  const updates = { status, updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') };
  if (resolution_details !== undefined) updates.resolution_details = resolution_details;
  if (status === 'Resolved' || status === 'Closed') updates.resolved_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
  if (status === 'Resolved' && !complaint.assigned_officer_id) updates.assigned_officer_id = req.user.id;

  const setSql = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE complaints SET ${setSql} WHERE id = ?`).run(...Object.values(updates), id);

  db.prepare('INSERT INTO complaint_status_history (complaint_id, old_status, new_status, changed_by, remarks) VALUES (?,?,?,?,?)')
    .run(id, old, status, req.user.id, remarks || null);

  // notification to creator
  db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
    .run(complaint.creator_id, 'status_changed', 'Complaint status updated', `Your complaint ${complaint.reference_number} is now ${status}.`, `/complaints/${id}`);

  if (emailConfigured()) {
    const creator = db.prepare('SELECT email FROM users WHERE id = ?').get(complaint.creator_id);
    if (creator) sendEmail(creator.email, `Complaint ${complaint.reference_number} updated`, `Your complaint is now: ${status}.\nRemarks: ${remarks || '—'}`).catch(() => {});
  }
  if (smsConfigured() && complaint.contact_info) {
    sendSms(complaint.contact_info, `ResolveIT: Your complaint ${complaint.reference_number} is now ${status}.`).catch(() => {});
  }

  // if awaiting info, note
  if (status === 'Awaiting User Information') {
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(complaint.creator_id, 'info_requested', 'Additional information requested', `Authority requested more information on ${complaint.reference_number}.`, `/complaints/${id}`);
  }

  audit(req.user, 'status_change', 'complaint', id, { from: old, to: status }, req.ip);

  const updated = enrich(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
  res.json({ complaint: updated });
});

// Reassign (admin or authorized authority)
router.patch('/:id/assign', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (req.user.role === 'user') return res.status(403).json({ error: 'Not permitted' });
  if (req.user.role === 'authority' && req.user.department_id !== complaint.department_id) return res.status(403).json({ error: 'Access denied' });

  const { department_id, officer_id, note } = req.body || {};
  const newDept = department_id ? Number(department_id) : complaint.department_id;
  const deptExists = db.prepare('SELECT id FROM departments WHERE id = ?').get(newDept);
  if (!deptExists) return res.status(400).json({ error: 'Invalid department' });
  let newOfficer = officer_id !== undefined ? (officer_id ? Number(officer_id) : null) : complaint.assigned_officer_id;
  if (newOfficer) {
    const u = db.prepare('SELECT id, role, department_id FROM users WHERE id = ?').get(newOfficer);
    if (!u || u.role !== 'authority') return res.status(400).json({ error: 'Invalid officer' });
    if (u.department_id !== newDept) return res.status(400).json({ error: 'Officer not in selected department' });
  }

  db.prepare('UPDATE complaints SET department_id = ?, assigned_officer_id = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(newDept, newOfficer, id);
  db.prepare('INSERT INTO complaint_assignments (complaint_id, department_id, officer_id, assigned_by, note) VALUES (?,?,?,?,?)')
    .run(id, newDept, newOfficer, req.user.id, note || 'Reassigned');
  // if department changed, move to Assigned
  if (newDept !== complaint.department_id) {
    db.prepare('INSERT INTO complaint_status_history (complaint_id, old_status, new_status, changed_by, remarks) VALUES (?,?,?,?,?)')
      .run(id, complaint.status, 'Assigned', req.user.id, note || 'Reassigned to department');
    db.prepare("UPDATE complaints SET status = 'Assigned', updated_at = datetime('now') WHERE id = ?").run(id);
  }

  // notify new dept officers and creator
  const officers = db.prepare("SELECT id FROM users WHERE role = 'authority' AND department_id = ?").all(newDept);
  const dept = db.prepare('SELECT name FROM departments WHERE id = ?').get(newDept);
  for (const o of officers) {
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(o.id, 'assigned', 'Complaint reassigned', `Complaint ${complaint.reference_number} assigned to ${dept.name}.`, `/authority/complaints/${id}`);
  }
  db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
    .run(complaint.creator_id, 'assigned', 'Complaint reassigned', `Your complaint ${complaint.reference_number} was reassigned to ${dept.name}.`, `/complaints/${id}`);

  audit(req.user, 'reassign_complaint', 'complaint', id, { department_id: newDept, officer_id: newOfficer }, req.ip);
  const updated = enrich(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
  res.json({ complaint: updated });
});

// Add comment
router.post('/:id/comments', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (!canViewComplaint(req.user, complaint)) return res.status(403).json({ error: 'Access denied' });
  const { content, is_internal } = req.body || {};
  if (!content || !String(content).trim()) return res.status(400).json({ error: 'Content required' });
  const internal = (req.user.role === 'user') ? 0 : (is_internal ? 1 : 0);
  db.prepare('INSERT INTO complaint_comments (complaint_id, user_id, content, is_internal) VALUES (?,?,?,?)')
    .run(id, req.user.id, String(content).trim(), internal);
  // notify creator if authority comments
  if (req.user.role !== 'user') {
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(complaint.creator_id, 'comment', 'New remark on your complaint', `An update was posted on ${complaint.reference_number}.`, `/complaints/${id}`);
  }
  // notify watchers
  const watchers = db.prepare('SELECT user_id FROM complaint_watchers WHERE complaint_id = ?').all(id);
  for (const w of watchers) {
    if (w.user_id === req.user.id) continue;
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(w.user_id, 'comment', 'New remark on watched complaint', `An update was posted on ${complaint.reference_number}.`, `/complaints/${id}`);
  }
  const updated = enrich(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
  if (req.user.role === 'user') updated.comments = updated.comments.filter(c => !c.is_internal);
  res.status(201).json({ complaint: updated });
});

// CSV export
router.get('/export/csv', authRequired, (req, res) => {
  if (req.user.role === 'user') return res.status(403).json({ error: 'Not permitted' });
  let where = [];
  const params = [];
  if (req.user.role === 'authority') { where.push('c.department_id = ?'); params.push(req.user.department_id); }
  const { status, priority, category } = req.query;
  if (status) { where.push('c.status = ?'); params.push(status); }
  if (priority) { where.push('c.priority = ?'); params.push(priority); }
  if (category) { where.push('c.category = ?'); params.push(category); }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const rows = db.prepare(`SELECT c.reference_number, c.title, c.category, c.priority, c.status, c.location, c.created_at, c.updated_at, c.resolved_at, u.name AS creator, d.name AS department
    FROM complaints c JOIN users u ON u.id = c.creator_id JOIN departments d ON d.id = c.department_id ${whereSql} ORDER BY c.created_at DESC`).all(...params);

  const header = ['Reference','Title','Category','Priority','Status','Location','Created','Updated','Resolved','Creator','Department'];
  const escape = (v) => {
    if (v == null) return '';
    const s = String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push([r.reference_number, r.title, r.category, r.priority, r.status, r.location, r.created_at, r.updated_at, r.resolved_at, r.creator, r.department].map(escape).join(','));
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="complaints-export.csv"');
  res.send(lines.join('\n'));
});

// Feedback submission (eligible resolved complaints only)
router.post('/:id/feedback', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (complaint.creator_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
  if (!['Resolved', 'Closed'].includes(complaint.status)) return res.status(400).json({ error: 'Feedback allowed only for resolved complaints' });
  const { rating, comments } = req.body || {};
  const r = Number(rating);
  if (!r || r < 1 || r > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
  // upsert
  const existing = db.prepare('SELECT id FROM feedback WHERE complaint_id = ?').get(id);
  if (existing) {
    db.prepare('UPDATE feedback SET rating = ?, comments = ? WHERE complaint_id = ?').run(r, comments || null, id);
  } else {
    db.prepare('INSERT INTO feedback (complaint_id, user_id, rating, comments) VALUES (?,?,?,?)').run(id, req.user.id, r, comments || null);
  }
  const fb = db.prepare('SELECT id, rating, comments, created_at, user_id FROM feedback WHERE complaint_id = ?').get(id);
  res.status(201).json({ feedback: fb });
});

router.get('/:id/feedback', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (!canViewComplaint(req.user, complaint)) return res.status(403).json({ error: 'Access denied' });
  const fb = db.prepare('SELECT f.id, f.rating, f.comments, f.created_at, u.name FROM feedback f JOIN users u ON u.id = f.user_id WHERE f.complaint_id = ?').get(id);
  res.json({ feedback: fb || null });
});

// Escalate overdue complaints (admin/authority)
router.post('/escalate-overdue', authRequired, (req, res) => {
  if (req.user.role === 'user') return res.status(403).json({ error: 'Not permitted' });
  let scope = '';
  const params = [];
  if (req.user.role === 'authority') { scope = ' AND department_id = ?'; params.push(req.user.department_id); }
  const rows = db.prepare(`SELECT id, reference_number, creator_id, department_id FROM complaints WHERE due_date < datetime('now') AND status NOT IN ('Resolved','Closed','Rejected') AND escalated = 0${scope}`).all(...params);
  let count = 0;
  for (const c of rows) {
    db.prepare('UPDATE complaints SET escalated = 1, updated_at = datetime(\'now\') WHERE id = ?').run(c.id);
    // notify authority officers of department
    const officers = db.prepare("SELECT id FROM users WHERE role = 'authority' AND department_id = ?").all(c.department_id);
    for (const o of officers) {
      db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
        .run(o.id, 'escalated', 'Complaint escalated', `Overdue complaint ${c.reference_number} has been escalated.`, `/authority/complaints/${c.id}`);
    }
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(c.creator_id, 'escalated', 'Complaint escalated', `Your complaint ${c.reference_number} is overdue and has been escalated.`, `/complaints/${c.id}`);
    count++;
  }
  audit(req.user, 'escalate_overdue', 'complaint', null, { count }, req.ip);
  res.json({ escalated: count });
});

// Authenticated attachment download (protects files)
router.get('/attachments/:id', authRequired, (req, res) => {
  const att = db.prepare('SELECT * FROM attachments WHERE id = ?').get(Number(req.params.id));
  if (!att) return res.status(404).json({ error: 'Attachment not found' });
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(att.complaint_id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (!canViewComplaint(req.user, complaint)) return res.status(403).json({ error: 'Access denied' });
  const fs = require('fs');
  if (!fs.existsSync(att.path)) return res.status(404).json({ error: 'File not found' });
  res.setHeader('Content-Type', att.mime_type || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${att.original_name}"`);
  res.sendFile(require('path').resolve(att.path));
});

// Reopen a resolved/closed complaint (creator or staff)
router.post('/:id/reopen', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!complaint) return res.status(404).json({ error: 'Complaint not found' });
  if (req.user.role === 'user' && complaint.creator_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  if (req.user.role === 'authority' && req.user.department_id !== complaint.department_id) return res.status(403).json({ error: 'Access denied' });
  if (!['Resolved', 'Closed', 'Rejected'].includes(complaint.status)) return res.status(400).json({ error: 'Only resolved/closed/rejected complaints can be reopened' });
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  db.prepare("UPDATE complaints SET status = 'Reopened', reopened_count = COALESCE(reopened_count,0)+1, updated_at = ? WHERE id = ?").run(now, id);
  db.prepare('INSERT INTO complaint_status_history (complaint_id, old_status, new_status, changed_by, remarks) VALUES (?,?,?,?,?)')
    .run(id, complaint.status, 'Reopened', req.user.id, (req.body && req.body.reason) || 'Reopened by user');
  db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
    .run(complaint.creator_id, 'reopened', 'Complaint reopened', `Your complaint ${complaint.reference_number} has been reopened.`, `/complaints/${id}`);
  // notify department officers
  const officers = db.prepare("SELECT id FROM users WHERE role = 'authority' AND department_id = ?").all(complaint.department_id);
  for (const o of officers) {
    db.prepare('INSERT INTO notifications (user_id, type, title, message, link) VALUES (?,?,?,?,?)')
      .run(o.id, 'reopened', 'Complaint reopened', `Complaint ${complaint.reference_number} was reopened.`, `/authority/complaints/${id}`);
  }
  audit(req.user, 'reopen_complaint', 'complaint', id, { from: complaint.status }, req.ip);
  const updated = enrich(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
  res.json({ complaint: updated });
});

// Delete (admin only)
router.delete('/:id', authRequired, requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM complaints WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Complaint not found' });
  audit(req.user, 'delete_complaint', 'complaint', id, null, req.ip);
  res.json({ success: true });
});

module.exports = { router, STATUSES, PRIORITIES, CATEGORIES, nextReferenceNumber };