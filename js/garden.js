// Builds the 3D Mughal garden with three.js.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';
import { createPeacocks, createFireworks, createFloats, createSunbeams, createChinars, createElephants, createFireflies, createPond, createCanopy, createRain } from './wonders.js';
import { createWaterworks, LIFT } from './waterworks.js';
import { createMaking, rises } from './making.js';
import { plant } from './postcard.js';

// ---------- layout (metres) ----------
export const WALL_IN = { x0: -58.4, x1: 58.4, z0: -90.4, z1: 60.4 };
const BED_X = [[5, 27], [30, 52]];
const BED_ZN = [[-50, -29], [-26, -5]];
const BED_ZS = [[5, 27], [30, 52]];
const TERRACE = { x0: -32, x1: 32, z0: -90.4, z1: -58, h: 4.5 };
export const TOMB = { z: -75, half: 10, wall: 1.2 };
// inside the tomb's main hall (with a little margin from the walls)
export function inTomb(x, z, m = 0.6) { const l = TOMB.half - TOMB.wall - m; return Math.abs(x) < l && Math.abs(z - TOMB.z) < l; }
export const QF = [[28.5, -27.5], [-28.5, -27.5], [28.5, 28.5], [-28.5, 28.5]];

// ---------- finding the way ----------
// The garden has three floors: the ground, the terrace (reached only by the steps) and the tomb's hall (reached only
// through its doorways). On each floor there are blocks to walk round, given as [x0, x1, z0, z1].
const STEPS = { hw: 5, z0: TERRACE.z1, z1: TERRACE.z1 + 6 };
const onSteps = (x, z) => Math.abs(x) < STEPS.hw + 0.4 && z >= STEPS.z0 && z < STEPS.z1;
const onTerrace = (x, z) => x > TERRACE.x0 && x < TERRACE.x1 && z < TERRACE.z1;
const CENOTAPH = [2.5, 3.5]; // half width and half length of its platform
// the royal canopy on the east side of the terrace: people walk round its low seat, and can sit on the carpet
export const CANOPY = { x: 21, y: TERRACE.h + 0.21, z: -66.6, sit: [21, -66.3], hw: 3.6, hd: 2.6 };
export const onCarpet = (x, z) => Math.abs(x - CANOPY.x) < CANOPY.hw && Math.abs(z - CANOPY.z) < CANOPY.hd;
const SEAT = [CANOPY.x, CANOPY.z - 1.75, 1.75, 1.15];
const BLOCKS = {
  ground: [[TERRACE.x0 - 0.6, TERRACE.x1 + 0.6, -200, TERRACE.z1 + 0.55], [-STEPS.hw - 0.6, STEPS.hw + 0.6, STEPS.z0, STEPS.z1 - 0.02], [-7.9, 7.9, -7.9, 7.9], ...QF.map(([x, z]) => [x - 2.55, x + 2.55, z - 2.55, z + 2.55])],
  terrace: [[-TOMB.half - 1.75, TOMB.half + 1.75, TOMB.z - TOMB.half - 1.75, TOMB.z + TOMB.half + 1.75], [SEAT[0] - SEAT[2] + 0.05, SEAT[0] + SEAT[2] - 0.05, SEAT[1] - SEAT[3] + 0.05, SEAT[1] + SEAT[3] - 0.05]],
  hall: [[-CENOTAPH[0] + 0.05, CENOTAPH[0] - 0.05, TOMB.z - CENOTAPH[1] + 0.05, TOMB.z + CENOTAPH[1] - 0.05]],
};
const crosses = (ax, az, bx, bz, [x0, x1, z0, z1]) => { // does the line a-b pass through a block?
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[ax, bx - ax, x0, x1], [az, bz - az, z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
    const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 - t0 > 1e-6;
};
// the shortest way from a to b on one floor, bending only at the corners of blocks
function wayRound(a, b, blocks) {
  const clear = (p, q) => !blocks.some((k) => crosses(p[0], p[1], q[0], q[1], k));
  if (clear(a, b)) return [b];
  const nodes = [a, b];
  for (const [x0, x1, z0, z1] of blocks) for (const x of [x0 - 0.1, x1 + 0.1]) for (const z of [z0 - 0.1, z1 + 0.1])
    if (Math.abs(x) < WALL_IN.x1 - 1 && z > WALL_IN.z0 + 0.8 && z < WALL_IN.z1 - 1 && !blocks.some((k) => x > k[0] && x < k[1] && z > k[2] && z < k[3])) nodes.push([x, z]);
  const dist = nodes.map(() => Infinity), from = nodes.map(() => -1), done = nodes.map(() => false); dist[0] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) return [b]; // no way round: go straight
    if (u === 1) break;
    done[u] = true;
    for (let v = 1; v < nodes.length; v++) if (!done[v]) { const d = dist[u] + Math.hypot(nodes[u][0] - nodes[v][0], nodes[u][1] - nodes[v][1]); if (d < dist[v] && clear(nodes[u], nodes[v])) { dist[v] = d; from[v] = u; } }
  }
  const out = []; for (let v = 1; v > 0; v = from[v]) out.unshift(nodes[v]); return out;
}
// On the ground people keep to the walkways, as visitors would: the way is found along the middle of the paths and round the
// paving of the pools. Going over a flower bed or along a water channel counts as much longer than it is, so it only
// happens when the place that was tapped is itself in a bed.
const PATH_NODES = (() => {
  const n = [], X = [-55.2, -28.5, -3.3, 3.3, 28.5, 55.2];
  for (const x of X) for (const z of [-51, -27.5, -3.3, 3.3, 28.5, 55.6]) if (Math.hypot(x, z) > 9 && !QF.some(([a, b]) => a === x && b === z)) n.push([x, z]);
  for (const s of [-1, 1]) { n.push([s * 55.2, -54]); for (const q of [-1, 1]) n.push([s * 8.8, q * 8.8], [s * 3.3, q * 9], [s * 9, q * 3.3]); }
  for (const [x, z] of QF) { for (const s of [-1, 1]) { n.push([x, z + s * 3.7], [x + s * 3.7, z]); for (const q of [-1, 1]) n.push([x + s * 2.7, z + q * 2.7]); } }
  return n;
})();
const wayCost = new Map(); // between two fixed points it never changes
function stretch(p, q) { // how long the straight line from p to q feels
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 0.6)); let off = 0;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, ax = Math.abs(x), az = Math.abs(z);
    if (inBed(x, z)) off += 5; else if ((ax < 1.5 && az > 8 && z > -52 && z < WALL_IN.z1 - 2) || (az < 1.5 && ax > 8 && ax < WALL_IN.x1 - 2)) off += 1.5; }
  return L * (1 + off / n);
}
function alongPaths(a, b) {
  const blocks = BLOCKS.ground, clear = (p, q) => !blocks.some((k) => crosses(p[0], p[1], q[0], q[1], k)), N = PATH_NODES.length;
  const extra = [];
  for (const [x, z] of [a, b]) { // the ways out of the bed we are in, and the far side of the channel
    for (const [x0, x1, z0, z1] of BEDS) if (x > x0 && x < x1 && z > z0 && z < z1) extra.push([x0 - 1.2, z], [x1 + 1.2, z], [x, z0 - 1.2], [x, z1 + 1.2]);
    if (Math.abs(x) < 5.2) extra.push([-Math.sign(x) * 3.3, z]); if (Math.abs(z) < 5.2) extra.push([x, -Math.sign(z) * 3.3]);
  }
  const nodes = [...PATH_NODES, a, b, ...extra.filter(([x, z]) => !blocks.some((k) => x > k[0] && x < k[1] && z > k[2] && z < k[3]))], A = N, B = N + 1;
  const dist = nodes.map(() => Infinity), from = nodes.map(() => -1), done = nodes.map(() => false); dist[A] = 0;
  for (;;) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) return wayRound(a, b, blocks);
    if (u === B) break;
    done[u] = true;
    for (let v = 0; v < nodes.length; v++) if (!done[v]) {
      const p = nodes[u], q = nodes[v], L = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist[u] + L >= Math.min(dist[v], dist[B])) continue;
      const key = u < N && v < N ? Math.min(u, v) * 1000 + Math.max(u, v) : -1; let c = key < 0 ? undefined : wayCost.get(key);
      if (c === undefined) { c = clear(p, q) ? stretch(p, q) : Infinity; if (key >= 0) wayCost.set(key, c); }
      const d = dist[u] + c + 0.3; // a straight way is better than one with many small bends
      if (d < dist[v]) { dist[v] = d; from[v] = u; }
    }
  }
  const out = []; for (let v = B; v !== A; v = from[v]) out.unshift(nodes[v]); return out;
}
// round off the corners, so the way is one smooth line
export function smoothWay(fx, fz, pts) {
  const all = [[fx, fz], ...pts], out = [];
  for (let i = 1; i < all.length - 1; i++) {
    const [ax, az] = all[i - 1], [x, z] = all[i], [bx, bz] = all[i + 1], la = Math.hypot(ax - x, az - z), lb = Math.hypot(bx - x, bz - z);
    const wide = z > STEPS.z1 + 1 && z < WALL_IN.z1 - 3, r = Math.min(wide ? 2.6 : 0.6, la * 0.48, lb * 0.48);
    if (r < 0.05) { out.push([x, z]); continue; }
    const p = [x + (ax - x) / la * r, z + (az - z) / la * r], q = [x + (bx - x) / lb * r, z + (bz - z) / lb * r];
    for (let k = 0; k <= 6; k++) { const t = k / 6, s = 1 - t; const g = [s * s * p[0] + 2 * s * t * x + t * t * q[0], s * s * p[1] + 2 * s * t * z + t * t * q[1]]; const [cx, cz] = avoidTrees(...g); if (!wide || (cx === g[0] && cz === g[1])) out.push(g); }
  }
  out.push(all[all.length - 1]); return out;
}
const inDoorway = (x, z) => { const a = Math.abs(x), b = Math.abs(z - TOMB.z), m = Math.max(a, b); return Math.min(a, b) < 1.3 && m > TOMB.half - TOMB.wall - 0.7 && m < TOMB.half + 1.8; };
const floorOf = (x, z) => inTomb(x, z, 0) || inDoorway(x, z) ? 'hall' : onTerrace(x, z) ? 'terrace' : onSteps(x, z) ? 'steps' : 'ground';
export function walkRoute(fx, fz, tx, tz) {
  // through the gateway: down one side of the passage and out onto the forecourt, or back in
  const A0 = outsideGate(fz), B0 = outsideGate(tz);
  if (A0 || B0) {
    const lane = (x) => (x < 0 ? -1 : 1) * 2.3, far = GATE.out + 0.6;
    if (A0 && B0) { const p = fz < GATE.out, q = tz < GATE.out; return p === q ? [[tx, tz]] : [[lane(p ? fx : tx), far], [tx, tz]]; }
    if (A0) { const l = lane(fz < GATE.out ? fx : tx); return [...(fz < GATE.out ? [] : [[l, far]]), [l, GATE.in], ...walkRoute(l, GATE.in, tx, tz)]; }
    const l = lane(tz < GATE.out ? tx : fx); return [...walkRoute(fx, fz, l, GATE.in), ...(tz < GATE.out ? [] : [[l, far]]), [tx, tz]];
  }
  const rank = { ground: 0, steps: 1, terrace: 2, hall: 3 }, A = floorOf(fx, fz), B = floorOf(tx, tz);
  // the doorway nearest to a point outside the hall, as [outside, inside]
  const door = (x, z) => { const dx = x, dz = z - TOMB.z, d = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz) || 1]; return [TOMB.half + 3, TOMB.half - TOMB.wall - 1.2].map((r) => [d[0] * r, TOMB.z + d[1] * r]); };
  const lane = (x) => (x < 0 ? -1 : 1) * Math.max(2.7, Math.min(4, Math.abs(x)));
  const climb = (up) => { // the points on the way from the lower end to the higher one
    const [lx, lz, L, hx, hz, H] = up ? [fx, fz, A, tx, tz, B] : [tx, tz, B, fx, fz, A], legs = [];
    const sx = lane(L === 'steps' ? lx : H === 'steps' ? hx : H === 'hall' ? lx : (lx + hx) / 2);
    if (rank[L] < 1) legs.push([[sx, STEPS.z1 + 0.9], 'ground']);
    if (rank[L] < 2 && rank[H] > 1) legs.push([[sx, STEPS.z0 - 1.5], 'steps']);
    if (H === 'hall') { const here = inDoorway(hx, hz), [o, n] = here ? door(hx, hz) : L === 'terrace' ? door(lx, lz) : door(0, 0); legs.push([o, 'terrace']); if (!here) legs.push([n, 'steps']); }
    return legs;
  };
  const same = A === B, up = rank[A] < rank[B];
  let pts; // the turning points, each with the floor of the stretch that leads to it
  if (same) { pts = [[[tx, tz], A]]; if (A === 'hall') { if (inDoorway(tx, tz)) pts.unshift([door(tx, tz)[1], A]); if (inDoorway(fx, fz)) pts.unshift([door(fx, fz)[1], 'steps']); } }
  else if (up) pts = [...climb(true), [[tx, tz], B]];
  else { const c = climb(false); pts = c.map(([q], i) => [q, i === c.length - 1 ? A : c[i + 1][1]]).reverse(); pts.push([[tx, tz], c.length ? c[0][1] : B]); }
  const out = []; let at = [fx, fz];
  for (const [q, floor] of pts) { out.push(...(floor === 'ground' ? alongPaths(at, q) : BLOCKS[floor] ? wayRound(at, q, BLOCKS[floor]) : [q])); at = q; }
  return out;
}
// one step under keyboard control: slides along walls and railings instead of climbing them
export function stepWalk(fx, fz, x, z) {
  const ok = (a, b) => Math.abs(heightAt(a, b) - heightAt(fx, fz)) < 0.6;
  for (const [a, b] of [[x, z], [x, fz], [fx, z]]) if (ok(a, b)) { const q = clampWalk(a, b); if (ok(...q)) return q; }
  return [fx, fz];
}

export function bedRects() {
  const r = [];
  for (const sx of [1, -1]) for (const [a, b] of BED_X) {
    const x0 = sx > 0 ? a : -b, x1 = sx > 0 ? b : -a;
    for (const [c, d] of [...BED_ZN, ...BED_ZS]) r.push([x0, x1, c, d]);
  }
  return r;
}
const BEDS = bedRects();
// paving round the central pool and the octagonal pools covers the bed corners there: nothing grows in these spots
export function paved(x, z) {
  if (Math.abs(x) < 10.4 && Math.abs(z) < 10.4) return true;
  for (const [qx, qz] of QF) if (Math.hypot(x - qx, z - qz) < 4.15) return true;
  return false;
}
function inBed(x, z) {
  for (const [x0, x1, z0, z1] of BEDS) if (x > x0 && x < x1 && z > z0 && z < z1) return !paved(x, z);
  return false;
}

export function heightAt(x, z) {
  if (x > TERRACE.x0 && x < TERRACE.x1 && z > TERRACE.z0 && z < TERRACE.z1) return TERRACE.h;
  if (x > -5 && x < 5 && z >= TERRACE.z1 && z < -52) return TERRACE.h * (1 - (z - TERRACE.z1) / 6);
  return inBed(x, z) ? -0.35 : 0;
}

// the surface you see underfoot: the paving on the terrace, and each separate tread of the steps (for marks drawn on the ground)
export function floorAt(x, z) {
  if (Math.abs(x) < 5 && z >= TERRACE.z1 && z < TERRACE.z1 + 6) return (Math.floor((TERRACE.z1 + 6 - z) / (6 / 9)) + 1) * TERRACE.h / 9;
  const h = heightAt(x, z); return h > 1 ? h + 0.22 : h;
}

// keeps a walking target out of solid things
// trees in the garden, as [x, z, radius]: you walk round them, not into their crowns
const TREES = [];
// outside the gateway: its passage, 5 m wide, and the paved forecourt beyond, where the elephants wait
const GATE = { in: WALL_IN.z1 - 1.5, out: WALL_IN.z1 + 7.6, x: 2.6, hx: 8.4, z1: WALL_IN.z1 + 14.4 };
export const ELEPHANTS = [-1, 1].map((s) => ({ x: s * 6.1, y: 0, z: WALL_IN.z1 + 11, yaw: s * -(Math.PI / 2 + 0.5) }));
export const outsideGate = (z) => z > GATE.in + 0.01;
export function clampWalk(x, z) {
  if (z > GATE.in && Math.abs(x) < 12) {
    if (z < GATE.out && Math.abs(x) > GATE.x) { if (z > WALL_IN.z1 + 4) z = GATE.out; else if (Math.abs(x) < 4) x = Math.sign(x) * GATE.x; else z = GATE.in; }
    if (z > GATE.in) { x = Math.max(-GATE.hx, Math.min(GATE.hx, x)); z = Math.min(GATE.z1, z); return avoidTrees(x, z); }
  }
  x = Math.max(WALL_IN.x0 + 1.2, Math.min(WALL_IN.x1 - 1.2, x));
  z = Math.max(WALL_IN.z0 + 1.2, Math.min(WALL_IN.z1 - 1.5, z));
  const out = (cx, cz, hx, hz) => {
    if (Math.abs(x - cx) < hx && Math.abs(z - cz) < hz) {
      const dx = hx - Math.abs(x - cx), dz = hz - Math.abs(z - cz);
      if (dx < dz) x = cx + Math.sign(x - cx || 1) * hx; else z = cz + Math.sign(z - cz || 1) * hz;
    }
  };
  {
    // tomb walls: you can stand inside or outside, and pass only through the four doorways
    const dx = x, dz = z - TOMB.z, ax = Math.abs(dx), az = Math.abs(dz), m = Math.max(ax, az);
    const I = TOMB.half - TOMB.wall - 0.6, E = TOMB.half + 1.8;
    if (m > I && m < E) {
      const along = ax > az ? az : ax;
      const to = (m - I < E - m) ? I : E;
      if (along > 1.1) { if (to === I) { x = Math.sign(dx) * Math.min(ax, I); z = TOMB.z + Math.sign(dz) * Math.min(az, I); } else if (ax > az) x = Math.sign(dx) * to; else z = TOMB.z + Math.sign(dz) * to; }
    }
  }
  out(0, 0, 8, 8);
  for (const [qx, qz] of QF) out(qx, qz, 2.6, 2.6);
  // step out of the narrow water channels onto the path beside them
  if (Math.abs(x) < 1.7 && z > -52 && z < WALL_IN.z1 - 2 && Math.abs(z) > 7.5) x = x < 0 ? -2.6 : 2.6;
  if (Math.abs(z) < 1.7 && Math.abs(x) > 7.5 && Math.abs(x) < WALL_IN.x1 - 2) z = z < 0 ? -2.6 : 2.6;
  out(0, TOMB.z, ...CENOTAPH); out(...SEAT);
  // the terrace: stay inside its railing when on top, and off its walls when below
  {
    const ax = Math.abs(x), sg = Math.sign(x) || 1;
    if (z < TERRACE.z1) { if (ax < TERRACE.x1) { x = sg * Math.min(ax, TERRACE.x1 - 1); if (ax > STEPS.hw - 0.5) z = Math.min(z, TERRACE.z1 - 0.95); } else x = sg * Math.max(ax, TERRACE.x1 + 0.65); }
    else if (z < STEPS.z1 && ax < STEPS.hw + 0.65) { if (ax > STEPS.hw - 0.5) x = sg * (ax < STEPS.hw + 0.1 ? STEPS.hw - 0.5 : STEPS.hw + 0.65); }
    if (z >= TERRACE.z1 && z < TERRACE.z1 + 0.6 && Math.abs(x) > STEPS.hw && ax < TERRACE.x1 + 0.6) z = TERRACE.z1 + 0.6;
  }
  return avoidTrees(x, z);
}
// slide round any tree in the way (used every frame while walking, so you curve past trunks)
export function avoidTrees(x, z) {
  for (const [tx, tz, tr] of TREES) {
    const dx = x - tx, dz = z - tz, d2 = dx * dx + dz * dz;
    if (d2 < tr * tr) { const d = Math.sqrt(d2) || 1e-3; x = tx + dx / d * tr; z = tz + (d2 ? dz / d : 1) * tr; }
  }
  return [x, z];
}

