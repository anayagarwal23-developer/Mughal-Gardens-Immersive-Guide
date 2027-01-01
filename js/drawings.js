import { WALL_IN, bedRects, QF } from './garden.js';

const flat = (n) => +n.toFixed(2);

// The garden's plan, painted the way Mughal artists drew one: the ground from above, the buildings and trees standing up in it.
// Every tree is where it stands in the garden (trees comes from garden.js). North (the tomb) is at the top; the SVG's y is the garden's z.
// With mini set it is the small live map shown while walking: no numbers, labels or painting, just the garden and the visitor.
export function planSVG(places, mini = false, trees = []) {
  const W = WALL_IN, k = mini ? 1.9 : 1;
  const r = (x0, x1, z0, z1, cls) => `<rect class="${cls}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}"/>`;
  // you are here: a dot with a cone showing which way you face (moved by app.js)
  const me = `<g class="me" style="display:none"><path class="cone" d="M0 0 L${-7 * k} ${-14 * k} A${15.6 * k} ${15.6 * k} 0 0 1 ${7 * k} ${-14 * k} Z"/><circle r="${3.4 * k}"/></g>`;
  if (mini) {
    let s = `<svg viewBox="${W.x0 - 4} ${W.z0 - 4} ${W.x1 - W.x0 + 8} ${W.z1 - W.z0 + 20}" aria-hidden="true">`;
    s += r(W.x0 - 1.6, W.x1 + 1.6, W.z0 - 1.6, W.z1 + 1.6, 'wall') + r(W.x0, W.x1, W.z0, W.z1, 'pave');
    for (const [x0, x1, z0, z1] of bedRects()) s += `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="#7d9a4f" stroke="#f3ecdf" stroke-width="0.4"/>`;
    s += r(-1.2, 1.2, -52, W.z1 - 2, 'water') + r(W.x0 + 2, W.x1 - 2, -1.2, 1.2, 'water') + r(-7.6, 7.6, -7.6, 7.6, 'rim') + r(-7, 7, -7, 7, 'water');
    for (const [qx, qz] of QF) s += `<circle class="water" cx="${qx}" cy="${qz}" r="2.4" stroke="#f3ecdf" stroke-width="0.4"/>`;
    s += r(-32, 32, W.z0, -58, 'terrace') + r(-5, 5, -58, -52, 'rim') + r(-11, 11, -86, -64, 'tomb') + `<circle cx="0" cy="-75" r="7.3" class="dome"/>`;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) s += `<circle cx="${sx * 8.4}" cy="${-75 + sz * 8.4}" r="1.9" class="dome"/>`;
    s += r(-11, 11, W.z1 - 3.4, W.z1 + 6.6, 'gate') + r(-3.5, 3.5, W.z1 - 3.4, W.z1 + 6.6, 'pave');
    for (const x of [W.x0 - 0.8, W.x1 + 0.8]) for (const z of [W.z0 - 0.8, W.z1 + 0.8]) s += `<circle cx="${x}" cy="${z}" r="3.2" class="wall"/>`;
    for (const t of trees) s += `<circle cx="${flat(t.x)}" cy="${flat(t.z)}" r="${t.id === 'cypress' ? 1.1 : flat(t.r * 0.8)}" class="tree"/>`;
    return s + me + '</svg>';
  }

  const RED = '#a8482c', DEEP = '#7c2f1b', MARBLE = '#fbf6ec', LINE = '#c8b28c';
  const box = (x0, x1, z0, z1, fill, more = '') => `<rect x="${flat(x0)}" y="${flat(z0)}" width="${flat(x1 - x0)}" height="${flat(z1 - z0)}" fill="${fill}" ${more}/>`;
  const X0 = W.x0 - 8, X1 = W.x1 + 8, Z0 = W.z0 - 13, Z1 = W.z1 + 19;
  const star = (x, y, q, fill) => `<g transform="translate(${x} ${y})" fill="${fill}"><rect x="${-q}" y="${-q}" width="${q * 2}" height="${q * 2}"/><rect x="${-q}" y="${-q}" width="${q * 2}" height="${q * 2}" transform="rotate(45)"/></g>`;
  // a pointed arch standing on y, w wide and h high
  const arch = (x, y, w, h, fill, more = '') => { const a = w / 2, sp = y - h * 0.55; return `<path d="M${flat(x - a)} ${flat(y)}V${flat(sp)}C${flat(x - a)} ${flat(y - h * 0.8)} ${flat(x - a * 0.4)} ${flat(y - h * 0.9)} ${flat(x)} ${flat(y - h)}C${flat(x + a * 0.4)} ${flat(y - h * 0.9)} ${flat(x + a)} ${flat(y - h * 0.8)} ${flat(x + a)} ${flat(sp)}V${flat(y)}Z" fill="${fill}" ${more}/>`; };
  // an onion dome standing on y, with its gilded finial
  const dome = (x, y, w) => { const a = w / 2, h = w * 0.92; return `<path d="M${flat(x - a * 0.86)} ${flat(y)}C${flat(x - a * 1.3)} ${flat(y - h * 0.45)} ${flat(x - a * 0.7)} ${flat(y - h * 0.82)} ${flat(x)} ${flat(y - h)}C${flat(x + a * 0.7)} ${flat(y - h * 0.82)} ${flat(x + a * 1.3)} ${flat(y - h * 0.45)} ${flat(x + a * 0.86)} ${flat(y)}Z" fill="url(#pl-dome)" stroke="${LINE}" stroke-width="${flat(Math.min(0.35, w * 0.03))}"/><path d="M${flat(x)} ${flat(y - h + w * 0.02)}v${flat(-w * 0.2)}" stroke="#c8932e" stroke-width="${flat(w * 0.05)}" stroke-linecap="round"/>`; };
  const chhatri = (x, y, w) => `<path d="M${flat(x - w * 0.4)} ${y}v${flat(-w * 0.6)}M${flat(x + w * 0.4)} ${y}v${flat(-w * 0.6)}M${x} ${y}v${flat(-w * 0.6)}" stroke="${RED}" stroke-width="${flat(w * 0.12)}"/>${box(x - w * 0.6, x + w * 0.6, y - w * 0.72, y - w * 0.56, MARBLE)}${dome(x, y - w * 0.7, w * 0.9)}`;
  const teeth = (x0, x1, y, n, q) => { let d = ''; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; d += `M${flat(x - q)} ${y}v${flat(-q * 1.2)}l${q} ${flat(-q)}l${q} ${q}v${flat(q * 1.2)}Z`; } return `<path d="${d}" fill="${RED}"/>`; };

  let s = `<svg viewBox="${X0} ${Z0} ${X1 - X0} ${Z1 - Z0}" role="img" aria-label="Plan of the garden"><defs>` +
    `<pattern id="pl-tile" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#d99a74"/>${star(2, 2, 0.95, '#e2ab86')}</pattern>` +
    `<pattern id="pl-terr" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#b85a3a"/>${star(2, 2, 0.95, '#c56f4d')}</pattern>` +
    `<pattern id="pl-grass" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#6f9347"/><path d="M.5 1.3l.3-.8M.8 1.3l.4-.7M2.1 2.900l.3-.8M2.4 2.900l.4-.7" stroke="#55793a" stroke-width=".22" stroke-linecap="round"/></pattern>` +
    `<linearGradient id="pl-dome" x1="0" x2="1"><stop offset="0" stop-color="#fffdf7"/><stop offset=".55" stop-color="#f6eddc"/><stop offset="1" stop-color="#d8c7a8"/></linearGradient>` +
    `<linearGradient id="pl-red" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#bb5939"/><stop offset="1" stop-color="#96402a"/></linearGradient>` +
    `<radialGradient id="pl-leaf" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#7fa24c"/><stop offset=".6" stop-color="#4b7532"/><stop offset="1" stop-color="#33562a"/></radialGradient>` +
    `<radialGradient id="pl-gold" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#efb04c"/><stop offset=".6" stop-color="#cf7a2b"/><stop offset="1" stop-color="#9c4d1d"/></radialGradient>` +
    `<symbol id="pl-cyp" viewBox="-2 -8 4 8.4" overflow="visible"><path d="M0 0v-1.4" stroke="#5c3d26" stroke-width=".5"/><path d="M0 -8C.9 -5.8 1.5 -3.6 1.25 -2C1.05 -.9 .5 -.6 0 -.6S-1.05 -.9 -1.25 -2C-1.5 -3.6 -.9 -5.8 0 -8Z" fill="#2c5029"/><path d="M-.15 -7.200C-.8 -5.4 -1.1 -3.4 -.8 -1.7" stroke="#6c9148" stroke-width=".35" fill="none" stroke-linecap="round"/></symbol></defs>`;
  // the page: warm paper, ruled in gold, blue and red like a leaf from an album
  s += box(X0, X1, Z0, Z1, '#f6e8cb') + [[0.7, 1, '#d9b463'], [1.7, 0.55, '#1d3557'], [2.5, 0.35, '#a5402a']].map(([d, w, c]) => box(X0 + d, X1 - d, Z0 + d, Z1 - d, 'none', `stroke="${c}" stroke-width="${w}"`)).join('');
  // the wall, paving and beds
  s += box(W.x0 - 1.8, W.x1 + 1.8, W.z0 - 1.8, W.z1 + 1.8, RED) + box(W.x0 - 0.5, W.x1 + 0.5, W.z0 - 0.5, W.z1 + 0.5, MARBLE) + box(W.x0, W.x1, W.z0, W.z1, 'url(#pl-tile)');
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bloom = ['#c8243a', '#f2a3b3', '#fffaf0', '#f0b52e', '#7a4fb4', '#d9542e'];
  for (const [x0, x1, z0, z1] of bedRects()) {
    s += box(x0, x1, z0, z1, 'url(#pl-grass)', `stroke="${MARBLE}" stroke-width=".7"`);
    const dots = bloom.map(() => ''), dot = (x, y) => { dots[Math.floor(rnd() * 6)] += `M${flat(x)} ${flat(y)}h0`; };
    for (let x = x0 + 1.3; x < x1 - 0.8; x += 1.25) { dot(x, z0 + 1.2); dot(x, z1 - 1.2); }
    for (let z = z0 + 2.4; z < z1 - 1.8; z += 1.25) { dot(x0 + 1.2, z); dot(x1 - 1.2, z); }
    s += dots.map((d, i) => d && `<path d="${d}" stroke="${bloom[i]}" stroke-width=".95" stroke-linecap="round"/>`).join('');
  }
  // the water, with light running down it
  const wet = '#3f86a3', flow = (d, w) => `<path class="flow" d="${d}" stroke-width="${w}"/>`;
  s += box(-1.8, 1.8, -52, W.z1 - 2, MARBLE) + box(W.x0 + 1.5, W.x1 - 1.5, -1.8, 1.8, MARBLE) + box(-1.2, 1.2, -52, W.z1 - 2.5, wet) + box(W.x0 + 2, W.x1 - 2, -1.2, 1.2, wet);
  s += flow(`M-.4 -52V${W.z1 - 3}`, 0.3) + flow(`M.45 -50V${W.z1 - 3}`, 0.22) + flow(`M0 -.4H${W.x1 - 3}M0 -.4H${W.x0 + 3}`, 0.3) + flow(`M2 .45H${W.x1 - 3}M-2 .45H${W.x0 + 3}`, 0.22);
  s += box(-8.8, 8.8, -8.8, 8.8, MARBLE) + box(-7.4, 7.4, -7.4, 7.4, wet, `stroke="${RED}" stroke-width=".35"`);
  for (const q of [6.2, 5]) s += `<rect class="flow" x="${-q}" y="${-q}" width="${q * 2}" height="${q * 2}" stroke-width=".28"/>`;
  const lotus = (x, y, q) => { let l = ''; for (let i = 0; i < 8; i++) l += `<ellipse cy="${flat(-q * 0.62)}" rx="${flat(q * 0.24)}" ry="${flat(q * 0.42)}" transform="rotate(${i * 45})"/>`; return `<g transform="translate(${x} ${y})" fill="#f6c9c4" stroke="#c9796f" stroke-width="${flat(q * 0.06)}">${l}<circle r="${flat(q * 0.26)}" fill="#e3b04b"/></g>`; };
  s += lotus(0, 0, 3.6);
  for (const [qx, qz] of QF) { const oct = (q) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return `${flat(qx + Math.cos(a) * q)},${flat(qz + Math.sin(a) * q)}`; }).join(' ');
    s += `<polygon points="${oct(4.5)}" fill="${MARBLE}"/><polygon points="${oct(3.5)}" fill="${wet}" stroke="${RED}" stroke-width=".25"/>${lotus(qx, qz, 1.9)}`; }
  // the terrace, its arcade and the steps
  s += box(-32, 32, W.z0, -62.5, 'url(#pl-terr)') + box(-32, 32, W.z0, -62.5, 'none', `stroke="${MARBLE}" stroke-width=".6"`) + box(-32, 32, -62.5, -57.5, 'url(#pl-red)') + box(-32, 32, -63, -62.3, MARBLE);
  for (let i = 0; i < 8; i++) for (const m of [-1, 1]) s += arch(m * (7.4 + i * 3.3), -58, 2.2, 3.7, DEEP, `stroke="${MARBLE}" stroke-width=".35"`);
  for (let i = 0; i < 7; i++) s += box(-5, 5, -62.5 + i * 1.5, -61 + i * 1.5, i % 2 ? '#fffaf0' : '#dfd0b4');
  s += box(-5.8, -5, -62.5, -52, RED) + box(5, 5.8, -62.5, -52, RED);

  // what stands up, painted from the back to the front
  const up = [];
  const inWall = trees.filter((t) => t.x > W.x0 && t.x < W.x1 && t.z > W.z0 && t.z < W.z1);
  for (const t of inWall) {
    const x = flat(t.x), z = flat(t.z), q = flat(t.r);
    if (t.id === 'cypress') { up.push([t.z, `<ellipse cx="${flat(x + 0.7)}" cy="${z}" rx="1.5" ry=".5" fill="#23160f" opacity=".22"/><use href="#pl-cyp" x="${flat(x - 1.7)}" y="${flat(z - 6.8)}" width="3.4" height="7.14"/>`]); continue; }
    const big = t.id === 'chinar', R = big ? Math.min(q, 5.2) : q * 0.86, cy = flat(z - R * 1.15), fill = big ? 'url(#pl-gold)' : 'url(#pl-leaf)';
    let g = `<ellipse cx="${flat(x + R * 0.3)}" cy="${z}" rx="${flat(R)}" ry="${flat(R * 0.3)}" fill="#23160f" opacity=".2"/><path d="M${x} ${z}V${cy}" stroke="#5c3d26" stroke-width="${flat(R * 0.22)}"/>`;
    for (const [dx, dy, m] of [[-0.52, 0.2, 0.56], [0.52, 0.2, 0.56], [0, -0.3, 0.72]]) g += `<circle cx="${flat(x + dx * R)}" cy="${flat(cy + dy * R)}" r="${flat(m * R)}" fill="${fill}"/>`;
    const fruit = { orange: '#f39a2b', mango: '#f2c84a', pomegranate: '#cf3328' }[t.id];
    if (fruit) { let d = ''; for (let i = 0; i < 7; i++) { const a = i * 2.4 + x, m = R * (0.2 + 0.1 * i); d += `M${flat(x + Math.cos(a) * m)} ${flat(cy + Math.sin(a) * m * 0.75)}h0`; } g += `<path d="${d}" stroke="${fruit}" stroke-width="${flat(R * 0.25)}" stroke-linecap="round"/>`; }
    up.push([t.z, g]);
  }
  // the tomb: red sandstone and marble, with its great dome and four chhatris
  { const y = -65; let g = `<ellipse cx="2" cy="${y}" rx="14" ry="1.3" fill="#23160f" opacity=".25"/>`;
    for (const m of [-1, 1]) g += chhatri(m * 8.2, y - 11, 3.6);
    g += box(-6, 6, y - 13.5, y - 10, MARBLE, `stroke="${LINE}" stroke-width=".2"`) + dome(0, y - 13.3, 11.5);
    g += box(-11.5, 11.5, y - 11, y, 'url(#pl-red)') + box(-11.9, 11.9, y - 11.7, y - 10.9, MARBLE) + box(-12, 12, y - 0.8, y, MARBLE);
    g += box(-4.3, 4.3, y - 13, y, 'url(#pl-red)', `stroke="${MARBLE}" stroke-width=".45"`) + arch(0, y, 5.8, 10.5, MARBLE) + arch(0, y, 4.7, 9.3, '#4a1f14') + arch(0, y, 2.2, 4.6, '#f0bf6a');
    for (const m of [-1, 1]) for (const [dy, h] of [[0.8, 4], [5.7, 4]]) g += arch(m * 7.9, y - dy, 3.4, h, DEEP, `stroke="${MARBLE}" stroke-width=".4"`);
    up.push([y, g]); }
  // corner towers
  for (const x of [W.x0 - 0.8, W.x1 + 0.8]) for (const z of [W.z0 + 1, W.z1 + 2]) up.push([z, box(x - 2.4, x + 2.4, z - 5, z, 'url(#pl-red)', `stroke="${MARBLE}" stroke-width=".25"`) + arch(x, z - 0.5, 1.9, 3.4, DEEP, `stroke="${MARBLE}" stroke-width=".25"`) + box(x - 2.8, x + 2.8, z - 5.5, z - 4.9, MARBLE) + chhatri(x, z - 5.4, 3.4)]);
  // the gateway
  { const y = W.z1 + 6.6; let g = '';
    for (const m of [-1, 1]) g += chhatri(m * 9, y - 8.5, 2.9) + chhatri(m * 3.2, y - 12, 2.2);
    g += teeth(-11, 11, y - 8.5, 14, 0.5) + box(-11, 11, y - 8.6, y, 'url(#pl-red)') + box(-11.3, 11.3, y - 9.1, y - 8.5, MARBLE) + box(-4.6, 4.6, y - 12, y, 'url(#pl-red)', `stroke="${MARBLE}" stroke-width=".45"`);
    g += arch(0, y, 6.2, 9.8, MARBLE) + arch(0, y, 5, 8.6, '#4a1f14') + arch(0, y, 2.6, 5, '#f0bf6a');
    for (const m of [-1, 1]) g += arch(m * 7.9, y - 1, 3.2, 5.8, DEEP, `stroke="${MARBLE}" stroke-width=".4"`);
    up.push([y, g]); }
  s += up.sort((a, b) => a[0] - b[0]).map((u) => u[1]).join('');

  // the two elephants waiting outside
  for (const m of [-1, 1]) s += `<g transform="translate(${m * 30} ${W.z1 + 9.4}) scale(${m * -1.15} 1.15)"><ellipse cx=".5" cy="0" rx="5.6" ry=".7" fill="#23160f" opacity=".2"/><path d="M-4.4 0V-3.400C-5 -5.200 -4 -7 -1.800 -7.200C.4 -7.400 1.600 -7 2.600 -7.200C3.600 -8.300 5.700 -7.900 5.900 -6C6.100 -4.400 6.200 -3 6 -1.700C5.900 -.9 6.700 -.7 7 -1.200L7.500 -.8C6.900 .2 5 .2 5 -1.500C5 -2.600 4.900 -3.200 4.600 -3.700C4 -3.300 3.400 -3.200 2.900 -3.300V0H1.200V-2.500H-2.600V0Z" fill="#7d6f66" stroke="#4a3f38" stroke-width=".25"/><path d="M3.100 -6.900C2 -6.200 2 -4.400 2.900 -3.700C3.700 -4.400 4.100 -5.800 3.900 -6.700Z" fill="#94857a" stroke="#4a3f38" stroke-width=".2"/><path d="M5.200 -3.900C6 -3.300 6.900 -3.300 7.600 -3.900" stroke="#fbf6ec" stroke-width=".5" fill="none" stroke-linecap="round"/><circle cx="4.900" cy="-5.700" r=".25" fill="#1a1210"/><path d="M-3.300 -7H1.400V-3H-3.300Z" fill="#9c2126" stroke="#d9a336" stroke-width=".45"/><path d="M-3 -7.200H1V-8.500H-3ZM-2.800 -8.500V-11M.8 -8.500V-11" fill="#b8322e" stroke="#c8932e" stroke-width=".35"/><path d="M-3.400 -10.900C-2.600 -13 .6 -13 1.400 -10.900Z" fill="#9c2126" stroke="#d9a336" stroke-width=".4"/></g>`;
  // the red canopy on the terrace
  s += '<g transform="translate(24 -69.500)"><path d="M-5.200 6V-1M5.200 6V-1" stroke="#c8932e" stroke-width=".6"/><path d="M-5.600 -.5L-3.500 -4H3.500L5.600 -.5Z" fill="#9c2126" stroke="#e6b64a" stroke-width=".5"/><path d="M-5.600 -.5A1.400 1.500 0 0 0 -2.800 -.5A1.400 1.500 0 0 0 0 -.5A1.400 1.500 0 0 0 2.800 -.5A1.400 1.500 0 0 0 5.600 -.5Z" fill="#17443f" stroke="#e6b64a" stroke-width=".4"/></g>';
  s += me; // under the numbered pins, so it never covers one
  s += `<g class="compass" transform="translate(${W.x1 - 6} ${W.z1 + 9.5})"><circle r="4.6" fill="#fbf3e1" stroke="#d9b463" stroke-width=".5"/>${star(0, 0, 1.9, '#d9b463')}<path d="M0 -8.2 L1.5 -1 L0 .4 L-1.5 -1 Z"/><text x="-8" y="1.8">N</text></g>`;
  s += `<text class="lbl" x="0" y="${W.z1 + 13}">Entrance</text>`;
  places.forEach((p, i) => {
    s += `<g class="hot" data-place="${p.id}" transform="translate(${p.plan[0]} ${p.plan[1]})"><circle r="6.5" class="halo"/><circle r="4.2"/><text y="1.6">${i + 1}</text></g>`;
  });
  return s + '</svg>';
}

