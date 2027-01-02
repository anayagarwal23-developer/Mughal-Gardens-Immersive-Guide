// The garden's surprises: peacocks that fan out their tails for a visitor, and fireworks over the tomb at night.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';

const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;

// ---------- peacocks ----------
// a solid made of rings along a line: each ring is [x, y, z, half width, half height, colour], facing along the line
export function tube(rings, sides = 12) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), at = rings.map((q) => new THREE.Vector3(q[0], q[1], q[2])), X = new THREE.Vector3(1, 0, 0);
  rings.forEach((q, i) => {
    const dir = at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize(), up = new THREE.Vector3().crossVectors(dir, X).normalize();
    c.set(q[5]);
    for (let s = 0; s < sides; s++) {
      const a = s / sides * Math.PI * 2, w = Math.cos(a) * q[3], h = Math.sin(a) * q[4];
      pos.push(q[0] + w, q[1] + up.y * h, q[2] + up.z * h); col.push(c.r, c.g, c.b);
      if (i) { const p = (i - 1) * sides, n = (s + 1) % sides; idx.push(p + s, p + n, p + sides + s, p + n, p + sides + n, p + sides + s); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
}
export const ball = (x, y, z, rx, ry, rz, color, w = 8, h = 6) => {
  const g = new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z).toNonIndexed(); g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g;
};

// one long tail feather, with its eye near the tip
function featherTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  const barb = (y, len, rise, color, lw) => { g.strokeStyle = color; g.lineWidth = lw; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.6, y - rise * 0.35, 64 + s * len, y - rise); g.stroke(); } };
  const greens = ['#2f6b2c', '#4d8a34', '#7f9a3a', '#24594a', '#96863a'];
  for (let y = 506; y > 150; y -= 3) { const k = (506 - y) / 356; barb(y, 22 + 26 * k, 26 + 14 * k, greens[(y * 7) % 5], 4.2); }
  for (let y = 152; y > 96; y -= 3) barb(y, 40 + (152 - y) * 0.2, 46, greens[(y * 5) % 5], 4.2);
  g.strokeStyle = '#e8dcae'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 110); g.stroke();
  const oval = (y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(64, y, rx, ry, 0, 0, 7); g.fill(); };
  for (let y = 100; y > 44; y -= 3) barb(y, 44 - (100 - y) * 0.2, 40, greens[(y * 5) % 5], 4.2); // loose barbs round the eye
  g.translate(64, 80); g.scale(0.76, 0.76); g.translate(-64, -80);
  oval(74, 58, 70, '#6d8c3a'); oval(75, 52, 63, '#a8933c'); oval(77, 45, 55, '#8a4f22'); oval(82, 34, 41, '#1a9c9e');
  oval(87, 24, 28, '#141a70'); g.fillStyle = '#1a9c9e'; g.beginPath(); g.moveTo(54, 121); g.lineTo(64, 100); g.lineTo(74, 121); g.fill(); // the notch in the dark blue heart
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// where each bird lives: the points it strolls between
const HOMES = [
  [[3.5, 41], [3.8, 35], [2.9, 31]],
  [[-9.3, 9.2], [-9.2, 3.6], [-13, 3.4]],
  [[28.4, 38], [29, 44], [27.9, 48]],
  [[8.5, -54.6], [13, -54.2], [18, -55]],
  [[-38, 3.6], [-32, 3.3], [-44, 3.8]],
];

export function createPeacocks(scene, heightAt) {
  const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, emissive: '#0a1420' });
  const BLUE = '#0d3fc0', DEEP = '#0a2a8c', TEAL = '#0c7a86', BRONZE = '#4a6b2e';
  const barred = (i) => (i % 2 ? '#d8c6a0' : '#5d4a38');
  const bodyGeo = mergeGeometries([
    tube([[0, 0.6, -0.46, 0.005, 0.005, BRONZE], [0, 0.62, -0.36, 0.1, 0.09, BRONZE], [0, 0.63, -0.18, 0.16, 0.15, '#3d7a3a'], [0, 0.62, 0, 0.18, 0.18, TEAL], [0, 0.63, 0.15, 0.165, 0.175, DEEP], [0, 0.67, 0.27, 0.12, 0.14, '#0b4fae'], [0, 0.72, 0.33, 0.05, 0.06, BLUE]], 14),
    // folded wings: cream, barred with brown, chestnut at the flight feathers
    ...[-1, 1].flatMap((s) => [ball(s * 0.15, 0.68, 0.02, 0.05, 0.1, 0.17, '#c9b48c'), ...Array.from({ length: 7 }, (_, i) => ball(s * 0.165, 0.66 - i * 0.004, 0.13 - i * 0.055, 0.045, 0.1 - i * 0.004, 0.024, barred(i), 7, 5)), ball(s * 0.14, 0.6, -0.27, 0.03, 0.05, 0.16, '#a5622e')]),
    ...[-1, 1].map((s) => ball(s * 0.085, 0.47, 0.0, 0.055, 0.1, 0.075, '#4b4236')),
  ]);
  // neck and head, turning about the base of the neck
  const neckGeo = mergeGeometries([
    tube([[0, -0.08, -0.06, 0.12, 0.13, DEEP], [0, 0.02, 0.0, 0.1, 0.105, BLUE], [0, 0.12, 0.05, 0.075, 0.08, BLUE], [0, 0.23, 0.065, 0.056, 0.058, '#1450d8'], [0, 0.34, 0.06, 0.046, 0.047, '#1450d8'], [0, 0.42, 0.065, 0.045, 0.046, BLUE], [0, 0.46, 0.085, 0.05, 0.05, BLUE], [0, 0.48, 0.12, 0.045, 0.043, DEEP], [0, 0.478, 0.155, 0.022, 0.022, '#26242a'], [0, 0.468, 0.21, 0.004, 0.004, '#6b6258']], 12),
    ...[-1, 1].flatMap((s) => [ball(s * 0.043, 0.487, 0.112, 0.008, 0.013, 0.026, '#f4f1e6'), ball(s * 0.043, 0.462, 0.1, 0.008, 0.01, 0.022, '#f4f1e6'), ball(s * 0.05, 0.475, 0.112, 0.006, 0.009, 0.009, '#120c0a')]),
    // the crest: a little fan of bare stalks tipped with blue
    ...[-2, -1, 0, 1, 2].flatMap((i) => { const a = i * 0.2, x = Math.sin(a) * 0.13, y = 0.515 + Math.cos(a) * 0.12; return [tube([[0, 0.51, 0.09, 0.0025, 0.0025, '#cfc6a8'], [x, y, 0.06, 0.0025, 0.0025, '#cfc6a8']], 4), ball(x, y + 0.01, 0.058, 0.014, 0.016, 0.008, '#0f6fc0', 6, 4)]; }),
  ]);
  const legGeo = mergeGeometries([
    tube([[0, 0, 0, 0.018, 0.018, '#8d7d68'], [0, -0.2, -0.035, 0.013, 0.013, '#8d7d68'], [0, -0.39, 0.0, 0.011, 0.011, '#8d7d68']], 6),
    ...[-0.5, 0, 0.5, Math.PI].map((a) => tube([[0, -0.4, 0, 0.011, 0.009, '#8d7d68'], [Math.sin(a) * (a > 3 ? 0.04 : 0.085), -0.412, Math.cos(a) * (a > 3 ? 0.04 : 0.085), 0.005, 0.005, '#4e4438']], 5)),
  ]);

  // small feathers lying over one another like tiles, each with a bright rim, and a sheen that slides from blue to green as you move
  hide(flesh, 'peacock plumage', '', `
    float blue = smoothstep(0.02, 0.12, vColor.b - vColor.r);
    if (blue > 0.0) {
      bool neck = vRest.w > 0.5; float turn = neck ? atan(vRest.x, vRest.z - 0.04) : atan(vRest.x, vRest.y - 0.62), along = neck ? vRest.y * 62.0 : vRest.z * -44.0;
      float fine = 1.0 - smoothstep(0.25, 0.7, fwidth(along)), row = floor(along); vec2 f = vec2(fract(turn * 3.8197 + 0.5 * mod(row, 2.0)) - 0.5, fract(along));
      float lie = length(vec2(f.x * 1.5, f.y - 0.95)), rim = smoothstep(0.5, 0.66, lie) * (1.0 - smoothstep(0.78, 0.92, lie));
      vec3 eye = normalize(vViewPosition); float slant = 1.0 - abs(dot(normalize(vNormal), eye));
      H = -smoothstep(0.5, 1.0, lie) * 0.0016 * blue * fine;
      vec3 sheen = mix(diffuseColor.rgb, vec3(0.0, 0.30, 0.34), smoothstep(0.25, 0.85, slant) * 0.75);
      diffuseColor.rgb = mix(diffuseColor.rgb, sheen * mix(1.0, 0.72 + rim * 0.95 - smoothstep(0.85, 1.05, lie) * 0.35, fine) + vec3(0.0, 0.05, 0.06) * rim * fine, blue);
    }`);
  rest(bodyGeo); rest(neckGeo, 1); rest(legGeo);

  // the tail: rows of feathers, longest at the back. A feather is a strip bending slightly forward at the tip
  const featherGeo = new THREE.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0);
  { const p = featherGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) ** 2 * 0.1); featherGeo.computeVertexNormals(); }
  const tex = featherTexture();
  const plume = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.15, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.22 });
  const ROWS = [[27, 1.5, 0.235, 1.62], [26, 1.27, 0.215, 1.6], [23, 1.05, 0.2, 1.56], [20, 0.83, 0.18, 1.5], [15, 0.62, 0.16, 1.4], [11, 0.42, 0.14, 1.25]]; // how many, length, width, how far round
  const feathers = ROWS.flatMap(([n, len, wid, sweep], row) => Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; return { u, row, len: len * (1 - 0.06 * u * u), wid, sweep, ph: i * 2.4 + row }; }));
  const quills = new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.8, side: THREE.DoubleSide });

  const shadeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.55)'); k.addColorStop(0.5, 'rgba(0,0,0,.3)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadeMat = new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const hitGeo = new THREE.SphereGeometry(1, 8, 6);

  const birds = HOMES.map((home, i) => {
    const g = new THREE.Group(), neck = new THREE.Mesh(neckGeo, flesh), legs = [-1, 1].map((s) => { const l = new THREE.Mesh(legGeo, flesh); l.position.set(s * 0.075, 0.42, 0.02); return l; });
    neck.position.set(0, 0.71, 0.26);
    const fan = new THREE.InstancedMesh(featherGeo, plume, feathers.length); fan.frustumCulled = false;
    // the short stiff brown tail that props the fan up from behind
    const prop = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14, 0.25, Math.PI - 0.5), quills); prop.position.set(0, 0.62, -0.4);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMat); shade.position.y = 0.02;
    const hit = new THREE.Mesh(hitGeo, flesh); hit.visible = false; hit.userData.what = () => 'peacock'; hit.position.y = 0.8;
    g.add(new THREE.Mesh(bodyGeo, flesh), neck, ...legs, fan, prop, shade, hit); g.scale.setScalar(1.12); scene.add(g);
    const b = { g, neck, legs, fan, prop, shade, hit, home, at: i % home.length, open: 0, want: 0, wait: 1 + i, shown: 0, rest: 0, stride: 0, ph: i * 1.7, drawn: -1 };
    g.position.set(home[b.at][0], heightAt(...home[b.at]), home[b.at][1]); g.rotation.y = i * 2;
    pose(b, 0); return b;
  });

  function pose(b, t) {
    const M = new THREE.Matrix4(), D = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3();
    const o = b.open, lift = smooth(o, 0, 0.62), spread = smooth(o, 0.22, 1), e = lerp(-0.27, 1.72, lift), shiver = o > 0.9 ? Math.sin(t * 34 + b.ph) * 0.006 * b.shiver : 0;
    feathers.forEach((f, i) => {
      const a = f.u * lerp(0.075, f.sweep, spread) + shiver * Math.sin(f.ph), el = e - f.row * lerp(-0.02, 0.035, lift);
      U.set(0, Math.sin(el), -Math.cos(el)); N.set(0, Math.cos(el), Math.sin(el));
      D.copy(U).multiplyScalar(Math.cos(a)); D.x += Math.sin(a); S.crossVectors(D, N);
      const w = f.wid * lerp(0.62, 1, spread);
      M.makeBasis(S.multiplyScalar(w), D.multiplyScalar(f.len), N.clone());
      M.setPosition(f.u * 0.05 * (1 - spread), 0.63 + f.row * 0.012 * (1 - lift), -0.34 + f.row * lerp(0.03, 0.014, lift)); b.fan.setMatrixAt(i, M);
    });
    b.fan.instanceMatrix.needsUpdate = true;
    b.prop.visible = lift > 0.3; b.prop.rotation.x = -(e - Math.PI / 2) * -1 - 0.1; b.prop.scale.setScalar(Math.max(0.01, spread));
    b.shade.scale.set(lerp(0.75, 2.4, spread), 1, lerp(2.3, 1.1, lift)); b.shade.position.z = lerp(-0.55, -0.25, lift);
    b.hit.scale.set(lerp(0.4, 1.4, spread), lerp(0.75, 1.15, lift), lerp(1.1, 0.6, lift)); b.hit.position.set(0, lerp(0.7, 1.1, lift), lerp(-0.45, -0.1, lift));
    b.drawn = o;
  }

  const turn = (b, yaw, rate) => { let d = yaw - b.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.g.rotation.y += THREE.MathUtils.clamp(d, -rate, rate); return Math.abs(d); };
  let awake = true, lastX = 1e9, lastZ = 0, speed = 0, goX = 0, goZ = 0;
  // paving, with no bed, water or steps under it
  const clearPath = (x, z) => Math.abs(heightAt(x, z)) < 0.01 && Math.min(Math.abs(x), Math.abs(z)) > 1.75 && Math.max(Math.abs(x), Math.abs(z)) > 8.4;
  // where to go when a visitor comes too close: the place on its round that is well away from them, and not past them
  const refuge = (b, cam) => {
    const p = b.g.position, d = Math.hypot(p.x - cam.x, p.z - cam.z) || 1; let best = null, top = d + 0.5; // or stay, if nowhere is better
    for (const q of b.home) { const ex = q[0] - p.x, ez = q[1] - p.z, r = Math.hypot(ex, ez); if (r < 0.3) continue;
      const score = Math.hypot(q[0] - cam.x, q[1] - cam.z) + 3.5 * Math.min(0, (ex * (p.x - cam.x) + ez * (p.z - cam.z)) / (r * d)); if (score > top) { top = score; best = q; } }
    return best;
  };
  const stroll = (b, [tx, tz], pace, dt) => { // one step towards a place; true once there
    const p = b.g.position, ex = tx - p.x, ez = tz - p.z, r = Math.hypot(ex, ez); if (r < 0.15) return true;
    if (turn(b, Math.atan2(ex, ez), dt * (pace > 1 ? 5 : 1.8)) < 0.9) { const s = Math.min(r, dt * pace); p.x += ex / r * s; p.z += ez / r * s; p.y = heightAt(p.x, p.z); b.stride += s * (pace > 1 ? 7 : 11); b.stepped = true; }
    return false;
  };
  return {
    hits: birds.map((b) => b.hit), birds,
    // a tap on a bird: it fans its tail at once
    court(hit) { const b = birds.find((q) => q.hit === hit); if (b) { b.want = 1; b.shown = 0; b.rest = 0; b.asked = true; } },
    setAwake(on) { awake = on; for (const b of birds) { b.g.visible = on; b.hit.layers.set(on ? 0 : 5); } }, // peacocks fly up into the trees to sleep
    update(dt, t, cam) {
      if (!awake) return;
      const went = Math.hypot(cam.x - lastX, cam.z - lastZ); if (went > 0.001) { goX = (cam.x - lastX) / went; goZ = (cam.z - lastZ) / went; } lastX = cam.x; lastZ = cam.z; if (dt > 0 && went < 4) speed += (Math.min(9, went / dt) - speed) * Math.min(1, dt * 6);
      for (const b of birds) {
        const p = b.g.position, dx = cam.x - p.x, dz = cam.z - p.z, d = Math.hypot(dx, dz), near = d < 15 && cam.y < 9;
        const here = d < 110 && cam.y < 70; b.g.visible = here && (d > 0.8 || cam.y > 4); if (!here) continue;
        if (b.rest > 0) b.rest -= dt;
        if (near && !b.want && b.rest <= 0) { b.want = 1; b.shown = 0; }
        let head = 0, neckTurn = 0; b.stepped = false;
        // it keeps its distance: someone close, or coming fast, and the tail goes down and it walks off; it shows off from where all of it can be seen
        const room = 4.6 + speed * 0.45; if (cam.y < 9 && d < (b.shy ? 5.8 : room)) { if (!b.shy) b.shy = refuge(b, cam) || [p.x, p.z]; } else b.shy = null;
        if (b.shy) {
          b.open = Math.max(0, b.open - dt / 0.8); b.shiver = 0; b.wait = 1;
          if (b.open < 0.5 && stroll(b, b.shy, 1.7, dt)) { b.shy = refuge(b, cam) || b.shy; neckTurn = THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(dx, dz) - b.g.rotation.y), Math.cos(Math.atan2(dx, dz) - b.g.rotation.y)), -1.1, 1.1); } // nowhere better: it stands and watches you
          else head = Math.sin(b.stride * 2) * 0.09;
          // right in the way of someone walking: it hurries to the side of the path
          const ahead = -dx * goX - dz * goZ, side = dx * goZ - dz * goX; // (how far in front of them, and how far off their line)
          if (speed > 1.5 && ahead > -0.5 && ahead < 8 && Math.abs(side) < 2) for (const k of side < 0 ? [-1, 1] : [1, -1]) {
            const s = dt * 2.6 * k, nx = p.x - goZ * s, nz = p.z + goX * s;
            if (clearPath(nx, nz)) { p.x = nx; p.z = nz; b.stride += dt * 14; b.stepped = true; break; }
          }
        } else if (b.want) {
          // turns to face the visitor, tail up, shivering it now and then so the eyes shimmer
          b.shown += dt; turn(b, Math.atan2(dx, dz) + Math.sin(t * 0.35 + b.ph) * 0.28, dt * 1.1);
          b.open = Math.min(1, b.open + dt / 2.2); b.shiver = smooth(Math.sin(t * 0.9 + b.ph), 0.1, 0.6);
          if (b.shown > (b.asked ? 16 : 13) || (!near && !b.asked && b.shown > 5)) { b.want = 0; b.asked = false; b.rest = 11; b.wait = 2.5; }
          neckTurn = Math.sin(t * 0.7 + b.ph) * 0.35; head = -0.06;
        } else {
          b.open = Math.max(0, b.open - dt / 1.8);
          if (b.wait > 0) { b.wait -= dt; head = smooth(Math.sin(t * 0.8 + b.ph * 3), 0.25, 0.6) * (1.55 + 0.12 * Math.sin(t * 9)); neckTurn = Math.sin(t * 0.5 + b.ph) * 0.5 * (head > 0.2 ? 0 : 1); } // pecks about, looks round
          else if (b.open < 0.05) {
            if (stroll(b, b.home[b.at], 0.42, dt)) { b.at = (b.at + 1) % b.home.length; b.wait = 4 + (b.ph * 7 + t) % 5; }
            else if (b.stepped) head = Math.sin(b.stride * 2) * 0.09;
          }
        }
        b.neck.rotation.x += (head - b.neck.rotation.x) * Math.min(1, dt * 7); b.neck.rotation.y += (neckTurn - b.neck.rotation.y) * Math.min(1, dt * 3);
        b.legs.forEach((l, i) => { l.rotation.x += ((b.stepped ? Math.sin(b.stride + i * Math.PI) * 0.5 : 0) - l.rotation.x) * Math.min(1, dt * 12); });
        if (Math.abs(b.open - b.drawn) > 0.002 || (b.open > 0.9 && b.shiver > 0.05 && d < 25)) pose(b, t);
      }
    },
  };
}

