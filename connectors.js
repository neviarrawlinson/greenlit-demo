// What each connection can find, and how its answers are read. No network here: the server fetches, this file reads.
// The private preview runs the same readers on made-up answers.
import { identify, maybeAI } from './catalog.js';
import { findTools } from './importer.js';

export const SYSTEMS = {
  google: { name: 'Google Workspace', what: 'Finds AI apps people gave access to with their work Google account.', sees: 'The app’s name, who allowed it, when, and what it asked to reach, such as email or files.', misses: 'Tools used without Google sign-in, personal accounts, and anything people type.' },
  microsoft: { name: 'Microsoft 365', what: 'Finds AI apps that can sign in with, or reach, work Microsoft accounts.', sees: 'The app’s name, who it’s allowed for, and what it can reach. An app allowed for everyone shows no names.', misses: 'How often it’s used, tools without Microsoft sign-in, personal accounts, and anything people type.' },
  quickbooks: { name: 'QuickBooks Online', what: 'Finds AI tools the company pays for, and what they cost.', sees: 'The seller, amount and date of purchases and bills. Only the AI ones are kept.', misses: 'Free tools, tools hidden inside a bigger bill, and who uses them.' },
};
export const ACCESS = { mail: 'email', files: 'files', chat: 'chats', meetings: 'meeting recordings', calendar: 'calendar', contacts: 'contacts' };
/** Reach that can hand an app customer details without anyone typing them in. */
export const WIDE = ['mail', 'files', 'chat', 'meetings'];

const RULES = [
  ['mail', /mail\.google\.com|\/auth\/gmail\.(readonly|modify|metadata)|(^|\/)Mail\.Read/i],
  ['files', /\/auth\/(drive|drive\.readonly|documents|spreadsheets)(\.readonly)?$|(^|\/)(Files|Sites)\.Read(Write)?(\.All)?$/i],
  ['chat', /\/auth\/chat\.messages|(^|\/)(Chat|ChannelMessage)\.Read/i],
  ['meetings', /\/auth\/meetings|(^|\/)OnlineMeeting(Transcript|Recording|Artifact)/i],
  ['calendar', /\/auth\/calendar|(^|\/)Calendars\./i],
  ['contacts', /\/auth\/(contacts|directory)|(^|\/)(Contacts|People)\./i],
];
export const reach = scopes => RULES.filter(([, r]) => scopes.some(s => r.test(s))).map(([k]) => k);

const isoDay = t => { const n = typeof t === 'number' || /^\d+$/.test(t ?? '') ? +t * 1000 : Date.parse(t); return Number.isFinite(n) ? new Date(n).toISOString().slice(0, 10) : null; };
/** apps: name -> { people: Map(email -> last date or null), scopes: Set }. Keeps only the ones that look like AI or are already on the company's list. */
const toList = (apps, listed) => {
  const by = new Map();
  for (const [seen, a] of apps) {
    const known = identify(seen, listed); if (!known && !maybeAI(seen)) continue;
    const name = (known?.name ?? seen).trim().slice(0, 60), k = name.toLowerCase();
    const f = by.get(k) ?? { name, kind: known?.kind ?? 'Other', site: known?.site ?? '', sure: !!known, seen: seen.slice(0, 80), monthly: null, users: new Map(), scopes: new Set(), everyone: false };
    for (const [e, d] of a.people) if (!f.users.has(e) || (d && d > (f.users.get(e) ?? ''))) f.users.set(e, d);
    for (const s of a.scopes) f.scopes.add(s); f.everyone ||= !!a.everyone; by.set(k, f);
  }
  return [...by.values()].map(({ users, scopes, ...f }) => ({ ...f, users: [...users].map(([email, last]) => ({ email, last })), access: reach([...scopes]), last: [...users.values()].filter(Boolean).sort().at(-1) ?? null }));
};

/** Google: "authorize" and "revoke" lines from the token activity report. The newest line for each person and app wins. */
export function readGoogle(items, listed) {
  const last = new Map();
  for (const i of items) for (const e of i.events ?? []) {
    if (!['authorize', 'revoke'].includes(e.name) || !i.actor?.email) continue;
    const p = Object.fromEntries((e.parameters ?? []).map(x => [x.name, x.multiValue ?? x.value])), app = String(p.app_name ?? '').trim(); if (!app) continue;
    const who = i.actor.email.toLowerCase(), at = /^\d+$/.test(i.id?.time ?? '') ? +i.id.time * 1000 : Date.parse(i.id?.time), k = `${p.client_id ?? app}\n${who}`, old = last.get(k);
    const scopes = [p.scope ?? []].flat().flatMap(s => String(s).split(/\s+/)).filter(Boolean);
    if (!old || at > old.at) last.set(k, { at, on: e.name === 'authorize', app, who, day: isoDay(i.id?.time), scopes });
  }
  const apps = new Map();
  for (const x of last.values()) { if (!x.on) continue; const a = apps.get(x.app) ?? { people: new Map(), scopes: new Set() }; if (!a.people.has(x.who) || x.day > a.people.get(x.who)) a.people.set(x.who, x.day); for (const s of x.scopes) a.scopes.add(s); apps.set(x.app, a); }
  return toList(apps, listed);
}

/** Microsoft: which apps hold permissions now, and for whom. It gives no dates. */
export function readMicrosoft({ grants, apps, users }, listed) {
  const app = new Map(apps.map(a => [a.id, a])), mail = new Map(users.map(u => [u.id, (u.mail || u.userPrincipalName || '').toLowerCase()])), out = new Map();
  for (const g of grants) {
    const name = app.get(g.clientId)?.displayName?.trim(); if (!name) continue;
    const a = out.get(name) ?? { people: new Map(), scopes: new Set() };
    if (g.consentType === 'AllPrincipals') a.everyone = true; else if (mail.get(g.principalId)) a.people.set(mail.get(g.principalId), null);
    for (const s of String(g.scope ?? '').split(/\s+/).filter(Boolean)) a.scopes.add(s); out.set(name, a);
  }
  return toList(out, listed);
}

/** QuickBooks: purchases and bills. Only lines that look like AI tools are kept. */
export function readQuickBooks({ purchases, bills }, listed) {
  const line = (x, who) => { const names = [who, ...(x.Line ?? []).map(l => l.Description)].filter(Boolean); return names.find(n => identify(n, listed)) ?? names.find(n => maybeAI(n)) ?? names[0] ?? ''; };
  const rows = [['name', 'amount', 'date'], ...purchases.map(p => [line(p, p.EntityRef?.name), String((p.Credit ? -1 : 1) * (p.TotalAmt ?? 0)), p.TxnDate ?? '']), ...bills.map(b => [line(b, b.VendorRef?.name), String(b.TotalAmt ?? 0), b.TxnDate ?? ''])];
  return findTools(rows, { head: 0, pick: { name: 0, amount: 1, date: 2, who: -1 }, listed }).list.map(f => ({ name: f.name, kind: f.kind, site: f.site, sure: f.sure, seen: f.seen, monthly: f.monthly, last: f.last, users: [], access: [], everyone: false }));
}
export const READ = { google: readGoogle, microsoft: readMicrosoft, quickbooks: readQuickBooks };
