const express = require('express');
const db = require('../db');
const { authRequired, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', authRequired, (req, res) => {
  // scope by role
  let scopeSql = '';
  const params = [];
  if (req.user.role === 'user') { scopeSql = 'WHERE creator_id = ?'; params.push(req.user.id); }
  else if (req.user.role === 'authority') { scopeSql = 'WHERE department_id = ?'; params.push(req.user.department_id); }

  const total = db.prepare(`SELECT COUNT(*) AS c FROM complaints ${scopeSql}`).get(...params).c;
  const byStatus = db.prepare(`SELECT status, COUNT(*) AS count FROM complaints ${scopeSql} GROUP BY status`).all(...params);
  const byPriority = db.prepare(`SELECT priority, COUNT(*) AS count FROM complaints ${scopeSql} GROUP BY priority`).all(...params);
  const byCategory = db.prepare(`SELECT category, COUNT(*) AS count FROM complaints ${scopeSql} GROUP BY category`).all(...params);

  const statusMap = Object.fromEntries(byStatus.map(r => [r.status, r.count]));
  const awaiting = (statusMap['Received'] || 0) + (statusMap['Assigned'] || 0) + (statusMap['Awaiting User Information'] || 0);
  const inProgress = statusMap['In Progress'] || 0;
  const resolved = (statusMap['Resolved'] || 0) + (statusMap['Closed'] || 0);
  const reopened = statusMap['Reopened'] || 0;

  const overdue = db.prepare(`SELECT COUNT(*) AS c FROM complaints ${scopeSql ? scopeSql + ' AND' : 'WHERE'} due_date < datetime('now') AND status NOT IN ('Resolved','Closed')`).get(...params).c;

  // trends last 14 days
  const trends = db.prepare(`SELECT date(created_at) AS d, COUNT(*) AS count FROM complaints ${scopeSql} ${scopeSql ? 'AND' : 'WHERE'} created_at >= date('now','-13 days') GROUP BY date(created_at) ORDER BY d ASC`).all(...params);

  // resolution time avg (resolved complaints)
  const resTimes = db.prepare(`SELECT AVG((julianday(resolved_at) - julianday(created_at)) * 24) AS hours FROM complaints ${scopeSql ? scopeSql + ' AND' : 'WHERE'} resolved_at IS NOT NULL`).get(...params).hours;

  // department distribution (admin/authority)
  let deptDist = [];
  if (req.user.role === 'admin') {
    deptDist = db.prepare(`SELECT d.name AS department, COUNT(c.id) AS count FROM departments d LEFT JOIN complaints c ON c.department_id = d.id GROUP BY d.id ORDER BY count DESC`).all();
  } else if (req.user.role === 'authority') {
    deptDist = [{ department: db.prepare('SELECT name FROM departments WHERE id = ?').get(req.user.department_id).name, count: total }];
  }

  // department performance: avg resolution hours per department (admin)
  let deptPerformance = [];
  if (req.user.role === 'admin') {
    const dSnap = db.prepare('SELECT id, name FROM departments').all();
    deptPerformance = dSnap.map(d => {
      const resTimes = db.prepare("SELECT AVG((julianday(resolved_at) - julianday(created_at)) * 24) AS hours FROM complaints WHERE department_id = ? AND resolved_at IS NOT NULL").get(d.id).hours;
      const total = db.prepare('SELECT COUNT(*) AS c FROM complaints WHERE department_id = ?').get(d.id).c;
      const resolved = db.prepare("SELECT COUNT(*) AS c FROM complaints WHERE department_id = ? AND status IN ('Resolved','Closed')").get(d.id).c;
      return { department: d.name, total, resolved, avgResolutionHours: resTimes ? Math.round(resTimes * 10) / 10 : null };
    });
  }

  res.json({
    total,
    awaiting,
    inProgress,
    resolved,
    reopened,
    overdue,
    byStatus: statusMap,
    byPriority: Object.fromEntries(byPriority.map(r => [r.priority, r.count])),
    byCategory: Object.fromEntries(byCategory.map(r => [r.category, r.count])),
    trends,
    avgResolutionHours: resTimes ? Math.round(resTimes * 10) / 10 : null,
    departmentDistribution: deptDist,
    departmentPerformance: deptPerformance,
  });
});

// public-ish stats for homepage (totals only, no private details)
router.get('/public', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS c FROM complaints').get().c;
  const resolved = db.prepare("SELECT COUNT(*) AS c FROM complaints WHERE status IN ('Resolved','Closed')").get().c;
  const departments = db.prepare('SELECT COUNT(*) AS c FROM departments').get().c;
  res.json({ total, resolved, departments });
});

module.exports = router;