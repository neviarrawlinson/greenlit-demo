// Reads a spreadsheet file in the browser and picks out AI tools. The rest of the file is never sent anywhere.
import { identify, maybeAI } from './catalog.js';

export function parseCSV(text) {
  text = String(text).replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/).find(l => l.trim()) ?? '';
  const sep = ['\t', ';', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { q = true; cell = ''; }
    else if (c === sep) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); cell = ''; if (row.some(Boolean)) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}

const HEAD = {
  name: /^(merchant|vendor|payee|supplier|app(lication)?|tool|service|software|product)\b.*|description|memo|details|name/i,
  amount: /amount|total|cost|charge|spend|debit|price/i,
  date: /date|datum|fecha|posted|last (used|login|sign)|time/i,
  who: /e-?mail|user|employee|card ?holder|member|spender|person|owner/i,
};
const BEST = { name: /merchant|vendor|payee|app(lication)? ?name|^app|supplier/i, who: /e-?mail/i, amount: /amount/i, date: /transaction date|^date/i };

/** Finds the heading row and guesses which column is which. -1 means "not in this file". */
export function guessColumns(rows) {
  let head = 0;
  for (let i = 0; i < Math.min(rows.length, 12); i++) if (rows[i].length > 1 && rows[i].filter(c => Object.values(HEAD).some(r => r.test(c))).length > 1) { head = i; break; }
  const cols = rows[head] ?? [], used = new Set(), pick = {};
  for (const k of ['who', 'amount', 'date', 'name']) {
    let i = cols.findIndex((c, n) => !used.has(n) && BEST[k].test(c));
    if (i < 0) i = cols.findIndex((c, n) => !used.has(n) && HEAD[k].test(c));
    if (i >= 0) used.add(i);
    pick[k] = i;
  }
  return { head, cols, pick };
}

export const parseAmount = s => {
  s = String(s ?? '').trim(); if (!/\d/.test(s)) return null;
  const neg = /^\(.*\)$/.test(s) || /-/.test(s);
  let n = s.replace(/[^\d.,]/g, '');
  n = /,\d{1,2}$/.test(n) ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '');
  n = Number(n); return Number.isFinite(n) ? (neg ? -n : n) : null;
};
export const parseDate = (s, dayFirst) => {
  s = String(s ?? '').trim(); let m, y, mo, d;
  if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) [, y, mo, d] = m;
  else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) { [, mo, d, y] = m; if (dayFirst) [mo, d] = [d, mo]; if (y.length === 2) y = '20' + y; }
  else { const t = /[a-z]{3}/i.test(s) ? new Date(s + (/\d{4}/.test(s) ? '' : ' x')) : NaN; if (isNaN(t)) return null; y = t.getFullYear(); mo = t.getMonth() + 1; d = t.getDate(); }
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

/** Groups the AI rows of a file by tool. */
export function findTools(rows, { head, pick, listed }) {
  const body = rows.slice(head + 1), at = (r, k) => pick[k] >= 0 ? r[pick[k]] ?? '' : '';
  const dayFirst = body.some(r => +(at(r, 'date').match(/^(\d{1,2})[-/.]\d{1,2}[-/.]\d{2,4}/)?.[1] ?? 0) > 12);
  const by = new Map(); let read = 0;
  for (const r of body) {
    const text = at(r, 'name'); if (!text) continue; read++;
    const known = identify(text, listed); if (!known && !maybeAI(text)) continue;
    const name = known?.name ?? text.replace(/\s+/g, ' ').slice(0, 60), key = name.toLowerCase();
    const f = by.get(key) ?? { name, kind: known?.kind ?? 'Other', site: known?.site ?? '', sure: !!known, seen: text.slice(0, 80), rows: 0, amounts: [], months: new Set(), people: new Set(), last: null };
    f.rows++;
    const a = parseAmount(at(r, 'amount')), d = parseDate(at(r, 'date'), dayFirst), w = at(r, 'who').toLowerCase();
    if (a) f.amounts.push(a);
    if (d) { f.months.add(d.slice(0, 7)); if (!f.last || d > f.last) f.last = d; }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w)) f.people.add(w);
    by.set(key, f);
  }
  // Some banks list purchases as negative numbers. If most are, flip them so that refunds still subtract.
  const all = [...by.values()].flatMap(f => f.amounts), flip = all.filter(a => a < 0).length > all.length / 2 ? -1 : 1;
  const list = [...by.values()].map(({ amounts, months, people, ...f }) => ({
    ...f, people: [...people],
    monthly: amounts.length ? Math.max(0, Math.round(flip * amounts.reduce((a, b) => a + b, 0) / Math.max(1, months.size) * 100) / 100) : null,
  }));
  return { read, list: list.sort((a, b) => b.sure - a.sure || (b.monthly ?? 0) - (a.monthly ?? 0)) };
}

export const EXAMPLE = `Date,Merchant,Amount,Employee email,Category
2026-10-03,OPENAI *CHATGPT SUBSCR,$180.00,jo.reyes@juniperlane.example,Software
2026-10-05,Harbor Office Supply,$64.20,sam.okafor@juniperlane.example,Office
2026-10-09,PERPLEXITY AI,$40.00,priya.shah@juniperlane.example,Software
2026-10-14,ELEVENLABS.IO,$22.00,theo.park@juniperlane.example,Marketing
2026-11-03,OPENAI *CHATGPT SUBSCR,$180.00,jo.reyes@juniperlane.example,Software
2026-11-09,PERPLEXITY AI,$40.00,priya.shah@juniperlane.example,Software
2026-11-11,Blue Door Catering,$312.00,dana.ortiz@juniperlane.example,Meals
2026-11-14,ELEVENLABS.IO,$22.00,theo.park@juniperlane.example,Marketing
2026-11-20,BRIGHTQUILL AI LABS,$29.00,lena.voss@juniperlane.example,Software
2026-12-03,OPENAI *CHATGPT SUBSCR,$210.00,jo.reyes@juniperlane.example,Software
2026-12-09,PERPLEXITY AI,$60.00,lena.voss@juniperlane.example,Software
2026-12-14,ELEVENLABS.IO,$22.00,theo.park@juniperlane.example,Marketing`;
