// "Inlay your own flower": a slab of white marble with a flower already cut into it. Choose a stone, touch a hollow, and
// the stone is set there; the other half follows, as in Mughal work. Drawn on a canvas, so it can be saved as a picture.
import { arch } from './postcard.js';

export const STONES = [
  { id: 'lapis', name: 'Lapis lazuli', from: 'from Afghanistan', c: '#24408f', dark: '#14245e', lite: '#4f73c4', fleck: '#d9b45c' },
  { id: 'carnelian', name: 'Carnelian', from: 'from Arabia', c: '#b8432a', dark: '#7f2414', lite: '#e07a4a' },
  { id: 'turquoise', name: 'Turquoise', from: 'from Tibet', c: '#3fa7a3', dark: '#1f6f74', lite: '#84d3c6', web: '#4b4a36' },
  { id: 'jade', name: 'Jade', from: 'from Kashgar, in Central Asia', c: '#6c9a68', dark: '#3f6b45', lite: '#a9c89a' },
  { id: 'jasper', name: 'Jasper', from: 'from the Punjab', c: '#7d3b33', dark: '#4c1f1e', lite: '#b56a4f', web: '#3a1716' },
  { id: 'agate', name: 'Agate', from: 'banded in honey and cream', c: '#d49a3e', dark: '#9a6420', lite: '#f1d08c', bands: true },
  { id: 'onyx', name: 'Onyx', from: 'black, for outlines and lettering', c: '#26221f', dark: '#0d0b0a', lite: '#5a524b' },
];

