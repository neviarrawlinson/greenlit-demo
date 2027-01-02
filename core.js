// The rules of the product, with no screen and no database. The server runs them; the private preview runs the same file.
// A company is one plain object. act() returns a changed copy, or throws Refused with words a person can read.

import { SYSTEMS, ACCESS, WIDE } from './connectors.js';

export const DATA = { public: 'Public information', internal: 'Internal notes', customer: 'Customer details', staff: 'Staff details', code: 'Code' };
export const STATUS = { new: 'No answer yet', review: 'In review', yes: 'Green light', limits: 'With limits', no: 'Not allowed' };
export const ROLES = { admin: 'Admin', approver: 'Approver', employee: 'Employee' };
export const SIZES = ['Just me', 'My team', 'Everyone'];

export class Refused extends Error {}
const refuse = m => { throw new Refused(m); };

export const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const addMonths = (d, n) => { const [y, m, day] = d.split('-').map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); const x = new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))); return x.toISOString().slice(0, 10); };
export const daysTo = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const answered = t => ['yes', 'limits', 'no'].includes(t.status);
export const monthly = t => t.cost == null ? null : t.period === 'year' ? t.cost / 12 : t.cost;
/** The last day to decide on a renewal: the notice the contract asks for, before it renews. */
export const decideBy = t => t.renewsOn ? addDays(t.renewsOn, -(t.noticeDays || 0)) : null;
/** What the automatic checks do. Asking employees is off until someone turns it on. */
export const AUTO = { every: 'day', tellNew: true, tellBanned: true, ask: false, renewals: true, weekly: true };
const fill = c => { c.links ??= {}; c.alerts ??= []; c.auto = { ...AUTO, ...c.auto }; c.plan ??= null; return c; };
export const TRIAL = 30, GRACE = 14;
/** True when a trial ran out or a plan ended. People can still read everything. No plan at all means billing is off. */
export const locked = (c, today) => { const p = c.plan; return !!p && (p.state === 'ended' || (['trial', 'late'].includes(p.state) && today > p.until)); };
/** Who has to use an authenticator app: nobody, admins and approvers, or everyone who signs in. */
export const SAFETY = { off: 'Nobody has to', managers: 'Admins and approvers', all: 'Everyone who signs in' };
export const mustGuard = (c, p) => c.safety === 'all' || (c.safety === 'managers' && manages(p));
/** Someone with a role who hasn't joined, and has no invitation on its way or still working. */
export const toInvite = (c, today) => c.people.filter(p => p.role && !p.login && p.state === 'active' && p.email && p.invited !== 'waiting' && !(p.invited && daysTo(p.invited, today) < 7));
export const manages = p => !!p && ['admin', 'approver'].includes(p.role) && p.state !== 'left';

