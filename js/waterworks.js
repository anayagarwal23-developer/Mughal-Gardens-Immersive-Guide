// Where the garden's water comes from: bullocks outside the west wall draw it up with a rope, a roller and a great
// leather bucket, as Babur saw at Agra. An aqueduct carries it to the wall, and pipes under the paths to every fountain.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';
import { tube, ball } from './wonders.js';

const lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const X = -77, G0 = -0.4, TOP = 6, WELL = 7.2, CH = 4.6; // the lift's middle line, the ground, the top of its platform, the well, the channel
export const LIFT = { x0: -96, x1: -61, z0: -32, z1: 26 }; // trees are kept out of here
const pathY = (z) => TOP - 0.27 * Math.max(0, -1.5 - z); // the platform, and the long ramp the bullocks walk down

export function createWaterworks(scene, { mats, boxFrom, plant, canvasTex, beds, fountains, low }) {
  const all = new THREE.Group(); scene.add(all);
  const paint = (g, color) => { const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color), n = q.attributes.position.count; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return q; };
  const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const bar = (a, b, r, c, n = 8) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), v = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, v.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); p.add(q).multiplyScalar(0.5); return paint(g.translate(p.x, p.y, p.z), c); };
  const what = () => 'lift', add = (geo, mat, to = all, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.userData.what = what; to.add(m); return m; };
  const flat = (g) => (g.index ? g.toNonIndexed() : g);
  // ---- the masonry ----
  const metres = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); return g; };
  const side = new THREE.Shape(); side.moveTo(5.7, G0); side.lineTo(5.7, TOP); side.lineTo(-1.5, TOP); side.lineTo(-21, pathY(-21)); side.lineTo(-21, G0); side.closePath();
  // each long side is a face of arched bays, stepping down with the ramp, set in front of a solid core
  const archOn = (m, w, h, y0) => { const ys = y0 + h - w * 0.6, a = m - w / 2, b = m + w / 2, t = y0 + h, q = new THREE.Path(); q.moveTo(a, y0); q.lineTo(a, ys); q.bezierCurveTo(a, ys + (t - ys) * 0.55, m - w * 0.16, t - (t - ys) * 0.22, m, t); q.bezierCurveTo(m + w * 0.16, t - (t - ys) * 0.22, b, ys + (t - ys) * 0.55, b, ys); q.lineTo(b, y0); q.closePath(); return q; };
  const arches = [3.1, -0.9, -4.9, -8.9, -12.9].map((z) => [z, 2.7, Math.min(4.7, pathY(z - 1.35) - 0.85)]), across = (g, x) => g.rotateY(-Math.PI / 2).translate(x, 0, 0);
  const face = side.clone(); for (const [z, w, h] of arches) face.holes.push(archOn(z, w, h, G0 + 0.45));
  const ramp = across(metres(new THREE.ExtrudeGeometry(side, { depth: 3.6, bevelEnabled: false })), X + 1.8), faces = [X + 2.2, X - 1.8].map((x) => across(metres(new THREE.ExtrudeGeometry(face, { depth: 0.4, bevelEnabled: false, curveSegments: 8 })), x));
  const outline = [X + 2.24, X - 2.16].flatMap((x) => arches.map(([z, w, h]) => { const o = new THREE.Shape(archOn(z, w + 0.26, h + 0.27, G0 + 0.45).getPoints(10)); o.holes.push(archOn(z, w, h, G0 + 0.45)); return across(metres(new THREE.ExtrudeGeometry(o, { depth: 0.08, bevelEnabled: false, curveSegments: 10 })), x); }));
  // kerbs down both edges of the slope, with a marble course along the top of the walls
  const L = Math.hypot(19.5, 19.5 * 0.27), slope = Math.atan(0.27), along = (w, h, x, up, tile) => boxFrom(-w / 2, w / 2, 0, h, -L / 2, L / 2, tile).rotateX(-slope).translate(x, pathY(-11.25) + up, -11.25);
  const x0 = X + 2.2, x1 = -60, bays = 4, bw = (x1 - x0) / bays, wall = new THREE.Shape(); wall.moveTo(x0, G0); wall.lineTo(x1, G0); wall.lineTo(x1, TOP); wall.lineTo(x0, TOP); wall.closePath();
  for (let i = 0; i < bays; i++) { const a = x0 + i * bw + 0.5, b = a + bw - 1, m = (a + b) / 2, h = new THREE.Path(); h.moveTo(a, G0 + 0.01); h.lineTo(a, 3.4); h.bezierCurveTo(a, 4.4, m - 0.5, 4.9, m, 5.2); h.bezierCurveTo(m + 0.5, 4.9, b, 4.4, b, 3.4); h.lineTo(b, G0 + 0.01); h.closePath(); wall.holes.push(h); }
  const aqueduct = metres(new THREE.ExtrudeGeometry(wall, { depth: 1.3, bevelEnabled: false, curveSegments: 8 })).translate(0, 0, CH - 0.65);
  const sand = [ramp, ...faces, aqueduct, ...[-1, 1].map((k) => flat(along(0.32, 0.36, X + k * 2.04, -0.02))),
    flat(new THREE.CylinderGeometry(3.3, 3.45, 0.2, 40).translate(X, G0 + 0.1, WELL)), flat(new THREE.LatheGeometry([[1.78, 0.2], [1.78, 0.36], [1.68, 0.4], [1.68, 0.86], [1.36, 0.86], [1.36, 0]].map((q) => new THREE.Vector2(...q)), 32).translate(X, G0, WELL)), flat(boxFrom(x0, x1, TOP, TOP + 0.42, CH - 0.65, CH - 0.4)), flat(boxFrom(x0, x1, TOP, TOP + 0.42, CH + 0.4, CH + 0.65)),
    ...[[-1.9, 2.2, 3.5, 3.75], [-1.9, 2.2, 5.45, 5.7], [-1.9, -1.65, 3.75, 5.45], [1.95, 2.2, 3.75, CH - 0.4], [1.95, 2.2, CH + 0.4, 5.45]].map(([a, b, c, d]) => flat(boxFrom(X + a, X + b, TOP, TOP + 0.5, c, d))),
    flat(boxFrom(X - 2.2, X - 1.95, TOP, TOP + 0.35, -1.5, 3.5)), flat(boxFrom(X + 1.95, X + 2.2, TOP, TOP + 0.35, -1.5, 3.5))];
  add(mergeGeometries(sand.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv1'); return q; })), mats.sand);
  const well = [[1.33, 0.86], [1.76, 0.86], [1.79, 0.92], [1.76, 0.98], [1.36, 0.98], [1.33, 0.86]].map(([a, b]) => new THREE.Vector2(a, b));
  add(mergeGeometries([new THREE.LatheGeometry(well, 32).translate(X, G0, WELL), ...outline, ...[-1, 1].flatMap((k) => [along(0.42, 0.07, X + k * 2.05, 0.34, 2), boxFrom(X + k * 2.08 - 0.2, X + k * 2.08 + 0.2, TOP + 0.35, TOP + 0.42, -1.5, 3.5, 2), boxFrom(X + k * 2.22 - 0.05, X + k * 2.22 + 0.05, TOP - 0.18, TOP + 0.02, -1.5, 5.75, 2)]), boxFrom(X - 2.3, X + 2.3, TOP - 0.18, TOP + 0.02, 5.6, 5.78, 2), boxFrom(x0, x1, TOP + 0.42, TOP + 0.5, CH + 0.38, CH + 0.68, 2), boxFrom(x0, x1, TOP + 0.42, TOP + 0.5, CH - 0.68, CH - 0.38, 2), boxFrom(X - 1.95, X + 2.25, TOP + 0.5, TOP + 0.58, 3.45, 3.8, 2), boxFrom(X - 1.95, X + 2.25, TOP + 0.5, TOP + 0.58, 5.4, 5.75, 2)].map((g) => { const q = flat(g); q.deleteAttribute('uv1'); return q; })), mats.marble);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28).rotateX(-Math.PI / 2).translate(X, G0 + 0.23, WELL), new THREE.MeshBasicMaterial({ color: '#0d1c22' })); all.add(dark);
  // the ramp is topped with beaten earth, so the bullocks don't slip: hoof prints, dust and a little straw
  const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const trod = canvasTex(256, (g, s) => { const q = rng(77); g.fillStyle = '#a57b50'; g.fillRect(0, 0, s, s);
    const wrap = (x, y, d) => { for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.save(); g.translate(x + ox, y + oy); d(); g.restore(); } };
    for (let i = 0; i < 70; i++) { const R = 10 + q() * 34, c = q() < 0.5 ? 'rgba(206,168,118,.13)' : 'rgba(96,64,38,.13)'; wrap(q() * s, q() * s, () => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); }); }
    for (let i = 0; i < 46; i++) { const a = (q() - 0.5) * 0.7; wrap(q() * s, q() * s, () => { g.rotate(a); g.fillStyle = 'rgba(70,44,24,.42)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 2.6, 0, 2.1, 4.4, k * 0.16, 0, 7); g.fill(); } }); }
    for (let i = 0; i < 130; i++) { const a = q() * 7, l = 3 + q() * 7; wrap(q() * s, q() * s, () => { g.rotate(a); g.strokeStyle = 'rgba(222,190,120,.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); }); } });
  trod.wrapS = trod.wrapT = THREE.RepeatWrapping;
  const strip = (l, w, y, z, tilt) => { const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3.2, uv.getY(i) * l / 3.2); return g.rotateX(-tilt).translate(X, y, z); };
  add(mergeGeometries([strip(L, 3.8, pathY(-11.25) + 0.02, -11.25, slope), strip(5, 3.9, TOP + 0.02, 1, 0)]), new THREE.MeshLambertMaterial({ map: trod }), all, false);
  // the ground about the well: grazed grass, worn to earth where people and animals come and go, and wet by the well
  const GW = 44, GD = 60, GX = -80, GZ = -4, ground = canvasTex(low ? 512 : 1024, (g, s) => {
    const q = rng(913), px = (x) => (x - GX) / GW * s + s / 2, pz = (z) => (z - GZ) / GD * s + s / 2, u = s / GW, soft = (x, z, rx, rz, c, n = 5) => { for (let i = 0; i < n; i++) { const X1 = px(x + (q() - 0.5) * rx * 0.7), Z1 = pz(z + (q() - 0.5) * rz * 0.7), R = (0.55 + q() * 0.35), gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${c},.75)`); gr.addColorStop(0.55, `rgba(${c},.45)`); gr.addColorStop(1, `rgba(${c},0)`); g.save(); g.translate(X1, Z1); g.scale(rx * R * u, rz * R * s / GD); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); } };
    g.clearRect(0, 0, s, s); g.fillStyle = '#8b8f4c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) soft(GX + (q() - 0.5) * GW, GZ + (q() - 0.5) * GD, 1 + q() * 3, 1 + q() * 3, q() < 0.45 ? '176,162,96' : q() < 0.7 ? '104,122,56' : '128,138,66', 1);
    const E = '172,130,86'; soft(X, WELL + 1, 7, 6.5, E, 9); soft(X - 3.6, -2, 3, 13, E, 9); soft(X, -23, 5.5, 5, E, 8); for (let k = 0; k < 9; k++) soft(X - 3 - k * 2, WELL + 3 + k * 1.6 + Math.sin(k) * 0.6, 2.4, 2.2, E, 3); // the way people come with their pots
    soft(X, WELL + 0.6, 3.7, 3.4, '84,58,38', 5);
    const blades = s * 5; for (let i = 0; i < blades; i++) { const x = q() * s, y = q() * s; g.strokeStyle = ['rgba(156,168,84,.4)', 'rgba(92,108,46,.3)', 'rgba(206,192,122,.35)'][(q() * 3) | 0]; g.lineWidth = s / 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (q() - 0.5) * 4, y - 2 - q() * 4); g.stroke(); }
    for (let i = 0; i < 700; i++) { const a = q() * 7, R = Math.sqrt(q()) * 7, x = px(X + Math.cos(a) * R), y = pz(WELL + Math.sin(a) * R); g.fillStyle = q() < 0.5 ? 'rgba(196,164,122,.7)' : 'rgba(92,64,42,.6)'; g.beginPath(); g.arc(x, y, (0.5 + q()) * s / 1024, 0, 7); g.fill(); }
    // it melts into the fields at its edges
    const im = g.getImageData(0, 0, s, s), d = im.data; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const wob = 0.03 * Math.sin(x / s * 19) + 0.03 * Math.sin(y / s * 23 + 1), e = (Math.min(x, s - x, y, s - y) / s + wob) / 0.14; d[(y * s + x) * 4 + 3] = 255 * smooth(e, 0.1, 1); } g.putImageData(im, 0, 0); });
  const groundMat = new THREE.MeshLambertMaterial({ map: ground, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
  // the picture gives the lie of the land; tussocks, blades and crumbs of earth are worked out at each point, so it is never a blur
  groundMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vGround;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGround = position.xz;');
    sh.fragmentShader = `varying vec2 vGround;
      float gh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q = vGround + 200.0; float dist = length(vViewPosition), mid = 1.0 - smoothstep(24.0, 60.0, dist), close = 1.0 - smoothstep(6.0, 18.0, dist);
        float clump = gn(q * 1.9 + 3.0), tussock = mix(0.5, gn(q * 4.7 + clump * 1.5) * 0.6 + gn(q.yx * 9.3 + 5.0) * 0.4, mid), lie = clump * 5.0, cs = cos(lie), sn = sin(lie);
        vec2 s1 = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs), s2 = vec2(s1.x * 0.62 - s1.y * 0.78, s1.x * 0.78 + s1.y * 0.62);
        float blade = mix(0.5, max(gn(s1 * vec2(42.0, 6.0)), gn(s2 * vec2(37.0, 5.0) + 9.0)), close), crumb = mix(0.5, gn(q * 29.0) * 0.5 + gn(q * 14.0) * 0.5, close);
        vec3 c = diffuseColor.rgb; float green = smoothstep(-0.03, 0.05, c.g - c.r + (tussock - 0.5) * 0.10); // ragged where the grass gives out
        vec3 grass = c * mix(vec3(0.50, 0.58, 0.38), vec3(1.42, 1.46, 1.20), clump * 0.25 + tussock * 0.35 + blade * 0.4), earth = c * (0.66 + tussock * 0.34 + crumb * 0.36);
        diffuseColor.rgb = mix(earth, grass, green); }`);
  };
  { const m = add(new THREE.PlaneGeometry(GW, GD).rotateX(-Math.PI / 2).translate(GX, -0.365, GZ), groundMat, all, false); m.renderOrder = -1; }
  // tufts of grass, thicker along the foot of the walls
  { const tuftMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); tuftMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; // lit from above, whichever side of a blade you see
    const q = rng(4401), n = low ? 420 : 1100, blade = (a, h, b) => { const c = Math.cos(a), d = Math.sin(a), w = 0.022, at = (o, y, s) => [c * o - d * s, y, d * o + c * s], l0 = at(b, 0, -w), r0 = at(b, 0, w), l1 = at(b + h * 0.14, h * 0.6, -w * 0.8), r1 = at(b + h * 0.14, h * 0.6, w * 0.8), tip = at(b + h * 0.42, h, 0); return [...l0, ...r0, ...r1, ...l0, ...r1, ...l1, ...l1, ...r1, ...tip]; }, pos = [], col = [];
    for (let k = 0; k < 9; k++) { pos.push(...blade(k * 2.4, 0.4 + 0.4 * ((k * 7 % 5) / 5), 0.02 + (k % 3) * 0.05)); for (const l of [0.5, 0.5, 0.85, 0.5, 0.85, 0.85, 0.85, 0.85, 1.2]) col.push(l, l, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.InstancedMesh(g, tuftMat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(); let i = 0;
    while (i < n) { const foot = q() < 0.45, k = q() < 0.5 ? -1 : 1, x = foot ? X + k * (2.35 + q() * q() * 1.4) : GX + (q() - 0.5) * 36, z = foot ? -21 + q() * 26 : GZ + (q() - 0.5) * 50; if (!foot && (Math.abs(x - X) < 2.5 && z > -21.5 && z < 6 || Math.hypot(x - X, z - WELL) < 5 || x > -60 || (z > 3.6 && z < 5.6 && x > X))) continue;
      const S = 0.35 + q() * 0.55; M.compose(new THREE.Vector3(x, G0 + 0.02, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), q() * 7), new THREE.Vector3(S * 1.3, S, S * 1.3)); m.setMatrixAt(i, M); m.setColorAt(i++, c.set(['#7f8f3c', '#93994a', '#66802f', '#a89f58'][(q() * 4) | 0])); }
    m.receiveShadow = true; all.add(m); }
  // ---- running water ----
  const uTime = { value: 0 }, wet = new THREE.ShaderMaterial({ uniforms: { uTime, uNight: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP, vE; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vE; uniform float uTime, uNight;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      // ripples drawn out along the stream, two layers running at different speeds
      float run(vec2 p){ return n(vec2(p.x * 1.5 - uTime * 2.3, p.y * 6.0 + 0.5 * sin(p.x * 1.3))) * 0.6 + n(vec2(p.x * 3.1 - uTime * 3.6, p.y * 11.0) + 7.0) * 0.4; }
      void main(){
        vec2 p = vP.xz + 200.0 + vec2(0.0, vP.y * 0.6); float d = length(vE), calm = 1.0 - smoothstep(18.0, 55.0, d), a = run(p), e = 0.06; vec2 tilt = vec2(run(p + vec2(e, 0.0)) - a, run(p + vec2(0.0, e)) - a) * vec2(1.6, 0.8) * calm;
        float face = clamp(dot(vE / d, normalize(vec3(-tilt.x, 1.0, -tilt.y))), 0.0, 1.0), sky = 0.16 + 0.84 * pow(1.0 - face, 2.2);
        vec3 c = mix(vec3(0.13, 0.33, 0.37) * (0.8 + 0.4 * a), vec3(0.66, 0.79, 0.86), sky); c += vec3(0.30, 0.34, 0.34) * smoothstep(0.64, 0.86, a) * (0.35 + 0.65 * calm);
        gl_FragColor = vec4(c * mix(vec3(1.0), vec3(0.15, 0.17, 0.22), uNight), 1.0); }` });
  all.add(new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(x1 - x0 + 0.3, 0.82).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, TOP + 0.24, CH), new THREE.PlaneGeometry(3.7, 1.75).rotateX(-Math.PI / 2).translate(X + 0.15, TOP + 0.3, 4.6)]), wet));
  // ---- wood: the fork and its roller ----
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.05 });
  // a soft shading worked into the colour: darker beneath, in the folds and between the legs
  const shaded = (g, y0, y1) => { const n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < c.count; i++) { const k = (0.66 + 0.34 * smooth(n.getY(i), -0.7, 0.5)) * (0.78 + 0.22 * smooth(p.getY(i), y0, y1)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * 0.985, c.getZ(i) * k * 0.96); } return g; };
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); };
  const WOOD = '#6e4526', RY = TOP + 2.35;
  add(mergeGeometries([-1, 1].flatMap((s) => [bar([X + s * 0.75, TOP - 0.1, 5.3], [X + s * 0.42, RY + 0.35, WELL], 0.085, WOOD), bar([X + s * 1.5, TOP, 5.2], [X + s * 0.5, RY - 0.4, WELL - 0.2], 0.055, WOOD), bar([X + s * 0.9, G0 + 0.6, WELL], [X + s * 0.45, RY, WELL], 0.07, WOOD)])), mat);
  const roller = add(mergeGeometries([bar([-0.5, 0, 0], [0.5, 0, 0], 0.13, '#8a5a33', 12), bar([-0.62, 0, 0], [0.62, 0, 0], 0.05, '#4c2f19'), ...[0, 1, 2, 3].map((i) => box(0.86, 0.04, 0.04, 0, Math.sin(i * 1.57) * 0.13, Math.cos(i * 1.57) * 0.13, '#4c2f19'))]), mat); roller.position.set(X, RY, WELL);
  // ---- the leather bucket ----
  const bucket = add(mergeGeometries([paint(new THREE.LatheGeometry([[0, 0], [0.22, 0.03], [0.38, 0.2], [0.42, 0.45], [0.38, 0.66]].map((q) => new THREE.Vector2(...q)), 14), '#5a3a22'), paint(new THREE.TorusGeometry(0.385, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0, 0.66, 0), '#3b2413'), bar([-0.37, 0.66, 0], [0, 1.15, 0], 0.018, '#c9b28a', 5), bar([0.37, 0.66, 0], [0, 1.15, 0], 0.018, '#c9b28a', 5)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), all, false);
  const brim = new THREE.Mesh(new THREE.CircleGeometry(0.37, 14).rotateX(-Math.PI / 2).translate(0, 0.58, 0), wet); bucket.add(brim);
  const spill = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1, 8, 1, true), wet); all.add(spill);
  const unit = new THREE.CylinderGeometry(0.028, 0.028, 1, 5); const ropeMat = new THREE.MeshLambertMaterial({ color: '#cdb688' }), ropes = [0, 1].map(() => { const m = new THREE.Mesh(unit, ropeMat); all.add(m); return m; });
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), between = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); vb.copy(b).sub(a); m.scale.set(1, Math.max(0.01, vb.length()), 1); m.quaternion.setFromUnitVectors(up, vb.normalize()); };
  // ---- two white zebu bullocks under one yoke, facing down the ramp ----
  const HIDE = '#c6bba9', SHADE = '#8f8475', HORN = '#4a4038', RED = '#a3222a', GOLD = '#d9a336';
  const beast = (x) => shaded(mergeGeometries([
    tube([[x, 1.12, -0.92, 0.04, 0.04, HIDE], [x, 1.12, -0.86, 0.2, 0.24, HIDE], [x, 1.1, -0.6, 0.29, 0.33, HIDE], [x, 1.06, -0.1, 0.33, 0.35, HIDE], [x, 1.08, 0.4, 0.29, 0.36, HIDE], [x, 1.12, 0.66, 0.21, 0.3, HIDE], [x, 1.24, 0.92, 0.14, 0.2, HIDE], [x, 1.36, 1.12, 0.12, 0.15, HIDE]], 14),
    ball(x, 1.48, 0.42, 0.13, 0.17, 0.2, '#9a8f80', 10, 8), ball(x, 0.82, 0.74, 0.05, 0.2, 0.2, SHADE, 8, 6), // the hump and the dewlap
    ball(x, 1.42, 1.22, 0.125, 0.14, 0.17, HIDE, 10, 8), tube([[x, 1.4, 1.26, 0.1, 0.11, HIDE], [x, 1.27, 1.47, 0.07, 0.075, SHADE], [x, 1.23, 1.55, 0.075, 0.07, '#5d5048'], [x, 1.22, 1.59, 0.03, 0.03, '#5d5048']], 10),
    ...[-1, 1].flatMap((s) => [tube([[x + s * 0.07, 1.52, 1.2, 0.035, 0.035, HORN], [x + s * 0.17, 1.66, 1.18, 0.028, 0.028, HORN], [x + s * 0.19, 1.84, 1.24, 0.018, 0.018, HORN], [x + s * 0.13, 1.98, 1.3, 0.005, 0.005, RED]], 7), ball(x + s * 0.19, 1.42, 1.12, 0.1, 0.045, 0.03, SHADE, 7, 5), ball(x + s * 0.105, 1.45, 1.32, 0.018, 0.02, 0.02, '#15100d', 6, 5)]),
    tube([[x, 1.2, -0.9, 0.025, 0.025, SHADE], [x, 0.9, -1.0, 0.02, 0.02, SHADE], [x, 0.5, -0.98, 0.045, 0.045, '#3a2f28'], [x, 0.32, -0.97, 0.008, 0.008, '#3a2f28']], 6),
    paint(new THREE.TorusGeometry(0.2, 0.022, 5, 18).rotateX(0.5).translate(x, 1.25, 0.86), RED), ball(x, 1.03, 0.97, 0.04, 0.05, 0.04, GOLD, 7, 5)]), 0.7, 1.3);
  const team = new THREE.Group(); all.add(team);
  add(mergeGeometries([beast(-0.52), beast(0.52), bar([-0.95, 1.63, 0.68], [0.95, 1.63, 0.68], 0.05, WOOD), ...[-0.52, 0.52].flatMap((x) => [-1, 1].map((s) => bar([x + s * 0.2, 1.63, 0.68], [x + s * 0.16, 1.0, 0.74], 0.018, WOOD, 5)))]), mat, team, false);
  const legs = [[-0.16, 0.5, 0], [0.16, 0.5, 2.6], [-0.17, -0.66, 3.7], [0.17, -0.66, 1.1]].map(([dx, z, ph]) => {
    const g = mergeGeometries([-0.52, 0.52].flatMap((x) => [tube([[x + dx, 0.05, 0, 0.1, 0.13, HIDE], [x + dx, -0.34, z < 0 ? -0.05 : 0.01, 0.065, 0.075, HIDE], [x + dx, -0.7, 0, 0.045, 0.05, SHADE], [x + dx, -0.8, 0.01, 0.065, 0.075, '#3a2f28'], [x + dx, -0.88, 0.02, 0.07, 0.08, '#3a2f28']], 8)]));
    const m = add(g, mat, team, false); m.position.set(0, 0.88, z); return { m, ph }; });
  const blobTex = canvasTex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const blob = (w, d, to) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); to.add(m); }; blob(2.4, 3, team);
  // ---- the two people Babur counted: one to drive the bullocks, one to empty the bucket ----
  const person = (robe, sash, turban, reach) => { const S = '#7a4f35'; return shaded(mergeGeometries([
    paint(new THREE.LatheGeometry([[0, 0.12], [0.27, 0.12], [0.25, 0.3], [0.19, 0.7], [0.155, 0.95], [0.19, 1.2], [0.17, 1.34], [0.06, 1.42], [0, 1.43]].map((q) => new THREE.Vector2(...q)), 14).scale(1, 1, 0.78), robe), paint(new THREE.TorusGeometry(0.155, 0.03, 6, 16).rotateX(Math.PI / 2).scale(1, 1, 0.8).translate(0, 0.95, 0), sash), box(0.07, 0.34, 0.02, 0.06, 0.78, 0.16, sash),
    ball(0, 1.54, 0.01, 0.092, 0.115, 0.1, S, 10, 8), ball(0, 1.63, -0.01, 0.135, 0.075, 0.135, turban, 12, 7), ball(0.05, 1.67, -0.03, 0.1, 0.06, 0.1, turban, 8, 6), ball(0, 1.49, 0.09, 0.04, 0.03, 0.03, '#2b1d16', 6, 5),
    ...[-1, 1].flatMap((s) => { const e = [s * 0.27, 1.08 + (reach > 0 ? 0.04 : 0), 0.1], h = [s * (reach > 0 ? 0.16 : 0.24), reach > 0 ? 1.12 : 0.88, reach > 0 ? 0.42 : s > 0 ? 0.32 : 0.12]; return [bar([s * 0.17, 1.3, 0], e, 0.05, robe), bar(e, h, 0.04, robe), ball(...h, 0.042, 0.042, 0.042, S, 7, 5)]; }),
    ...[-1, 1].map((s) => ball(s * 0.08, 0.05, 0.05, 0.05, 0.05, 0.11, '#5a2d1c', 7, 5)), box(0.1, 0.14, 0.1, -0.08, 0.1, 0, S), box(0.1, 0.14, 0.1, 0.08, 0.1, 0, S), ...(reach > 0 ? [] : [bar([0.24, 0.8, 0.28], [0.2, 1.55, 0.62], 0.012, WOOD, 5)])]), 0.1, 0.9); };
  const driver = new THREE.Group(), tipper = new THREE.Group(); all.add(driver, tipper); blob(0.9, 0.9, driver); blob(0.9, 0.9, tipper);
  add(person('#cfc3aa', '#b0412c', '#c8742c', 0), mat, driver, false); add(person('#c9a25a', '#2d5a52', '#f3ead6', 1), mat, tipper, false);
  tipper.position.set(X - 1.3, TOP + 0.55, 5.6); tipper.rotation.y = 1.15;

  // clay water pots waiting by the well, and a coil of spare rope
  const pot = (x, z, k, c) => paint(new THREE.LatheGeometry([[0, 0], [0.12, 0.01], [0.25, 0.12], [0.29, 0.26], [0.24, 0.4], [0.13, 0.48], [0.115, 0.54], [0.165, 0.59], [0.12, 0.585]].map((q) => new THREE.Vector2(...q)), 14).scale(k * 1.3, k * 1.3, k * 1.3).translate(x, G0 + 0.2, z), c);
  add(mergeGeometries([shaded(mergeGeometries([pot(X - 2.35, WELL + 0.9, 1, '#c98a5a'), pot(X - 2.0, WELL + 1.65, 0.9, '#4a3a33'), pot(X - 2.6, WELL + 0.25, 0.8, '#d6a273'), pot(X + 1.7, WELL + 1.9, 1, '#c98a5a')]), G0 + 0.1, G0 + 0.6), ...[0, 1, 2].map((i) => paint(new THREE.TorusGeometry(0.34 - i * 0.03, 0.045, 5, 18).rotateX(Math.PI / 2).translate(X + 2.45, G0 + 0.25 + i * 0.075, WELL + 0.7), '#b79c68'))]), mat);

  // ---- the hidden pipes: lines of light that run out from the well to every fountain, then to the trees ----
  const line = (list, color) => {
    const pos = [], out = [], dist = [], idx = [], S = low ? 5 : 6, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (const [pts, from] of list) { let run = from; for (let i = 1; i < pts.length; i++) {
      a.set(...pts[i - 1]); b.set(...pts[i]); d.copy(b).sub(a); const len = d.length(); d.normalize(); u.set(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0); v.crossVectors(d, u).normalize(); u.crossVectors(v, d);
      const base = pos.length / 3; for (const [p, k] of [[a, 0], [b, 1]]) for (let s = 0; s < S; s++) { const t = s / S * 6.2832; pos.push(p.x, p.y, p.z); out.push(u.x * Math.cos(t) + v.x * Math.sin(t) + d.x * (k ? 0.5 : -0.5), u.y * Math.cos(t) + v.y * Math.sin(t) + d.y * (k ? 0.5 : -0.5), u.z * Math.cos(t) + v.z * Math.sin(t) + d.z * (k ? 0.5 : -0.5)); dist.push(run + k * len); }
      for (let s = 0; s < S; s++) { const n = (s + 1) % S; idx.push(base + s, base + n, base + S + s, base + n, base + S + n, base + S + s); } run += len; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime, uFront: { value: 0 }, uShow: { value: 0 }, uColor: { value: new THREE.Color(color) } },
      vertexShader: 'attribute vec3 aOut; attribute float aDist; varying float vD; void main(){ vD = aDist; vec4 w = modelMatrix * vec4(position, 1.0); w.xyz += aOut * max(0.07, distance(w.xyz, cameraPosition) * 0.0034); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float vD; uniform float uTime, uFront, uShow; uniform vec3 uColor; void main(){ if (vD > uFront) discard; float k = fract(vD / 7.0 - uTime * 0.75), p = smoothstep(0.0, 0.55, k) * smoothstep(1.0, 0.92, k), tip = smoothstep(9.0, 0.0, uFront - vD) * step(uFront, 390.0); gl_FragColor = vec4(mix(uColor, vec3(0.92, 1.0, 1.0), max(p * 0.85, tip)), uShow); }' }));
    m.renderOrder = 6; m.visible = false; m.frustumCulled = false; scene.add(m); return m;
  };
  const Y = -0.5, pipes = [], A = 17.2; // how far the water has come when it reaches the wall
  pipes.push([[[X, TOP + 0.3, CH], [-58.2, TOP + 0.3, CH], [-58.2, Y, CH], [-56, Y, 3.2], [-9.6, Y, 3.2]], 0]);
  const atX = (x) => A + 9 + (x + 58.2), hub = atX(-9.6);
  pipes.push([[[-9.6, Y, 3.2], [-9.6, Y, -9.6], [9.6, Y, -9.6], [9.6, Y, 3.2], [56, Y, 3.2]], hub], [[[-9.6, Y, 3.2], [-9.6, Y, 9.6], [9.6, Y, 9.6]], hub], [[[-9.6, Y, 0], [0, 0.4, 0]], hub + 3]);
  pipes.push([[[3.2, Y, -9.6], [3.2, Y, -50]], hub + 25], [[[3.2, Y, 9.6], [3.2, Y, 56]], hub + 19]); // beside the long channel
  for (const [x, z] of fountains) { const d = x < 0 ? atX(x) : hub + 32 + (x - 9.6); pipes.push([[[x, Y, 3.2], [x, 0.4, z]], d]); }
  const main = line(pipes, '#28b6e8');
  // out of the channels and into the sunken beds: along the middle of each bed, with a side stream to each row of trees
  const streams = []; for (const [bx0, bx1, z0, z1] of beds) {
    const cx = (bx0 + bx1) / 2, near = Math.abs(z0) < Math.abs(z1) ? z0 : z1, far = near === z0 ? z1 : z0, s = Math.sign(far - near), d = Math.abs(near) + Math.abs(cx) * 0.4;
    streams.push([[[cx, 0, near - s * 1.6], [cx, 0, far - s * 4]], d]); for (const q of [5, 11, 17]) for (const m of [-1, 1]) streams.push([[[cx, 0, near + s * q], [cx + m * 7.5, 0, near + s * (q + 1.5)]], d + q + 1.6]); }
  const leaks = line(streams, '#4fd6a0');

  // ---- the garden cut open along its cross channel: masonry, the clay pipe and a copper pot under every jet, to scale.
  // The Taj Mahal's pipes are a quarter of a metre across and lie 1.8 m down. It stands just behind the slice app.js makes
  const CUT = 0.26, uLift = { value: 0 }, uFillT = { value: -1 }, rubble = canvasTex(512, (g, s) => { // two metres square: lime mortar set with thin flat bricks, the earth's grain in the blue
    let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); g.fillStyle = '#d2b28a'; g.fillRect(0, 0, s, s);
    for (let j = 0; j < 20; j++) for (let i = -1; i < 9; i++) { const w = s / 8, h = s / 20, x = i * w + (j % 2) * w / 2, k = 0.82 + r() * 0.3; for (const o of [0, s]) { g.fillStyle = `rgb(${170 * k | 0},${92 * k | 0},${62 * k | 0})`; g.fillRect(x + 2.5 + (i < 0 ? o : 0), j * h + 3, w - 5, h - 6); } }
    for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,230,200,.13)' : 'rgba(50,20,8,.14)'; g.fillRect(r() * s, r() * s, 1 + r() * 2.5, 1 + r() * 2.5); } });
  rubble.wrapS = rubble.wrapT = THREE.RepeatWrapping; rubble.colorSpace = THREE.NoColorSpace; rubble.anisotropy = 4;
  const section = new THREE.Mesh(new THREE.PlaneGeometry(140, 26).translate(0, -12.6, CUT), new THREE.ShaderMaterial({ uniforms: { uTime, uFillT, uNight: wet.uniforms.uNight, uMap: { value: rubble } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uTime, uFillT, uNight; uniform sampler2D uMap;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      vec3 stream(vec2 p, float v){ float a = sin(p.x * 9.0 - uTime * v + sin(p.y * 31.0) * 0.8) * sin(p.x * 3.7 - uTime * v * 0.6 + p.y * 17.0); return mix(vec3(0.16, 0.50, 0.62), vec3(0.74, 0.92, 0.95), smoothstep(0.35, 0.95, a) * 0.7); }
      void main(){
        float ax = abs(vP.x), y = vP.y, aa = fwidth(vP.y) * 0.75;
        float pool = step(ax, 7.0), rim = step(7.0, ax) * step(ax, 7.6), walk = step(7.6, ax) * step(ax, 10.0) + step(56.4, ax), flow = 1.0 - rim - walk;
        float top = pool * -0.1 + rim * 0.35 + walk * 0.0 + (flow - pool) * -0.12, bed = pool > 0.5 ? -0.55 : flow > 0.5 ? -0.32 : top;
        if (y > top || ax > 58.4 && y > -0.38) discard;
        vec4 tx = texture2D(uMap, vP * 0.5);
        // the earth, laid down in beds, darker with depth
        float n = noise(vP * vec2(0.6, 2.2)) * 0.6 + noise(vP * vec2(2.3, 7.0)) * 0.4, lay = sin((y + noise(vec2(vP.x * 0.22, 3.0)) * 0.7) * 5.0) * 0.5 + 0.5;
        vec3 c = mix(vec3(0.44, 0.29, 0.17), vec3(0.56, 0.39, 0.24), n * 0.7 + lay * 0.3) * mix(1.0, 0.62, smoothstep(-2.0, -7.0, y));
        vec2 st = vP * 3.1; vec2 id = floor(st); float h = hash(id); vec2 so = fract(st) - 0.5 - (vec2(hash(id + 7.0), hash(id + 3.0)) - 0.5) * 0.5; if (h > 0.86) c = mix(c, vec3(0.70, 0.58, 0.44) * (0.7 + 0.5 * so.y + 0.2), smoothstep(0.17, 0.14, length(so * vec2(1.0, 1.5)) + (h - 0.93)));
        // the masonry the pipe is set in
        float base = -2.28 + 0.03 * sin(vP.x * 5.0); if (y > base && ax < 57.0) c = tx.rgb * mix(0.86, 1.0, smoothstep(-2.3, -0.4, y));
        c *= 1.0 - 0.45 * smoothstep(0.03, 0.0, abs(y - base));
        // paving on top
        if (y < bed && y > bed - 0.17 || rim > 0.5 && y > -0.6) { float j = abs(fract(vP.x * 0.75) - 0.5); c = (rim > 0.5 ? vec3(0.90, 0.87, 0.81) : vec3(0.72, 0.38, 0.25)) * (0.92 + 0.16 * noise(vP * 14.0)); if (rim < 0.5) c *= 1.0 - 0.35 * smoothstep(0.488, 0.496, j); }
        if (y > bed) c = mix(vec3(0.24, 0.58, 0.66), vec3(0.62, 0.86, 0.88), smoothstep(bed, top, y)) + 0.06 * sin(vP.x * 7.0 - uTime * 2.0) * smoothstep(bed, top, y);
        // the pipe: lengths of baked clay, one end of each fitting into the collar of the next
        float py = abs(y + 1.8), sx = fract(vP.x / 0.8), collar = smoothstep(0.0, 0.02, sx) * smoothstep(0.17, 0.15, sx) * 0.035, pipe = step(ax, 56.0);
        if (py < 0.185 + collar && pipe > 0.5) { c = vec3(0.80, 0.45, 0.27) * (0.86 + 0.2 * noise(vP * 22.0)) * (sx < 0.012 ? 0.6 : 1.0); if (py > 0.172 + collar) c *= 0.55; if (py < 0.125) c = stream(vec2(vP.x, y), 9.0) * (0.72 + 0.28 * smoothstep(0.125, 0.09, py)); }
        // a copper pot for every jet: filled from below, one after another down the line; the jet leaves from its neck
        float k = ax < 10.0 ? 0.0 : clamp(floor((ax - 10.0) / 8.0), 0.0, 5.0) * 8.0 + 14.0, jx = ax - k, py2 = y + 1.0;
        float order = max(0.0, (vP.x < 0.0 ? 58.0 - ax : ax - 2.0) / 8.0), fill = smoothstep(0.0, 1.5, uFillT - 0.6 - mod(order, 4.0) * 0.85);
        float body = length(vec2(jx, py2 * 1.15)) - 0.46, neck = max(abs(jx) - 0.17, abs(y + 0.56) - 0.12), lip = max(abs(jx) - 0.24, abs(y + 0.46) - 0.035), pot = min(min(body, neck), lip);
        float inside = min(length(vec2(jx, py2 * 1.15)) - 0.375, max(abs(jx) - 0.095, abs(y + 0.6) - 0.13));
        float feed = max(abs(jx) - 0.1, abs(y + 1.5) - 0.2), feedIn = max(abs(jx) - 0.05, abs(y + 1.5) - 0.24), rise = max(abs(jx) - 0.075, abs(y + 0.3) - 0.2), riseIn = max(abs(jx) - 0.034, abs(y + 0.28) - 0.22);
        vec3 copper = mix(vec3(0.56, 0.24, 0.11), vec3(1.0, 0.66, 0.42), smoothstep(-0.36, 0.1, -jx * 0.6 + py2 * 0.7)) * (0.93 + 0.14 * noise(vP * 30.0));
        float metal = min(min(pot, feed), rise); c *= 1.0 - 0.4 * smoothstep(0.07, 0.0, metal) * step(0.0, metal);
        if (metal < 0.0) {
          c = metal > -0.014 ? copper * 0.55 : copper; float level = mix(-1.34, -0.46, fill);
          if (min(inside, feedIn) < 0.0) { c = vec3(0.30, 0.15, 0.09) * (0.75 + 0.5 * smoothstep(-1.3, -0.6, y)); if (feedIn < 0.0 || y < level) c = stream(vec2(y, vP.x) * 0.8, 6.0) * (inside < 0.0 ? mix(0.78, 1.0, smoothstep(-1.3, -0.6, y)) : 1.0); if (inside < 0.0 && abs(y - level) < 0.018 && fill < 0.98) c = vec3(0.92, 1.0, 1.0); }
          if (riseIn < 0.0 && uFillT > 5.0) c = stream(vec2(y, vP.x) * 0.8, 9.0);
        }
        gl_FragColor = vec4(c * mix(vec3(1.0), vec3(0.42, 0.44, 0.62), uNight), 1.0);
      }` }));
  section.visible = false; section.frustumCulled = false; scene.add(section);

  const T = 15, a = new THREE.Vector3(), b = new THREE.Vector3(); let show = 0, frontA = 0, frontB = 0, tip = 0;
  const bodies = [...all.children.filter((o) => o.isMesh && o.userData.what), ...[team, driver, tipper].flatMap((q) => q.children.filter((o) => o.userData.what))];
  const zone = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 28).translate(X, 4, -6)); zone.visible = false; zone.userData.what = what; all.add(zone);
  return {
    group: all, hits: [zone, ...bodies], rise: 1,
    cut(k) { if (k > 0 && !section.visible) uFillT.value = 0; section.visible = k > 0; }, // k: how far the garden has been sliced open
    show(n) { if (n === 1) frontA = Math.max(frontA, 0.01); if (n < show || !n) { if (n < 1) frontA = 0; if (n < 4) frontB = 0; } show = n; },
    setNight(n) { wet.uniforms.uNight.value = n; },
    update(dt, t, cam) {
      uTime.value = t;
      // cut open: the pots fill, then every jet rises at once, plays for a while, and it is told again
      if (section.visible) { uFillT.value += Math.min(dt, 0.1); if (uFillT.value > 19) uFillT.value = 0; const q = uFillT.value; this.rise = 1.75 * smooth(q, 5, 6.2) * (1 - smooth(q, 18, 19)); } else this.rise += clamp(1 - this.rise, -dt, dt); // (higher than usual, to be seen from here)
      for (const [m, on] of [[main, show > 0 && show !== 3], [leaks, show > 3]]) { const u = m.material.uniforms; u.uShow.value = clamp(u.uShow.value + (on ? dt * 2 : -dt * 2), 0, 1); m.visible = u.uShow.value > 0; }
      if (show > 0) frontA = show === 1 ? Math.min(A, frontA + dt * 5) : Math.min(400, frontA + dt * 44); if (show > 3) frontB = Math.min(400, frontB + dt * 20);
      main.material.uniforms.uFront.value = frontA; leaks.material.uniforms.uFront.value = frontB;
      // from inside the garden the wall hides all this
      const seen = cam.y > 12 || cam.x < -60; all.visible = seen; if (!seen) return;
      // the bullocks walk down the ramp and the bucket rises; it is tipped out; they back up and it sinks into the well
      const c = (t % T) / T, pull = c < 0.46 ? smooth(c, 0, 0.46) : c < 0.6 ? 1 : 1 - smooth(c, 0.6, 1), pour = smooth(c, 0.47, 0.5) * (1 - smooth(c, 0.56, 0.6)), z = 1.6 - pull * 9, walking = (c < 0.46 || c > 0.6) ? 1 : 0;
      team.position.set(X, pathY(z), z); team.rotation.set(-0.27 * smooth(-z, 0.6, 2.4), Math.PI, 0, 'YXZ'); team.position.y += Math.abs(Math.sin(z * 4.4)) * 0.025 * walking;
      for (const { m, ph } of legs) m.rotation.x = Math.sin(z * 4.4 + ph) * 0.36 * walking;
      driver.position.set(X - 1.35, pathY(z + 1.2) + 0.02, z + 1.2); driver.rotation.set(0, Math.PI, 0); driver.position.y += Math.abs(Math.sin(z * 5)) * 0.03 * walking;
      const by = RY - 1.35 - (1 - pull) * 9; bucket.position.set(X, by, WELL - pour * 1.3); bucket.rotation.x = -pour * 1.9; if (pour > 0) bucket.position.y += pour * 0.35; bucket.visible = by > G0 - 0.4; brim.visible = c < 0.52;
      const out = smooth(pour, 0.6, 0.95) * (1 - smooth(c, 0.53, 0.57)); spill.visible = out > 0.02; spill.scale.set(out, 1.1, out); spill.position.set(X, TOP + 0.85, 5.05);
      roller.rotation.x = -z * 7; a.set(X, RY + 0.13, WELL); b.set(X, pathY(z) + 1.6, z + 0.2 - 0.9); between(ropes[0], a, b); a.set(X, RY - 0.1, WELL + 0.12); b.set(X, Math.max(G0, by + 1.12 + pour * 0.2), WELL + 0.02 - pour * 0.9); between(ropes[1], a, b);
      tipper.rotation.set(pour * 0.22, 1.15, 0);
    },
  };
}
