// Pulls the opening of each clause's first Constitution Annotated essay (Overview or equivalent) into data/conan-overviews.json,
// so summaries can be written by hand with the source beside them. Reads data/raw/conan.txt (pdftotext -layout of GPO-CONAN-2022.pdf).
// Usage: node scripts/extract-conan.js [words=350]
import fs from 'node:fs';

const WORDS = Number(process.argv[2]) || 350;
const lines = fs.readFileSync('data/raw/conan.txt', 'utf8').split(/\r?\n/);
const sections = JSON.parse(fs.readFileSync('data/sections.json', 'utf8'));
const HEADING = /^(Art[IVX]+(?:\.[A-Za-z]*\d+)*)\s+(\S.*)$/; // column 0 only: the table of contents is indented
const BODY_START = lines.findIndex((l) => l.startsWith('ArtI.S1.1 Overview of Legislative Vesting Clause') && !/\.{4}/.test(l));

// Heading ids of the form ArtI.S2.C2.1 (the "C" and "S" parts are one segment each).
const prefixOf = (s, clause) => {
  const art = `Art${s.roman}`, sec = s.section ? `.S${s.section}` : '';
  return `${art}${sec}${clause ? `.C${clause}` : ''}`;
};
const clean = (block) => block
  .filter((l) => !/^\s*\d+\s*$/.test(l) && !/^\s+\d+ [A-Z(]/.test(l) && !/^\s*(ARTICLE|Sec\.|Art[IVX]+\.)/.test(l) && !/^\s*$/.test(l) || l.trim() === '')
  .join(' ').replace(/\s+/g, ' ').trim();

const find = (id) => {
  const i = lines.findIndex((l, n) => n >= BODY_START && l.startsWith(id + ' ') && HEADING.test(l) && !/\.{4}/.test(l) && !/;\s*Art[IVX]+\./.test(l) && !/ through Art[IVX]+\./.test(l)); // skips running-header lines that name two essays
  if (i < 0) return null;
  const title = lines[i].slice(id.length + 1).trim();
  let j = i + 1;
  // Stop at the next heading that is not a child of this one (children are read through: some parents hold only a title).
  while (j < lines.length && !(HEADING.test(lines[j]) && !lines[j].startsWith(id + ' ') && !lines[j].startsWith(id + '.'))) j++;
  let text = clean(lines.slice(i + 1, j));
  const words = text.split(' ');
  if (words.length > WORDS) text = words.slice(0, WORDS).join(' ') + ' …';
  return { id, title, line: i + 1, text };
};

const out = {}, missing = [];
for (const s of sections) {
  if (s.id === 'preamble' || s.amendment) continue; // only the articles' essays are looked up
  const entry = { section: s.id, overview: find(`${prefixOf(s)}.1`), clauses: [] };
  const hasClauses = s.clauses.length > 1 || s.id === 'a6';
  if (hasClauses) {
    s.clauses.forEach((_, k) => {
      const e = find(`${prefixOf(s, k + 1)}.1`);
      entry.clauses.push({ clause: k + 1, ...(e || {}) });
      if (!e) missing.push(`${s.id} clause ${k + 1}`);
    });
  } else if (!entry.overview) missing.push(s.id);
  out[s.id] = entry;
}
fs.writeFileSync('data/conan-overviews.json', JSON.stringify(out, null, 1));
console.log(`wrote data/conan-overviews.json (${Object.keys(out).length} sections)`);
console.log(missing.length ? `not found (${missing.length}): ${missing.join(', ')}` : 'every clause found');
