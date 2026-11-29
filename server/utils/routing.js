const db = require('../db');

const CATEGORY_TO_DEPARTMENT = {
  'IT Services': 'IT Services',
  'Facilities & Maintenance': 'Facilities & Maintenance',
  'Academic Affairs': 'Academic Affairs',
  'Administration': 'Administration',
  'Accounts & Finance': 'Accounts & Finance',
  'Student Support': 'Student Support',
  'Other': 'General Administration',
};

const CATEGORIES = Object.keys(CATEGORY_TO_DEPARTMENT);

function departmentIdForCategory(category) {
  const name = CATEGORY_TO_DEPARTMENT[category] || 'General Administration';
  const row = db.prepare('SELECT id FROM departments WHERE name = ?').get(name);
  if (!row) throw new Error('Department not found: ' + name);
  return row.id;
}

function departmentNameForCategory(category) {
  return CATEGORY_TO_DEPARTMENT[category] || 'General Administration';
}

// keyword suggestion (optional)
const KEYWORD_RULES = [
  { keywords: ['wifi', 'wi-fi', 'internet', 'network', 'software', 'computer', 'laptop', 'portal', 'login', 'password', 'technical'], category: 'IT Services' },
  { keywords: ['classroom', 'projector', 'electricity', 'power', 'water', 'clean', 'cleanliness', 'furniture', 'chair', 'desk', 'repair', 'broken', 'ac ', 'air condition'], category: 'Facilities & Maintenance' },
  { keywords: ['exam', 'examination', 'timetable', 'schedule', 'course', 'grade', 'result', 'academic'], category: 'Academic Affairs' },
  { keywords: ['fee', 'payment', 'receipt', 'refund', 'billing', 'tuition', 'invoice'], category: 'Accounts & Finance' },
  { keywords: ['record', 'document', 'certificate', 'transcript', 'id card', 'registration'], category: 'Administration' },
  { keywords: ['welfare', 'harassment', 'counseling', 'support', 'mental'], category: 'Student Support' },
];

function suggestCategory(text) {
  const t = (text || '').toLowerCase();
  let best = null, bestScore = 0;
  for (const rule of KEYWORD_RULES) {
    const score = rule.keywords.reduce((acc, k) => acc + (t.includes(k) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = rule.category; }
  }
  return best;
}

const PRIORITY_KEYWORDS = {
  Urgent: ['urgent', 'emergency', 'fire', 'danger', 'hazard', 'accident', 'injured', 'bleeding'],
  High: ['not working', 'broken', 'down', 'crash', 'failed', 'cannot', "can't", 'unable', 'no power', 'no water'],
  Medium: ['slow', 'issue', 'problem', 'error', 'bug', 'glitch'],
  Low: ['request', 'suggestion', 'question', 'inquiry', 'feedback'],
};
function suggestPriority(text) {
  const t = (text || '').toLowerCase();
  for (const p of ['Urgent', 'High', 'Medium', 'Low']) {
    if (PRIORITY_KEYWORDS[p].some(k => t.includes(k))) return p;
  }
  return 'Medium';
}

module.exports = { CATEGORY_TO_DEPARTMENT, CATEGORIES, departmentIdForCategory, departmentNameForCategory, suggestCategory, suggestPriority };