// ---------- the plants, painted as the flower studies in Mughal albums are: whole plants, fine outlines, on plain paper ----------
// Each is drawn on a 100 by 130 page. EYE is the square of it that the small picture on an information card shows.
const INK = '#4a3a1c';
const G1 = '#5f8a3c', G2 = '#87ad55', G3 = '#3c6230';
const at = (x, y, rot, k, inner) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">${inner}</g>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
// a leaf growing from (0, 0) along +x: two tones, a pale midrib and side veins
function blade(x, y, rot, len, wid, a = G1, b = G2, veins = 4) {
  const w = wid / 2; let v = '';
  for (let i = 1; i <= veins; i++) { const q = len * (0.12 + 0.68 * i / (veins + 1)), h = w * 0.62 * Math.sin(Math.PI * Math.min(0.95, q / len + 0.12)); v += `M${flat(q)} 0L${flat(q + len * 0.09)} ${flat(-h)}M${flat(q)} 0L${flat(q + len * 0.09)} ${flat(h)}`; }
  return at(x, y, rot, 1, path(`M0 0C${len * 0.25} ${-w * 1.35} ${len * 0.7} ${-w * 1.15} ${len} 0L0 0Z`, b) + path(`M0 0C${len * 0.25} ${w * 1.35} ${len * 0.7} ${w * 1.15} ${len} 0L0 0Z`, a) +
    line(v, '#dfe6b4', 0.3, 'opacity=".55"') + line(`M0 0H${len * 0.95}`, '#dfe6b4', 0.5) + line(`M0 0C${len * 0.25} ${-w * 1.35} ${len * 0.7} ${-w * 1.15} ${len} 0C${len * 0.7} ${w * 1.15} ${len * 0.25} ${w * 1.35} 0 0`, INK, 0.35, 'opacity=".55"'));
}
// a long strap of a leaf from (x, y) to a tip, bending by way of a point
const strap = (x, y, bx, by, tx, ty, w, a = G1, b = G2) => path(`M${x - w / 2} ${y}Q${bx - w / 2} ${by} ${tx} ${ty}Q${bx + w / 2} ${by} ${x + w / 2} ${y}Z`, a, `stroke="${INK}" stroke-width=".35" stroke-opacity=".6"`) + line(`M${x} ${y}Q${bx} ${by} ${tx} ${ty}`, b, w * 0.24);
let uid = 0;
const glow = (stops, cx = 0.5, cy = 1, r = 1) => { const id = `fl${uid++}`; return [`url(#${id})`, `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`]; };
const spin = (n, inner, from = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${flat(from + i * 360 / n)})">${typeof inner === 'function' ? inner(i) : inner}</g>`).join('');
const ground = `<path d="M22 124C34 119 66 119 78 124C66 127.5 34 127.5 22 124Z" fill="#a9b877" opacity=".55"/><path d="M28 124l-1.5 -4M31 124l.5 -5M69 124l1 -5M73 124l2 -4M37 124.500l-.8 -3.500M63 124.500l1 -3.5" stroke="#7d9650" stroke-width=".7" stroke-linecap="round"/>`;
const rag = (len, w, n) => { // half of a saw-edged rose leaflet outline
  let d = ''; for (let i = 1; i <= n; i++) { const t = i / n, q = t * len, h = Math.sin(Math.PI * Math.pow(t, 0.8)) * w; d += `L${flat(q - len / n * 0.15)} ${flat(-h - 0.5 * (1 - t))}L${flat(q)} ${flat(-h * 0.93)}`; } return d; };