// ---------- textures ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repeat, repeat);
  return t;
}
function noise(g, s, n, colors, rmin, rmax, alpha, r) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + r() * 0.6);
    g.fillStyle = colors[(r() * colors.length) | 0];
    const rad = rmin + r() * (rmax - rmin);
    g.beginPath(); g.arc(r() * s, r() * s, rad, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
function makeTextures(maxAniso, simple) {
  const r = rng(7);
  // red sandstone masonry, four metres to a tile: courses of squared blocks of different lengths, each cut from its own bed, with fine joints.
  // Colour and relief are drawn apart, so a pale patch in the stone does not stand out as a bump
  const ashlar = (() => {
    const q = rng(7331), out = [], hs = [0.13, 0.17, 0.12, 0.16, 0.14, 0.15, 0.13]; let y = 0;
    for (const h of hs) { const n = 3 + (q() * 2 | 0), cut = []; let x = q() * 0.3; const w = Array.from({ length: n }, () => 0.7 + q() * 0.6), sum = w.reduce((a, b) => a + b); for (const v of w) { cut.push([x, v / sum]); x += v / sum; } for (const [bx, bw] of cut) out.push({ x: bx, y, w: bw, h, t: q(), seed: 1 + (q() * 1e6 | 0) }); y += h; }
    return out;
  })();
  const eachBlock = (s, fn) => { for (const b of ashlar) for (const o of b.x + b.w > 1 ? [0, -1] : [0]) fn((b.x + o) * s, b.y * s, b.w * s, b.h * s, b); };
  const sandstone = canvasTex(simple ? 512 : 1024, (g, s) => {
    const k = s / 1024, SHADES = ['#b4583a', '#ad5236', '#bb6042', '#a94e35', '#c06a4a', '#b25a3e', '#b9583b'];
    eachBlock(s, (x, y, w, h, b) => {
      const q = rng(b.seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = SHADES[(b.t * SHADES.length) | 0]; g.fillRect(x, y, w, h);
      // broad soft clouds of paler and deeper red
      for (let i = 0; i < 9; i++) { const cx = x + q() * w, cy = y + q() * h, rr = (30 + q() * 70) * k, c = q() < 0.5 ? '222,142,104' : '126,48,30', gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(${c},${0.08 + q() * 0.12})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
      // the beds the sand was laid down in: a few faint, nearly level lines in some of the blocks
      if (q() < 0.3) { const lean = (q() - 0.5) * 0.12; for (let i = 0; i < 4; i++) { const yy = y + q() * h; g.strokeStyle = q() < 0.5 ? 'rgba(236,170,132,.06)' : 'rgba(96,34,20,.05)'; g.lineWidth = (8 + q() * 14) * k; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + w / 2, yy + w * lean * 0.5 + (q() - 0.5) * 8 * k, x + w, yy + w * lean); g.stroke(); } }
      // pale flecks
      for (let i = 0, n = q() < 0.35 ? 16 : 3; i < n; i++) { g.fillStyle = `rgba(238,190,150,${0.12 + q() * 0.2})`; g.beginPath(); g.ellipse(x + q() * w, y + q() * h, (1.5 + q() * 4) * k, (1.2 + q() * 2.6) * k, q() * 3, 0, 7); g.fill(); }
      g.restore();
    });
    const q = rng(97); noise(g, s, simple ? 5000 : 15000, ['#9a452c', '#c97a5a', '#a54d31', '#d08a68'], 0.5 * k + 0.2, 1.5 * k + 0.2, 0.26, q);
    // joints: a thin dark line, with the light catching the edge below it
    eachBlock(s, (x, y, w, h) => { g.fillStyle = 'rgba(66,24,13,.5)'; g.fillRect(x, y, w, 2.2 * k); g.fillRect(x, y, 2 * k, h); g.fillStyle = 'rgba(246,196,158,.16)'; g.fillRect(x, y + 2.2 * k, w, 1.8 * k); });
  });
  const sandRelief = canvasTex(512, (g, s) => {
    const q = rng(98); eachBlock(s, (x, y, w, h, b) => { const v = 176 + b.t * 34 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); });
    noise(g, s, 7000, ['#999', '#ddd', '#aaa'], 0.5, 1.6, 0.35, q);
    eachBlock(s, (x, y, w, h) => { g.fillStyle = '#3a3a3a'; g.fillRect(x, y, w, 1.6); g.fillRect(x, y, 1.5, h); });
  });
  sandRelief.colorSpace = THREE.NoColorSpace;
  // walkways: eight-point stars and crosses cut from two shades of sandstone, a metre to each star, as laid in Mughal forecourts
  const paving = canvasTex(1024, (g, s) => {
    const q = rng(21), n = 4, c = s / n, R = c / 2;
    const starPath = (cx, cy, k = 1) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = (i % 2 ? R * 0.7654 : R) * k; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
    const tone = (a) => { g.fillStyle = q() < 0.5 ? `rgba(84,38,20,${q() * a})` : `rgba(250,205,165,${q() * a})`; };
    g.fillStyle = '#d3a17b'; g.fillRect(0, 0, s, s);
    // every cross its own shade (drawn as the square round it; the stars then cover the corners)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { tone(0.16); g.fillRect(x * c, y * c, c, c); }
    // stars sit on the corners of that grid; the ones on the edge are drawn on both sides so the pattern runs on
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const t1 = q(), t2 = q() * 0.17;
      for (const ox of x ? [0] : [0, s]) for (const oy of y ? [0] : [0, s]) {
        const cx = x * c + ox, cy = y * c + oy;
        starPath(cx, cy); g.fillStyle = '#bb7753'; g.fill(); g.fillStyle = t1 < 0.5 ? `rgba(84,38,20,${t2})` : `rgba(245,190,150,${t2})`; g.fill();
        g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(82,42,24,0.5)'; g.stroke();
        g.save(); g.translate(1.5, 2.5); starPath(cx, cy, 0.965); g.lineWidth = 2; g.strokeStyle = 'rgba(255,222,190,0.2)'; g.stroke(); g.restore();
      }
    }
    noise(g, s, 9000, ['#a9684a', '#dcae8a', '#b87757', '#e6bf9d', '#8f5438'], 0.8, 3, 0.26, q);
    // worn, darker patches here and there
    for (let i = 0; i < 26; i++) { const x = q() * s, y = q() * s, rr = 40 + q() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(80,42,26,${0.04 + q() * 0.07})`); gr.addColorStop(1, 'rgba(80,42,26,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  });
  const marble = canvasTex(256, (g, s) => {
    g.fillStyle = '#f2ede4'; g.fillRect(0, 0, s, s);
    noise(g, s, 900, ['#e8e1d6', '#faf7f1', '#e2dacd'], 2, 7, 0.4, r);
    g.strokeStyle = 'rgba(150,140,130,0.18)'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { g.beginPath(); let x = r() * s, y = 0; g.moveTo(x, y); while (y < s) { x += (r() - 0.5) * 30; y += 20; g.lineTo(x, y); } g.stroke(); }
  });
  const grass = canvasTex(512, (g, s) => {
    g.fillStyle = '#56782f'; g.fillRect(0, 0, s, s);
    noise(g, s, 9000, ['#4c6d29', '#638a37', '#6e933d', '#466426', '#7a9c46'], 0.7, 2.2, 0.5, r);
    // short blade strokes
    g.lineWidth = 1;
    for (let i = 0; i < 7000; i++) {
      const x = r() * s, y = r() * s, l = 2 + r() * 4;
      g.strokeStyle = r() < 0.5 ? 'rgba(140,180,80,0.35)' : 'rgba(30,55,18,0.35)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y - l); g.stroke();
    }
  });
  // Farmland as it grows by hand and plough: no two plots alike, none of them square, with earth banks and bushes between,
  // cart tracks along the larger divisions, and wheat, sugar cane, mustard, ploughed and resting ground side by side
  const field = canvasTex(simple ? 1024 : 1536, (g, S) => {
    const q = rng(58), s = 1024, TAU = Math.PI * 2; g.scale(S / s, S / s); g.fillStyle = '#75703f'; g.fillRect(0, 0, s, s);
    // boundaries wander, and meet themselves again at the edges of the tile
    const w = TAU / s, bend = (x, y) => [x + 13 * Math.sin(w * (2 * y + x) + 1) + 7 * Math.sin(w * (5 * y - 2 * x)), y + 13 * Math.sin(w * (2 * x - y) + 2.4) + 7 * Math.sin(w * (4 * x + 3 * y) + 0.7)];
    const line = (x0, y0, x1, y1, first = true) => { const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 22)); for (let i = 0; i <= n; i++) { const [x, y] = bend(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); i || !first ? g.lineTo(x, y) : g.moveTo(x, y); } };
    const round = (x, y, pad, draw) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) if (x + ox > -pad && x + ox < s + pad && y + oy > -pad && y + oy < s + pad) { g.save(); g.translate(ox, oy); draw(); g.restore(); } };
    const crops = [ // ground, rows, how strong the rows are, how often
      ['#a8944e', '#d3bd78', 0.34, 5], ['#b7a15a', '#8d7a3c', 0.26, 3], // ripening wheat
      ['#5b7433', '#3b5222', 0.42, 5], ['#6f8339', '#4f632a', 0.32, 4], // cane and green crops
      ['#96774f', '#6d5236', 0.36, 2], // fresh ploughland
      ['#8e8f45', '#c3b43c', 0.5, 2],  // mustard in flower
      ['#7f8048', '#9a9258', 0.12, 3], // resting, grazed
    ], bag = crops.flatMap((c) => Array(c[3]).fill(c));
    const plots = [], tracks = [], split = (x, y, a, b, d) => {
      if (d > 6 || (d > 4 && q() < 0.4)) { plots.push([x, y, a, b]); return; }
      const wide = a * (0.8 + q() * 0.4) > b, k = (wide ? a : b) * (0.32 + q() * 0.36);
      if (d < 3) tracks.push(wide ? [x + k, y, x + k, y + b, d] : [x, y + k, x + a, y + k, d]);
      if (wide) { split(x, y, k, b, d + 1); split(x + k, y, a - k, b, d + 1); } else { split(x, y, a, k, d + 1); split(x, y + k, a, b - k, d + 1); }
    };
    split(0, 0, s, s, 0);
    const bushes = [];
    for (const [x, y, a, b] of plots) {
      const [ground, rows, strong] = bag[(q() * bag.length) | 0], along = q() < 0.5, e = 2.2, seed = 1 + ((q() * 1e6) | 0);
      round(x + a / 2, y + b / 2, Math.max(a, b) / 2 + 24, () => {
        const z = rng(seed), plot = () => { g.beginPath(); line(x + e, y + e, x + a - e, y + e); line(x + a - e, y + e, x + a - e, y + b - e, false); line(x + a - e, y + b - e, x + e, y + b - e, false); line(x + e, y + b - e, x + e, y + e, false); g.closePath(); };
        g.save(); plot(); g.fillStyle = ground; g.fill(); g.clip();
        for (let i = 0; i < 7; i++) { // richer and poorer soil
          const cx = x + z() * a, cy = y + z() * b, R = 14 + z() * Math.min(a, b) * 0.6, gr = g.createRadialGradient(cx, cy, 0, cx, cy, R), c = z() < 0.5 ? '40,46,16' : '222,204,140'; gr.addColorStop(0, `rgba(${c},.2)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
        }
        g.strokeStyle = rows; g.lineWidth = 1.5; g.globalAlpha = strong; g.beginPath();
        for (let k = 3; k < (along ? a : b); k += 4.2) along ? line(x + k, y, x + k, y + b) : line(x, y + k, x + a, y + k);
        g.stroke(); g.restore(); g.globalAlpha = 0.5; plot(); g.strokeStyle = '#3f4720'; g.lineWidth = 1.2; g.stroke(); g.globalAlpha = 1;
      });
      if (q() < 0.62) for (let k = 0, side = q() < 0.5; k < (side ? a : b); k += 5 + q() * 17) bushes.push(side ? bend(x + k, y) : bend(x, y + k));
    }
    for (const [x0, y0, x1, y1, d] of [[0, 0, s, 0, 0], [0, 0, 0, s, 0], ...tracks]) for (const [c, lw] of [['#8b7450', 7.5 - d], ['#a98f66', 5 - d]]) round((x0 + x1) / 2, (y0 + y1) / 2, s, () => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); line(x0, y0, x1, y1); g.stroke(); });
    for (const [x, y] of bushes) { const R = 1.8 + q() * 3.2, dark = q(); round(x, y, 9, () => { g.fillStyle = 'rgba(28,30,10,.42)'; g.beginPath(); g.arc(x + R * 0.6, y + R * 0.6, R * 1.15, 0, TAU); g.fill(); g.fillStyle = dark < 0.5 ? '#4b6128' : '#5d7331'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,168,84,.55)'; g.beginPath(); g.arc(x - R * 0.3, y - R * 0.3, R * 0.5, 0, TAU); g.fill(); }); }
    noise(g, s, 3500, ['#55652c', '#9a9058', '#6d7a3c'], 0.8, 2.6, 0.16, q);
  });
  // terrace pavement: red sandstone panels framed by white marble bands, as on Mughal tomb plinths
  const plinth = canvasTex(1024, (g, s) => {
    const RED = '#b8603f', DEEP = '#9c4a30', BUFF = '#cf9468', WHITE = '#efe8dc', C = s / 2 + 26, H = s / 2 - 26; // centre and half width of the panel between the bands
    g.fillStyle = RED; g.fillRect(0, 0, s, s);
    const poly = (pts, fill, line, w) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
    const star = (cx, cy, R, q, n = 8, t = 0) => Array.from({ length: n * 2 }, (_, k) => { const a = t + k * Math.PI / n, d = k % 2 ? R * q : R; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; });
    // slab joints under the pattern
    g.strokeStyle = 'rgba(80,32,18,0.35)'; g.lineWidth = 3; for (let k = -1; k <= 1; k += 1) { g.beginPath(); g.moveTo(52, C + k * H * 0.5); g.lineTo(s, C + k * H * 0.5); g.stroke(); g.beginPath(); g.moveTo(C + k * H * 0.5, 52); g.lineTo(C + k * H * 0.5, s); g.stroke(); }
    // corners of the panel: quarter stars, so four panels make a whole one round each crossing
    g.save(); g.beginPath(); g.rect(52, 52, s - 52, s - 52); g.clip();
    for (const [x, y] of [[C - H, C - H], [C + H, C - H], [C - H, C + H], [C + H, C + H]]) { poly(star(x, y, H * 0.52, 0.765), DEEP, WHITE, 7); poly(star(x, y, H * 0.36, 0.765, 8, Math.PI / 8), BUFF, 'rgba(80,32,18,0.4)', 3); }
    g.restore();
    // the great star in the middle: rays of buff and deep red inside a marble outline
    const R = H * 0.8; poly(star(C, C, R, 0.765), DEEP, WHITE, 9);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, at = (d, o) => [C + Math.cos(a + o) * d, C + Math.sin(a + o) * d]; poly([at(R * 0.93, 0), at(R * 0.62, 0.3), at(R * 0.4, 0), at(R * 0.62, -0.3)], BUFF, 'rgba(80,32,18,0.4)', 3); }
    poly(star(C, C, R * 0.44, 0.765, 8, Math.PI / 8), RED, WHITE, 6); poly(star(C, C, R * 0.2, 0.62), WHITE);
    // weathering over everything, then the marble bands
    noise(g, s, 3500, ['#a9543a', '#c46e4c', '#9f4a31', '#cf8060'], 2, 7, 0.22, r);
    g.fillStyle = WHITE; g.fillRect(0, 0, s, 52); g.fillRect(0, 0, 52, s);
    g.save(); g.translate(26, 26); for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 4); g.fillRect(-46, -46, 92, 92); } g.restore();
    g.strokeStyle = 'rgba(120,100,80,0.35)'; g.lineWidth = 3; g.strokeRect(52, 52, s - 52, s - 52);
  });
  // hall floor: white marble with interlocking eight-point stars in sandstone and black stone
  const star = (g, cx, cy, R, fill) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? R * 0.72 : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
  const floor = canvasTex(512, (g, s) => {
    g.fillStyle = '#f1ebe1'; g.fillRect(0, 0, s, s);
    noise(g, s, 700, ['#e6dfd3', '#faf7f1'], 2, 6, 0.4, r);
    g.strokeStyle = '#6a5446'; g.lineWidth = 3;
    for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) star(g, cx, cy, s * 0.3, '#c27a58');
    for (const [cx, cy] of [[s / 2, 0], [0, s / 2], [s, s / 2], [s / 2, s]]) star(g, cx, cy, s * 0.14, '#5a4a40');
    g.strokeStyle = 'rgba(140,120,100,0.4)'; g.lineWidth = 2; g.strokeRect(1, 1, s - 2, s - 2);
  });
  // cenotaph: a row of slender flowering plants inlaid in coloured stone (pietra dura), between fine double lines
  const inlay = canvasTex(1024, (g, s) => {
    g.fillStyle = '#f5f1ea'; g.fillRect(0, 0, s, s); noise(g, s, 300, ['#ece6dc', '#fbf9f5'], 4, 16, 0.35, r);
    for (const y of [40, s - 40]) for (const [o, w, c] of [[-16, 5, '#3b3532'], [0, 12, '#b98a3a'], [16, 5, '#3b3532']]) { g.fillStyle = c; g.fillRect(0, y + o - w / 2, s, w); }
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * s / 4;
      g.save(); g.translate(x, s * 0.87); g.scale(3.6, 6.9); plant(g, i); g.restore();
      // a small bud on a curling stem between one plant and the next
      for (const ox of i === 3 ? [0, -s] : [0]) { g.save(); g.translate(x + s / 8 + ox, s * 0.87); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#5b7a45'; g.stroke(new Path2D('M0 0C14 -40 -14 -80 0 -128M0 -50C16 -58 24 -70 24 -84M0 -50C-16 -58 -24 -70 -24 -84')); g.fillStyle = '#b03a2c'; g.fill(new Path2D('M0 -120C-22 -134 -14 -164 0 -178C14 -164 22 -134 0 -120Z')); g.restore(); }
    }
  });
  // the carpets on the floor of the hall: rows of flowers on deep red, inside an indigo border
  const rug = canvasTex(simple ? 512 : 1024, (g, S) => {
    const W = 300, H = 460; g.scale(S / W, S / H); g.fillStyle = '#e2d3b0'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,96,60,.7)'; g.lineWidth = 0.9; for (let x = 1; x < W; x += 3) for (const [a, b] of [[0, 8], [H - 8, H]]) { g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); } // the fringe
    const band = (o, c) => { g.fillStyle = c; g.fillRect(o, o + 8, W - 2 * o, H - 16 - 2 * o); };
    band(0, '#5a1420'); band(5, '#c79a4e'); band(7, '#1f2c4c'); band(37, '#c79a4e'); band(39, '#5a1420'); band(43, '#c79a4e'); band(45, '#7d1a24');
    const put = (x, y, k, kind, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); plant(g, kind); g.restore(); }, q = rng(77);
    for (let j = 0; j < 7; j++) for (let i = 0; i < (j % 2 ? 4 : 5); i++) put(W / 2 + (i - (j % 2 ? 1.5 : 2)) * 41, 104 + j * 50, 0.4, (i + j) % 4 === 0 ? 3 : (i + j) % 2 ? 2 : 1);
    const posy = (x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#c79a4e'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * 11, 0, 6, 2.2, e * 0.5, 0, 7); g.fill(); } g.fillStyle = k ? '#b8443a' : '#ead9b4'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.cos(i * 1.047) * 5, Math.sin(i * 1.047) * 5, 4.4, 3, i * 1.047, 0, 7); g.fill(); } g.fillStyle = k ? '#ead9b4' : '#b8443a'; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); g.restore(); };
    for (let i = 0; i < 8; i++) for (const y of [30, H - 30]) posy(22 + i * 256 / 7, y, 0, i % 2);
    for (let i = 1; i < 11; i++) for (const x of [22, W - 22]) posy(x, 30 + i * 400 / 11, Math.PI / 2, (i + 1) % 2);
    for (let y = 8; y < H - 8; y += 1.5) { g.fillStyle = `rgba(${q() < 0.5 ? '0,0,0' : '255,230,190'},${0.03 + q() * 0.06})`; g.fillRect(0, y, W, 0.75); } // the weave
  });
  // the tall panels in the hall: a vase of flowers inlaid in white marble, after the carved and inlaid flowers of the great tombs
  const bloom = canvasTex(1024, (g, S) => {
    const s = 512, h = 1170; g.scale(S / s, S / h); g.fillStyle = '#f3ede2'; g.fillRect(0, 0, s, h); // drawn tall, stored square
    const v = rng(77); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(150,138,122,${0.05 + v() * 0.1})`; g.lineWidth = 1 + v() * 2; g.beginPath(); let x = v() * s, y = v() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (v() - 0.4) * 90; y += (v() - 0.3) * 90; g.lineTo(x, y); } g.stroke(); }
    const put = (x, y, k, kind, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); plant(g, kind); g.restore(); };
    const stem = (d) => { g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#5d7a45'; g.stroke(new Path2D(d)); g.lineWidth = 1.6; g.strokeStyle = '#b8862f'; g.stroke(new Path2D(d)); };
    // stems rise from the vase and curl outwards, mirrored left and right
    for (const m of [1, -1]) { g.save(); g.translate(256, 0); g.scale(m, 1);
      stem('M0 900C20 760 150 800 168 700'); stem('M0 880C10 640 130 640 128 500'); stem('M0 860C-6 520 70 470 74 330'); stem('M34 812C90 850 170 850 196 806');
      g.restore(); }
    stem('M256 900V250');
    for (const m of [-1, 1]) { put(256 + m * 168, 716, 1.35, 1, m * 0.22); put(256 + m * 128, 520, 1.45, 3, m * 0.16); put(256 + m * 74, 356, 1.3, 2, m * 0.08); put(256 + m * 196, 822, 0.95, 0, m * 0.5); put(256 + m * 62, 660, 1.1, 0, m * 0.1); }
    put(256, 300, 1.75, 0); put(256, 520, 1.25, 1); put(256, 770, 1.35, 2);
    // the vase, in red and gold stone
    const vase = new Path2D('M206 880C214 900 226 906 224 924C150 940 142 1010 196 1046C214 1058 222 1066 220 1084H292C290 1066 298 1058 316 1046C370 1010 362 940 288 924C286 906 298 900 306 880Z');
    g.fillStyle = '#a5402a'; g.fill(vase); g.lineWidth = 6; g.strokeStyle = '#b8862f'; g.stroke(vase);
    g.save(); g.clip(vase); g.fillStyle = '#d9b25a'; g.fillRect(140, 936, 232, 7); g.fillRect(140, 1030, 232, 7); for (let i = 0; i < 6; i++) { const x = 166 + i * 36; g.beginPath(); g.moveTo(x, 986 - 32); g.lineTo(x + 14, 986); g.lineTo(x, 986 + 32); g.lineTo(x - 14, 986); g.fill(); } g.restore();
    g.fillStyle = '#3c2f29'; g.fillRect(0, 1100, s, 6); g.fillStyle = '#b8862f'; g.fillRect(0, 1112, s, 10);
  });
  // jali: a carved stone lattice with daylight glowing through the holes
  // the hanging lamp in the hall: brass pierced with stars; `holes` is only the light that comes through them
  const pierced = (holes) => canvasTex(512, (g, s) => {
    g.fillStyle = holes ? '#000' : '#c8963a'; g.fillRect(0, 0, s, s);
    const n = 8, c = s / n, light = holes ? '#ffcf86' : '#ffe2a6';
    for (let j = 0; j < n; j++) for (let i = 0; i <= n; i++) {
      const x = (i + (j % 2) / 2) * c, y = (j + 0.5) * c;
      if (!holes) { star(g, x, y, c * 0.47, '#7d5519'); }
      star(g, x, y, c * 0.36, light);
      g.fillStyle = light; g.beginPath(); g.arc(x + c / 2, y, c * 0.07, 0, 7); g.fill();
    }
  });
  const lampMap = pierced(false), lampGlow = pierced(true);
  // the road to the gate: beaten earth with two cart ruts, stones, and grass creeping in from both sides
  const earth = canvasTex(512, (g, s) => {
    const q = rng(41), W2 = s * 2; // drawn so that top and bottom join
    g.fillStyle = '#b08a60'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) { const x = q() * s, y = q() * s, rr = 6 + q() * 30; g.fillStyle = q() < 0.5 ? 'rgba(214,180,134,.10)' : 'rgba(110,78,48,.09)'; for (const o of [-s, 0, s]) { g.beginPath(); g.ellipse(x, y + o, rr * 0.6, rr * 1.6, 0, 0, 7); g.fill(); } }
    for (const cx of [0.36, 0.64]) for (const [w, a] of [[46, 0.13], [30, 0.16], [15, 0.2]]) { g.strokeStyle = `rgba(84,56,32,${a})`; g.lineWidth = w; g.beginPath(); for (let y = -20; y <= s + 20; y += 8) g.lineTo(cx * s + Math.sin(y / s * Math.PI * 2) * 5, y); g.stroke(); }
    for (let i = 0; i < 420; i++) { const x = q() * s, y = q() * s, rr = 0.8 + q() * 2.4; g.fillStyle = 'rgba(70,46,26,.5)'; g.beginPath(); g.arc(x + 1, y + 1, rr, 0, 7); g.fill(); g.fillStyle = q() < 0.5 ? '#cfb48c' : '#a08462'; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    // tufts of grass on the verges and a thin line of it between the ruts
    for (let i = 0; i < 2600; i++) { const mid = i % 7 === 0, e = Math.pow(q(), 1.8) * 0.2, x = mid ? s * (0.5 + (q() - 0.5) * 0.09) : (q() < 0.5 ? e : 1 - e) * s, y = q() * s; g.strokeStyle = ['#6f7f35', '#5d6f2c', '#87914a'][(q() * 3) | 0]; g.globalAlpha = mid ? 0.45 : 0.85; g.lineWidth = 1.6; for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + (q() - 0.5) * 7, y + o - 5 - q() * 6); g.stroke(); } }
    g.globalAlpha = 1;
    // fade out at the sides
    const im = g.getImageData(0, 0, s, s), d = im.data; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const e = Math.min(x, s - x) / s + 0.025 * Math.sin(y / s * Math.PI * 6 + (x < s / 2 ? 0 : 2)) + 0.015 * Math.sin(y / s * Math.PI * 14); d[(y * s + x) * 4 + 3] = 255 * Math.max(0, Math.min(1, (e - 0.05) / 0.12)); } g.putImageData(im, 0, 0);
  });
  // pierced marble railing: interlaced hexagons cut right through the stone
  const railing = canvasTex(256, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#efe9dd'; g.fillRect(0, 0, s, s);
    const n = 4, c = s / n; g.globalCompositeOperation = 'destination-out';
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      for (const [ox, oy, R] of [[0, 0, 0.36], [0.5, 0.5, 0.36], [0.5, 0, 0.12], [0, 0.5, 0.12]]) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g.lineTo((i + ox) * c + Math.cos(a) * c * R, (j + oy) * c + Math.sin(a) * c * R); } g.fill(); }
    }
    g.globalCompositeOperation = 'source-over';
  });
  // a leaf of the great wooden gate: planks, iron bands and brass studs
  const door = canvasTex(512, (g, s) => {
    const q = rng(42); g.fillStyle = '#5b3820'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 6; i++) { const x = i * s / 6; g.fillStyle = ['#5e3a21', '#543319', '#653f25'][i % 3]; g.fillRect(x, 0, s / 6, s); for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(35,18,8,${0.1 + q() * 0.18})`; g.lineWidth = 1 + q() * 1.5; g.beginPath(); const gx = x + q() * s / 6; g.moveTo(gx, 0); g.bezierCurveTo(gx + (q() - 0.5) * 12, s * 0.3, gx + (q() - 0.5) * 12, s * 0.7, gx, s); g.stroke(); } g.fillStyle = 'rgba(20,10,4,.75)'; g.fillRect(x - 1.5, 0, 3, s); }
    for (let j = 0; j < 7; j++) { const y = (j + 0.5) * s / 7; g.fillStyle = '#2c231c'; g.fillRect(0, y - 11, s, 22); g.fillStyle = 'rgba(255,230,190,.14)'; g.fillRect(0, y - 11, s, 3);
      for (let i = 0; i < 12; i++) { const x = (i + 0.5) * s / 12, gr = g.createRadialGradient(x - 3, y - 3, 1, x, y, 9); gr.addColorStop(0, '#ffe9ae'); gr.addColorStop(0.5, '#c8963a'); gr.addColorStop(1, '#6d4a16'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fill(); } }
  });
  const jaliMap = canvasTex(256, (g, s) => {
    g.fillStyle = '#fff4dc'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#b3a58e'; g.strokeStyle = '#8f826d'; g.lineWidth = 3;
    const n = 4, c = s / n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { star(g, i * c, j * c, c * 0.42, '#b3a58e'); g.beginPath(); g.arc(i * c + c / 2, j * c + c / 2, c * 0.13, 0, 7); g.fill(); g.stroke(); }
    g.strokeStyle = '#b3a58e'; g.lineWidth = c * 0.12; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, s); g.stroke(); g.beginPath(); g.moveTo(0, i * c); g.lineTo(s, i * c); g.stroke(); }
  });
  // inlaid frieze: eight-point stars of red sandstone and black stone set in white marble, one star to a tile
  const frieze = canvasTex(128, (g, s) => {
    g.fillStyle = '#efe7d9'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#efe7d9'; g.lineWidth = 3;
    g.fillStyle = '#3c2f29'; for (const x of [0, s]) { g.beginPath(); g.moveTo(x - 20, s / 2); g.lineTo(x, s / 2 - 30); g.lineTo(x + 20, s / 2); g.lineTo(x, s / 2 + 30); g.closePath(); g.fill(); }
    star(g, s / 2, s / 2, s * 0.36, '#a94a2e'); star(g, s / 2, s / 2, s * 0.17, '#efe7d9');
    g.fillStyle = '#3c2f29'; g.beginPath(); g.arc(s / 2, s / 2, 6, 0, 7); g.fill();
    g.fillStyle = '#a94a2e'; g.fillRect(0, 5, s, 6); g.fillRect(0, s - 11, s, 6);
  });
  // kangura: the band that crowns the buildings at Humayun's Tomb. White marble leaves stand up into red sandstone while red
  // leaves hang down into white, half a leaf along, so that each colour is the gap between the other. One leaf to a tile
  const kangura = canvasTex(256, (g, s) => {
    const RED = '#983f28', WHITE = '#f1ebdf', H = 1.5; // the tile is drawn one wide and H high
    g.scale(s, s / H); g.fillStyle = RED; g.fillRect(0, 0, 1, H); const mid = H / 2; g.fillStyle = WHITE; g.fillRect(0, mid, 1, 0.62);
    const leaf = (x, up, c) => { g.fillStyle = c; const y = (d) => mid - up * d;
      for (const [dx, d, R] of [[0, 0.46, 0.13], [-0.2, 0.345, 0.145], [0.2, 0.345, 0.145], [-0.325, 0.15, 0.145], [0.325, 0.15, 0.145], [0, 0.25, 0.22]]) { g.beginPath(); g.arc(x + dx, y(d), R, 0, 7); g.fill(); }
      g.beginPath(); g.moveTo(x - 0.07, y(0.56)); g.quadraticCurveTo(x - 0.02, y(0.59), x, y(0.63)); g.quadraticCurveTo(x + 0.02, y(0.59), x + 0.07, y(0.56)); g.fill(); // its tip
      g.fillRect(x - 0.2, Math.min(y(0.2), y(-0.02)), 0.4, 0.22); };
    leaf(0.5, 1, WHITE); leaf(0, -1, RED); leaf(1, -1, RED);
  });
  // painted ceiling of the hall: a great star rosette, like those under Mughal domes. One quarter is drawn, with the centre in a corner, and mirrored
  const ceiling = canvasTex(512, (g, s) => {
    g.fillStyle = '#efe2c8'; g.fillRect(0, 0, s, s);
    const petals = (n, r0, r1, w, fill, line, off = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + off) / n * Math.PI * 2); g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo((r0 + r1) / 2, -w, r1, 0); g.quadraticCurveTo((r0 + r1) / 2, w, r0, 0); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2.5; g.stroke(); } g.restore(); } };
    const ring = (r, w, c) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    g.beginPath(); g.arc(0, 0, 440, 0, 7); g.fillStyle = '#a5452b'; g.fill();
    petals(32, 300, 436, 24, '#efe2c8', '#c99a3e'); petals(32, 330, 412, 11, '#2f5b57');
    g.beginPath(); g.arc(0, 0, 312, 0, 7); g.fillStyle = '#24504e'; g.fill();
    petals(16, 120, 308, 46, '#e9d7b0', '#c99a3e'); petals(16, 160, 286, 24, '#a5452b'); petals(16, 196, 312, 20, '#c99a3e', null, 0.5);
    g.beginPath(); g.arc(0, 0, 132, 0, 7); g.fillStyle = '#efe2c8'; g.fill();
    petals(16, 24, 128, 17, '#a5452b', '#c99a3e'); g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fillStyle = '#c99a3e'; g.fill();
    ring(440, 7, '#c99a3e'); ring(312, 7, '#c99a3e'); ring(132, 5, '#c99a3e');
    // corners: a smaller flower, and a border round the edge
    g.save(); g.translate(s - 78, s - 78); petals(16, 10, 58, 9, '#a5452b', '#c99a3e'); ring(64, 4, '#c99a3e'); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fillStyle = '#24504e'; g.fill(); g.restore();
    g.fillStyle = '#a5452b'; g.fillRect(s - 14, 0, 14, s); g.fillRect(0, s - 14, s, 14);
  });
  ceiling.wrapS = ceiling.wrapT = THREE.MirroredRepeatWrapping;
  // carved stone screens in the bays outside: a lattice of six-sided holes with small stars between them, cut right through.
  // The holes are dark by day; `screenGlow` is the same holes alone, for the lamplight behind them at night
  const screenDraw = (glow) => (g, s) => {
    const hole = (x, y, R, n, a0, k = 1) => { const p = new Path2D(); for (let i = 0; i < n * (k < 1 ? 2 : 1); i++) { const q = a0 + i * Math.PI * 2 / (n * (k < 1 ? 2 : 1)), rr = k < 1 && i % 2 ? R * k : R; p.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } p.closePath(); return p; };
    g.fillStyle = glow ? '#000' : '#dccdb8'; g.fillRect(0, 0, s, s); if (!glow) noise(g, s, 900, ['#c9b79e', '#efe4d2', '#d2c0a6'], 1, 4, 0.3, rng(12));
    const h = s / 2, cells = []; // a hexagon in the middle of every cell and every other row moved along by half
    for (let j = -1; j < 4; j++) for (let i = -1; i < 4; i++) cells.push([i * h + (j & 1 ? h / 2 : 0) + h / 4, j * h + h / 2]);
    const holes = []; for (const [x, y] of cells) { holes.push(hole(x, y, h * 0.42, 6, Math.PI / 6)); for (const e of [-1, 1]) holes.push(hole(x + h / 2, y + e * h * 0.13, h * 0.1, 3, e * Math.PI / 2)); }
    for (const p of holes) {
      if (glow) { g.fillStyle = '#ffe9bf'; g.fill(p); continue; }
      g.lineWidth = s / 42; g.strokeStyle = 'rgba(120,92,66,.5)'; g.stroke(p); g.fillStyle = '#4a3322'; g.fill(p); // the thickness of the stone, lit from the upper left
      g.save(); g.clip(p); g.translate(s / 60, s / 45); g.fillStyle = '#0d0604'; g.fill(p); g.restore();
    }
  };
  const screen = canvasTex(256, screenDraw(false)), screenGlow = canvasTex(256, screenDraw(true));
  // the gateway's passage, unrolled: x runs through the gate (10 m), y from the ground up one wall to the crown of the vault.
  // Panels of flowers on the walls, a band of stars, and a net of red and cream stars over the vault
  const passage = canvasTex(1024, (g, s) => {
    const W = 10, H = PASSAGE; g.translate(0, s); g.scale(s / W, -s / H);
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, RED = '#a5452b', CREAM = '#f1e6d0', GOLD = '#c99a3e', TEAL = '#24504e';
    rect(0, 0, W, H, '#b5553a');
    rect(0, 0, W, 1.15, CREAM); rect(0, 1.15, W, 0.07, GOLD); rect(0, 0.98, W, 0.06, RED); rect(0, 0, W, 0.14, RED);
    for (let i = 0; i < 14; i++) { g.save(); g.translate((i + 0.5) * W / 14, 0.2); g.scale(0.0076, -0.0076); plant(g, i % 4); g.restore(); }
    for (const x of [1.8, 5, 8.2]) {
      const shape = (w, h, y) => { g.beginPath(); archPoints(x, y, w, h, 12).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y)); g.closePath(); };
      shape(2.7, 4.75, 1.45); g.fillStyle = CREAM; g.fill(); shape(2.5, 4.56, 1.54); g.fillStyle = TEAL; g.fill(); shape(2.38, 4.44, 1.6); g.fillStyle = GOLD; g.fill(); shape(2.3, 4.36, 1.64); g.fillStyle = CREAM; g.fill();
      g.save(); g.clip(); g.translate(x, 1.66); g.scale(1, -1); g.drawImage(bloom.image, -1.02, -4.2, 2.04, 4.2); g.restore();
    }
    // the band where the vault springs
    rect(0, 6.45, W, 0.85, CREAM); rect(0, 6.45, W, 0.09, RED); rect(0, 7.21, W, 0.09, RED); rect(0, 6.57, W, 0.035, GOLD); rect(0, 7.145, W, 0.035, GOLD);
    const star = (x, y, r, c, q = 0.7654) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? r * q : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fillStyle = c; g.fill(); };
    const flower = (x, y, r, n, c, heart) => { for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate((i + 0.5) / n * Math.PI * 2); g.beginPath(); g.moveTo(r * 0.15, 0); g.quadraticCurveTo(r * 0.6, -r * 0.34, r, 0); g.quadraticCurveTo(r * 0.6, r * 0.34, r * 0.15, 0); g.fillStyle = c; g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fillStyle = heart; g.fill(); };
    for (let i = 0; i < 16; i++) { const x = (i + 0.5) * W / 16; star(x, 6.875, 0.2, RED, 0.6); star(x, 6.875, 0.09, CREAM); g.save(); g.translate(i * W / 16, 6.875); g.rotate(Math.PI / 4); rect(-0.07, -0.07, 0.14, 0.14, TEAL); g.restore(); }
    // the vault: stars of eight points touching tip to tip, crosses between them, with a star exactly on the crown
    g.save(); g.beginPath(); g.rect(0, 7.3, W, H - 7.3); g.clip(); rect(0, 7.3, W, H, RED);
    const c = W / 7, R = c / 2; for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
      const x = (i + 0.5) * c, y = H - j * c; star(x, y, R * 1.035, GOLD); star(x, y, R * 0.98, CREAM); star(x, y, R * 0.8, (i + j) % 2 ? TEAL : RED); star(x, y, R * 0.73, CREAM);
      flower(x, y, R * 0.6, 8, (i + j) % 2 ? RED : TEAL, GOLD); for (const e of [0, c]) flower(i * c + e, y - R, R * 0.42, 4, '#ecd9b2', GOLD);
    }
    g.restore();
  });
  passage.wrapT = THREE.MirroredRepeatWrapping;
  for (const t of [screen, screenGlow, passage, bloom, sandstone, sandRelief, paving, marble, grass, field, plinth, floor, inlay, rug, jaliMap, earth, door, railing, frieze, kangura, ceiling]) t.anisotropy = maxAniso;
  return { screen, screenGlow, passage, bloom, sandstone, sandRelief, paving, marble, grass, field, plinth, floor, inlay, rug, jaliMap, lampMap, lampGlow, earth, door, railing, frieze, kangura, ceiling };
}

// ---------- geometry helpers ----------
const TILE = 4;
function box(w, h, d, x, y, z, tile = TILE) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const su = [d, d, w, w, w, w], sv = [h, h, d, d, h, h];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su[f] / tile, uv.getY(i) * sv[f] / tile);
  }
  g.translate(x, y, z);
  return g;
}
function boxFrom(x0, x1, y0, y1, z0, z1, tile) { return box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, tile); }

function archPoints(cx, y0, w, h, seg = 8) {
  const ys = y0 + h - w * 0.62, top = y0 + h, l = cx - w / 2, rgt = cx + w / 2;
  const pts = [new THREE.Vector2(l, y0), new THREE.Vector2(l, ys)];
  const c1 = new THREE.CubicBezierCurve(new THREE.Vector2(l, ys), new THREE.Vector2(l, ys + (top - ys) * 0.55), new THREE.Vector2(cx - w * 0.16, top - (top - ys) * 0.22), new THREE.Vector2(cx, top));
  const c2 = new THREE.CubicBezierCurve(new THREE.Vector2(cx, top), new THREE.Vector2(cx + w * 0.16, top - (top - ys) * 0.22), new THREE.Vector2(rgt, ys + (top - ys) * 0.55), new THREE.Vector2(rgt, ys));
  pts.push(...c1.getPoints(seg).slice(1), ...c2.getPoints(seg).slice(1), new THREE.Vector2(rgt, y0));
  return pts;
}
// the inside of the gateway's arch, wall to wall, as one painted surface; PASSAGE is half its length across, ground to crown
const GATE_IN = archPoints(0, 0, 6.94, 11.47, 20), GATE_RUN = GATE_IN.map((p, i) => (i ? p.distanceTo(GATE_IN[i - 1]) : 0)); for (let i = 1; i < GATE_RUN.length; i++) GATE_RUN[i] += GATE_RUN[i - 1];
const PASSAGE = GATE_RUN[GATE_RUN.length - 1] / 2;
function passageGeo(depth) {
  const pos = [], uv = [], idx = [];
  GATE_IN.forEach((p, i) => { for (const e of [0, 1]) { pos.push(p.x, p.y, 0.04 + e * (depth - 0.08)); uv.push(e, GATE_RUN[i] / PASSAGE); } if (i) { const n = i * 2 - 2; idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function archBandGeo(ow, oh, iw, ih) {
  const outer = archPoints(0, 0, ow, oh), inner = archPoints(0, 0, iw, ih).reverse();
  return new THREE.ShapeGeometry(new THREE.Shape([...outer, ...inner]));
}
function archShapeGeo(w, h, seg = 8) { return new THREE.ShapeGeometry(new THREE.Shape(archPoints(0, 0, w, h, seg))); }
// a raised moulding round an arch, `out` wide on every side and `deep` proud of the wall
function mouldingGeo(w, h, out, deep) {
  const s = new THREE.Shape(archPoints(0, -out, w + out * 2, h + out * 2.1, 16)); s.holes.push(new THREE.Path(archPoints(0, 0, w, h, 16).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2); return g;
}
// the vault in the head of a great arch: it curves back from the arch (w x h, at z = front) to a smaller one round the
// window over the door, in a net of diamond hollows. Gives the hollows, the ribs between them, and the ledge it springs from
function netVaultGeos(w, h, iw, ih, front, cols = 12, rows = 6) {
  const spring = h - w * 0.62, run = (pts) => { const at = [0]; pts.forEach((p, i) => { if (i) at.push(at[i - 1] + p.distanceTo(pts[i - 1])); }); const all = at[at.length - 1];
    return (t) => { const d = t * all; let i = 1; while (i < at.length - 1 && at[i] < d) i++; return pts[i - 1].clone().lerp(pts[i], (d - at[i - 1]) / (at[i] - at[i - 1])); }; };
  const out = run(archPoints(0, 0, w, h, 24).slice(1, -1)), inn = run(archPoints(0, spring, iw, ih, 24)), eye = new THREE.Vector3(0, spring + 0.6, front + 1.6);
  const P = (i, j, sink = 0) => { const q = j / rows * Math.PI / 2, t = THREE.MathUtils.clamp(i / cols, 0, 1), p = out(t).lerp(inn(t), 1 - Math.cos(q)), v = new THREE.Vector3(p.x, p.y, front - (front - 0.05) * Math.sin(q)); return sink ? v.add(v.clone().sub(eye).normalize().multiplyScalar(sink)) : v; };
  const solid = (list) => { const g = new THREE.BufferGeometry(), pos = [], uv = [], n = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Vector3();
    for (let [a, b, d] of list) { n.crossVectors(e.subVectors(b, a), c.subVectors(d, a)); if (n.lengthSq() < 1e-8) continue; if (n.dot(e.subVectors(eye, a)) < 0) [b, d] = [d, b]; for (const q of [a, b, d]) { pos.push(q.x, q.y, q.z); uv.push(q.x / 2, (q.y + q.z) / 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  const cells = [], ribs = [], t = new THREE.Vector3(), side = new THREE.Vector3();
  const rib = (a, b) => { side.crossVectors(t.subVectors(b, a), new THREE.Vector3().subVectors(eye, a)).normalize().multiplyScalar(0.032); if (a.distanceTo(b) < 0.02) return; const q = [a.clone().add(side), a.clone().sub(side), b.clone().sub(side), b.clone().add(side)]; ribs.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); };
  for (let j = -1; j < rows; j++) for (let i = 0; i <= cols; i++) { // each diamond stands on (x, j) and reaches two rows up
    const x = i + (((j + 2) % 2) ? 0.5 : 0), lo = Math.max(j, 0), hi = Math.min(j + 2, rows); if (x - 0.5 > cols) continue;
    const flatLo = j < 0, flatHi = j + 2 > rows, L = P(x - 0.5, j + 1), R = P(x + 0.5, j + 1), D = P(x, lo), U = P(x, hi), mid = P(THREE.MathUtils.clamp(x, 0.12, cols - 0.12), (lo + hi) / 2, 0.15);
    const ring = flatLo ? [L, R, U] : flatHi ? [L, D, R] : [L, D, R, U]; if (flatLo || flatHi) mid.lerp(P(x, j + 1), 0.5);
    ring.forEach((p, k) => cells.push([p, ring[(k + 1) % ring.length], mid]));
    for (const e of [L, R]) { if (!flatLo) rib(P(x, lo, -0.02), P(e === L ? x - 0.5 : x + 0.5, j + 1, -0.02)); }
    if (j + 2 <= rows) for (const q of [-0.5, 0.5]) if (flatLo) rib(P(x, hi, -0.02), P(x + q, j + 1, -0.02));
  }
  const ledge = [-1, 1].map((sx) => { const pts = [new THREE.Vector2(sx * w / 2, 0), new THREE.Vector2(0, 0), new THREE.Vector2(0, -0.14)]; for (let k = 8; k >= 0; k--) { const p = P(sx < 0 ? 0 : cols, k / 8 * rows); pts.push(new THREE.Vector2(p.x - sx * 0.1, -p.z - 0.06)); } const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.2, bevelEnabled: false }); return g.rotateX(-Math.PI / 2).translate(0, spring - 0.2, 0); });
  return { cells: solid(cells), ribs: solid(ribs), ledge, spring };
}
// a band of inlaid stars, w long and h high, centred on (x, y); always a whole number of stars
function friezeGeo(w, h, x, y, z = 0) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, n = Math.max(1, Math.round(w / h));
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  return g.translate(x, y, z);
}
// a length of the leaf-pattern parapet (kangura): w long and h high, standing on (0, y); always a whole number of leaves
function kanguraGeo(w, h, y, z) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, n = Math.max(1, Math.round(w / (h * 0.667)));
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  return g.translate(0, y + h / 2, z);
}
// the six-pointed star set above Mughal arches
function hexStarGeo(R, x, y, z) {
  const pts = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + Math.PI / 2, r = i % 2 ? R * 0.577 : R; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  return new THREE.ShapeGeometry(new THREE.Shape(pts)).translate(x, y, z);
}
// a thin rectangular marble line, w x h, standing on (x, y)
function frameGeos(w, h, x, y, t, z) {
  const P = (pw, ph, px, py) => new THREE.PlaneGeometry(pw, ph).translate(px, py, z);
  return [P(w, t, x, y + t / 2), P(w, t, x, y + h - t / 2), P(t, h - 2 * t, x - w / 2 + t / 2, y + h / 2), P(t, h - 2 * t, x + w / 2 - t / 2, y + h / 2)];
}
// a flat panel w x h with an arched opening, extruded by depth along +z
function archedPanel(w, h, depth, aw, ah, ay = 0, bays = []) { // bays: more arched openings, as [x, y, w, h]
  let s;
  if (ay === 0) {
    // the opening reaches the ground: trace it as part of the outline (a hole touching the edge is not cut)
    s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), ...archPoints(0, 0, aw, ah), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)]);
  } else {
    s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)]);
    s.holes.push(new THREE.Path(archPoints(0, ay, aw, ah).reverse()));
  }
  for (const [x, y, bw, bh] of bays) s.holes.push(new THREE.Path(archPoints(x, y, bw, bh, 16).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  return g;
}
const leafShape = (g, x, y, a, len, wid, shade, mask) => {
  g.save(); g.translate(x, y); g.rotate(a);
  const v = Math.round(255 * shade);
  g.fillStyle = mask ? '#fff' : `rgb(${v},${v},${Math.round(v * 0.9)})`;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.4, -wid, len, 0); g.quadraticCurveTo(len * 0.4, wid, 0, 0); g.fill();
  if (!mask) { g.strokeStyle = 'rgba(255,255,220,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.9, 0); g.stroke(); }
  g.restore();
};
// a tile packed with overlapping leaves, dark in the gaps: the surface of crowns and bushes under their real leaves
function foliageTile(needles) {
  return canvasTex(512, (g, s) => {
    const q = rng(needles ? 32 : 31), N = needles ? 1500 : 900;
    g.fillStyle = 'rgb(112,118,104)'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < N; i++) {
      const x = q() * s, y = q() * s, a = needles ? -Math.PI / 2 + (q() - 0.5) * 0.9 : q() * 6.283, len = s * (needles ? 0.07 + q() * 0.05 : 0.09 + q() * 0.05), k = i / N, sh = 0.6 + k * 0.3 + q() * 0.1;
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) if (x + ox > -len && x + ox < s + len && y + oy > -len && y + oy < s + len) leafShape(g, x + ox, y + oy, a, len, len * (needles ? 0.13 : 0.3), sh, false);
    }
  });
}
// lay a tile over a lumpy shape without stretching: each triangle takes it from the side it faces most
function boxUV(g, k) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), A = new THREE.Vector3(), B2 = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B2.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); B2.cross(C);
    const x = Math.abs(B2.x), y = Math.abs(B2.y), z = Math.abs(B2.z);
    for (let j = i; j < i + 3; j++) uv.set(x > y && x > z ? [p.getZ(j) * k, p.getY(j) * k] : y > z ? [p.getX(j) * k, p.getZ(j) * k] : [p.getX(j) * k, p.getY(j) * k], j * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// a carved lotus: rings of [petals, turn, r0, y0, r1, y1, half width]. Each petal is a thin curved leaf of stone,
// pointed at the tip and a little hollow along the middle
function lotusGeo(rings, core, R = 5, H = 2) { // R rows along each petal, H columns either side of its middle
  const parts = [lathe(core, R * 4)];
  for (const [n, off, r0, y0, r1, y1, W] of rings) for (let i = 0; i < n; i++) {
    const a = (i + off) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    for (const top of [1, 0]) {
      const pos = [], idx = [], C = H * 2 + 1;
      for (let q = 0; q <= R; q++) for (let v = -H; v <= H; v++) {
        const t = q / R, u = v / H, w = W * (q === R ? 0 : Math.pow(Math.sin(Math.PI * (0.22 + 0.78 * t)), 0.7)), r = r0 + (r1 - r0) * Math.sin(t * 1.45) / Math.sin(1.45);
        const y = y0 + (y1 - y0) * Math.pow(t, 1.7) + w * 0.28 * u * u + (top ? 0.12 * W * (1 - u * u) * (1 - t * t) : 0);
        pos.push(ca * r - sa * w * u, y, sa * r + ca * w * u);
      }
      for (let q = 0; q < R; q++) for (let v = 0; v < H * 2; v++) { const k = q * C + v; idx.push(...(top ? [k, k + 1, k + C, k + 1, k + C + 1, k + C] : [k, k + C, k + 1, k + 1, k + C, k + C + 1])); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, j) => j % 3 ? [] : [pos[j] * 0.5, pos[j + 2] * 0.5]), 2));
      parts.push(g);
    }
  }
  return mergeGeometries(parts.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
}
function lathe(profile, seg = 32) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}
// a moulded block: rows of [half width, half length, height], from the bottom up, closed on top; tile in metres; whole: a pattern twice as wide as high, never cut at the corners
function tierGeo(rows, tile, whole = false) {
  const pos = [], uv = [], C = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const quad = (p, t) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); uv.push(...t[i]); } };
  let v = 0; for (let k = 1; k < rows.length; k++) {
    const [a, b] = [rows[k - 1], rows[k]], d = Math.hypot(b[0] - a[0], b[2] - a[2]) / tile;
    for (let c = 0; c < 4; c++) { const p = C[c], q = C[(c + 1) % 4], L = 2 * (c % 2 ? a[1] : a[0]) / tile, n = whole ? Math.max(0.25, Math.round(L * 2) / 4) : L; quad([[p[0] * a[0], a[2], p[1] * a[1]], [q[0] * a[0], a[2], q[1] * a[1]], [q[0] * b[0], b[2], q[1] * b[1]], [p[0] * b[0], b[2], p[1] * b[1]]], [[0, v], [n, v], [n, v + d], [0, v + d]]); }
    v += d;
  }
  const [x, z, y] = rows[rows.length - 1]; quad(C.map((p) => [p[0] * x, y, p[1] * z]), C.map((p) => [p[0] * x / tile, p[1] * z / tile]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
function domeGeo(r, h, seg = 32) {
  return lathe([[r * 0.92, 0], [r * 1.02, h * 0.18], [r * 1.05, h * 0.32], [r * 0.97, h * 0.5], [r * 0.78, h * 0.68], [r * 0.5, h * 0.84], [r * 0.2, h * 0.95], [0.001, h]], seg);
}

class Builder {
  constructor() { this.parts = {}; }
  add(key, geo, matrix) {
    if (matrix) geo.applyMatrix4(matrix);
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    (this.parts[key] ||= []).push(g);
  }
  build(mats, scene, opts = {}) {
    const meshes = [];
    for (const [k, list] of Object.entries(this.parts)) {
      const m = new THREE.Mesh(mergeGeometries(list), mats[k]);
      m.castShadow = opts.cast?.includes(k) ?? true; m.receiveShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m); meshes.push(m);
    }
    return meshes;
  }
}
const M4 = () => new THREE.Matrix4();

// ---------- materials with swaying foliage ----------
const shared = { uTime: { value: 0 }, uFill: { value: 0.3 } };
function swayMaterial(params, amount, leafy = false, cards = false) {
  const m = new THREE.MeshLambertMaterial(params);
  m.customProgramCacheKey = () => `sway ${amount} ${leafy} ${cards}`; // or plants would share one another's sway
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime; sh.uniforms.uFill = shared.uFill;
    // leaf cards are lit like the crown they sit on, whichever side of the card you see
    if (cards) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    if (leafy) {
      // clumps of leaves: light and dark patches in world space, plus a sun-warm tint on top
      sh.fragmentShader = 'varying vec3 vLeaf;\nfloat lh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat ln(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);\n return mix(mix(mix(lh(i), lh(i+vec3(1,0,0)), f.x), mix(lh(i+vec3(0,1,0)), lh(i+vec3(1,1,0)), f.x), f.y), mix(mix(lh(i+vec3(0,0,1)), lh(i+vec3(1,0,1)), f.x), mix(lh(i+vec3(0,1,1)), lh(i+vec3(1,1,1)), f.x), f.y), f.z); }\n' +
        sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float leaves = ln(vLeaf * 2.2) * 0.6 + ln(vLeaf * 6.5) * 0.4;
        diffuseColor.rgb *= 0.72 + leaves * 0.55;
        diffuseColor.rgb += vec3(0.05, 0.04, -0.01) * smoothstep(0.6, 1.0, leaves);`)
        // daylight finding its way through the leaves, in the tree's own colour, so the shaded side glows softly and is never black
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFill;').replace(/^/, 'uniform float uFill;\n');
      sh.vertexShader = 'varying vec3 vLeaf;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        #ifdef USE_INSTANCING
        vLeaf = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
        vLeaf = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    }
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 ip = instanceMatrix[3].xyz;
      #else
      vec3 ip = vec3(0.0);
      #endif
      float hh = max(position.y, 0.0);
      float ph = ip.x * 0.37 + ip.z * 0.23;
      transformed.x += (sin(uTime * 1.3 + ph) + 0.4 * sin(uTime * 2.9 + ph * 1.7)) * ${amount.toFixed(4)} * hh;
      transformed.z += cos(uTime * 1.1 + ph * 1.3) * ${(amount * 0.7).toFixed(4)} * hh;`);
  };
  return m;
}

