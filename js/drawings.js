import { WALL_IN, bedRects, QF } from './garden.js';

// Top-down plan of the garden. North (the tomb) is at the top; the SVG's y is the garden's z.
// With mini set it is the small live map shown while walking: no numbers or labels, just the garden and the visitor.
export function planSVG(places, mini = false) {
  const W = WALL_IN;
  const r = (x0, x1, z0, z1, cls) => `<rect class="${cls}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}"/>`;
  let s = mini
    ? `<svg viewBox="${W.x0 - 4} ${W.z0 - 4} ${W.x1 - W.x0 + 8} ${W.z1 - W.z0 + 12}" aria-hidden="true">`
    : `<svg viewBox="${W.x0 - 6} ${W.z0 - 6} ${W.x1 - W.x0 + 12} ${W.z1 - W.z0 + 22}" role="img" aria-label="Plan of the garden">`;
  s += `<defs><pattern id="bedpat${mini ? 'm' : ''}" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#7d9a4f"/><circle cx="1.5" cy="1.5" r="0.9" fill="#6b8a40"/></pattern></defs>`;
  s += r(W.x0 - 1.6, W.x1 + 1.6, W.z0 - 1.6, W.z1 + 1.6, 'wall');
  s += r(W.x0, W.x1, W.z0, W.z1, 'pave');
  for (const [x0, x1, z0, z1] of bedRects()) s += `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="url(#bedpat${mini ? 'm' : ''})" stroke="#f3ecdf" stroke-width="0.4"/>`;
  s += r(-1.2, 1.2, -52, W.z1 - 2, 'water') + r(W.x0 + 2, W.x1 - 2, -1.2, 1.2, 'water');
  s += r(-7.6, 7.6, -7.6, 7.6, 'rim') + r(-7, 7, -7, 7, 'water');
  for (const [qx, qz] of QF) s += `<circle class="water" cx="${qx}" cy="${qz}" r="2.4" stroke="#f3ecdf" stroke-width="0.4"/>`;
  s += r(-32, 32, W.z0, -58, 'terrace') + r(-5, 5, -58, -52, 'rim');
  s += r(-11, 11, -86, -64, 'tomb') + `<circle cx="0" cy="-75" r="7.3" class="dome"/>`;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) s += `<circle cx="${sx * 8.4}" cy="${-75 + sz * 8.4}" r="1.9" class="dome"/>`;
  s += r(-11, 11, W.z1 - 3.4, W.z1 + 6.6, 'gate') + r(-3.5, 3.5, W.z1 - 3.4, W.z1 + 6.6, 'pave');
  for (const x of [W.x0 - 0.8, W.x1 + 0.8]) for (const z of [W.z0 - 0.8, W.z1 + 0.8]) s += `<circle cx="${x}" cy="${z}" r="3.2" class="wall"/>`;
  // cypress rows
  for (let z = -48; z <= 52; z += 6) if (Math.abs(z) > 8) for (const x of [-6.8, 6.8]) s += `<circle cx="${x}" cy="${z}" r="1" class="tree"/>`;
  for (let x = -50; x <= 50; x += 6) if (Math.abs(x) > 11) for (const z of [-6.8, 6.8]) s += `<circle cx="${x}" cy="${z}" r="1" class="tree"/>`;
  // you are here: a dot with a cone showing which way you face (moved by app.js)
  const k = mini ? 1.9 : 1;
  const me = `<g class="me" style="display:none"><path class="cone" d="M0 0 L${-7 * k} ${-14 * k} A${15.6 * k} ${15.6 * k} 0 0 1 ${7 * k} ${-14 * k} Z"/><circle r="${3.4 * k}"/></g>`;
  if (mini) return s + me + '</svg>';
  s += me; // under the numbered pins, so it never covers one
  s += `<g class="compass" transform="translate(${W.x1 - 6} ${W.z0 + 8})"><path d="M0 -5 L2 1 L0 0 L-2 1 Z"/><text y="5">N</text></g>`;
  s += `<text class="lbl" x="0" y="${W.z1 + 13}">Entrance</text>`;
  places.forEach((p, i) => {
    s += `<g class="hot" data-place="${p.id}" transform="translate(${p.plan[0]} ${p.plan[1]})"><circle r="6.5" class="halo"/><circle r="4.2"/><text y="1.6">${i + 1}</text></g>`;
  });
  return s + '</svg>';
}

const stem = (d = 'M50 62 C50 75 49 88 50 100') => `<path d="${d}" stroke="#4d7a33" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const leaf = (x, y, rot, c = '#5b8a3a', s = 1) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 C6 -6 16 -6 22 0 C16 6 6 6 0 0 Z" fill="${c}"/>`;
function petals(n, cx, cy, rx, ry, dist, fill, rot0 = 0, stroke = 'none') {
  let s = '';
  for (let i = 0; i < n; i++) s += `<ellipse cx="${cx}" cy="${cy - dist}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="0.8" transform="rotate(${rot0 + i * 360 / n} ${cx} ${cy})"/>`;
  return s;
}

