// Merges data/sections.json (the text) and data/summaries.json (our summaries) into data/records.json:
// one record per clause, in document order, holding the exact note field values.
// Usage: node scripts/build-records.js
import fs from 'node:fs';

const sections = JSON.parse(fs.readFileSync('data/sections.json', 'utf8'));
const summaries = JSON.parse(fs.readFileSync('data/summaries.json', 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ARTICLES = {
  1: 'Article I - Legislative Branch', 2: 'Article II - Executive Branch', 3: 'Article III - Judicial Branch',
  4: 'Article IV - The States', 5: 'Article V - Amendments', 6: 'Article VI - Supremacy and Oaths', 7: 'Article VII - Ratification',
};
// Short topic of each amendment, in order, for its sub-deck name.
const AMENDMENTS = [
  'Religion and Expression', 'Right to Bear Arms', 'Quartering Soldiers', 'Search and Seizure', 'Due Process', 'Criminal Trials', 'Civil Jury Trials', 'Bail and Punishment', 'Unlisted Rights', 'Reserved Powers', 'Suits Against States', 'Electing the President', 'Abolition of Slavery', 'Citizenship and Equal Protection', 'Voting and Race', 'Income Tax', 'Election of Senators', 'Prohibition', "Women's Suffrage", 'Terms and Succession', 'Repeal of Prohibition', 'Presidential Term Limits', 'Electors for D.C.', 'Poll Taxes', 'Succession and Disability', 'Voting Age', 'Congressional Pay',
];
const pad = (n) => String(n).padStart(2, '0');
const deck = (s) => {
  if (s.amendment) return `08. Amendments::${pad(s.amendment)}. Amendment ${s.roman} - ${AMENDMENTS[s.amendment - 1]}`;
  return s.article === 0 ? '00. Preamble' : `${pad(s.article)}. ${ARTICLES[s.article]}`;
};

// "Article I, Section 3, Clause 6"; the section and clause parts are left out where they do not exist or are the only one.
const reference = (s, n) => {
  if (s.article === 0) return 'Preamble';
  const parts = [s.amendment ? `Amendment ${s.roman}` : `Article ${s.roman}`];
  if (s.section) parts.push(`Section ${s.section}`);
  if (s.clauses.length > 1) parts.push(`Clause ${n}`);
  return parts.join(', ');
};

const records = [];
for (const s of sections) {
  const m = summaries[s.id];
  if (!m) throw new Error(`No summary for ${s.id}`);
  if (m.clauses.length !== s.clauses.length) throw new Error(`${s.id}: ${m.clauses.length} summaries for ${s.clauses.length} clauses`);
  s.clauses.forEach((_, i) => {
    const n = i + 1, sum = m.clauses[i];
    // Fields follow the "Cloze w/ Section" look: the reference goes in the Section pill above the card, and Back Extra
    // (shown below on the back) holds the section's name, an amendment's ratification date and any later change.
    const extra = [];
    // The section's name gives context, but is left out when the clause is the whole section and has the same name.
    if (sum.title !== m.section) extra.push(`<i>${esc(m.section)}</i>`);
    if (s.ratified) extra.push(`Ratified ${s.ratified}`);
    if (sum.notes) extra.push(`<i>Later changes:</i> ${esc(sum.notes)}`);
    records.push({
      Title: sum.title,
      Summary: sum.summary,
      'Back Extra': extra.join('<br><br>'),
      Section: reference(s, n),
      ID: s.clauses.length > 1 ? `${s.id}c${n}` : s.id,
      Deck: deck(s),
    });
  });
}
const ids = new Set(records.map((r) => r.ID));
if (ids.size !== records.length) throw new Error('Duplicate note IDs');
fs.writeFileSync('data/records.json', JSON.stringify(records, null, 1));
console.log(`wrote data/records.json: ${records.length} records`);