// in the shade of the trees, small pools of sunlight come through the leaves and shift about as they stir
function dappled(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.customProgramCacheKey = () => 'dappled ' + key;
  m.onBeforeCompile = (sh, rd) => {
    before?.call(m, sh, rd); sh.uniforms.uSpot = shared.uFill; sh.uniforms.uSpotT = shared.uTime;
    sh.vertexShader = 'varying vec2 vSpot;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
      vSpot = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;
      #else
      vSpot = (modelMatrix * vec4(transformed, 1.0)).xz;
      #endif`);
    sh.fragmentShader = `varying vec2 vSpot; uniform float uSpot, uSpotT;
      vec2 sh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh2(i).x, sh2(i + vec2(1, 0)).x, f.x), mix(sh2(i + vec2(0, 1)).x, sh2(i + vec2(1, 1)).x, f.x), f.y); }
      float sunSpots(vec2 p, float t){ // ragged flecks of many sizes, gathered where the leaves are thin
        p += 0.05 * vec2(sin(t * 0.6 + p.y * 0.7), cos(t * 0.5 + p.x * 0.6)); vec2 w = p + 0.55 * vec2(sn(p * 2.3), sn(p * 2.3 + 9.1));
        float thin = smoothstep(0.38, 0.72, sn(p * 0.42 + 3.7)), a = sn(w * 1.5), b = sn(w * 3.6 + 5.0);
        return smoothstep(0.62, 0.8, a * 0.62 + b * 0.38 + thin * 0.13) * (0.35 + 0.65 * thin) + 0.35 * smoothstep(0.7, 0.85, sn(w * 6.5 + 2.0)) * thin; }
      ` + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float shade = 1.0 - smoothstep(0.12, 0.6, reflectedLight.directDiffuse.g / (diffuseColor.g + 0.001));
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.92, 0.66) * (0.10 + 1.25 * sunSpots(vSpot * 1.35, uSpotT)) * shade * uSpot * 3.2; }`);
  };
  return m;
}

// the colours of the clear sky, low down, above that and overhead, in the direction v: for the sky and for plain water under it
const SKY_COLOURS = `void skyColours(vec3 v, vec3 sunAt, float ni, float du, float da, out vec3 hor, out vec3 mid, out vec3 zen){
        zen = mix(vec3(0.20,0.42,0.78), vec3(0.008,0.014,0.045), ni), hor = mix(vec3(0.98,0.84,0.62), vec3(0.045,0.062,0.125), ni), mid = mix(vec3(0.50,0.66,0.86), vec3(0.022,0.036,0.09), ni);
        float west = 0.5 + 0.5 * dot(normalize(v.xz + 1e-5), normalize(sunAt.xz)); // sunset burns brightest on the sun's side
        // (sunrise is paler and pinker than sunset: gold and rose low down, lilac above, and blue overhead already)
        hor = mix(hor, mix(mix(vec3(1.0, 0.44, 0.28), vec3(1.25, 0.50, 0.13), west), mix(vec3(1.02, 0.58, 0.52), vec3(1.25, 0.62, 0.32), west), da), du); mid = mix(mid, mix(mix(vec3(0.42, 0.26, 0.42), vec3(0.86, 0.36, 0.26), west), mix(vec3(0.72, 0.50, 0.66), vec3(0.90, 0.44, 0.40), west), da), du * 0.92); zen = mix(zen, mix(vec3(0.13, 0.14, 0.36), vec3(0.24, 0.32, 0.60), da), du * 0.8);
      }
`;
function waterMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uDeep: { value: new THREE.Color('#1f5560') }, uSkyNow: { value: new THREE.Vector2() },
      uSun: { value: sunDir.clone() }, uSunCol: { value: new THREE.Color('#fff0d0') }, uNight: { value: 0 }, uDusk: { value: 0 }, uStorm: { value: 0 }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 }, uFlow: { value: 1e4 }, uDrop: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) },
    }]),
    vertexShader: `varying vec3 vW; varying vec4 vM; uniform mat4 uMirrorM;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vM = uMirrorM * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec4 uDrop[6]; uniform sampler2D uFloor; uniform float uFlow, uTime, uNight, uDusk, uStorm, uMirrorOn; uniform sampler2D uMirror; uniform vec3 uDeep, uSun, uSunCol; uniform vec2 uSkyNow; varying vec3 vW; varying vec4 vM;
      ${SKY_COLOURS}      #include <fog_pars_fragment>
      // sunlight gathered by the ripples into bright moving threads on the floor
      float threads(vec2 q, float t){ q *= 2.3; q += 0.55 * vec2(sin(q.y * 1.3 + t), cos(q.x * 1.1 - t * 0.8));
        float a = 1.0 - abs(sin(q.x + 0.75 * sin(q.y * 1.7 + t * 0.7))), b = 1.0 - abs(sin(q.y * 1.1 + 0.8 * sin(q.x * 1.45 - t * 0.6)));
        return pow(max(a, b), 9.0) + 0.6 * pow(a * b, 2.0); }
      void main(){
        vec2 p = vW.xz; float t = uTime; if (length(p) > uFlow) discard; // the water finds its way out from the middle while the garden is being made
        vec2 d = vec2(0.0);
        d += vec2(cos(p.x*1.7+t*1.9), sin(p.y*1.5+t*1.6))*0.035;
        d += vec2(sin(p.y*3.1-t*2.4+p.x), cos(p.x*2.9+t*2.1))*0.035;
        d += vec2(sin((p.x+p.y)*6.3+t*3.7), cos((p.x-p.y)*5.7-t*3.3))*0.018;
        // fine ripples that only show up close, so near water has texture and far water stays calm
        float near = 1.0 - smoothstep(6.0, 30.0, distance(cameraPosition, vW));
        d += vec2(sin(p.x*13.0 + p.y*4.0 - t*4.6), cos(p.y*12.0 - p.x*5.0 + t*4.1)) * 0.012 * near;
        // rings spreading from a touch: xy where, z when, w how strong
        for (int i = 0; i < 6; i++) { float age = t - uDrop[i].z; if (age < 4.5) {
          vec2 q = p - uDrop[i].xy; float R = length(q), a = R - age * 1.15; d += q / max(R, 0.05) * sin(a * 13.0) * exp(-a * a * 5.0) * exp(-age * 0.95) * uDrop[i].w; } }
        // rain: a ring in every little patch of water, each in its own time
        if (uStorm > 0.02) for (int i = 0; i < 2; i++) {
          vec2 g = p * (i == 0 ? 1.7 : 2.6) + float(i) * 5.3, id = floor(g); float k = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), life = t * 1.5 + k * 9.0, a = fract(life), k2 = fract(k * 57.0 + floor(life) * 0.618);
          vec2 q = fract(g) - 0.5 - (vec2(k2, fract(k2 * 31.0)) - 0.5) * 0.4; float R = length(q) - a * 0.3; d += q / max(length(q), 0.03) * sin(R * 60.0) * exp(-R * R * 700.0) * (1.0 - a) * 0.55 * uStorm * near;
        }
        vec3 n = normalize(vec3(d.x, 1.0, d.y));
        vec3 v = normalize(cameraPosition - vW);
        // near the ground the water is a good mirror at a slant; from high above it is calmer
        float fr = mix(0.10 + 0.10 * uDusk + 0.82 * pow(1.0 - max(dot(normalize(vec3(d.x * 0.5, 1.0, d.y * 0.5)), v), 0.0), 3.2), 0.06 + 0.7 * pow(1.0 - max(dot(n, v), 0.0), 5.0), smoothstep(16.0, 26.0, cameraPosition.y));
        vec3 r = reflect(-v, n);
        float spec = pow(max(dot(r, normalize(uSun)), 0.0), 220.0) * 3.0;
        // for phones too slow for the real reflection: the sky's own colours, above a dark line of treetops that opens along the channels
        vec3 sky = vec3(0.0); if (uMirrorOn < 1.0) { vec3 c = reflect(-v, normalize(vec3(d.x * 0.3, 1.0, d.y * 0.3))), hor, mid, zen; skyColours(c, uSun, uNight, uSkyNow.x, uSkyNow.y, hor, mid, zen);
          sky = mix(mix(hor, mid, smoothstep(0.0, 0.18, c.y)), zen, smoothstep(0.15, 0.75, c.y)); sky = mix(sky, vec3(0.5, 0.53, 0.57), uStorm);
          vec2 h = normalize(c.xz + 1e-5); float an = atan(h.y, h.x) * 11.0, tops = mix(0.07, 0.17 + 0.13 * pow(abs(sin(an)), 3.0) + 0.04 * sin(an * 2.7), smoothstep(0.06, 0.32, min(abs(h.x), abs(h.y))));
          vec3 trees = vec3(0.05, 0.10, 0.045) * mix(vec3(1.0), vec3(0.85, 0.62, 0.6), uDusk) * (1.0 - 0.75 * uNight);
          sky = mix(trees, sky, smoothstep(tops - 0.045, tops + 0.045, c.y)); }
        // deep water: darker where it is calm, a little brighter on ripple crests
        float crest = clamp(0.5 + (d.x - d.y) * 4.0, 0.0, 1.0);
        vec3 deep = mix(uDeep * 0.7, uDeep * 1.25, crest);
        // looking down into it the water is clear: the paved floor shows through, bent by the ripples, with threads of sunlight moving over it
        { bool pool = max(abs(p.x), abs(p.y)) < 7.01; float D = pool ? 0.55 : 0.32;
          vec3 rd = refract(-v, normalize(vec3(d.x * 0.6, 1.0, d.y * 0.6)), 0.75); float go = D / max(-rd.y, 0.2); vec2 f = p + rd.xz * go;
          // where the line of sight meets the side of the pool or channel first, that is marble
          float wall = 0.0; if (pool) wall = max(abs(f.x), abs(f.y)) - 7.0; else if (vW.y < 0.0) wall = min(abs(f.x), abs(f.y)) - 1.2;
          vec3 bed = texture2D(uFloor, f * vec2(0.25, -0.25)).rgb * vec3(0.62, 0.95, 0.95); bed = mix(bed, vec3(0.6, 0.7, 0.68), smoothstep(0.0, 0.02, wall));
          float edge = pool ? 7.0 - max(abs(f.x), abs(f.y)) : 1.0; bed *= 0.72 + 0.28 * smoothstep(0.0, 0.7, edge); // a little shade at the foot of the rim
          bed *= 0.7 + min(threads(f, t * 0.9), 1.3) * 0.75 * (1.0 - uNight) * (1.0 - uStorm * 0.8) * (1.0 - uDusk * 0.6);
          bed *= mix(vec3(1.0), vec3(0.09, 0.12, 0.2), uNight) * mix(vec3(1.0), vec3(0.40, 0.36, 0.50), uDusk); // a low sun hardly reaches the floor, so the sky's reflection takes over
          float clear = exp(-go * (pool ? 0.95 : 1.5)); deep = mix(deep * 1.15, bed * vec3(0.66, 1.0, 1.06), clear); }
        // little sun sparkles on the ripples
        float sp = pow(max(sin(p.x * 9.0 + t * 2.3) * sin(p.y * 8.0 - t * 1.9), 0.0), 24.0) * pow(max(dot(r, normalize(uSun)), 0.0), 10.0);
        deep *= mix(vec3(1.0), vec3(0.10, 0.13, 0.24), uNight);
        // the real reflection of the tomb, trees and sky, shaken by the ripples (more up and down than sideways, as on real water)
        if (uMirrorOn > 0.0) {
          vec2 uv = vM.xy / vM.w + d * vec2(0.09, 0.25);
          vec3 m = texture2D(uMirror, clamp(uv, 0.002, 0.998)).rgb;
          sky = mix(sky, m, uMirrorOn);
        }
        vec3 col = mix(deep, sky, fr) + mix(uSunCol, vec3(0.62, 0.75, 1.0) * 0.7, uNight) * (spec + sp * 0.35) * (1.0 - uStorm);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

function skyMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: sunDir.clone() }, uTime: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uDawn: { value: 0 }, uStorm: { value: 0 }, uBow: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uSun; uniform float uTime, uNight, uDusk, uDawn, uStorm, uBow; varying vec3 vP;
      ${SKY_COLOURS}      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, v = 0.0; for (int i = 0; i < 4; i++){ v += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
      void main(){
        vec3 vD = normalize(vP); // per pixel, or the sun and moon are lost between the dome's corners
        float y = max(vD.y, 0.0);
        vec3 hor, mid, zen; skyColours(vD, uSun, uNight, uDusk, uDawn, hor, mid, zen); float west = 0.5 + 0.5 * dot(normalize(vD.xz + 1e-5), normalize(uSun.xz));
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, y)); c = mix(c, zen, smoothstep(0.15, 0.75, y));
        if (vD.y < 0.0) c = hor * 0.95;
        // stars: one in a few cells of a fine grid over the sky, gently twinkling, hidden by cloud
        if (uNight > 0.3 && vD.y > 0.0) {
          vec3 q = abs(vD); vec2 sp = (q.x > q.y && q.x > q.z ? vD.yz / q.x : q.y > q.z ? vD.xz / q.y : vD.xy / q.z) * 55.0;
          vec2 id = floor(sp) + (q.x > q.y && q.x > q.z ? 17.0 * sign(vD.x) : q.y > q.z ? 130.0 : 290.0 * sign(vD.z)); float k = h2(id);
          vec2 off = fract(sp) - 0.5 - (vec2(h2(id + 3.1), h2(id + 8.7)) - 0.5) * 0.6;
          float st = step(0.80, k) * (1.0 - smoothstep(0.03, 0.05 + 0.09 * h2(id + 5.5), length(off))) * (0.35 + 0.9 * h2(id + 1.7));
          c += vec3(0.85, 0.9, 1.0) * st * (0.8 + 0.2 * sin(uTime * (1.0 + k * 2.0) + k * 90.0)) * smoothstep(0.3, 1.0, uNight) * smoothstep(0.03, 0.3, vD.y);
        }
        // soft drifting clouds, thinning toward the horizon
        if (vD.y > 0.02) {
          vec2 cp = vD.xz / (vD.y + 0.12) * 1.6 + vec2(uTime * 0.012, uTime * 0.005);
          float cl = smoothstep(0.52, 0.78, fbm(cp));
          float lit = 0.5 + 0.5 * fbm(cp * 1.7 + 3.0);
          vec3 ccol = mix(vec3(0.86, 0.80, 0.76), vec3(1.0, 0.95, 0.86), lit);
          ccol = mix(ccol, vec3(0.055, 0.07, 0.125) * (0.6 + lit), uNight);
          ccol = mix(ccol, mix(vec3(0.52, 0.22, 0.30), vec3(1.25, 0.46, 0.20), lit * (0.35 + 0.65 * west)), uDusk * (1.0 - uDawn)); ccol = mix(ccol, mix(vec3(0.66, 0.50, 0.62), vec3(1.20, 0.76, 0.66), lit * (0.45 + 0.55 * west)), uDusk * uDawn);
          c = mix(c, ccol, cl * smoothstep(0.02, 0.22, vD.y) * 0.85);
        }
        float s = max(dot(vD, normalize(uSun)), 0.0);
        vec3 day = vec3(1.0,0.78,0.5) * (pow(s, 8.0) * 0.35 + pow(s, 60.0) * 0.6) + vec3(1.0,0.95,0.85) * smoothstep(0.9993, 0.9997, s) * 1.5;
        day *= mix(vec3(1.0), vec3(0.95, 0.52, 0.30), uDusk * uDawn);
        // the full moon, with its grey seas, and a soft halo
        float disc = smoothstep(0.99966, 0.99971, s);
        vec3 moon = vec3(0.30,0.40,0.62) * (pow(s, 24.0) * 0.12 + pow(s, 300.0) * 0.35);
        moon += disc * vec3(1.0,0.97,0.88) * (1.5 - 0.95 * smoothstep(0.42, 0.68, fbm(vD.xy * 95.0)));
        c += mix(day, moon, uNight);
        // a monsoon shower: heavy cloud rolls over the whole sky
        if (uStorm > 0.0) {
          vec2 sp2 = vD.xz / (y + 0.22) * 1.1 + vec2(uTime * 0.05, uTime * 0.02); float roll = fbm(sp2) * 0.65 + fbm(sp2 * 2.3 + 4.0) * 0.35;
          vec3 grey = mix(vec3(0.10, 0.125, 0.17), vec3(0.42, 0.45, 0.50), smoothstep(0.28, 0.72, roll)); grey = mix(vec3(0.56, 0.58, 0.60), grey, smoothstep(0.0, 0.30, y));
          c = mix(c, grey, uStorm * smoothstep(0.0, 0.35, uStorm * 1.5 - 0.5 + roll * 0.85));
        }
        // and a rainbow after it, just where a real one stands: a ring 42 degrees wide round the point opposite the sun, with a faint second one outside
        if (uBow > 0.0 && vD.y > -0.02) {
          c = mix(c, vec3(0.30, 0.35, 0.43) * (0.75 + 0.5 * y), uBow * 0.72 * smoothstep(-0.1, 0.55, dot(vD, -normalize(uSun)))); // the shower moving off, dark behind the colours
          float an = degrees(acos(clamp(dot(vD, -normalize(uSun)), -1.0, 1.0)));
          for (int i = 0; i < 2; i++) {
            float q = i == 0 ? (an - 39.6) / 3.4 : (54.0 - an) / 4.6; // 0 violet, 1 red; the second bow is the other way round
            if (q > 0.0 && q < 1.0) { vec3 b = clamp(vec3(smoothstep(0.45, 0.72, q) + 0.45 * smoothstep(0.22, 0.0, q), smoothstep(0.24, 0.5, q) * smoothstep(0.92, 0.66, q), smoothstep(0.55, 0.28, q)), 0.0, 1.0);
              c += b * vec3(1.0, 0.85, 1.05) * uBow * (i == 0 ? 0.70 : 0.07) * smoothstep(0.0, 0.16, q) * smoothstep(1.0, 0.84, q); }
          }
          c += vec3(0.10, 0.10, 0.11) * uBow * smoothstep(40.5, 36.0, an);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function fountainMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScale: { value: 300 }, uNight: { value: 0 }, uRise: { value: 1 } }, // uRise: how strongly the jets play
    vertexShader: `attribute vec3 aOrigin; attribute vec4 aJet; uniform float uTime, uRise; uniform float uScale; varying float vA; varying vec3 vFly;
      void main(){
        float life = aJet.w * max(uRise, 0.05); float tt = fract(uTime / life + aJet.z) * life;
        vec2 dir = vec2(cos(aJet.y), sin(aJet.y));
        float up = aJet.x * uRise; float spread = position.x;
        vec3 p = aOrigin + vec3(dir.x * spread * tt, up * tt - 4.9 * tt * tt, dir.y * spread * tt);
        vA = smoothstep(0.0, 0.08, tt) * (1.0 - smoothstep(life*0.75, life, tt)) * smoothstep(0.05, 0.3, uRise);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        // which way the drop is flying across the screen, and how fast: a quick drop is a streak, one at the top of its arc is round
        vec3 fly = (modelViewMatrix * vec4(dir.x * spread, up - 9.8 * tt, dir.y * spread, 0.0)).xyz; float quick = length(fly.xy);
        vFly = vec3(fly.xy / max(quick, 0.01) * vec2(1.0, -1.0), 1.0 + min(quick * 1.1, 5.0));
        gl_PointSize = clamp(uScale * position.y * (0.55 + 0.16 * vFly.z) * max(1.0, uRise * uRise) / -mv.z, 1.5, 30.0);
      }`,
    // soft droplets: bright core fading to nothing, so close up it reads as spray, not dots
    fragmentShader: `uniform float uNight; varying float vA; varying vec3 vFly; void main(){ vec2 c = gl_PointCoord - 0.5; if (dot(c, c) > 0.25) discard;
        c = vec2(dot(c, vFly.xy), dot(c, vec2(-vFly.y, vFly.x)) * vFly.z); float d = dot(c, c);
        float a = max(0.0, exp(-d * 14.0) - 0.03);
        gl_FragColor = vec4(mix(vec3(0.80, 0.90, 0.97), vec3(1.0), a) * mix(vec3(1.0), vec3(0.42, 0.52, 0.78), uNight), vA * 0.8 * a); }`,
  });
}

// The body of each jet: a glassy column shooting up and breaking apart at the top, and a thin veil of water falling back round it.
// jets: { o, up, spread, life }. One upright sheet for each, always turned towards you.
function jetMesh(jets, uniforms) {
  const at = [], q = [], how = [], idx = [];
  jets.forEach((j, i) => { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(...j.o); q.push(x, y); how.push(j.up, j.spread * j.life * 0.86, i * 7.3); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
    vertexShader: `attribute vec2 aQ; attribute vec3 aHow; uniform float uRise; varying vec2 vQ; varying vec4 vHow;
      void main(){
        float up = aHow.x * uRise, H = up * up / 19.6; vec3 eye = cameraPosition - position; vec2 side = normalize(vec2(eye.z, -eye.x) + 1e-4);
        float R = max(aHow.y, 0.12); vQ = aQ; vHow = vec4(R, H, aHow.z, up);
        gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(side.x * aQ.x * R, aQ.y * H * 1.04, side.y * aQ.x * R), 1.0);
      }`,
    fragmentShader: `uniform float uTime, uNight, uRise; varying vec2 vQ; varying vec4 vHow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float y = vQ.y * 1.04, x = vQ.x * vHow.x, H = vHow.y, s = vHow.z, T = mod(uTime, 300.0);
        // time since the water at this height left the spout, going up and coming down
        float root = sqrt(max(0.0, 1.0 - y)), rise = 1.0 - root, fall = (1.0 + root) * 0.5, sec = vHow.w / 9.8;
        // the column: smooth and clear at the spout, wider, whiter and ragged towards the top
        float wob = (n(vec2(rise * 5.0 - T * 2.2 / sec * 0.5, s)) - 0.5) * 0.05 * y, w = mix(0.02, 0.075, y) * (0.7 + 0.14 * vHow.w);
        float strand = n(vec2(x / w * 1.7 + s, (rise * sec - T) * 9.0)) * 0.6 + n(vec2(x / w * 4.0, (rise * sec - T) * 21.0)) * 0.4;
        float e = abs(x + wob * vHow.w * 0.3) / w, col = (1.0 - smoothstep(0.45, 1.0, e + (strand - 0.5) * y * 1.1)) * (1.0 - smoothstep(0.62, 1.0, y + (strand - 0.5) * 0.5));
        // the veil: strands of falling water, thickest where the curtain is seen edge on
        float a = abs(vQ.x) / max(fall, 0.05), turn = asin(clamp(vQ.x / max(fall, 0.05), -1.0, 1.0));
        float drops = n(vec2(turn * 7.0 + s, (fall * 2.0 * sec - T) * 7.0)) * 0.55 + n(vec2(turn * 15.0 - s, (fall * 2.0 * sec - T) * 13.0)) * 0.45;
        float veil = smoothstep(0.5, 0.78, drops) * (0.35 + 0.65 * smoothstep(0.3, 0.9, a)) * (1.0 - smoothstep(0.86, 1.0, a)) * smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.93, 1.0, y));
        float white = clamp(0.35 + strand * 0.7 + y * 0.25, 0.0, 1.0), al = max(col * (0.5 + 0.42 * white), veil * 0.42) * smoothstep(0.05, 0.3, uRise);
        if (al < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.62, 0.78, 0.86), vec3(0.98, 1.0, 1.0), col > 0.05 ? white : 0.75) * mix(vec3(1.0), vec3(0.42, 0.52, 0.78), uNight), al);
      }` })); m.frustumCulled = false; return m;
}

