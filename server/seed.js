const db = require('./db');
const bcrypt = require('bcryptjs');

const departments = [
  { name: 'IT Services', description: 'Wi-Fi, internet, software, computers, student portals, technical problems.' },
  { name: 'Facilities & Maintenance', description: 'Classrooms, electricity, water, cleanliness, furniture, repairs.' },
  { name: 'Academic Affairs', description: 'Examinations, timetables, course-related issues, academic procedures.' },
  { name: 'Administration', description: 'Student records, documentation, general administrative issues.' },
  { name: 'Accounts & Finance', description: 'Tuition fees, payments, receipts, refunds, billing.' },
  { name: 'Student Support', description: 'Student welfare, campus support, and general assistance.' },
  { name: 'General Administration', description: 'Initial review and reassignment for uncategorized complaints.' },
];

const insertDept = db.prepare('INSERT OR IGNORE INTO departments (name, description) VALUES (?, ?)');
for (const d of departments) insertDept.run(d.name, d.description);

// category -> department name mapping
const categoryMap = {
  'IT Services': 'IT Services',
  'Facilities & Maintenance': 'Facilities & Maintenance',
  'Academic Affairs': 'Academic Affairs',
  'Administration': 'Administration',
  'Accounts & Finance': 'Accounts & Finance',
  'Student Support': 'Student Support',
  'Other': 'General Administration',
};

function deptId(name) { return db.prepare('SELECT id FROM departments WHERE name = ?').get(name).id; }

const users = [
  { email: 'admin@resolveit.local', name: 'Portal Administrator', role: 'admin', password: 'Admin@123', dept: null },
  { email: 'it@resolveit.local', name: 'IT Services Officer', role: 'authority', password: 'Authority@123', dept: 'IT Services' },
  { email: 'facilities@resolveit.local', name: 'Facilities Officer', role: 'authority', password: 'Authority@123', dept: 'Facilities & Maintenance' },
  { email: 'academic@resolveit.local', name: 'Academic Affairs Officer', role: 'authority', password: 'Authority@123', dept: 'Academic Affairs' },
  { email: 'adminofficer@resolveit.local', name: 'Administration Officer', role: 'authority', password: 'Authority@123', dept: 'Administration' },
  { email: 'accounts@resolveit.local', name: 'Accounts Officer', role: 'authority', password: 'Authority@123', dept: 'Accounts & Finance' },
  { email: 'support@resolveit.local', name: 'Student Support Officer', role: 'authority', password: 'Authority@123', dept: 'Student Support' },
  { email: 'user@resolveit.local', name: 'Demo Student', role: 'user', password: 'User@123', dept: null },
];

const insertUser = db.prepare('INSERT OR IGNORE INTO users (email, name, role, password_hash, department_id) VALUES (?, ?, ?, ?, ?)');
for (const u of users) {
  const hash = bcrypt.hashSync(u.password, 10);
  const did = u.dept ? deptId(u.dept) : null;
  insertUser.run(u.email, u.name, u.role, hash, did);
}

console.log('Seed complete.');
console.log('Demo credentials (development only):');
console.log('  Admin:      admin@resolveit.local / Admin@123');
console.log('  Authority:  <dept>@resolveit.local / Authority@123 (e.g. it@resolveit.local)');
console.log('  User:       user@resolveit.local / User@123');

module.exports = { categoryMap, deptId };