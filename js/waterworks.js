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
  const ramp = metres(new THREE.ExtrudeGeometry(side, { depth: 4.4, bevelEnabled: false })).rotateY(-Math.PI / 2).translate(X + 2.2, 0, 0);
  const x0 = X + 2.2, x1 = -60, bays = 4, bw = (x1 - x0) / bays, wall = new THREE.Shape(); wall.moveTo(x0, G0); wall.lineTo(x1, G0); wall.lineTo(x1, TOP); wall.lineTo(x0, TOP); wall.closePath();
  for (let i = 0; i < bays; i++) { const a = x0 + i * bw + 0.5, b = a + bw - 1, m = (a + b) / 2, h = new THREE.Path(); h.moveTo(a, G0 + 0.01); h.lineTo(a, 3.4); h.bezierCurveTo(a, 4.4, m - 0.5, 4.9, m, 5.2); h.bezierCurveTo(m + 0.5, 4.9, b, 4.4, b, 3.4); h.lineTo(b, G0 + 0.01); h.closePath(); wall.holes.push(h); }
  const aqueduct = metres(new THREE.ExtrudeGeometry(wall, { depth: 1.3, bevelEnabled: false, curveSegments: 8 })).translate(0, 0, CH - 0.65);
  const sand = [ramp, aqueduct, flat(boxFrom(x0, x1, TOP, TOP + 0.42, CH - 0.65, CH - 0.4)), flat(boxFrom(x0, x1, TOP, TOP + 0.42, CH + 0.4, CH + 0.65)),
    ...[[-1.9, 2.2, 3.5, 3.75], [-1.9, 2.2, 5.45, 5.7], [-1.9, -1.65, 3.75, 5.45], [1.95, 2.2, 3.75, CH - 0.4], [1.95, 2.2, CH + 0.4, 5.45]].map(([a, b, c, d]) => flat(boxFrom(X + a, X + b, TOP, TOP + 0.5, c, d))),
    flat(boxFrom(X - 2.2, X - 1.95, TOP, TOP + 0.35, -1.5, 3.5)), flat(boxFrom(X + 1.95, X + 2.2, TOP, TOP + 0.35, -1.5, 3.5))];
  add(mergeGeometries(sand.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv1'); return q; })), mats.sand);
  const well = [[1.75, 0], [1.75, 0.75], [1.35, 0.75], [1.35, -0.02]].map(([a, b]) => new THREE.Vector2(a, b));
  add(mergeGeometries([new THREE.LatheGeometry(well, 28).translate(X, G0, WELL), boxFrom(X - 2.3, X + 2.3, TOP - 0.18, TOP + 0.02, 5.6, 5.78, 2), boxFrom(x0, x1, TOP + 0.42, TOP + 0.5, CH + 0.38, CH + 0.68, 2), boxFrom(x0, x1, TOP + 0.42, TOP + 0.5, CH - 0.68, CH - 0.38, 2), boxFrom(X - 1.95, X + 2.25, TOP + 0.5, TOP + 0.58, 3.45, 3.8, 2), boxFrom(X - 1.95, X + 2.25, TOP + 0.5, TOP + 0.58, 5.4, 5.75, 2)].map((g) => g.toNonIndexed())), mats.marble);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28).rotateX(-Math.PI / 2).translate(X, G0 + 0.12, WELL), new THREE.MeshBasicMaterial({ color: '#0d1c22' })); all.add(dark);
  // ---- running water ----
  const uTime = { value: 0 }, wet = new THREE.ShaderMaterial({ uniforms: { uTime, uNight: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uTime, uNight; void main(){
      float a = sin(vP.x * 5.0 - uTime * 6.0 + sin(vP.z * 9.0) * 1.3) * sin(vP.x * 2.3 - uTime * 3.4 + vP.z * 7.0);
      vec3 c = mix(vec3(0.16, 0.42, 0.50), vec3(0.72, 0.88, 0.92), smoothstep(0.45, 0.95, a) * 0.75); gl_FragColor = vec4(c * mix(1.0, 0.16, uNight), 1.0); }` });
  all.add(new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(x1 - x0 + 0.3, 0.82).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, TOP + 0.24, CH), new THREE.PlaneGeometry(3.7, 1.75).rotateX(-Math.PI / 2).translate(X + 0.15, TOP + 0.3, 4.6)]), wet));
  // ---- wood: the fork and its roller ----
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: '#ffffff', emissiveIntensity: 0.07 });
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
  const HIDE = '#d9cfbf', SHADE = '#b7a995', HORN = '#4a4038', RED = '#a3222a', GOLD = '#d9a336';
  const beast = (x) => mergeGeometries([
    tube([[x, 1.12, -0.92, 0.04, 0.04, HIDE], [x, 1.12, -0.86, 0.2, 0.24, HIDE], [x, 1.1, -0.6, 0.29, 0.33, HIDE], [x, 1.06, -0.1, 0.33, 0.35, HIDE], [x, 1.08, 0.4, 0.29, 0.36, HIDE], [x, 1.12, 0.66, 0.21, 0.3, HIDE], [x, 1.24, 0.92, 0.14, 0.2, HIDE], [x, 1.36, 1.12, 0.12, 0.15, HIDE]], 14),
    ball(x, 1.48, 0.42, 0.13, 0.17, 0.2, HIDE, 10, 8), ball(x, 0.82, 0.74, 0.05, 0.2, 0.2, SHADE, 8, 6), // the hump and the dewlap
    ball(x, 1.42, 1.22, 0.125, 0.14, 0.17, HIDE, 10, 8), tube([[x, 1.4, 1.26, 0.1, 0.11, HIDE], [x, 1.27, 1.47, 0.07, 0.075, SHADE], [x, 1.23, 1.55, 0.075, 0.07, '#5d5048'], [x, 1.22, 1.59, 0.03, 0.03, '#5d5048']], 10),
    ...[-1, 1].flatMap((s) => [tube([[x + s * 0.07, 1.52, 1.2, 0.035, 0.035, HORN], [x + s * 0.17, 1.66, 1.18, 0.028, 0.028, HORN], [x + s * 0.19, 1.84, 1.24, 0.018, 0.018, HORN], [x + s * 0.13, 1.98, 1.3, 0.005, 0.005, RED]], 7), ball(x + s * 0.19, 1.42, 1.12, 0.1, 0.045, 0.03, SHADE, 7, 5), ball(x + s * 0.105, 1.45, 1.32, 0.018, 0.02, 0.02, '#15100d', 6, 5)]),
    tube([[x, 1.2, -0.9, 0.025, 0.025, SHADE], [x, 0.9, -1.0, 0.02, 0.02, SHADE], [x, 0.5, -0.98, 0.045, 0.045, '#3a2f28'], [x, 0.32, -0.97, 0.008, 0.008, '#3a2f28']], 6),
    paint(new THREE.TorusGeometry(0.2, 0.022, 5, 18).rotateX(0.5).translate(x, 1.25, 0.86), RED), ball(x, 1.03, 0.97, 0.04, 0.05, 0.04, GOLD, 7, 5)]);
  const team = new THREE.Group(); all.add(team);
  add(mergeGeometries([beast(-0.52), beast(0.52), bar([-0.95, 1.63, 0.68], [0.95, 1.63, 0.68], 0.05, WOOD), ...[-0.52, 0.52].flatMap((x) => [-1, 1].map((s) => bar([x + s * 0.2, 1.63, 0.68], [x + s * 0.16, 1.0, 0.74], 0.018, WOOD, 5)))]), mat, team, false);
  const legs = [[-0.16, 0.5, 0], [0.16, 0.5, 2.6], [-0.17, -0.66, 3.7], [0.17, -0.66, 1.1]].map(([dx, z, ph]) => {
    const g = mergeGeometries([-0.52, 0.52].flatMap((x) => [tube([[x + dx, 0.05, 0, 0.1, 0.13, HIDE], [x + dx, -0.34, z < 0 ? -0.05 : 0.01, 0.065, 0.075, HIDE], [x + dx, -0.7, 0, 0.045, 0.05, SHADE], [x + dx, -0.8, 0.01, 0.065, 0.075, '#3a2f28'], [x + dx, -0.88, 0.02, 0.07, 0.08, '#3a2f28']], 8)]));
    const m = add(g, mat, team, false); m.position.set(0, 0.88, z); return { m, ph }; });
  const blobTex = canvasTex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.clearRect(0, 0, s, s); g.fillStyle = q; g.fillRect(0, 0, s, s); });
  const blob = (w, d, to) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); to.add(m); }; blob(2.4, 3, team);
  // ---- the two people Babur counted: one to drive the bullocks, one to empty the bucket ----
  const person = (robe, sash, turban, reach) => { const S = '#7a4f35'; return mergeGeometries([
    paint(new THREE.LatheGeometry([[0, 0.12], [0.27, 0.12], [0.25, 0.3], [0.19, 0.7], [0.155, 0.95], [0.19, 1.2], [0.17, 1.34], [0.06, 1.42], [0, 1.43]].map((q) => new THREE.Vector2(...q)), 14).scale(1, 1, 0.78), robe), paint(new THREE.TorusGeometry(0.155, 0.03, 6, 16).rotateX(Math.PI / 2).scale(1, 1, 0.8).translate(0, 0.95, 0), sash), box(0.07, 0.34, 0.02, 0.06, 0.78, 0.16, sash),
    ball(0, 1.54, 0.01, 0.092, 0.115, 0.1, S, 10, 8), ball(0, 1.63, -0.01, 0.135, 0.075, 0.135, turban, 12, 7), ball(0.05, 1.67, -0.03, 0.1, 0.06, 0.1, turban, 8, 6), ball(0, 1.49, 0.09, 0.04, 0.03, 0.03, '#2b1d16', 6, 5),
    ...[-1, 1].flatMap((s) => { const e = [s * 0.27, 1.08 + (reach > 0 ? 0.04 : 0), 0.1], h = [s * (reach > 0 ? 0.16 : 0.24), reach > 0 ? 1.12 : 0.88, reach > 0 ? 0.42 : s > 0 ? 0.32 : 0.12]; return [bar([s * 0.17, 1.3, 0], e, 0.05, robe), bar(e, h, 0.04, robe), ball(...h, 0.042, 0.042, 0.042, S, 7, 5)]; }),
    ...[-1, 1].map((s) => ball(s * 0.08, 0.05, 0.05, 0.05, 0.05, 0.11, '#5a2d1c', 7, 5)), box(0.1, 0.14, 0.1, -0.08, 0.1, 0, S), box(0.1, 0.14, 0.1, 0.08, 0.1, 0, S), ...(reach > 0 ? [] : [bar([0.24, 0.8, 0.28], [0.2, 1.55, 0.62], 0.012, WOOD, 5)])]); };
  const driver = new THREE.Group(), tipper = new THREE.Group(); all.add(driver, tipper); blob(0.9, 0.9, driver); blob(0.9, 0.9, tipper);
  add(person('#e9dfca', '#b0412c', '#c8742c', 0), mat, driver, false); add(person('#c9a25a', '#2d5a52', '#f3ead6', 1), mat, tipper, false);
  tipper.position.set(X - 1.3, TOP + 0.55, 5.6); tipper.rotation.y = 1.15;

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

  const T = 15, a = new THREE.Vector3(), b = new THREE.Vector3(); let show = 0, frontA = 0, frontB = 0, tip = 0;
  const bodies = [...all.children.filter((o) => o.isMesh && o.userData.what), ...[team, driver, tipper].flatMap((q) => q.children.filter((o) => o.userData.what))];
  const zone = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 28).translate(X, 4, -6)); zone.visible = false; zone.userData.what = what; all.add(zone);
  return {
    group: all,
    hits: [zone, ...bodies], group: all,
    show(n) { if (n === 1) frontA = Math.max(frontA, 0.01); if (n < show || !n) { if (n < 1) frontA = 0; if (n < 3) frontB = 0; } show = n; },
    setNight(n) { wet.uniforms.uNight.value = n; },
    update(dt, t, cam) {
      uTime.value = t;
      for (const [m, on] of [[main, show > 0], [leaks, show > 2]]) { const u = m.material.uniforms; u.uShow.value = clamp(u.uShow.value + (on ? dt * 2 : -dt * 2), 0, 1); m.visible = u.uShow.value > 0; }
      if (show > 0) frontA = show === 1 ? Math.min(A, frontA + dt * 5) : Math.min(400, frontA + dt * 44); if (show > 2) frontB = Math.min(400, frontB + dt * 20);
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