// ---------- main build ----------
export function createGarden(canvas, opts = {}) {
  const lowPower = opts.lowPower;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxPR || (lowPower ? 1.5 : 2)));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const horizon = new THREE.Color('#e9d4b4');
  scene.fog = new THREE.Fog(horizon, 170, 900);
  scene.background = horizon;

  const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1400);
  const sunDir = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();

  const skyMat = skyMaterial(sunDir);
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), skyMat); scene.add(skyMesh);
  const hemi = new THREE.HemisphereLight('#c3d8f2', '#8f7450', 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd7a6', 2.7);
  sun.position.copy(sunDir).multiplyScalar(200); sun.target.position.set(0, 0, -15);
  sun.castShadow = true; sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  const sc = sun.shadow.camera; sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 20; sc.far = 450;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4; sun.shadow.intensity = 0.88; // shade under the trees stays readable, not black
  scene.add(sun, sun.target);

  const T = makeTextures(Math.min(8, renderer.capabilities.getMaxAnisotropy()), lowPower);
  const mats = {
    sand: new THREE.MeshStandardMaterial({ map: T.sandstone, roughness: 0.92 }),
    pave: new THREE.MeshStandardMaterial({ map: T.paving, roughness: 0.95 }),
    marble: new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.45, color: '#ffffff' }),
    dome: new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.35, color: '#fffdf8' }),
    dark: new THREE.MeshLambertMaterial({ color: '#2e1810' }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4a640', metalness: 0.85, roughness: 0.3 }),
    lawn: dappled(new THREE.MeshLambertMaterial({ map: T.grass })),
    field: new THREE.MeshLambertMaterial({ map: T.field }),
    plinth: new THREE.MeshStandardMaterial({ map: T.plinth, roughness: 0.85 }),
    floor: new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.3 }),
    passage: new THREE.MeshStandardMaterial({ userData: { nightGlow: 0.05 }, map: T.passage, emissiveMap: T.passage, emissive: '#ffe2c0', emissiveIntensity: 0.3, roughness: 0.85 }),
    bloom: new THREE.MeshStandardMaterial({ map: T.bloom, roughness: 0.4 }),
    inlay: new THREE.MeshStandardMaterial({ map: T.inlay, roughness: 0.35 }),
    rug: new THREE.MeshStandardMaterial({ map: T.rug, roughness: 0.97 }),
    lamp: new THREE.MeshStandardMaterial({ userData: { nightGlow: 2.2 }, map: T.lampMap, emissiveMap: T.lampGlow, metalness: 0.45, roughness: 0.4, emissive: '#ffb45a', emissiveIntensity: 1.1 }),
    frieze: new THREE.MeshStandardMaterial({ map: T.frieze, roughness: 0.6 }),
    kangura: new THREE.MeshStandardMaterial({ map: T.kangura, roughness: 0.7 }),
    railing: new THREE.MeshStandardMaterial({ map: T.railing, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55 }),
    door: new THREE.MeshStandardMaterial({ map: T.door, roughness: 0.65 }),
    ceiling: new THREE.MeshStandardMaterial({ userData: { nightGlow: 0.3 }, map: T.ceiling, emissiveMap: T.ceiling, emissive: '#ffe6c4', emissiveIntensity: 0.42, roughness: 0.9 }),
    screen: new THREE.MeshStandardMaterial({ userData: { nightGlow: 1.5 }, map: T.screen, emissiveMap: T.screenGlow, emissive: '#ff9a3a', emissiveIntensity: 0, roughness: 0.7 }),
    jali: new THREE.MeshStandardMaterial({ userData: { nightGlow: 0.75 }, map: T.jaliMap, emissiveMap: T.jaliMap, emissive: '#ffe2a8', emissiveIntensity: 0.55, roughness: 0.6 }),
  };

  // blind arches on the walls and terrace: a shallow sandstone niche with soft shade round its edge and an inset marble line,
  // instead of a flat dark patch (the UVs of archShapeGeo are in metres, so each texture is fitted to one niche size)
  const nicheMat = (NW, NH, deep = false, kinds = [0, 1]) => {
    const draw = (g, S, glow) => {
      const X = (x) => (x / NW + 0.5) * S, Y = (y) => (1 - y / NH) * S;
      const path = (pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); };
      g.fillStyle = '#a4573a'; g.fillRect(0, 0, S, S);
      if (!glow) noise(g, S, 1400, ['#8e4930', '#b8674a', '#9a5236'], 1, 2.5, 0.35, rng(7));
      const v = g.createLinearGradient(0, 0, 0, S); v.addColorStop(0, 'rgba(35,12,4,0.5)'); v.addColorStop(0.45, 'rgba(35,12,4,0.12)'); v.addColorStop(1, 'rgba(35,12,4,0.05)');
      g.fillStyle = v; g.fillRect(0, 0, S, S);
      // soft shade just inside the opening, as if the niche had depth
      g.save(); path(archPoints(0, 0, NW, NH, 16)); g.closePath(); g.clip();
      for (const [w, a] of [[34, 0.1], [22, 0.12], [12, 0.14], [5, 0.16]]) { g.lineWidth = w * S / 256; g.strokeStyle = `rgba(30,10,3,${a})`; path(archPoints(0, -0.5, NW, NH + 0.5, 16)); g.stroke(); }
      g.restore();
      if (deep) {
        // a deep bay on the tomb: shaded back wall with a pierced stone screen (jali) letting light through
        g.fillStyle = 'rgba(40,14,4,0.38)'; g.fillRect(0, 0, S, S);
        const jw = NW * 0.62, jy = NH * 0.36, jh = NH * 0.5;
        g.save(); path(archPoints(0, jy, jw, jh, 16)); g.closePath(); g.clip();
        g.fillStyle = '#4a2a1a'; g.fillRect(0, 0, S, S);
        const step = S / 15; g.fillStyle = '#f4ddb0';
        for (let yy = Y(jy + jh); yy < Y(jy); yy += step) for (let xx = X(-jw / 2) + ((Math.round((yy - Y(jy + jh)) / step) & 1) ? step / 2 : 0); xx < X(jw / 2); xx += step) {
          g.beginPath(); g.moveTo(xx, yy - step * 0.36); g.lineTo(xx + step * 0.3, yy); g.lineTo(xx, yy + step * 0.36); g.lineTo(xx - step * 0.3, yy); g.closePath(); g.fill();
        }
        g.restore();
        if (glow) { // for the night: only the light through the screen, black everywhere else
          g.globalCompositeOperation = 'destination-in'; path(archPoints(0, jy, jw, jh, 16)); g.closePath(); g.fillStyle = '#fff'; g.fill();
          g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); return;
        }
        g.lineWidth = 4; g.strokeStyle = 'rgba(236,224,206,0.85)'; path(archPoints(0, jy, jw, jh, 16)); g.closePath(); g.stroke();
        g.fillStyle = 'rgba(236,224,206,0.7)'; g.fillRect(X(-jw / 2 - 0.15), Y(jy) - 1, X(jw / 2 + 0.15) - X(-jw / 2 - 0.15), 5);
      } else {
        // flowering plants carved in low relief, the light catching their upper left edges
        const c = document.createElement('canvas'); c.width = c.height = S; const q = c.getContext('2d'), sx = S / NW, sy = S / NH;
        const put = (x, y, h, kind) => { q.save(); q.translate(X(x), Y(y)); q.scale(h / 100 * sx, h / 100 * sy); plant(q, kind); q.restore(); };
        const tall = NH - 1.75; put(0, 0.72, tall, kinds[0]); for (const m of [-1, 1]) put(m * NW * 0.265, 0.72, tall * 0.42, kinds[1]);
        const tint = (color) => { q.globalCompositeOperation = 'source-atop'; q.fillStyle = color; q.fillRect(0, 0, S, S); };
        tint('rgba(201,120,84,0.8)'); const face = document.createElement('canvas'); face.width = face.height = S; face.getContext('2d').drawImage(c, 0, 0);
        tint('#2a0d04'); g.globalAlpha = 0.28; for (const d of [2, 4, 6, 8]) g.drawImage(c, d * S / 512, d * S / 512); g.globalAlpha = 1;
        tint('#f0b48c'); g.drawImage(c, -S / 340, -S / 340); g.drawImage(face, 0, 0);
        // inset marble line and a sill
        g.lineWidth = 3 * S / 256; g.strokeStyle = 'rgba(236,224,206,0.75)'; path(archPoints(0, 0.55, NW - 0.75, NH - 0.95, 16)); g.closePath(); g.stroke();
        g.fillStyle = 'rgba(236,224,206,0.6)'; g.fillRect(X(-NW / 2), Y(0.5), S, S / 64);
      }
    };
    const make = (glow) => {
      const tex = canvasTex(deep ? 256 : 512, (g, S) => draw(g, S, glow));
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(1 / NW, 1 / NH); tex.offset.set(0.5, 0); tex.anisotropy = T.floor.anisotropy;
      return tex;
    };
    const m = new THREE.MeshStandardMaterial({ map: make(false), roughness: 0.95 });
    if (deep) { m.emissiveMap = make(true); m.emissive.set('#ff9a3a'); m.emissiveIntensity = 0; m.userData.nightGlow = 1.5; }
    return m;
  };
  mats.niche = nicheMat(2.6, 4.2); mats.niche2 = nicheMat(2.8, 3.3, false, [1, 2]); mats.drumBay = nicheMat(1.3, 2.6, true);

  // the back wall of a recess: stone in shade, darkest up under the arch and along its sides
  const recessTex = canvasTex(256, (g, S) => {
    g.drawImage(T.sandstone.image, 0, 0, S, S); const v = g.createLinearGradient(0, 0, 0, S); v.addColorStop(0, 'rgba(38,12,4,.62)'); v.addColorStop(0.5, 'rgba(38,12,4,.3)'); v.addColorStop(1, 'rgba(38,12,4,.12)'); g.fillStyle = v; g.fillRect(0, 0, S, S);
    for (const a of [0, 1]) { const q = g.createLinearGradient(a ? S : 0, 0, a ? S * 0.72 : S * 0.28, 0); q.addColorStop(0, 'rgba(30,9,3,.5)'); q.addColorStop(1, 'rgba(30,9,3,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }
  });
  mats.recess = new THREE.MeshStandardMaterial({ map: recessTex, roughness: 0.95 });
  // joints and carving stand out a little in the raking light (left off on the simplest phones)
  if (!lowPower) for (const [k, q] of [['sand', 1.6], ['pave', 1.4], ['plinth', 1.2], ['recess', 1.2], ['screen', 2.2], ['frieze', 0.8]]) { mats[k].bumpMap = k === 'sand' ? T.sandRelief : mats[k].map; mats[k].bumpScale = q; }

  const B = new Builder();
  // a real recess in a wall whose face is at z = 0 of m: back wall, carved stone screen in a marble frame, sill, and a moulding round the opening
  const recess = (m, x, y, w, h, deep) => {
    const at = (z) => m.clone().multiply(M4().makeTranslation(x, y, z));
    { const g = archShapeGeo(w + 0.02, h, 16), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); B.add('recess', g, at(-deep)); }
    const sw = w * 0.64, sh = h * 0.54, sy = h * 0.3;
    { const g = archShapeGeo(sw, sh, 16).translate(0, sy, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.9, uv.getY(i) * 1.9); B.add('screen', g, at(-deep + 0.03)); }
    B.add('marble', mouldingGeo(sw, sh, 0.1, 0.13).translate(0, sy, 0), at(-deep));
    B.add('marble', boxFrom(-sw / 2 - 0.26, sw / 2 + 0.26, sy - 0.24, sy - 0.1, 0, 0.3, 2), at(-deep));
    for (const g of frameGeos(w * 0.74, sy - 0.62, 0, 0.18, 0.05, 0.02)) B.add('marble', g, at(-deep));
    B.add('marble', mouldingGeo(w, h, 0.22, 0.09), at(-0.01));
  };
  const W = WALL_IN;

  // ground: lawn inside, fields outside
  T.grass.repeat.set(30, 40); T.field.repeat.set(7, 7);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(W.x1 - W.x0, W.z1 - W.z0), mats.lawn);
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -0.35, (W.z0 + W.z1) / 2); lawn.receiveShadow = true; scene.add(lawn);
  // at your feet the grass has depth: clumps, blades, and worn patches where the earth shows through
  { const m = mats.lawn, before = m.onBeforeCompile; m.customProgramCacheKey = () => 'lawn underfoot';
    m.onBeforeCompile = (sh, rd) => { before.call(m, sh, rd); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float away = length(vViewPosition), nearBy = 1.0 - smoothstep(9.0, 30.0, away);
      if (nearBy > 0.0) {
        vec2 q = vSpot + 128.0; float clump = sn(q * 2.7 + 3.0), fine = mix(0.5, sn(q * vec2(21.0, 13.0)) * 0.55 + sn(q.yx * vec2(37.0, 23.0)) * 0.45, 1.0 - smoothstep(4.0, 13.0, away)), worn = sn(q * 0.55) * 0.55 + sn(q * 1.7 + 7.0) * 0.45;
        // blades lying this way and that: fine streaks, turned a different way in each clump
        float lie = clump * 5.0, cs = cos(lie), sn1 = sin(lie); vec2 s1 = vec2(q.x * cs - q.y * sn1, q.x * sn1 + q.y * cs), s2 = vec2(s1.x * 0.62 - s1.y * 0.78, s1.x * 0.78 + s1.y * 0.62);
        float blade = mix(0.5, max(sn(s1 * vec2(44.0, 6.0)), sn(s2 * vec2(39.0, 5.0) + 9.0)), 1.0 - smoothstep(5.0, 15.0, away)); fine = mix(fine, blade, 0.65);
        vec3 turf = mix(vec3(0.055, 0.105, 0.020), vec3(0.19, 0.285, 0.062), clump * 0.4 + fine * 0.6) * (0.55 + fine * 0.9), soil = mix(vec3(0.10, 0.060, 0.030), vec3(0.19, 0.120, 0.062), fine);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(turf, soil, 0.6 * smoothstep(0.62, 0.82, worn + (clump - 0.5) * 0.22 + (fine - 0.5) * 0.12)), nearBy * 0.92);
      }`); }; }
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 24, 24), mats.field);
  // the picture of the fields is made to be seen from above: at your feet it gives way to grass
  mats.field.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vGround;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGround = position.xy;');
    sh.fragmentShader = 'varying vec2 vGround;\nfloat gh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float nearBy = 1.0 - smoothstep(14.0, 60.0, length(vViewPosition));
      if (nearBy > 0.0) {
        // grass and bare earth in patches, then tussocks, then blades; each fades out before it grows too fine to see
        vec2 q = mod(vGround, 512.0); float dist = length(vViewPosition), mid = 1.0 - smoothstep(16.0, 44.0, dist), close = 1.0 - smoothstep(5.0, 17.0, dist);
        float patchy = gn(q * 0.23) * 0.55 + gn(q * 0.9 + 7.0) * 0.3 + gn(q * 2.3 + 1.0) * 0.15, clump = gn(q * 3.1 + 3.0), tussock = mix(0.5, gn(q * 7.3 + clump * 1.5) * 0.6 + gn(q.yx * 12.7 + 5.0) * 0.4, mid);
        float lie = clump * 5.0, cs = cos(lie), sn1 = sin(lie); vec2 s1 = vec2(q.x * cs - q.y * sn1, q.x * sn1 + q.y * cs), s2 = vec2(s1.x * 0.62 - s1.y * 0.78, s1.x * 0.78 + s1.y * 0.62);
        float blade = mix(0.5, max(gn(s1 * vec2(42.0, 6.0)), gn(s2 * vec2(37.0, 5.0) + 9.0)), close), grit = mix(0.5, gn(q * 31.0) * 0.5 + gn(q * 13.0) * 0.5, close), g1 = tussock * 0.55 + blade * 0.45;
        vec3 turf = mix(vec3(0.060, 0.088, 0.018), vec3(0.225, 0.250, 0.070), g1); turf = mix(turf, turf * vec3(1.45, 1.12, 0.95), smoothstep(0.45, 0.8, gn(q * 0.41 + 20.0))); // green, and sun-dried in places
        vec3 soil = mix(vec3(0.165, 0.098, 0.048), vec3(0.285, 0.180, 0.095), grit * 0.6 + tussock * 0.4);
        float bare = smoothstep(0.52, 0.68, patchy + (tussock - 0.5) * 0.28 + (blade - 0.5) * 0.10);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(turf * (0.62 + g1 * 0.8), soil * (0.8 + tussock * 0.4), bare), nearBy * 0.94);
      }`);
  };
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.4; outside.receiveShadow = true; scene.add(outside);
  T.earth.wrapS = T.earth.wrapT = THREE.RepeatWrapping;
  const earthMat = new THREE.MeshLambertMaterial({ map: T.earth, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
  const earthPlane = (w, l, x, z, turn = 0) => { const g = new THREE.PlaneGeometry(w, l, 1, Math.round(l / 12)).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Math.round(l / 12)); const n = uv.count / 2 - 1, c = new Float32Array(uv.count * 4).fill(1); for (let i = 0; i < uv.count; i++) c[i * 4 + 3] = turn ? THREE.MathUtils.clamp(Math.min(i >> 1, n - (i >> 1)) / 1.6, 0, 1) : 1; g.setAttribute('color', new THREE.BufferAttribute(c, 4)); // a side track wears away into the grass at its ends
    const m = new THREE.Mesh(g.rotateY(turn).translate(x, -0.37, z), earthMat); m.receiveShadow = true; scene.add(m); return m; };
  const road = earthPlane(12, 600, 0, W.z1 + 302);
  const forecourt = earthPlane(17, 84, 0, W.z1 + 22, Math.PI / 2); // a track along the outside of the wall

  // ---- paths (top at y=0) ----
  // the pattern is laid out from the middle of the garden, so it runs unbroken from one walkway into the next
  const laid = (g) => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.5) uv.setXY(i, p.getX(i) / TILE, -p.getZ(i) / TILE); return g; };
  const P = (x0, x1, z0, z1, y0 = -0.36, y1 = 0) => B.add('pave', laid(boxFrom(x0, x1, y0, y1, z0, z1)));
  // main north-south, both sides of channel, skipping the pool
  for (const s of [-1, 1]) {
    const a = s < 0 ? -5 : 1.2, b = s < 0 ? -1.2 : 5;
    P(a, b, -52, -10); P(a, b, 10, W.z1);
    const c = s < 0 ? -1.2 : 1.2; // east-west halves
    P(W.x0, -10, s < 0 ? -5 : 1.2, s < 0 ? -1.2 : 5); P(10, W.x1, s < 0 ? -5 : 1.2, s < 0 ? -1.2 : 5);
    void c;
  }
  // channel floors (below water)
  P(-1.2, 1.2, -52, -10, -0.5, -0.32); P(-1.2, 1.2, 10, W.z1 - 2, -0.5, -0.32);
  P(W.x0 + 2, -10, -1.2, 1.2, -0.5, -0.32); P(10, W.x1 - 2, -1.2, 1.2, -0.5, -0.32);
  P(-1.2, 1.2, W.z1 - 2, W.z1); P(W.x0, W.x0 + 2, -1.2, 1.2); P(W.x1 - 2, W.x1, -1.2, 1.2);
  // pool platform
  P(-10, 10, -10, -7.6); P(-10, 10, 7.6, 10); P(-10, -7.6, -7.6, 7.6); P(7.6, 10, -7.6, 7.6);
  P(-7, 7, -7, 7, -0.9, -0.55);
  // perimeter walks
  // (each leaves a gap where a water channel runs through it to the wall)
  P(W.x0, -52, -50, -1.2); P(W.x0, -52, 1.2, 52); P(52, W.x1, -50, -1.2); P(52, W.x1, 1.2, 52);
  P(W.x0, -1.2, 52, W.z1); P(1.2, W.x1, 52, W.z1);
  P(W.x0, W.x1, W.z0, -52); P(W.x0, -1.2, -52, -50); P(1.2, W.x1, -52, -50); // north forecourt
  // secondary paths in quadrants
  for (const sx of [-1, 1]) {
    const xa = sx > 0 ? 27 : -30, xb = sx > 0 ? 30 : -27;
    P(xa, xb, -50, -5); P(xa, xb, 5, 52);
    const xa2 = sx > 0 ? 5 : -52, xb2 = sx > 0 ? 52 : -5;
    P(xa2, xb2, -29, -26); P(xa2, xb2, 27, 30);
  }
  // marble edging along channels and beds
  const E = (x0, x1, z0, z1) => B.add('marble', boxFrom(x0, x1, -0.36, 0.06, z0, z1, 2));
  E(-1.5, -1.18, -52, -10); E(1.18, 1.5, -52, -10); E(-1.5, -1.18, 10, W.z1 - 2); E(1.18, 1.5, 10, W.z1 - 2);
  E(W.x0 + 2, -10, -1.5, -1.18); E(W.x0 + 2, -10, 1.18, 1.5); E(10, W.x1 - 2, -1.5, -1.18); E(10, W.x1 - 2, 1.18, 1.5);
  // bed borders stop where the paving round the pools begins, so none run through the water or the octagons
  const bedEdge = (x0, x1, z0, z1) => {
    const alongZ = (z1 - z0) > (x1 - x0);
    const c = alongZ ? (x0 + x1) / 2 : (z0 + z1) / 2; // the fixed coordinate of the strip
    let lo = alongZ ? z0 : x0, hi = alongZ ? z1 : x1;
    const cuts = [];
    if (Math.abs(c) < 10.3) cuts.push([-10.25, 10.25]);
    for (const [qx, qz] of QF) {
      const [cc, ca] = alongZ ? [qx, qz] : [qz, qx];
      const d = Math.abs(c - cc); if (d < 3.95) { const h = Math.sqrt(3.95 * 3.95 - d * d); cuts.push([ca - h, ca + h]); }
    }
    let segs = [[lo, hi]];
    for (const [a, b] of cuts) segs = segs.flatMap(([s0, s1]) => (b <= s0 || a >= s1) ? [[s0, s1]] : [[s0, a], [b, s1]].filter(([u, v]) => v - u > 0.05));
    for (const [s0, s1] of segs) alongZ ? E(x0, x1, s0, s1) : E(s0, s1, z0, z1);
  };
  for (const [x0, x1, z0, z1] of BEDS) {
    bedEdge(x0 - 0.02, x0 + 0.25, z0, z1); bedEdge(x1 - 0.25, x1 + 0.02, z0, z1); bedEdge(x0, x1, z0 - 0.02, z0 + 0.25); bedEdge(x0, x1, z1 - 0.25, z1 + 0.02);
  }
  // marble kerb where the pool paving cuts into the inner bed corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const a = 9.98, b = 10.25;
    E(sx > 0 ? a : -b, sx > 0 ? b : -a, sz > 0 ? 5 : -10.25, sz > 0 ? 10.25 : -5);
    E(sx > 0 ? 5 : -10.25, sx > 0 ? 10.25 : -5, sz > 0 ? a : -b, sz > 0 ? b : -a);
  }
  // central pool rim
  const R = (x0, x1, z0, z1) => B.add('marble', boxFrom(x0, x1, -0.6, 0.35, z0, z1, 2));
  R(-7.6, 7.6, -7.6, -7); R(-7.6, 7.6, 7, 7.6); R(-7.6, -7, -7, 7); R(7, 7.6, -7, 7);
  // central fountain lotus platform
  B.add('marble', lotusGeo([[12, 0, 0.6, -0.14, 1.7, 0.2, 0.36], [12, 0.5, 0.5, 0, 1.22, 0.52, 0.29], [8, 0, 0.3, 0.2, 0.68, 0.74, 0.24]],
    [[1, -0.7], [1, -0.14], [0.6, 0.02], [0.36, 0.3], [0.3, 0.5], [0.34, 0.75], [0.001, 0.75]]));
  // and a small lotus bud under every jet in the pool and the channels
  const bud = (x, z) => B.add('marble', lotusGeo([[6, 0, 0.05, -0.12, 0.24, 0.05, 0.1]], [[0.1, -0.5], [0.1, -0.1], [0.05, 0.04], [0.001, 0.04]], 2, 1), M4().makeTranslation(x, 0, z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bud(sx * 4.2, sz * 4.2);
  for (let q = 14; q < 56; q += 8) { bud(0, q); bud(q, 0); bud(-q, 0); if (q < 52) bud(0, -q); }
  // quadrant pools (octagonal)
  for (const [qx, qz] of QF) {
    const m = M4().makeTranslation(qx, 0, qz);
    B.add('marble', new THREE.CylinderGeometry(3.95, 3.95, 0.4, 8, 1).translate(0, -0.17, 0).rotateY(Math.PI / 8), m.clone());
    B.add('pave', laid(new THREE.CylinderGeometry(3.6, 3.6, 0.42, 8, 1).translate(0, -0.16, 0).rotateY(Math.PI / 8).applyMatrix4(m)));
    B.add('marble', new THREE.CylinderGeometry(2.3, 2.3, 0.4, 8, 1, true).translate(0, 0.15, 0).rotateY(Math.PI / 8), m.clone());
    B.add('marble', lotusGeo([[10, 0, 0.26, 0.23, 0.82, 0.38, 0.2], [8, 0.5, 0.2, 0.27, 0.5, 0.52, 0.16]], [[0.45, -0.1], [0.45, 0.23], [0.24, 0.3], [0.15, 0.47], [0.001, 0.47]]), m.clone());
  }

  // ---- terrace ----
  const tr = TERRACE;
  B.add('sand', boxFrom(tr.x0, tr.x1, -0.36, tr.h, tr.z0, tr.z1));
  B.add('marble', boxFrom(tr.x0 - 0.2, tr.x1 + 0.2, tr.h - 0.05, tr.h + 0.15, tr.z0, tr.z1 + 0.2, 2));
  {
    // paved top inside a marble border, around (not under) the tomb
    const y0 = tr.h + 0.15, y1 = tr.h + 0.21, e = 1.1, tz0 = TOMB.z - TOMB.half - 0.05, tz1 = TOMB.z + TOMB.half + 0.05, hx = TOMB.half + 0.05;
    B.add('plinth', boxFrom(tr.x0 + e, tr.x1 - e, y0, y1, tz1, tr.z1 - e + 0.2, 5));
    B.add('plinth', boxFrom(tr.x0 + e, tr.x1 - e, y0, y1, tr.z0 + e, tz0, 5));
    B.add('plinth', boxFrom(tr.x0 + e, -hx, y0, y1, tz0, tz1, 5));
    B.add('plinth', boxFrom(hx, tr.x1 - e, y0, y1, tz0, tz1, 5));
  }
  // stairs
  for (let i = 0; i < 9; i++) {
    const zf = tr.z1 + 6 - i * (6 / 9);
    const top = (i + 1) * tr.h / 9;
    B.add('sand', boxFrom(-5, 5, -0.36, top - 0.06, zf - 6 / 9, zf));
    // white marble nosing on each tread, so every step reads clearly
    B.add('marble', boxFrom(-5, 5, top - 0.06, top, zf - 6 / 9, zf + 0.03, 2));
  }
  // arched niches on terrace front (sides of stairs) and sides
  const niche = (x, z, ry, w = 2.8, h = 3.3) => { // niche2 is drawn for this size
    const m = M4().makeRotationY(ry).setPosition(x, 0.4, z);
    B.add('marble', archShapeGeo(w + 0.5, h + 0.35).translate(0, -0.15, 0), m.clone());
    B.add('niche2', archShapeGeo(w, h).translate(0, 0, 0.03), m.clone());
  };
  for (let x = tr.x0 + 3; x < tr.x1 - 2; x += 4.2) if (Math.abs(x) > 7) niche(x, tr.z1 + 0.03, 0);
  for (let z = tr.z0 + 3.5; z < tr.z1 - 2; z += 4.2) { niche(tr.x1 + 0.03, z, Math.PI / 2); niche(tr.x0 - 0.03, z, -Math.PI / 2); }

  // ---- tomb ----
  const ty = tr.h, half = TOMB.half, tz = TOMB.z, bodyH = 13, panelH = 15.5;
  const WT = TOMB.wall;
  // the leaf-pattern parapet along the top of a wall w long, whose face is at `front`
  const parapet = (w, y, front, m, h = 1.12) => {
    B.add('sand', boxFrom(-w / 2, w / 2, y, y + h + 0.16, front - 0.5, front), m.clone());
    B.add('kangura', kanguraGeo(w, h, y + 0.14, front + 0.012), m.clone());
    B.add('marble', boxFrom(-w / 2 - 0.07, w / 2 + 0.07, y, y + 0.14, front - 0.4, front + 0.1, 2), m.clone());
    B.add('marble', boxFrom(-w / 2 - 0.05, w / 2 + 0.05, y + h + 0.14, y + h + 0.26, front - 0.58, front + 0.07, 2), m.clone());
  };
  // a marble star with a sandstone heart and a carved lotus boss
  const starBoss = (m, x, y, z, R) => {
    B.add('marble', hexStarGeo(R, x, y, z), m.clone());
    B.add('sand', new THREE.CircleGeometry(R * 0.44, 6).translate(x, y, z + 0.03), m.clone());
    B.add('marble', new THREE.SphereGeometry(R * 0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, y, z + 0.02), m.clone());
  };
  for (let k = 0; k < 4; k++) {
    const ry = k * Math.PI / 2;
    const face = M4().makeRotationY(ry).multiply(M4().makeTranslation(0, 0, half));
    const base = M4().makeTranslation(0, ty, tz).multiply(face);
    B.add('sand', archedPanel(2 * half + 2, panelH, 1.2, 7.2, 11.5, 0, [-1, 1].flatMap((sx) => [0.6, 7.6].map((yy) => [sx * 7.6, yy, 3, 5.4]))), base.clone());
    // marble outline of the main iwan
    B.add('marble', archBandGeo(8.2, 12.3, 7.2, 11.5), base.clone().multiply(M4().makeTranslation(0, 0, 1.22)));
    // the wall of the hall behind, with a real doorway you can walk through
    B.add('marble', archedPanel(2 * half, bodyH, WT, 3.4, 6), base.clone().multiply(M4().makeTranslation(0, 0, -WT)));
    B.add('sand', mouldingGeo(3.4, 6, 0.3, 0.07), base.clone());
    { // the head of the great arch: a net vault over a latticed window
      const v = netVaultGeos(7.2, 11.5, 2.5, 3.1, 1.14), y = v.spring + 0.14;
      B.add('marble', v.cells, base.clone()); B.add('sand', v.ribs, base.clone()); for (const g of v.ledge) B.add('marble', g, base.clone());
      const g = archShapeGeo(1.9, 2.62, 16).translate(0, y, 0.06), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.9, uv.getY(i) * 1.9); B.add('screen', g, base.clone());
      B.add('sand', mouldingGeo(1.9, 2.62, 0.12, 0.16).translate(0, y, 0), base.clone());
    }
    // inside: sandstone blind arches either side of the door, and dark latticed windows above
    for (const sx of [-1, 1]) {
      const m = base.clone().multiply(M4().makeTranslation(sx * 5.2, 0.15, -WT - 0.02)).multiply(M4().makeRotationY(Math.PI));
      B.add('sand', archShapeGeo(3.0, 6.2), m.clone());
      { const g = archShapeGeo(2.46, 5.62).translate(0, 0.08, 0.035), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.46 + 0.5, (p.getY(i) - 0.08) / 5.62); B.add('bloom', g, m.clone()); }
      B.add('jali', archShapeGeo(1.8, 3.2).translate(0, 7.6, 0), m.clone());
    }
    B.add('jali', archShapeGeo(2.4, 3.6).translate(0, 7.8, 0), base.clone().multiply(M4().makeTranslation(0, 0, -WT - 0.02)).multiply(M4().makeRotationY(Math.PI)));
    // two storeys of side arches
    for (const sx of [-1, 1]) for (const [yy, hh] of [[0.6, 5.4], [7.6, 5.4]]) {
      recess(base.clone().multiply(M4().makeTranslation(0, 0, 1.2)), sx * 7.6, yy, 3.0, hh, 0.95);
    }
    // marble bands framing the panel
    B.add('marble', boxFrom(-half - 1, half + 1, panelH - 0.6, panelH - 0.25, 1.2, 1.32, 2), base.clone());
    for (const sx of [-1, 1]) B.add('marble', boxFrom(sx * 4.6 - 0.18, sx * 4.6 + 0.18, 0, panelH - 0.6, 1.2, 1.32, 2), base.clone());
    // ornament: a frieze of inlaid stars under the parapet, stars above the arches, thin marble lines round the bays
    B.add('frieze', friezeGeo(2 * half + 2, 0.8, 0, panelH - 1.05, 1.26), base.clone());
    for (const sx of [-1, 1]) {
      starBoss(base, sx * 3.35, 12.75, 1.25, 0.78);
      for (const [yy, hh] of [[0.2, 6.75], [7.2, 6.75]]) for (const g of frameGeos(5.3, hh, sx * 7.72, yy, 0.13, 1.26)) B.add('marble', g, base.clone());
      for (const yy of [5.75, 12.75]) for (const e of [-1, 1]) B.add('marble', hexStarGeo(0.3, sx * 7.6 + e * 1.75, yy, 1.26), base.clone());
      // the great archway: borders up both sides of the inner wall
      B.add('frieze', friezeGeo(6.6, 0.55, 0, 0, 0).rotateZ(Math.PI / 2).translate(sx * 2.98, 3.5, 0.05), base.clone());
      // the hall: a white line inside each red arch, and a frieze between the arches and the windows
      const inn = base.clone().multiply(M4().makeTranslation(0, 0.15, -WT - 0.02)).multiply(M4().makeRotationY(Math.PI));
      B.add('marble', archBandGeo(2.6, 5.75, 2.45, 5.6).translate(sx * 5.2, 0.08, 0.04), inn);
    }
    B.add('frieze', friezeGeo(2 * (half - WT), 0.6, 0, 6.85, 0).rotateY(Math.PI).translate(0, 0, -WT - 0.05), base.clone());
    // the parapet: a solid band of red and white leaves between two marble courses
    parapet(2 * half + 2, panelH, 1.2, base);
  }
  // inside the hall: ceiling, the cenotaph and a hanging lamp
  const il = half - WT;
  B.add('marble', boxFrom(-il, il, ty + bodyH - 0.3, ty + bodyH, tz - il, tz + il, 3));
  { const c = new THREE.PlaneGeometry(2 * il, 2 * il).rotateX(Math.PI / 2).translate(0, ty + bodyH - 0.34, tz), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - 1, uv.getY(i) * 2); B.add('ceiling', c); }
  B.add('sand', boxFrom(-il, il, ty + bodyH - 0.9, ty + bodyH - 0.3, tz - il, tz - il + 0.3)); B.add('sand', boxFrom(-il, il, ty + bodyH - 0.9, ty + bodyH - 0.3, tz + il - 0.3, tz + il));
  B.add('sand', boxFrom(-il, -il + 0.3, ty + bodyH - 0.9, ty + bodyH - 0.3, tz - il, tz + il)); B.add('sand', boxFrom(il - 0.3, il, ty + bodyH - 0.9, ty + bodyH - 0.3, tz - il, tz + il));
  B.add('sand', boxFrom(-2.6, 2.6, ty + 0.15, ty + 0.3, tz - 3.6, tz + 3.6));
  // the cenotaph, after the white marble one in Humayun's Tomb: moulded steps drawing in to a long, softly rounded top
  const at = (g) => g.translate(0, ty, tz), course = (x, z, y, h) => [[x, z, y], [x, z, y + h * 0.2], [x - 0.025, z - 0.025, y + h * 0.26], [x - 0.06, z - 0.06, y + h * 0.42], [x - 0.065, z - 0.065, y + h * 0.6], [x - 0.035, z - 0.035, y + h * 0.74], [x, z, y + h * 0.8], [x, z, y + h * 0.96], [x - 0.012, z - 0.012, y + h]];
  B.add('marble', at(tierGeo(course(1.75, 2.85, 0.3, 0.32), 2)));
  B.add('marble', at(tierGeo([[1.2, 2.3, 0.62], [1.2, 2.3, 0.68], [1.16, 2.26, 0.7], [1.11, 2.21, 0.74], [1.08, 2.18, 0.75]], 2)));
  B.add('inlay', at(tierGeo([[1.05, 2.15, 0.74], [1.05, 2.15, 1.3]], 0.56, true)));
  B.add('marble', at(tierGeo([[1.06, 2.16, 1.29], [1.1, 2.2, 1.31], [1.15, 2.25, 1.35], [1.17, 2.27, 1.36], [1.17, 2.27, 1.41], [1.16, 2.26, 1.42]], 2)));
  B.add('marble', at(tierGeo(course(0.9, 1.98, 1.42, 0.17), 2))); B.add('marble', at(tierGeo(course(0.7, 1.76, 1.59, 0.16), 2)));
  B.add('marble', at(tierGeo([[0.52, 1.56, 1.75], [0.52, 1.56, 1.79], [0.47, 1.51, 1.82], [0.45, 1.49, 1.86], [0.45, 1.49, 2.04], [0.47, 1.51, 2.07], [0.5, 1.54, 2.09], [0.5, 1.54, 2.13], ...[0.2, 0.4, 0.6, 0.8, 1].map((q) => [0.5 * Math.cos(q * 1.35), 1.54 - 0.5 * (1 - Math.cos(q * 1.35)), 2.13 + 0.2 * Math.sin(q * 1.35)])], 2)));
  for (let k = 0; k < 4; k++) { const g = new THREE.BoxGeometry(2.9, 0.025, 4.5), [x, z] = [[0, 6.1], [5.3, 0], [0, -6.1], [-5.3, 0]][k]; B.add('rug', g.rotateY(k * Math.PI / 2).translate(x, ty + 0.18, tz + z)); }
  B.add('floor', boxFrom(-half + 0.05, half - 0.05, ty + 0.15, ty + 0.17, tz - half + 0.05, tz + half - 0.05, 1.7));
  B.add('gold', new THREE.CylinderGeometry(0.025, 0.025, 4.2, 4).translate(0, ty + bodyH - 0.3 - 2.1, tz));
  {
    const ly = ty + bodyH - 0.3 - 5.95, G = (prof, seg = 20) => B.add('gold', lathe(prof, seg).translate(0, ly, tz));
    // pierced bowl and shade, held by plain brass bands, with a drop below and a crown above
    B.add('lamp', lathe([[0.2, 0.3], [0.52, 0.42], [0.74, 0.66], [0.78, 0.88], [0.66, 1.1], [0.44, 1.24]], 24).translate(0, ly, tz));
    G([[0.001, 0], [0.05, 0.05], [0.09, 0.12], [0.04, 0.18], [0.1, 0.24], [0.24, 0.3], [0.22, 0.34], [0.001, 0.34]], 12);
    G([[0.76, 0.84], [0.82, 0.86], [0.82, 0.92], [0.75, 0.94]]);
    G([[0.42, 1.22], [0.5, 1.24], [0.5, 1.3], [0.36, 1.34], [0.2, 1.44], [0.1, 1.58], [0.12, 1.66], [0.04, 1.76], [0.001, 1.78]], 16);
  }
  // roof, drum, dome, finial
  B.add('sand', boxFrom(-half - 1, half + 1, ty + bodyH, ty + bodyH + 0.5, tz - half - 1, tz + half + 1));
  const dy = ty + bodyH + 0.5;
  B.add('sand', new THREE.CylinderGeometry(7.6, 7.6, 1.2, 32).translate(0, dy + 0.6, tz));
  B.add('marble', new THREE.CylinderGeometry(6.6, 6.8, 4.2, 32).translate(0, dy + 1.2 + 2.1, tz));
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const m = M4().makeRotationY(-a + Math.PI / 2).setPosition(Math.cos(a) * 6.75, dy + 1.9, tz + Math.sin(a) * 6.75);
    B.add('drumBay', archShapeGeo(1.3, 2.6), m);
  }
  B.add('dome', domeGeo(7.3, 11.5, 40).translate(0, dy + 5.4, tz));
  B.add('gold', lathe([[0.5, 0], [0.55, 0.4], [0.2, 0.6], [0.45, 1.0], [0.2, 1.5], [0.35, 1.8], [0.12, 2.2], [0.04, 3.4], [0.001, 3.5]], 12).translate(0, dy + 16.6, tz));
  // chhatris on the corners of the roof
  const chhatri = (x, y, z, r = 1.7, key = 'dome') => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.add('sand', new THREE.CylinderGeometry(0.16, 0.2, 2.4, 6).translate(x + Math.cos(a) * r, y + 1.2, z + Math.sin(a) * r)); }
    B.add('sand', new THREE.CylinderGeometry(r + 0.5, r + 0.3, 0.3, 12).translate(x, y + 2.55, z));
    B.add('marble', new THREE.CylinderGeometry(r + 0.1, r + 0.4, 0.35, 12).translate(x, y, z));
    B.add(key, domeGeo(r + 0.1, r * 1.5, 16).translate(x, y + 2.7, z));
    B.add('gold', new THREE.ConeGeometry(0.14, 0.9, 6).translate(x, y + 2.7 + r * 1.5 + 0.4, z));
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chhatri(sx * (half - 1.6), ty + bodyH + 0.5, tz + sz * (half - 1.6));

  // ---- walls ----
  const wallH = 6.5, wt = 1.6;
  const merlonShape = (half) => new THREE.Shape([...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)));
  const MERLON = merlonShape(lowPower ? [[0.4, 0], [0.55, 0.42], [0.42, 0.84], [0, 1.34]] : [[0.38, 0], [0.5, 0.2], [0.56, 0.45], [0.5, 0.7], [0.36, 0.9], [0.17, 1.06], [0.06, 1.2], [0, 1.36]]);
  const BUD = merlonShape([[0.1, 0.22], [0.22, 0.42], [0.2, 0.58], [0.08, 0.74], [0, 0.92]]);
  const wallSeg = (x0, x1, z0, z1) => {
    B.add('sand', boxFrom(x0, x1, -0.4, wallH, z0, z1));
    B.add('marble', boxFrom(x0 - 0.05, x1 + 0.05, wallH - 0.1, wallH + 0.15, z0 - 0.05, z1 + 0.05, 2));
    const alongX = (x1 - x0) > (z1 - z0);
    const len = alongX ? x1 - x0 : z1 - z0;
    // kanguras: a row of stones shaped like a pointed leaf, standing on a low course, each with a marble leaf let into both faces
    const n = Math.round(len / 1.32), y = wallH + 0.15, T = 0.56;
    B.add('sand', alongX ? boxFrom(x0, x1, y, y + 0.22, (z0 + z1) / 2 - 0.4, (z0 + z1) / 2 + 0.4) : boxFrom((x0 + x1) / 2 - 0.4, (x0 + x1) / 2 + 0.4, y, y + 0.22, z0, z1));
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n * len, m = M4().makeRotationY(alongX ? 0 : Math.PI / 2).setPosition(alongX ? x0 + s : (x0 + x1) / 2, y + 0.2, alongX ? (z0 + z1) / 2 : z0 + s);
      B.add('sand', new THREE.ExtrudeGeometry(MERLON, { depth: T, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -T / 2), m.clone());
      for (const f of [0, Math.PI]) B.add('marble', new THREE.ShapeGeometry(BUD).translate(0, 0, T / 2 + 0.03).rotateY(f), m.clone());
    }
  };
  wallSeg(W.x0 - wt, W.x0, W.z0 - wt, W.z1 + wt); wallSeg(W.x1, W.x1 + wt, W.z0 - wt, W.z1 + wt);
  wallSeg(W.x0, W.x1, W.z0 - wt, W.z0);
  wallSeg(W.x0, -11, W.z1, W.z1 + wt); wallSeg(11, W.x1, W.z1, W.z1 + wt);
  // blind arches on inner faces
  for (let z = W.z0 + 4; z < W.z1 - 3; z += 5.2) {
    for (const [x, ry] of [[W.x0 + 0.02, Math.PI / 2], [W.x1 - 0.02, -Math.PI / 2]]) {
      const m = M4().makeRotationY(ry).setPosition(x, 0.3, z);
      B.add('marble', archShapeGeo(3.1, 4.6).translate(0, -0.2, 0), m.clone());
      B.add('niche', archShapeGeo(2.6, 4.2).translate(0, 0, 0.02), m.clone());
    }
  }
  for (let x = W.x0 + 4; x < W.x1 - 3; x += 5.2) {
    const pts = [[W.z0 + 0.02, 0]]; if (Math.abs(x) > 13.5) pts.push([W.z1 - 0.02, Math.PI]);
    for (const [z, ry] of pts) {
      if (z < -80 && Math.abs(x) < tr.x1 + 1) continue;
      const m = M4().makeRotationY(ry).setPosition(x, 0.3, z);
      B.add('marble', archShapeGeo(3.1, 4.6).translate(0, -0.2, 0), m.clone());
      B.add('niche', archShapeGeo(2.6, 4.2).translate(0, 0, 0.02), m.clone());
    }
  }
  // the star frieze runs all the way round under the battlements, with a marble star between each pair of arches
  {
    const run = (len, x, z, ry) => B.add('frieze', friezeGeo(len, 0.62, 0, 5.72, 0.05), M4().makeRotationY(ry).setPosition(x, 0, z));
    const L = W.z1 - W.z0, mz = (W.z0 + W.z1) / 2, side = W.x1 - 11;
    run(L, W.x0, mz, Math.PI / 2); run(L, W.x1, mz, -Math.PI / 2); run(W.x1 - W.x0, 0, W.z0, 0);
    for (const sx of [-1, 1]) run(side, sx * (11 + side / 2), W.z1, Math.PI);
    const dot = (x, z, ry, y = 4.3, R = 0.34) => B.add('marble', hexStarGeo(R, 0, y, 0.05), M4().makeRotationY(ry).setPosition(x, 0, z));
    for (let z = W.z0 + 6.6; z < W.z1 - 5; z += 5.2) { dot(W.x0, z, Math.PI / 2); dot(W.x1, z, -Math.PI / 2); }
    for (let x = W.x0 + 6.6; x < W.x1 - 5; x += 5.2) { if (Math.abs(x) > tr.x1 + 1) dot(x, W.z0, 0); if (Math.abs(x) > 13) dot(x, W.z1, Math.PI); }
    // and between the arches of the terrace
    for (let x = tr.x0 + 5.1; x < tr.x1 - 2; x += 4.2) if (Math.abs(x) > 8) dot(x, tr.z1, 0, 3.55, 0.28);
    for (let z = tr.z0 + 5.6; z < tr.z1 - 2; z += 4.2) { dot(tr.x1, z, Math.PI / 2, 3.55, 0.28); dot(tr.x0, z, -Math.PI / 2, 3.55, 0.28); }
  }
  // corner towers
  for (const x of [W.x0 - wt / 2, W.x1 + wt / 2]) for (const z of [W.z0 - wt / 2, W.z1 + wt / 2]) {
    B.add('sand', new THREE.CylinderGeometry(3.0, 3.3, 10, 8).translate(x, 4.6, z));
    B.add('marble', new THREE.CylinderGeometry(3.4, 3.2, 0.4, 8).translate(x, 9.7, z));
    chhatri(x, 9.9, z, 1.9);
  }

  // ---- pierced railing round the terrace, open at the steps ----
  {
    const y0 = tr.h + 0.15, H = 0.86, e = 0.28;
    const run = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.6)), ang = -Math.atan2(bz - az, bx - ax), at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
      const [mx, mz] = at(0.5), M = M4().makeRotationY(ang).setPosition(mx, 0, mz);
      B.add('marble', boxFrom(-len / 2, len / 2, y0, y0 + 0.12, -0.11, 0.11, 2), M.clone()); B.add('marble', boxFrom(-len / 2, len / 2, y0 + H - 0.1, y0 + H, -0.1, 0.1, 2), M.clone());
      const g = new THREE.PlaneGeometry(len, H - 0.22), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round(len / (H - 0.22)));
      B.add('railing', g.translate(0, y0 + 0.12 + (H - 0.22) / 2, 0), M.clone());
      for (let i = 0; i <= n; i++) { const [px, pz] = at(i / n); B.add('marble', box(0.24, H + 0.12, 0.24, px, y0 + (H + 0.12) / 2, pz)); B.add('marble', new THREE.SphereGeometry(0.13, 8, 6).translate(px, y0 + H + 0.2, pz)); }
    };
    const X0 = tr.x0 + e, X1 = tr.x1 - e, Z0 = tr.z0 + e, Z1 = tr.z1 - e + 0.2;
    run(X0, Z1, -5.4, Z1); run(5.4, Z1, X1, Z1); run(X0, Z0, X0, Z1); run(X1, Z0, X1, Z1); run(X0, Z0, X1, Z0);
  }

  // ---- gateway ----
  const gz = W.z1 + wt / 2, gw = 22, gh = 15, gd = 10;
  const gBase = M4().makeTranslation(0, -0.36, gz - gd / 2);
  B.add('sand', archedPanel(gw, gh, gd, 7, 11.5, 0, [-1, 1].flatMap((sx) => [[sx * 7.5, 1.2, 2.7, 4.5], [sx * 7.5, 7.7, 2.7, 4]])), gBase.clone());
  B.add('passage', passageGeo(gd), gBase.clone());
  for (const zo of [-0.02, gd + 0.02]) {
    const flip = zo < 0 ? M4().makeRotationY(Math.PI) : M4();
    const m = M4().makeTranslation(0, -0.36, gz - gd / 2 + zo).multiply(flip);
    B.add('marble', archBandGeo(8.2, 12.4, 7, 11.5), m.clone());
    for (const sx of [-1, 1]) {
      recess(m, sx * 7.5, 1.2, 2.7, 4.5, 0.9); recess(m, sx * 7.5, 7.7, 2.7, 4.0, 0.9);
    }
    B.add('marble', boxFrom(-gw / 2, gw / 2, gh - 1.4, gh - 1.0, -0.06, 0.06, 2), m.clone());
    B.add('frieze', friezeGeo(gw, 0.8, 0, gh - 1.85, 0.04), m.clone());
    for (const sx of [-1, 1]) {
      starBoss(m, sx * 3.45, 11.85, 0.04, 0.72);
      for (const y of [5.55, 11.45]) for (const e of [-1, 1]) B.add('marble', hexStarGeo(0.27, sx * 7.5 + e * 1.6, y, 0.04), m.clone());
      for (const g of frameGeos(4.9, 12.1, sx * 7.7, 0.55, 0.13, 0.04)) B.add('marble', g, m.clone());
    }
  }
  for (let k = 0; k < 4; k++) parapet(k % 2 ? gd : gw, gh - 0.36, (k % 2 ? gw : gd) / 2, M4().makeRotationY(k * Math.PI / 2).setPosition(0, 0, gz));
  for (const sx of [-1, 1]) { const x = sx * (gw / 2 - 2.6); B.add('sand', boxFrom(x - 2, x + 2, gh - 0.36, gh + 0.5, gz - 2, gz + 2)); chhatri(x, gh + 0.5, gz, 1.5); }

  // the great wooden gate: two doors on hinges at the outer end of the passage. They stand open against its sides
  const doorsGroup = new THREE.Group(), doorLeaves = [], DOOR_Z = gz + gd / 2 - 0.45;
  for (const sx of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.position.set(sx * 3.44, 0.03, DOOR_Z); const wide = 3.43, parts = { door: [], gold: [], frame: [] };
    parts.door.push(new THREE.BoxGeometry(wide, 7.6, 0.16).translate(-sx * wide / 2, 3.8, 0));
    for (const face of [-1, 1]) { // rails and stiles standing proud of the boards, a boss in each panel, and a ring to pull
      for (const y of [0.16, 2.6, 5.05, 7.44]) parts.frame.push(new THREE.BoxGeometry(wide, 0.3, 0.07).translate(-sx * wide / 2, y, face * 0.11));
      for (const x of [0.14, wide - 0.14]) parts.frame.push(new THREE.BoxGeometry(0.28, 7.6, 0.075).translate(-sx * x, 3.8, face * 0.11));
      for (const y of [1.38, 3.83, 6.25]) for (const x of [0.99, 2.44]) parts.gold.push(new THREE.SphereGeometry(0.13, 10, 6).scale(1, 1, 0.6).translate(-sx * x, y, face * 0.09), new THREE.TorusGeometry(0.27, 0.028, 5, 18).translate(-sx * x, y, face * 0.09));
      parts.gold.push(new THREE.TorusGeometry(0.17, 0.03, 6, 18).translate(-sx * (wide - 0.32), 2.28, face * 0.17), new THREE.SphereGeometry(0.06, 8, 6).translate(-sx * (wide - 0.32), 2.45, face * 0.16));
    }
    mats.doorFrame ||= new THREE.MeshStandardMaterial({ color: '#4a2a17', roughness: 0.6 }); mats.brass ||= mats.gold.clone();
    for (const [k, m] of [['door', mats.door], ['frame', mats.doorFrame], ['gold', mats.brass]]) { const o = new THREE.Mesh(mergeGeometries(parts[k].map((g) => g.toNonIndexed())), m); o.castShadow = o.receiveShadow = true; leaf.add(o); }
    doorsGroup.add(leaf); doorLeaves.push([leaf, sx]);
  }
  scene.add(doorsGroup);
  for (const [leaf, sx] of doorLeaves) leaf.rotation.y = -sx * Math.PI / 2 * 0.985; // folded back, open to visitors
  // paved apron outside, two steps above the road
  P(-3.5, 3.5, W.z1, gz + gd / 2 - 0.1); P(-9, 9, gz + gd / 2 - 0.1, W.z1 + 15); B.add('marble', boxFrom(-9.3, 9.3, -0.4, 0.01, W.z1 + 15, W.z1 + 15.35, 2));
  for (const sx of [-1, 1]) B.add('marble', boxFrom(sx > 0 ? 9 : -9.35, sx > 0 ? 9.35 : -9, -0.4, 0.01, gz + gd / 2, W.z1 + 15.35, 2));
  B.add('sand', boxFrom(-9.7, 9.7, -0.4, -0.18, W.z1 + 15.35, W.z1 + 15.8));

  const solids = B.build(mats, scene);

  // ---- water ----
  const water = waterMaterial(sunDir);
  water.uniforms.uFloor = { value: T.paving };
  const waterGeos = [];
  const WP = (x0, x1, z0, z1, y) => waterGeos.push(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2));
  WP(-1.2, 1.2, -52, -7, -0.12); WP(-1.2, 1.2, 7, W.z1 - 2, -0.12);
  WP(W.x0 + 2, -7, -1.2, 1.2, -0.12); WP(7, W.x1 - 2, -1.2, 1.2, -0.12);
  WP(-7, 7, -7, 7, -0.1);
  for (const [qx, qz] of QF) waterGeos.push(new THREE.CircleGeometry(2.25, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 8).translate(qx, 0.25, qz));
  const waterMesh = new THREE.Mesh(mergeGeometries(waterGeos.map(g => g.index ? g.toNonIndexed() : g)), water);
  scene.add(waterMesh);

  // ---- fountains (GPU particles) ----
  const jets = [];
  jets.push({ o: [0, 0.75, 0], up: 7.5, spread: 0.55, n: 520, life: 1.6, size: 0.11 });
  jets.push({ o: [0, 0.75, 0], up: 7.9, spread: 0.08, n: 260, life: 1.6, size: 0.07 }); // the solid core of the jet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) jets.push({ o: [sx * 4.2, -0.1, sz * 4.2], up: 4.2, spread: 0.35, n: 180, life: 0.95, size: 0.09 });
  for (let z = 14; z < 56; z += 8) jets.push({ o: [0, -0.12, z], up: 2.6, spread: 0.22, n: 60, life: 0.62, size: 0.07 });
  for (let z = -14; z > -52; z -= 8) jets.push({ o: [0, -0.12, z], up: 2.6, spread: 0.22, n: 60, life: 0.62, size: 0.07 });
  for (let x = 14; x < 56; x += 8) for (const s of [-1, 1]) jets.push({ o: [s * x, -0.12, 0], up: 2.6, spread: 0.22, n: 60, life: 0.62, size: 0.07 });
  for (const [qx, qz] of QF) jets.push({ o: [qx, 0.45, qz], up: 3.6, spread: 0.3, n: 110, life: 0.85, size: 0.08 });
  let total = 0; for (const j of jets) total += lowPower ? Math.ceil(j.n * 0.6) : j.n;
  const pos = new Float32Array(total * 3), org = new Float32Array(total * 3), jet = new Float32Array(total * 4);
  const r2 = rng(11); let pi = 0;
  for (const j of jets) {
    const n = lowPower ? Math.ceil(j.n * 0.6) : j.n;
    for (let i = 0; i < n; i++, pi++) {
      pos[pi * 3] = j.spread * (0.3 + r2() * 0.9); pos[pi * 3 + 1] = j.size * (0.7 + r2() * 0.6);
      org.set(j.o, pi * 3);
      jet.set([j.up * (0.85 + r2() * 0.22), r2() * Math.PI * 2, r2(), j.life], pi * 4);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fg.setAttribute('aOrigin', new THREE.BufferAttribute(org, 3));
  fg.setAttribute('aJet', new THREE.BufferAttribute(jet, 4));
  const fmat = fountainMaterial();
  const fountains = new THREE.Points(fg, fmat); fountains.frustumCulled = false; scene.add(fountains);
  // spray is too thin to tap: an unseen column stands round each jet of the pools and answers for it
  const jetHits = [[0, 0, 3.4, 0.6, 'fountain'], ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * 4.2, sz * 4.2, 0.9, 0.4, 'fountain'])), ...QF.map(([x, z]) => [x, z, 1.5, 0.45, 'qfountain'])].map(([x, z, h, r, id]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8).translate(x, h / 2, z)); m.userData.what = () => id; m.updateMatrixWorld(); return m; }); // (never added to the scene)
  fountains.add(jetMesh(jets.filter((j) => j.spread > 0.1), fmat.uniforms));

  // ---- trees ----
  const r = rng(42);
  // bark: long uneven ridges and dark cracks running up the trunk
  const barkTex = canvasTex(256, (g, S) => {
    const q = rng(31); g.fillStyle = '#b9a596'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) {
      const x = q() * S, y = q() * S, h = S * (0.1 + q() * 0.3), dark = q() < 0.6;
      g.strokeStyle = dark ? `rgba(52,32,20,${0.25 + q() * 0.4})` : `rgba(236,220,200,${0.15 + q() * 0.3})`; g.lineWidth = 1 + q() * (dark ? 4 : 3);
      for (const [ox, oy] of [[0, 0], [0, -S], [S, 0], [-S, 0]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + (q() - 0.5) * 12, y + oy + h / 2, x + ox + (q() - 0.5) * 8, y + oy + h); g.stroke(); }
    }
  });
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#dccbb4', map: barkTex, emissive: '#3b3027' });
  // close up the bark has real depth: long plates with cracks winding between them, crossed here and there
  trunkMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vBark;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vBark = position;
      #ifdef USE_INSTANCING
      vBark = position * length(instanceMatrix[0].xyz) + vec3(fract(instanceMatrix[3].x) * 9.0 + 20.0, 20.0, fract(instanceMatrix[3].z) * 9.0 + 20.0);
      #endif`);
    sh.fragmentShader = `varying vec3 vBark;
      float bh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bh(i), bh(i + vec3(1, 0, 0)), f.x), mix(bh(i + vec3(0, 1, 0)), bh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bh(i + vec3(0, 0, 1)), bh(i + vec3(1, 0, 1)), f.x), mix(bh(i + vec3(0, 1, 1)), bh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float barkH = 0.0, barkNear = 1.0 - smoothstep(7.0, 20.0, length(vViewPosition));
      if (barkNear > 0.0) {
        vec3 b = vBark; b.xz += 0.05 * sin(b.y * 5.0 + b.zx * 7.0);
        float plate = abs(bn(b * vec3(13.0, 2.6, 13.0)) - 0.5) * 2.0, small = abs(bn(b * vec3(30.0, 7.0, 30.0) + 5.0) - 0.5) * 2.0, grain = bn(b * vec3(70.0, 22.0, 70.0)), mossy = smoothstep(0.5, 0.75, bn(b * 2.1 + 3.0));
        float ridge = smoothstep(0.02, 0.36, plate) * 0.7 + smoothstep(0.0, 0.4, small) * 0.3;
        barkH = (ridge * 0.026 + grain * 0.004) * barkNear;
        vec3 tone = diffuseColor.rgb * (0.34 + 0.86 * ridge) * (0.82 + 0.36 * grain); tone = mix(tone, tone * vec3(0.78, 1.0, 0.62), mossy * 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, tone, barkNear);
      }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (barkNear > 0.0) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(barkH) * r1 + dFdy(barkH) * r2)); }`);
  };
  const leafTile = foliageTile(false), needleTile = foliageTile(true); leafTile.anisotropy = needleTile.anisotropy = T.floor.anisotropy;
  // (the tiles are darker than white on average, so the colours are raised to match)
  const cypressMat = swayMaterial({ vertexColors: true, color: new THREE.Color('#34522a').multiplyScalar(1.75), map: needleTile, emissiveMap: needleTile }, 0.012, true);
  const leafMat = swayMaterial({ vertexColors: true, color: new THREE.Color(1.55, 1.55, 1.55), map: leafTile, emissiveMap: leafTile }, 0.02, true);
  // light coming through and bouncing under the leaves, so the shaded side of a crown is deep green, not black
  leafMat.emissive.set('#203611').multiplyScalar(1.5); cypressMat.emissive.set('#16260b').multiplyScalar(1.5);
  const fruitMat = new THREE.MeshLambertMaterial(); // ripe fruit keeps its colour in the shade of the leaves
  fruitMat.onBeforeCompile = (sh) => { sh.uniforms.uFill = shared.uFill; sh.fragmentShader = 'uniform float uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFill;'); };

  // A cypress is a flame of many upright plumes pressed together, each ending in its own soft point, with dark furrows between.
  const CYP = [[0.75, 0.12], [1.05, 0.62], [1.7, 0.95], [2.7, 1.14], [3.8, 1.17], [5, 1.02], [6.2, 0.78], [7.3, 0.5], [8.2, 0.25], [8.8, 0.09], [9.15, 0]];
  const PLUMES = []; { const q = rng(77); for (let k = 0; k < 38; k++) { const t = (k + 0.5) / 38; PLUMES.push([k * 2.39996, 0.3 + t * 5.9 + (q() - 0.5) * 0.4, 2.7 + q() * 0.9 - t * 0.5, 0.5 + q() * 0.14 + t * 0.2]); } }
  const plumeAt = (a, y) => { // 0 in a furrow, 1 along the crest of a plume
    let h = 0;
    for (const [pa, y0, len, w0] of PLUMES) {
      const t = (y - y0) / len; if (t <= 0 || t >= 1) continue;
      let d = a - pa; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      const w = w0 * Math.min(1, t * 5) * Math.pow(1 - t, 0.6); if (d < w) h = Math.max(h, (1 - (d / w) ** 2) * (0.72 + 0.28 * Math.sin(t * Math.PI)));
    }
    return h;
  };
  const cypRad = (a, y) => { let j = 1; while (j < CYP.length - 1 && CYP[j][0] < y) j++; const [y0, r0] = CYP[j - 1], [y1, r1] = CYP[j]; return Math.max(0, r0 + (r1 - r0) * (y - y0) / (y1 - y0)) * (0.68 + 0.33 * plumeAt(a, y)); };
  const cypGeo = (() => {
    const A = lowPower ? 18 : 26, R = lowPower ? 13 : 18, pos = [], uv = [], c = [], idx = [];
    for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) {
      const y = 0.75 + 8.4 * Math.pow(j / R, 0.95), a = (i % A + (j % 2) * 0.5) / A * Math.PI * 2, rad = cypRad(a, y), h = plumeAt(a, y);
      pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad); uv.push((i + (j % 2) * 0.5) / A * 4, y / 1.9);
      const l = (0.3 + 0.95 * h) * (0.86 + y * 0.03); c.push(l * (0.96 + h * 0.1), l, l * 0.94);
      if (j < R && i < A) { const k = j * (A + 1) + i, u = k + A + 1; if (j % 2) idx.push(k, u, u + 1, k, u + 1, k + 1); else idx.push(k, u, k + 1, k + 1, u, u + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j <= R; j++) { const k = j * (A + 1), e = k + A; const v = new THREE.Vector3(n.getX(k) + n.getX(e), n.getY(k) + n.getY(e), n.getZ(k) + n.getZ(e)).normalize(); n.setXYZ(k, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); } // no seam up the side
    return g;
  })();
  // a trunk that flares into roots at the ground and forks into branches under the leaves
  const trunkGeo = (() => {
    const g = new THREE.CylinderGeometry(1, 1, 1.6, lowPower ? 10 : 18, lowPower ? 6 : 10, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 1.6 * Math.pow(Math.max(0, p.getY(i) / 1.6 + 0.5), 1.7)); // more of the shape is near the ground, where the roots are
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), foot = Math.pow(1 - y / 1.6, 8);
      // five roots of different strength, running on up the trunk as shallow flutes
      const root = Math.pow(0.5 + 0.5 * Math.cos(a * 5 + 0.6 + 0.5 * Math.sin(a * 2)), 1.6) * (0.75 + 0.35 * Math.sin(a * 2 + 1)), flute = 0.011 * Math.cos(a * 5 + 0.6 + y * 1.3) + 0.008 * Math.sin(a * 3 - y * 2);
      const rad = 0.13 - 0.035 * y / 1.6 + flute + foot * (0.02 + 0.12 * root), top = 1 - 0.72 * THREE.MathUtils.smoothstep(y, 1.1, 1.6), lean = Math.sin(y * 2.2) * 0.022;
      p.setX(i, Math.cos(a) * rad * top + lean); p.setZ(i, Math.sin(a) * rad * top - lean * 0.6);
    }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 1.5);
    // boughs leave the trunk thick, bend upwards and taper away among the leaves
    const limbs = [[0.3, 0.92, 0.72], [2.4, 1.06, 0.66], [4.3, 0.98, 0.7], [5.5, 1.22, 0.55], [1.3, 1.36, 0.6]].map(([a, y, len]) => {
      const q = new THREE.CylinderGeometry(1, 1, 1, lowPower ? 5 : 7, 4, true).translate(0, 0.5, 0), b = q.attributes.position;
      for (let i = 0; i < b.count; i++) { const t = b.getY(i), w = 0.066 * Math.pow(1 - t, 0.8) + 0.008, out = len * (0.72 * t - 0.2 * t * t); b.setXYZ(i, b.getX(i) * w + out, len * (0.5 * t + 0.42 * t * t) - b.getX(i) * w * 0.7, b.getZ(i) * w); }
      return q.rotateY(-a).translate(Math.cos(a) * 0.03, y, Math.sin(a) * 0.03); });
    const m = mergeGeometries([g, ...limbs]); m.computeVertexNormals();
    { const n = m.attributes.normal, w = (lowPower ? 10 : 18) + 1, v = new THREE.Vector3(); for (let j = 0; j < (lowPower ? 7 : 11); j++) { const k = j * w, e = k + w - 1; v.set(n.getX(k) + n.getX(e), n.getY(k) + n.getY(e), n.getZ(k) + n.getZ(e)).normalize(); n.setXYZ(k, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); } } // no seam up the side
    return m;
  })();
  // A crown is a gathering of boughs, each a clump of leaves of its own: a ring of large ones, smaller ones above, and a top.
  // Every bough catches the light by itself, and it is dark in the hollows where they meet.
  const BOUGHS = [[0, 0.1, 0, 0.58], [0.05, 0.74, -0.06, 0.38]];
  for (let k = 0; k < 6; k++) { const a = k * 1.0472 + 0.35 * Math.sin(k * 2.3), d = 0.68 + 0.09 * Math.sin(k * 3.9); BOUGHS.push([Math.cos(a) * d, -0.12 + 0.15 * Math.sin(k * 2.7), Math.sin(a) * d, 0.4 + 0.06 * Math.cos(k * 1.9)]); }
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.8 + 0.2 * Math.sin(k * 4.1); BOUGHS.push([Math.cos(a) * 0.48, 0.42 + 0.1 * Math.cos(k * 2.6), Math.sin(a) * 0.48, 0.35 + 0.03 * Math.sin(k * 5)]); }
  const boughAt = (x, y, z) => { // which bough a point belongs to, and how open to the sky it is there (0 in a hollow, 1 outside)
    let best = null, d1 = 9, d2 = 9; for (const b of BOUGHS) { const d = Math.hypot(x - b[0], (y - b[1]) / 0.88, z - b[2]) / b[3]; if (d < d1) { d2 = d1; d1 = d; best = b; } else if (d < d2) d2 = d; }
    return [best, THREE.MathUtils.smoothstep(d2, 1.0, 1.5)];
  };
  const leafLight = (x, y, z, out) => { // the direction the leaves here face, for the light: mostly their bough's, partly the whole crown's
    const [b, open] = boughAt(x, y, z), w = new THREE.Vector3(x, (y - 0.05) * 1.2, z).normalize(); out.set(x - b[0], (y - b[1]) * 1.15, z - b[2]).normalize().multiplyScalar(0.72).addScaledVector(w, 0.42).normalize();
    return (0.3 + 0.75 * open) * THREE.MathUtils.clamp(0.86 + (y - b[1]) / b[3] * 0.3 + y * 0.1, 0.55, 1.25);
  };
  const makeCrown = (detail) => {
    const rr = rng(3), pos = [], A = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const [cx, cy, cz, sc] of BOUGHS) {
      const g = new THREE.IcosahedronGeometry(1, detail), q = g.index ? g.toNonIndexed().attributes.position : g.attributes.position;
      for (let i = 0; i < q.count; i += 3) {
        for (let j = 0; j < 3; j++) { const ox = q.getX(i + j), oy = q.getY(i + j), oz = q.getZ(i + j), k = 0.93 + 0.14 * (0.5 + 0.5 * Math.sin(ox * 5.1 + oy * 3.7 + oz * 4.3 + cx * 9 + cz * 7)); A[j].set(cx + ox * sc * k, cy + oy * sc * k * 0.88, cz + oz * sc * k); }
        // leave out the pieces buried inside another bough: nobody sees them
        if (A.every((v) => BOUGHS.some((b) => (b[0] !== cx || b[2] !== cz) && Math.hypot(v.x - b[0], (v.y - b[1]) / 0.88, v.z - b[2]) < b[3] * 0.9))) continue;
        for (const v of A) pos.push(v.x, v.y, v.z);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const p = g.attributes.position, n = new Float32Array(p.count * 3), c = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const b = leafLight(p.getX(i), p.getY(i), p.getZ(i), v) * (0.97 + rr() * 0.06); n.set([v.x, v.y, v.z], i * 3); c.set([b, b, b * 0.95], i * 3); }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return boxUV(g.translate(0, 1, 0), 1.35);
  };
  // the garden's own trees also get leaves on top (below), which hide how simple this shape is
  const crownNear = makeCrown(1), crownFar = crownNear;

  const cyp = [], fruitTrees = [], outsideTrees = [];
  for (let z = -48; z <= 52; z += 6) if (Math.abs(z) > 8) for (const x of [-6.8, 6.8]) cyp.push([x, z === 30 ? 31.2 : z, 1 + r() * 0.12]); // (30 and 28 would stand on the side paths)
  for (let x = -50; x <= 50; x += 6) if (Math.abs(x) > 11) for (const z of [-6.8, 6.8]) cyp.push([x === 28 ? 25.6 : x, z, 0.95 + r() * 0.12]);
  for (let x = -24; x <= 24; x += 6) if (Math.abs(x) > 7) cyp.push([x, -55, 1.05]);
  // fruit trees inside beds, as a grid
  const kinds = [
    { leaf: '#4a7a30', fruit: '#e8922a', s: [2.2, 2.6] }, // orange
    { leaf: '#3a6f2a', fruit: '#d8b034', s: [3.0, 3.6] }, // mango
    { leaf: '#708a34', fruit: '#b8322a', s: [1.8, 2.2] }, // pomegranate
  ];
  BEDS.forEach(([x0, x1, z0, z1], bi) => {
    const kind = (bi + ((x0 < 0) ? 1 : 0)) % 3;
    for (let x = x0 + 5.5; x < x1 - 4; x += 5.5) for (let z = z0 + 5.5; z < z1 - 4; z += 5.5) {
      if (!paved(x, z)) fruitTrees.push({ x: x + (r() - 0.5) * 0.8, z: z + (r() - 0.5) * 0.8, kind, s: kinds[kind].s[0] + r() * (kinds[kind].s[1] - kinds[kind].s[0]) });
    }
  });
  // chinar trees in the forecourt corners
  for (const [x, z] of [[-46, -80], [46, -80], [-46, -64], [46, -64], [-44, 56.5], [44, 56.5]]) fruitTrees.push({ x, z, kind: 3, s: 4.6 + r() * 0.6 });
  TREES.length = 0;
  for (const [x, z] of cyp) TREES.push([x, z, 0.9]);
  // pomegranates are small, so their crowns hang at eye height: keep visitors outside the leaves, not just off the trunk
  for (const t of fruitTrees) TREES.push([t.x, t.z, t.kind === 3 ? 1.6 : t.kind === 2 ? t.s * 1.02 : t.s * 0.62]);
  for (const e of ELEPHANTS) TREES.push([e.x, e.z, 2.5]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) TREES.push([CANOPY.x + sx * 3.9, CANOPY.z + sz * 2.9, 0.45]); // its poles
  // outside the walls
  for (let i = 0; i < (lowPower ? 150 : 380); i++) {
    const a = r() * Math.PI * 2, d = 80 + Math.pow(r(), 1.4) * 330;
    const x = Math.cos(a) * d, z = Math.sin(a) * d * 1.1 - 15;
    if (Math.abs(x) < 16 && z > 60) continue;
    outsideTrees.push({ x, z, s: 2.6 + r() * 2.4, c: r() });
  }

  const dummy = new THREE.Object3D();
  const im = (geo, mat, n, fill, cast = true) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true;
    for (let i = 0; i < n; i++) { fill(i, dummy, m); m.setMatrixAt(i, dummy.matrix); } m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    scene.add(m); return m;
  };
  for (let i = outsideTrees.length; i--;) { const t = outsideTrees[i]; if (t.x > LIFT.x0 && t.x < LIFT.x1 && t.z > LIFT.z0 && t.z < LIFT.z1) outsideTrees.splice(i, 1); } // clear of the water lift
  for (const [x, z, k] of [[-66.5, -13, 4.2], [-91, -25, 3.6]]) outsideTrees.push({ x, z, s: k, c: 0.3, set: true }); // shade by the water lift
  // shade trees along the road, as the Mughals planted beside their highways
  for (let k = 0; k < 11; k++) for (const sx of [-1, 1]) outsideTrees.push({ x: sx * (10.5 + (k * 7 % 3) * 0.5), z: 84 + k * 13 + (sx > 0 ? 4 : 0), s: 3.3 + (k * 5 % 4) * 0.3, c: (k * 3 + (sx > 0 ? 1 : 0)) % 5 / 5, set: true });
  const allTrunks = [...cyp.map(([x, z, s]) => ({ x, z, s: s * 0.8, y: heightAt(x, z) })),
    ...fruitTrees.map(t => ({ x: t.x, z: t.z, s: t.s * 0.75, y: heightAt(t.x, t.z) })),
    ...outsideTrees.map(t => ({ x: t.x, z: t.z, s: t.s * 0.8, y: -0.4 }))];
  const nCyp = cyp.length, nFruitT = fruitTrees.length;
  const treeId = (t) => t ? ['orange', 'mango', 'pomegranate', 'chinar'][t.kind] : 'village-tree';
  const trunkMesh = im(trunkGeo, trunkMat, allTrunks.length, (i, d) => { const t = allTrunks[i]; d.position.set(t.x, t.y, t.z); if (fruitTrees[i - nCyp]?.kind === 3) d.scale.setScalar(0); else d.scale.set(t.s, t.s * (t.s > 3 ? 1.4 : 1), t.s); d.rotation.set(0, i * 2.4, 0); d.updateMatrix(); });
  // orange: smooth and grey; mango: dark; pomegranate: pale and yellowish; cypress: reddish
  allTrunks.forEach((t, i) => trunkMesh.setColorAt(i, new THREE.Color(i < nCyp ? '#e0b598' : ['#cfcab8', '#b39c88', '#e2cfa4', '#ffffff'][fruitTrees[i - nCyp]?.kind ?? 1]).multiplyScalar(0.94 + 0.12 * ((i * 7) % 5) / 4)));
  trunkMesh.userData.what = (i) => i < nCyp ? 'cypress' : treeId(fruitTrees[i - nCyp]);
  const cypMesh = im(cypGeo, cypressMat, cyp.length, (i, d) => { const [x, z, s] = cyp[i]; d.position.set(x, heightAt(x, z), z); d.scale.set(s, s * (1 + (i % 3) * 0.06), s); d.rotation.y = i; d.updateMatrix(); });
  // ---- leaves: sprays of real leaf shapes all over each crown, so close up a tree is leaves and not a smooth lump ----
  const spray = (draw) => {
    // shape and shading are separate textures, so leaf edges don't pick up a dark fringe
    const tex = (mask) => canvasTex(256, (g, S) => { g.fillStyle = mask ? '#000' : '#d8d8d8'; g.fillRect(0, 0, S, S); draw(g, S, mask, rng(77)); });
    const map = tex(false), alphaMap = tex(true); alphaMap.colorSpace = THREE.NoColorSpace; map.anisotropy = alphaMap.anisotropy = T.floor.anisotropy;
    return { map, alphaMap, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true };
  };
  // a sprig: three twigs fanning out from one side, with leaves set along them in pairs
  const broadSpray = spray((g, S, mask, q) => {
    for (const [lean, reach, n] of [[-0.62, 0.6, 7], [0.58, 0.62, 7], [0, 0.72, 9]]) {
      const bend = (q() - 0.5) * 0.5, at = (u) => { const a = -Math.PI / 2 + lean + bend * u; return [S * 0.5 + Math.cos(a) * u * reach * S, S * 0.9 + Math.sin(a) * u * reach * S, a]; };
      g.strokeStyle = mask ? '#fff' : '#8a7a5c'; g.lineWidth = 4; g.beginPath(); g.moveTo(S * 0.5, S * 0.9); for (let u = 0.1; u <= 1; u += 0.1) { const [x, y] = at(u); g.lineTo(x, y); } g.stroke();
      for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
        const u = 0.2 + 0.78 * (i + (sd > 0 ? 0.4 : 0)) / n, [x, y, a] = at(u);
        leafShape(g, x, y, a + sd * (0.95 - u * 0.35 + (q() - 0.5) * 0.4), S * (0.19 - u * 0.04 + q() * 0.03), S * 0.052, 0.74 + u * 0.16 + q() * 0.1, mask);
      }
      const [x, y, a] = at(1); leafShape(g, x, y, a, S * 0.17, S * 0.05, 0.97, mask);
    }
  });
  // cypress: slim upright shoots packed round a core and thinning to a few points, so none hangs loose in the air
  const needleSpray = spray((g, S, mask, q) => {
    for (let i = 0; i < 90; i++) {
      const u = i < 14 ? i / 14 : q(), x = (q() + q() - 1) * 0.3 * (1 - u * 0.55) * Math.min(1, 0.45 + u * 2), y = 0.97 - u * 0.66;
      leafShape(g, S * (0.5 + x), S * y, -Math.PI / 2 + x * 1.5 + (q() - 0.5) * 0.36, S * (0.19 + q() * 0.1), S * 0.027, 0.68 + u * 0.16 + q() * 0.16, mask);
    }
  });
  // cards: [centre, facing, up, half size, light normal, brightness]
  const cardGeo = (cards) => {
    const pos = [], nor = [], uv = [], c = [], idx = [], R = new THREE.Vector3(), U = new THREE.Vector3();
    cards.forEach(([o, f, up, h, n, b], i) => {
      R.crossVectors(up, f).normalize().multiplyScalar(h); U.crossVectors(f, R).normalize().multiplyScalar(h);
      for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        pos.push(o.x + R.x * a + U.x * e, o.y + R.y * a + U.y * e, o.z + R.z * a + U.z * e);
        nor.push(n.x, n.y, n.z); uv.push((a + 1) / 2, (e + 1) / 2); c.push(b, b, b * 0.93);
      }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
    return g;
  };
  // each kind of tree has two coats of leaves: a full one close up, and one of fewer, larger sprays for across the garden
  const crownLeaves = (N, size) => {
    const q = rng(21), cards = [], lit = new THREE.Vector3();
    // the outside of the crown: cast in from every direction and take the first leaf-covered point
    const probe = new THREE.Mesh(crownNear, new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster(), C = new THREE.Vector3(0, 1.1, 0);
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, w = Math.sqrt(1 - y * y), dir = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
      rc.set(C.clone().addScaledVector(dir, 4), dir.clone().negate());
      const hit = rc.intersectObject(probe)[0]; if (!hit) continue;
      const jit = () => new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5);
      const o = hit.point.clone().addScaledVector(dir, 0.015);
      const b = leafLight(o.x, o.y - 1, o.z, lit), n = lit.clone().addScaledVector(jit(), 0.4).normalize();
      // each sprig leans out from its own bough, so the edge of the crown is broken and leafy
      cards.push([o, dir.clone().addScaledVector(lit, 0.6).addScaledVector(jit(), 1.3).normalize(), lit.clone().addScaledVector(jit(), 1.1).normalize(), (0.17 + q() * 0.09) * size, n, THREE.MathUtils.clamp(b * 1.35 + (q() - 0.5) * 0.24, 0.4, 1.7)]);
    }
    return cardGeo(cards);
  }, crownLeafGeo = crownLeaves(lowPower ? 130 : 240, 1), crownFarLeafGeo = crownLeaves(lowPower ? 60 : 84, 1.65);
  const cypLeaves = (N, size) => {
    const q = rng(22), cards = [];
    for (let i = 0; i < N; i++) {
      const y = 0.95 + 7.9 * (1 - Math.sqrt(1 - (i + 0.5) / N * 0.985)), a = i * 2.39996, h = plumeAt(a, y);
      const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), o = d.clone().multiplyScalar((cypRad(a, y) + 0.02)); o.y = y;
      const f = d.clone().add(new THREE.Vector3((q() - 0.5) * 1.3, 0.05, (q() - 0.5) * 1.3)).normalize();
      // every sprig points up and leans a little outward, brighter along a plume and dark in the furrows
      const up = new THREE.Vector3((q() - 0.5) * 0.3, 1, (q() - 0.5) * 0.3).addScaledVector(d, 0.16 + q() * 0.3);
      cards.push([o, f, up, (0.34 + q() * 0.13 - y * 0.014) * size, new THREE.Vector3(d.x + (q() - 0.5) * 0.5, 0.25, d.z + (q() - 0.5) * 0.5).normalize(), 0.42 + h * 1.15 + q() * 0.25]);
    }
    // the top is a few young shoots, not a cone
    for (let i = 0; i < 13; i++) { const a = i * 2.39996, t = i / 12, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); cards.push([new THREE.Vector3(d.x * 0.2 * (1 - t), 7.75 + t * 1.15, d.z * 0.2 * (1 - t)), d, new THREE.Vector3((q() - 0.5) * 0.16, 1, (q() - 0.5) * 0.16).addScaledVector(d, -0.1 * (1 - t)), 0.42 - t * 0.06, new THREE.Vector3(d.x, 0.5, d.z).normalize(), 1.15 + q() * 0.3]); }
    return cardGeo(cards);
  }, cypLeafGeo = cypLeaves(lowPower ? 120 : 230, 1), cypFarLeafGeo = cypLeaves(lowPower ? 56 : 84, 1.6);
  const leafCardMat = swayMaterial({ ...broadSpray }, 0.02, true, true), cypCardMat = swayMaterial({ ...needleSpray, color: '#34522a' }, 0.012, true, true);
  leafCardMat.emissive.set('#34521a'); cypCardMat.emissive.set('#22380f');
  leafCardMat.emissiveMap = leafCardMat.map; cypCardMat.emissiveMap = cypCardMat.map;
  // Leaves go only on the trees near you and in view, and sink into the crown with distance, so phones aren't
  // drawing leaves too small to see (and none at all from above).
  let detail = 0; // 0 = everything; each step up drops something costly (see setDetail)
  const dressed = [], NEAR = lowPower ? 13 : 19, FAR = lowPower ? 40 : 56;
  const dress = (from, geo, mat, mid, more) => { // more: the second coat, or how near is near for small things that only have one
    if (typeof more === 'number') { coat(from, geo, mat, mid, more, 0); return; }
    coat(from, more, mat, mid, FAR, NEAR); coat(from, geo, mat, mid, NEAR, 0);
  };
  const coat = (from, geo, mat, mid, near, start) => { // start: the nearest tree that wears it
    const n = from.count, m = new THREE.InstancedMesh(geo, mat, n); m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    scene.add(m); dressed.push({ from, m, mid, near, far: near * 1.35, start });
  };
  const dm = new THREE.Matrix4(), dc = new THREE.Color(), camDir = new THREE.Vector3(), seen = new THREE.Vector4(1e9, 0, 0, 0);
  const dressNear = () => {
    const c = camera.position; camera.getWorldDirection(camDir);
    if (Math.hypot(c.x - seen.x, c.y - seen.y, c.z - seen.z) < 0.4 && Math.abs(Math.atan2(camDir.x, camDir.z) - seen.w) < 0.04) return;
    seen.set(c.x, c.y, c.z, Math.atan2(camDir.x, camDir.z));
    for (const { from, m, mid, near: near0, far: far0, start: start0 } of dressed) {
      const cut = [1, 0.8, 0.6, 0.4][detail], keep = start0 ? [1, 0.95, 0.85, 0.75][detail] : cut, near = near0 * keep, far = far0 * keep, start = start0 * cut;
      let k = 0; const a = from.instanceMatrix.array;
      for (let i = 0; i < from.count; i++) {
        const dx = a[i * 16 + 12] - c.x, dz = a[i * 16 + 14] - c.z, d = Math.hypot(dx, c.y - 4, dz);
        if (d > far || d < start || (dx * camDir.x + dz * camDir.z < -9 && camDir.y > -0.7)) continue;
        const f = 1 - 0.22 * THREE.MathUtils.smoothstep(d, start ? near + (far - near) * 0.65 : near, far);
        from.getMatrixAt(i, dm);
        if (f < 1) { const e = dm.elements, g = mid * (1 - f); e[12] += e[4] * g; e[13] += e[5] * g; e[14] += e[6] * g; for (let q = 0; q < 12; q++) e[q] *= f; }
        m.setMatrixAt(k, dm); if (from.instanceColor) { from.getColorAt(i, dc); m.setColorAt(k, dc); } k++;
      }
      m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    }
  };
  dress(cypMesh, cypLeafGeo, cypCardMat, 4, cypFarLeafGeo);
  const col = new THREE.Color();
  const crowns = fruitTrees.map(t => ({ ...t, y: heightAt(t.x, t.z), col: t.kind === 3 ? '#4f7a2e' : kinds[t.kind].leaf }));
  const farCrowns = outsideTrees.map(t => ({ ...t, y: -0.4, col: t.c < 0.5 ? '#4a6a2c' : t.c < 0.8 ? '#5c7a34' : '#3e5c28' }));
  cypMesh.userData.what = () => 'cypress';
  const placeCrown = (list) => (i, d, m) => {
    const t = list[i]; const big = t.kind === 3;
    d.position.set(t.x, t.y + t.s * (big ? 0.75 : 0.55), t.z);
    if (big) d.scale.setScalar(0); else d.scale.set(t.s, t.s * 0.95, t.s); // the chinars are drawn on their own, below
    d.rotation.y = i * 1.7; d.updateMatrix();
    m.setMatrixAt(i, d.matrix); col.set(t.col).offsetHSL(0, 0, t.set ? 0 : (r() - 0.5) * 0.06); m.setColorAt(i, col);
  };
  const crownMesh = im(crownNear, leafMat, crowns.length, placeCrown(crowns));
  dress(crownMesh, crownLeafGeo, leafCardMat, 1.1, crownFarLeafGeo);
  crownMesh.userData.what = (i) => treeId(fruitTrees[i]);
  const chinars = createChinars(scene, fruitTrees.filter((t) => t.kind === 3).map((t) => ({ x: t.x, y: heightAt(t.x, t.z), z: t.z, s: t.s, clear: (x, z) => !inBed(x, z) && heightAt(x, z) < 0.1 && x > WALL_IN.x0 + 0.3 && x < WALL_IN.x1 - 0.3 && z > WALL_IN.z0 + 0.3 && z < WALL_IN.z1 - 0.3 })), { sway: swayMaterial, canvasTex, boxUV, low: lowPower });
  const farCrownMesh = im(crownFar, leafMat, farCrowns.length, placeCrown(farCrowns));
  dress(farCrownMesh, crownLeafGeo, leafCardMat, 1.1, crownFarLeafGeo);
  farCrownMesh.userData.what = () => 'village-tree';
  // a soft dark patch on the ground under each tree, so trees sit in the ground instead of floating
  const blobTex = canvasTex(64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#888'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  blobTex.colorSpace = THREE.NoColorSpace;
  const blobs = [...cyp.map(([x, z, sc]) => [x, z, 1.9 * sc]), ...fruitTrees.map(t => [t.x, t.z, t.s * (t.kind === 3 ? 1.5 : 1.25)]), ...outsideTrees.map(t => [t.x, t.z, t.s * 1.2])];
  const blobMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#160c04', alphaMap: blobTex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), blobs.length);
  blobs.forEach(([x, z, rr], i) => { dummy.position.set(x, heightAt(x, z) > 1 ? heightAt(x, z) + 0.02 : (Math.abs(x) > 60 || z > 62 || z < -92 ? -0.385 : heightAt(x, z) + 0.015), z); dummy.rotation.set(0, 0, 0); dummy.scale.set(rr, 1, rr); dummy.updateMatrix(); blobMesh.setMatrixAt(i, dummy.matrix); });
  blobMesh.renderOrder = 1; scene.add(blobMesh);
  // fruit dots
  // round fruit near you; far away a simpler ball with the same soft shading, which costs a quarter as much to draw
  const ball = (n) => { const g = new THREE.IcosahedronGeometry(0.13, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.normal.setXYZ(i, p.getX(i) / 0.13, p.getY(i) / 0.13, p.getZ(i) / 0.13); return g; };
  const fruitGeo = ball(0), fruitNear = ball(1);
  const fruits = [];
  // the crowns are lumpy, so measure how far the leaves reach in each direction and hang the fruit just outside them
  const AZ = 48, EL = 20, reach = new Float32Array(AZ * EL), C0 = 1.1;
  const bin = (az, el) => (Math.min(AZ - 1, Math.floor((az / (Math.PI * 2) + 0.5) * AZ)) * EL + Math.min(EL - 1, Math.max(0, Math.floor((el / Math.PI + 0.5) * EL))));
  {
    const probe = new THREE.Mesh(crownNear, new THREE.MeshBasicMaterial()), rc = new THREE.Raycaster(), C = new THREE.Vector3(0, C0, 0);
    for (let a = 0; a < AZ; a++) for (let e = 0; e < EL; e++) {
      const az = ((a + 0.5) / AZ - 0.5) * Math.PI * 2, el = ((e + 0.5) / EL - 0.5) * Math.PI, dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      rc.set(C.clone().addScaledVector(dir, 4), dir.clone().negate());
      const hit = rc.intersectObject(probe)[0]; reach[a * EL + e] = hit ? 4 - hit.distance : 0.9;
    }
  }
  const fr = rng(31); // the extra fruit has its own dice, so the rest of the garden stays exactly as it was
  fruitTrees.forEach((t, ti) => {
    if (t.kind === 3) return;
    const rot = ti * 1.7, cr = Math.cos(rot), sr = Math.sin(rot), y0 = heightAt(t.x, t.z) + t.s * 0.55;
    for (let k = 0; k < 19; k++) {
      // the later ones hang round the sides at eye level, where people on the paths see them
      const more = k >= 9; let az = ((more ? (k - 9 + fr()) / 10 : r()) - 0.5) * Math.PI * 2, el = more ? -0.45 + fr() * 0.85 : -0.35 + r() * 1.25;
      const at = bin(az, el), d = reach[at] + 0.07; az = ((Math.floor(at / EL) + 0.5) / AZ - 0.5) * Math.PI * 2; el = ((at % EL + 0.5) / EL - 0.5) * Math.PI; // exactly where it was measured, so none hang in the air
      const lx = Math.cos(az) * Math.cos(el) * d, ly = C0 + Math.sin(el) * d, lz = Math.sin(az) * Math.cos(el) * d;
      // same turn, stretch and position as the crown instance
      const wx = (lx * cr + lz * sr) * t.s, wz = (-lx * sr + lz * cr) * t.s;
      fruits.push({ x: t.x + wx, y: y0 + ly * t.s * 0.95, z: t.z + wz, c: kinds[t.kind].fruit, id: treeId(t), long: treeId(t) === 'mango' });
    }
  });
  const fruitMesh = im(fruitGeo, fruitMat, fruits.length, (i, d, m) => { const f = fruits[i]; d.position.set(f.x, f.y, f.z); if (f.long) d.scale.set(0.8, 1.2, 0.8); else d.scale.setScalar(f.id === 'orange' ? 0.72 : 0.84); d.rotation.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(f.c)); }, false);
  dress(fruitMesh, fruitNear, fruitMat, 0, lowPower ? 14 : 22);
  // close up, every fruit hangs from a stalk, and a pomegranate has its pointed crown
  {
    const tri = (...v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    const ring = (n, r0, y0, r1, y1, w) => { const v = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = Math.PI / n * w; v.push(Math.cos(a - b) * r0, y0, Math.sin(a - b) * r0, Math.cos(a + b) * r0, y0, Math.sin(a + b) * r0, Math.cos(a) * r1, y1, Math.sin(a) * r1); } return v; };
    const part = (list, geo, color) => {
      const from = new THREE.InstancedMesh(geo, fruitMat, list.length), m4 = new THREE.Matrix4();
      list.forEach((i, k) => { fruitMesh.getMatrixAt(i, m4); from.setMatrixAt(k, m4); });
      dress(from, geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }), 0, lowPower ? 9 : 13);
    };
    const all = fruits.map((_, i) => i);
    part(all, tri(...ring(5, 0.022, 0.129, 0.07, 0.122, 1), ...ring(3, 0.011, 0.12, 0.004, 0.27, 1)), '#5d7a34');
    part(all.filter((i) => fruits[i].id === 'pomegranate'), tri(...ring(6, 0.036, -0.115, 0.064, -0.2, 1.05), ...ring(6, 0.036, -0.115, 0.03, -0.165, 1.05)), '#c4502f');
  }

  fruitMesh.userData.what = (i) => fruits[i].id;
  // ---- flower beds ----
  const palettes = [['#c8243a', '#e0475b', '#f2a3b3', '#fff4f0'], ['#f0c43a', '#e98b2a', '#fff1c4', '#d9542e'], ['#7a4fb4', '#a986d8', '#f4efe6', '#5b3f9c'], ['#e23b58', '#f6d04d', '#ffffff', '#ec7a2e']];
  const SPECIES = { '#c8243a': 'rose', '#e0475b': 'rose', '#f2a3b3': 'rose', '#fff4f0': 'jasmine', '#f0c43a': 'tulip', '#e98b2a': 'tulip', '#fff1c4': 'narcissus', '#d9542e': 'tulip',
    '#7a4fb4': 'iris', '#a986d8': 'iris', '#f4efe6': 'jasmine', '#5b3f9c': 'iris', '#e23b58': 'rose', '#f6d04d': 'narcissus', '#ffffff': 'jasmine', '#ec7a2e': 'tulip' };
  const flowers = [], bushes = [];
  const step = lowPower ? 0.55 : 0.42;
  BEDS.forEach(([x0, x1, z0, z1], bi) => {
    const pal = palettes[(bi * 3 + (x0 < 0 ? 1 : 0)) % 4];
    for (const inset of [0.7, 1.25, 1.8]) {
      const edges = [[x0 + inset, z0 + inset, x1 - inset, z0 + inset], [x1 - inset, z0 + inset, x1 - inset, z1 - inset], [x1 - inset, z1 - inset, x0 + inset, z1 - inset], [x0 + inset, z1 - inset, x0 + inset, z0 + inset]];
      for (const [ax, az, bx, bz] of edges) {
        const len = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s < len; s += step) {
          const x = ax + (bx - ax) * s / len + (r() - 0.5) * 0.18, z = az + (bz - az) * s / len + (r() - 0.5) * 0.18;
          if (paved(x, z)) continue;
          if (inset === 1.8) { if (r() < 0.45) bushes.push([x, z]); continue; }
          flowers.push({ x, z, c: pal[inset === 0.7 ? (r() < 0.75 ? 0 : 1) : (r() < 0.6 ? 2 : 3)], s: 0.75 + r() * 0.5 });
        }
      }
    }
    // a diamond pattern of flowers in the middle of each bed
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let a = 0; a < Math.PI * 2; a += step / 3.2) {
      const rr = 3.2 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
      flowers.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, c: pal[1], s: 0.9 });
    }
  });
  // each kind of flower gets its own bloom, so the beds read as roses, tulips, irises, narcissus and jasmine
  const bloomPart = (g, col) => { // give a part vertex colours: col(x, y, z) -> [r, g, b]
    g.deleteAttribute('uv'); const p = g.attributes.position, cl = [];
    for (let i = 0; i < p.count; i++) cl.push(...col(p.getX(i), p.getY(i), p.getZ(i)));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); return g;
  };
  // one petal lying along +x: cupped upward by `curl`, its tip raised (tilt > 0) or drooping (tilt < 0), turned to angle `a`
  const petal = (len, wid, curl, tilt, a, y = 0, base = 0.5) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0);
    sh.quadraticCurveTo(len * 0.45, wid * 0.75, len, 0); sh.quadraticCurveTo(len * 0.45, -wid * 0.75, 0, 0);
    const g = new THREE.ShapeGeometry(sh, 3).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / len, v = p.getZ(i) / wid; p.setY(i, curl * (u * u + v * v * 0.8)); }
    g.rotateZ(tilt).rotateY(a).translate(0, y, 0);
    return bloomPart(g, (x, yy, z) => { const k = Math.min(1, Math.hypot(x, z) / len); return [base + (1.05 - base) * k, base + (1.05 - base) * k, base + (1.05 - base) * k]; });
  };
  const finish = (parts) => { const g = mergeGeometries(parts); g.translate(0, 0.36, 0); g.computeVertexNormals(); return g; };
  const BLOOMS = {
    rose: finish([
      ...[0, 1, 2, 3, 4].map(i => petal(0.15, 0.14, 0.05, 0.3, i * 1.2566, 0, 0.55)),
      ...[0, 1, 2, 3, 4].map(i => petal(0.1, 0.1, 0.05, 0.85, i * 1.2566 + 0.63, 0.015, 0.5)),
      bloomPart(new THREE.SphereGeometry(0.04, 6, 3).scale(1, 0.8, 1).translate(0, 0.04, 0), () => [0.55, 0.5, 0.5]),
    ]),
    tulip: finish([bloomPart((() => {
      const g = lathe([[0.001, -0.01], [0.07, 0.015], [0.092, 0.09], [0.068, 0.19]], 9);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.15) { const t = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + 0.035 * Math.abs(Math.cos(t * 1.5))); }
      return g;
    })(), (x, y) => { const k = Math.min(1, (y + 0.01) / 0.2); return [0.62 + 0.42 * k, 0.6 + 0.44 * k, 0.55 + 0.5 * k]; })]),
    iris: finish([
      ...[0, 1, 2].map(i => petal(0.17, 0.15, 0.03, -0.45, i * 2.094, 0, 0.6)),       // falls, drooping
      ...[0, 1, 2].map(i => petal(0.14, 0.12, 0.05, 1.0, i * 2.094 + 1.047, 0.01, 0.75)), // standards, upright
    ]),
    narcissus: finish([
      ...[0, 1, 2, 3, 4, 5].map(i => petal(0.13, 0.075, 0.012, 0.12, i * 1.047, 0, 0.95)),
      bloomPart(new THREE.CylinderGeometry(0.045, 0.028, 0.055, 7, 1, true).translate(0, 0.03, 0), () => [1.0, 0.62, 0.2]),
    ]),
    jasmine: finish([
      ...[0, 1, 2, 3, 4].map(i => petal(0.1, 0.075, 0.01, 0.08, i * 1.2566, 0.005, 0.92)),
      bloomPart(new THREE.CylinderGeometry(0.012, 0.008, 0.05, 4, 1, true).translate(0, -0.02, 0), () => [0.85, 0.9, 0.75]),
    ]),
  };
  // the same flowers for the bed right in front of you, with rounded, cupped petals.
  // A petal is four rows from base to tip: R = distance from the flower's middle, Y = height, W = half its width
  const cupPetal = (a, R, Y, W, shade, mark, fine = false) => { // fine: a smooth curve through the four rows, for flowers of few petals
    const pos = [], c = [], idx = [], N = fine && !lowPower ? 7 : 4, V = fine && !lowPower ? [-1, -0.55, 0, 0.55, 1] : [-1, 0, 1], C = V.length;
    const along = (Q, t) => { const i = Math.min(2, Math.floor(t)), f = t - i, p = Q[Math.max(0, i - 1)], q = Q[i], u = Q[i + 1], w = Q[Math.min(3, i + 2)]; return q + 0.5 * f * (u - p + f * (2 * p - 5 * q + 4 * u - w + f * (3 * (q - u) + w - p))); };
    for (let i = 0; i < N; i++) for (const v of V) {
      const t = i / (N - 1) * 3, Ri = along(R, t), Wi = Math.max(0.003, along(W, t));
      const th = a + v * Wi / Math.max(Ri, Wi * 0.9), lift = v * v * 0.12 * Wi, k = (shade[0] + (shade[1] - shade[0]) * t / 3) * (0.92 + 0.08 * Math.abs(v));
      pos.push(Math.cos(th) * Ri, along(Y, t) + lift, Math.sin(th) * Ri);
      c.push(...(mark && Math.abs(v) < 0.3 && t < 2.1 ? mark : [k, k, k]));
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < C - 1; j++) { const q = i * C + j; idx.push(q, q + C, q + 1, q + 1, q + C, q + C + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); return g;
  };
  const whorl = (n, off, ...a) => Array.from({ length: n }, (_, i) => cupPetal((i + off) / n * Math.PI * 2, ...a));
  const NEAR_BLOOMS = {
    rose: finish([
      ...whorl(5, 0, [0.015, 0.08, 0.128, 0.142], [0, 0.012, 0.038, 0.026], [0.02, 0.062, 0.078, 0.045], [0.6, 1.08]),
      ...whorl(5, 0.5, [0.01, 0.058, 0.088, 0.094], [0.005, 0.03, 0.076, 0.09], [0.015, 0.046, 0.058, 0.034], [0.5, 1]),
      ...whorl(4, 0.2, [0.008, 0.036, 0.052, 0.046], [0.01, 0.04, 0.09, 0.112], [0.01, 0.036, 0.042, 0.024], [0.42, 0.9]),
      ...whorl(3, 0.6, [0.004, 0.018, 0.024, 0.014], [0.02, 0.06, 0.1, 0.12], [0.008, 0.02, 0.022, 0.012], [0.35, 0.75]),
    ]),
    tulip: finish([
      ...whorl(3, 0, [0.012, 0.08, 0.088, 0.1], [-0.012, 0.03, 0.135, 0.232], [0.014, 0.075, 0.07, 0.006], [0.66, 1.1], null, true),
      ...whorl(3, 0.5, [0.01, 0.07, 0.078, 0.066], [-0.01, 0.03, 0.135, 0.222], [0.012, 0.07, 0.066, 0.008], [0.5, 0.94], null, true),
    ]),
    iris: finish([
      ...whorl(3, 0, [0.01, 0.07, 0.13, 0.148], [0.02, 0.036, 0.004, -0.075], [0.012, 0.036, 0.06, 0.03], [0.7, 1.08], [2.0, 2.4, 0.35], true),
      ...whorl(3, 0.5, [0.01, 0.042, 0.052, 0.022], [0.02, 0.07, 0.14, 0.19], [0.012, 0.036, 0.046, 0.018], [0.7, 1.12], null, true),
    ]),
    narcissus: finish([
      ...whorl(6, 0, [0.018, 0.068, 0.108, 0.136], [0, 0.008, 0.012, -0.002], [0.014, 0.034, 0.032, 0.004], [0.88, 1.06], null, true),
      bloomPart(new THREE.CylinderGeometry(0.05, 0.026, 0.06, 11, 1, true).translate(0, 0.032, 0), (x, y) => y > 0.03 ? [1.05, 0.66, 0.2] : [0.85, 0.42, 0.12]),
    ]),
    jasmine: finish([
      ...whorl(5, 0, [0.008, 0.042, 0.08, 0.102], [0, 0.006, 0.01, 0.002], [0.007, 0.026, 0.035, 0.012], [0.82, 1.05], null, true),
      bloomPart(new THREE.CylinderGeometry(0.012, 0.008, 0.05, 5, 1, true).translate(0, -0.02, 0), () => [0.85, 0.9, 0.7]),
    ]),
  };
  // green stems and a pair of leaves, drawn as their own mesh so white and coloured flowers all get green stems
  const stemGeo = (() => {
    const st = new THREE.CylinderGeometry(0.01, 0.014, 0.37, 4, 1, true).translate(0, 0.185, 0).toNonIndexed();
    const leaf = (a, y) => {
      // a long blade that rises from the stem, folds along its middle and bends over at the tip
      const lg = new THREE.BufferGeometry(), A = [0, y, 0], L = [0.06, y + 0.1, 0.026], M = [0.066, y + 0.088, 0], N = [0.06, y + 0.1, -0.026], T = [0.15, y + 0.17, 0.008], pos = [];
      for (const [p, q, u] of [[A, L, M], [A, M, N], [L, T, M], [M, T, N]]) pos.push(...p, ...q, ...u, ...p, ...u, ...q);
      lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      lg.computeVertexNormals(); return lg.rotateY(a);
    };
    st.deleteAttribute('uv');
    const m = mergeGeometries([st, leaf(0.4, 0.05), leaf(3.3, 0.1)]); m.computeVertexNormals(); return m;
  })();
  // Flowers, bushes and grass are drawn bed by bed: beds out of view cost nothing, and beds far away use simpler
  // shapes. splitByBed takes a finished mesh apart; each part is shown while its bed is `from`..`to` metres away.
  const bedParts = BEDS.map(() => []);
  const splitByBed = (mesh, ...levels) => {
    const lists = BEDS.map(() => []), a = mesh.instanceMatrix.array, m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < mesh.count; i++) {
      const x = a[i * 16 + 12], z = a[i * 16 + 14]; let bi = 0, bd = Infinity;
      BEDS.forEach(([x0, x1, z0, z1], j) => { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); if (d < bd) { bd = d; bi = j; } });
      lists[bi].push(i);
    }
    lists.forEach((list, bi) => {
      if (!list.length) return;
      let first = null;
      for (const { geo = mesh.geometry, from = 0, to = Infinity } of levels) {
        const part = new THREE.InstancedMesh(geo, mesh.material, list.length); part.receiveShadow = true;
        if (first) { part.instanceMatrix = first.instanceMatrix; part.instanceColor = first.instanceColor; }
        else { first = part; list.forEach((i, k) => { mesh.getMatrixAt(i, m4); part.setMatrixAt(k, m4); if (mesh.instanceColor) { mesh.getColorAt(i, c); part.setColorAt(k, c); } }); }
        scene.add(part); bedParts[bi].push({ part, from, to });
      }
    });
    scene.remove(mesh);
  };
  const showBeds = () => {
    const c = camera.position;
    BEDS.forEach(([x0, x1, z0, z1], bi) => {
      const d = Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), c.y, Math.max(z0 - c.z, 0, c.z - z1));
      for (const q of bedParts[bi]) q.part.visible = d >= q.from && d < q.to;
    });
  };
  const CLOSE = lowPower ? 5 : 8, FULL = lowPower ? 20 : 30, GRASS = lowPower ? 34 : 48; // metres
  const flowerMats = [];
  const flowerMat = swayMaterial({ side: THREE.DoubleSide, vertexColors: true }, 0.06);
  for (const f of flowers) { dummy.position.set(f.x, -0.35, f.z); dummy.scale.setScalar(f.s * (0.85 + r() * 0.25)); dummy.rotation.set((r() - 0.5) * 0.35, r() * 6.3, (r() - 0.5) * 0.35); dummy.updateMatrix(); flowerMats.push(dummy.matrix.clone()); f.head = new THREE.Vector3(0, 0.42, 0).applyMatrix4(dummy.matrix); }
  for (const kind of Object.keys(BLOOMS)) {
    const idx = []; flowers.forEach((f, i) => { if ((SPECIES[f.c] || 'rose') === kind) idx.push(i); });
    if (idx.length) splitByBed(im(BLOOMS[kind], flowerMat, idx.length, (j, d, m) => { d.matrix.copy(flowerMats[idx[j]]); m.setColorAt(j, col.set(flowers[idx[j]].c)); }, false), { geo: NEAR_BLOOMS[kind], to: CLOSE }, { geo: BLOOMS[kind], from: CLOSE, to: FULL });
  }
  splitByBed(im(stemGeo, swayMaterial({ color: '#4d7a2c', side: THREE.DoubleSide }, 0.06), flowers.length, (i, d) => { d.matrix.copy(flowerMats[i]); }, false), { to: FULL });
  // far away a flower is a little open cup of colour
  const cupGeo = (() => {
    const pos = [], n = [], c = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566, b = a + 1.2566;
      pos.push(0, 0.33, 0, Math.cos(b) * 0.12, 0.44, Math.sin(b) * 0.12, Math.cos(a) * 0.12, 0.44, Math.sin(a) * 0.12);
      for (const k of [a + 0.63, b, a]) n.push(Math.cos(k) * 0.5, 0.86, Math.sin(k) * 0.5); c.push(0.6, 0.6, 0.6, 1, 1, 1, 1, 1, 1);
    }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
  })();
  splitByBed(im(cupGeo, flowerMat, flowers.length, (i, d, m) => { d.matrix.copy(flowerMats[i]); m.setColorAt(i, col.set(flowers[i].c)); }, false), { from: FULL });
  const bushGeo = boxUV(new THREE.IcosahedronGeometry(0.4, 1).scale(1, 0.72, 1).translate(0, 0.14, 0), 2.2);
  const bushMat = swayMaterial({ color: new THREE.Color('#46702b').multiplyScalar(1.55), map: leafTile, emissiveMap: leafTile }, 0.03, true), bushCardMat = swayMaterial({ ...broadSpray, color: '#5a8a36' }, 0.03, true, true);
  bushMat.emissive.set('#14220a').multiplyScalar(1.5); bushCardMat.emissive.set('#22380f'); bushCardMat.emissiveMap = bushCardMat.map;
  const bushLeafGeo = (() => {
    const q = rng(23), cards = [], N = lowPower ? 16 : 26;
    for (let i = 0; i < N; i++) {
      const y = 1 - 1.25 * (i + 0.5) / N, a = i * 2.39996, w = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
      const jit = () => new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5);
      cards.push([new THREE.Vector3(d.x * 0.4, d.y * 0.29 + 0.14, d.z * 0.4), d.clone().addScaledVector(jit(), 1.1).normalize(), jit().normalize(), 0.15 + q() * 0.05, d.clone().addScaledVector(jit(), 0.4).normalize(), 0.95 + y * 0.2 + q() * 0.25]);
    }
    return cardGeo(cards);
  })();
  const bushMesh = im(bushGeo, bushMat, bushes.length, (i, d) => { const [x, z] = bushes[i]; d.position.set(x, -0.35, z); d.scale.setScalar(0.8 + r() * 0.5); d.rotation.y = r() * 6; d.updateMatrix(); }, false);
  dress(bushMesh, bushLeafGeo, bushCardMat, 0.14, lowPower ? 12 : 18);
  splitByBed(bushMesh, { to: FULL * 1.5 }, { geo: boxUV(new THREE.IcosahedronGeometry(0.42, 0).scale(1, 0.72, 1).translate(0, 0.14, 0), 2.2), from: FULL * 1.5 });

  // ---- grass tufts in the beds ----
  const tuftGeo = (() => {
    const pos = [], col = [];
    // a clump of thin blades, each bending outward as it rises
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4, ca = Math.cos(a), sa = Math.sin(a), q = ((k * 37) % 11) / 11, w = 0.013, h = 0.15 + q * 0.15, b = 0.03 + (k % 3) * 0.025, lean = 0.05 + q * 0.09;
      const at = (o, y, side) => [ca * o - sa * side, y, sa * o + ca * side];
      const l0 = at(b, 0, -w), r0 = at(b, 0, w), l1 = at(b + lean * 0.35, h * 0.62, -w * 0.8), r1 = at(b + lean * 0.35, h * 0.62, w * 0.8), tip = at(b + lean, h, 0);
      pos.push(...l0, ...r0, ...r1, ...l0, ...r1, ...l1, ...l1, ...r1, ...tip);
      const lo = [0.72, 0.78, 0.66], mi = [1.05, 1.08, 0.86], hi = [1.45, 1.4, 1.05]; col.push(...lo, ...lo, ...mi, ...lo, ...mi, ...mi, ...mi, ...mi, ...hi);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); // lit from the sky, like the lawn they grow from
    return g;
  })();
  const tufts = [];
  const spacing = lowPower ? 1.15 : 0.8;
  for (const [x0, x1, z0, z1] of BEDS) for (let x = x0 + 0.5; x < x1 - 0.4; x += spacing) for (let z = z0 + 0.5; z < z1 - 0.4; z += spacing) {
    const tx = x + (r() - 0.5) * spacing, tz = z + (r() - 0.5) * spacing;
    if (inBed(tx, tz) && !paved(tx, tz)) tufts.push([tx, tz]);
  }
  const tuftMat = dappled(swayMaterial({ vertexColors: true, side: THREE.DoubleSide }, 0.16, false, true));
  splitByBed(im(tuftGeo, tuftMat, tufts.length, (i, d, m) => { const [x, z] = tufts[i]; d.position.set(x, -0.36, z); d.scale.set(1, 0.7 + r() * 0.8, 1); d.rotation.set(0, r() * 6.3, 0); d.updateMatrix(); m.setColorAt(i, col.set(r() < 0.5 ? '#5f8a35' : '#6f9a3e').offsetHSL(0, 0, (r() - 0.5) * 0.08)); }, false), { to: GRASS });
  // fallen leaves under the fruit trees, brown and yellow, lying as they dropped; drawn only from eye height
  const litter = (() => {
    const q = rng(611), p = [], c = [], k = new THREE.Color(), TONE = ['#7a4f22', '#9a6a2c', '#b98a34', '#6b5a2a', '#8c4a1e', '#a79a45'], under = fruitTrees.filter((t) => t.kind < 3 && Math.abs(t.z) < 54);
    for (let i = 0; i < (lowPower ? 34 : 70); i++) {
      const a = q() * 6.28, d = 0.16 + 0.95 * Math.sqrt(q()), x = Math.cos(a) * d, z = Math.sin(a) * d, t = q() * 6.28, L = 0.02 + q() * 0.013, W2 = L * 0.36, ux = Math.cos(t), uz = Math.sin(t), y = 0.006 + q() * 0.012, lift = q() * 0.012;
      const at = (u, v, h) => [x + ux * L * u + uz * W2 * v, y + h, z + uz * L * u - ux * W2 * v], tail = at(-1, 0, 0), tip = at(1.1, 0, lift * 0.5), a1 = at(-0.45, 0.9, lift), b1 = at(0.35, 0.85, lift), a2 = at(-0.45, -0.9, lift), b2 = at(0.35, -0.85, lift);
      p.push(...tail, ...tip, ...a1, ...tip, ...b1, ...a1, ...tail, ...a2, ...tip, ...tip, ...a2, ...b2); k.set(TONE[(q() * TONE.length) | 0]).multiplyScalar(0.8 + q() * 0.4); for (let j = 0; j < 12; j++) { const v = (j / 3 | 0) % 2 ? 1 : 0.9; c.push(k.r * v, k.g * v, k.b * v); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.InstancedMesh(g, dappled(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), under.length), o = new THREE.Object3D();
    under.forEach((t, i) => { o.position.set(t.x, -0.35, t.z); o.rotation.y = i * 1.9; o.scale.setScalar(t.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  })();
  // wild grass outside the gate, along the foot of the wall and the edges of the track; drawn only when you are near it
  const wild = []; { const q = rng(83); while (wild.length < (lowPower ? 420 : 1000)) { const x = (q() - 0.5) * 104, z = 61.8 + Math.pow(q(), 1.3) * 48, ax = Math.abs(x); if (ax < 12.5 && z < 91 || ax < 6.6 || (Math.abs(z - W.z1 - 22) < 7.6 && ax < 42)) continue; const n = 1 + q() * 4; for (let k = 0; k < n; k++) wild.push([x + (q() - 0.5) * 1.1, z + (q() - 0.5) * 0.9, 0.9 + q() * 1.1, q()]); } }
  const wildMesh = im(tuftGeo, tuftMat, wild.length, (i, d, m) => { const [x, z, k, c] = wild[i]; d.position.set(x, -0.41, z); d.scale.set(k * 0.9, k, k * 0.9); d.rotation.set(0, c * 40, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(c < 0.35 ? '#8f8a48' : c < 0.7 ? '#6f7f3a' : '#5f7a35')); }, false);

  // ---- soft contact shadows where walls meet the ground and along the sunken beds ----
  const aoTex = canvasTex(64, (g, s) => { const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  aoTex.colorSpace = THREE.NoColorSpace;
  const aoGeos = [];
  // a strip from (ax,az) to (bx,bz), shading toward the side given by (nx,nz)
  const ao = (ax, az, bx, bz, nx, nz, w, y) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ax, y, az, bx, y, bz, ax + nx * w, y, az + nz * w, bx + nx * w, y, bz + nz * w], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]); aoGeos.push(g.toNonIndexed());
  };
  ao(W.x0, W.z0, W.x0, W.z1, 1, 0, 2.2, 0.012); ao(W.x1, W.z0, W.x1, W.z1, -1, 0, 2.2, 0.012);
  ao(W.x0, W.z0, W.x1, W.z0, 0, 1, 2.2, 0.012); ao(W.x0, W.z1, W.x1, W.z1, 0, -1, 2.2, 0.012);
  ao(TERRACE.x0, TERRACE.z1, -5, TERRACE.z1, 0, 1, 2.5, 0.012); ao(5, TERRACE.z1, TERRACE.x1, TERRACE.z1, 0, 1, 2.5, 0.012);
  ao(TERRACE.x0, TERRACE.z0, TERRACE.x0, TERRACE.z1, -1, 0, 2.5, 0.012); ao(TERRACE.x1, TERRACE.z0, TERRACE.x1, TERRACE.z1, 1, 0, 2.5, 0.012);
  for (const [x0, x1, z0, z1] of BEDS) {
    const y = -0.345, w = 1.1;
    ao(x0, z0, x1, z0, 0, 1, w, y); ao(x0, z1, x1, z1, 0, -1, w, y); ao(x0, z0, x0, z1, 1, 0, w, y); ao(x1, z0, x1, z1, -1, 0, w, y);
  }
  const aoMesh = new THREE.Mesh(mergeGeometries(aoGeos), new THREE.MeshBasicMaterial({ color: '#1a0e06', alphaMap: aoTex, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  aoMesh.renderOrder = 1; scene.add(aoMesh);

  // ---- distant hills ----
  // two ranges of hills around the horizon: a nearer green one and a far blue one in the haze
  const ridge = (radius, base, amp, seed, segs = 240) => {
    const rr = rng(seed), ph = [rr() * 6, rr() * 6, rr() * 6, rr() * 6];
    const pos = [], idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * Math.PI * 2;
      let h = Math.sin(a * 3 + ph[0]) * 0.35 + Math.sin(a * 7 + ph[1]) * 0.25 + Math.sin(a * 17 + ph[2]) * 0.12 + Math.sin(a * 41 + ph[3]) * 0.05;
      h = base + amp * Math.max(0.08, 0.55 + h);
      const toward = Math.cos(a - Math.PI / 2); // keep the view behind the gateway lower
      h *= 1 - 0.35 * Math.max(0, toward);
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      pos.push(x, -5, z, x * 0.985, h, z * 0.985);
      if (i < segs) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const hillsNear = new THREE.Mesh(ridge(560, 8, 46, 5), new THREE.MeshLambertMaterial({ color: '#7d8a5c', side: THREE.DoubleSide })); scene.add(hillsNear);
  const farHills = new THREE.MeshBasicMaterial({ color: '#b8bcbc', fog: false, side: THREE.DoubleSide });
  const hillsFar = new THREE.Mesh(ridge(840, 30, 120, 9), farHills); scene.add(hillsFar);

  // ---- birds (kites circling) ----
  const birds = [];
  const birdMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#2e2418' });
  // Flat bird parts are outlines [x, z] fanned from their first point; a bird flies towards +z.
  const tinted = (g, col) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const p = g.attributes.position, out = [], c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.set(col(p.getX(i), p.getZ(i))); out.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3)); return g; };
  const flat = (pts, lift, col) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i)));
    g.computeVertexNormals(); return tinted(g, col);
  };
  const birdBody = (prof, col) => tinted(lathe(prof, 8).rotateX(Math.PI / 2), col);
  // black kite: long wings bent at the wrist, spread "fingers" at the tips, a forked tail
  const kiteWing = flat([[0.05, 0.3], [0.42, 0.4], [0.8, 0.46], [1.2, 0.3], [1.52, 0.12], [1.24, 0.13], [1.56, -0.04], [1.22, 0.02], [1.5, -0.2], [1.14, -0.08], [1.36, -0.32], [0.98, -0.14], [0.6, -0.16], [0.3, -0.22], [0.05, -0.24]], (x) => 0.12 * Math.sin(Math.min(1, x) * 1.6), (x) => x > 1.1 ? '#1d1511' : x > 0.8 ? '#7d6650' : '#4a372a');
  const kiteBody = mergeGeometries([
    birdBody([[0.001, -0.55], [0.07, -0.45], [0.13, -0.1], [0.14, 0.2], [0.09, 0.42], [0.095, 0.52], [0.06, 0.62], [0.001, 0.72]], (x, z) => z > 0.6 ? '#caa23c' : z > 0.38 ? '#8a7560' : '#4d3a2c'),
    flat([[0, -0.4], [0.07, -0.4], [0.26, -1.05], [0, -0.92], [-0.26, -1.05], [-0.07, -0.4]], () => 0, () => '#54402f')]);
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(kiteBody, birdMat), wl = new THREE.Mesh(kiteWing, birdMat), wr = new THREE.Mesh(kiteWing, birdMat); wr.scale.x = -1;
    g.add(body, wl, wr); scene.add(g);
    birds.push({ g, wl, wr, cx: (r() - 0.5) * 80, cz: (r() - 0.5) * 100 - 15, rad: 25 + r() * 40, h: 35 + r() * 30, sp: (0.08 + r() * 0.06) * (r() < 0.5 ? 1 : -1), ph: r() * 6 });
  }

  // rose-ringed parakeets: pointed wings, a long thin tail, a red beak and a dark ring round the neck
  const parrotWing = flat([[0.04, 0.24], [0.5, 0.3], [0.95, 0.1], [1.2, -0.16], [0.7, -0.14], [0.3, -0.2], [0.04, -0.2]], (x) => 0.1 * x, (x) => x > 0.6 ? '#2f7a3a' : '#5dbb3f');
  const parrotBody = mergeGeometries([
    birdBody([[0.001, -0.4], [0.07, -0.25], [0.12, 0.05], [0.1, 0.28], [0.115, 0.36], [0.1, 0.5], [0.045, 0.56], [0.001, 0.64]], (x, z) => z > 0.53 ? '#c8242a' : z > 0.27 && z < 0.31 ? '#3a2430' : '#6cc648'),
    flat([[0, -0.25], [0.07, -0.3], [0.05, -0.8], [0, -1.35], [-0.05, -0.8], [-0.07, -0.3]], () => 0, (x, z) => z < -0.7 ? '#4f9fb0' : '#58b244')]);
  const parrots = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(parrotBody, birdMat), wl = new THREE.Mesh(parrotWing, birdMat), wr = new THREE.Mesh(parrotWing, birdMat); wr.scale.x = -1;
    g.scale.setScalar(0.5); g.add(body, wl, wr); scene.add(g);
    parrots.push({ g, wl, wr, ox: (r() - 0.5) * 8, oy: (r() - 0.5) * 3, oz: (r() - 0.5) * 8, ph: r() * 6 });
  }

  // ---- butterflies near flowers ----
  const bfN = lowPower ? 24 : 48;
  const bfGeo = (() => {
    // a wing is its outline, drawn once in black and once a little smaller in the butterfly's own colour, with pale spots on the edge
    const fore = [[0.004, 0.012], [0.05, 0.075], [0.1, 0.105], [0.135, 0.1], [0.14, 0.07], [0.125, 0.03], [0.1, 0.004], [0.05, -0.008], [0.004, -0.006]];
    const hind = [[0.004, 0], [0.06, -0.006], [0.098, -0.02], [0.108, -0.05], [0.088, -0.082], [0.055, -0.095], [0.028, -0.075], [0.004, -0.03]];
    const pos = [], cl = [];
    const fan = (pts, y, c, sx) => { for (let i = 1; i < pts.length - 1; i++) for (const q of [0, i, i + 1]) { pos.push(sx * pts[q][0], y, pts[q][1]); cl.push(...c); } };
    const shrink = (pts, k) => { const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length * 0.85, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length; return pts.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]); };
    for (const sx of [-1, 1]) for (const w of [hind, fore]) {
      const lift = w === fore ? 0.002 : 0;
      fan(w, lift, [0.035, 0.028, 0.025], sx);
      for (const d of [0.0012, -0.0012]) fan(shrink(w, 0.76), lift + d, [0.95, 0.95, 0.95], sx);
      for (const [px, pz] of w === fore ? [[0.128, 0.085], [0.127, 0.06]] : [[0.096, -0.055], [0.08, -0.077]]) for (const d of [0.0016, -0.0016]) fan([[px - 0.005, pz], [px, pz + 0.006], [px + 0.005, pz], [px, pz - 0.006]], lift + d, [1, 1, 1], sx);
    }
    fan([[0, 0.05], [0.006, 0.03], [0.007, 0], [0.004, -0.05], [0, -0.06]], 0.004, [0.05, 0.035, 0.03], 1); fan([[0, 0.05], [0.006, 0.03], [0.007, 0], [0.004, -0.05], [0, -0.06]], 0.004, [0.05, 0.035, 0.03], -1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); return g;
  })();
  const bfMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, color: '#e4dccb' }); // thin wings glow in the sun from both sides
  bfMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = shared.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float flap = sin(uTime * 26.0 + instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 3.0) * 0.9 + 0.35;
      float ax = abs(position.x);
      transformed.x = sign(position.x) * ax * cos(flap) - sign(position.x) * position.y * sin(flap);
      transformed.y = ax * sin(flap) + position.y * cos(flap);`);
  };
  const bfMesh = new THREE.InstancedMesh(bfGeo, bfMat, bfN);
  const bfs = [];
  const bfCols = ['#f7d23a', '#fffdf2', '#f0761e', '#6fa8ee']; // yellow, white, tiger orange, blue
  for (let i = 0; i < bfN; i++) {
    const b = BEDS[(r() * BEDS.length) | 0];
    let bx = b[0] + 1 + r() * (b[1] - b[0] - 2), bz = b[2] + 1 + r() * (b[3] - b[2] - 2);
    if (paved(bx, bz)) { bx = (b[0] + b[1]) / 2; bz = (b[2] + b[3]) / 2; }
    bfs.push({ x: bx, z: bz, ph: r() * 10, sp: 0.6 + r() * 0.6 });
    bfMesh.setColorAt(i, col.set(bfCols[i % 4]));
  }
  bfMesh.frustumCulled = false; scene.add(bfMesh);

  renderer.shadowMap.needsUpdate = true;
  {
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(480, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6f6a3e' }));
    ground.position.y = -2; envScene.add(ground);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.04, 0.1, 1200).texture;
    scene.environmentIntensity = 0.4;
    pm.dispose();
    hemi.intensity = 0.85;
  }

  // ---- moonlight ----
  // little clay oil lamps along the marble edges of the channels and the pool, lit only at night
  const lampAt = [];
  for (let d = 12; d <= 56; d += 4) for (const s of [-1, 1]) {
    lampAt.push([s * 1.34, 0.1, d]); if (d < 52) lampAt.push([s * 1.34, 0.1, -d]);
    if (d < 56) lampAt.push([d, 0.1, s * 1.34], [-d, 0.1, s * 1.34]);
  }
  for (const a of [-7.3, -3.65, 0, 3.65]) lampAt.push([a, 0.39, -7.3], [7.3, 0.39, a], [-a, 0.39, 7.3], [-7.3, 0.39, -a]);
  for (let i = 1; i < 9; i += 2) for (const s of [-1, 1]) lampAt.push([s * 4.7, (i + 1) * TERRACE.h / 9 + 0.05, TERRACE.z1 + 6 - (i + 0.5) * (6 / 9)]);
  // and round every flower bed, on the marble edge, so the side paths are lit as well. Skipped where the channel lamps already are
  for (const [x0, x1, z0, z1] of BEDS) {
    const put = (x, z) => { if (!paved(x, z) && !lampAt.some((q) => Math.hypot(q[0] - x, q[2] - z) < 4)) lampAt.push([x, 0.1, z]); };
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; put(x0 + (x1 - x0) * t, z0); put(x0 + (x1 - x0) * t, z1); put(x0, z0 + (z1 - z0) * t); put(x1, z0 + (z1 - z0) * t); }
  }
  const lampPos = [...lampAt.flat(), 0, TERRACE.h + 8, TOMB.z]; // and the hanging lamp in the tomb
  const lampSize = [...lampAt.map(() => 0.9), 6];
  const lampMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uScale: fmat.uniforms.uScale, uNight: { value: 0 } },
    vertexShader: `attribute float aSize; uniform float uTime, uScale, uNight; varying float vF, vAway;
      void main(){
        float ph = position.x * 3.1 + position.z * 1.7;
        vF = uNight * (0.84 + 0.1 * sin(uTime * 7.0 + ph) + 0.06 * sin(uTime * 17.0 + ph * 2.3));
        vec4 mv = modelViewMatrix * vec4(position + vec3(0.0, 0.09, 0.0), 1.0);
        vAway = aSize > 2.0 ? 0.0 : smoothstep(45.0, 150.0, -mv.z); // from high up each lamp is a spark that still outlines the garden
        gl_PointSize = clamp(uScale * aSize * (1.0 + 1.5 * vAway) / -mv.z, 3.0, 400.0);
        mv.xyz *= 1.0 - 0.35 / max(-mv.z, 1.0); // a touch nearer, so the kerb doesn't slice the halo
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vF, vAway; void main(){
        vec2 c = (gl_PointCoord - 0.5) * 2.0; float d = length(c); if (d > 1.0) discard;
        float flame = exp(-dot(c * vec2(1.7, 1.0), c * vec2(1.7, 1.0)) * mix(90.0, 14.0, vAway)), halo = pow(1.0 - d, 3.0);
        gl_FragColor = vec4((vec3(1.0, 0.85, 0.5) * flame * 1.6 + vec3(1.0, 0.45, 0.12) * halo * 0.45) * vF, 1.0); }`,
  });
  const lampGeo = new THREE.BufferGeometry(); lampGeo.setAttribute('position', new THREE.Float32BufferAttribute(lampPos, 3));
  lampGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(lampSize, 1));
  const lamps = new THREE.Points(lampGeo, lampMat);
  // the pool of warm light each lamp throws on the stone
  const glowTex = canvasTex(128, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    for (let i = 0; i <= 10; i++) { const v = Math.round(255 * Math.pow(1 - i / 10, 2.4)); gr.addColorStop(i / 10, `rgb(${v},${v},${v})`); }
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ff7a24', map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, fog: false });
  const glows = [...lampAt.map(([x, y, z]) => [x, y - 0.02, z, 1.7]), [0, TERRACE.h + 0.22, TOMB.z, 9]];
  const glowMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glowMat, glows.length);
  glows.forEach(([x, y, z, q], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(q, 1, q); dummy.updateMatrix(); glowMesh.setMatrixAt(i, dummy.matrix); });
  const LAMPLIGHT = glowMat.color.clone(); glowMesh.onBeforeRender = (_, __, cam) => glowMat.color.copy(LAMPLIGHT).multiplyScalar(1 + 1.4 * THREE.MathUtils.smoothstep(cam.position.y, 25, 90)); // the light on the paving carries as far as the flames
  glowMesh.renderOrder = 2; lamps.renderOrder = 3; lamps.visible = glowMesh.visible = false; scene.add(glowMesh, lamps);

  // everything that changes between day and moonlight, blended by one number (0 = day, 1 = night)
  let night = 0, hall = 0; // hall: 0 outside, 1 standing in the tomb
  // the tomb's hall at night is lit by its hanging lamp: brightest near it, fading into the corners,
  // with the soft spots of light that pierced brass throws on the walls
  const uBeam = { value: new THREE.Color(1, 1, 1) }, uLamp = { value: 0 }, uSunNow = { value: sunDir.clone() }, lampLit = (sh) => {
    sh.uniforms.uLamp = uLamp; sh.uniforms.uBeam = uBeam; sh.uniforms.uSunNow = uSunNow;
    sh.vertexShader = 'varying vec3 vHall;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHall = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vHall; uniform float uLamp; uniform vec3 uBeam, uSunNow;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        const vec3 L0 = vec3(0.0, ${(TERRACE.h + 7.6).toFixed(2)}, ${TOMB.z.toFixed(1)});
        vec3 hq = abs(vHall - L0);
        float room = (1.0 - smoothstep(${(TOMB.half - TOMB.wall + 0.1).toFixed(2)}, ${(TOMB.half - TOMB.wall + 0.7).toFixed(2)}, max(hq.x, hq.z))) * step(${(TERRACE.h + 0.1).toFixed(2)}, vHall.y) * step(vHall.y, ${(TERRACE.h + 12.9).toFixed(2)});
        if (room > 0.0) {
          // by day the sun shines in through the pierced screens: follow the light back from here to the wall it came through
          vec3 S0 = vec3(-abs(uSunNow.x), uSunNow.yz), hp = vHall - vec3(0.0, ${TERRACE.h.toFixed(2)}, ${TOMB.z.toFixed(1)});
          float east = uSunNow.x > 0.0 ? -1.0 : 1.0; hp.x *= east; // the hall is the same on both sides, so a morning sun is an afternoon one in a mirror
          float sx = (-8.8 - hp.x) / S0.x, sz = (8.8 - hp.z) / S0.z, st = min(sx, sz), sunIn = 0.0;
          vec3 wp = hp + S0 * st; vec2 wq = vec2(sx < sz ? wp.z : wp.x, wp.y);
          float mid = step(abs(wq.x), 2.6); wq -= vec2(sign(wq.x) * 5.2 * (1.0 - mid), mix(7.75, 7.8, mid));
          float wW = mix(0.9, 1.2, mid), wH = mix(3.2, 3.6, mid), arc = wq.y > wH - wW * 1.24 ? wW * sqrt(max(0.0, 1.0 - pow((wq.y - wH + wW * 1.24) / (wW * 1.24), 1.6))) : wW;
          if (wq.y > 0.0 && wq.y < wH && abs(wq.x) < arc && st > 0.05) {
            vec2 jc = fract(wq / 0.42) - 0.5; float ja = atan(jc.y, jc.x), soft = 0.03 + 0.006 * st;
            sunIn = smoothstep(0.36 + soft, 0.36 - soft, length(jc) * (1.0 + 0.13 * cos(ja * 8.0)));
            vec2 jd = abs(fract(wq / 0.42 + 0.5) - 0.5); sunIn = max(sunIn, smoothstep(0.13 + soft, 0.13 - soft, jd.x + jd.y));
            // the cenotaph stands in the way of some of it
            vec3 ta = (vec3(-1.1, 0.3, -2.25) - hp) / S0, tb = (vec3(1.1, 2.1, 2.25) - hp) / S0, lo = min(ta, tb), hi = max(ta, tb);
            if (max(max(lo.x, lo.y), lo.z) + 0.06 < min(min(hi.x, hi.y), hi.z) && min(min(hi.x, hi.y), hi.z) > 0.08) sunIn = 0.0;
          }
          float sl = max(dot(normal, normalize((viewMatrix * vec4(uSunNow, 0.0)).xyz)), 0.0);
          // warm light bouncing off the floor softens the grey of the marble; the corners stay a little darker
          float corner = 1.0 - 0.28 * smoothstep(5.0, 8.8, min(hq.x, hq.z)) - 0.16 * smoothstep(7.0, 12.0, hp.y);
          outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.10, 0.99, 0.86) * corner + diffuseColor.rgb * uBeam * (sunIn * sl * 2.1 + 0.05), room);
          vec3 dirW = normalize(vHall - L0), toL = (viewMatrix * vec4(L0, 1.0)).xyz + vViewPosition;
          float dl = length(toL), lam = max(dot(normal, toL / dl), 0.0);
          vec2 c = vec2(atan(dirW.z, dirW.x) * 5.0930, asin(dirW.y) * 5.4); c.x += 0.5 * mod(floor(c.y), 2.0); c = fract(c) - 0.5;
          float spot = smoothstep(0.40, 0.17, length(c) * (1.0 - 0.2 * cos(atan(c.y, c.x) * 6.0))) * (1.0 - smoothstep(0.55, 0.9, abs(dirW.y)));
          float lit = (0.34 + 0.66 * lam) * (0.8 + 0.7 * spot) * 2.3 / (1.0 + dl * dl * 0.024);
          outgoingLight = mix(outgoingLight, outgoingLight * 0.3 + diffuseColor.rgb * vec3(1.0, 0.71, 0.41) * lit * 0.64, room * uLamp);
        }
      }
      #include <opaque_fragment>`);
  };
  for (const k of ['marble', 'sand', 'floor', 'inlay', 'rug', 'bloom', 'frieze', 'kangura', 'ceiling', 'gold']) mats[k].onBeforeCompile = lampLit;
  // centuries of weather: broad, slow changes of tone across whole walls, so the masonry never looks like a repeated tile
  const weathered = (sh) => { lampLit(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 wp = vHall; float wa = sin(wp.x * 0.61 + 1.7 * sin(wp.z * 0.37 + wp.y * 0.5)) * sin(wp.z * 0.53 + 1.3 * sin(wp.x * 0.29 - wp.y * 0.8)), wb = sin(wp.y * 1.9 + 2.0 * sin(wp.x * 0.83 + wp.z * 0.71)) * sin((wp.x + wp.z) * 1.37 + wp.y);
        diffuseColor.rgb *= 1.0 + 0.09 * wa + 0.05 * wb; diffuseColor.b *= 1.0 + 0.06 * wa; }`); };
  mats.sand.onBeforeCompile = weathered;
  for (const o of solids) if (o.material.isMeshStandardMaterial && o.material.onBeforeCompile !== lampLit && o.material !== mats.sand && o.material !== mats.lamp && o.material !== mats.jali) o.material.onBeforeCompile = lampLit;
  const glowing = new Set(), DAY = { fog: horizon.clone(), sun: sun.color.clone(), sunI: sun.intensity, sky: hemi.color.clone(), gnd: hemi.groundColor.clone(), hemi: hemi.intensity, env: scene.environmentIntensity, far: farHills.color.clone() };
  const NIGHT = { fog: new THREE.Color().setRGB(0.045, 0.062, 0.125), sun: new THREE.Color('#a4bcff'), sunI: 2.3, sky: new THREE.Color('#6f8fdc'), gnd: new THREE.Color('#263052'), hemi: 0.95, env: 0.045, far: new THREE.Color().setRGB(0.03, 0.042, 0.09) };
  scene.traverse((o) => { const m = o.material; if (m?.emissive && (m.emissive.r + m.emissive.g + m.emissive.b > 0)) { m.userData.day = m.emissiveIntensity; glowing.add(m); } });
  let hemiNow = hemi.intensity; const skyNow = hemi.color.clone(), EMBER = new THREE.Color('#ffb469'), DUSK = new THREE.Color('#ff8038'), ROSE = new THREE.Color('#d98a94'), DUSKHILL = new THREE.Color('#a8707c'), HAZE = new THREE.Color().setRGB(0.80, 0.34, 0.17);
  let making = null, floats = null, fireflies = null, pond = null, canopy = null, works = null;
  // a shower by day: `wet` is how hard it rains, `soaked` how wet the stone still is, `bow` the rainbow
  let wet = 0, soaked = 0, bow = 0, stormT = -1, rain = null; const GREY = new THREE.Color().setRGB(0.34, 0.37, 0.40), RAINSKY = new THREE.Color('#aab8c8');
  const stones = [mats.pave, mats.plinth, mats.sand, mats.marble, mats.dome].map((m) => ({ m, rough: m.roughness, color: m.color.clone() }));
  const storm = { get on() { return stormT >= 0; }, start() { if (stormT >= 0 || (night > 0.2 && !dawn)) return false; stormT = 0; return true; } };
  function weather(dt, c) {
    if (stormT < 0) return;
    stormT += dt; const S = THREE.MathUtils.smoothstep, day = dawn ? 1 - S(night, 0.35, 0.6) : 1 - S(night, 0.05, 0.4);
    wet = S(stormT, 1, 5) * (1 - S(stormT, 17, 22)) * day; soaked = S(stormT, 3, 8) * (1 - S(stormT, 26, 46)); bow = S(stormT, 18, 24) * (1 - S(stormT, 40, 50)) * day;
    if (stormT > 50) { stormT = -1; wet = soaked = bow = 0; }
    for (const q of stones) { q.m.roughness = q.rough * (1 - 0.5 * soaked); q.m.color.copy(q.color).multiplyScalar(1 - 0.24 * soaked); }
    rain.set(S(stormT, 3, 6) * (1 - S(stormT, 16, 20)) * day, c, floorAt(c.x, c.z)); applyNight();
  }
  // The hour runs round like a clock: 0 morning, 1 day, 2 evening, 3 night, and so back to 4, the next morning.
  // The sun really is in the east at dawn and in the west from the afternoon on, so the shadows turn with it.
  let hour = 1, hourTo = 1, dawn = 0, still = false, sunTick = 0, sunMoved = false; const warm = new THREE.Color(), MIST = new THREE.Color().setRGB(0.86, 0.55, 0.47), SUNUP = new THREE.Color('#ffa676'), sunX = sunDir.x / sunDir.y * 0.42;
  const DAWN = 0.3, DUSKN = 0.42, hourFor = (n) => (n <= DUSKN ? 1 + n / DUSKN : 2 + (n - DUSKN) / (1 - DUSKN));
  function applyHour() {
    const m = ((hour % 4) + 4) % 4, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp;
    night = m < 1 ? DAWN * (1 - m) : m < 2 ? DUSKN * (m - 1) : m < 3 ? DUSKN + (1 - DUSKN) * (m - 2) : 1 - (1 - DAWN) * (m - 3);
    dawn = m < 1 ? 1 : m > 3 ? S(m, 3, 3.5) : 0;
    const x = still ? sunX : m < 1 ? L(-sunX, sunX, S(m, 0.12, 0.95)) : m > 3 ? L(sunX, -sunX, S(m, 3, 3.75)) : sunX;
    if (Math.abs(x / 0.42 - sunDir.x / sunDir.y) > 1e-4) { sunDir.set(x, 0.42, 0.72).normalize(); sun.position.copy(sunDir).multiplyScalar(200); skyMat.uniforms.uSun.value.copy(sunDir); water.uniforms.uSun.value.copy(sunDir); uSunNow.value.copy(sunDir); beams.scale.x = sunDir.x > 0 ? -1 : 1; sunMoved = true; }
    applyNight();
  }
  function applyNight() {
    const n = THREE.MathUtils.smoothstep(night, 0, 1), L = THREE.MathUtils.lerp;
    horizon.lerpColors(DAY.fog, NIGHT.fog, n); sun.color.lerpColors(DAY.sun, NIGHT.sun, n); sun.intensity = L(DAY.sunI, NIGHT.sunI, n);
    hemi.color.lerpColors(DAY.sky, NIGHT.sky, n); hemi.groundColor.lerpColors(DAY.gnd, NIGHT.gnd, n); hemi.intensity = L(DAY.hemi, NIGHT.hemi, n);
    // the sun goes down in between: everything turns gold and rose, then blue
    const dusk = Math.pow(Math.sin(Math.PI * Math.pow(night, 0.8)), 1.5); skyMat.uniforms.uDusk.value = dusk; water.uniforms.uDusk.value = dusk * (1 - 0.6 * dawn); water.uniforms.uSkyNow.value.set(dusk, dawn); skyMat.uniforms.uDawn.value = dawn; const rosy = dusk * dawn;
    horizon.lerp(warm.lerpColors(HAZE, MIST, dawn), dusk * 0.85); scene.fog.near = 170 - 158 * rosy; scene.fog.far = 900 - 490 * rosy; sun.color.lerp(warm.lerpColors(DUSK, SUNUP, dawn), dusk * 0.85); sun.intensity *= 1 - dusk * 0.25; hemi.color.lerp(ROSE, dusk * 0.7);
    uLamp.value = n;
    // under a pink sky red stone would lose its shading and turn a flat scarlet: keep its ochre, so it glows like an ember and the blocks still show
    const gold = dusk * (1 - 0.45 * dawn); for (const [m, k] of [[mats.sand, 1], [mats.recess, 1], [mats.plinth, 0.7], [mats.pave, 0.6], [mats.kangura, 0.5]]) { m.color.copy(m.userData.stone ||= m.color.clone()); m.color.r *= 1 - 0.06 * gold * k; m.color.g *= 1 + 0.27 * gold * k; m.color.b *= 1 + 0.16 * gold * k; }
    scene.environmentIntensity = L(DAY.env, NIGHT.env, n); farHills.color.lerpColors(DAY.far, NIGHT.far, n)  .lerp(warm.lerpColors(DUSKHILL, MIST, dawn * 0.7), dusk * 0.8); scene.fog.color.copy(horizon);
    for (const m of glowing) m.emissiveIntensity = L(m.userData.day, m.userData.nightGlow ?? m.userData.day * 0.32, n);
    for (const m of [skyMat, water, fmat, lampMat]) m.uniforms.uNight.value = n;
    sun.shadow.intensity = L(L(0.8, 0.62, n), 1, hall * n); // moonlight filters softly under the trees
    glowMat.opacity = 0.7 * n; lamps.visible = glowMesh.visible = n > 0.02; floats?.show(night > 0.3); fireflies?.setNight(n); pond?.setNight(n); canopy?.setNight(n); works?.setNight(n); chinars.setNight(n); shared.uFill.value = 0.24 * (1 - n);
    // day creatures go to roost
    bfMesh.visible = n < 0.5; for (const b of [...birds, ...parrots]) b.g.visible = n < 0.5; peacocks.setAwake(n < 0.5);
    skyMat.uniforms.uStorm.value = water.uniforms.uStorm.value = wet; skyMat.uniforms.uBow.value = bow;
    if (wet > 0) { // cloud covers the sun: soft grey light, faint shadows, and nothing on the wing
      sun.intensity *= 1 - 0.8 * wet; sun.shadow.intensity *= 1 - 0.5 * wet; hemi.color.lerp(RAINSKY, wet * 0.8); hemi.intensity *= 1 + 0.12 * wet; horizon.lerp(GREY, wet * 0.85); scene.fog.color.copy(horizon); farHills.color.lerp(GREY, wet * 0.6); shared.uFill.value *= 1 - 0.7 * wet;
      if (wet > 0.3) { bfMesh.visible = false; for (const b of [...birds, ...parrots]) b.g.visible = false; }
    }
    if (making?.on) sun.shadow.intensity *= making.sun;
    hemiNow = hemi.intensity; skyNow.copy(hemi.color); uBeam.value.copy(sun.color).multiplyScalar(sun.intensity / DAY.sunI * L(1, 0.35, n));
  }
  const sunrise = () => { still = true; hour = 0; hourTo = 1; applyHour(); }; // begins in dawn light and brightens into day
  // the shorter way round, and forwards if there is nothing in it: from night to day the sun comes up
  const setHour = (h, now) => { still = false; if (now) hour = hourTo = h; else { hour = ((hour % 4) + 4) % 4; let d = (((h - hour) % 4) + 4) % 4; if (d > 2.01) d -= 4; hourTo = hour + d; } if (now) applyHour(); };
  const setNight = (on, now) => setHour(hourFor(Number(on)), now);

  // peacocks on the walkways by day, fireworks over the tomb by night
  const natural = new Set(scene.children);
  const peacocks = createPeacocks(scene, heightAt), fireworks = createFireworks(scene, shared.uTime, fmat.uniforms.uScale, lowPower);
  const elephants = createElephants(scene, ELEPHANTS, { canvasTex, plant, low: lowPower });
  floats = createFloats(scene, lampMat, -0.1); fireflies = createFireflies(scene, shared.uTime, fmat.uniforms.uScale, lowPower);
  pond = createPond(scene, shared.uTime, -0.1, lowPower);
  canopy = createCanopy(scene, CANOPY, { canvasTex, plant, lampMat, low: lowPower });
  works = createWaterworks(scene, { mats, boxFrom, plant, canvasTex, beds: BEDS, fountains: QF, low: lowPower });
  rain = createRain(scene, shared.uTime, [[0, TOMB.z, TOMB.half, TOMB.half, 30], [0, WALL_IN.z1 + 3, 3.6, 5.6, 9], [CANOPY.x, CANOPY.z, 3.9, 2.9, CANOPY.y + 3.1]], lowPower);
  let drops = 0; const ripple = (x, z, k = 0.3) => { water.uniforms.uDrop.value[drops++ % 6].set(x, z, shared.uTime.value, k); };
  pond.listen((x, z) => ripple(x, z, 0.12));
  const beams = createSunbeams(scene, sunDir, new THREE.Vector3(0, TERRACE.h, TOMB.z), TOMB.half - TOMB.wall, uBeam, shared.uTime, fmat.uniforms.uScale);

  const visitors = [doorsGroup, ...scene.children.filter((o) => !natural.has(o) && o !== doorsGroup), ...birds.map((b) => b.g), ...parrots.map((b) => b.g), bfMesh, glowMesh, lamps];

  // ---- turf ----
  // round your feet the beds are real grass, blade by blade; it thins out into the painted lawn further away
  const TURF = lowPower ? 11 : 14, CELL = 0.5, turfMax = Math.ceil(Math.PI * TURF * TURF / CELL / CELL * 0.72) + 60;
  const turf = (() => {
    const p = [], c = [], q = rng(404), k = new THREE.Color(), lo = new THREE.Color('#35521c'), hi = new THREE.Color('#8fb455');
    for (let i = 0; i < 20; i++) {
      const x = (q() - 0.5) * 0.62, z = (q() - 0.5) * 0.62, a = q() * 6.28, h = 0.11 + q() * 0.15, w = 0.013 + q() * 0.011, lean = 0.03 + q() * 0.11, b = q() * 6.28, ux = Math.cos(a) * w, uz = Math.sin(a) * w, lx = Math.cos(b) * lean, lz = Math.sin(b) * lean, tone = 0.8 + q() * 0.4;
      const A = [x - ux, 0, z - uz], B2 = [x + ux, 0, z + uz], C = [x - ux * 0.75 + lx * 0.35, h * 0.6, z - uz * 0.75 + lz * 0.35], D = [x + ux * 0.75 + lx * 0.35, h * 0.6, z + uz * 0.75 + lz * 0.35], E2 = [x + lx, h, z + lz];
      for (const v of [A, B2, C, B2, D, C, C, D, E2]) { p.push(...v); k.lerpColors(lo, hi, v[1] / 0.2).multiplyScalar(tone); c.push(k.r, k.g, k.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.InstancedMesh(g, dappled(swayMaterial({ vertexColors: true, side: THREE.DoubleSide }, 0.13, false, true)), turfMax);
    m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m;
  })();
  const turfAt = new THREE.Vector4(1e9, 0, 0, 0), hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  function layTurf() {
    const c = camera.position; turf.visible = c.y < 6 && detail < 3 && Math.abs(c.x) < 56 && c.z < 60 && c.z > -56; if (!turf.visible) return;
    camera.getWorldDirection(camDir); const yaw = Math.atan2(camDir.x, camDir.z);
    if (Math.hypot(c.x - turfAt.x, c.z - turfAt.z) < 0.35 && Math.abs(yaw - turfAt.w) < 0.06) return; turfAt.set(c.x, 0, c.z, yaw);
    const R = TURF * [1, 0.85, 0.65, 0][detail], fx = Math.sin(yaw), fz = Math.cos(yaw), e = turf.instanceMatrix.array; let k = 0;
    for (let i = Math.floor((c.x - R) / CELL); i <= (c.x + R) / CELL; i++) for (let j = Math.floor((c.z - R) / CELL); j <= (c.z + R) / CELL; j++) {
      const h = hash(i, j), x = (i + 0.5 + (h - 0.5) * 0.5) * CELL, z = (j + 0.5 + (hash(j, i) - 0.5) * 0.5) * CELL, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
      if (d > R || dx * fx + dz * fz < -1.2 - d * 0.1 || k >= turfMax || !turfOn(x, z)) continue;
      const q = 1 - THREE.MathUtils.smoothstep(d, R * 0.6, R), y = (0.75 + h * 0.6) * q, a = h * 6.28 * 3, w = (0.55 + 0.45 * q) * (1 + 0.7 * d / R), ca = Math.cos(a) * w, sa = Math.sin(a) * w, o = k++ * 16;
      e[o] = ca; e[o + 1] = 0; e[o + 2] = -sa; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = y; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = sa; e[o + 9] = 0; e[o + 10] = ca; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = -0.355; e[o + 14] = z; e[o + 15] = 1;
    }
    turf.count = k; turf.instanceMatrix.needsUpdate = true;
  }
  const turfOn = (x, z) => BEDS.some(([x0, x1, z0, z1]) => x > x0 + 0.5 && x < x1 - 0.5 && z > z0 + 0.5 && z < z1 - 0.5) && !paved(x, z);

  // things a tap can land on (tiny things such as flowers and grass are found by distance instead)
  const pickables = [...jetHits, lawn, outside, road, forecourt, ...solids, waterMesh, cypMesh, crownMesh, chinars.crown, chinars.trunk, farCrownMesh, trunkMesh, fruitMesh, ...peacocks.hits, ...elephants.hits, ...pond.hits, ...canopy.hits, ...works.hits];

  // the flower nearest a point in a bed, within reach of a fingertip
  function nearestFlower(x, z, maxD) {
    let best = null, bd = maxD * maxD;
    for (const f of flowers) { const d = (f.x - x) ** 2 + (f.z - z) ** 2; if (d < bd) { bd = d; best = f; } }
    return best;
  }
  // the specimen of a plant nearest to a point, for "See it in the garden" (null if there is none)
  // a tree of this kind near (x, z), with a place on the paving from which the whole of it can be seen, sunlit, with nothing in the way
  crownNear.computeBoundingBox(); const crownBox = crownNear.boundingBox;
  const treeSizes = [...cyp.map(([tx, tz, ts], i) => ({ x: tx, z: tz, id: 'cypress', r: 1.25 * ts, h: 9 * ts * (1 + (i % 3) * 0.06) })),
    ...crowns.map((t) => { const big = t.kind === 3, b = crownBox; return { x: t.x, z: t.z, id: treeId(t), r: big ? t.s * 1.22 : t.s * (b.max.x - b.min.x) / 2, h: big ? t.s * 2.58 : t.s * (0.55 + 0.95 * b.max.y) }; })];
  function treeView(id, k, x, z) {
    const inBed = (px, pz) => !paved(px, pz) && BEDS.some(([x0, x1, z0, z1]) => px > x0 && px < x1 && pz > z0 && pz < z1);
    const wet = (px, pz) => Math.abs(px) < 2.2 || Math.abs(pz) < 2.2 || (Math.abs(px) < 8.6 && Math.abs(pz) < 8.6) || QF.some(([qx, qz]) => Math.hypot(px - qx, pz - qz) < 3.4);
    const near = treeSizes.filter((t) => t.id === id).map((t) => ({ t, d: Math.hypot(t.x - x, t.z - z) })).sort((p, q) => p.d - q.d).slice(0, 24);
    let best = null, top = -Infinity;
    for (const { t, d: away } of near) for (let a = 0; a < 24; a++) for (const dist of k === 3 ? [14, 17, 20] : k < 0 ? [10, 12, 14, 17] : [7, 8.5, 10, 12, 14]) {
      const dx = Math.cos(a / 24 * 6.2832), dz = Math.sin(a / 24 * 6.2832);
      const px = t.x + dx * dist, pz = t.z + dz * dist;
      if (px < WALL_IN.x0 + 1.5 || px > WALL_IN.x1 - 1.5 || pz < WALL_IN.z0 + 1.5 || pz > WALL_IN.z1 - 2 || heightAt(px, pz) > 1.5 || inBed(px, pz) || wet(px, pz)) continue;
      let hidden = 0, blocked = false;
      for (const o of treeSizes) if (o !== t) {
        const ox = o.x - px, oz = o.z - pz, along = -(ox * dx + oz * dz), side = Math.abs(ox * dz - oz * dx);
        if (Math.hypot(ox, oz) < o.r + 0.6) { blocked = true; break; }
        if (along > 0 && along < dist - t.r * 0.4) hidden += Math.max(0, o.r + t.r * 0.8 * along / dist - side) / o.r; // how much it leans into the view
      }
      if (blocked) continue;
      const score = -hidden * 6 + (dx * sunDir.x + dz * sunDir.z) * 2.2 - away * 0.09 - Math.abs(dist - (k === 3 ? 17 : k < 0 ? 13 : t.h * 2.3)) * 0.4;
      if (score > top) { top = score; const y = heightAt(t.x, t.z); best = new THREE.Vector3(t.x, y + t.h * 0.5, t.z); best.stand = [px, pz]; best.span = { low: y, high: y + t.h, r: t.r }; best.hidden = hidden; }
    }
    return best;
  }
  function findPlant(id, x, z) {
    const found = [];
    const consider = (px, pz, y, stand, extra) => { const v = new THREE.Vector3(px, y, pz); v.stand = stand; v.d = Math.hypot(px - x, pz - z) + extra; found.push(v); };
    const bedOf = (px, pz) => BEDS.find(([x0, x1, z0, z1]) => px > x0 && px < x1 && pz > z0 && pz < z1);
    // a spot on the path just outside a bed's nearest edge, `out` metres beyond the edge
    const outside = (px, pz, b, out) => {
      const [x0, x1, z0, z1] = b, e = [px - x0, x1 - px, pz - z0, z1 - pz], j = e.indexOf(Math.min(...e)), m = e[j] + out;
      return { edge: e[j], sunny: j === 0 || j === 3, at: j === 0 ? [px - m, pz] : j === 1 ? [px + m, pz] : j === 2 ? [px, pz - m] : [px, pz + m] };
    };
    const k = ['orange', 'mango', 'pomegranate', 'chinar'].indexOf(id);
    if (k >= 0 || id === 'cypress') return treeView(id, k, x, z);
    if (id === 'lotus') { // the corner of the pool nearest you
      const sx = x < 0 ? -1 : 1, sz = z < 0 ? -1 : 1, v = new THREE.Vector3(sx * 5.4, 0.2, sz * 5.4); v.stand = [sx * 8.3, sz * 8.5]; v.span = { low: -0.1, high: 0.75, r: 1.25 }; return v;
    }
    // flowers: only ones in the outer rows of a bed, so you can stand on the path right beside them
    for (const f of flowers) if ((SPECIES[f.c] || 'rose') === id) {
      const b = bedOf(f.x, f.z); if (!b) continue;
      const o = outside(f.x, f.z, b, 1.1);
      if (o.edge < 1.4) consider(f.x, f.z, 0.1, o.at, o.sunny ? 0 : 15);
    }
    found.sort((p, q) => p.d - q.d);
    // the nearest one with no other flower standing in front of it
    const clear = (v) => { const [sx, sz] = v.stand, dx = v.x - sx, dz = v.z - sz, L = Math.hypot(dx, dz); return !flowers.some((f) => { const a = ((f.x - sx) * dx + (f.z - sz) * dz) / L; return a > 0 && a < L - 0.05 && Math.abs((f.x - sx) * dz - (f.z - sz) * dx) / L < 0.3; }); };
    // and in the sun: look from the flower towards the sun and see whether a tree or the garden wall is in the way
    const flat = Math.hypot(sunDir.x, sunDir.z), ux = sunDir.x / flat, uz = sunDir.z / flat, rise = sunDir.y / flat;
    const lit = (v) => {
      const wall = Math.min((WALL_IN.x0 - v.x) / ux, (WALL_IN.z1 - v.z) / uz);
      return wall * rise > 6.8 && !treeSizes.some((t) => { const a = (t.x - v.x) * ux + (t.z - v.z) * uz, up = a * rise; return a > -t.r && Math.abs((t.x - v.x) * uz - (t.z - v.z) * ux) < t.r + 0.2 && up + t.r * rise > t.h * 0.15 && up - t.r * rise < t.h; });
    };
    const best = found.find((v) => v.d < found[0].d + 45 && clear(v) && lit(v)) || found.slice(0, 60).find(clear) || found[0];
    if (best) best.span = { low: -0.35, high: 0.35, r: 0.55 };
    return best;
  }
  // say what a tap landed on: returns an id from content.js, or 'path' / 'ground' for places to walk
  // the blossom under the finger: tested against the flower heads themselves, not the ground behind them
  function flowerOn(ray, maxDist) {
    const { origin: o, direction: d } = ray; let best = null, bk = 1;
    for (const f of flowers) {
      const x = f.head.x - o.x, y = f.head.y - o.y, z = f.head.z - o.z, along = x * d.x + y * d.y + z * d.z;
      if (along < 0.2 || along > Math.min(16, maxDist + 0.3)) continue;
      const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) / (0.12 + along * 0.02); // a little more give further away
      if (off < bk) { bk = off; best = f; }
    }
    return best;
  }
  function identify(hit, ray) {
    if (ray && hit.distance < 60) {
      const f = flowerOn(ray, hit.distance);
      if (f) { hit.point.set(f.x, -0.34, f.z); return SPECIES[f.c] || 'rose'; }
    }
    const o = hit.object, p = hit.point;
    if (o.userData.what) return o.userData.what(hit.instanceId);
    if (o === outside) return 'countryside';
    if (o === road || o === forecourt) return 'road';
    const { x, y, z } = p, ax = Math.abs(x);
    const tz = TOMB.z, roofY = TERRACE.h + 13.5;
    if (ax < 12 && Math.abs(z - tz) < 12 && y > roofY - 0.2) return Math.hypot(x, z - tz) < 7.9 ? 'dome' : 'chhatri';
    if (inTomb(x, z, -0.3) && y < TERRACE.h + 12.5 && y > TERRACE.h - 0.1) {
      if (ax < 2.7 && Math.abs(z - tz) < 3.7 && y < TERRACE.h + 2) return 'cenotaph';
      return y < TERRACE.h + 0.4 ? 'tomb-floor' : 'tomb-inside';
    }
    if (ax < 11.5 && Math.abs(z - tz) < 11.5 && y > TERRACE.h - 0.1) return 'tomb';
    if (ax < 5.2 && z > TERRACE.z1 - 0.5 && z < -51.5) return 'steps';
    if (x > TERRACE.x0 - 0.3 && x < TERRACE.x1 + 0.3 && z > TERRACE.z0 && z < TERRACE.z1 + 0.3) return y > TERRACE.h - 0.2 ? 'terrace-top' : 'terrace';
    if (y < 0.3 && z > W.z1 - 4.5 && z < W.z1 + 15.3 && ax < 9.2 && (ax < 3.4 || z > W.z1 + 5.8)) return 'path';
    if (ax < 12 && z > W.z1 - 4.5) return y > 9.5 && ax > 8 ? 'chhatri-gate' : 'gate';
    for (const cx of [W.x0, W.x1]) for (const cz of [W.z0, W.z1]) if (Math.hypot(x - cx, z - cz) < 5) return 'tower';
    if (x < W.x0 + 0.25 || x > W.x1 - 0.25 || z < W.z0 + 0.25 || z > W.z1 - 0.25 || y > 1.2) return 'wall';
    if (ax < 7.7 && Math.abs(z) < 7.7) return y > 0.4 && ax < 1.8 && Math.abs(z) < 1.8 ? 'fountain' : 'pool';
    for (const [qx, qz] of QF) if (Math.hypot(x - qx, z - qz) < 2.6) return 'qfountain';
    if (o === waterMesh || (ax < 1.6 && Math.abs(z) < 58) || (Math.abs(z) < 1.6 && ax < 58)) return 'channel';
    for (const [x0, x1, z0, z1] of BEDS) if (x > x0 && x < x1 && z > z0 && z < z1 && !paved(x, z)) {
      const f = ray && hit.distance < 25 ? null : nearestFlower(x, z, 0.75);
      if (f) return SPECIES[f.c] || 'rose';
      return (x - x0 < 2.3 || x1 - x < 2.3 || z - z0 < 2.3 || z1 - z < 2.3) ? 'shrub' : 'lawn';
    }
    return 'path';
  }

  // ---- the mirror in the water ----
  // draw the big things (buildings, trees, sky, lamps) once more from below the water's surface into a small picture,
  // which the water then shows. Only near the ground, and every other frame on slower phones.
  let MIRROR_Y = -0.12;
  const mirrorCam = new THREE.PerspectiveCamera(), mirrorV = new THREE.Vector4(), mirrorP = new THREE.Plane(), mirrorQ = new THREE.Vector4();
  const mirrorRT = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, samples: 0 });
  water.uniforms.uMirror.value = mirrorRT.texture;
  // Trees are drawn in groups of neighbours, so whole groups behind you or off to the side cost nothing.
  // The full meshes leave the scene but still answer taps.
  const grouped = (mesh) => {
    const cells = new Map(), a = mesh.instanceMatrix.array, m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < mesh.count; i++) {
      const x = a[i * 16 + 12], z = a[i * 16 + 14], out = Math.abs(x) > 60 || z > 62 || z < -92;
      const key = out ? 'far' + Math.floor((Math.atan2(z + 15, x) / Math.PI + 1) * 4) : Math.floor((x + 60) / 30) + ',' + Math.floor((z + 92) / 31);
      if (!cells.has(key)) cells.set(key, []); cells.get(key).push(i);
    }
    scene.remove(mesh);
    return [...cells.values()].map((list) => {
      const g = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length); g.castShadow = mesh.castShadow; g.receiveShadow = true;
      list.forEach((i, k) => { mesh.getMatrixAt(i, m4); g.setMatrixAt(k, m4); if (mesh.instanceColor) { mesh.getColorAt(i, c); g.setColorAt(k, c); } });
      g.computeBoundingSphere(); g.boundingSphere.radius += 1; // room for swaying
      scene.add(g); return g;
    });
  };
  const cypG = grouped(cypMesh), crownG = grouped(crownMesh), farG = grouped(farCrownMesh), trunkG = grouped(trunkMesh); grouped(fruitMesh);
  const mirrored = [skyMesh, hillsNear, hillsFar, ...solids, ...cypG, ...crownG, chinars.crown, chinars.trunk, ...(lowPower ? [] : [...farG, ...trunkG]), lamps, floats.lights, fireworks.mesh, ...pond.mirrored, sun, hemi];
  for (const o of mirrored) o.layers.enable(1);
  mirrorCam.layers.set(1); mirrorCam.matrixAutoUpdate = false;
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let mirrorTick = 0;
  function reflect(force) {
    const on = detail >= 3 ? 0 : 1 - THREE.MathUtils.smoothstep(camera.position.y, 16, 26);
    water.uniforms.uMirrorOn.value = on;
    if (on <= 0 || (!force && mirrorTick++ % ((lowPower ? 2 : 1) + detail))) return;
    camera.updateMatrixWorld();
    // the little pools stand higher than the channels: next to one, mirror at its level
    MIRROR_Y = QF.some(([qx, qz]) => Math.hypot(camera.position.x - qx, camera.position.z - qz) < 11) ? 0.25 : -0.12;
    const h = Math.round((lowPower ? 384 : 640) * (detail >= 2 ? 0.66 : 1)), w = Math.max(128, Math.round(h * Math.min(1.6, camera.aspect)));
    if (mirrorRT.width !== w || mirrorRT.height !== h) mirrorRT.setSize(w, h);
    // the same camera, turned upside down in the water's surface
    const e = camera.matrixWorld.elements, m = mirrorCam.matrixWorld;
    const pos = new THREE.Vector3(e[12], 2 * MIRROR_Y - e[13], e[14]), fwd = new THREE.Vector3(-e[8], e[9], -e[10]), up = new THREE.Vector3(e[4], -e[5], e[6]);
    const zc = fwd.clone().negate(), yc = up.clone().negate(), xc = new THREE.Vector3().crossVectors(yc, zc);
    m.makeBasis(xc, yc, zc).setPosition(pos); mirrorCam.matrix.copy(m); mirrorCam.matrixWorldInverse.copy(m).invert();
    // the picture comes out turned by half a turn, so the projection is turned to match
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    const pe = mirrorCam.projectionMatrix.elements; pe[8] = -pe[8]; pe[9] = -pe[9];
    water.uniforms.uMirrorM.value.copy(bias).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    // cut away everything under the water, so the paving's underside is not in the way (oblique near plane)
    mirrorP.setComponents(0, 1, 0, -(MIRROR_Y + 0.02)).applyMatrix4(mirrorCam.matrixWorldInverse);
    mirrorV.set(mirrorP.normal.x, mirrorP.normal.y, mirrorP.normal.z, mirrorP.constant);
    mirrorQ.set((Math.sign(mirrorV.x) + pe[8]) / pe[0], (Math.sign(mirrorV.y) + pe[9]) / pe[5], -1, (1 + pe[10]) / pe[14]);
    mirrorV.multiplyScalar(2 / mirrorV.dot(mirrorQ));
    pe[2] = mirrorV.x; pe[6] = mirrorV.y; pe[10] = mirrorV.z + 1; pe[14] = mirrorV.w;
    mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
    const bg = scene.background; scene.background = null;
    const pt = fmat.uniforms.uScale, full = pt.value; pt.value = full * h / renderer.domElement.height; // sparks and lamps keep their size in the smaller picture
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); pt.value = full;
    scene.background = bg;
  }
  // For phones that can't keep up: 1 = mirror redrawn less often, 2 = smaller mirror and fewer leaves, 3 = no mirror.
  const setDetail = (n) => { detail = n; seen.x = 1e9; };
  function update(dt, t) {
    dressNear(); layTurf(); showBeds();
    const c = camera.position, inHall = Math.abs(c.x) < TOMB.half + 0.6 && Math.abs(c.z - TOMB.z) < TOMB.half + 0.6 && c.y > TERRACE.h && c.y < TERRACE.h + 13 ? 1 : 0;
    if (hall !== inHall) { hall = inHall > hall ? Math.min(1, hall + dt / 0.9) : Math.max(0, hall - dt / 0.9); if (night > 0) applyNight(); }
    if (hour !== hourTo) { hour = hourTo > hour ? Math.min(hourTo, hour + dt / 3) : Math.max(hourTo, hour - dt / 3); applyHour(); }
    weather(dt, c);
    shared.uTime.value = t; skyMat.uniforms.uTime.value = t; water.uniforms.uTime.value = t; fmat.uniforms.uTime.value = t;
    fmat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    peacocks.update(dt, t, camera.position); const lit = fireworks.update(t); hemi.intensity = hemiNow + lit * 1.5; hemi.color.copy(skyNow).lerp(EMBER, Math.min(0.75, lit * 0.6));
    wildMesh.visible = c.z > 40 && c.y < 14; litter.visible = turf.visible; elephants.update(dt, t, c); pond.update(dt, t, c); floats.update(t); canopy.update(t); works.update(dt, t, c); fmat.uniforms.uRise.value = works.rise; chinars.update(t, c); beams.visible = Math.abs(sunDir.x) > 0.5 && c.y > 3 && c.y < 14 && Math.abs(c.x) < 14 && Math.abs(c.z - TOMB.z) < 17;
    for (const b of birds) {
      const a = t * b.sp + b.ph;
      b.g.position.set(b.cx + Math.cos(a) * b.rad, b.h + Math.sin(t * 0.3 + b.ph) * 2, b.cz + Math.sin(a) * b.rad);
      b.g.rotation.set(0, -a + (b.sp > 0 ? 0 : Math.PI), b.sp > 0 ? 0.25 : -0.25);
      const f = Math.sin(t * 3 + b.ph) * (Math.sin(t * 0.4 + b.ph) > 0.3 ? 0.5 : 0.08);
      b.wl.rotation.z = f; b.wr.rotation.z = -f;
    }
    // the flock loops around the garden every 40 seconds
    const fa = t * 0.16, fx = Math.cos(fa) * 45, fz = Math.sin(fa * 1.3) * 60 - 10, fy = 14 + Math.sin(fa * 2) * 4;
    for (const pq of parrots) {
      pq.g.position.set(fx + pq.ox + Math.sin(t * 1.3 + pq.ph) * 1.2, fy + pq.oy + Math.sin(t * 2 + pq.ph), fz + pq.oz);
      pq.g.rotation.set(0, Math.atan2(-Math.sin(fa) * 45, Math.cos(fa * 1.3) * 78), 0);
      const f = Math.sin(t * 16 + pq.ph) * 0.7; pq.wl.rotation.z = f; pq.wr.rotation.z = -f;
    }
    for (let i = 0; i < bfN; i++) {
      const b = bfs[i], tt = t * b.sp + b.ph;
      dummy.position.set(b.x + Math.sin(tt * 0.7) * 2.2 + Math.sin(tt * 2.3) * 0.4, 0.4 + Math.abs(Math.sin(tt * 1.9)) * 0.7, b.z + Math.cos(tt * 0.5) * 2.2);
      dummy.rotation.set(0, Math.atan2((Math.cos(tt * 0.7) * 1.54 + Math.cos(tt * 2.3) * 0.92) * Math.sign(b.sp), -Math.sin(tt * 0.5) * 1.1 * Math.sign(b.sp)), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); // facing the way it flies
      bfMesh.setMatrixAt(i, dummy.matrix);
    }
    bfMesh.instanceMatrix.needsUpdate = true;
    if (making.on) making.hide(fountains);
    reflect(dt === 0);
    // while the sun travels the shadows are drawn again every few frames, and once more when it stops (after the mirror, which sees only half the garden)
    if (sunMoved && (sunTick++ % (lowPower || detail ? 5 : 2) === 0 || hour === hourTo)) { renderer.shadowMap.needsUpdate = true; if (hour === hourTo) sunMoved = false; }
  }

  for (const o of solids) rises(o.material, o.material === mats.pave || o.material === mats.marble ? 0 : 1, o.material === mats.sand ? TILE : 0);
  for (const o of scene.children) if (o.isInstancedMesh && !visitors.includes(o)) rises(o.material, 0, 0, true);
  const earth = canvasTex(512, (g, S) => {
    g.fillStyle = '#b98a5c'; g.fillRect(0, 0, S, S); const q = rng(91);
    noise(g, S, 60, ['#a87848', '#c99a6a', '#9c6e44'], 40, 90, 0.16, q); noise(g, S, 1500, ['#a37347', '#cda274', '#94663d'], 1, 4, 0.4, q); noise(g, S, 160, ['#7f5633', '#dbb88c'], 1, 2.5, 0.6, q);
  }, 1); earth.wrapS = earth.wrapT = THREE.RepeatWrapping; earth.repeat.set(4, 5);
  making = createMaking(scene, { earth, lawn, ground: W, water, soft: [aoMesh, blobMesh], extras: visitors, works: works.group, relight: applyNight, heightAt, low: lowPower });
  const endMaking = () => making.end(fountains);

  // get the mirror ready while the loading screen is up, so the first landing by the water doesn't stutter
  // All shaders (for the screen and for the mirror) are handed to the graphics chip together, so it can build them side by side
  // while the loading screen keeps moving, instead of one by one with everything frozen.
  async function prepare() {
    camera.position.set(0, 1.7, 50); camera.lookAt(0, 5, -75); camera.updateMatrixWorld();
    try {
      renderer.setRenderTarget(mirrorRT); const jobs = mirrored.map((o) => renderer.compileAsync(o, camera, scene));
      renderer.setRenderTarget(null); jobs.push(renderer.compileAsync(scene, camera));
      await Promise.race([Promise.all(jobs), new Promise((ok) => setTimeout(ok, 6000))]);
    } catch (e) { console.warn(e); } // they are then built at the first drawing, as before
    renderer.setRenderTarget(null);
    // Each shader's settings are read and each picture sent to the graphics chip a few at a time, so neither the loading
    // screen nor the opening doors stand still for it.
    try {
      const breath = () => new Promise((ok) => { requestAnimationFrame(ok); setTimeout(ok, 60); }), done = new Set(); let t = performance.now();
      const rest = async () => { if (performance.now() - t > 9) { await breath(); t = performance.now(); } };
      const all = []; scene.traverse((o) => { if (o.material) all.push(...[o.material].flat()); });
      for (const m of all) {
        if (done.has(m)) continue; done.add(m);
        for (const p of renderer.properties.get(m).programs?.values() ?? []) if (!done.has(p)) { done.add(p); p.getUniforms(); p.getAttributes(); await rest(); }
        for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture && v.image && !done.has(v)) { done.add(v); renderer.initTexture(v); await rest(); }
      }
      await breath();
    } catch (e) { console.warn(e); }
    reflect(true);
  }

  return { making, endMaking, waterMesh, pond, canopy, works, storm, ripple, trees: treeSizes, renderer, scene, camera, peacocks, elephants, fireworks, sunrise, setHour, hourFor, get travelling() { return sunMoved || hour !== hourTo; }, update, pickables, identify, findPlant, setNight, setDetail, sun, prepare };
}
