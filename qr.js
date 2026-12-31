// Draws a QR code as an SVG, in the browser, so a secret never goes to a drawing service. Up to 213 letters, medium error correction.
const EC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const times = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) r = (r << 1) ^ ((r >>> 7) * 0x11d) ^ ((b >>> i & 1) * a); return r & 255; };
const divisor = n => { const d = Array(n).fill(0); d[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) d[j] = times(d[j], root) ^ (d[j + 1] ?? 0); root = times(root, 2); } return d; };
const rest = (data, d) => { const r = d.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); d.forEach((x, i) => { r[i] ^= times(x, f); }); } return r; };
export function qr(text) {
  const raw = [...new TextEncoder().encode(text)], v = EC.findIndex((e, i) => raw.length + (i > 8 ? 3 : 2) <= TOTAL[i] - e * BLOCKS[i]) + 1; if (!v) return null;
  const size = v * 4 + 17, room = TOTAL[v - 1] - EC[v - 1] * BLOCKS[v - 1], bits = [], add = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
  add(4, 4); add(raw.length, v > 9 ? 16 : 8); for (const b of raw) add(b, 8); add(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0); for (let p = 0xec; bits.length < room * 8; p ^= 0xfd) add(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const n = BLOCKS[v - 1], short = Math.floor(TOTAL[v - 1] / n), longFrom = n - TOTAL[v - 1] % n, d = divisor(EC[v - 1]), blocks = []; let k = 0;
  for (let i = 0; i < n; i++) { const part = data.slice(k, k += short - EC[v - 1] + (i >= longFrom)); blocks.push([part, rest(part, d)]); }
  const words = []; for (let i = 0; i <= short; i++) for (const [p] of blocks) if (i < p.length) words.push(p[i]); for (let i = 0; i < EC[v - 1]; i++) for (const [, e] of blocks) words.push(e[i]);
  const m = Array.from({ length: size }, () => Array(size).fill(0)), fixed = m.map(r => r.slice()), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = +on; fixed[y][x] = 1; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const far = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, far !== 2 && far !== 4); }
  const mid = v < 2 ? [] : v < 7 ? [6, size - 7] : [6, (size - 1) / 2, size - 7]; for (const a of mid) for (const b of mid) { if ((a === 6 && b === 6) || (a === 6 && b === size - 7) || (a === size - 7 && b === 6)) continue; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  const format = mask => { let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const f = (mask << 10 | r) ^ 0x5412, b = i => f >>> i & 1; for (let i = 0; i < 6; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i)); set(8, size - 8, 1); };
  format(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, f >>> i & 1); set(b, a, f >>> i & 1); } }
  let i = 0; for (let right = size - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let s = 0; s < size; s++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) ? s : size - 1 - s; if (!fixed[y][x] && i < words.length * 8) { m[y][x] = words[i >>> 3] >>> (7 - (i & 7)) & 1; i++; } } }
  const RULE = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const mask = k => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && !RULE[k](x, y)) m[y][x] ^= 1; };
  const score = () => { let p = 0, dark = 0; const lines = [...m, ...m[0].map((_, x) => m.map(r => r[x]))].map(r => r.join('')); for (const l of lines) { for (const r of l.match(/0{5,}|1{5,}/g) ?? []) p += r.length - 2; for (const t of ['10111010000', '00001011101']) for (let a = l.indexOf(t); a >= 0; a = l.indexOf(t, a + 1)) p += 40; } for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; for (const r of m) for (const c of r) dark += c; return p + Math.floor(Math.abs(dark / size / size - 0.5) * 20) * 10; };
  let best = 0, low = Infinity; for (let k = 0; k < 8; k++) { mask(k); format(k); const s = score(); if (s < low) { low = s; best = k; } mask(k); } mask(best); format(best);
  return m;
}
export const qrPicture = text => { const m = qr(text); if (!m) return ''; const n = m.length + 8; return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR code to scan with your authenticator app" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#0c1a40" d="${m.map((r, y) => r.map((c, x) => c ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
