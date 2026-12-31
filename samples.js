// Made-up answers in the same shape Google, Microsoft and QuickBooks send. Only for the preview and the tests.
import { addDays } from './core.js';
const at = d => d + 'T16:20:00.000Z', mail = n => `${n}@juniperlane.example`;
export function samples(start, today = start) {
  const D = n => addDays(start, n), G = 'https://www.googleapis.com/auth/';
  const google = [['Notion Calendar', 'theo.park', -40, [G + 'calendar']], ['Perplexity', 'priya.shah', -20, ['openid', 'email']], ['Perplexity', 'lena.voss', -11, ['openid', 'email']], ['ChatGPT', 'ines.duarte', -9, ['openid', G + 'drive.readonly']], ['Shortlister', 'ines.duarte', -3, ['openid', 'email']], ['Grammarly', 'theo.park', -6, ['openid', G + 'gmail.modify']], ['Read AI', 'priya.shah', -30, [G + 'calendar.readonly']], ['Read AI', 'priya.shah', -28, [], 'revoke'],
    ['Fireflies.ai', 'maya.chen', 5, [G + 'calendar.readonly', G + 'meetings.space.readonly']], ['Shortlister', 'ruth.adeyemi', 12, ['openid', 'email']]]
    .filter(x => D(x[2]) <= today).map(([app, who, n, scope, name = 'authorize']) => ({ id: { time: at(D(n)), applicationName: 'token' }, actor: { email: mail(who) }, events: [{ type: 'auth', name, parameters: [{ name: 'client_id', value: app.toLowerCase().replace(/\W/g, '') + '.apps.example' }, { name: 'app_name', value: app }, { name: 'client_type', value: 'WEB' }, { name: 'scope', multiValue: scope }] }] }));
  const microsoft = { users: ['omar.haddad', 'kit.nakamura', 'jo.reyes'].map((n, i) => ({ id: 'u' + i, mail: mail(n), userPrincipalName: mail(n) })), apps: [{ id: 'a1', displayName: 'Otter.ai' }, { id: 'a2', displayName: 'Cursor' }, { id: 'a3', displayName: 'Expense Buddy' }],
    grants: [{ clientId: 'a1', consentType: 'Principal', principalId: 'u2', scope: 'openid Calendars.Read OnlineMeetings.Read' }, { clientId: 'a2', consentType: 'Principal', principalId: 'u0', scope: 'openid profile' }, { clientId: 'a2', consentType: 'Principal', principalId: 'u1', scope: 'openid profile' }, { clientId: 'a3', consentType: 'AllPrincipals', principalId: null, scope: 'User.Read' }] };
  const buy = (n, who, amt) => ({ TxnDate: D(n), TotalAmt: amt, PaymentType: 'CreditCard', EntityRef: { name: who }, Line: [{ Description: who }] });
  const quickbooks = { purchases: [buy(-35, 'OpenAI', 180), buy(-5, 'OpenAI', 180), buy(-33, 'ElevenLabs', 22), buy(-3, 'ElevenLabs', 22), buy(-8, 'Harbor Office Supply', 64.2), buy(-12, 'Canva', 45), buy(9, 'Runway AI', 35)].filter(x => x.TxnDate <= today), bills: [{ TxnDate: D(-14), TotalAmt: 312, VendorRef: { name: 'Blue Door Catering' }, Line: [] }] };
  return { google, microsoft, quickbooks };
}
