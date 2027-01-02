// Public demo: the same screens and rules, with a made-up company and no sign-in.
import { act, system, view, locked, addDays, daysTo, AUTO, GRACE } from './core.js';
import { SYSTEMS, READ } from './connectors.js';
import { BRAND } from './brand.js';
import { samples } from './samples.js';
import { due } from './mail.js';
import { sample } from './sample.js';
import { start, today, say, skipTo } from './ui.js';
const PATH = 'preview/company', copy = x => JSON.parse(JSON.stringify(x));
let db = null, data = null, me = null, canSave = true, queue = Promise.resolve();
const fresh = () => { const s = sample(today()); return { company: s.company, log: s.log, dana: s.ids.dana, first: today(), shift: 0, mail: [] }; };
// Signing in, authenticator apps and the owner's page are pretend here, and forgotten on reload.
const mine = {}, my = () => mine[me] ??= { on: false, spare: 0, ways: [] }, letters = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => 'ABCDEFGHJKMNPQRSTUVWXYZ234567'[x % 29]).join(''), code12 = () => letters(12).replace(/(.{4})(?=.)/g, '$1-');
const show = () => ({ ...view(copy(data.company), me, copy(data.log)), safe: { can: true, on: my().on, spare: my().spare, ways: ['google', 'microsoft'].map(k => ({ system: k, linked: my().ways.includes(k) })) }, owner: false, guards: Object.keys(mine).filter(k => mine[k].on), setup: { connections: Object.fromEntries(Object.keys(SYSTEMS).map(k => [k, true])), mail: false, billing: true, live: false } });
const ctx = () => ({ today: today(), now: today() + new Date().toISOString().slice(10), id: () => crypto.randomUUID() });
const put = r => { data = { ...data, company: r.company, log: [...r.log, ...data.log].slice(0, 1000) }; };
// Works out which emails would go out, and only lists them.
const post = () => { const had = new Set(data.mail.map(m => m.key)); data.mail = [...due(data.company, today(), 'https://your-address').filter(m => !had.has(m.key)).map(m => ({ ...m, at: today() })), ...data.mail].slice(0, 150); };
const by = () => data.company.people.find(p => p.id === me).name;
const look = k => { const raw = samples(data.first, today())[k], r = system(data.company, { type: 'synced', system: k, list: READ[k](raw, data.company.tools.map(t => t.name)) }, ctx()); put(r); return r.result; };
const open = () => { if (locked(data.company, today())) throw new Error('Start a plan first.'); };
const bill = (state, until = null) => put(system(data.company, { type: 'billing', state, until }, ctx()));
const done = async result => { post(); await save(); return { result, ...show() }; };
// Saves go one at a time, in order. The whole company is one small document.
const save = () => { if (!db || !canSave) return; const json = JSON.stringify(data); queue = queue.then(() => db.doc(PATH).set({ json })).catch(() => say('That change shows here, but it wasn’t saved.')); return queue; };
const api = {
  state: async () => show(),
  act: async a => { const r = act(data.company, me, a, ctx()); put(r); if (a.type === 'inviteAll') for (const p of data.company.people) if (p.invited === 'waiting') { p.invited = today(); data.mail = [{ key: 'join-' + p.id + today(), at: today(), to: p.email, subject: `Join ${data.company.name} on ${BRAND}`, text: `${data.company.name} keeps its list of AI tools here. This email would hold a private sign-in link.` }, ...data.mail]; } return done(r.result); },
  guard: async () => { const secret = letters(32); return { secret, uri: `otpauth://totp/${BRAND}:preview?secret=${secret}&issuer=${BRAND}` }; },
  guardOn: async c => { if (!/^\d{6}$/.test(String(c).replace(/\s/g, ''))) throw new Error('Type any six digits. The demo doesn’t check them.'); Object.assign(my(), { on: true, spare: 10 }); return { codes: Array.from({ length: 10 }, code12) }; },
  guardOff: async () => { my().on = false; }, guardReset: async i => { mine[i].on = false; },
  linkWay: async k => { my().ways.push(k); return show(); }, dropWay: async k => { my().ways = my().ways.filter(x => x !== k); return show(); },
  feedback: async () => {},
  connect: async k => { open(); put(system(data.company, { type: 'connected', system: k, by: by() }, ctx())); return done(look(k)); },
  check: async k => { open(); return done(look(k)); },
  disconnect: async k => { put(system(data.company, { type: 'disconnected', system: k, by: by() }, ctx())); return done(null); },
  checkout: async () => { bill('active'); return done(null); }, portal: async () => show(),
  password: async () => { throw new Error('This works in the real app. The demo has no passwords.'); }, everywhere: async () => { throw new Error('This works in the real app. The demo has no sign-in.'); },
  erase: async () => { throw new Error('This works in the real app. Here, use “Start over” at the top.'); }, export: async () => { throw new Error('This works in the real app. Everything here is made up.'); },
  invite: async () => { throw new Error('Sign-in links work in the real app. This demo has no sign-in.'); },
  preview: {
    people: () => data.company.people.filter(p => p.role && p.state !== 'left' && p.login),
    as: async i => { me = i; return show(); },
    mail: () => data.mail,
    pretend: async k => { bill(k, k === 'late' ? addDays(today(), GRACE) : k === 'trial' ? addDays(today(), 21) : null); return done(null); },
    // Moves the date day by day, doing what the real app would do on each day.
    skip: async () => { for (let i = 0; i < 7; i++) { data.shift++; skipTo(data.shift); const c = data.company, every = { ...AUTO, ...c.auto }.every; if (!locked(c, today())) for (const [k, l] of Object.entries(c.links ?? {})) if (l.state === 'on' && (every === 'day' || (every === 'week' && daysTo(l.lastRun.slice(0, 10), today()) >= 7))) look(k); post(); } await save(); return show(); },
    reset: async () => { skipTo(0); data = fresh(); post(); me = data.dana; await save(); return show(); },
  },
};
const boot = async () => {
  skipTo(0); data = fresh(); post(); me = data.dana;
  const wait = ms => new Promise(r => setTimeout(() => r(null), ms));
  let note = '';
  if (self.claude?.use) {
    db = await Promise.race([claude.use('db').catch(() => null), wait(8000)]);
    if (db) { const s = await Promise.race([db.doc(PATH).get().catch(() => null), wait(8000)]); if (s?.exists) { try { const d = JSON.parse(s.data().json); if (d.company?.people?.some(p => p.id === d.dana)) { data = { first: today(), shift: 0, mail: [], ...d }; data.company.plan ??= fresh().company.plan; data.company.links ??= {}; skipTo(data.shift); post(); me = d.dana; } } catch { /* unreadable: show the sample */ } } else if (!s || s.metadata?.fromCache) { canSave = false; note = 'Your saved changes didn’t load, so nothing will be saved this time. Reload to try again.'; } }
  }
  if (old?.me && data.company.people.some(p => p.id === old.me && p.role && p.state !== 'left')) me = old.me;
  await start(api, show()); if (note) say(note);
  // Puts back what someone was typing if the page updates under them.
  if (old?.hash === location.hash) for (const [id, v] of old.fields) { const e = document.getElementById(id); if (e) { if (typeof v === 'boolean') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }
};
const hot = self.claude?.hot; let old = null;
hot?.snapshot?.(() => ({ me, hash: location.hash, fields: [...document.querySelectorAll('main input[id]:not([type=file]):not([readonly]), main textarea[id], main select[id]')].map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]) }));
const go = d => { old = d?.fields ? d : null; boot(); };
hot?.ready ? hot.ready(go) : go(hot?.data);
