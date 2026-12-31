// Setting up an authenticator app, in three small steps. Used under Your account, and right after sign-in when a company asks for it.
import { qrPicture } from './qr.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const field = (id, label, x, hint = '') => `<div><label class="lab" for="${id}">${label}${hint ? `<small>${hint}</small>` : ''}</label><input class="x" id="${id}" name="${id}" required ${x}></div>`;
/** el: where to draw. api: guard and guardOn. done: runs when the backup codes are saved. */
export function setUp(el, api, done) {
  const form = (html, f) => { el.innerHTML = `<form class="f" style="margin-top:16px">${html}</form>`; const x = el.querySelector('form'), b = x.querySelector('button:not([type=button])'); x.onsubmit = async e => { e.preventDefault(); b.disabled = true; x.querySelector('.err')?.remove(); try { await f(Object.fromEntries(new FormData(x))); } catch (e) { x.insertAdjacentHTML('afterbegin', `<p class="err" role="alert">${esc(e.message)}</p>`); b.disabled = false; } }; return x; };
  form(`${field('gpw', 'Your password', 'type="password" autocomplete="current-password"')}<button class="go">Set it up</button>`, async v => {
    const { secret, uri } = await api.guard(v.gpw);
    form(`<p class="why"><b>1.</b> Open your authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password, and scan this.</p>${qrPicture(uri)}<p class="meta" style="margin-top:0">On your phone right now? <a href="${esc(uri)}">Open it in the app</a>, or type this in: <b class="key">${secret.replace(/(.{4})/g, '$1 ').trim()}</b></p>${field('gcode', '<b>2.</b> Type the 6-digit code it shows', 'inputmode="numeric" autocomplete="one-time-code" maxlength="10"')}<button class="go">Turn it on</button>`, async v => {
      const { codes } = await api.guardOn(v.gcode);
      el.innerHTML = `<h3 style="margin-top:16px" tabindex="-1" id="gdone">It’s on. Save your backup codes</h3><p class="why">If you lose your phone, each of these gets you in once. Keep them in a password manager or on paper. You won’t see them again.</p><p class="codes" id="gcodes">${codes.join('<br>')}</p><div class="acts"><button type="button" class="ghost" id="gcopy">Copy them</button><button type="button" class="go" id="gsaved">I’ve saved them</button></div>`;
      el.querySelector('#gdone').focus(); el.querySelector('#gsaved').onclick = done;
      el.querySelector('#gcopy').onclick = async e => { try { await navigator.clipboard.writeText(codes.join('\n')); e.target.textContent = 'Copied'; } catch { getSelection().selectAllChildren(el.querySelector('#gcodes')); e.target.textContent = 'Selected. Copy it from here'; } };
    }).querySelector('#gcode').focus();
  });
}
