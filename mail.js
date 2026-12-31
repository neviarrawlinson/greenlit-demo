// Which emails are due today, and their words. Each has a key, and a key is only ever used once, so nothing repeats.
import { BRAND } from './brand.js';
import { AUTO, STATUS, accessWords, addDays, daysTo, decideBy, leaverTasks, locked, manages, todo } from './core.js';
import { SYSTEMS } from './connectors.js';

const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

export function due(c, today, url) {
  const out = [], auto = { ...AUTO, ...c.auto }, can = p => p.login && p.role && p.state !== 'left' && p.email, bosses = c.people.filter(p => can(p) && manages(p)), admins = bosses.filter(p => p.role === 'admin');
  const who = i => c.people.find(p => p.id === i), tool = i => c.tools.find(t => t.id === i), fresh = d => d && d <= today && daysTo(d, today) <= 3;
  const mail = (key, p, subject, lines, to, label = 'Open it') => out.push({ key, to: p.email, subject, text: `Hi ${p.name.split(' ')[0]},\n\n${lines.filter(Boolean).join('\n\n')}\n\n${label}: ${url}#${to}\n\n${BRAND}, for ${c.name}` });

  if (c.plan?.state === 'trial') { const d = daysTo(today, c.plan.until), at = [1, 7].find(x => d >= 0 && d <= x); if (at) for (const p of admins) mail(`trial-${c.plan.until}-${at}-${p.id}`, p, `Your free trial ends ${day(c.plan.until)}`, ['After that you can still read and copy everything, but nothing can be changed until you start a plan.'], 'plan', 'See the plan'); }
  if (c.plan?.state === 'late') for (const p of admins) mail(`late-${c.plan.until}-${p.id}`, p, 'A payment didn’t go through', [`Update your card by ${day(c.plan.until)} to keep making changes.`], 'plan', 'Update it');
  if (locked(c, today)) return out;

  for (const r of c.requests) {
    const t = tool(r.toolId), by = who(r.byId); if (!t || !by) continue;
    if (!r.answer && fresh(r.on)) for (const p of bosses) if (p !== by) mail(`ask-${r.id}-${p.id}`, p, `${by.name} asked for ${t.name}`, [`They want it for: ${r.use}`], `answer-${t.id}`, 'Answer it');
    if (r.answer && r.answer.status !== 'closed' && fresh(r.answer.on) && can(by)) mail(`answer-${r.id}`, by, `${t.name}: ${STATUS[r.answer.status]}`, [r.answer.why, `Answered by ${r.answer.by}.`], `tool-${t.id}`, 'See what can go in it');
  }
  for (const x of c.alerts ?? []) {
    const t = tool(x.toolId); if (!t || x.state !== 'new' || !auto.tellBanned || !fresh(x.on)) continue; const names = x.people.map(i => who(i)?.name).filter(Boolean);
    for (const p of bosses) x.kind === 'banned'
      ? mail(`alert-${x.id}-${p.id}`, p, `${t.name} isn’t allowed, but it’s in use`, [names.length ? `${list(names)} gave it access through ${SYSTEMS[x.from].name}.` : x.paid ? `${SYSTEMS[x.from].name} shows a payment on ${day(x.paid)}.` : `${SYSTEMS[x.from].name} lets everyone use it.`, 'Ask what it’s for before you take it away. There may be a need you haven’t answered.'], `tool-${t.id}`)
      : mail(`alert-${x.id}-${p.id}`, p, `${t.name} can reach ${accessWords(x.access)}`, ['Your answer says to keep customer details out of it, but it can reach them without anyone typing them in. Check whether that’s still right.'], `tool-${t.id}`);
  }
  const found = c.finds.filter(f => f.state === 'new' && f.via && fresh(f.on));
  if (auto.tellNew) for (const b of new Set(found.map(f => f.batch))) { const F = found.filter(f => f.batch === b); for (const p of bosses) mail(`found-${b}-${p.id}`, p, F.length === 1 ? `New AI tool found: ${F[0].name}` : `${F.length} new AI tools found`, [F.map(f => `${f.name}: ${f.people.length ? many(f.people.length, 'person', 'people') : f.monthly ? `about $${Math.round(f.monthly)} a month` : f.everyone ? 'allowed for everyone' : 'no names'}${f.access?.length ? `, can reach ${accessWords(f.access)}` : ''} (${f.from})`).join('\n')], 'find', 'Take a look'); }
  if (auto.ask) for (const f of found) for (const e of f.people) { const p = c.people.find(p => p.email === e); if (p?.state === 'left') continue; mail(`what-${f.id}-${e}`, p ?? { name: e.split('@')[0].replace(/^./, x => x.toUpperCase()), email: e }, `What do you use ${f.name} for?`, [`${f.from} shows that your work account is connected to ${f.name}. You’re not in trouble. We want to give it a clear answer, so everyone knows what can go in it.`, can(p ?? {}) ? 'Tell us what it helps with. It takes a minute.' : `You don’t have a sign-in yet, so please tell ${admins[0]?.name ?? 'your admin'} what it helps with.`], `ask-${encodeURIComponent(f.name)}`, 'Tell us'); }

  if (auto.renewals) for (const t of c.tools) {
    if (!t.renewsOn || t.plan) continue; const by = decideBy(t), left = daysTo(today, by), at = [7, 30, 60].find(x => left >= 0 && left <= x); if (!at) continue;
    const own = who(t.ownerId), to = new Set([...admins, ...(own && can(own) && manages(own) ? [own] : [])]);
    for (const p of to) mail(`renew-${t.id}-${by}-${at}-${p.id}`, p, `Decide on ${t.name} by ${day(by)}`, [`It renews on ${day(t.renewsOn)}${t.cost == null ? '' : ` and costs $${t.cost} a ${t.period}`}.`], `tool-${t.id}`, 'Decide');
  }
  for (const l of c.people) {
    if (l.state !== 'leaving' || !l.lastDay) continue; const n = leaverTasks(c, l).length, d = daysTo(today, l.lastDay); if (!n || d > 3) continue;
    for (const p of admins) if (p !== l) mail(`leave-${l.id}-${l.lastDay}-${d < 0 ? 'late' : 'soon'}-${p.id}`, p, d < 0 ? `${l.name} has left, with ${many(n, 'step')} still open` : `${l.name} leaves ${day(l.lastDay)}`, [`${many(n, 'step')} left: ${leaverTasks(c, l).map(w => w.kind === 'own' ? `pick a new owner for ${w.name}` : `close ${w.name}`).join(', ')}.`], `person-${l.id}`, 'See the steps');
  }
  if (auto.weekly && new Date(today + 'T12:00:00Z').getUTCDay() === 1) {
    const L = todo(c, today), n = k => L.filter(i => k.includes(i.kind)).length, bits = [[n(['request']), 'request to answer', 'requests to answer'], [n(['banned', 'access']), 'warning'], [L.find(i => i.kind === 'finds')?.n ?? 0, 'found tool to look at', 'found tools to look at'], [n(['new']), 'tool without an answer', 'tools without an answer'], [n(['renewal', 'past']), 'renewal to decide', 'renewals to decide'], [n(['check']), 'answer to check again', 'answers to check again'], [n(['leaver']), 'person leaving', 'people leaving']].filter(b => b[0]).map(b => many(...b));
    if (bits.length) for (const p of bosses) mail(`week-${today}-${p.id}`, p, `This week: ${many(L.length, 'thing')} to do`, [bits.join('\n')], 'home', 'Open your list');
  }
  return out;
}