const W = 900, H = 1200, OX = 450, OY = 1010, K = 6.7;
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// a slice of each stone, big enough to cut any piece from
function slice(st, seed) {
  const S = 300, c = mk(S, S), g = c.getContext('2d'), r = rnd(seed); g.fillStyle = st.c; g.fillRect(0, 0, S, S);
  const blot = (n, col, a, lo, hi) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.4 + r() * 0.6); g.beginPath(); g.ellipse(r() * S, r() * S, lo + r() * hi, (lo + r() * hi) * 0.5, r() * 3.1, 0, 7); g.fill(); } g.globalAlpha = 1; };
  if (st.bands) for (let i = 0; i < 26; i++) { g.strokeStyle = i % 3 ? st.lite : st.dark; g.globalAlpha = 0.25 + r() * 0.35; g.lineWidth = 3 + r() * 7; g.beginPath(); for (let x = -10; x <= S + 10; x += 12) g.lineTo(x, i * 12 + Math.sin(x * 0.024 + 1) * 16 + Math.sin(x * 0.06 + i * 0.3) * 3); g.stroke(); }
  g.globalAlpha = 1; blot(60, st.dark, 0.22, 8, 34); blot(60, st.lite, 0.2, 5, 26); blot(140, st.dark, 0.25, 1, 5); blot(120, st.lite, 0.25, 1, 4);
  if (st.web) { g.strokeStyle = st.web; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.25 + r() * 0.4; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); let x = r() * S, y = r() * S, a = r() * 6.3; for (let k = 0; k < 9; k++) { g.lineTo(x, y); a += (r() - 0.5) * 1.6; x += Math.cos(a) * 14; y += Math.sin(a) * 14; } g.stroke(); } }
  if (st.fleck) for (let i = 0; i < 130; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillStyle = st.fleck; g.fillRect(r() * S, r() * S, 1 + r() * 2.4, 1 + r() * 1.8); }
  g.globalAlpha = 1; return c;
}
function marble() {
  const c = mk(W, H), g = c.getContext('2d'), r = rnd(31); const w = g.createLinearGradient(0, 0, W, H); w.addColorStop(0, '#fbf8f2'); w.addColorStop(0.5, '#f3eee5'); w.addColorStop(1, '#ebe4d8'); g.fillStyle = w; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, q = 60 + r() * 170, b = g.createRadialGradient(x, y, 0, x, y, q); const k = r() < 0.5 ? '176,170,164' : '255,255,255'; b.addColorStop(0, `rgba(${k},.13)`); b.addColorStop(1, `rgba(${k},0)`); g.fillStyle = b; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 15; i++) { let x = r() * W, y = r() * H, a = 0.7 + r() * 0.7; for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(136,128,122,${0.05 + r() * 0.13})`; g.lineWidth = 0.6 + r() * 2; g.beginPath(); g.moveTo(x, y); a += (r() - 0.5) * 0.7; x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); g.stroke(); } }
  return c;
}

// ---- the designs, in units of one hundredth of the plant's height; x to the right, up is negative ----
const HEADS = {
  iris: [['a', 'M1.200 1C9 -7 23 -4 23 14C12 15 3 10 1.200 1Z', 1], ['b', 'M2.400 -3C5 -13 16 -17 17 -29C6 -29 1 -15 2.400 -3Z', 1], ['c', 'M0 0C-8.500 -9 -6 -23 0 -31C6 -23 8.500 -9 0 0Z', 0], ['d', 'M0 2.500C-6.500 6 -6 15 0 21C6 15 6.500 6 0 2.500Z', 0]],
  tulip: [['a', 'M2 5C17 3 20 -15 13 -30C10 -22 9.500 -19 8.600 -15C8.500 -8 6 -1 2 5Z', 1], ['b', 'M0 4C-9.500 -4 -8.500 -21 0 -34C8.500 -21 9.500 -4 0 4Z', 0], ['c', 'M0 13C-5 11 -7 8.500 -7.500 5.500C-3 7.500 3 7.500 7.500 5.500C7 8.500 5 11 0 13Z', 0]],
  poppy: [['a', 'M4 2C13 6 27 1 29 -11C17 -15 7 -8 4 2Z', 1], ['b', 'M2.500 -2.500C4 -14 15 -26 25 -24C28 -14 17 -8 2.500 -2.500Z', 1], ['c', 'M0 -4C-9 -12 -9 -26 0 -34C9 -26 9 -12 0 -4Z', 0], ['d', 'M0 4.500A4.200 4.200 0 1 1 .01 4.500Z', 0]],
};
const LEAF1 = 'M2 -1C13 -7 38 -16 45 -45C25 -39 7 -24 2 -1Z', LEAF2 = 'M2 -8C8 -24 25 -36 22 -63C9 -51 2 -31 2 -8Z', LEAF3 = 'M2 -48C8 -53 17 -56 21 -67C10 -67 3 -59 2 -48Z';
export const FLOWERS = [{ name: 'Iris', head: 'iris', side: 'tulip' }, { name: 'Tulip', head: 'tulip', side: 'iris' }, { name: 'Poppy', head: 'poppy', side: 'poppy' }];

// every hollow in the slab: {key, path} for a cut shape, or {key, path, w} for a line; pieces sharing a key are set together
function pieces(f) {
  const out = [], add = (key, d, m, w) => { const p = new Path2D(); p.addPath(typeof d === 'string' ? new Path2D(d) : d, m); out.push({ key, path: p, w }); };
  const base = new DOMMatrix().translateSelf(OX, OY).scaleSelf(K, K), flip = (m, s) => m.scale(s, 1);
  add('frame', arch(0, 0, 760, 320, 1070), new DOMMatrix().translateSelf(70, 65), 17); add('inner', arch(0, 0, 700, 296, 1010), new DOMMatrix().translateSelf(100, 98), 6);
  for (const s of [-1, 1]) { // a little spray in each upper corner
    const m = new DOMMatrix().translateSelf(s < 0 ? 128 : W - 128, 128).scaleSelf(-s, 1).rotateSelf(128).scaleSelf(2.5, 2.5);
    add('corner', 'M0 2C-9 -8 -8 -22 0 -31C8 -22 9 -8 0 2Z', m); for (const q of [-1, 1]) add('corner2', 'M3 3C9 -8 20 -9 27 -5C22 5 12 8 3 3Z', m.scale(q, 1)); }
  add('stem', 'M0 4C.6 -30 -.6 -60 0 -91', base, 2.1 * K);
  for (const s of [-1, 1]) { const m = flip(base, s); add('stem', 'M.4 -30C5 -48 21 -50 28.500 -65', m, 1.5 * K); add('leaf1', LEAF1, m); add('leaf2', LEAF2, m); add('leaf3', LEAF3, m); }
  const head = (kind, m, pre) => { for (const [k, d, sym] of HEADS[kind]) for (const s of sym ? [-1, 1] : [1]) add(pre + k, d, flip(m, s)); };
  for (const s of [-1, 1]) head(f.side, flip(base, s).translate(31, -73).rotate(24).scale(0.56), 's');
  head(f.head, base.translate(0, -97).scale(0.98), 'h');
  return out;
}

let slab = null, slices = null; // made the first time they are needed
export function createInlay(canvas, { onChange, calm }) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext('2d');
  let cut = null, flower = 0, set = pieces(FLOWERS[0]), chosen = {}, drops = [], raf = 0, shine = -1, all = [];
  const sheet = (p, ctx, paint) => { if (p.w) { ctx.lineWidth = p.w; ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = paint; ctx.stroke(p.path); } else { ctx.fillStyle = paint; ctx.fill(p.path); } };
  // a hollow cut in the marble: shaded along its upper left edge, catching the light on its lower right
  const hollow = (c, p) => { c.save(); c.translate(1.6, 1.8); sheet(p, c, '#ffffff'); c.restore(); sheet(p, c, '#a79c8e'); c.save(); if (!p.w) { c.clip(p.path); c.translate(3.4, 4); } else c.translate(1.2, 1.5); sheet(p.w ? { ...p, w: p.w - 2.5 } : p, c, '#d3cabc'); c.restore(); };
  const patterns = {};
  const stone = (c, p, i, st) => {
    const pat = (patterns[st.id] ||= c.createPattern(slices[st.id], 'repeat')); pat.setTransform(new DOMMatrix().translateSelf(i * 67 % 300, i * 131 % 300).rotateSelf(i * 47).scaleSelf(0.8, 0.8));
    sheet(p, c, pat); // then a fine dark joint, and a polish that runs across the piece
    if (p.w) return;
    c.save(); c.clip(p.path); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.22)'; c.translate(2, 2.5); c.stroke(p.path); c.translate(-4, -5); c.strokeStyle = 'rgba(0,0,0,.2)'; c.stroke(p.path); c.restore();
    c.lineWidth = 1.4; c.strokeStyle = 'rgba(40,24,14,.6)'; c.stroke(p.path);
  };
  const stoneOf = (id) => STONES.find((s) => s.id === id);
  function rebuild() { // everything that is not moving, drawn once
    cut ||= mk(W, H); const c = cut.getContext('2d'); c.drawImage(slab, 0, 0);
    set.forEach((p, i) => { hollow(c, p); const id = chosen[p.key]; if (id && !drops.some((d) => d.key === p.key)) stone(c, p, i, stoneOf(id)); });
  }
  function draw(now = performance.now()) {
    raf = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cut, 0, 0); let busy = false;
    for (const d of drops) { const t = Math.min(1, (now - d.t) / 340), e = 1 - Math.pow(1 - t, 3); // each stone comes down on to the slab
      set.forEach((p, i) => { if (p.key !== d.key) return; g.save(); g.globalAlpha = Math.min(1, t * 2.5); if (!p.w) { g.shadowColor = 'rgba(40,24,14,.5)'; g.shadowBlur = 22 * (1 - e); g.shadowOffsetY = 26 * (1 - e); g.translate(0, -30 * (1 - e)); } stone(g, p, i, stoneOf(chosen[p.key])); g.restore(); });
      if (t < 1) busy = true; else d.done = true; }
    if (drops.some((d) => d.done)) { drops = drops.filter((d) => !d.done); rebuild(); }
    if (shine >= 0) { const t = (now - shine) / 1500; if (t < 1) { busy = true; const x = -500 + t * (W + 1000), q = g.createLinearGradient(x - 170, 0, x + 170, 130); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, 'rgba(255,253,240,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); } else shine = -1; }
    if (busy || drops.length) raf = requestAnimationFrame(draw);
  }
  const redraw = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const state = () => { all = [...new Set(set.map((p) => p.key))]; const n = all.filter((k) => chosen[k]).length; onChange({ n, of: all.length, flower: FLOWERS[flower].name }); return n; };
  const keyAt = (x, y) => { // a finger is wider than a stem, so the nearest hollow within reach will do
    for (const reach of [0, 14, 30]) for (let i = set.length - 1; i >= 0; i--) { const p = set[i]; if (!p.w && !reach && g.isPointInPath(p.path, x, y)) return p.key; g.lineWidth = (p.w || 1) + reach * 2; if ((p.w || reach) && g.isPointInStroke(p.path, x, y)) return p.key; }
    return null;
  };
  const place = (key, id) => { const full = state(); chosen[key] = id; if (!calm()) drops.push({ key, t: performance.now() }); rebuild(); const n = state(); if (n === all.length && full < n) shine = performance.now() + 300; redraw(); };
  return {
    get slab() { return cut; },
    open() { if (!slab) { slab = marble(); slices = Object.fromEntries(STONES.map((s, i) => [s.id, slice(s, 11 + i * 7)])); } rebuild(); state(); redraw(); },
    // touch a hollow to set the stone in hand; touch it again with the same stone to take it out
    touch(cx, cy, id) { const r = canvas.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H); g.setTransform(1, 0, 0, 1, 0, 0); const key = keyAt((cx - r.left - (r.width - W * k) / 2) / k, (cy - r.top - (r.height - H * k) / 2) / k); if (!key) return false; if (chosen[key] === id) { delete chosen[key]; drops = drops.filter((d) => d.key !== key); rebuild(); state(); redraw(); return true; } place(key, id); return true; },
    next() { flower = (flower + 1) % FLOWERS.length; set = pieces(FLOWERS[flower]); chosen = {}; drops = []; shine = -1; rebuild(); state(); redraw(); },
    clear() { chosen = {}; drops = []; shine = -1; rebuild(); state(); redraw(); },
    // a pleasing choice for the hollows still empty
    finish() { const rest = { frame: 'onyx', inner: 'carnelian', corner: 'lapis', corner2: 'jade', stem: 'jade', leaf1: 'jade', leaf2: 'turquoise', leaf3: 'jade', ha: ['lapis', 'carnelian', 'carnelian'][flower], hb: ['turquoise', 'agate', 'jasper'][flower], hc: ['lapis', 'jade', 'carnelian'][flower], hd: 'agate', sa: ['carnelian', 'lapis', 'agate'][flower], sb: ['agate', 'turquoise', 'carnelian'][flower], sc: ['jade', 'lapis', 'agate'][flower], sd: ['agate', 'agate', 'onyx'][flower] };
      const left = all.filter((k) => !chosen[k]); left.forEach((k, i) => { chosen[k] = rest[k]; if (!calm()) drops.push({ key: k, t: performance.now() + i * 110 }); }); rebuild(); state(); shine = performance.now() + left.length * 110 + 500; redraw(); },
    async picture(foot) { // the slab in a sandstone surround, with a line of lettering underneath
      await Promise.all([document.fonts.load('600 60px Cormorant'), document.fonts.load('500 34px Cormorant')]).catch(() => {});
      drops = []; rebuild(); const c = mk(1000, 1460), q = c.getContext('2d'); q.fillStyle = '#8f3f28'; q.fillRect(0, 0, 1000, 1460); const r = rnd(5); for (let i = 0; i < 5000; i++) { q.fillStyle = r() < 0.5 ? 'rgba(60,18,8,.16)' : 'rgba(255,190,150,.10)'; q.fillRect(r() * 1000, r() * 1460, 1 + r() * 4, 1 + r() * 3); }
      q.lineWidth = 3; q.strokeStyle = '#e6c574'; q.strokeRect(24, 24, 952, 1412); q.shadowColor = 'rgba(30,8,2,.6)'; q.shadowBlur = 26; q.shadowOffsetY = 6; q.drawImage(cut, 50, 50); q.shadowColor = 'transparent'; q.lineWidth = 5; q.strokeStyle = '#f6ecd8'; q.strokeRect(50, 50, W, H);
      q.textAlign = 'center'; q.fillStyle = '#fdf6ea'; q.font = '600 78px Cormorant, Georgia, serif'; q.fillText('My Mughal flower', 500, 1328); q.fillStyle = '#eccf96'; q.font = '500 40px Cormorant, Georgia, serif'; q.fillText(`${FLOWERS[flower].name}, in ${[...new Set(Object.values(chosen))].slice(0, 3).map((id) => stoneOf(id).name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1') || 'white marble'}`, 500, 1380); q.fillStyle = 'rgba(253,246,234,.7)'; q.font = '500 23px system-ui, sans-serif'; q.fillText(foot, 500, 1418);
      return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
    },
  };
}
