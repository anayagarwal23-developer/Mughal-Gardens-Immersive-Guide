// The garden's surprises: peacocks that fan out their tails for a visitor, and fireworks over the tomb at night.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';

const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;

// ---------- peacocks ----------
// a solid made of rings along a line: each ring is [x, y, z, half width, half height, colour], facing along the line
function tube(rings, sides = 12) {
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
const ball = (x, y, z, rx, ry, rz, color, w = 8, h = 6) => {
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
  let awake = true;
  return {
    hits: birds.map((b) => b.hit), birds,
    // a tap on a bird: it fans its tail at once
    court(hit) { const b = birds.find((q) => q.hit === hit); if (b) { b.want = 1; b.shown = 0; b.rest = 0; b.asked = true; } },
    setAwake(on) { awake = on; for (const b of birds) { b.g.visible = on; b.hit.layers.set(on ? 0 : 5); } }, // peacocks fly up into the trees to sleep
    update(dt, t, cam) {
      if (!awake) return;
      for (const b of birds) {
        const p = b.g.position, dx = cam.x - p.x, dz = cam.z - p.z, d = Math.hypot(dx, dz), near = d < 15 && cam.y < 9;
        b.g.visible = d < 110 && cam.y < 70; if (!b.g.visible) continue;
        if (b.rest > 0) b.rest -= dt;
        if (near && !b.want && b.rest <= 0) { b.want = 1; b.shown = 0; }
        let head = 0, neckTurn = 0, moving = false;
        if (b.want) {
          // turns to face the visitor, tail up, shivering it now and then so the eyes shimmer
          b.shown += dt; turn(b, Math.atan2(dx, dz) + Math.sin(t * 0.35 + b.ph) * 0.28, dt * 1.1);
          b.open = Math.min(1, b.open + dt / 2.2); b.shiver = smooth(Math.sin(t * 0.9 + b.ph), 0.1, 0.6);
          if (b.shown > (b.asked ? 16 : 13) || (!near && !b.asked && b.shown > 5)) { b.want = 0; b.asked = false; b.rest = 11; b.wait = 2.5; }
          neckTurn = Math.sin(t * 0.7 + b.ph) * 0.35; head = -0.06;
        } else {
          b.open = Math.max(0, b.open - dt / 1.8);
          if (b.wait > 0) { b.wait -= dt; head = smooth(Math.sin(t * 0.8 + b.ph * 3), 0.25, 0.6) * (1.55 + 0.12 * Math.sin(t * 9)); neckTurn = Math.sin(t * 0.5 + b.ph) * 0.5 * (head > 0.2 ? 0 : 1); } // pecks about, looks round
          else if (b.open < 0.05) {
            const [tx, tz] = b.home[b.at], ex = tx - p.x, ez = tz - p.z, r = Math.hypot(ex, ez);
            if (r < 0.15) { b.at = (b.at + 1) % b.home.length; b.wait = 4 + (b.ph * 7 + t) % 5; }
            else if (turn(b, Math.atan2(ex, ez), dt * 1.8) < 0.9) { const s = Math.min(r, dt * 0.42); p.x += ex / r * s; p.z += ez / r * s; p.y = heightAt(p.x, p.z); b.stride += s * 11; moving = true; head = Math.sin(b.stride * 2) * 0.09; }
          }
        }
        b.neck.rotation.x += (head - b.neck.rotation.x) * Math.min(1, dt * 7); b.neck.rotation.y += (neckTurn - b.neck.rotation.y) * Math.min(1, dt * 3);
        b.legs.forEach((l, i) => { l.rotation.x += ((moving ? Math.sin(b.stride + i * Math.PI) * 0.5 : 0) - l.rotation.x) * Math.min(1, dt * 12); });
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