const ART = {
  rose: () => {
    const [f, d] = glow(['#8e1230', '#cf2c4c', '#ee7f92'], 0.5, 0.95, 0.95), [f2, d2] = glow(['#a5173a', '#e0506b', '#f6a3ae'], 0.5, 0.95, 0.95);
    const pet = (fill) => path('M0 1C-7 -2 -9.5 -10 -5.5 -14C-3 -16 -1.5 -14.5 0 -15.200C1.5 -14.5 3 -16 5.5 -14C9.5 -10 7 -2 0 1Z', fill, 'stroke="#7d0f2a" stroke-width=".35"');
    const head = spin(6, pet(f2)) + at(0, 0, 30, 0.76, spin(5, pet(f))) + at(0, 0, 8, 0.52, spin(5, pet(f2))) + at(0, 0, 40, 0.3, spin(4, pet(f))) + '<circle r="1.7" fill="#e9b440"/><circle r=".8" fill="#a9661c"/>';
    const one = `M0 0${rag(11, 4.2, 7)}L11 0Z`, leaflet = `<g>${path(one, G2)}<g transform="scale(1 -1)">${path(one, G1)}</g>${line('M0 0H10.300M3 0l2 -2.400M3 0l2 2.400M6 0l1.8 -2M6 0l1.8 2', '#dfe6b4', 0.4)}</g>`;
    const spray = line('M0 0H15', G3, 0.9) + at(14, 0, 0, 1, leaflet) + at(10, 0, -48, 0.86, leaflet) + at(10, 0, 48, 0.86, leaflet) + at(4.5, 0, -54, 0.7, leaflet) + at(4.5, 0, 54, 0.7, leaflet);
    const bud = path('M0 0C-5 -3 -4.5 -10 0 -14C4.5 -10 5 -3 0 0Z', f, 'stroke="#7d0f2a" stroke-width=".35"') + path('M0 -14C-1 -9 1 -6 2.6 -3', 'none', 'stroke="#f6a3ae" stroke-width=".6"') + path('M-3.8 -1C-4.5 -5 -3.5 -8 -3 -10C-1.8 -7 -1 -5 0 -3C1 -5 1.8 -7 3 -10C3.5 -8 4.5 -5 3.8 -1C2 1.5 -2 1.5 -3.8 -1Z', G1, `stroke="${INK}" stroke-width=".3"`);
    return ground + d + d2 + line('M50 124C49 104 52 84 50 46', G3, 1.9) + line('M50 100C42 90 32 86 27 72', G3, 1.4) + line('M51 86C60 78 68 74 73 60', G3, 1.4) + line('M50 112l3 -2M49.5 94l-3 -2M51 74l3 -2M38 88l-1 -3', '#8c4a34', 0.8) +
      at(50, 108, 16, 0.95, spray) + at(50, 110, 168, 0.9, spray) + at(51, 72, 200, 0.84, spray) + at(62, 77, 14, 0.76, spray) + at(33, 84, 190, 0.62, spray) + at(50, 40, 0, 1.25, head) + at(26, 72, -14, 1.05, bud) + at(74, 58, 12, 0.72, head);
  },
  tulip: () => {
    const [f, d] = glow(['#f3c34a', '#e2562c', '#bf2a20'], 0.5, 1.05, 0.9), [f2, d2] = glow(['#e9a93a', '#c93a22', '#96201b'], 0.5, 1.05, 0.9);
    const head = path('M0 0C-12 -1 -15 -13 -12 -27C-8 -23 -5 -17 -3 -9Z', f2, 'stroke="#7e1a14" stroke-width=".35"') + path('M0 0C12 -1 15 -13 12 -27C8 -23 5 -17 3 -9Z', f2, 'stroke="#7e1a14" stroke-width=".35"') + path('M0 0C-9 -7 -9 -20 -5 -26C-2 -22 2 -22 5 -26C9 -20 9 -7 0 0Z', f2) +
      path('M0 1C-9 -1 -9 -18 0 -31C9 -18 9 -1 0 1Z', f, 'stroke="#7e1a14" stroke-width=".35"') + line('M0 -2V-26M-2.5 -3C-4.5 -10 -3.5 -18 -1.5 -23M2.5 -3C4.5 -10 3.5 -18 1.5 -23', '#f7cf74', 0.4, 'opacity=".75"');
    const bud = path('M0 0C-6 -2 -6 -14 0 -21C6 -14 6 -2 0 0Z', f, 'stroke="#7e1a14" stroke-width=".35"') + line('M0 -1C-2.5 -8 -1 -14 0 -19', '#7e1a14', 0.4);
    return ground + d + d2 + strap(52, 124, 84, 104, 90, 62, 8, G3, G1) + line('M50 124C52 100 47 76 50 48', G1, 2.2) + line('M48 122C38 104 28 96 27 72', G1, 1.7) + line('M53 122C64 106 70 98 72 80', G1, 1.7) +
      strap(48, 124, 18, 108, 10, 74, 9) + strap(51, 124, 60, 96, 66, 60, 7.5) + strap(46, 124, 36, 100, 38, 74, 6.5, G3, G1) + at(50, 48, 0, 1.18, head) + at(27, 73, -14, 0.84, head) + at(72, 81, 12, 0.92, bud);
  },
  narcissus: () => {
    const [f, d] = glow(['#e6dcae', '#fffdf4', '#ffffff'], 0.5, 1, 0.9), [c, d2] = glow(['#b8560f', '#f0a521', '#fbd455'], 0.5, 0.5, 0.6);
    const pet = path('M0 0C-5.5 -3 -6 -10.5 0 -14.500C6 -10.5 5.5 -3 0 0Z', f, 'stroke="#a89662" stroke-width=".4"') + line('M0 -5V-12', '#d9cfa4', 0.4);
    const head = spin(6, pet) + `<circle r="4.4" fill="${c}" stroke="#a5570f" stroke-width=".4"/>${spin(9, '<circle cy="-4.2" r=".9" fill="#f7c53d" stroke="#a5570f" stroke-width=".2"/>')}<circle r="1.2" fill="#7a5a14"/>`;
    const bud = path('M0 0C-3.5 -2 -3.5 -9 0 -13C3.5 -9 3.5 -2 0 0Z', f, 'stroke="#a89662" stroke-width=".4"') + path('M-2.2 0C-2.2 -3 -1 -4 0 -4S2.2 -3 2.2 0Z', G2);
    return ground + d + d2 + strap(56, 124, 84, 96, 80, 52, 6, G3, G1) + strap(44, 124, 14, 100, 20, 48, 6, G3, G1) + line('M50 124C51 100 49 80 50 58', G1, 2.2) + line('M50 60C46 50 38 48 31 43M50 60C54 50 62 48 69 45M50 62C50 50 50 40 50 28M50 62C40 60 30 62 24 66M50 62C60 61 68 64 74 70', G1, 1.2) +
      path('M50 66C44 62 43 55 45 50C49 54 52 60 50 66Z', '#c9b98a', `stroke="${INK}" stroke-width=".3"`) + strap(47, 124, 34, 96, 34, 72, 5.5) + strap(54, 124, 64, 100, 66, 78, 5.5) + at(24, 67, -72, 0.9, bud) + at(74, 71, 74, 0.9, bud) + at(31, 42, -16, 0.94, head) + at(69, 44, 14, 0.94, head) + at(50, 27, 0, 1.1, head);
  },
  iris: () => {
    const [f, d] = glow(['#f6e6a0', '#8f74cf', '#5a3a9e'], 0.5, 0, 0.95), [s, d2] = glow(['#6e4bb4', '#a58ddd', '#cbb9ee'], 0.5, 1, 1);
    const fall = path('M0 0C-4 4 -9 10 -7 19C-5 24 5 24 7 19C9 10 4 4 0 0Z', f, 'stroke="#3f2676" stroke-width=".4"') + line('M0 6V19M-1.5 8C-3 12 -4 15 -4 18M1.5 8C3 12 4 15 4 18', '#3f2676', 0.35, 'opacity=".6"') + line('M0 1V9', '#f3c33a', 1.7);
    const std = path('M0 0C-7 -5 -8 -17 -2 -23C0 -25 1 -24 2 -23C8 -17 7 -5 0 0Z', s, 'stroke="#3f2676" stroke-width=".4"') + line('M0 -2C-1 -10 -1 -15 0 -21M-2 -4C-4 -10 -4 -15 -2 -19M2 -4C4 -10 4 -15 2 -19', '#5a3a9e', 0.35, 'opacity=".55"');
    const head = at(0, 0, 0, 0.9, std) + at(0, 0, 62, 1, fall) + at(0, 0, -62, 1, fall) + at(0, 0, -30, 0.92, std) + at(0, 0, 30, 0.92, std) + at(0, 0, 0, 1, fall) + path('M-3 0C-3 -4 3 -4 3 0C3 3 -3 3 -3 0Z', '#b9a3e6', 'stroke="#3f2676" stroke-width=".3"');
    const bud = path('M0 0C-4 -4 -4 -13 0 -20C4 -13 4 -4 0 0Z', s, 'stroke="#3f2676" stroke-width=".4"') + path('M-2.8 1C-4 -5 -2 -9 0 -11C2 -9 4 -5 2.8 1Z', G2, `stroke="${INK}" stroke-width=".3"`);
    return ground + d + d2 + strap(60, 124, 82, 96, 90, 56, 7, G3, G1) + strap(40, 124, 20, 98, 9, 60, 7, G3, G1) + line('M50 124C51 100 49 76 50 44', G1, 2.4) + line('M50 104C60 92 68 88 71 76', G1, 1.8) + line('M50 98C42 90 34 84 31 70', G1, 1.6) + path('M50 104C53 100 57 97 60 93C57 101 54 105 50 108Z', G2) +
      strap(55, 124, 64, 100, 66, 90, 6.5) + strap(45, 124, 32, 102, 26, 82, 6.5) + strap(50, 124, 42, 104, 40, 88, 5.5, G3, G1) + at(31, 71, -12, 0.95, bud) + at(50, 40, 0, 1.24, head) + at(72, 76, 14, 0.7, head);
  },
  jasmine: () => {
    const [f, d] = glow(['#e9e2b8', '#ffffff', '#fffdfa'], 0.5, 1, 0.9);
    const pet = path('M0 0C-5 -3 -5.5 -11 0 -14C5.5 -11 5 -3 0 0Z', f, 'stroke="#a99aa0" stroke-width=".4"') + line('M0 -3V-10', '#e3d9cf', 0.4);
    const head = spin(5, pet) + '<circle r="1.5" fill="#e9c75b" stroke="#a98b3a" stroke-width=".3"/>';
    const bud = line('M0 0V-7', '#cfd79a', 1.3) + path('M0 -5C-2.8 -7 -3 -13 0 -17C3 -13 2.8 -7 0 -5Z', '#fff', 'stroke="#a99aa0" stroke-width=".4"') + path('M0 -5.500C-2.8 -7.5 -3 -13 0 -17C-1 -12 -1 -9 0 -5.500Z', '#e5a5b4');
    const spray = line('M0 0H20', G3, 0.8) + blade(19, 0, 0, 13, 6.5, G1, G2, 3) + [5, 10.5, 16].map((q) => blade(q, 0, -52, 9, 4.8, G1, G2, 2) + blade(q, 0, 52, 9, 4.8, G1, G2, 2)).join('');
    return ground + d + line('M44 124C52 104 40 88 50 66C56 52 50 42 52 30', '#6d7a3e', 1.9) + line('M47 96C60 88 66 84 72 70M47 82C38 74 32 70 28 56', '#6d7a3e', 1.3) +
      at(47, 108, 8, 1, spray) + at(47, 104, 176, 1, spray) + at(50, 64, 4, 0.94, spray) + at(47, 84, 192, 0.92, spray) + at(52, 44, 200, 0.8, spray) + at(53, 42, -14, 0.7, spray) +
      at(28, 56, -30, 1, bud) + at(28, 57, 6, 0.9, bud) + at(73, 70, 40, 0.95, bud) + at(52, 30, 30, 1, bud) + at(52, 31, -34, 0.95, bud) + at(62, 62, 12, 0.9, head) + at(74, 74, -10, 0.86, head) + at(34, 66, 20, 0.86, head) + at(51, 27, 0, 1.08, head) + at(44, 47, 30, 0.72, head);
  },
  lotus: () => {
    const [f, d] = glow(['#fdeee9', '#f6b9c6', '#d8557f'], 0.5, 1, 0.98), [f2, d2] = glow(['#f9d9da', '#e9859f', '#bf3a68'], 0.5, 1, 0.98), [w, d3] = glow(['#c9d99a', '#7fae6c', '#4c8656'], 0.5, 0.5, 0.62);
    const pet = (c, len = 24, wd = 6.4) => path(`M0 0C${-wd} ${-len * 0.22} ${-wd * 1.05} ${-len * 0.68} 0 ${-len}C${wd * 1.05} ${-len * 0.68} ${wd} ${-len * 0.22} 0 0Z`, c, 'stroke="#8e2850" stroke-width=".35"') + line(`M0 -2V${-len * 0.9}M-1.500 -3C${-wd * 0.55} ${-len * 0.4} ${-wd * 0.5} ${-len * 0.66} -1 ${-len * 0.86}M1.5 -3C${wd * 0.55} ${-len * 0.4} ${wd * 0.5} ${-len * 0.66} 1 ${-len * 0.86}`, '#c24a75', 0.3, 'opacity=".5"');
    const head = [-84, 84, -62, 62].map((a) => at(0, 0, a, 1, pet(f2, 23))).join('') + [-40, 40, -18, 18, 0].map((a) => at(0, -1, a, 1, pet(f, 26, 7))).join('') + '<ellipse cy="-5.500" rx="6.2" ry="3.4" fill="#e6c54c" stroke="#9b7a1d" stroke-width=".35"/>' + spin(16, '<path d="M0 -3V-6.6" stroke="#f3d468" stroke-width=".7" stroke-linecap="round"/>').replace(/^/, '<g transform="translate(0 -5.5) scale(1.25 .72)">') + '</g><ellipse cy="-6.2" rx="3.6" ry="1.9" fill="#b9bf55" stroke="#7d7f2a" stroke-width=".3"/>' + [-52, 52, -26, 26].map((a) => at(0, 1, a, 1, pet(f, 15, 5.6))).join('') + at(0, 1.5, 0, 1, pet(f, 12.5, 6));
    const bud = [-15, 15, 0].map((a) => at(0, 0, a, 1, pet(a ? f2 : f, 23, 6))).join('') + path('M-4 0C-4 -5 -1.5 -8 0 -9C1.5 -8 4 -5 4 0C2 1.5 -2 1.5 -4 0Z', G2, `stroke="${INK}" stroke-width=".3"`);
    const pod = path('M-2 0L-7.5 -10H7.5L2 0Z', '#8fae55', `stroke="${INK}" stroke-width=".35"`) + '<ellipse cy="-10" rx="7.5" ry="3" fill="#b7c777" stroke="#4a3a1c" stroke-width=".35"/><g fill="#5d6d2c"><circle cx="-4.5" cy="-10" r=".9"/><circle cx="-1.6" cy="-11.2" r=".9"/><circle cx="1.6" cy="-11.200" r=".9"/><circle cx="4.500" cy="-10" r=".9"/><circle cx="-1.6" cy="-9" r=".9"/><circle cx="1.600" cy="-9" r=".9"/></g>';
    const pad = (x, y, rx, ry) => `<g transform="translate(${x} ${y}) scale(1 ${flat(ry / rx * 100) / 100})"><circle r="${rx}" fill="${w}" stroke="${INK}" stroke-width=".4"/>${spin(16, `<path d="M0 -1.500V${-rx * 0.93}M0 ${-rx * 0.6}l2 ${-rx * 0.26}M0 ${-rx * 0.6}l-2 ${-rx * 0.26}" fill="none" stroke="#dfe6b4" stroke-width=".45" opacity=".8"/>`)}<circle r="1.7" fill="#dfe6b4"/></g>`;
    const wave = (y, x0, x1) => line(`M${x0} ${y}q3 -1.6 6 0t6 0${(x1 - x0) > 14 ? 't6 0' : ''}`, '#8fb3b4', 0.6, 'opacity=".9"');
    return d + d2 + d3 + '<path d="M4 108C24 101 76 101 96 108C96 122 78 127 50 127S4 122 4 108Z" fill="#b9d3cf" opacity=".6"/>' + line('M50 108C52 90 47 70 50 50', '#6f8f45', 2) + line('M34 112C30 96 26 84 24 66', '#6f8f45', 1.6) + line('M66 112C71 98 74 88 75 74', '#6f8f45', 1.6) + line('M80 114C84 106 86 98 86 92', '#6f8f45', 1.5) + line('M50 100l1 -.3M48.500 84l-1 -.3M49 68l1 -.3M28 94l1 -.3M25.500 80l-1 0M71 98l-1 0', '#4d6a2c', 0.7) +
      pad(22, 108, 18, 6.5) + pad(80, 111, 15, 5.4) + pad(50, 116, 21, 7.6) + pad(84, 90, 12.5, 6.4) + wave(121, 8, 24) + wave(123.5, 70, 90) + wave(104, 38, 50) + wave(103.5, 58, 70) + at(24, 68, -8, 0.98, bud) + at(75, 75, 8, 1.05, pod) + at(50, 50, 0, 1.36, head);
  },
  cypress: () => {
    let s = ''; const w = (t) => 15.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.5)), 0.8); let q = 5; const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (const [c, k, n] of [['#3f6b33', 1, 90], ['#5d8a41', 0.86, 110], ['#86aa58', 0.7, 60]]) { let d = ''; for (let i = 0; i < n; i++) { const t = 0.03 + 0.93 * (i + rn()) / n, x = 50 + (rn() * 2 - 1) * w(t) * k - (k < 0.8 ? 3 : 0), y = 6 + t * 106; d += `M${flat(x)} ${flat(y + 4)}q${flat((x - 50) * 0.1)} -3 ${flat((50 - x) * 0.06)} -7`; } s += line(d, c, 1.1); }
    let l = '', rr = ''; for (let i = 0; i <= 24; i++) { const t = i / 24, y = flat(6 + t * 108), m = w(t) + (i % 2 ? 0.7 : 0); l += `L${flat(50 - m)} ${y}`; rr = `L${flat(50 + m)} ${y}` + rr; }
    return ground + line('M50 125V106', '#6a4527', 4.6) + line('M49 125V110', '#9a6c43', 1) + path(`M50 3${l}${rr}Z`, '#28492a', 'stroke="#1c3520" stroke-width=".5" stroke-linejoin="round"') + s +
      '<g fill="#a98a56" stroke="#5c4222" stroke-width=".3"><circle cx="43" cy="66" r="1.7"/><circle cx="57" cy="52" r="1.6"/><circle cx="55" cy="84" r="1.8"/><circle cx="46" cy="38" r="1.4"/><circle cx="42" cy="90" r="1.7"/></g>';
  },
  chinar: () => {
    const lf = (a, b) => path('M0 0L-5 -3L-15 0L-12.5 -7L-20 -13L-11 -14.500L-12 -24L-5.5 -20L0 -31L5.5 -20L12 -24L11 -14.500L20 -13L12.5 -7L15 0L5 -3Z', a, `stroke="${INK}" stroke-width=".45" stroke-linejoin="round" stroke-opacity=".7"`) + path('M0 0L5 -3L15 0L12.5 -7L20 -13L11 -14.500L12 -24L5.5 -20L0 -31Z', b, 'opacity=".55"') +
      line('M0 0V-27M0 -3L-16 -12M0 -3L16 -12M0 -7L-9.5 -20M0 -7L9.5 -20M-6 -6L-12 -2M6 -6L12 -2', '#fbe9b8', 0.55, 'opacity=".85"') + line('M0 0C1 4 0 8 -1 11', '#8a5a2c', 1);
    const ball = (x, y, q) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#a9763a" stroke="${INK}" stroke-width=".35"/>` + spin(12, `<path d="M0 ${-q}v-1.3" stroke="#a9763a" stroke-width=".6"/>`).replace(/^/, `<g transform="translate(${x} ${y})">`) + `<circle r="${q * 0.6}" fill="none" stroke="#d3a663" stroke-width=".7" stroke-dasharray=".8 .9"/></g>`;
    return line('M96 10C78 16 62 18 46 30C36 38 26 40 14 38', '#7a5432', 3) + line('M94 9.500C78 15 62 17 46 29', '#b48a5a', 0.7) + line('M52 26C54 40 52 48 52 54M34 37C30 46 26 52 26 58M70 17C76 28 78 36 78 44M46 30C46 52 44 72 42 88M62 20C62 60 64 80 66 92', '#7a5432', 1.1) +
      at(52, 56, 176, 1.15, lf('#d9812b', '#b04d1f')) + at(25, 58, 196, 0.98, lf('#c7a236', '#8a8a34')) + at(79, 45, 160, 1, lf('#e2a238', '#c8611f')) + at(20, 36, -52, 0.7, lf('#8ea246', '#5f8a3c')) + at(72, 14, 60, 0.6, lf('#8ea246', '#5f8a3c')) + ball(42, 92, 5) + ball(43, 107, 4.4) + line('M42.5 97.500L43 102', '#7a5432', 0.9) + ball(66, 96, 5);
  },
  mango: () => {
    const [f, d] = glow(['#f8d765', '#efae2e', '#d9742a'], 0.62, 0.68, 0.72), [g, d2] = glow(['#d3c653', '#9fae40', '#64863a'], 0.6, 0.65, 0.75);
    const fr = (c) => path('M0 0C9 -1 17 9 17 21C17 34 8 42 -1 41C-11 40 -15 31 -13 22C-11 13 -9 2 0 0Z', c, `stroke="#8a4a18" stroke-width=".45"`) + path('M-8 14C-10 20 -10 26 -8 31', 'none', 'stroke="#fff3bf" stroke-width="2" stroke-linecap="round" opacity=".55"') + '<g fill="#a5641e" opacity=".55"><circle cx="5" cy="12" r=".5"/><circle cx="9" cy="19" r=".5"/><circle cx="3" cy="24" r=".5"/><circle cx="10" cy="28" r=".5"/><circle cx="0" cy="33" r=".5"/><circle cx="5" cy="36" r=".45"/></g>';
    const L = (x, y, rot, len) => blade(x, y, rot, len, 9.5, G3, G1, 7);
    return d + d2 + L(50, 24, 200, 44) + L(52, 22, -24, 42) + L(50, 26, 158, 40) + L(54, 24, 22, 40) + line('M56 2C54 10 53 18 52 28', '#7a5432', 2.8) + L(52, 24, 118, 46) + L(54, 24, 62, 46) + L(52, 18, 226, 26) + L(54, 16, -52, 26) +
      line('M52 28C48 40 40 46 36 56M52 28C54 44 62 52 64 62M52 28C52 44 50 52 50 72', '#7f8a3e', 1.2) + at(65, 60, -6, 0.92, fr(g)) + at(35, 55, 6, 1, fr(f)) + at(51, 72, 0, 1.15, fr(f));
  },
  pomegranate: () => {
    const [f, d] = glow(['#ee7a52', '#cf352c', '#8f1a22'], 0.36, 0.34, 0.75);
    const crown = 'M-6 -1L-8 -11L-3.6 -7L0 -13L3.6 -7L8 -11L6 -1Z';
    const fr = path(crown, '#b02a26', 'stroke="#6f1218" stroke-width=".4"') + `<circle cy="16" r="18" fill="${f}" stroke="#6f1218" stroke-width=".45"/>` + path('M-11 8C-13 13 -13 18 -11 23', 'none', 'stroke="#ffd2b0" stroke-width="2" stroke-linecap="round" opacity=".5"');
    const seeds = []; for (const [x, y] of [[-6, 6], [0, 4], [6, 6], [-9, 12], [-3, 10], [3, 10], [9, 12], [-6, 16], [0, 16], [6, 16], [-9, 21], [-3, 22], [3, 22], [9, 21], [-5, 28], [1, 28], [6, 27]]) seeds.push(`<ellipse cx="${x}" cy="${y}" rx="2.5" ry="3" fill="#c01f33" stroke="#7c0f20" stroke-width=".35"/><circle cx="${x - 0.8}" cy="${y - 1}" r=".7" fill="#ffc0bb"/>`);
    const open = path(crown, '#b02a26', 'stroke="#6f1218" stroke-width=".4"') + `<circle cy="16" r="18" fill="${f}" stroke="#6f1218" stroke-width=".45"/><path d="M0 0C-11 2 -14 10 -13.5 18C-12 28 -6 33 0 33C6 33 12 28 13.5 18C14 10 11 2 0 0Z" fill="#f8e3b4" stroke="#c9924e" stroke-width=".5"/>` + seeds.join('') + line('M0 13L-1 3M-12 17L12 17', '#f8e3b4', 0);
    const flower = path('M-3.5 0L-5 -10L5 -10L3.5 0C2 3 -2 3 -3.5 0Z', '#d0432b', 'stroke="#7c1d15" stroke-width=".4"') + at(0, -10, 0, 1, [-48, -16, 18, 50].map((a) => at(0, 0, a, 1, path('M0 1C-6 -2 -6 -10 -1 -13C1 -11 3 -13 4 -11C6 -7 4 -1 0 1Z', '#ec5a2f', 'stroke="#9d2817" stroke-width=".35"'))).join('')) + line('M-2 -10L-3 -15M0 -10V-16M2 -10L3 -15', '#f6cf5a', 0.6);
    const L = (x, y, rot, len = 17) => blade(x, y, rot, len, 6.2, G1, G2, 4);
    return d + line('M8 8C28 14 40 16 54 26C66 34 78 34 92 30', '#7a5432', 2.8) + line('M10 8C28 13 40 15 54 25', '#b48a5a', 0.7) + line('M34 15C32 26 31 32 31 40M66 32C67 42 68 50 68 62M80 34C84 28 86 24 86 20', '#7a5432', 1.5) +
      L(20, 11, -50) + L(22, 12, 118, 18) + L(36, 16, -62, 18) + L(44, 19, 96, 20) + L(48, 22, -44, 18) + L(56, 28, 110, 22) + L(60, 30, -58, 18) + L(76, 34, 74, 20) + L(90, 31, 40, 16) + L(74, 34, -78, 16) + L(33, 30, 160, 17) + L(33, 28, 20, 16) + L(67, 46, 14, 18) + L(67, 48, 168, 16) +
      at(86, 20, 10, 0.86, flower) + at(31, 74, 180, 1.05, fr) + at(66, 100, 172, 1.18, open);
  },
  orange: () => {
    const [f, d] = glow(['#fcc45c', '#f1902a', '#cf5f14'], 0.36, 0.32, 0.8); let pores = ''; for (let i = 0; i < 46; i++) { const a = i * 2.4, m = Math.sqrt(i / 46) * 16; pores += `M${flat(Math.cos(a) * m)} ${flat(Math.sin(a) * m)}h0`; }
    const fr = `<circle r="18" fill="${f}" stroke="#9c4a10" stroke-width=".45"/>` + line(pores, '#c4600f', 0.8, 'opacity=".5"') + path('M-11 -7C-9 -11 -6 -13 -3 -14', 'none', 'stroke="#fff0c4" stroke-width="2.2" stroke-linecap="round" opacity=".6"') + `<path d="M0 -18l-3.5 -.6 1.5 2.2 -.4 2.6 2.4 -1.4 2.4 1.4 -.4 -2.6 1.5 -2.200Z" fill="${G1}" stroke="${INK}" stroke-width=".3"/>`;
    const pet = path('M0 0C-4 -2 -4.5 -10 0 -13C4.5 -10 4 -2 0 0Z', '#fffdf6', 'stroke="#b3a585" stroke-width=".4"'), bl = spin(5, pet) + spin(9, '<path d="M0 -1.500V-4.5" stroke="#f0c64a" stroke-width=".8" stroke-linecap="round"/>') + '<circle r="1.3" fill="#a9b85a"/>';
    const bud = path('M0 0C-3.5 -1 -3.5 -8 0 -10C3.5 -8 3.5 -1 0 0Z', '#fffdf6', 'stroke="#b3a585" stroke-width=".4"') + path('M-2 .5L-2 -2L0 -1L2 -2L2 .5Z', G1);
    const L = (x, y, rot, len = 26) => at(x, y, rot, 1, blade(0, 0, 0, 6, 3, G1, G2, 0)) + at(x, y, rot, 1, blade(5.5, 0, 0, len, 13, G3, G1, 6)); // the stalk of an orange leaf has little wings
    return d + line('M90 6C74 10 62 14 50 26C42 34 32 36 20 34', '#7a5432', 2.8) + line('M88 6.500C74 11 62 14 51 25', '#b48a5a', 0.7) + line('M40 33C36 42 35 46 35 52M56 21C62 36 66 50 67 66', '#6f7a3e', 1.5) +
      L(74, 11, -62, 20) + L(76, 11, 52, 26) + L(60, 17, -110, 20) + L(50, 26, 206, 26) + L(62, 38, -8, 28) + L(64, 46, 160, 22) + L(36, 40, 154, 24) + L(36, 38, 34, 22) + L(22, 34, 188, 16) + at(24, 33, -34, 0.8, bud) + at(18, 34, -80, 0.8, bud) + at(35, 71, -6, 1.02, fr) + at(67, 90, 4, 1.3, fr) + at(48, 26, 10, 0.95, bl) + at(30, 33, 40, 0.7, bl);
  },
};
const EYE = { rose: '20 12 60 60', tulip: '18 10 64 64', narcissus: '18 6 64 64', iris: '25 12 50 50', jasmine: '20 6 62 62', lotus: '13 2 74 74', cypress: '-15 0 130 130', chinar: '4 14 96 96', mango: '6 28 92 92', pomegranate: '6 18 100 100', orange: '4 18 96 96' };

