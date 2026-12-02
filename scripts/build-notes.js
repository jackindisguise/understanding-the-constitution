// Writes one Anki-importable CSV with a row per clause, in document order, to build/notes.csv.
// Usage: node scripts/build-notes.js
import fs from 'node:fs';

const ROOT = 'Understanding the Constitution', MODEL = 'Constitution Clause w/ Section', TAG = 'constitution-understanding';
const FIELDS = ['Title', 'Summary', 'Back Extra', 'Section', 'ID'];
const records = JSON.parse(fs.readFileSync('data/records.json', 'utf8'));
const csv = (v) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

const header = [
  '#separator:Comma', '#html:true', `#notetype:${MODEL}`,
  `#columns:${[...FIELDS, 'Deck', 'Tags'].join(',')}`,
  `#deck column:${FIELDS.length + 1}`, `#tags column:${FIELDS.length + 2}`,
];
const rows = records.map((r) => [...FIELDS.map((k) => r[k] || ''), `${ROOT}::${r.Deck}`, TAG].map(csv).join(','));
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/notes.csv', [...header, ...rows].join('\n') + '\n');
console.log('wrote', rows.length, 'notes to build/notes.csv');