// ---------- fireworks ----------
// Each shell climbs on a spark, bursts, and hangs in the sky as it falls. Everything moves on the graphics chip: a new shell only sets a few numbers.
export function createFireworks(scene, uTime, uScale, low) {
  const SHELLS = 7, RAYS = low ? 110 : 190, TAIL = 13, RISE = 26;
  const per = RAYS * TAIL + RISE, n = SHELLS * per, dir = new Float32Array(n * 3), dat = new Float32Array(n * 3);
  let k = 0;
  for (let s = 0; s < SHELLS; s++) {
    for (let i = 0; i < RAYS; i++) {
      const y = 1 - (i + 0.5) / RAYS * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y), v = 0.9 + 0.1 * Math.sin(i * 12.9);
      for (let j = 0; j < TAIL; j++, k++) { dir.set([Math.cos(a) * r * v, y * v, Math.sin(a) * r * v], k * 3); dat.set([s, j / TAIL, (i * 0.618) % 1], k * 3); }
    }
    for (let j = 0; j < RISE; j++, k++) { dir.set([Math.sin(j * 7) * 0.4, 0, Math.cos(j * 5) * 0.4], k * 3); dat.set([s, 2 + j / RISE, (j * 0.37) % 1], k * 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('aDat', new THREE.BufferAttribute(dat, 3));
  const at = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 60, -140, -100)), look = Array.from({ length: SHELLS }, () => new THREE.Vector4(1, 0.8, 0.4, 20)), kind = new Array(SHELLS).fill(0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, defines: { SHELLS },
    uniforms: { uTime, uScale, uAt: { value: at }, uLook: { value: look }, uKind: { value: kind } },
    vertexShader: `attribute vec3 aDat; uniform float uTime, uScale, uKind[SHELLS]; uniform vec4 uAt[SHELLS], uLook[SHELLS]; varying vec4 vC;
      void main(){
        int s = int(aDat.x + 0.5); vec4 A = uAt[s], L = uLook[s]; float K = uKind[s], age = uTime - A.w, size = 0.0, a = 0.0; vec3 p = A.xyz, col = L.rgb;
        if (aDat.y < 1.5) {                       // the burst: each ray drags a tail of sparks behind it
          float life = mix(2.6, 4.4, K), q = age;
          if (q > 0.0 && age < life) {
            float back = aDat.y * mix(0.5, 0.95, K) * smoothstep(0.0, 0.35, q); // how far the tail reaches back towards the middle
            p += position * L.w * (1.0 - exp(-q * 2.3)) * (1.0 - back); p.y -= mix(1.0, 1.9, K) * q * q * (1.0 - 0.55 * aDat.y);
            a = (1.0 - smoothstep(life * 0.35, life * (1.0 - 0.3 * aDat.y), age)) * pow(1.0 - aDat.y, 1.3);
            a *= mix(1.0, 0.55 + 0.45 * sin(uTime * 23.0 + aDat.z * 60.0), smoothstep(0.7, 1.6, age));
            col = mix(vec3(1.0, 0.95, 0.82) * 1.5, col, smoothstep(0.0, 0.35, q)); size = mix(0.75, 0.34, aDat.y);
          }
        } else {                                  // the climb
          float j = aDat.y - 2.0, q = (age + 1.5 - j * 0.42) / 1.5;
          if (age < 0.35 && q > 0.0 && q < 1.0) { float h = 1.0 - (1.0 - q) * (1.0 - q); p.y = mix(6.0, A.y, h); p.xz += position.xz * j; a = (1.0 - j) * 0.9; col = vec3(1.0, 0.72, 0.35); size = 0.6; }
        }
        vC = vec4(col, a); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = a > 0.003 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = clamp(uScale * size * 2.6 / -mv.z, 2.0, 60.0);
      }`,
    fragmentShader: `varying vec4 vC; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float d = dot(c, c); if (d > 1.0) discard;
      gl_FragColor = vec4((vC.rgb * exp(-d * 4.0) + mix(vC.rgb, vec3(1.0, 0.95, 0.85), 0.5) * exp(-d * 30.0) * 0.6) * vC.a * (1.0 - d), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Points(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh);
  // old Indian fireworks burned gold, silver-white and amber; bright blues and purples came centuries later
  const COLORS = [[1.0, 0.46, 0.08], [0.72, 0.80, 1.0], [1.0, 0.22, 0.04], [1.0, 0.60, 0.20], [1.0, 0.14, 0.10]];
  let next = 0, now = 0, onBurst = null; const queue = [];
  const fire = (x, y, z, size, i) => {
    const s = next; next = (next + 1) % SHELLS; const willow = i % 3 === 0 ? 1 : 0;
    at[s].set(x, y, z, now + 1.5); look[s].set(...COLORS[i % COLORS.length], size * (willow ? 0.9 : 1)); kind[s] = willow; mesh.visible = true; heard[s] = false; onRise?.();
  };
  const heard = new Array(SHELLS).fill(true); let count = 0, onRise = null;
  return {
    mesh,
    listen(burst, rise) { onBurst = burst; onRise = rise; },
    // one shell bursting at a point in the sky
    launch(x, y, z, size = 24) { fire(x, y, z, size, count++); },
    // a short display over the tomb
    show(delay = 0) { queue.length = 0; const c = [[0, 62, 24, 0], [-34, 54, 20, 1.1], [35, 57, 20, 1.7], [-16, 74, 22, 3.1], [19, 71, 23, 3.7], [-44, 60, 19, 5.2], [44, 63, 19, 5.5], [0, 80, 32, 6.6]]; for (const [x, y, s, d] of c) queue.push([now + delay + d, x, y, -128, s]); },
    stop() { queue.length = 0; },
    // returns how brightly the sky is lit just now
    update(t) {
      now = t; while (queue.length && queue[0][0] <= t) { const [, x, y, z, s] = queue.shift(); fire(x, y, z, s, count++); }
      if (!mesh.visible) return 0;
      let glow = 0, busy = false;
      for (let s = 0; s < SHELLS; s++) { const a = t - at[s].w; if (a < 5) busy = true; if (a > 0 && a < 4) { glow += smooth(a, 0, 0.12) * Math.exp(-a * 1.5); if (!heard[s]) { heard[s] = true; onBurst?.(at[s]); } } }
      mesh.visible = busy; return Math.min(1.3, glow);
    },
  };
}

// ---------- lamps set afloat ----------
// at night, leaf cups holding a flame and marigold petals drift down the channels
export function createFloats(scene, lampMat, level) {
  const petals = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return ball(Math.cos(a) * 0.075, 0.03, Math.sin(a) * 0.075, 0.03, 0.014, 0.03, i % 3 ? '#f08a12' : '#c8243a', 6, 4); });
  const geo = mergeGeometries([tube([[0, 0, -0.17, 0.004, 0.004, '#3f6a2a'], [0, 0.012, -0.1, 0.1, 0.012, '#3f6a2a'], [0, 0.012, 0, 0.13, 0.014, '#4d7a33'], [0, 0.012, 0.1, 0.1, 0.012, '#3f6a2a'], [0, 0, 0.17, 0.004, 0.004, '#3f6a2a']], 8), ...petals, ball(0, 0.03, 0, 0.035, 0.022, 0.035, '#a8552e', 8, 5)]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#ff8a30', emissiveIntensity: 0.12, side: THREE.DoubleSide });
  // [line across the channel, start, end, runs along z?]: the water flows out from the pool to the gate, the tomb and the side walls
  const RUNS = [[9.5, 56, true], [-9.5, -50, true], [9.5, 54, false], [-9.5, -54, false]], list = [];
  RUNS.forEach(([a, b, alongZ], k) => { const n = k < 2 ? 13 : 9; for (let i = 0; i < n; i++) list.push({ a, b, alongZ, u: (i + 0.5 * ((k * 0.37) % 1)) / n, side: (i % 2 ? 1 : -1) * (0.55 + 0.16 * Math.sin(i * 4.1 + k)), ph: i * 2.3 + k }); });
  const mesh = new THREE.InstancedMesh(geo, mat, list.length), at = new Float32Array(list.length * 3), pg = new THREE.BufferGeometry(); mesh.frustumCulled = false;
  pg.setAttribute('position', new THREE.BufferAttribute(at, 3)); pg.setAttribute('aSize', new THREE.Float32BufferAttribute(list.map(() => 0.62), 1));
  const lights = new THREE.Points(pg, lampMat); lights.frustumCulled = false; lights.renderOrder = 3; mesh.visible = lights.visible = false; scene.add(mesh, lights);
  const o = new THREE.Object3D();
  return {
    mesh, lights,
    show(on) { mesh.visible = lights.visible = on; },
    update(t) {
      if (!mesh.visible) return;
      list.forEach((q, i) => {
        const u = (q.u + t * 0.16 / Math.abs(q.b - q.a)) % 1, end = Math.min(1, u * 30, (1 - u) * 30), l = q.a + (q.b - q.a) * u, s = q.side + Math.sin(t * 0.23 + q.ph) * 0.12, y = level + Math.sin(t * 1.3 + q.ph) * 0.008;
        o.position.set(q.alongZ ? s : l, y, q.alongZ ? l : s); o.rotation.set(Math.sin(t + q.ph) * 0.04, q.ph + t * 0.05, Math.cos(t * 0.8 + q.ph) * 0.04); o.scale.setScalar(Math.max(0.001, end)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        at[i * 3] = o.position.x; at[i * 3 + 1] = end < 0.5 ? -5 : y - 0.01; at[i * 3 + 2] = o.position.z;
      });
      mesh.instanceMatrix.needsUpdate = true; pg.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- life in the central pool ----------
// Golden mahseer, the largest wearing gold rings, that come to be fed where the water is touched,
// and sacred lotuses in the corners that open by day and close at night.
export function createPond(scene, uTime, level, low) {
  let s = 4242; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const o = new THREE.Object3D(), HALF = 6.35;

  // --- fish, seen from above through the water: a flat body that bends as it swims, shaded to look round
  const L = 16, W = 6, pos = [], uv = [], part = [], idx = [];
  const wide = (q) => 0.115 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(q, 0.62) * 0.985 + 0.015)), 0.8) + 0.012; // q: 0 nose, 1 root of the tail
  for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) { const q = i / L, e = j / W * 2 - 1; pos.push(e * wide(q), 0.004, 0.42 - q * 0.78); uv.push(e, q); part.push(0); if (i && j) { const a = (i - 1) * (W + 1) + j - 1, b = i * (W + 1) + j - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  const fin = (...p) => { const k = pos.length / 3; p.forEach(([x, z], i) => { pos.push(x, 0, z); uv.push(i ? 1 : 0, 0.5); part.push(1); }); for (let i = 1; i < p.length - 1; i++) idx.push(k, k + i, k + i + 1); };
  for (const e of [-1, 1]) { fin([e * 0.08, 0.2], [e * 0.21, 0.1], [e * 0.2, 0.03], [e * 0.09, 0.12]); fin([e * 0.07, -0.06], [e * 0.14, -0.13], [e * 0.12, -0.17], [e * 0.055, -0.12]); fin([0, -0.33], [e * 0.045, -0.44], [e * 0.1, -0.58], [e * 0.02, -0.47]); }
  for (let i = 0; i < 14; i++) { const k = pos.length / 3, a0 = i / 14 * 6.2832, a1 = (i + 1) / 14 * 6.2832; for (const [a, q] of [[a0, 0.034], [a1, 0.034], [a0, 0.05], [a1, 0.05]]) { pos.push(Math.cos(a) * q, 0.008, 0.425 + Math.sin(a) * q); uv.push(0, 0); part.push(2); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const N = low ? 11 : 17, geo = new THREE.InstancedBufferGeometry(), look = new Float32Array(N * 4);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1)); geo.setIndex(idx);
  const shoal = Array.from({ length: N }, (_, i) => { const a = r() * 6.28, d = 3 + r() * 2.8, big = i % 4 === 0; look.set([big ? 1 : 0, r(), 0, 0], i * 4); return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: r() * 6.28, v: 0.4, size: big ? 1.15 + r() * 0.15 : 0.7 + r() * 0.3, beat: r() * 6, tx: 0, tz: 0, left: 0, way: r() < 0.7 ? 1 : -1, seat: i }; });
  geo.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4)); geo.instanceCount = N;
  const uDark = { value: 0 }, mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uDark }, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: `attribute float aPart; attribute vec4 aLook; varying vec2 vUv; varying float vPart, vRing, vTint; varying vec3 vW;
      void main(){ vUv = uv; vPart = aPart; vRing = aLook.x; vTint = aLook.y; vec3 p = position; float k = clamp((0.42 - p.z) / 0.9, 0.0, 1.1);
        p.x += sin(aLook.z - k * 4.2) * (0.012 + 0.1 * k * k); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uDark; varying vec2 vUv; varying float vPart, vRing, vTint; varying vec3 vW;
      void main(){ if (vPart > 1.5 && vRing < 0.5) discard;
        vec3 back = mix(vec3(0.10, 0.055, 0.012), vec3(0.16, 0.05, 0.01), vTint), side = mix(vec3(0.92, 0.40, 0.035), vec3(0.95, 0.26, 0.02), vTint), c;
        float e = abs(vUv.x);
        if (vPart < 0.5) {
          vec2 g = vec2(vUv.x * 4.0, vUv.y * 17.0); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g) - 0.5; // rows of big scales, each with a bright edge
          float scale = smoothstep(0.15, 0.5, length(f + vec2(0.0, 0.25))) * smoothstep(0.2, 0.28, vUv.y);
          c = mix(back, side, smoothstep(0.1, 0.95, e)) * (0.72 + 0.6 * scale); c = mix(c, back * 1.1, 1.0 - smoothstep(0.1, 0.22, vUv.y));
          c = mix(c, vec3(0.01), smoothstep(0.045, 0.03, length(vec2((e - 0.72) * 0.09, vUv.y - 0.1))));
                  } else if (vPart < 1.5) c = mix(vec3(0.80, 0.16, 0.02), vec3(0.95, 0.34, 0.07), vUv.x); else c = vec3(1.0, 0.72, 0.2) * 1.3;
        vec3 v = normalize(cameraPosition - vW); float seen = smoothstep(0.08, 0.5, v.y); // from low down the reflections hide them
        c = mix(vec3(0.05, 0.16, 0.17), c, 0.8 + 0.2 * smoothstep(0.1, 0.6, v.y)); c *= mix(vec3(0.9), vec3(0.12, 0.16, 0.3), uDark);
        gl_FragColor = vec4(c, seen * (vPart > 0.5 && vPart < 1.5 ? 0.7 : 0.96));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const fish = new THREE.InstancedMesh(geo, mat, N); fish.frustumCulled = false; fish.renderOrder = 1; scene.add(fish);
  // crumbs scattered on the water
  const CR = 12, crumbs = new THREE.InstancedMesh(new THREE.CircleGeometry(0.02, 7).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f4e6c4' }), CR); crumbs.visible = false; crumbs.frustumCulled = false; crumbs.renderOrder = 2; scene.add(crumbs);
  const food = { on: 0, x: 0, z: 0, bits: [] };

  // --- lotuses: round leaves lying on the water or held above it on stems, and pink flowers
  const leaf = (() => { const S = 30, R = [0, 0.12, 0.55, 0.9, 1], p = [], c = [], ix = [], k = new THREE.Color();
    R.forEach((q, i) => { for (let j = 0; j <= S; j++) { const a = j / S * 6.2832, w = i === 4 ? 1 + 0.03 * Math.sin(a * 5) : 1; p.push(Math.cos(a) * q * w, 0.16 * q * q - 0.05 * Math.pow(q, 6) + (i > 2 ? 0.025 * Math.sin(a * 4 + 1) : 0), Math.sin(a) * q * w); k.set(j % 3 === 0 ? '#9dbb7e' : '#5b8f5a').lerp(new THREE.Color('#3f7a4c'), q * 0.45); if (i === 0) k.set('#c3d29a'); c.push(k.r, k.g, k.b); if (i && j) { const n = S + 1, a0 = (i - 1) * n + j - 1, b0 = i * n + j - 1; ix.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const leaves = [], blooms = [], stems = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * 5.55, cz = sz * 5.55, spots = [];
    for (let i = 0; i < 60 && spots.length < 11; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.5, R = 0.26 + r() * 0.26, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (Math.abs(x) + R > 6.9 || Math.abs(z) + R > 6.9 || Math.hypot(x - sx * 4.2, z - sz * 4.2) < 0.8 + R || spots.some((q) => Math.hypot(q.x - x, q.z - z) < (q.R + R) * 0.86)) continue; spots.push({ x, z, R }); }
    spots.forEach((q, i) => { const up = i % 4 === 1 ? 0.2 + r() * 0.2 : 0; leaves.push({ ...q, up, turn: r() * 6.28, tip: up ? 0.22 : 0.02 }); if (up) stems.push({ x: q.x, z: q.z, h: up }); });
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + sx + sz * 2, d = 0.35 + 0.28 * i, h = 0.34 + r() * 0.24, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; blooms.push({ x, z, h, size: 0.85 + r() * 0.35, turn: r() * 6.28 }); stems.push({ x, z, h }); }
  }
  const put = (g, m, list, f) => { const q = new THREE.InstancedMesh(g, m, list.length); list.forEach((e, i) => { o.rotation.set(0, 0, 0); o.scale.setScalar(1); f(e); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.receiveShadow = true; q.frustumCulled = false; q.userData.what = () => 'lotus'; scene.add(q); return q; };
  const leafMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#12240f' });
  const pads = put(leaf, leafMat, leaves, (e) => { o.position.set(e.x, level + 0.012 + e.up, e.z); o.rotation.set(e.tip * Math.cos(e.turn), e.turn, e.tip * Math.sin(e.turn)); o.scale.set(e.R, e.up ? e.R : 0.05, e.R); });
  const stalks = put(new THREE.CylinderGeometry(0.012, 0.015, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#6f9152' }), stems, (e) => { o.position.set(e.x, level - 0.02, e.z); o.scale.set(1, e.h + 0.02, 1); });
  // the flower is folded or unfolded petal by petal
  const RINGS = [[8, 0, 1.28, 0.25], [8, 0.5, 0.86, 0.245], [6, 0.25, 0.42, 0.21]], PS = 6, PW = 2, NP = 22, heart = mergeGeometries([ball(0, 0.05, 0, 0.035, 0.03, 0.035, '#d9c04a', 10, 6), ...Array.from({ length: 14 }, (_, i) => ball(Math.cos(i * 0.449) * 0.05, 0.045 + (i % 2) * 0.012, Math.sin(i * 0.449) * 0.05, 0.006, 0.02, 0.006, '#f3cf52', 4, 3))]);
  const HC = heart.attributes.position.count, per = (PS + 1) * (PW + 1), vp = new Float32Array((NP * per + HC) * 3), vc = new Float32Array(vp.length), ix = [];
  vp.set(heart.attributes.position.array, NP * per * 3); vc.set(heart.attributes.color.array, NP * per * 3);
  { const c = new THREE.Color(); for (let n = 0; n < NP; n++) for (let i = 0; i <= PS; i++) for (let j = 0; j <= PW; j++) { const k = n * per + i * (PW + 1) + j; c.set('#fdeef0').lerp(new THREE.Color('#e0578f'), Math.pow(i / PS, 1.5) * 0.9); if (j !== 1) c.lerp(new THREE.Color('#d64784'), 0.16); vc.set([c.r, c.g, c.b], k * 3); if (i && j) { const a = k - PW - 2; ix.push(a, a + 1, k - 1, a + 1, k, k - 1); } } for (let i = 0; i < HC; i++) ix.push(NP * per + i); }
  const bloomGeo = new THREE.BufferGeometry(); bloomGeo.setAttribute('position', new THREE.BufferAttribute(vp, 3)); bloomGeo.setAttribute('color', new THREE.BufferAttribute(vc, 3)); bloomGeo.setIndex(ix);
  let shape = -1; const fold = (open) => {
    if (Math.abs(open - shape) < 0.004) return; shape = open; let n = 0;
    for (const [count, turn, wideOpen, len] of RINGS) for (let q = 0; q < count; q++, n++) {
      const a = (q + turn) / count * 6.2832, ca = Math.cos(a), sa = Math.sin(a); let out = 0.012, y = 0;
      for (let i = 0; i <= PS; i++) {
        const u = i / PS, tilt = lerp(0.62 - 1.05 * u, wideOpen * (1.18 - 0.55 * u), open), w = (0.066 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)), 0.75) + 0.001) * lerp(0.86, 1, open);
        for (let j = 0; j <= PW; j++) { const e = j - 1, cup = Math.abs(e) * w * 0.42, R = out - cup * Math.cos(tilt), Y = y + cup * Math.sin(tilt); vp.set([ca * R - sa * e * w, Y, sa * R + ca * e * w], (n * per + i * (PW + 1) + j) * 3); }
        out += Math.sin(tilt) * len / PS; y += Math.cos(tilt) * len / PS;
      }
    }
    bloomGeo.attributes.position.needsUpdate = true; bloomGeo.computeVertexNormals();
  };
  fold(1);
  const bloomMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#93405f' });
  const flowers = put(bloomGeo, bloomMat, blooms, (e) => { o.position.set(e.x, level + e.h, e.z); o.rotation.set(0.12 * Math.sin(e.turn * 3), e.turn, 0.12 * Math.cos(e.turn * 5)); o.scale.setScalar(e.size); });

  const wander = (f) => { const a = Math.atan2(f.z, f.x) + f.way * (0.5 + r() * 0.7), d = 2.7 + r() * 3.1; f.tx = THREE.MathUtils.clamp(Math.cos(a) * d * 1.12, -HALF, HALF); f.tz = THREE.MathUtils.clamp(Math.sin(a) * d * 1.12, -HALF, HALF); f.left = 3 + r() * 4; };
  let onGulp = null;
  return {
    hits: [pads, flowers], mirrored: [pads, flowers, stalks],
    listen(f) { onGulp = f; },
    // is a fish swimming close to this spot?
    near: (x, z, reach = 0.42) => shoal.some((f) => Math.hypot(f.x - x, f.z - z) < reach),
    feed(x, z) { food.on = 9; food.x = THREE.MathUtils.clamp(x, -HALF, HALF); food.z = THREE.MathUtils.clamp(z, -HALF, HALF); const d = Math.hypot(food.x, food.z); if (d < 2.5) { const k = 2.5 / Math.max(d, 0.01); food.x *= k; food.z *= k; }
      food.bits = Array.from({ length: CR }, (_, i) => { const a = r() * 6.28, q = Math.sqrt(r()) * 0.42; return { x: food.x + Math.cos(a) * q, z: food.z + Math.sin(a) * q, gone: 2.2 + i * 0.5 + r() * 0.4, t: 0 }; }); },
    setNight(n) { uDark.value = n; fold(1 - smooth(n, 0.12, 0.85)); leafMat.emissiveIntensity = 1 - 0.8 * n; bloomMat.emissiveIntensity = 1 - 0.85 * n; },
    update(dt, t, cam) {
      const seen = cam.y < 30 && Math.hypot(cam.x, cam.z) < 48; fish.visible = seen; if (!seen) return;
      food.on = Math.max(0, food.on - dt);
      crumbs.visible = food.on > 0;
      if (food.on > 0) { food.bits.forEach((b, i) => { b.t += dt; o.rotation.set(0, i, 0); o.position.set(b.x, level + 0.02, b.z); o.scale.setScalar(b.t < b.gone ? Math.min(1, b.t * 5) * (0.8 + (i % 3) * 0.25) : 0.0001); o.updateMatrix(); crumbs.setMatrixAt(i, o.matrix); if (b.t >= b.gone && !b.eaten) { b.eaten = true; onGulp?.(b.x, b.z); } }); crumbs.instanceMatrix.needsUpdate = true; }
      shoal.forEach((f, i) => {
        f.left -= dt; let fast = 0.42;
        if (food.on > 0) { const a = f.seat * 2.39996 + Math.sin(t * 0.6 + f.seat) * 0.6, q = 0.3 + 0.11 * Math.sqrt(f.seat) + 0.16 * Math.sin(t * 1.3 + f.seat * 2); f.tx = food.x + Math.cos(a) * q; f.tz = food.z + Math.sin(a) * q; f.left = 0; fast = Math.min(2.1, 0.35 + Math.hypot(f.tx - f.x, f.tz - f.z) * 1.1); }
        else if (f.left <= 0 || Math.hypot(f.tx - f.x, f.tz - f.z) < 0.5) wander(f);
        let dx = f.tx - f.x, dz = f.tz - f.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const push = (cx, cz, R, k) => { const ax = f.x - cx, az = f.z - cz, d = Math.hypot(ax, az) || 1; if (d < R) { dx += ax / d * k * (R - d); dz += az / d * k * (R - d); } };
        push(0, 0, 2.7, 3); for (const e of [-1, 1]) for (const g of [-1, 1]) push(e * 4.2, g * 4.2, 0.75, 4);
        shoal.forEach((q) => { if (q !== f) push(q.x, q.z, 0.42 * (f.size + q.size) * 0.62, 2.2); });
        let turn = Math.atan2(dx, dz) - f.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const rate = 1.3 + f.v * 1.6;
        f.h += THREE.MathUtils.clamp(turn * 2.4, -rate, rate) * dt; f.v += (fast * (0.75 + 0.35 * f.size) - f.v) * Math.min(1, dt * 2);
        f.x = THREE.MathUtils.clamp(f.x + Math.sin(f.h) * f.v * dt, -HALF - 0.15, HALF + 0.15); f.z = THREE.MathUtils.clamp(f.z + Math.cos(f.h) * f.v * dt, -HALF - 0.15, HALF + 0.15);
        f.beat += dt * (2.6 + f.v * 7); look[i * 4 + 2] = f.beat;
        o.rotation.set(0, f.h, 0); o.position.set(f.x, level + 0.012 + i * 0.0004, f.z); o.scale.setScalar(f.size); o.updateMatrix(); fish.setMatrixAt(i, o.matrix);
      });
      fish.instanceMatrix.needsUpdate = true; geo.attributes.aLook.needsUpdate = true;
    },
  };
}

// ---------- fireflies ----------
// after dark they drift over the flower beds and under the fruit trees, each blinking in its own time
export function createFireflies(scene, uTime, uScale, low) {
  const n = low ? 500 : 1100, pos = new Float32Array(n * 3), ph = new Float32Array(n * 3);
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const side = r() < 0.5 ? -1 : 1, end = r() < 0.5 ? -1 : 1; // in the planted quarters, clear of the water and the walks
    pos.set([side * (6.5 + r() * 46), 0.5 + r() * r() * 2.6, end * (6.5 + r() * 46)], i * 3); ph.set([r(), r(), r()], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime, uScale, uOn: { value: 0 } },
    vertexShader: `attribute vec3 aPh; uniform float uTime, uScale, uOn; varying float vA;
      void main(){ float t = uTime; vec3 q = aPh * 6.283;
        vec3 p = position + vec3(sin(t * (0.21 + aPh.x * 0.2) + q.y) * 1.5 + sin(t * 0.9 + q.x) * 0.25, sin(t * (0.4 + aPh.y * 0.3) + q.z) * 0.35, cos(t * (0.18 + aPh.z * 0.2) + q.x) * 1.5 + cos(t * 0.8 + q.y) * 0.25);
        float b = fract(t / (2.6 + aPh.x * 2.8) + aPh.y); // a quick flash, then a slow fade
        vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = uOn * smoothstep(0.0, 0.07, b) * (1.0 - smoothstep(0.12, 0.62, b)) * smoothstep(0.8, 2.5, d) * (1.0 - smoothstep(45.0, 80.0, d));
        gl_Position = vA > 0.004 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(uScale * 0.17 / d, 3.5, 34.0);
      }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float d = dot(c, c); if (d > 1.0) discard;
      gl_FragColor = vec4((vec3(0.62, 0.95, 0.16) * exp(-d * 5.0) * 0.7 + vec3(1.0, 1.0, 0.6) * exp(-d * 40.0) * 1.6) * vA * (1.0 - d), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Points(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; scene.add(mesh);
  return { setNight(n) { mat.uniforms.uOn.value = smooth(n, 0.55, 1); mesh.visible = n > 0.56; } };
}

// ---------- sunbeams in the tomb ----------
// soft shafts of light from the pierced windows down to the floor, with dust drifting in them
export function createSunbeams(scene, sun, origin, half, uBeam, uTime, uScale) {
  const pos = [], uv = [], idx = [], dust = [], seed = []; let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  // from a point high on the wall, how far the light runs before it meets the floor or the far wall
  const run = (p) => Math.min((p.y - 0.18) / sun.y, sun.x < 0 ? (half - p.x) / -sun.x : Infinity, sun.z > 0 ? (p.z + half) / sun.z : Infinity) - 0.02;
  for (const wall of [0, 1]) for (const [u, w, y, h] of [[-5.2, 1.8, 7.75, 3.0], [0, 2.4, 7.8, 3.4], [5.2, 1.8, 7.75, 3.0]]) {
    const at = (a, b) => (wall ? new THREE.Vector3(u + a * w, y + b * h, half) : new THREE.Vector3(-half, y + b * h, u + a * w));
    const sheet = (a0, b0, a1, b1, s0) => { // a sheet of light: one edge on the window, the other where the light lands
      const n = pos.length / 3; [[a0, b0, 0], [a1, b1, 1]].forEach(([a, b, k]) => { const p = at(a, b), q = p.clone().addScaledVector(sun, -run(p)); for (const [v, e] of [[p, 0], [q, 1]]) { pos.push(v.x, v.y, v.z); uv.push(k, e, s0); } });
      idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    };
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 - 0.5; sheet(a, 0, a, 1 - Math.abs(a) * 0.5, h); }
    for (let i = 0; i < 6; i++) { const b = (i + 0.5) / 6, e = 0.5 - Math.max(0, b - 0.6) * 0.7; sheet(-e, b, e, b, w); }
    for (let i = 0; i < 26; i++) { const p = at(rnd() * 0.8 - 0.4, rnd() * 0.8); p.addScaledVector(sun, -run(p) * rnd()); dust.push(p.x, p.y, p.z); seed.push(rnd()); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 3)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uBeam, uTime },
    vertexShader: `attribute vec3 aUv; varying vec3 vU; varying vec3 vV; void main(){ vU = aUv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uBeam; uniform float uTime; varying vec3 vU, vV;
      void main(){
        vec3 n = normalize(cross(dFdx(vV), dFdy(vV))); float face = abs(dot(n, normalize(vV))); // a sheet seen edge-on fades away
        float across = smoothstep(0.0, 0.12, vU.x) * smoothstep(1.0, 0.88, vU.x), ray = 0.62 + 0.38 * cos(vU.x * vU.z / 0.42 * 6.2832);
        float a = across * ray * mix(1.0, 0.45, vU.y) * smoothstep(0.0, 0.03, vU.y) * smoothstep(0.02, 0.5, face) * smoothstep(0.4, 2.5, -vV.z);
        a *= 0.9 + 0.1 * sin(uTime * 0.4 + vU.y * 5.0);
        gl_FragColor = vec4(uBeam * vec3(1.0, 0.92, 0.76) * a * 0.0145, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3)); dg.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 1));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBeam, uTime, uScale },
    vertexShader: `attribute float aS; uniform float uTime, uScale; varying float vA; void main(){ float k = aS * 40.0; vec3 p = position + vec3(sin(uTime * 0.13 + k), sin(uTime * 0.09 + k * 1.7), cos(uTime * 0.11 + k * 1.3)) * 0.5; vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = pow(0.5 + 0.5 * sin(uTime * (0.5 + aS) + k * 3.0), 3.0) * smoothstep(0.3, 1.5, -mv.z); gl_PointSize = clamp(uScale * 0.022 / -mv.z, 1.5, 9.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uBeam; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uBeam * vec3(1.0, 0.85, 0.6) * max(0.0, 1.0 - d) * vA * 0.9, 1.0); }` });
  const g = new THREE.Group(), sheets = new THREE.Mesh(geo, mat), motes = new THREE.Points(dg, dm); sheets.frustumCulled = motes.frustumCulled = false; sheets.renderOrder = motes.renderOrder = 6;
  g.add(sheets, motes); g.position.copy(origin); g.visible = false; scene.add(g); return g;
}

// ---------- chinars ----------
// The great plane trees of Kashmir, turning red and gold: a broad crown of leafy masses on pale, flaking limbs,
// hand-shaped leaves, more of them lying on the ground, and a few always on their way down.
// trees: [{ x, y, z, s }], s about 5; sway and canvasTex come from garden.js
export function createChinars(scene, trees, { sway, canvasTex, boxUV, low }) {
  let seed = 19; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // one leaf: five pointed lobes on a stalk, growing up from (0, 0), one unit long
  const LEAF = [[0, 0], [-0.16, 0.06], [-0.48, 0.02], [-0.4, 0.2], [-0.66, 0.44], [-0.36, 0.46], [-0.4, 0.78], [-0.17, 0.64], [0, 1], [0.17, 0.64], [0.4, 0.78], [0.36, 0.46], [0.66, 0.44], [0.4, 0.2], [0.48, 0.02], [0.16, 0.06]];
  const drawLeaf = (g, x, y, a, k, shade, mask, ripe = 1) => { // ripe below 1: redder than the rest
    g.save(); g.translate(x, y); g.rotate(a); g.scale(k, -k); const v = Math.round(255 * shade);
    g.beginPath(); LEAF.forEach(([lx, ly], i) => g[i ? 'lineTo' : 'moveTo'](lx, ly)); g.closePath(); g.fillStyle = mask ? '#fff' : `rgb(${v},${Math.round(v * ripe)},${Math.round(v * ripe * ripe)})`; g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = 0.05; g.strokeStyle = mask ? '#fff' : 'rgba(70,40,20,.55)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.28); g.stroke();
    if (!mask) { g.lineWidth = 0.028; g.strokeStyle = 'rgba(255,250,225,.75)'; g.beginPath(); for (const [lx, ly] of [[0, 0.9], [-0.56, 0.4], [0.56, 0.4], [-0.34, 0.68], [0.34, 0.68]]) { g.moveTo(0, 0.04); g.lineTo(lx, ly); } g.stroke(); }
    g.restore();
  };
  const pair = (draw) => { const [map, alphaMap] = [false, true].map((mask) => canvasTex(256, (g, S) => { g.fillStyle = mask ? '#000' : '#cfcfcf'; g.fillRect(0, 0, S, S); draw(g, S, mask); })); alphaMap.colorSpace = THREE.NoColorSpace; map.anisotropy = alphaMap.anisotropy = 4; return { map, alphaMap, alphaTest: 0.42, side: THREE.DoubleSide }; };
  const bunch = pair((g, S, mask) => { let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    // leaves at all depths on a few twigs, hanging more than spreading, the nearer ones over the others; none sits in a ring, and the middle is covered
    const AT = [[-0.3, -0.16], [0.28, -0.2], [-0.02, -0.33], [-0.33, 0.14], [0.33, 0.1], [0.12, 0.34], [-0.17, 0.32], [-0.15, -0.14], [0.17, -0.06], [-0.2, 0.08], [0.2, 0.16], [0, 0.14], [0.03, -0.1]];
    AT.forEach(([ax, ay], i) => { const k = S * (0.27 + r() * 0.07), t = Math.PI / 2 + (r() - 0.5) * 2.1 + ax * -1.6, x = S * (0.5 + ax * 0.94) - Math.cos(t) * k * 0.5, y = S * (0.5 + ay * 0.94) - Math.sin(t) * k * 0.5;
      if (!mask) { g.shadowColor = 'rgba(40,16,4,.75)'; g.shadowBlur = S * 0.02; g.shadowOffsetY = S * 0.008; } drawLeaf(g, x, y, t + Math.PI / 2, k, 0.6 + i / 13 * 0.32 + r() * 0.08, mask, 1 - r() * 0.26); }); });
  const single = pair((g, S, mask) => drawLeaf(g, S / 2, S * 0.82, 0, S * 0.68, 0.96, mask));

  // leaves packed edge to edge, dark in the gaps: the surface under the sprays
  const packed = canvasTex(512, (g, S) => { let q = 3; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#767676'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 170; i++) { const x = r() * S, y = r() * S, a = r() * 6.2832, k = S * (0.1 + r() * 0.04), v = 0.45 + i / 170 * 0.45 + r() * 0.1; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -k && x + ox < S + k && y + oy > -k && y + oy < S + k) drawLeaf(g, x + ox, y + oy, a, k, v, false); } });
  packed.wrapS = packed.wrapT = THREE.RepeatWrapping; packed.anisotropy = 4;

  const TONES = ['#c9431a', '#dd6a1c', '#e98f22', '#eeb035', '#b5341a', '#d9a02e', '#9a9a35'].map((c) => new THREE.Color(c)), tone = new THREE.Color();
  // autumn goes through the tree as one: olive and gold low down and inside, amber, then red at the top and where the sun falls
  const TURN = [[0, '#a5a23c'], [0.2, '#d6a32f'], [0.45, '#ecae36'], [0.64, '#e68c25'], [0.82, '#d8641d'], [1, '#bd3a1b']].map(([k, c]) => [k, new THREE.Color(c)]);
  const turned = (x, y, z, more = 0) => { const k = THREE.MathUtils.clamp(0.56 + (y - 7.5) * 0.065 + 0.27 * Math.sin(x * 0.55 + 1.3) * Math.sin(z * 0.6 + 0.4) + 0.1 * Math.sin(y * 1.3 + x * 0.9) + more, 0, 1); let i = 1; while (i < TURN.length - 1 && TURN[i][0] < k) i++; return tone.lerpColors(TURN[i - 1][1], TURN[i][1], (k - TURN[i - 1][0]) / (TURN[i][0] - TURN[i - 1][0])); };
  // the crown, in metres for a tree of s = 5: [x, y, z, radius, tone]
  const masses = [[0, 8.2, 0, 2.9, 1], [0.3, 11, -0.2, 2.1, 0]];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + 0.3; masses.push([Math.cos(a) * 3.8, 6.8 + (i % 3) * 0.45, Math.sin(a) * 3.8, 1.95 + (i * 5 % 3) * 0.2, [2, 3, 1, 5, 2, 6, 3][i]]); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.8; masses.push([Math.cos(a) * 2.3, 9.5 + (i % 2) * 0.5, Math.sin(a) * 2.3, 1.8 + (i % 2) * 0.2, [0, 2, 4, 1, 3][i]]); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + 0.05; masses.push([Math.cos(a) * 5, 5.5 + (i % 2) * 0.5, Math.sin(a) * 5, 1.25, [3, 6, 5, 2, 3][i]]); }
  // smaller boughs between and below the large ones, so the outline is broken and there is sky between them
  for (let i = 0; i < 12; i++) { const a = i * 2.39996, d = 3.2 + (i * 7 % 5) * 0.62; masses.push([Math.cos(a) * d, 4.9 + (i * 5 % 7) * 0.78 + (5.2 - d) * 0.5, Math.sin(a) * d, 0.78 + (i * 3 % 4) * 0.14, (i * 3 + 1) % 7]); }
  const light = (x, y, z, m) => new THREE.Vector3((x - m[0]) / m[3], (y - m[1]) / m[3], (z - m[2]) / m[3]).multiplyScalar(0.75).add(new THREE.Vector3(x * 0.1, (y - 7) * 0.13, z * 0.1)).normalize();
  const lumps = mergeGeometries(masses.map((m) => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = m[3] * (0.84 + 0.2 * Math.sin(x * 4.1 + m[0]) * Math.sin(y * 3.9 + m[2]) + 0.11 * Math.sin(z * 6.3 + x * 4 + m[1]));
      const X = m[0] + x * k, Y = m[1] + y * k * (y < 0 ? 0.62 : 0.86), Z = m[2] + z * k, l = light(X, Y, Z, m);
      p.setXYZ(i, X, Y, Z); n.setXYZ(i, l.x, l.y, l.z);
      const shade = THREE.MathUtils.clamp(0.66 + y * 0.24 + (Y - 7) * 0.035, 0.36, 1); turned(X, Y, Z).multiplyScalar(shade); c.set([tone.r, tone.g, tone.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return boxUV(g, 0.42);
  }));
  // sprays of leaves over the masses, breaking up their outlines
  const pos = [], nor = [], uvs = [], col = [], idx = [], R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3();
  for (const m of masses) { const N = Math.round((low ? 7 : 13) * m[3] * m[3]) + 7;
    for (let i = 0; i < N; i++) {
      const y = 1 - 1.92 * (i + 0.5) / N, a = i * 2.39996 + m[0], w = Math.sqrt(1 - y * y), k = m[3] * (0.84 + rnd() * 0.2), X = m[0] + Math.cos(a) * w * k, Y = m[1] + y * k * (y < 0 ? 0.62 : 0.86), Z = m[2] + Math.sin(a) * w * k;
      if (masses.some((o) => o !== m && Math.hypot(X - o[0], (Y - o[1]) * 1.2, Z - o[2]) < o[3] * 0.8)) continue; // buried in its neighbour
      F.set(Math.cos(a) * w + (rnd() - 0.5) * 1.1, y + (rnd() - 0.5) * 1.1, Math.sin(a) * w + (rnd() - 0.5) * 1.1).normalize(); const h = 0.62 + rnd() * 0.22, l = light(X, Y, Z, m);
      R.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(F).normalize().multiplyScalar(h); U.crossVectors(F, R).normalize().multiplyScalar(h);
      turned(X, Y, Z, (rnd() - 0.5) * 0.34).multiplyScalar(THREE.MathUtils.clamp(0.94 + y * 0.22 + (rnd() - 0.5) * 0.26, 0.6, 1.25));
      // curved round the bough: the middle stands out and the corners fall back, so from no side is it a thin line in the air
      if (F.x * Math.cos(a) * w + F.y * y + F.z * Math.sin(a) * w < 0) F.negate();
      const n = pos.length / 3, back = h * 0.3; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const q = e ? -back : back * 0.5; pos.push(X + R.x * e + U.x * f + F.x * q, Y + R.y * e + U.y * f + F.y * q, Z + R.z * e + U.z * f + F.z * q); nor.push(l.x, l.y, l.z); uvs.push((e + 1) / 2, (f + 1) / 2); col.push(tone.r, tone.g, tone.b); }
      idx.push(n, n + 1, n + 4, n + 1, n + 2, n + 4, n + 2, n + 3, n + 4, n + 3, n, n + 4);
    } }
  const sprays = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['color', col, 3]]) sprays.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); sprays.setIndex(idx);

  // the trunk flares at the foot and divides low into heavy limbs that reach out into the crown
  const limb = (pts, r0, r1, sides) => { // a tapering round tube along a curve
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(curve, 7, 1, sides, false), p = g.attributes.position, uv = g.attributes.uv, c = new THREE.Vector3(), len = curve.getLength();
    for (let i = 0; i < p.count; i++) { const t = uv.getX(i); curve.getPointAt(t, c); const r = r0 + (r1 - r0) * Math.pow(t, 0.8); p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); uv.setXY(i, uv.getY(i) * Math.max(1, Math.round(r0 * 4)), t * len / 2.6); }
    return g; };
  const bole = limb([[0, -0.1, 0], [0.05, 1.4, 0.04], [-0.04, 2.8, 0], [0, 4.2, 0]], 0.58, 0.44, 14); { const p = bole.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = 1 + 0.9 * Math.pow(Math.max(0, 1 - y / 1.5), 3) * (1 + 0.4 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 5)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } }
  const wood = mergeGeometries([bole, ...masses.slice(2, 9).map((m, i) => limb([[0, 2.7 + (i % 3) * 0.45, 0], [m[0] * 0.3, 4.3 + (i % 3) * 0.3, m[2] * 0.3], [m[0] * 0.72, 5.5, m[2] * 0.72], [m[0], m[1], m[2]]], 0.27, 0.09, 7)), limb([[0, 4, 0], [0.2, 6, 0.1], [0, 9, 0]], 0.42, 0.14, 8)]); wood.computeVertexNormals();
  // the bark of a plane flakes off in plates, leaving patches of cream, olive and grey
  const bark = canvasTex(256, (g, S) => { let q = 9; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.fillStyle = '#a89a80'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 150; i++) { const x = r() * S, y = r() * S, w = S * (0.03 + r() * 0.07), h = w * (1 + r() * 1.1), turn = r() - 0.5, shape = Array.from({ length: 9 }, () => 0.72 + r() * 0.4), c = ['#d9cdb0', '#c4b694', '#8b8a68', '#8f8370', '#b7a987', '#76684f'][Math.floor(r() * 6)];
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); shape.forEach((k, j) => { const a = j / 9 * 6.2832 + turn; g[j ? 'lineTo' : 'moveTo'](x + ox + Math.cos(a) * w * k, y + oy + Math.sin(a) * h * k); }); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(70,52,34,.35)'; g.lineWidth = 1.5; g.stroke(); } } });
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping;

  const lumpMat = sway({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5), map: packed, emissiveMap: packed }, 0.004, true), sprayMat = sway({ ...bunch, vertexColors: true, emissiveMap: bunch.map, color: new THREE.Color(1.12, 1.12, 1.12) }, 0.004, true, true);
  lumpMat.emissive.set('#7a340c'); sprayMat.emissive.set('#6e330c');
  const o = new THREE.Object3D(), n = trees.length, inst = (geo, mat, cast) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = true; m.userData.what = () => 'chinar'; trees.forEach((t, i) => { const k = t.s / 5; o.position.set(t.x, t.y, t.z); o.rotation.set(0, i * 1.9, 0); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); scene.add(m); return m; };
  const crown = inst(lumps, lumpMat, true), trunk = inst(wood, new THREE.MeshLambertMaterial({ map: bark, emissive: '#1c140c' }), true), leaves = inst(sprays, sprayMat, false);
  trees.forEach((t, i) => { const k = [0, 1, 0.5, 0.8, 0.25, 0.65][i % 6]; tone.setRGB(1.04 - k * 0.06, 1.1 - k * 0.24, 1.05 - k * 0.15); crown.setColorAt(i, tone); leaves.setColorAt(i, tone); }); // no two turn at quite the same pace

  // fallen leaves, and leaves falling
  const one = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), leafMat = new THREE.MeshLambertMaterial({ ...single, emissive: '#3a1a06' }), LIE = low ? 110 : 220, FALL = low ? 7 : 12;
  const shed = new THREE.InstancedMesh(one, leafMat, n * LIE), fall = new THREE.InstancedMesh(one, leafMat, n * FALL); shed.receiveShadow = true; fall.frustumCulled = false; scene.add(shed, fall);
  const drop = [];
  trees.forEach((t, i) => {
    for (let j = 0; j < LIE; j++) { const a = rnd() * 6.2832, d = 0.9 + Math.pow(rnd(), 0.75) * 7; o.position.set(t.x + Math.cos(a) * d, t.y + 0.025 + rnd() * 0.02, t.z + Math.sin(a) * d); o.rotation.set((rnd() - 0.5) * 0.28, rnd() * 6.28, (rnd() - 0.5) * 0.28); o.scale.setScalar(t.clear(o.position.x, o.position.z) ? 0.2 + rnd() * 0.13 : 0); o.updateMatrix(); shed.setMatrixAt(i * LIE + j, o.matrix); shed.setColorAt(i * LIE + j, tone.copy(TONES[Math.floor(rnd() * 6)]).multiplyScalar(0.8 + rnd() * 0.35)); }
    for (let j = 0; j < FALL; j++) { const a = rnd() * 6.2832, d = 1.2 + rnd() * 4.2; drop.push({ t, x: t.x + Math.cos(a) * d, z: t.z + Math.sin(a) * d, top: 6 + rnd() * 2, u: rnd(), T: 9 + rnd() * 6, w: 0.4 + rnd() * 0.7, r: 1 + rnd() * 1.6, k: 0.22 + rnd() * 0.1 }); fall.setColorAt(i * FALL + j, TONES[Math.floor(rnd() * 6)]); }
  });
  return {
    crown, trunk, leaves,
    setNight(k) { for (const m of [lumpMat, sprayMat, leafMat]) m.emissiveIntensity = 1 - 0.86 * k; },
    update(t, c) {
      fall.visible = trees.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 42) && c.y < 25; if (!fall.visible) return;
      drop.forEach((d, i) => { // sinking in slow swings from side to side, then lying still a while
        const q = (t / d.T + d.u) % 1, f = Math.min(1, q / 0.8), s = t * d.r + d.u * 40, sw = f < 1 ? 1 : 0;
        const y = d.t.y + 0.05 + d.top * (1 - f), e = Math.min(1, (1 - f) * 8);
        o.position.set(d.x + Math.sin(f * 14 * d.w + d.u * 9) * d.w * (1 - f * 0.3) + f * 0.9, y, d.z + Math.cos(f * 11 * d.w) * d.w * 0.7);
        o.rotation.set(Math.sin(s) * 0.9 * e * sw, f * 7 + d.u * 6, Math.cos(s * 0.8) * 0.8 * e * sw); o.scale.setScalar(d.k * Math.min(1, q * 12, (1 - q) * 12)); o.updateMatrix(); fall.setMatrixAt(i, o.matrix);
      }); fall.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------- elephants ----------
// Two of the emperor's elephants in ceremonial dress, waiting on the paving outside the gateway.
// They flap their ears and swing their trunks; a tap on one and it lifts its trunk and trumpets.
// Hide and plumage are worked out from where each point sits on the animal at rest, so the pattern stays put as it moves.
const rest = (g, kind = 0, at = g.attributes.position) => { const a = new Float32Array(at.count * 4); for (let i = 0; i < at.count; i++) a.set([at.getX(i), at.getY(i), at.getZ(i), kind], i * 4); g.setAttribute('aRest', new THREE.BufferAttribute(a, 4)); return g; };
// body: GLSL that reads vRest and sets H (height in metres) and may change diffuseColor
function hide(m, name, functions, body) {
  m.customProgramCacheKey = () => name;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec4 aRest; varying vec4 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = aRest;');
    sh.fragmentShader = `varying vec4 vRest;\n${functions}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n float H = 0.0;\n { ${body} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(H) * r1 + dFdy(H) * r2)); }`);
  };
  return m;
}

