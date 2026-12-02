// Parses the National Archives transcriptions in data/raw/ (the Constitution, the Bill of Rights and
// Amendments 11-27) into data/sections.json.
// One record per section; sections hold their clauses (the <p> paragraphs) in order.
// Articles and amendments without sections get a single section with `section: null`.
// Article clauses that contain a link are text later changed by an amendment; the link target is kept in `amendedBy`.
// Amendment records have `article: null`, an `amendment` number and the date it was `ratified`.
// Usage: node scripts/parse-constitution.js
import fs from 'node:fs';

const html = fs.readFileSync('data/raw/archives-constitution.html', 'utf8');
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };
const ENT = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”' };
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&[#\w]+;/g, (e) => ENT[e] ?? e).replace(/\s+/g, ' ').trim();

const start = html.indexOf('<span class="larger">');
const end = html.indexOf('The Word, "the," being interlined'); // the scribe's erasure note, attestation and signatures follow Article VII
if (start < 0 || end < 0) throw new Error('Could not find the Preamble or the signature block');
const body = html.slice(start, end);

const articles = [];
let article = null, section = null;
const pre = body.match(/<span class="larger">([\s\S]*?)<\/span>/);
const preamble = text(pre[1]);
const tokens = body.matchAll(/<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/g);
for (const [, tag, inner] of tokens) {
  const t = text(inner);
  if (!t) continue;
  if (tag === 'h2') {
    const roman = t.replace(/^Article\.?\s*/i, '').replace(/\.$/, '');
    article = { article: ROMAN[roman], roman, sections: [] };
    articles.push(article);
    section = null;
  } else if (tag === 'h3') {
    section = { section: Number(t.match(/\d+/)[0]), clauses: [] };
    article.sections.push(section);
  } else if (article) {
    if (!section) { section = { section: null, clauses: [] }; article.sections.push(section); } // sectionless article
    const link = inner.match(/href="[^"]*amendments[^"]*#toc-amendment-([a-z-]+)"/);
    section.clauses.push({ text: t, ...(link ? { amendedBy: link[1] } : {}) });
  }
}
const records = [{ id: 'preamble', article: 0, roman: '', section: null, clauses: [{ text: preamble }] }];
for (const a of articles) for (const s of a.sections) {
  records.push({ id: `a${a.article}${s.section ? `s${s.section}` : ''}`, article: a.article, roman: a.roman, section: s.section, clauses: s.clauses });
}

// The amendments, in order. The first ten share a page and a ratification date.
const VALUES = { I: 1, V: 5, X: 10 };
const number = (roman) => [...roman].reduce((n, ch, i) => (VALUES[ch] < (VALUES[roman[i + 1]] ?? 0) ? n - VALUES[ch] : n + VALUES[ch]), 0);
const amendments = [];
const readAmendments = (file, from, until, ratified) => {
  const page = fs.readFileSync(file, 'utf8');
  const a = page.search(from), b = page.indexOf(until, a);
  if (a < 0 || b < 0) throw new Error(`${file}: could not find the amendments`);
  let amendment = null, section = null;
  for (const [, tag, inner] of page.slice(a, b).matchAll(/<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const t = text(inner);
    if (!t) continue;
    const head = tag !== 'p' && t.match(/^Amendment ([IVX]+)$/i);
    const sec = tag !== 'p' && t.match(/^Section (\d+)\.?$/);
    if (head) {
      const roman = head[1].toUpperCase();
      amendment = { amendment: number(roman), roman, ratified, sections: [] };
      amendments.push(amendment);
      section = null;
    } else if (sec) {
      section = { section: Number(sec[1]), clauses: [] };
      amendment.sections.push(section);
    } else if (tag === 'p' && amendment) {
      // The page's own remarks: dates, notes on what changed, and footnotes.
      const date = t.match(/^(?:Passed by Congress|Originally proposed).*Ratified (\w+ \d+, \d{4})/);
      if (date) { amendment.ratified = date[1]; continue; }
      if (/^(Note:|\*)/.test(t)) continue;
      if (!section) { section = { section: null, clauses: [] }; amendment.sections.push(section); }
      // Square brackets and asterisks are the transcribers' marks on superseded words, not part of the text.
      section.clauses.push({ text: t.replace(/[[\]*]/g, '') });
    }
  }
};
readAmendments('data/raw/archives-bill-of-rights.html', /The U\.S\. Bill of Rights<\/h2>/, 'Amendments 11-27</a>', 'December 15, 1791');
readAmendments('data/raw/archives-amendments-11-27.html', /<h3[^>]*>(?:<[^>]+>)*AMENDMENT XI</, 'Back to Constitution Main Page', null);
for (const a of amendments) for (const s of a.sections) {
  records.push({ id: `am${a.amendment}${s.section ? `s${s.section}` : ''}`, article: null, amendment: a.amendment, roman: a.roman, ratified: a.ratified, section: s.section, clauses: s.clauses });
}
fs.writeFileSync('data/sections.json', JSON.stringify(records, null, 1));

// Sanity checks against the known shape of the document.
const counts = Object.fromEntries(articles.map((a) => [a.roman, a.sections.length]));
const expected = { I: 10, II: 4, III: 3, IV: 4, V: 1, VI: 1, VII: 1 };
for (const [k, n] of Object.entries(expected)) if (counts[k] !== n) throw new Error(`Article ${k}: expected ${n} sections, got ${counts[k]}`);
const order = amendments.map((a) => a.amendment).join();
if (order !== Array.from({ length: 27 }, (_, i) => i + 1).join()) throw new Error(`Expected amendments 1-27 in order, got ${order}`);
const sectioned = { 13: 2, 14: 5, 15: 2, 18: 3, 20: 6, 21: 3, 22: 2, 23: 2, 24: 2, 25: 4, 26: 2 };
for (const a of amendments) {
  const got = a.sections.filter((s) => s.section).length;
  if (got !== (sectioned[a.amendment] ?? 0)) throw new Error(`Amendment ${a.roman}: expected ${sectioned[a.amendment] ?? 0} sections, got ${got}`);
  if (!a.ratified || a.sections.some((s) => !s.clauses.length)) throw new Error(`Amendment ${a.roman}: missing date or text`);
}
const words = (r) => r.clauses.reduce((n, c) => n + c.text.split(' ').length, 0);
console.log(`wrote data/sections.json: ${records.length} sections`);
for (const r of records) console.log(r.id.padEnd(8), String(r.clauses.length).padStart(2), 'clauses', String(words(r)).padStart(4), 'words', r.clauses.some((c) => c.amendedBy) ? '(amended)' : '');