// small: just the flower or the fruit, for the little picture on a card
export function floraSVG(id, small = false) {
  return `<svg viewBox="${small ? EYE[id] || '0 0 100 130' : '0 0 100 130'}" aria-hidden="true">${at(0, { orange: 8, chinar: 9, mango: 5, pomegranate: 4 }[id] || 0, 0, 1, (ART[id] || (() => ''))())}</svg>`;
}

// where the real gardens are. The rivers are traced from Natural Earth's public-domain map data; no modern borders are drawn
const RIVERS = ['M83.1 44.3 81.3 45.5 80.3 47.8 79.8 47.5 77.4 48.5 77.2 50.4 74.8 52.6 73.6 56.1 73.6 56.6 74.0 56.7 73.6 57.2 74.2 57.3 74.1 59.9 74.8 61.7 74.8 63.6M74.8 63.6 74.8 63.6M74.8 63.6 75.9 65.7 76.8 66.2 76.6 66.9 77.2 67.5 76.8 67.8 77.2 68.1 76.8 68.3 76.9 68.8 76.6 68.7 76.6 69.2 77.1 69.9 77.0 70.5 77.6 71.0 77.5 71.4 78.3 71.4 78.3 72.9 78.0 73.1 78.4 73.2 78.2 73.9 78.7 75.0 79.1 75.1 79.0 75.5 79.6 76.0 79.7 75.7 79.9 76.2 80.2 75.8 80.4 76.2 80.7 76.0 80.8 76.8 82.1 76.7 82.2 77.6 83.2 77.3 82.8 77.8 83.7 77.9 84.4 79.0 84.4 78.5 85.0 79.0 85.1 78.8 85.4 79.3 86.0 79.1 87.5 80.4 88.1 80.4 87.9 80.7 88.7 81.9 90.2 82.5 89.7 83.3 90.2 83.2 90.5 83.5 91.5 83.2 91.8 84.0 92.2 83.9 92.0 84.6 93.5 85.4 93.8 86.1 94.8 86.2 95.1 85.6 95.2 86.4 96.1 86.4 96.1 87.1 97.1 87.8 99.4 88.1 99.6 88.4 99.0 88.4 99.0 88.7 100.4 89.6M101.5 89.6 101.8 89.6M94.3 44.5 94.1 45.1 94.6 46.2 93.4 47.8 92.9 47.9 92.1 47.2 90.5 48.8 90.1 49.6 89.6 49.8 88.1 49.6 86.6 50.2 85.8 50.1 85.0 51.0 85.0 51.6 84.1 51.6 83.6 51.1 83.0 51.0 81.8 52.9 82.0 54.8 80.5 56.0 81.5 58.8 81.2 59.7 81.3 62.4 82.6 65.4 82.8 67.0 84.1 68.7 85.3 69.7 87.3 70.4 87.9 71.2 89.2 71.2 89.6 72.3 90.5 72.8 91.1 72.7 92.2 73.6 93.3 76.3 94.3 77.1 95.0 77.1 95.6 78.6 96.3 79.5 96.6 80.6 97.4 81.1 98.1 82.8 99.4 83.9 100.0 85.5 101.4 86.4 101.5 86.8 102.1 86.5M41.7 12.0 42.2 14.9 42.0 15.9 41.1 16.7M41.1 16.7 40.5 17.3 39.3 17.2 37.6 18.0 37.6 19.4 36.5 19.2 36.0 19.6 34.9 22.4 33.8 23.0 33.6 23.7 34.0 24.5 33.7 25.9 31.7 27.1 31.4 28.5 30.8 29.3 30.9 31.2 30.1 33.2 29.3 34.0 27.6 37.4 26.8 39.8 26.6 41.4 27.1 44.0 26.5 45.5 27.2 47.5 26.7 49.5 27.2 53.1 25.6 55.7 26.3 57.5 25.7 59.1 25.8 60.4 25.1 60.7 24.4 61.7 23.7 61.7 23.0 62.8 21.2 63.9 21.1 64.4 19.1 65.2 17.7 67.5 16.6 67.6 16.3 68.3 15.6 68.2 14.4 69.2 13.7 69.1 13.4 69.9 12.9 69.8 13.1 70.8 12.4 71.3 13.1 71.9 12.9 72.2 11.9 72.5 11.0 71.5 10.8 72.2 9.3 72.5 8.6 73.0 8.1 73.5 8.4 75.1 7.5 75.2 7.1 75.9 7.5 76.5 6.7 76.7 6.8 77.5 5.8 78.6 5.3 78.7 5.1 81.5 5.4 82.7 5.1 83.7 5.5 84.7 6.8 85.6 7.0 86.5 8.9 88.6 8.4 89.2 8.6 89.6M91.3 28.4 90.4 26.7 89.4 26.2 87.7 24.4 86.5 24.8 85.9 24.7 82.1 22.3 81.7 22.0 81.7 21.2 79.5 19.3 77.3 16.4 72.0 14.5 70.2 12.6 68.0 11.6 67.1 10.2 67.3 9.1 65.1 7.3 64.5 5.7 63.0 6.0 60.9 4.5 60.6 3.6 58.9 3.5 57.3 2.5 56.3 2.4 56.2 1.4 55.5 1.6 55.5 4.1 53.8 5.1 51.9 5.2 48.9 4.1 45.6 4.0 45.3 6.4 42.5 8.4 42.3 9.5 43.2 10.2 42.0 10.8 41.7 12.0M93.5 31.0 91.3 28.3',
  'M71.8 32.0 70.2 32.2 69.1 30.9 67.1 30.7 66.2 29.4 65.0 29.5 64.4 30.5 62.5 31.6 60.5 33.5 59.7 33.7 59.5 34.1 58.4 34.0 57.9 34.5 56.9 34.6 56.6 35.3 56.0 35.3 54.9 36.3 54.3 37.4 53.3 37.8 52.3 39.2M52.3 39.2 51.4 40.2 51.1 39.9 50.6 40.9 50.3 40.7 49.8 41.5 49.2 41.3 47.5 42.5 47.3 42.1 46.9 42.5 46.3 42.5 45.9 43.5 44.3 44.3 44.4 44.8 44.0 44.7 43.1 45.6 42.4 45.6 42.0 46.1 41.5 46.0 41.0 47.0 39.5 46.8 39.3 47.1 37.1 47.2 35.2 46.5 34.1 46.9M71.4 40.0 71.2 40.8 70.5 41.2 68.9 39.9M68.9 39.9 68.4 40.0 68.5 40.6 68.9 41.4 69.8 42.0 70.1 42.8 69.4 43.7 65.1 43.3 61.2 43.7 59.7 43.1 58.5 41.9 57.0 42.2 55.2 43.0 53.7 44.5 53.1 44.5 52.0 46.4 51.2 46.9 51.2 47.6 49.6 49.1 47.7 49.4 45.8 50.4 45.4 51.1 45.0 50.8 45.0 51.1 44.3 51.5 43.7 51.4 42.8 52.4 42.5 52.2 40.6 53.2 40.4 53.8 38.5 53.6 36.9 55.2 37.1 55.9 35.7 56.7 33.7 57.1 33.3 56.8 32.8 57.6 32.0 57.4 31.8 57.8 31.6 57.4 31.3 57.8 30.4 57.2 30.0 57.6 29.7 57.3 28.5 57.8M102.2 43.2 101.0 42.4 99.9 42.6 99.3 43.1 98.4 42.9 95.6 41.0 94.7 39.4 92.0 39.1 89.9 37.7 89.0 37.5 87.7 37.8 86.9 36.5 85.9 36.2 84.0 37.7 83.9 38.3 82.8 38.3 82.5 39.0 79.3 38.6 77.1 40.4 75.9 40.4 75.4 41.1 74.3 41.4 72.3 40.3 72.3 39.9 71.4 40.0M76.4 32.3 73.7 30.5 73.1 30.4 72.8 29.6 72.2 29.3 70.2 28.3 69.0 28.1 68.9 25.7 66.4 23.4 63.8 22.8 63.6 23.2 64.2 24.2 64.2 24.7 62.7 24.9 60.9 24.9 59.3 23.7 58.7 24.7 56.7 24.6 56.6 26.9 54.8 27.9 53.3 29.5 50.7 31.2 48.3 31.8 47.2 32.7 46.3 32.8 44.9 34.5 44.1 36.3 42.7 37.3 40.7 37.7 38.5 39.3 37.7 40.4 37.6 41.6 36.9 41.9M36.9 41.9 36.9 42.7 34.8 45.5 34.6 46.5 33.7 47.2 33.2 47.3 31.1 49.5 29.7 53.3 29.9 54.0 29.6 54.9 28.4 56.3 28.7 57.2 28.4 58.4 27.9 59.0 27.1 59.0 26.1 60.6 25.7 60.6M55.2 14.1 54.8 14.0 54.7 14.8M47.7 23.3 48.3 24.5 48.1 24.9M54.7 14.8 52.8 15.9 50.1 16.5 48.0 15.6 47.1 14.6 46.7 14.5 47.1 17.3 47.6 18.2 47.5 20.6 48.0 21.3 47.9 22.2 47.5 22.8 47.7 23.3M60.9 22.2 59.6 21.0 59.0 20.0 59.0 19.2 58.1 17.8 57.6 17.7 55.4 15.2 55.2 14.1M48.1 24.9 48.0 25.2 49.0 25.7 49.0 26.3 47.9 27.5 47.3 28.7 46.4 29.2 42.8 30.1 41.3 31.0 40.4 31.0 38.6 32.3 37.6 34.8 37.7 36.4 37.1 37.5 36.7 40.2 36.9 41.9M67.8 89.6 69.0 88.9 69.2 88.4 71.2 87.7 72.4 86.2 74.1 85.0 74.7 85.0 75.6 83.9 78.5 82.7 79.9 81.3 81.2 81.1 81.4 80.1 81.7 80.2 82.7 79.6 84.8 80.5 86.2 80.2 87.0 81.0 88.0 81.2 88.3 81.9 89.4 82.5 89.4 82.9 89.9 82.7M67.2 35.8 66.3 35.2 65.2 35.1M74.6 32.6 74.0 35.3 74.6 37.2 72.7 37.4 72.6 36.8 70.8 35.7 70.1 35.7 68.1 36.7 67.2 35.8M65.2 35.1 63.5 34.4 63.3 33.9 62.6 34.1 62.3 34.7 62.2 37.3 59.9 39.6 58.2 42.0'];
