// The moving parts. Every one is decoration: with motion turned off on the device, nothing here runs and nothing is lost.
const calm = matchMedia('(prefers-reduced-motion:reduce)'), off = () => calm.matches || document.hidden, SPRING = 'cubic-bezier(.2,1.4,.4,1)', OUT = 'cubic-bezier(.2,.8,.2,1)';
const all = (s, e = document) => [...e.querySelectorAll(s)], bit = (cls, html = '') => Object.assign(document.createElement('div'), { className: cls, innerHTML: html, ariaHidden: 'true' });
const seen = new Map(); // The last number shown in each place, so the next one rolls from there.

const NUM = /-?[\d,]+(?:\.\d+)?/;
/** Rolls a number to its new value. The words around it stay as they are. */
const roll = (el, key, ms = 850) => {
  const end = el.textContent, m = end.match(NUM); if (!m) return; const to = +m[0].replace(/,/g, ''), from = seen.get(key) ?? 0; seen.set(key, to); if (from === to || off()) return;
  const cents = (m[0].split('.')[1] ?? '').length, t0 = performance.now(), show = n => { el.textContent = end.replace(NUM, n.toLocaleString('en-US', { minimumFractionDigits: cents, maximumFractionDigits: cents })); };
  const tick = t => { if (!el.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / ms)); if (p === 1) { el.textContent = end; return; } show(from + (to - from) * (1 - (1 - p) ** 4)); requestAnimationFrame(tick); }; show(from); requestAnimationFrame(tick);
  if (to < from || from) el.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 500, delay: ms - 250, easing: SPRING });
};
/** Brings a headline in word by word, then puts the plain text back. */
const rise = h => {
  const text = h.textContent; if (off() || !text || h.children.length) return; h.textContent = '';
  const words = text.split(' ').map((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; if (i) h.append(' '); h.append(s); return s.animate([{ opacity: 0, transform: 'translateY(.7em) rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: i * 55, easing: SPRING, fill: 'backwards' }); });
  Promise.all(words.map(a => a.finished)).then(() => { if (h.isConnected && h.querySelector('.w')) h.textContent = text; }).catch(() => {});
};

/** Remembers where the menu's line is, before the page is drawn again. */
export const before = () => { const a = document.querySelector('nav [aria-current]'); return a && { x: a.offsetLeft, w: a.offsetWidth }; };
export const after = (was, fresh, view) => {
  const n = document.querySelector('nav .n'), h = document.getElementById('h');
  for (const b of all('.stats b')) roll(b, b.nextElementSibling?.textContent.split(',')[0]);
  if (n) { const v = +n.textContent, old = seen.get('todo'); seen.set('todo', v); if (old !== v && !off()) n.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .6 }, { transform: 'none' }], { duration: 520, delay: old == null ? 500 : 0, fill: 'backwards', easing: 'ease-out' }); }
  if (off()) return;
  if (fresh && h) { rise(h); if (view === 'home' && !n && seen.get('cheer') === 'due') burst(innerWidth / 2, 180); }
  if (view === 'home') seen.set('cheer', n ? 'due' : 'done');
  const a = document.querySelector('nav [aria-current]');
  if (fresh && a && was && was.x !== a.offsetLeft) try { a.animate([{ transform: `translateX(${was.x - a.offsetLeft}px) scaleX(${was.w / a.offsetWidth})` }, { transform: 'none' }], { duration: 420, easing: OUT, pseudoElement: '::after' }); } catch { /* An older browser: the line just appears. */ }
  if (fresh) for (const b of all('.bars b')) roll(b, 'bar ' + b.parentElement.textContent.slice(0, 12), 700);
};
/** Rows of a list that was just filtered. */
export const rows = el => { if (el && !off()) all('.row,.gh', el).slice(0, 14).forEach((r, i) => r.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: i * 32, easing: OUT, fill: 'backwards' })); };
/** One row leaves the list. It waits until the change was really saved. */
export const leave = async (li, good) => { if (!li || off()) return; const h = li.offsetHeight; li.style.overflow = 'hidden'; await li.animate([{ opacity: 1, transform: 'none', height: h + 'px' }, { opacity: 0, transform: `translateX(${good ? 60 : -40}px) scale(.97)`, height: h + 'px', offset: .55 }, { opacity: 0, transform: `translateX(${good ? 60 : -40}px)`, height: 0, paddingTop: 0, paddingBottom: 0 }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {}); };
export const scan = el => { if (!el || off()) return; el.classList.add('scan'); setTimeout(() => el.classList.remove('scan'), 2600); };
export const toast = el => { if (el.textContent && !off()) el.animate([{ opacity: 0, transform: 'translateY(26px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: SPRING }); };

const COLORS = ['#83e6d4', '#ffc3a8', '#cfe0ff', '#3ee58f', '#fff'];
const burst = (x, y) => {
  const box = bit('fx'); document.body.append(box);
  const go = Array.from({ length: 30 }, (_, i) => { const d = document.createElement('i'), a = i / 30 * 6.283 + Math.random() * .3, r = 90 + Math.random() * 150, s = 8 + Math.random() * 9; d.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${COLORS[i % 5]};border-radius:${i % 3 ? 99 : 3}px`; box.append(d);
    return d.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(200deg)`, opacity: 1, offset: .45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r + 170}px) rotate(420deg) scale(.6)`, opacity: 0 }], { duration: 1300 + Math.random() * 400, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' }).finished; });
  Promise.allSettled(go).then(() => box.remove());
};
/** Someone answered: the signal runs through its lights and stops on the answer. */
export const answered = status => {
  if (off()) return; const at = { no: 0, limits: 1, yes: 2 }[status], box = bit('fx signal', '<div><i></i><i></i><i></i></div>'), L = all('i', box); if (at == null) return; document.body.append(box);
  const on = k => L.forEach((l, i) => { l.className = i === k ? 'l' + k : ''; }); [0, 1, 2, 0, 1, 2].slice(0, 3 + at + 1).forEach((k, i) => setTimeout(on, 110 * i, k));
  const land = 110 * (3 + at); setTimeout(() => { L[at].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .35 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); if (at === 2) { const r = L[at].getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); } }, land);
  setTimeout(() => box.classList.add('bye'), land + 850); setTimeout(() => box.remove(), land + 1250);
};
/** The first thing on screen: the lamp comes on and the page opens out from it. */
export const intro = async () => { if (off()) return; const box = bit('fx intro', '<i></i>'); document.body.append(box); setTimeout(() => box.remove(), 1150); await new Promise(r => setTimeout(r, 420)); };
// A soft ring where a button was pressed.
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('.go,.ghost,.chips label,.chips button,.lights label'); if (!b || b.disabled || off()) return; const r = b.getBoundingClientRect(), d = document.createElement('i'); d.className = 'ring'; d.style.left = e.clientX - r.left + 'px'; d.style.top = e.clientY - r.top + 'px'; b.append(d); setTimeout(() => d.remove(), 600); });