const text = (v, max, name, need) => { if (v != null && typeof v !== 'string') refuse(`${name} should be text.`); v = (v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim(); if (need && !v) refuse(`${name} is missing.`); if (v.length > max) refuse(`${name} is too long. Keep it under ${max} characters.`); return v; };
/** A name that goes into emails. It can't carry a web address, so nobody can use our invitations to send people to a bad site. */
const title = (v, max, name) => { v = text(v, max, name, true); if (/:\/\/|www\.|[<>]/i.test(v)) refuse(`${name} can’t have a web address in it.`); return v; };
const oneOf = (v, list, name) => list.includes(v) ? v : refuse(`Pick ${name}.`);
const num = (v, max, name, whole) => { if (v === '' || v == null) return null; const n = typeof v === 'string' ? Number(v.replace(/[$,\s]/g, '')) : v; if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > max || (whole && !Number.isInteger(n))) refuse(`${name} should be a ${whole ? 'whole ' : ''}number, zero or more.`); return Math.round(n * 100) / 100; };
export const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
const date = (v, name) => v === '' || v == null ? null : isDate(v) && v >= '2000' && v < '2100' ? v : refuse(`${name} should be a date.`);
export const isEmail = v => typeof v === 'string' && v.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v);
const email = v => { v = text(v, 200, 'Email').toLowerCase(); return !v || isEmail(v) ? v : refuse('That email address doesn’t look right.'); };
const kinds = v => Array.isArray(v) && v.every(k => Object.hasOwn(DATA, k)) ? Object.keys(DATA).filter(k => v.includes(k)) : refuse('Pick what can go in it.');
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const nameFrom = e => e.split('@')[0].split(/[._-]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || e;

export const newCompany = (name, me) => ({ name: title(name, 80, 'Company name'), people: [{ team: '', ...me, role: 'admin', state: 'active' }], tools: [], requests: [], finds: [] });
const newTool = (id, x) => ({ id, name: '', kind: 'Other', site: '', status: 'new', ok: [], why: '', ownerId: null, decidedOn: null, decidedBy: null, checkOn: null, cost: null, period: 'month', seats: null, renewsOn: null, noticeDays: null, plan: null, users: [], flag: null, ...x });

const MANAGER = new Set(['addTool', 'editTool', 'removeTool', 'answer', 'keep', 'open', 'addFinds', 'takeFind', 'skipFind', 'unskipFind', 'plan', 'renewed', 'setUser', 'doneAlert']);
const ADMIN = new Set(['setAuto', 'addPerson', 'addPeople', 'editPerson', 'leaving', 'staying', 'left', 'removePerson', 'editCompany', 'setSafety', 'inviteAll']);
const ANYONE = new Set(['ask', 'withdraw', 'flag', 'iUse']);
const ALWAYS = new Set(['withdraw', 'editPerson', 'setSafety']); // Still work after a plan ends, so access can always be taken away.

export function act(company, meId, a, { today, now, id }) {
  const c = fill(structuredClone(company)), log = [], me = c.people.find(p => p.id === meId);
  if (!me || me.state === 'left' || !me.role) refuse('You no longer have access to this company.');
  const type = a?.type;
  if (!(MANAGER.has(type) || ADMIN.has(type) || ANYONE.has(type))) refuse('The app doesn’t know how to do that.');
  if (MANAGER.has(type) && !manages(me)) refuse('Only an approver or admin can do that.');
  if (ADMIN.has(type) && me.role !== 'admin') refuse('Only an admin can do that.');
  if (locked(c, today) && !ALWAYS.has(type)) refuse(manages(me) ? 'Your plan has ended, so nothing can be changed. An admin can start one under More, Plan.' : 'Changes are paused right now. You can still look up answers.');
  const say = (what, toolId = null) => log.push({ at: now, by: me.name, what, toolId });
  const tool = (x = a.toolId) => c.tools.find(t => t.id === x) ?? refuse('That tool isn’t on the list any more.');
  const person = (x = a.personId) => c.people.find(p => p.id === x) ?? refuse('That person isn’t on the list any more.');
  const find = () => c.finds.find(f => f.id === a.findId) ?? refuse('That one isn’t here any more.');
  const free = (name, but) => { if (c.tools.some(t => t !== but && same(t.name, name))) refuse(`${name} is already on your list.`); };
  const owner = v => v ? (person(v).state === 'active' ? v : refuse('Pick an owner who still works here.')) : null;
  const uses = (t, p, via) => { if (!t.users.some(u => u.id === p.id)) { t.users.push({ id: p.id, since: today, via }); return true; } return false; };
  let result = null;

  const facts = t => { // The details that only managers see.
    const n = { ...t };
    if ('name' in a) { n.name = text(a.name, 60, 'Tool name', true); free(n.name, t); }
    if ('kind' in a) n.kind = text(a.kind, 40, 'Kind') || 'Other';
    if ('site' in a) { n.site = text(a.site, 120, 'Website').replace(/^https?:\/\//i, '').replace(/\/.*$/, ''); if (n.site && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(n.site)) refuse('The website should look like example.com.'); }
    if ('ownerId' in a) n.ownerId = a.ownerId && a.ownerId === t.ownerId ? t.ownerId : owner(a.ownerId);
    if ('cost' in a) n.cost = num(a.cost, 1e8, 'Cost');
    if ('period' in a) n.period = oneOf(a.period, ['month', 'year'], 'monthly or yearly');
    if ('seats' in a) n.seats = num(a.seats, 1e6, 'Seats', true);
    if ('noticeDays' in a) n.noticeDays = num(a.noticeDays, 365, 'Days of notice', true);
    if ('renewsOn' in a) { n.renewsOn = date(a.renewsOn, 'Renewal date'); if (n.renewsOn !== t.renewsOn) n.plan = null; }
    return n;
  };
  const swap = (t, n) => { c.tools[c.tools.indexOf(t)] = n; };

  switch (type) {
    case 'addTool': { const t = facts(newTool(id(), {})); if (!t.name) refuse('Tool name is missing.'); c.tools.push(t); say(`added ${t.name}`, t.id); result = t.id; break; }
    case 'editTool': {
      const t = tool(), n = facts(t), who = i => c.people.find(p => p.id === i)?.name ?? 'nobody', money = x => x.cost == null ? 'not set' : `$${x.cost} a ${x.period}`, ch = [];
      if (n.name !== t.name) ch.push(`name to ${n.name}`);
      if (n.ownerId !== t.ownerId) ch.push(`owner to ${who(n.ownerId)}`);
      if (n.cost !== t.cost || (n.cost != null && n.period !== t.period)) ch.push(`cost from ${money(t)} to ${money(n)}`);
      if (n.seats !== t.seats) ch.push(`seats to ${n.seats ?? 'not set'}`);
      if (n.renewsOn !== t.renewsOn) ch.push(`renewal date to ${n.renewsOn ?? 'not set'}`);
      if (n.noticeDays !== t.noticeDays) ch.push(`notice to ${n.noticeDays ?? 0} days`);
      if (n.kind !== t.kind || n.site !== t.site) ch.push('its details');
      if (ch.length) { swap(t, n); say(`changed ${t.name}: ${ch.join(', ')}`, t.id); } break;
    }
    case 'removeTool': { const t = tool(); c.tools = c.tools.filter(x => x !== t); c.requests = c.requests.filter(r => r.toolId !== t.id); c.alerts = c.alerts.filter(x => x.toolId !== t.id); say(`took ${t.name} off the list`); break; }

    case 'ask': {
      const name = text(a.name, 60, 'Tool name', true), use = text(a.use, 240, 'What you’d use it for', true), data = kinds(a.data ?? []), size = oneOf(a.size, SIZES, 'who would use it');
      if (!data.length) refuse('Pick at least one thing you’d put in it.');
      let t = c.tools.find(x => same(x.name, name));
      if (t && c.requests.some(r => r.toolId === t.id && r.byId === me.id && !r.answer)) refuse(`You already asked about ${t.name}. You’ll see the answer under My requests.`);
      if (!t) { t = newTool(id(), { name, kind: text(a.kind, 40, 'Kind') || 'Other', asked: true }); c.tools.push(t); }
      if (t.status === 'new') t.status = 'review';
      const r = { id: id(), toolId: t.id, byId: me.id, use, data, size, on: today, opened: false, answer: null };
      c.requests.push(r); say(`asked for ${t.name}`, t.id); result = r.id; break;
    }
    case 'withdraw': {
      const r = c.requests.find(x => x.id === a.requestId && x.byId === me.id && !x.answer) ?? refuse('That request can’t be taken back now.'), t = tool(r.toolId);
      c.requests = c.requests.filter(x => x !== r);
      if (!answered(t) && !c.requests.some(x => x.toolId === t.id)) { if (t.asked && !t.users.length && t.cost == null) c.tools = c.tools.filter(x => x !== t); else t.status = 'new'; }
      say(`took back the request for ${t.name}`); break;
    }
    case 'open': { for (const r of c.requests) if (r.toolId === a.toolId && !r.answer) r.opened = true; break; }
    case 'answer': {
      const t = tool(), status = oneOf(a.status, ['yes', 'limits', 'no'], 'an answer'), why = text(a.why, 280, 'The reason', true), months = oneOf(a.months, [3, 6, 12], 'when to check it again');
      const ok = status === 'no' ? [] : kinds(a.ok ?? []); if (status !== 'no' && !ok.length) refuse('Pick at least one thing that’s OK to put in it, or choose Not allowed.');
      const open = c.requests.filter(r => r.toolId === t.id && !r.answer), others = c.people.filter(p => p !== me && p.state === 'active' && p.login && manages(p));
      // Two people, where there are two: nobody approves their own request.
      if (open.some(r => r.byId === me.id) && others.length) refuse(`You asked for ${t.name}, so someone else has to answer. ${others[0].name} can.`);
      const was = answered(t) ? t.status : null;
      Object.assign(t, { status, ok, why, decidedOn: today, decidedBy: me.id, checkOn: addMonths(today, months), flag: null, was });
      for (const r of open) r.answer = { status, ok, why, on: today, by: me.name };
      if (status !== 'no') for (const r of open) { const p = c.people.find(x => x.id === r.byId); if (p && p.state === 'active') uses(t, p, 'request'); }
      say(`answered ${t.name}: ${STATUS[status]}${open.some(r => r.byId === me.id) ? ' (their own request, as the only approver)' : ''}. ${why}`, t.id); break;
    }
    case 'keep': { const t = tool(); if (!answered(t)) refuse(`${t.name} doesn’t have an answer yet.`); const n = oneOf(a.months, [3, 6, 12], 'when to check it again'); t.checkOn = addMonths(today, n); t.checkedOn = today; t.flag = null; say(`checked ${t.name} and kept the answer`, t.id); break; }
    case 'flag': { const t = tool(), why = text(a.why, 200, 'What changed', true); if (!answered(t)) refuse('That tool doesn’t have an answer yet.'); t.flag = { why, by: me.name, on: today }; say(`said something changed with ${t.name}: ${why}`, t.id); break; }

    case 'iUse': { const t = tool(); if (a.on) { if (uses(t, me, 'self')) say(`said they use ${t.name}`, t.id); } else { t.users = t.users.filter(u => u.id !== me.id); t.gone = { ...t.gone, [me.id]: today }; say(`said they don’t use ${t.name}`, t.id); } break; }
    case 'setUser': { const t = tool(), p = person(); if (a.on) { if (p.state !== 'active') refuse(`${p.name} is leaving or has left.`); if (uses(t, p, 'manager')) say(`added ${p.name} to ${t.name}`, t.id); } else if (t.users.some(u => u.id === p.id)) { t.users = t.users.filter(u => u.id !== p.id); t.gone = { ...t.gone, [p.id]: today }; say(`recorded that ${p.name} no longer has ${t.name}`, t.id); } break; }

    case 'addFinds': {
      if (!Array.isArray(a.list) || !a.list.length || a.list.length > 300) refuse('There’s nothing to add from that file.');
      const from = text(a.from, 80, 'File name') || 'a file'; let added = 0, again = 0;
      for (const x of a.list) {
        const name = text(x?.name, 60, 'Tool name', true), people = (Array.isArray(x.people) ? x.people : []).slice(0, 2000).map(email).filter(Boolean);
        const f = { name, kind: text(x.kind, 40, 'Kind') || 'Other', site: text(x.site, 120, 'Website'), sure: !!x.sure, seen: text(x.seen, 80, 'Text'), monthly: num(x.monthly, 1e8, 'Cost'), people: [...new Set(people)], last: date(x.last, 'Date'), from, on: today };
        const old = c.finds.find(y => same(y.name, name));
        if (old) { Object.assign(old, f, { monthly: f.monthly ?? old.monthly, people: [...new Set([...old.people, ...f.people])], last: [old.last, f.last].filter(Boolean).sort().at(-1) ?? null }); again++; }
        else { c.finds.push({ id: id(), state: 'new', ...f }); added++; }
      }
      result = { added, again }; say(`looked through ${from} and found ${added} new ${added === 1 ? 'tool' : 'tools'}`); break;
    }
    case 'takeFind': {
      const f = find(); let t = c.tools.find(x => same(x.name, f.name));
      if (!t) { t = newTool(id(), { name: f.name, kind: f.kind, site: f.site }); c.tools.push(t); }
      if (t.cost == null && f.monthly) { t.cost = f.monthly; t.period = 'month'; t.costFrom = f.from; }
      for (const e of f.people) { let p = c.people.find(x => x.email === e); if (!p) { p = { id: id(), name: nameFrom(e), email: e, team: '', role: null, state: 'active' }; c.people.push(p); } if (p.state === 'active') uses(t, p, 'file'); }
      if (f.access?.length) t.access = [...new Set([...t.access ?? [], ...f.access])];
      f.state = 'added'; f.toolId = t.id; result = t.id; say(`added ${t.name} from ${f.from}`, t.id); break;
    }
    case 'skipFind': { const f = find(); f.state = 'skipped'; say(`skipped ${f.name}, found in ${f.from}`); break; }
    case 'unskipFind': { const f = find(); f.state = 'new'; say(`brought back ${f.name}`); break; }

    case 'doneAlert': { const x = c.alerts.find(x => x.id === a.alertId) ?? refuse('That one isn’t here any more.'); if (x.state !== 'done') { x.state = 'done'; x.doneBy = me.name; say(`dealt with the warning about ${tool(x.toolId).name}`, x.toolId); } break; }
    case 'setAuto': {
      const n = { ...c.auto }; if ('every' in a) n.every = oneOf(a.every, ['day', 'week', 'off'], 'how often to check');
      for (const k of ['tellNew', 'tellBanned', 'ask', 'renewals', 'weekly']) if (k in a) n[k] = !!a[k];
      c.auto = n; say(`changed the automatic checks: ${n.every === 'off' ? 'off' : n.every === 'day' ? 'every day' : 'every week'}${n.ask ? ', and employees are asked about new tools' : ''}`); break;
    }

    case 'plan': { const t = tool(); if (!t.renewsOn) refuse('Add a renewal date first.'); t.plan = a.plan == null ? null : { what: oneOf(a.plan, ['renew', 'cancel'], 'renew or cancel'), by: me.name, on: today }; say(t.plan ? `decided to ${a.plan} ${t.name} on ${t.renewsOn}` : `reopened the renewal of ${t.name}`, t.id); break; }
    case 'renewed': { const t = tool(); if (!t.renewsOn) refuse('Add a renewal date first.'); let d = t.renewsOn; do d = addMonths(d, t.period === 'year' ? 12 : 1); while (d <= today); t.renewsOn = d; t.plan = null; say(`recorded that ${t.name} renewed. Next date: ${d}`, t.id); break; }

    case 'addPerson': case 'editPerson': {
      const p = type === 'addPerson' ? { id: id(), role: null, state: 'active' } : person(), e = 'email' in a ? email(a.email) : p.email ?? '';
      if (e && c.people.some(x => x !== p && x.email === e)) refuse('Someone with that email is already on the list.');
      if (p.login && e !== p.email) refuse(`${p.name} signs in with that email, so it can’t be changed here.`);
      const role = 'role' in a ? (a.role ? oneOf(a.role, Object.keys(ROLES), 'a role') : null) : p.role;
      if (p.role === 'admin' && role !== 'admin' && !c.people.some(x => x !== p && x.role === 'admin' && x.login && x.state === 'active')) refuse('Someone has to be the admin. Make another person an admin first.');
      if (role && !e) refuse('They need an email address to sign in.');
      const before = p.role; Object.assign(p, { name: 'name' in a ? title(a.name, 80, 'Name') : p.name, email: e, team: 'team' in a ? text(a.team, 60, 'Team') : p.team, role });
      if (!role) p.invited = null;
      if (!p.name) refuse('Name is missing.');
      if (type === 'addPerson') { c.people.push(p); say(`added ${p.name}${role ? ` as ${ROLES[role]}` : ''}`); } else say(before !== role ? `changed ${p.name}’s access to ${role ? ROLES[role] : 'no sign-in'}` : `updated ${p.name}`);
      result = p.id; break;
    }
    case 'addPeople': {
      if (!Array.isArray(a.list) || !a.list.length || a.list.length > 1000) refuse('Paste at least one email address.');
      const list = [...new Set(a.list.map(email))].filter(e => e && !c.people.some(p => p.email === e));
      const role = a.role ? oneOf(a.role, ['employee', 'approver'], 'a role') : null;
      for (const e of list) c.people.push({ id: id(), name: nameFrom(e), email: e, team: '', role, state: 'active' });
      result = list.length; if (list.length) say(`added ${list.length} ${list.length === 1 ? 'person' : 'people'}${role ? ` as ${ROLES[role]}` : ''}`); break;
    }
    case 'inviteAll': { const L = toInvite(c, today); if (!L.length) refuse('Everyone who can sign in has joined or has a fresh invitation.'); for (const p of L) p.invited = 'waiting'; result = L.length; say(`invited ${L.length} ${L.length === 1 ? 'person' : 'people'} to join`); break; }
    case 'setSafety': { c.safety = oneOf(a.who, Object.keys(SAFETY), 'who has to use an authenticator app'); say(`changed who has to use an authenticator app: ${SAFETY[c.safety].toLowerCase()}`); break; }
    case 'leaving': { const p = person(); if (p === me) refuse('Ask another admin to do this for you.'); if (p.state === 'left') refuse(`${p.name} has already left.`); const d = date(a.lastDay, 'Last day') ?? refuse('Last day is missing.'); p.state = 'leaving'; p.lastDay = d; say(`marked ${p.name} as leaving on ${d}`); break; }
    case 'staying': { const p = person(); if (p.state !== 'leaving') refuse(`${p.name} isn’t marked as leaving.`); p.state = 'active'; p.lastDay = null; say(`marked ${p.name} as staying`); break; }
    case 'left': {
      const p = person(); if (p === me) refuse('Ask another admin to do this for you.'); if (p.state !== 'leaving') refuse(`Mark ${p.name} as leaving first.`);
      const todo = leaverTasks(c, p); if (todo.length) refuse(`${todo.length} ${todo.length === 1 ? 'step is' : 'steps are'} still open for ${p.name}.`);
      p.state = 'left'; p.role = null; p.login = false; for (const r of c.requests.filter(r => r.byId === p.id && !r.answer)) r.answer = { status: 'closed', ok: [], why: 'They left the company.', on: today, by: me.name };
      for (const t of c.tools) if (t.status === 'review' && !c.requests.some(r => r.toolId === t.id && !r.answer)) t.status = 'new';
      say(`finished the steps for ${p.name}. Their sign-in is off`); break;
    }
    case 'removePerson': { const p = person(); if (p.login || p === me) refuse(`${p.name} can sign in. Use “They’re leaving” so nothing is missed.`); if (leaverTasks(c, p).length) refuse(`${p.name} still has tools. Take those away first.`); if (c.requests.some(r => r.byId === p.id)) refuse(`${p.name} has past requests, so they stay on record.`); c.people = c.people.filter(x => x !== p); say(`removed ${p.name} from the list`); break; }
    case 'editCompany': { c.name = title(a.name, 80, 'Company name'); say(`renamed the company to ${c.name}`); break; }
  }
  return { company: c, log, result };
}

/** Changes that come from a connection or a payment, never from a person. act() can't reach these. */
export function system(company, a, { today, now, id }) {
  const c = fill(structuredClone(company)), log = [], sys = SYSTEMS[a.system], say = (what, toolId = null, by = sys?.name ?? 'Automatic checks') => log.push({ at: now, by, what, toolId });
  let result = null;
  switch (a.type) {
    case 'connected': c.links[a.system] = { state: 'on', since: today, by: a.by, lastRun: null, found: 0, error: null }; say(`connected ${sys.name}`, null, a.by); break;
    case 'disconnected': delete c.links[a.system]; say(`disconnected ${sys.name}`, null, a.by); break;
    case 'failed': { const l = c.links[a.system]; if (!l) break; if (a.broken && l.state !== 'broken') say('stopped working and needs connecting again'); if (a.broken) l.state = 'broken'; l.error = a.error; l.tried = now; break; }
    case 'synced': {
      const l = c.links[a.system]; if (!l) break; const batch = id(), fresh = [], warned = [];
      for (const x of a.list) {
        const t = c.tools.find(t => same(t.name, x.name));
        if (!t) {
          const emails = x.users.map(u => u.email).filter(isEmail), old = c.finds.find(f => same(f.name, x.name));
          if (old) { const back = old.state === 'added' && x.last && x.last > old.on; Object.assign(old, { people: [...new Set([...old.people, ...emails])], monthly: x.monthly ?? old.monthly, access: [...new Set([...old.access ?? [], ...x.access])], last: [old.last, x.last].filter(Boolean).sort().at(-1) ?? null, everyone: old.everyone || x.everyone }); if (back) { Object.assign(old, { state: 'new', on: today, batch, via: a.system, from: sys.name }); fresh.push(old.name); } }
          else { c.finds.push({ id: id(), state: 'new', name: x.name, kind: x.kind, site: x.site, sure: x.sure, seen: x.seen, monthly: x.monthly, people: emails, last: x.last, from: sys.name, on: today, via: a.system, batch, access: x.access, everyone: x.everyone }); fresh.push(x.name); }
          continue;
        }
        if (t.cost == null && x.monthly) { t.cost = x.monthly; t.period = 'month'; t.costFrom = sys.name; }
        const said = c.alerts.filter(y => y.toolId === t.id && y.kind === 'banned'), using = [];
        for (const u of x.users) {
          if (!isEmail(u.email)) continue;
          let p = c.people.find(p => p.email === u.email); if (!p) { p = { id: id(), name: nameFrom(u.email), email: u.email, team: '', role: null, state: 'active' }; c.people.push(p); }
          if (p.state === 'left') continue;
          // Someone who was taken off a tool only comes back if they allowed it again after that day.
          const off = t.gone?.[p.id]; if (off && !(u.last && u.last > off)) continue;
          if (!t.users.some(y => y.id === p.id)) t.users.push({ id: p.id, since: u.last ?? today, via: a.system });
          if (t.status === 'no' && !said.some(y => y.people.includes(p.id) && !(y.state === 'done' && u.last && u.last > y.on))) using.push(p.id);
        }
        // A payment for a tool that isn't allowed counts too, once for each month it's paid.
        const paid = t.status === 'no' && !x.users.length && !x.everyone && x.last && x.last >= t.decidedOn && !said.some(y => y.paid?.slice(0, 7) >= x.last.slice(0, 7));
        const open = t.status === 'no' && x.everyone && !said.some(y => y.everyone);
        if (using.length || paid || open) { c.alerts.push({ id: id(), kind: 'banned', toolId: t.id, people: using, from: a.system, on: today, state: 'new', paid: paid ? x.last : null, everyone: !!open }); warned.push(t.name); }
        const more = x.access.filter(k => !(t.access ?? []).includes(k)); if (more.length) t.access = [...t.access ?? [], ...more];
        const wide = more.filter(k => WIDE.includes(k)); if (wide.length && ['yes', 'limits'].includes(t.status) && !t.ok.includes('customer')) { c.alerts.push({ id: id(), kind: 'access', toolId: t.id, people: [], access: wide, from: a.system, on: today, state: 'new' }); warned.push(t.name); }
      }
      Object.assign(l, { state: 'on', lastRun: now, tried: now, found: a.list.length, error: null }); result = { fresh: fresh.length, warned: warned.length };
      if (fresh.length || warned.length) say(`found ${fresh.length ? `${fresh.length} new: ${fresh.slice(0, 5).join(', ')}` : 'nothing new'}${warned.length ? `. Warning about ${[...new Set(warned)].join(', ')}` : ''}`); break;
    }
    case 'billing': { const p = c.plan, n = { state: a.state, until: a.until ?? null, endsOn: a.endsOn ?? null }; if (p?.state === 'late' && n.state === 'late') n.until = p.until; if (p?.state !== n.state) say({ trial: `started a free trial until ${n.until}`, active: 'the plan is paid', late: 'a payment didn’t go through', ended: 'the plan ended' }[n.state], null, 'Billing'); c.plan = n; break; }
    default: throw new Error('Unknown system action');
  }
  return { company: c, log, result };
}
export const accessWords = a => { const w = a.map(k => ACCESS[k]); return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w.at(-1)}`; };

/** What has to happen before someone's last day: take away each tool, and hand over the ones they own. */
export const leaverTasks = (c, p) => [
  ...c.tools.filter(t => t.ownerId === p.id).map(t => ({ kind: 'own', toolId: t.id, name: t.name })),
  ...c.tools.filter(t => t.users.some(u => u.id === p.id)).map(t => ({ kind: 'use', toolId: t.id, name: t.name })),
];

/** Everything that needs a manager, most pressing first. */
export function todo(c, today) {
  const out = [];
  for (const t of c.tools) { const n = c.requests.filter(r => r.toolId === t.id && !r.answer); if (n.length) out.push({ kind: 'request', id: t.id, name: t.name, on: n.map(r => r.on).sort()[0], who: c.people.find(p => p.id === n[0].byId)?.name, more: n.length - 1, sort: -20 }); }
  for (const p of c.people) if (p.state === 'leaving') out.push({ kind: 'leaver', id: p.id, name: p.name, on: p.lastDay, left: leaverTasks(c, p).length, sort: daysTo(today, p.lastDay) - 15 });
  for (const t of c.tools) {
    if (t.renewsOn && !t.plan && daysTo(today, decideBy(t)) <= 45) out.push({ kind: 'renewal', id: t.id, name: t.name, on: decideBy(t), renews: t.renewsOn, sort: daysTo(today, decideBy(t)) - 10 });
    if (t.renewsOn && t.plan && t.renewsOn <= today) out.push({ kind: 'past', id: t.id, name: t.name, on: t.renewsOn, what: t.plan.what, sort: -5 });
    if (answered(t) && (t.flag || daysTo(today, t.checkOn) <= 14)) out.push({ kind: 'check', id: t.id, name: t.name, on: t.checkOn, flag: t.flag, sort: t.flag ? -8 : daysTo(today, t.checkOn) });
    if (t.status === 'new') out.push({ kind: 'new', id: t.id, name: t.name, on: null, users: t.users.length, sort: 5 });
  }
  for (const x of c.alerts ?? []) if (x.state === 'new') { const t = c.tools.find(t => t.id === x.toolId); if (t) out.push({ kind: x.kind, id: t.id, alertId: x.id, name: t.name, on: null, people: x.people, access: x.access, from: x.from, paid: x.paid, sort: x.kind === 'banned' ? -30 : -9 }); }
  for (const [k, l] of Object.entries(c.links ?? {})) if (l.state === 'broken') out.push({ kind: 'broken', id: k, name: SYSTEMS[k].name, on: null, sort: -7 });
  const finds = c.finds.filter(f => f.state === 'new').length; if (finds) out.push({ kind: 'finds', id: 'finds', n: finds, on: null, sort: 0 });
  return out.sort((a, b) => a.sort - b.sort);
}

export function totals(c) {
  const active = new Set(c.people.filter(p => p.state !== 'left').map(p => p.id));
  const priced = c.tools.filter(t => t.cost != null);
  const spare = c.tools.filter(t => t.seats && t.users.length && t.seats > t.users.length).map(t => ({ id: t.id, name: t.name, seats: t.seats - t.users.length, of: t.seats, monthly: t.cost ? monthly(t) / t.seats * (t.seats - t.users.length) : 0 }));
  return { tools: c.tools.length, people: active.size, monthly: priced.reduce((s, t) => s + monthly(t), 0), unpriced: c.tools.length - priced.length, spare, spareMonthly: spare.reduce((s, x) => s + x.monthly, 0), unanswered: c.tools.filter(t => !answered(t)).length };
}

/** What one person may see. Employees never receive costs, contracts or who uses what. */
export function view(c, meId, log = []) {
  const me = c.people.find(p => p.id === meId); if (!me || !me.role || me.state === 'left') throw new Refused('You no longer have access to this company.');
  if (manages(me)) return { me, company: c, log };
  const nm = i => c.people.find(p => p.id === i)?.name ?? null;
  return { me, log: [], company: {
    name: c.name, people: [], finds: [],
    tools: c.tools.map(t => ({ id: t.id, name: t.name, kind: t.kind, status: t.status, ok: t.ok, why: t.why, decidedOn: t.decidedOn, decidedByName: nm(t.decidedBy), checkedOn: t.checkedOn ?? null, checkOn: t.checkOn, was: t.was ?? null, flag: t.flag ? { on: t.flag.on } : null, iUse: t.users.some(u => u.id === me.id) })),
    requests: c.requests.filter(r => r.byId === me.id),
  } };
}