const onMap = (lon, lat) => [(lon - 67.2) * 7.4627, (36 - lat) * 8.7062];
export function realMapSVG(gardens) {
  const W = 100, H = 89, f = (n) => n.toFixed(1), ink = '#8a6a4a';
  let s = `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" role="group" aria-label="Map of real Mughal gardens, from Kabul to Agra"><defs><clipPath id="rm-in"><rect width="${W}" height="${H}"/></clipPath><linearGradient id="rm-land" x1="1" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e9d3a6"/><stop offset=".45" stop-color="#efe0b8"/><stop offset="1" stop-color="#e3dcae"/></linearGradient><linearGradient id="rm-hill" x1="0" x2="1"><stop offset="0" stop-color="#f4e6c8"/><stop offset=".5" stop-color="#d9b98c"/><stop offset="1" stop-color="#b98a62"/></linearGradient></defs>`;
  s += `<rect x="-3" y="-3" width="${W + 6}" height="${H + 6}" fill="#f6e8cb"/><rect width="${W}" height="${H}" fill="url(#rm-land)"/><g clip-path="url(#rm-in)">`;
  // the mountains, drawn from the back to the front
  const hills = [[68, 35.3, 5], [69.6, 35.7, 6], [71, 35.9, 7], [72.6, 35.9, 7], [74.2, 35.7, 7], [75.6, 35.7, 8], [77, 35.5, 8], [78.4, 35.2, 7], [79.8, 34.9, 6], [70.4, 35.2, 5], [72, 35.3, 5], [76.2, 34.7, 7], [77.6, 34.3, 7], [79, 33.9, 6], [80.3, 33.5, 6], [76.4, 33.7, 6], [77.7, 33.2, 7], [79, 32.7, 7], [80.3, 32.2, 7], [78, 32.1, 6], [79.3, 31.5, 7], [80.4, 30.9, 7], [79.4, 30.6, 5], [73.9, 33.6, 4], [75.1, 33.2, 4], [76.5, 32.7, 5], [68.6, 33.6, 4], [69.4, 32.7, 4], [69.5, 31.7, 4], [69.7, 30.7, 4], [69.6, 29.7, 4]];
  // a second, lower row stands between them, so the range reads as one; each peak a little different
  const range = [...hills, ...hills.filter((h) => h[2] > 4).map(([lo, la, q]) => [lo + 0.62, la - 0.24, q * 0.62]), ...hills.filter((h) => h[2] < 5).map(([lo, la, q]) => [lo - 0.42, la + 0.3, q * 0.75])].sort((a, b) => b[1] - a[1]);
  for (const [lo, la, q] of range) { const [mx, y] = onMap(lo, la), v = Math.sin(lo * 37 + la * 91), x = mx + v * 0.8, w = q * (0.98 + v * 0.14), h = q * (0.95 - v * 0.16);
    s += `<path d="M${f(x - w)} ${f(y)}Q${f(x - w * 0.35)} ${f(y - h * 0.5)} ${f(x)} ${f(y - h)}Q${f(x + w * 0.4)} ${f(y - h * 0.45)} ${f(x + w)} ${f(y)}Z" fill="url(#rm-hill)" stroke="${ink}" stroke-width=".22"/>${q > 5 ? `<path d="M${f(x)} ${f(y - h)}l${f(-w * 0.24)} ${f(h * 0.33)}l${f(w * 0.14)} ${f(-h * 0.06)}l${f(w * 0.12)} ${f(h * 0.1)}l${f(w * 0.1)} ${f(-h * 0.12)}l${f(w * 0.14)} ${f(h * 0.04)}Z" fill="#fffdf7"/>` : ''}`; }
  RIVERS.forEach((d, i) => { s += `<path d="${d}" fill="none" stroke="#4b8fa9" stroke-width="${i ? 0.55 : 0.95}" stroke-linejoin="round" stroke-linecap="round"/>`; });
  for (const [t, x, y, a] of [['Indus', 24.5, 61, -62], ['Yamuna', 73.2, 66.6, 66], ['Ganges', 87.6, 62.5, 52]]) s += `<text class="river" transform="translate(${x} ${y}) rotate(${a})">${t}</text>`;
  s += `<text class="range" transform="translate(84 36) rotate(38)">Himalaya</text></g>`;
  s += [[-2.2, 0.7, '#d9b463'], [-1.3, 0.45, '#1d3557'], [-0.5, 0.3, '#a5402a']].map(([q, w, c]) => `<rect x="${q}" y="${q}" width="${W - q * 2}" height="${H - q * 2}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('');
  // the cities, and a numbered pin for each garden
  const cities = [...new Set(gardens.map((g) => g.city))];
  for (const c of cities) { const here = gardens.filter((g) => g.city === c), [x, y] = onMap(...here[0].at), left = c === 'Delhi', low = c === 'Agra', up = low ? -1 : 1; // Agra's pins hang below it, clear of Delhi
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="1.05" fill="#23160f" stroke="#fffaf0" stroke-width=".4"/><text class="city" x="${f(left ? x - 2.6 : low ? x + 2.4 : x)}" y="${f(left || low ? y + 1 : y + 5)}" text-anchor="${left ? 'end' : low ? 'start' : 'middle'}">${c}</text>`;
    here.forEach((g, i) => { const px = x + (i - (here.length - 1) / 2) * 11, py = y - 7.5 * up, n = gardens.indexOf(g) + 1;
      s += `<g class="pin" data-garden="${n - 1}"><path d="M${f(x)} ${f(y - 1.2 * up)}L${f(px)} ${f(py)}" stroke="#23160f" stroke-width=".5"/><circle class="tapper" cx="${f(px)}" cy="${f(py)}" r="6"/><circle class="dot" cx="${f(px)}" cy="${f(py)}" r="3.9"/><text x="${f(px)}" y="${f(py + 1.6)}">${n}</text></g>`; }); }
  return s + '</svg>';
}