export function createElephants(scene, places, { canvasTex, plant, low }) {
  const SKIN = '#85776c', DARK = '#64584f', PINK = '#a8877a', GOLD = '#d9a336', RED = '#a01f22', IVORY = '#efe4c8';
  const solid = (g, color) => { const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = q.attributes.position.count; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return q; };
  const box = (w, h, d, x, y, z, c) => solid(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const hoop = (r, w, x, y, z, c, sx = 1, sz = 1) => solid(new THREE.TorusGeometry(r, w, 6, 20).rotateX(Math.PI / 2).scale(sx, 1, sz).translate(x, y, z), c);
  const mottle = (g, k = 0.13) => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const s = 1 + k * (Math.sin(p.getY(i) * 23 + p.getZ(i) * 5) * 0.4 + Math.sin(p.getX(i) * 31 + p.getZ(i) * 27) * 0.35 + Math.min(0, p.getY(i) - 1.2) * 0.35); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); } return g; };
  const S = low ? 14 : 20;
  const leg = (x, z, back) => mergeGeometries([
    tube([[x * 0.86, 1.95, z, 0.3, 0.42, SKIN], [x, 1.45, z, 0.29, 0.34, SKIN], [x, 0.95, z + (back ? -0.05 : 0.02), 0.215, 0.235, SKIN], [x, 0.5, z + (back ? 0.02 : 0), 0.19, 0.2, SKIN], [x, 0.2, z, 0.205, 0.22, DARK], [x, 0.02, z + 0.02, 0.235, 0.255, DARK]], 14),
    ...[-0.8, -0.27, 0.27, 0.8].map((a) => ball(x + Math.sin(a) * 0.215, 0.08, z + 0.02 + Math.cos(a) * 0.235, 0.052, 0.062, 0.04, '#cdbba4', 6, 5)), hoop(0.215, 0.024, x, 0.36, z, GOLD), hoop(0.205, 0.016, x, 0.44, z, GOLD)]);
  const skinGeo = mottle(mergeGeometries([
    tube([[0, 1.95, -1.62, 0.02, 0.02, SKIN], [0, 1.95, -1.56, 0.3, 0.36, SKIN], [0, 1.95, -1.38, 0.55, 0.64, SKIN], [0, 1.96, -1.05, 0.73, 0.82, SKIN], [0, 1.98, -0.55, 0.83, 0.92, SKIN], [0, 1.97, 0, 0.86, 0.95, SKIN], [0, 1.98, 0.5, 0.8, 0.9, SKIN], [0, 2.04, 0.95, 0.66, 0.79, SKIN], [0, 2.14, 1.3, 0.5, 0.64, SKIN], [0, 2.22, 1.6, 0.4, 0.5, SKIN]], S),
    leg(0.46, 0.78), leg(-0.46, 0.78), leg(0.44, -0.98, true), leg(-0.44, -0.98, true),
    tube([[0, 2.2, -1.56, 0.06, 0.06, SKIN], [0, 1.8, -1.72, 0.045, 0.045, SKIN], [0.04, 1.3, -1.74, 0.03, 0.03, SKIN], [0.06, 1.05, -1.72, 0.05, 0.05, '#2c2420'], [0.07, 0.86, -1.7, 0.01, 0.01, '#2c2420']], 8),
  ]));
  // the head turns about the neck
  const headGeo = mottle(mergeGeometries([
    ball(0, 0.02, 0.3, 0.43, 0.52, 0.5, SKIN, 18, 14), ball(0.17, 0.34, 0.26, 0.27, 0.29, 0.3, SKIN, 14, 10), ball(-0.17, 0.34, 0.26, 0.27, 0.29, 0.3, SKIN, 14, 10), ball(0, -0.12, 0.56, 0.31, 0.36, 0.3, SKIN, 14, 10), ball(0, -0.44, 0.42, 0.18, 0.16, 0.3, DARK, 10, 8),
    ...[-1, 1].flatMap((s) => [ball(s * 0.36, 0.02, 0.54, 0.055, 0.06, 0.06, DARK, 8, 6), ball(s * 0.392, 0.022, 0.565, 0.028, 0.032, 0.035, '#120d0a', 8, 6), ball(s * 0.408, 0.034, 0.583, 0.007, 0.008, 0.008, '#fff', 5, 4),
      tube([[s * 0.2, -0.24, 0.66, 0.06, 0.06, IVORY], [s * 0.25, -0.46, 0.86, 0.055, 0.055, IVORY], [s * 0.28, -0.56, 1.1, 0.045, 0.045, IVORY], [s * 0.26, -0.54, 1.34, 0.03, 0.03, IVORY], [s * 0.23, -0.46, 1.5, 0.006, 0.006, IVORY]], 10),
      ball(s * 0.24, -0.41, 0.81, 0.078, 0.05, 0.05, GOLD, 10, 6), ball(s * 0.283, -0.555, 1.1, 0.06, 0.06, 0.03, GOLD, 10, 6)]),
  ]), 0.1);
  const earGeo = (() => { // fan-shaped, narrowing to a point below, with a pink, freckled edge
    const sh = new THREE.Shape(); sh.moveTo(0, 0.3); sh.bezierCurveTo(0.2, 0.44, 0.52, 0.4, 0.62, 0.18); sh.bezierCurveTo(0.68, -0.05, 0.5, -0.32, 0.34, -0.62); sh.bezierCurveTo(0.2, -0.56, 0.06, -0.3, 0, -0.22);
    const g = new THREE.ShapeGeometry(sh, 10).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(SKIN), b = new THREE.Color(PINK), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -0.3 * x * x + 0.05 * Math.sin(y * 9) * x); k.copy(a).lerp(b, smooth(x, 0.3, 0.6) * 0.8); c.set([k.r, k.g, k.b], i * 3); }
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();

  // the great cloth over the back (jhool): crimson, bordered in gold, sprigged with flowers. Half is painted, hem at the bottom, spine at the top, and mirrored
  const clothTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#8f1a20'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.save(); g.translate(s * (x + (y % 2 ? 0.5 : 0) + 0.25) / 6, s * 0.72 - y * s * 0.155); g.scale(0.56, 0.62); plant(g, (x + y) % 4); g.restore(); }
    const band = (d, w, c) => { g.fillStyle = c; g.fillRect(0, s - d - w, s, w); g.fillRect(d, 0, w, s - d); g.fillRect(s - d - w, 0, w, s - d); };
    band(26, 58, '#17443f'); band(22, 6, '#e6b64a'); band(84, 6, '#e6b64a'); band(94, 3, '#f3e3bd');
    const dot = (x, y) => { g.save(); g.translate(x, y); for (let i = 0; i < 6; i++) { g.rotate(1.0472); g.fillStyle = '#e9c465'; g.beginPath(); g.ellipse(12, 0, 9, 5, 0, 0, 7); g.fill(); } g.fillStyle = '#c23a2c'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore(); };
    for (let i = 0; i < 10; i++) { dot(55 + i * (s - 110) / 9, s - 55); if (i < 9) { dot(55, i * (s - 110) / 9); dot(s - 55, i * (s - 110) / 9); } }
    for (let x = 0; x < s; x += 9) { g.fillStyle = x % 18 ? '#d79a2c' : '#f2cf74'; g.fillRect(x, s - 22, 8, 22); }
  });
  clothTex.wrapT = THREE.MirroredRepeatWrapping; clothTex.anisotropy = 4;
  const clothGeo = (() => { // hangs over the back like a saddle cloth, in soft folds below
    const pts = []; for (let i = 0; i <= 8; i++) pts.push([0.93, 1.02 + i * 0.105]); for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI; pts.push([Math.cos(a) * 0.93, 1.9 + Math.sin(a) * 1.09]); } for (let i = 1; i <= 8; i++) pts.push([-0.93, 1.9 - i * 0.11]);
    const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = run[run.length - 1], NZ = 16, pos = [], uv = [], idx = [];
    pts.forEach(([x, y], i) => { for (let j = 0; j <= NZ; j++) { const u = j / NZ, z = -1.12 + u * 1.75, hang = Math.max(0, (1.75 - y) / 0.75), k = 1 - 0.05 * Math.pow(Math.abs(u * 2 - 1), 3); pos.push(x * k * (1 + hang * 0.035 * Math.sin(z * 11)), 1.9 + (y - 1.9) * (y > 1.9 ? k : 1), z); uv.push(u, run[i] / L * 2); if (i && j) { const n = i * (NZ + 1) + j, m = n - NZ - 1; idx.push(m - 1, n - 1, m, m, n - 1, n); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  // the howdah: a gilded seat with a cushioned floor and a domed canopy on four slender posts; and ropes and bells
  const y0 = 3.02, dome = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.64, 0.42, 0.8).translate(0, y0 + 1.42, -0.25);
  const gearGeo = mergeGeometries([
    box(1.16, 0.09, 1.42, 0, y0, -0.25, '#7d4a22'), box(1.2, 0.04, 1.46, 0, y0 + 0.06, -0.25, GOLD), ball(0, y0 + 0.1, -0.25, 0.5, 0.13, 0.62, '#b8322e', 12, 6),
    ...[-1, 1].flatMap((s) => [box(0.05, 0.3, 1.4, s * 0.56, y0 + 0.24, -0.25, RED), box(0.07, 0.045, 1.44, s * 0.56, y0 + 0.41, -0.25, GOLD), box(0.07, 0.03, 1.44, s * 0.56, y0 + 0.13, -0.25, GOLD), box(1.12, 0.3 + (s < 0 ? 0.14 : -0.1), 0.05, 0, y0 + 0.24 + (s < 0 ? 0.07 : -0.05), -0.25 + s * 0.69, RED), box(1.16, 0.045, 0.07, 0, y0 + (s < 0 ? 0.55 : 0.36), -0.25 + s * 0.69, GOLD),
      ...[0, 1, 2, 3, 4].map((i) => ball(s * 0.595, y0 + 0.27, -0.77 + i * 0.26, 0.015, 0.075, 0.075, GOLD, 8, 6)),
      ...[-1, 1].map((e) => tube([[s * 0.53, y0 + 0.05, -0.25 + e * 0.66, 0.028, 0.028, GOLD], [s * 0.53, y0 + 0.75, -0.25 + e * 0.66, 0.02, 0.02, GOLD], [s * 0.53, y0 + 1.44, -0.25 + e * 0.66, 0.028, 0.028, GOLD]], 7))]),
    solid(dome, '#a9252a'), solid(new THREE.TorusGeometry(1, 0.035, 6, 28).rotateX(Math.PI / 2).scale(0.65, 1.2, 0.81).translate(0, y0 + 1.42, -0.25), GOLD),
    ...Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832; return ball(Math.cos(a) * 0.65, y0 + 1.33, -0.25 + Math.sin(a) * 0.81, 0.026, 0.07, 0.026, i % 2 ? GOLD : IVORY, 5, 4); }),
    ...[0, 1, 2, 3].map((i) => solid(new THREE.TorusGeometry(1, 0.016, 4, 20, Math.PI).rotateY(i * Math.PI / 4).scale(0.645, 0.425, 0.805).translate(0, y0 + 1.42, -0.25), GOLD)),
    ball(0, y0 + 1.88, -0.25, 0.07, 0.07, 0.07, GOLD), ball(0, y0 + 1.99, -0.25, 0.04, 0.06, 0.04, GOLD), tube([[0, y0 + 2.02, -0.25, 0.02, 0.02, GOLD], [0, y0 + 2.2, -0.25, 0.003, 0.003, GOLD]], 6),
    // a collar of gold with a bell on each side
    solid(new THREE.TorusGeometry(1, 0.04, 6, 26).scale(0.62, 0.75, 1.3).rotateX(-0.12).translate(0, 2.08, 1.08), GOLD), ...[-0.9, -0.45, 0, 0.45, 0.9].map((a) => ball(Math.sin(a) * 0.62, 2.08 - Math.cos(a) * 0.79, 1.18, 0.06, 0.085, 0.06, GOLD, 8, 6)),
  ]);
  // the cloth over the forehead, coming to a point between the eyes
  const browGeo = (() => {
    const N = 10, pos = [], col = [], idx = [], c = new THREE.Color(), v = new THREE.Vector3();
    const surf = (x, y) => { let z = 0; for (const [cx, cy, cz, a, b, d] of [[0, 0.02, 0.3, 0.43, 0.52, 0.5], [0.17, 0.34, 0.26, 0.27, 0.29, 0.3], [-0.17, 0.34, 0.26, 0.27, 0.29, 0.3], [0, -0.12, 0.56, 0.31, 0.36, 0.3]]) { const k = 1 - ((x - cx) / a) ** 2 - ((y - cy) / b) ** 2; if (k > 0) z = Math.max(z, cz + d * Math.sqrt(k)); } return z; };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const t = i / N, w = 0.36 * Math.pow(1 - t, 0.8) + 0.012, e = j / N * 2 - 1, x = e * w, y = 0.5 - t * 0.62; v.set(x, y, surf(x, y) + 0.03); pos.push(v.x, v.y, v.z); const edge = Math.max(Math.abs(e), i === 0 ? 0 : 0) > 0.78 || t > 0.93; c.set(edge ? GOLD : (i + j) % 4 === 0 && (i - j + 20) % 4 === 0 ? '#f0cf78' : '#8f1a20'); col.push(c.r, c.g, c.b); if (i && j) { const n = i * (N + 1) + j, m = n - N - 1; idx.push(m - 1, n - 1, m, m, n - 1, n); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, emissive: '#1b1613' }), gear = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide, emissive: '#1a0e06' }), cloth = new THREE.MeshStandardMaterial({ map: clothTex, roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: clothTex, emissiveIntensity: 0.1 });
  // thick, dry skin: a net of fine creases, deeper folds running round the legs and trunk, and pale dust along the back
  hide(skin, 'elephant hide', `float eh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    float en(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(eh(i), eh(i + vec3(1, 0, 0)), f.x), mix(eh(i + vec3(0, 1, 0)), eh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(eh(i + vec3(0, 0, 1)), eh(i + vec3(1, 0, 1)), f.x), mix(eh(i + vec3(0, 1, 1)), eh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float crease(float n){ return 1.0 - smoothstep(0.0, 0.16, abs(n - 0.5)); }`, `
    float bare = (1.0 - smoothstep(0.3, 0.45, vColor.r)) * smoothstep(0.02, 0.05, vColor.r), away = length(vViewPosition), near = 1.0 - smoothstep(6.0, 16.0, away);
    if (bare > 0.0) {
      // turned and bent, so the creases never line up with the grid they are made from
      vec3 w = vRest.xyz, q = mat3(0.80, 0.36, -0.48, -0.60, 0.48, -0.64, 0.0, 0.80, 0.60) * w; q += 0.055 * sin(q.yzx * 9.0 + 1.7 * sin(q.zxy * 5.0)) + 20.0;
      float limb = vRest.w, broad = en(q * 2.3), folds = crease(en(q * 5.0)) * 0.55;
      if (limb > 0.0) { w += 0.03 * sin(w.zxy * 13.0) + 20.0; folds = mix(folds, crease(en(w * vec3(3.5, 18.0, 3.5))) * 0.8, limb); }
      float net = near > 0.0 ? crease(en(q * 24.0)) * 0.6 + crease(en(q * 47.0 + 9.0)) * 0.4 : 0.35;
      H = -(folds * 0.006 + net * 0.003 * near) * bare * (1.0 - smoothstep(14.0, 30.0, away));
      diffuseColor.rgb *= 1.0 + bare * ((broad - 0.5) * 0.34 + 0.15 - folds * 0.27 - net * 0.24);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.27, 0.19), bare * 0.3 * smoothstep(0.45, 0.8, broad) * (1.0 - limb));
    }`);
  // the legs and the trunk crease across; the body and head every way
  for (const [g, legs] of [[skinGeo, true], [headGeo, false], [earGeo, false]]) { rest(g); if (legs) { const a = g.attributes.aRest; for (let i = 0; i < a.count; i++) a.setW(i, 1 - smooth(a.getY(i), 1.1, 1.6)); } }
  const NR = 18, NS = 12, hitGeo = new THREE.BoxGeometry(2, 3.6, 4.6).translate(0, 2, 0.4);
  const herd = places.map(({ x, y, z, yaw }, i) => {
    const g = new THREE.Group(), head = new THREE.Group(); head.position.set(0, 2.36, 1.42);
    const ears = [-1, 1].map((s) => { const e = new THREE.Mesh(earGeo, skin); e.position.set(s * 0.38, 0.16, 0.16); e.scale.set(s, 1, 1); head.add(e); return e; });
    const tg = new THREE.BufferGeometry(), tp = new Float32Array((NR + 1) * NS * 3), tc = new Float32Array(tp.length), idx = [], c = new THREE.Color(), pink = new THREE.Color(PINK);
    for (let r = 0; r <= NR; r++) for (let s = 0; s < NS; s++) { c.set(SKIN).lerp(pink, smooth(r / NR, 0.35, 1) * 0.45).multiplyScalar(r % 2 ? 0.86 : 1.04); tc.set([c.r, c.g, c.b], (r * NS + s) * 3); if (r) { const a = (r - 1) * NS + s, b = (r - 1) * NS + (s + 1) % NS; idx.push(a, b, a + NS, b, b + NS, a + NS); } }
    tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.setIndex(idx);
    tg.setAttribute('aRest', new THREE.BufferAttribute(new Float32Array(Array.from({ length: (NR + 1) * NS }, (_, j) => { const b = j % NS / NS * 6.2832, d = Math.floor(j / NS) / NR; return [Math.cos(b) * 0.2, d * 2, Math.sin(b) * 0.2, 1]; }).flat()), 4));
    const trunk = new THREE.Mesh(tg, skin); trunk.frustumCulled = false; head.add(new THREE.Mesh(headGeo, skin), new THREE.Mesh(browGeo, gear), trunk);
    const hit = new THREE.Mesh(hitGeo, skin); hit.visible = false; hit.userData.what = () => 'elephant';
    g.add(new THREE.Mesh(skinGeo, skin), new THREE.Mesh(clothGeo, cloth), new THREE.Mesh(gearGeo, gear), head, hit);
    g.traverse((o) => { if (o.isMesh && o !== hit) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(x, y, z); g.rotation.y = yaw; g.scale.setScalar(1.08); scene.add(g);
    return { g, head, ears, trunk, tp, hit, ph: i * 2.3 + 0.4, up: 0, want: 0 };
  });
  const pose = (e, t) => {
    const u = smooth(e.up, 0, 1), sway = Math.sin(t * 0.7 + e.ph) * (1 - u), p = e.tp; let x = 0, y = -0.1, z = 0.72, k = 0;
    for (let r = 0; r <= NR; r++) {
      const q = r / NR, low_ = -1.02 - 0.62 * smooth(q, 0, 0.35) + (1.5 + 0.35 * Math.sin(t * 0.9 + e.ph)) * Math.pow(q, 5) + 0.12 * Math.sin(t * 0.55 + e.ph) * q, high = -0.75 + 3.0 * smooth(q, 0.02, 0.62) - 0.9 * smooth(q, 0.62, 1), a = lerp(low_, high, u), side = sway * 0.22 * q;
      const dy = Math.sin(a), dz = Math.cos(a), rad = lerp(0.235, 0.068, Math.pow(q, 0.62)) * (r % 2 ? 0.975 : 1.02) * (r === NR ? 0.7 : 1);
      for (let s = 0; s < NS; s++, k++) { const b = s / NS * 6.2832, cx = Math.cos(b) * rad, cy = Math.sin(b) * rad; p[k * 3] = x + cx; p[k * 3 + 1] = y + dz * cy; p[k * 3 + 2] = z - dy * cy; }
      const len = 1.98 / NR; x += side * len; y += dy * len; z += dz * len;
    }
    const geo = e.trunk.geometry; geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    e.head.rotation.set(-0.2 * u + Math.sin(t * 0.6 + e.ph) * 0.03, Math.sin(t * 0.33 + e.ph * 2) * 0.13 * (1 - u), 0);
    const flap = Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + e.ph), 2) * (0.45 + 0.55 * smooth(Math.sin(t * 0.31 + e.ph), -0.2, 0.5));
    e.ears.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.set(0, s * (0.95 - 0.75 * flap - 0.5 * u), s * 0.06); });
  };
  herd.forEach((e) => pose(e, 0));
  return {
    hits: herd.map((e) => e.hit),
    greet(hit) { const e = herd.find((q) => q.hit === hit); if (!e || e.want > 0) return false; e.want = 3.6; return true; },
    update(dt, t, cam) {
      for (const e of herd) {
        const d = Math.hypot(cam.x - e.g.position.x, cam.z - e.g.position.z);
        if (e.want > 0) e.want -= dt; e.up = THREE.MathUtils.clamp(e.up + (e.want > 0 ? dt / 0.9 : -dt / 1.5), 0, 1);
        if (d < 60 && cam.y < 40 && e.g.visible) pose(e, t);
      }
    },
  };
}