const ART = {
  rose: () => stem() + leaf(50, 80, -30) + leaf(50, 88, 200) +
    petals(6, 50, 40, 11, 14, 11, '#b0182f', 0) + petals(5, 50, 40, 8, 11, 7, '#d3263f', 30) + petals(4, 50, 40, 6, 8, 3.5, '#e8475c', 10) + `<circle cx="50" cy="40" r="3.5" fill="#9b1229"/>`,
  tulip: () => stem('M50 58 C51 72 49 86 50 100') + `<path d="M50 100 C40 86 30 80 26 66 C38 72 46 82 50 100" fill="#5b8a3a"/>` +
    `<path d="M33 30 C32 50 40 60 50 60 C60 60 68 50 67 30 C62 38 58 40 56 32 C54 24 50 20 50 20 C50 20 46 24 44 32 C42 40 38 38 33 30 Z" fill="#d9372a"/>` +
    `<path d="M44 32 C46 46 50 52 50 58 C52 50 55 44 56 32 C54 24 50 20 50 20 C50 20 46 24 44 32 Z" fill="#ef6a3c"/>`,
  narcissus: () => stem('M50 52 C50 70 50 86 50 100') + `<path d="M48 100 C44 80 42 66 36 54" stroke="#5b8a3a" stroke-width="3" fill="none"/>` +
    petals(6, 50, 40, 7, 12, 12, '#fbf7ea', 0, '#d8d0b6') + `<circle cx="50" cy="40" r="7" fill="#f1b72c"/><circle cx="50" cy="40" r="4" fill="#e07d1c"/>`,
  iris: () => stem('M50 60 C50 74 50 88 50 100') + `<path d="M50 100 C44 80 40 66 30 56 C42 64 48 76 50 100" fill="#5b8a3a"/>` +
    `<path d="M50 38 C38 40 28 52 30 64 C38 58 46 52 50 44 Z" fill="#6a43a8"/><path d="M50 38 C62 40 72 52 70 64 C62 58 54 52 50 44 Z" fill="#6a43a8"/>` +
    `<path d="M50 44 C44 52 44 62 50 70 C56 62 56 52 50 44 Z" fill="#7e57c2"/>` +
    `<path d="M50 40 C42 30 42 18 50 12 C58 18 58 30 50 40 Z" fill="#9a7ad8"/><path d="M48 40 C38 34 34 24 38 18 C44 24 48 32 48 40 Z" fill="#8a68cc"/><path d="M52 40 C62 34 66 24 62 18 C56 24 52 32 52 40 Z" fill="#8a68cc"/>` +
    `<path d="M50 46 L50 58" stroke="#f2c230" stroke-width="2.5" stroke-linecap="round"/>`,
  jasmine: () => `<path d="M50 100 C50 84 46 70 40 60 M50 84 C56 74 62 66 66 56" stroke="#4d7a33" stroke-width="2.5" fill="none"/>` +
    leaf(44, 78, 210) + leaf(54, 72, -40) +
    [[38, 42, 1], [64, 44, 0.85], [52, 26, 0.9]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${petals(5, 0, 0, 4.5, 9, 8, '#ffffff', 0, '#d8d4c8')}<circle r="2.5" fill="#f2df9a"/></g>`).join(''),
  cypress: () => `<rect x="47" y="86" width="6" height="14" fill="#6a4a32"/><path d="M50 4 C58 20 64 40 62 62 C60 78 56 88 50 90 C44 88 40 78 38 62 C36 40 42 20 50 4 Z" fill="#2f5328"/>` +
    `<path d="M50 10 C55 26 58 44 56 64 C55 76 53 84 50 86" stroke="#447a3a" stroke-width="2" fill="none"/>`,
  chinar: () => `<path d="M50 100 L50 66" stroke="#6a4a32" stroke-width="3"/>` +
    `<path d="M50 70 L40 64 L22 70 L30 58 L14 46 L32 46 L28 28 L42 38 L50 14 L58 38 L72 28 L68 46 L86 46 L70 58 L78 70 L60 64 Z" fill="#d9822b" stroke="#b5601c" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<path d="M50 70 L50 20 M50 60 L30 48 M50 60 L70 48 M50 66 L28 68 M50 66 L72 68" stroke="#b5601c" stroke-width="1.2" fill="none"/>`,
  mango: () => `<path d="M58 10 C58 18 56 24 54 30" stroke="#5a4030" stroke-width="3" fill="none"/>` + leaf(56, 16, 160, '#4d7a33', 1.4) + leaf(58, 14, -20, '#5b8a3a', 1.2) +
    `<path d="M54 30 C72 30 80 54 72 74 C64 94 38 96 32 80 C26 64 36 52 42 42 C46 34 50 30 54 30 Z" fill="#f0b030"/><path d="M54 30 C66 34 72 50 68 66 C62 60 56 46 54 30 Z" fill="#e0712a" opacity="0.7"/>`,
  pomegranate: () => leaf(42, 26, 200, '#4d7a33', 1.1) + `<circle cx="50" cy="60" r="28" fill="#b8282a"/><path d="M42 32 L44 24 L48 30 L50 22 L52 30 L56 24 L58 32 Z" fill="#9b1d20"/>` +
    `<ellipse cx="40" cy="52" rx="8" ry="12" fill="#d84545" opacity="0.6"/>`,
  orange: () => `<path d="M50 14 L50 32" stroke="#5a4030" stroke-width="3"/>` + leaf(50, 22, -30, '#3f6a2c', 1.3) + leaf(50, 24, 200, '#5b8a3a', 1.1) +
    `<circle cx="50" cy="62" r="28" fill="#f08a1c"/><circle cx="40" cy="52" r="8" fill="#f7a94a" opacity="0.7"/>` +
    Array.from({ length: 14 }, (_, i) => `<circle cx="${50 + Math.cos(i * 2.4) * 18 * ((i % 3) / 3 + 0.4)}" cy="${62 + Math.sin(i * 2.4) * 18 * ((i % 3) / 3 + 0.4)}" r="0.9" fill="#d06e10"/>`).join(''),
};

export function floraSVG(id) {
  return `<svg viewBox="0 0 100 104" aria-hidden="true">${(ART[id] || (() => ''))()}</svg>`;
}
