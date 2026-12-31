// A made-up company. Costs, people and answers are invented and say nothing about the real tools.
import { addDays, addMonths } from './core.js';
export function sample(today, id = (n => () => 's' + ++n)(0)) {
  const D = n => addDays(today, n), P = {}, people = [
    ['dana', 'Dana Ortiz', 'Operations', 'admin'], ['sam', 'Sam Okafor', 'Finance', 'approver'], ['maya', 'Maya Chen', 'Customer care', 'employee'], ['theo', 'Theo Park', 'Marketing', 'employee'], ['priya', 'Priya Shah', 'Sales', 'employee'],
    ['jo', 'Jo Reyes', 'Engineering', 'employee'], ['lena', 'Lena Voss', 'Marketing', null], ['omar', 'Omar Haddad', 'Engineering', null], ['ruth', 'Ruth Adeyemi', 'Customer care', null], ['ben', 'Ben Larkin', 'Sales', null], ['ines', 'Ines Duarte', 'People', null], ['kit', 'Kit Nakamura', 'Engineering', null],
  ].map(([k, name, team, role]) => { P[k] = id(); return { id: P[k], name, email: name.toLowerCase().replace(' ', '.') + '@juniperlane.example', team, role, state: 'active', login: !!role }; });
  Object.assign(people.find(p => p.id === P.ruth), { role: 'employee', login: false }); // Can sign in, but hasn't been invited yet.
  const ben = people.find(p => p.id === P.ben); ben.state = 'leaving'; ben.lastDay = D(6);
  const u = (...k) => k.map(x => ({ id: P[x], since: D(-90), via: 'manager' }));
  const T = (name, kind, site, x) => ({ id: id(), name, kind, site, status: 'new', ok: [], why: '', ownerId: null, decidedOn: null, decidedBy: null, checkOn: null, cost: null, period: 'month', seats: null, renewsOn: null, noticeDays: null, plan: null, users: [], flag: null, ...x });
  const tools = [
    T('Claude', 'Chat assistant', 'claude.ai', { status: 'limits', ok: ['public', 'internal'], why: 'Great for drafts and summaries. Take out customer names and account numbers first.', ownerId: P.dana, decidedOn: D(-171), decidedBy: P.dana, checkOn: D(9), cost: 300, seats: 12, renewsOn: D(74), noticeDays: 30, users: u('dana', 'sam', 'maya', 'theo', 'priya', 'jo', 'ines', 'ben') }),
    T('Fathom', 'Meeting notes', 'fathom.ai', { status: 'yes', ok: ['public', 'internal', 'customer'], why: 'Use it in any team or customer meeting. Tell everyone it’s on before you start.', ownerId: P.priya, decidedOn: D(-62), decidedBy: P.dana, checkOn: D(121), cost: 1140, period: 'year', seats: 5, renewsOn: D(41), noticeDays: 30, users: u('priya', 'ben', 'dana') }),
    T('GitHub Copilot', 'Coding', 'github.com', { status: 'yes', ok: ['public', 'internal', 'code'], why: 'Fine for everyday code. Someone still reviews the code before it goes live.', ownerId: P.jo, decidedOn: D(-48), decidedBy: P.dana, checkOn: D(135), cost: 57, seats: 3, users: u('jo', 'omar', 'kit') }),
    T('Grammarly', 'Writing', 'grammarly.com', { status: 'yes', ok: ['public', 'internal'], why: 'Good for emails and posts. Read it over before you send it.', ownerId: P.theo, decidedOn: D(-90), decidedBy: P.sam, checkOn: D(93), cost: 1728, period: 'year', seats: 12, renewsOn: D(23), noticeDays: 14, users: u('theo', 'lena', 'maya', 'ruth') }),
    T('DeepL', 'Translation', 'deepl.com', { status: 'limits', ok: ['public', 'internal'], why: 'OK for replies and help articles. Take out names and order numbers first.', ownerId: P.maya, decidedOn: D(-6), decidedBy: P.dana, checkOn: addMonths(D(-6), 6), cost: 60, seats: 2, users: u('maya', 'ruth') }),
    T('Shortlister', 'Hiring', '', { status: 'no', why: 'It can’t tell us why it turned someone down. A person reads every resume for now.', decidedOn: D(-33), decidedBy: P.dana, checkOn: D(150) }),
    T('Canva', 'Images and video', 'canva.com', { status: 'review', asked: true }),
    T('Gamma', 'Slides and docs', 'gamma.app', { status: 'review', asked: true }),
    T('Zapier', 'Automation', 'zapier.com', { cost: 104, users: u('ben', 'sam'), ownerId: P.ben }),
  ];
  const t = n => tools.find(x => x.name === n).id;
  const requests = [
    { id: id(), toolId: t('DeepL'), byId: P.maya, use: 'Replying to customers who write to us in Spanish', data: ['internal', 'customer'], size: 'My team', on: D(-9), opened: true, answer: { status: 'limits', ok: ['public', 'internal'], why: 'OK for replies and help articles. Take out names and order numbers first.', on: D(-6), by: 'Dana Ortiz' } },
    { id: id(), toolId: t('Canva'), byId: P.theo, use: 'Pictures for our social posts', data: ['public'], size: 'My team', on: D(-4), opened: true, answer: null },
    { id: id(), toolId: t('Gamma'), byId: P.priya, use: 'Turning call notes into a first draft of a sales deck', data: ['internal', 'customer'], size: 'My team', on: D(-1), opened: false, answer: null },
  ];
  const find = (name, kind, site, monthly, who, sure = true, seen = name) => ({ id: id(), state: 'new', name, kind, site, sure, seen, monthly, people: who.map(k => people.find(p => p.id === P[k]).email), last: D(-12), from: 'card statement', on: D(-2) });
  const finds = [find('Midjourney', 'Images and video', 'midjourney.com', 30, ['lena'], true, 'MIDJOURNEY INC'), find('Cursor', 'Coding', 'cursor.com', 40, ['omar', 'kit'], true, 'CURSOR, AI POWERED IDE')];
  const at = n => D(n) + 'T17:00:00.000Z';
  const log = [[-2, 'Dana Ortiz', 'looked through card statement and found 2 new tools'], [-3, 'Dana Ortiz', `marked Ben Larkin as leaving on ${ben.lastDay}`], [-4, 'Theo Park', 'asked for Canva', 'Canva'], [-6, 'Dana Ortiz', 'answered DeepL: With limits. OK for replies and help articles. Take out names and order numbers first.', 'DeepL'], [-9, 'Maya Chen', 'asked for DeepL', 'DeepL']].map(([n, by, what, x]) => ({ at: at(n), by, what, toolId: x ? t(x) : null }));
  log.unshift({ at: at(-1), by: 'Priya Shah', what: 'asked for Gamma', toolId: t('Gamma') });
  return { company: { name: 'Juniper Lane Goods', people, tools, requests, finds, links: {}, alerts: [], plan: { state: 'trial', until: D(21), endsOn: null } }, log, ids: P };
}