// ---------- the royal canopy ----------
// An awning (shamiana) on gilded poles over a great flowered carpet on the terrace, with a low seat, fruit, a book
// and a ewer, as in paintings of emperors in their gardens. It looks south over the garden; visitors can sit down in it.
export function createCanopy(scene, place, { canvasTex, plant, lampMat, low }) {
  const GOLD = '#d9a336', RED = '#9a1c22', DEEP = '#17443f', CREAM = '#f3e3bd', JADE = '#e9efe2', W = 7.2, D = 5.2, CW = 7.8, CD = 5.8, H = 3.05;
  const paint = (g, color) => { const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = q.attributes.position.count; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return q; };
  const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const turned = (pts, x, y, z, c, n = 16) => paint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n).translate(x, y, z), c);
  const rosette = (g, x, y, k, petal, heart) => { g.save(); g.translate(x, y); g.scale(k, k); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = petal; g.beginPath(); g.ellipse(13, 0, 10, 5.4, 0, 0, 7); g.fill(); } g.fillStyle = heart; g.beginPath(); g.arc(0, 0, 6.5, 0, 7); g.fill(); g.restore(); };
  // a border of width w round the two outer sides of a quarter, with rosettes and leaves along it
  const border = (g, s, from, w, ground, a, b) => {
    g.fillStyle = ground; g.fillRect(from, from, s - from, w); g.fillRect(from, from, w, s - from);
    g.fillStyle = GOLD; for (const q of [from - 5, from + w]) { g.fillRect(q, q, s - q, 5); g.fillRect(q, q, 5, s - q); }
    const n = Math.round((s - from) / (w * 1.15)), step = (s - from - w / 2) / n, mid = from + w / 2;
    for (let i = 0; i <= n; i++) for (const flip of [0, 1]) {
      const q = mid + i * step, [x, y] = flip ? [mid, q] : [q, mid]; rosette(g, x, y, w / 58, i % 2 ? a : b, i % 2 ? RED : GOLD);
      if (i === n) continue; const [mx, my] = flip ? [mid, q + step / 2] : [q + step / 2, mid];
      g.save(); g.translate(mx, my); if (flip) g.rotate(Math.PI / 2); for (const m of [-1, 1]) { g.fillStyle = '#7fa35c'; g.beginPath(); g.ellipse(0, m * w * 0.17, w * 0.2, w * 0.08, m * 0.5, 0, 7); g.fill(); } g.restore();
    }
  };
  // a quarter of the great medallion in the middle, at the corner (s, s)
  const medallion = (g, s, R) => {
    const lobes = (r, fill, line) => { g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, q = r * (0.9 + 0.1 * Math.abs(Math.cos(a * 4))); g[i ? 'lineTo' : 'moveTo'](s + Math.cos(a) * q, s + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 6; g.stroke(); };
    lobes(R, DEEP, GOLD); lobes(R * 0.62, RED, GOLD); lobes(R * 0.3, CREAM, GOLD);
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; rosette(g, s + Math.cos(a) * R * 0.77, s + Math.sin(a) * R * 0.77, R / 330, i % 2 ? '#e9a59a' : CREAM, GOLD); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; rosette(g, s + Math.cos(a) * R * 0.45, s + Math.sin(a) * R * 0.45, R / 420, '#e6b64a', CREAM); }
    rosette(g, s, s, R / 130, '#c23a2c', GOLD);
  };
  const quarter = (size, draw) => { const t = canvasTex(size, (g, s) => { g.scale(s / 1024, s / 1024); draw(g, 1024); }, 2); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.offset.y = 1; t.anisotropy = 8; return t; }; // (canvases run downwards: half a turn on puts the borders outside and the medallion in the middle)
  const Q = low ? 512 : 1024;
  // the carpet: a lattice of flowering plants on crimson, as in the carpets woven at Lahore
  const carpetTex = quarter(1024, (g, s) => {
    g.fillStyle = '#7d1720'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { // drawn in real proportions: the quarter is wider than it is deep
      const x = 300 + i * 175 + (j % 2 ? 88 : 0), y = 372 + j * 142; if (Math.hypot(x - s, (y - s) * 0.72) < 330) continue;
      g.save(); g.translate(x, y - 62); g.scale(1.05, -1.05 * W / D); plant(g, (i + j * 2) % 4); g.restore(); // growing away from you as you come up to it
    }
    g.save(); g.translate(s, s); g.scale(1, W / D); g.translate(-s, -s); medallion(g, s, 300); g.restore();
    g.fillStyle = '#5b1018'; g.fillRect(0, 0, s, 26); g.fillRect(0, 0, 26, s);
    border(g, s, 30, 44, CREAM, '#b0342c', '#2d5a52'); border(g, s, 82, 118, DEEP, '#e08d7c', '#efd9a4'); border(g, s, 208, 34, RED, CREAM, '#e6b64a');
    // the weave: fine rows across the whole carpet
    g.fillStyle = 'rgba(20,6,4,0.10)'; for (let y = 0; y < s; y += 5) g.fillRect(0, y, s, 2); g.fillStyle = 'rgba(255,240,210,0.05)'; for (let x = 0; x < s; x += 5) g.fillRect(x, 0, 2, s);
  });
  const clothTex = quarter(Q, (g, s) => {
    g.fillStyle = '#a3222a'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) rosette(g, 200 + i * 118 + (j % 2) * 59, 210 + j * 118, 1.25, '#e6b64a', CREAM);
    medallion(g, s, 420); border(g, s, 24, 120, DEEP, '#e6b64a', '#e9a59a');
  });
  const uTime = { value: 0 }, cloth = (map, glow) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }); m.userData.day = glow; return m; };
  const breathe = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float e = (1.0 - pow(abs(position.x) / ${(CW / 2).toFixed(2)}, 4.0)) * (1.0 - pow(abs(position.z) / ${(CD / 2).toFixed(2)}, 4.0)), hang = clamp((${H.toFixed(2)} - position.y) * 2.0, 0.0, 1.0);
      transformed.y += 0.035 * max(e, 0.0) * sin(uTime * 1.1 + position.x * 0.9 + position.z * 0.6);
      transformed.z += hang * 0.05 * sin(uTime * 1.7 + position.x * 1.6); transformed.x += hang * 0.03 * sin(uTime * 1.4 + position.z * 1.9); }`); }; return m; };
  const carpetMat = cloth(carpetTex, 0.12), canopyMat = breathe(cloth(clothTex, 0.3)), trimMat = breathe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: '#3a1008', emissiveIntensity: 0.6 }));
  const things = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.06, emissive: '#ffffff', emissiveIntensity: 0.16 }); things.userData.day = 0.16;
  things.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); }; // each thing glows a little in its own colour
  const g = new THREE.Group(); g.position.set(place.x, place.y, place.z);
  const add = (geo, mat, what, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.userData.what = () => what; g.add(m); return m; };
  const flat = new THREE.BoxGeometry(W, 0.03, D).translate(0, 0.015, 0), carpet = add(flat, carpetMat, 'carpet', false);
  // the awning, drawn up a little in the middle, with a scalloped fringe hanging round it
  const top = new THREE.PlaneGeometry(CW, CD, 24, 18).rotateX(-Math.PI / 2), tp = top.attributes.position, lift = (x, z) => { const a = 1 - Math.pow(Math.abs(x) / (CW / 2), 2), b = 1 - Math.pow(Math.abs(z) / (CD / 2), 2); return H - 0.1 * (Math.abs(x) >= CW / 2 - 1e-3 ? b : Math.abs(z) >= CD / 2 - 1e-3 ? a : 0) + 0.42 * a * b - 0.1 * (a + b - 2 * a * b) * (Math.abs(x) < CW / 2 - 1e-3 && Math.abs(z) < CD / 2 - 1e-3 ? 1 : 0); };
  for (let i = 0; i < tp.count; i++) tp.setY(i, lift(tp.getX(i), tp.getZ(i))); top.computeVertexNormals();
  const canopy = add(top, canopyMat, 'canopy');
  const fringe = (() => {
    const pos = [], col = [], c = new THREE.Color(), quad = (a, b, d, e, k) => { c.set(k); for (const q of [a, b, d, b, e, d]) { pos.push(...q); col.push(c.r, c.g, c.b); } };
    for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [-1, -1, 1, -1], [-1, -1, -1, 1], [1, -1, 1, 1]]) {
      const len = ax === bx ? CD : CW, n = Math.round(len / 0.42), S = 8;
      for (let i = 0; i < n * S; i++) {
        const p = [i, i + 1].map((k) => { const t = k / (n * S), x = (ax + (bx - ax) * t) * CW / 2, z = (az + (bz - az) * t) * CD / 2, y = lift(x, z), u = (k / S) % 1; return { x, z, y, h: 0.2 + 0.13 * Math.pow(Math.abs(Math.sin(Math.PI * (k === i + 1 && u === 0 ? 1 : u))), 0.6) }; });
        const row = (f0, f1, k) => quad(...[[p[0], f0], [p[1], f0], [p[0], f1], [p[1], f1]].map(([q, f]) => [q.x, q.y - f(q), q.z]), k);
        row(() => -0.01, () => 0.04, GOLD); row(() => 0.04, (q) => q.h - 0.035, Math.floor(i / S) % 2 ? DEEP : '#a3222a'); row((q) => q.h - 0.035, (q) => q.h, GOLD);
      }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); return q; })();
  add(fringe, trimMat, 'canopy');
  // poles with turned bases and finials, and ropes out to pegs
  const poles = [], rope = (a, b) => { const v = new THREE.Vector3().subVectors(b, a), q = new THREE.CylinderGeometry(0.012, 0.012, v.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); return paint(q.translate(m.x, m.y, m.z), '#d8c7a0'); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * CW / 2, z = sz * CD / 2;
    poles.push(turned([[0, 0], [0.17, 0], [0.17, 0.05], [0.09, 0.12], [0.12, 0.2], [0.055, 0.3], [0.045, 0.6], [0.07, 0.66], [0.045, 0.72], [0.04, H - 0.4], [0.065, H - 0.33], [0.04, H - 0.26], [0.04, H], [0.075, H + 0.05], [0.09, H + 0.13], [0.05, H + 0.2], [0.02, H + 0.25], [0.028, H + 0.29], [0, H + 0.42]], x, 0, z, GOLD, 12), box(0.05, H - 1.15, 0.05, x, 0.75 + (H - 1.15) / 2, z, RED));
    const foot = new THREE.Vector3(x + sx * 1.15, 0.05, z + sz * 0.95); poles.push(rope(new THREE.Vector3(x, H, z), foot), turned([[0, 0], [0.09, 0], [0.1, 0.06], [0.05, 0.12], [0, 0.16]], foot.x, 0, foot.z, '#efe6d6', 10));
  }
  add(mergeGeometries(poles), things, 'canopy');
  // the seat: a low gilded platform with a railing behind, a mattress and bolsters
  // silks for the seat, four in one picture: crimson, green, saffron, and white for the mattress, each with flowering sprigs
  const silkTex = canvasTex(1024, (g, S) => {
    const s = S / 2; [['#8f1b24', GOLD, 0, 0], ['#1f5148', GOLD, 1, 0], ['#c0832a', '#8f1b24', 0, 1], ['#efe3ca', '#8f1b24', 1, 1]].forEach(([ground, trim, cx, cy], k) => {
      g.save(); g.beginPath(); g.rect(cx * s, cy * s, s, s); g.clip(); g.translate(cx * s, cy * s); g.fillStyle = ground; g.fillRect(0, 0, s, s);
      if (k < 3) { // a bolster: u runs round it, v from end to end, with the ends gathered in pleats
        for (let j = 0; j < 5; j++) for (let i = -1; i < 6; i++) { const x = (i + (j % 2) / 2 + 0.25) * s / 5, y = 128 + j * 64; g.save(); g.translate(x, y); g.scale(0.62, 0.62); rosette(g, 0, 0, 1, k === 2 ? '#f3e3bd' : '#e6b64a', k === 2 ? RED : CREAM); g.fillStyle = k === 1 ? '#8fb573' : '#55793f'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 30, 20, 13, 5, m * 0.7, 0, 7); g.fill(); } g.restore(); }
        for (const y of [72, s - 92]) { g.fillStyle = trim; g.fillRect(0, y, s, 20); g.fillStyle = ground; for (let x = 8; x < s; x += 32) { g.beginPath(); g.ellipse(x + 8, y + 10, 9, 5, 0, 0, 7); g.fill(); } }
        for (const [y0, y1] of [[0, 62], [s - 62, s]]) for (let i = 0; i < 24; i++) { const x = i * s / 24, w = s / 24, q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, 'rgba(20,4,0,.5)'); q.addColorStop(0.45, 'rgba(255,235,190,.16)'); q.addColorStop(1, 'rgba(20,4,0,.5)'); g.fillStyle = q; g.fillRect(x, y0, w, y1 - y0); }
      } else { // the mattress: quilted in diamonds, a sprig in each, and a border
        const w = s / 10, h = s / 5;
        for (let j = -1; j < 6; j++) for (let i = -1; i < 11; i++) for (const o of [0, 0.5]) { const x = (i + o) * w, y = (j + o) * h; g.save(); g.translate(x, y); g.scale(w / 2, h / 2); const f = g.createRadialGradient(0, 0, 0.1, 0, 0, 1); f.addColorStop(0, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(90,60,30,.2)'); g.fillStyle = f; g.beginPath(); g.moveTo(0, -1); g.lineTo(1, 0); g.lineTo(0, 1); g.lineTo(-1, 0); g.fill(); g.restore(); g.save(); g.translate(x, y); g.scale(0.36, 0.8); rosette(g, 0, 0, 1, o ? '#b8434a' : '#3d6f63', GOLD); g.restore(); }
        g.fillStyle = trim; g.fillRect(0, 0, s, 46); g.fillRect(0, s - 46, s, 46); g.fillRect(0, 0, 22, s); g.fillRect(s - 22, 0, 22, s); g.fillStyle = GOLD; g.fillRect(22, 46, s - 44, 7); g.fillRect(22, s - 53, s - 44, 7); g.fillRect(22, 46, 4, s - 92); g.fillRect(s - 26, 46, 4, s - 92);
      }
      g.fillStyle = 'rgba(20,6,4,.07)'; for (let y = 0; y < s; y += 4) g.fillRect(0, y, s, 1.5); g.restore(); // the weave
    }); });
  silkTex.anisotropy = 8; const silkMat = cloth(silkTex, 0.14);
  const into = (q, k) => { const uv = q.attributes.uv, cx = k % 2, cy = k >> 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + 0.008 + uv.getX(i) * 0.984) / 2, 1 - (cy + 0.008 + (1 - uv.getY(i)) * 0.984) / 2); return q; }, silks = [];
  // a round bolster, full in the middle, its ends gathered to a gold knot, settled a little under its own weight
  const bolster = (x, y, z, r, len, k, turn = 0) => {
    const L = len / 2 + r * 0.75, P = [[0.02, 0], [0.3, 0.03], [0.62, 0.02], [0.86, 0.06], [0.97, 0.16]], prof = [...P.map(([a, b]) => [a * r, -L + b * r * 1.6]), ...[-0.6, -0.3, 0, 0.3, 0.6].map((t) => [r * (1.04 - 0.05 * t * t), t * L]), ...P.slice().reverse().map(([a, b]) => [a * r, L - b * r * 1.6])];
    const q = new THREE.LatheGeometry(prof.map((e) => new THREE.Vector2(...e)), low ? 24 : 36), p = q.attributes.position, uv = q.attributes.uv, span = [0, 0.04, 0.08, 0.11, 0.14, 0.27, 0.385, 0.5, 0.615, 0.73, 0.86, 0.89, 0.92, 0.96, 1];
    for (let i = 0; i < p.count; i++) { const j = i % prof.length, end = j < 4 || j > prof.length - 5 ? 1 : 0, a = uv.getX(i) * Math.PI * 2, f = 1 + end * 0.035 * Math.cos(a * 12); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); uv.setY(i, span[j]); }
    q.rotateZ(Math.PI / 2); for (let i = 0; i < p.count; i++) if (p.getY(i) < -r * 0.72) p.setY(i, -r * 0.72 + (p.getY(i) + r * 0.72) * 0.35);
    q.computeVertexNormals(); { const n = q.attributes.normal, m = prof.length, e = p.count - m; for (let j = 0; j < m; j++) { const v = new THREE.Vector3(n.getX(j) + n.getX(e + j), n.getY(j) + n.getY(e + j), n.getZ(j) + n.getZ(e + j)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(e + j, v.x, v.y, v.z); } } // no seam along it
    silks.push(into(q, k).rotateY(turn).translate(x, y, z));
    return mergeGeometries([-1, 1].flatMap((s) => [ball(s * (L + 0.012), 0, 0, 0.03, 0.04, 0.04, GOLD, 10, 7), paint(new THREE.ConeGeometry(0.032, 0.11, 9).translate(s * (L + 0.03), -0.075, 0), GOLD)])).rotateY(turn).translate(x, y, z);
  };
  // the mattress: soft at the edges and a little fuller in the middle
  const mattress = (() => { const w = 2.5, h = 0.15, d = 1.14, q = new THREE.BoxGeometry(w, h, d, 24, 4, 14), p = q.attributes.position, uv = q.attributes.uv, R = 0.06;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ix = THREE.MathUtils.clamp(x, -w / 2 + R, w / 2 - R), iy = THREE.MathUtils.clamp(y, -h / 2 + R, h / 2 - R), iz = THREE.MathUtils.clamp(z, -d / 2 + R, d / 2 - R), v = new THREE.Vector3(x - ix, y - iy, z - iz); uv.setXY(i, x / w + 0.5, THREE.MathUtils.clamp(0.5 - z / d, 0, 1)); if (v.length() > R) v.setLength(R); x = ix + v.x; y = iy + v.y; z = iz + v.z; if (y > 0) y += 0.022 * (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2) ; p.setXYZ(i, x, y, z); }
    const n = q.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i) - THREE.MathUtils.clamp(p.getX(i), -w / 2 + R, w / 2 - R), p.getY(i) - THREE.MathUtils.clamp(p.getY(i), -h / 2 + R, h / 2 - R), p.getZ(i) - THREE.MathUtils.clamp(p.getZ(i), -d / 2 + R, d / 2 - R)); if (v.lengthSq() > 1e-8) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
    return into(q, 3).translate(0, 0.355, 0); })();
  const backing = into(new THREE.BoxGeometry(2.6, 0.36, 0.03), 0).translate(0, 0.52, -0.62);
  const seat = [box(2.7, 0.2, 1.3, 0, 0.16, 0, GOLD), box(2.62, 0.1, 1.31, 0, 0.16, 0, RED), box(2.76, 0.04, 1.36, 0, 0.27, 0, GOLD), 
    ...Array.from({ length: 11 }, (_, i) => ball(-1.2 + i * 0.24, 0.16, 0.66, 0.07, 0.035, 0.02, CREAM, 8, 5)), ...[-1, 1].flatMap((s) => [-1, 1].map((e) => turned([[0, 0], [0.09, 0], [0.06, 0.05], [0.1, 0.1]], s * 1.25, 0, e * 0.56, GOLD, 10))),
    box(2.7, 0.05, 0.05, 0, 0.92, -0.62, GOLD), box(2.6, 0.04, 0.04, 0, 0.7, -0.62, GOLD), ...Array.from({ length: 15 }, (_, i) => turned([[0.012, 0.7], [0.022, 0.73], [0.012, 0.76], [0.026, 0.81], [0.012, 0.86], [0.02, 0.89], [0.012, 0.92]], -1.19 + i * 0.17, 0, -0.62, GOLD, 8)), ...[-1, 1].map((s) => turned([[0, 0.3], [0.05, 0.3], [0.04, 0.9], [0.07, 0.96], [0.04, 1.03], [0, 1.12]], s * 1.33, 0, -0.62, GOLD, 10)),
    bolster(0, 0.58, -0.36, 0.2, 1.3, 0), bolster(-0.98, 0.52, 0.08, 0.13, 0.42, 1, 1.5), bolster(0.98, 0.52, 0.08, 0.13, 0.42, 1, -1.5)];
  add(mergeGeometries(seat).translate(0, 0.03, -1.6), things, 'carpet');
  const onSeat = silks.splice(0);
  add(mergeGeometries([bolster(-2.75, 0.24, -0.5, 0.2, 0.8, 2, 1.35), bolster(2.75, 0.24, -0.5, 0.2, 0.8, 2, -1.35)]), things, 'carpet');
  add(mergeGeometries([mergeGeometries([mattress, backing, ...onSeat]).translate(0, 0.03, -1.6), ...silks]), silkMat, 'carpet');
  // fruit on a gilt tray: a cut melon, pomegranates, oranges and grapes
  const tray = (r, h) => [[0, h], [r * 0.9, h], [r, h + 0.05], [r * 1.02, h + 0.045], [r * 0.93, h - 0.02], [r * 0.3, h - 0.03], [r * 0.24, 0.03], [r * 0.5, 0], [0, 0]];
  const melon = (() => { const q = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 1.5).toNonIndexed(); q.scale(0.15, 0.13, 0.15); return [paint(q, '#c9a94e'), ...[[0, 0], [1.5 * Math.PI, 0]].map(([a]) => paint(new THREE.CircleGeometry(1, 20, -Math.PI / 2, Math.PI).scale(0.15, 0.13, 1).rotateY(a ? Math.PI - a : Math.PI), '#f0c27a')), ball(0, 0, 0, 0.05, 0.06, 0.05, '#e58f3f', 8, 6)]; })();
  const fruit = [turned(tray(0.4, 0.13), 0, 0, 0, GOLD, 28), mergeGeometries(melon).rotateY(-1.1).translate(-0.12, 0.27, -0.09), ball(0.17, 0.225, -0.14, 0.085, 0.082, 0.085, '#a8202a', 12, 9), ball(0.24, 0.215, 0.05, 0.078, 0.075, 0.078, '#b52c30', 12, 9), ball(0.09, 0.21, 0.2, 0.07, 0.068, 0.07, '#e8871e', 12, 9), ball(-0.05, 0.205, 0.24, 0.066, 0.064, 0.066, '#f09a2c', 12, 9),
    ...[[0.17, 0.31, -0.14], [0.24, 0.295, 0.05]].map(([x, y, z]) => turned([[0.012, 0], [0.02, 0.012], [0.032, 0.035]], x, y - 0.01, z, '#8c1a22', 7)),
    ...Array.from({ length: low ? 16 : 26 }, (_, i) => { const a = i * 2.4, q = Math.sqrt(i / 26); return ball(-0.2 + Math.cos(a) * 0.1 * q * 1.4, 0.2 + 0.055 * (1 - q) + (i % 3) * 0.012, 0.13 + Math.sin(a) * 0.09 * q, 0.026, 0.028, 0.026, i % 4 ? '#5a2350' : '#743066', 7, 5); })];
  const at = (geos, x, z, k = 1, turn = 0) => mergeGeometries(geos).scale(k, k, k).rotateY(turn).translate(x, 0.03, z);
  add(at(fruit, -1.15, 1.45, 1.15), things, 'fruit');
  // a gilded ewer and cups; one cup is of white jade
  const cup = (x, z, c) => turned([[0, 0], [0.028, 0], [0.024, 0.012], [0.05, 0.04], [0.058, 0.075], [0.053, 0.075], [0.045, 0.045], [0, 0.03]], x, 0.14, z, c, 16);
  const ewer = [turned(tray(0.36, 0.12), 0, 0, 0, '#c8cfc9', 26), turned([[0, 0], [0.065, 0], [0.055, 0.03], [0.03, 0.05], [0.09, 0.11], [0.12, 0.18], [0.1, 0.25], [0.045, 0.32], [0.028, 0.4], [0.026, 0.52], [0.045, 0.56], [0.05, 0.58], [0.03, 0.6], [0.03, 0.62], [0.012, 0.66], [0, 0.7]], -0.07, 0.13, -0.05, GOLD, 20),
    paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.03, 0.3, -0.05], [0.12, 0.33, -0.05], [0.14, 0.47, -0.05], [0.18, 0.58, -0.05]].map((q) => new THREE.Vector3(...q))), 12, 0.013, 7), GOLD), paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.17, 0.33, -0.05], [-0.25, 0.42, -0.05], [-0.22, 0.58, -0.05], [-0.1, 0.62, -0.05]].map((q) => new THREE.Vector3(...q))), 12, 0.012, 7), GOLD),
    ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.2832; return ball(-0.07 + Math.cos(a) * 0.115, 0.31, -0.05 + Math.sin(a) * 0.115, 0.015, 0.03, 0.015, i % 2 ? RED : DEEP, 6, 5); }), cup(0.15, 0.14, JADE), cup(-0.03, 0.22, GOLD), cup(0.24, -0.02, GOLD)];
  add(at(ewer, 1.75, 0.95, 1.15, 0.5), things, 'ewer');
  // an open book on a folding stand, with a garden painted across its pages
  const pageTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#f4e8cb'; g.fillRect(0, 0, s, s);
    // left page: lines of writing in a gold frame, suggested and not spelt
    g.strokeStyle = GOLD; g.lineWidth = 6; g.strokeRect(34, 44, 188, 424); g.strokeStyle = '#1d3557'; g.lineWidth = 2; g.strokeRect(27, 37, 202, 438);
    g.fillStyle = '#1d3557'; g.fillRect(40, 50, 176, 62); rosette(g, 128, 81, 1.5, '#e6b64a', RED); rosette(g, 70, 81, 0.9, '#e9a59a', GOLD); rosette(g, 186, 81, 0.9, '#e9a59a', GOLD);
    g.strokeStyle = '#2c2018'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = 206; const y = 146 + i * 36; g.lineWidth = 3.4; while (x > 56) { const w = 10 + ((x * 7 + i * 13) % 17); g.beginPath(); g.moveTo(x, y - 5 - (x % 5)); g.quadraticCurveTo(x - w * 0.5, y + 9, x - w, y - 1); g.stroke(); if (((x + i) | 0) % 3 === 0) { g.fillStyle = '#2c2018'; g.beginPath(); g.arc(x - w / 2, y + 11, 2, 0, 7); g.fill(); } x -= w + 7; } }
    // right page: a walled garden with its four channels
    g.fillStyle = '#d9b463'; g.fillRect(286, 38, 198, 436); g.fillStyle = '#e8c58a'; g.fillRect(292, 44, 186, 424); g.fillStyle = '#a9c0c4'; g.fillRect(292, 44, 186, 90);
    g.fillStyle = '#c9907a'; g.beginPath(); g.moveTo(292, 134); for (let i = 0; i <= 6; i++) g.lineTo(292 + i * 31, 96 + (i % 2) * 22); g.lineTo(478, 134); g.fill();
    g.fillStyle = '#a5402a'; g.fillRect(304, 160, 162, 262); g.fillStyle = '#6f9150'; g.fillRect(314, 170, 142, 242); g.fillStyle = CREAM; g.fillRect(374, 170, 22, 242); g.fillRect(314, 280, 142, 22); g.fillStyle = '#4f8f9c'; g.fillRect(380, 170, 10, 242); g.fillRect(314, 286, 142, 10); g.fillRect(371, 277, 28, 28);
    for (const [x, y] of [[332, 262], [358, 262], [412, 262], [438, 262], [332, 398], [358, 398], [412, 398], [438, 398]]) { g.save(); g.translate(x, y); g.scale(0.62, 0.8); plant(g, (x + y) % 4); g.restore(); }
    g.fillStyle = 'rgba(70,40,15,0.28)'; g.fillRect(250, 0, 12, s);
  });
  const pageMat = cloth(pageTex, 0.1), leaves = new THREE.PlaneGeometry(0.56, 0.4, 16, 1).rotateX(-Math.PI / 2), lp = leaves.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = Math.abs(lp.getX(i)) / 0.28; lp.setY(i, 0.055 * Math.sin(Math.min(1, x * 1.6) * Math.PI / 2) + 0.05 * x); } leaves.computeVertexNormals();
  const stand = (geo) => geo.rotateX(0.42).translate(0, 0.36, 0).rotateY(Math.PI + 0.12).scale(1.25, 1.25, 1.25).translate(0.62, 0.03, 1.55); // tilted towards the reader on the carpet
  add(stand(leaves), pageMat, 'book');
  add(mergeGeometries([stand(mergeGeometries([-1, 1].map((s) => box(0.3, 0.03, 0.43, 0, 0, 0, '#7a1f22').rotateZ(s * 0.17).translate(s * 0.15, 0.022, 0)))), stand(mergeGeometries([-1, 1].flatMap((s) => [box(0.34, 0.03, 0.34, 0, 0, 0, '#6b4021').rotateZ(s * 0.28).translate(s * 0.15, -0.03, 0), box(0.3, 0.03, 0.3, 0, 0, 0, '#6b4021').rotateZ(-s * 0.75).translate(s * 0.1, -0.13, 0)])))]), things, 'book');
  // carved marble weights hold the corners down
  add(mergeGeometries([-1, 1].flatMap((sx) => [-1, 1].map((sz) => turned([[0, 0], [0.13, 0], [0.13, 0.05], [0.1, 0.07], [0.12, 0.12], [0.09, 0.2], [0.03, 0.25], [0.035, 0.28], [0, 0.32]], sx * (W / 2 - 0.2), 0.03, sz * (D / 2 - 0.2), '#f3eee4', 8)))), things, 'carpet');
  // candles for the night
  const flames = [[-2.3, 1.75], [2.55, 1.75], [-1.75, -1.5], [1.75, -1.5]];
  add(mergeGeometries(flames.flatMap(([x, z]) => [turned([[0, 0], [0.12, 0], [0.11, 0.03], [0.03, 0.07], [0.025, 0.2], [0.05, 0.24], [0.022, 0.28], [0.025, 0.4], [0.07, 0.43], [0.07, 0.45], [0, 0.45]], x, 0.03, z, GOLD, 14), turned([[0, 0], [0.022, 0], [0.02, 0.18], [0, 0.185]], x, 0.47, z, '#f6ecd2', 8)])), things, 'canopy');
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(flames.flatMap(([x, z]) => [x, 0.62, z]), 3)); pg.setAttribute('aSize', new THREE.Float32BufferAttribute(flames.map(() => 1.5), 1));
  const lights = new THREE.Points(pg, lampMat); lights.renderOrder = 3; lights.visible = false; g.add(lights); scene.add(g);
  // little things are given a generous box to tap
  const hits = [['fruit', -1.15, 1.45, 0.95], ['ewer', 1.75, 0.95, 0.95], ['book', 0.62, 1.55, 0.8]].map(([what, x, z, s]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, what === 'ewer' ? 0.95 : 0.6, s).translate(x, 0.33, z)); m.visible = false; m.userData.what = () => what; g.add(m); return m; });
  return {
    group: g, hits: [...g.children.filter((o) => o.isMesh)],
    setNight(n) { lights.visible = n > 0.05; for (const [m, k] of [[carpetMat, 0.42], [canopyMat, 0.34], [things, 0.42], [silkMat, 0.42], [pageMat, 0.5]]) m.emissiveIntensity = lerp(m.userData.day, k, n); for (const m of [carpetMat, canopyMat, pageMat, silkMat, things]) m.emissive.setRGB(1, lerp(1, 0.72, n), lerp(1, 0.42, n)); },
    update(t) { uTime.value = t; },
  };
}

// ---------- a monsoon shower ----------
// Streaks of rain that travel with the camera, and little splashes on the ground. None falls inside the tomb's hall,
// in the gateway's passage or under the canopy.
export function createRain(scene, uTime, roofs, low) {
  const N = low ? 1500 : 2800, M = low ? 260 : 480, uWet = { value: 0 }, uFloor = { value: 0 }, uK = { value: 1 };
  const under = 'float under(vec3 p){ ' + roofs.map(([x, z, hx, hz, y]) => `if (abs(p.x - ${x.toFixed(2)}) < ${hx.toFixed(2)} && abs(p.z - ${z.toFixed(2)}) < ${hz.toFixed(2)} && p.y < ${y.toFixed(2)}) return 1.0;`).join(' ') + ' return 0.0; }';
  const cloud = (n) => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return new THREE.InstancedBufferAttribute(a, 4); };
  const make = (n, vertex, fragment) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', cloud(n)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uWet, uFloor, uK }, vertexShader: 'attribute vec4 aR; uniform float uTime, uWet, uFloor, uK; varying vec2 vQ; varying float vA;\n' + under + vertex, fragmentShader: 'varying vec2 vQ; varying float vA; ' + fragment }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 4; scene.add(m); return m;
  };
  const streaks = make(N, `void main(){
      vec3 box = vec3(22.0, 15.0, 22.0) * uK, p = aR.xyz * box; p.y -= uTime * (15.0 + 5.0 * aR.w) * uK; p.x += uTime * 1.6 * uK;
      p = mod(p - cameraPosition, box) - box * 0.5 + cameraPosition;
      vec3 fall = normalize(vec3(-0.09, 1.0, 0.0)), side = normalize(cross(fall, p - cameraPosition)); float d = distance(p, cameraPosition);
      vA = uWet * step(aR.w, uWet) * (1.0 - under(p)) * smoothstep(0.8, 2.5, d) * (1.0 - smoothstep(0.36, 0.5, d / box.x)) * 0.62; vQ = position.xy;
      p += side * position.x * max(0.008 * uK, d * 0.0017) + fall * position.y * (0.8 + 0.6 * aR.w) * uK;
      gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    'void main(){ gl_FragColor = vec4(vec3(0.80, 0.86, 0.92), vA * (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.25, vQ.y) * smoothstep(1.0, 0.6, vQ.y)); }');
  const splashes = make(M, `float h(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      float life = uTime * 2.6 + aR.w * 7.0, k = floor(life), f = fract(life); vec2 q = vec2(h(k * 1.7 + aR.x * 91.0), h(k * 2.3 + aR.y * 77.0)) * 16.0;
      q = mod(q - cameraPosition.xz, 16.0) - 8.0 + cameraPosition.xz; vec3 p = vec3(q.x, uFloor + 0.03, q.y);
      vA = uWet * (1.0 - under(p + vec3(0.0, 0.2, 0.0))) * (1.0 - f) * step(uK, 1.01) * 0.75; vQ = position.xy;
      vec3 side = normalize(vec3(p.z - cameraPosition.z, 0.0, cameraPosition.x - p.x)); p += side * position.x * (0.02 + 0.07 * f) + vec3(0.0, position.y * 0.10 * sin(3.1416 * min(1.0, f + 0.15)), 0.0);
      gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    'void main(){ float crown = smoothstep(0.35, 0.0, abs(abs(vQ.x) - 0.25 - vQ.y * 0.55)) * (1.0 - vQ.y); gl_FragColor = vec4(vec3(0.88, 0.92, 0.95), vA * crown); }');
  return { set(wet, cam, floor) { uWet.value = wet; uFloor.value = floor; uK.value = THREE.MathUtils.clamp(cam.y / 11, 1, 9); streaks.visible = splashes.visible = wet > 0.01; if (cam.y > 14) splashes.visible = false; } };
}
