// "How it was built": the garden made again from bare ground, in the order the Mughals worked. Nothing is drawn twice: the
// buildings are the finished ones, pressed down flat at the height the work has reached, so they go up course by course.
import * as THREE from 'three';
import { mergeGeometries } from './BufferGeometryUtils.js';

const S = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
export const STEPS = [0, 11, 22, 32, 48, 60]; // when each step begins, in seconds, and when the last one ends

// a: the paths, how high the walls and gateway stand, (spare), the terrace · b: the tomb, the planting, whether any of this is going on
const uA = { value: new THREE.Vector4(1, 99, 1, 99) }, uB = { value: new THREE.Vector4(99, 1, 0, 0) };
// raw brickwork, for the unfinished tops and the scaffolding
const BRICK = `vec3 brickwork(vec2 p){ p *= vec2(1.1, 2.2); float r = floor(p.y); p.x += 0.5 * mod(r, 2.0); vec2 i = vec2(floor(p.x), r), f = abs(fract(p) - 0.5); float h = fract(sin(dot(i, vec2(12.9, 78.2))) * 43758.5);
  float w = max(fwidth(p.x), fwidth(p.y)), far = smoothstep(0.35, 1.1, w); return mix(vec3(0.42, 0.155, 0.085) * mix(0.75 + 0.5 * h, 1.0, far), vec3(0.52, 0.36, 0.25), mix(smoothstep(0.42 - w * 0.5, 0.46, max(f.x, f.y)), 0.22, far)); }\n`;
// kind 1: masonry, where low outer edges belong to the walls and not to the paths; tile: how many metres one picture of its stone covers;
// plant: grows, one by one, instead of being built
export function rises(m, kind = 0, tile = 0, plant = false) {
  if (m.userData.rises || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial)) return; m.userData.rises = true;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.customProgramCacheKey = () => `rises ${key}`;
  m.onBeforeCompile = (sh, rd) => {
    before?.call(m, sh, rd); sh.uniforms.uRiseA = uA; sh.uniforms.uRiseB = uB; sh.uniforms.uRiseK = { value: new THREE.Vector2(kind, tile ? 1 / tile : 0) };
    const top = plant ? '' : 'varying vec3 vCore;\n';
    if (!plant) sh.fragmentShader = top + BRICK + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vCore.z > 0.99) diffuseColor.rgb = brickwork(vCore.xy); // the unfinished top: a brick core, waiting for its stone`);
    sh.vertexShader = top + 'uniform vec4 uRiseA, uRiseB; uniform vec2 uRiseK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${plant ? '' : 'vCore = vec3(0.0);'}
      if (uRiseB.z > 0.5) {
        ${plant ? `
          // plants grow from the ground up, beginning by the gate
          vec3 rp = instanceMatrix[3].xyz;
          if (abs(rp.x) < 59.0 && rp.z < 60.5 && rp.z > -91.0) {
            float g = clamp((uRiseB.y * 1.75 - (60.0 - rp.z) / 150.0 - fract(sin(dot(rp.xz, vec2(12.9, 78.2))) * 437.5) * 0.22) / 0.5, 0.0, 1.0); g = g * g * (3.0 - 2.0 * g);
            transformed = transformed * g - vec3(0.0, (1.0 - g) * (max(rp.y, 0.0) + 0.3) / max(length(instanceMatrix[1].xyz), 0.001), 0.0);
          }
        ` : `
          vec3 rp = position; float ax = abs(rp.x), tz = abs(rp.z + 75.0), lim = 999.0, sink = 0.0; bool stone = uRiseK.x > 0.5;
          if (ax < 33.0 && rp.z < -51.0 && (stone || rp.y > 0.02)) lim = max(ax, tz) < 12.5 && rp.y > 4.76 ? uRiseB.x : uRiseA.w;
          else if (rp.z > 55.0 && ax < 13.0 && (stone || rp.y > 0.6 || rp.z > 59.0)) lim = uRiseA.y;
          else if (max(ax, max(rp.z - 2.0, -rp.z - 32.0)) > (max(rp.z - 55.0, -86.0 - rp.z) > 0.0 ? 53.0 : 57.0) && (stone || rp.y > 0.6)) lim = uRiseA.y;
          else sink = 2.4 * (1.0 - smoothstep(0.0, 1.0, uRiseA.x * 1.5 - length(rp.xz) / 180.0));
          if (ax < 70.0 && rp.z < 78.0 && !(rp.x < -59.9 && rp.z > -34.0 && rp.z < 28.0)) { // not the water lift, outside the west wall
            transformed.y -= sink;
            if (rp.y > lim) { // what is still to come lies flat on top, the next course uppermost
              transformed.y = lim - min((rp.y - lim) * 0.012, 0.35); vCore = vec3(rp.xz, 1.0);
              #ifdef USE_MAP
                if (abs(normal.y) < 0.5) vMapUv.y -= (rp.y - transformed.y) * uRiseK.y; // the courses already laid keep their size
              #endif
              #ifdef USE_BUMPMAP
                if (abs(normal.y) < 0.5) vBumpMapUv.y -= (rp.y - transformed.y) * uRiseK.y;
              #endif
            }
          }`}
      }`);
  };
}

// brick scaffolding round the tomb: Tavernier was told that wood was too scarce for any other kind
function scaffolding(scene, low) {
  const geos = [], box = (w, h, d, x, y, z) => geos.push(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)), Y = 4.5, H = 13.8, Z = -75;
  // on each side an arcade four storeys high, tied back by floors to work from
  const face = new THREE.Shape([[-14, 0], [14, 0], [14, H], [-14, H]].map((q) => new THREE.Vector2(...q)));
  for (const y of [0, 3.5, 7, 10.5]) for (let i = 0; i < 7; i++) { const x = -12 + i * 4, w = 1.3, h = y ? 2.75 : 2.9, q = new THREE.Path(); q.moveTo(x - w, y ? y + 0.1 : 0.02); q.lineTo(x - w, y + h - 1.1); q.quadraticCurveTo(x - w, y + h - 0.35, x, y + h); q.quadraticCurveTo(x + w, y + h - 0.35, x + w, y + h - 1.1); q.lineTo(x + w, y ? y + 0.1 : 0.02); q.closePath(); face.holes.push(q); }
  for (let s = 0; s < 4; s++) {
    const n = geos.length; geos.push(new THREE.ExtrudeGeometry(face, { depth: 0.7, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, 13.3));
    for (const y of [3.1, 6.6, 10.1, 13.5]) box(26.6, 0.32, 2.4, 0, y, 12.2);
    for (const g of geos.slice(n)) g.rotateY(s * Math.PI / 2).translate(0, Y, Z);
  }
  // and a narrower ring standing on the roof, round the drum and the dome
  const n = geos.length, N = 14; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * 6.2832; geos.push(new THREE.BoxGeometry(0.9, 15.5, 1).rotateY(-a).translate(Math.cos(a) * 9.4, 7.75, Math.sin(a) * 9.4)); }
  for (const y of [3.6, 7.4, 11.2, 15.1]) geos.push(new THREE.LatheGeometry([[8.1, 0], [9.9, 0], [9.9, 0.6], [8.1, 0.6], [8.1, 0]].map((q) => new THREE.Vector2(...q)), low ? 20 : 32).translate(0, y - 0.3, 0));
  for (const g of geos.slice(n)) g.translate(0, Y + 13.5, Z);
  const uTop = { value: 0 }, mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uTop = uTop;
    sh.vertexShader = 'uniform float uTop; varying vec3 vAt; varying vec3 vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if (position.y > uTop) transformed.y = uTop < 18.0 && length(position.xz + vec2(0.0, 75.0)) < 10.4 ? 0.0 : uTop - min((position.y - uTop) * 0.01, 0.2); vAt = transformed; vUp = normal;');
    sh.fragmentShader = 'varying vec3 vAt; varying vec3 vUp;\n' + BRICK + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = brickwork(abs(vUp.y) > 0.5 ? vAt.xz : vec2(vAt.x + vAt.z, vAt.y)) * 1.15;'); };
  const m = new THREE.Mesh(mergeGeometries(geos.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), mat); m.visible = false; m.frustumCulled = false; scene.add(m);
  return { mesh: m, to(y) { uTop.value = y; m.visible = y > Y + 0.1; } };
}

// the people at work, as tall as people are: carrying along the paths and up the steps, on the scaffolding and on top of the walls
function labourers(scene, heightAt, low) {
  const part = (g, k) => { const q = g.toNonIndexed(); q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count * 3 }, (_, i) => k[i % 3]), 3)); return q; };
  const skin = [0.36, 0.17, 0.09], cloth = [2, 2, 2], white = [1.3, 1.24, 1.1], straw = [0.72, 0.45, 0.2]; // cloth takes each person's own colour
  const limb = (x0, y0, z0, x1, y1, z1, r, k) => { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = v.length(); return part(new THREE.CylinderGeometry(r, r, l, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), k); };
  const geo = mergeGeometries([limb(-0.1, 0, 0.2, -0.08, 0.72, 0, 0.055, skin), limb(0.1, 0, -0.2, 0.08, 0.72, 0, 0.055, skin), part(new THREE.CylinderGeometry(0.16, 0.27, 0.5, 8).scale(1, 1, 0.75).translate(0, 0.72, 0), white),
    part(new THREE.CylinderGeometry(0.22, 0.15, 0.46, 8).scale(1, 1, 0.65).translate(0, 1.16, 0), cloth), part(new THREE.SphereGeometry(0.21, 8, 5).scale(1, 0.4, 0.65).translate(0, 1.39, 0), cloth), part(new THREE.SphereGeometry(0.105, 7, 6).translate(0, 1.54, 0.01), skin), part(new THREE.SphereGeometry(0.14, 8, 5).scale(1, 0.6, 1).translate(0, 1.64, 0), white),
    ...[-1, 1].flatMap((q) => [limb(q * 0.21, 1.36, 0, q * 0.34, 1.56, 0.03, 0.045, cloth), limb(q * 0.34, 1.56, 0.03, q * 0.24, 1.82, 0, 0.036, skin)]), part(new THREE.CylinderGeometry(0.29, 0.17, 0.2, 9).translate(0, 1.82, 0), straw)]);
  const n = low ? 90 : 170, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(geo, mat, n), COL = ['#e9dfcb', '#d9c9a8', '#c98f4a', '#b5623c', '#8d9a78', '#f1ead9', '#a9764f'];
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = color.r > 1.5 ? instanceColor * 1.35 : color;'); };
  let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), c = new THREE.Color(), list = [];
  for (let i = 0; i < n; i++) { mesh.setColorAt(i, c.set(COL[(r() * COL.length) | 0])); const u = i / n; list.push({ kind: u < 0.34 ? 'road' : u < 0.52 ? 'wall' : u < 0.7 ? 'floor' : u < 0.86 ? 'top' : 'scaffold', a: r(), b: r(), c: r(), v: 0.8 + r() * 0.5, s: r() < 0.5 ? -1 : 1 }); }
  mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
  const o = new THREE.Object3D(), square = (k, R) => { k = (k % 1 + 1) % 1 * 4; const s = k | 0, f = (k - s) * 2 - 1; return [[f * R, R, Math.PI / 2], [R, -f * R, Math.PI], [-f * R, -R, -Math.PI / 2], [-R, f * R, 0]][s]; };
  return { mesh, to(t, { walls, tomb, scaffold, come, go }) {
    mesh.visible = come > 0 && go < 1; if (!mesh.visible) return;
    list.forEach((q, i) => {
      let x = 0, y = 0, z = 0, turn = 0, on = q.c < come && q.b >= go;
      if (q.kind === 'road') { const L = 118, d = (q.a * L * 2 + t * q.v * 2.4) % (L * 2), back = d > L, m = back ? L * 2 - d : d; x = (back ? 1 : -1) * (2.1 + q.b * 2.2); z = 59 - m; if (Math.abs(z) < 11) x = Math.sign(x) * Math.max(Math.abs(x), 8.6); turn = back ? 0 : Math.PI; y = z < -51 && tomb < 4.4 ? 0 : heightAt(x, z); if (tomb < 4.4 && z < -50.5) on = false; }
      else if (q.kind === 'wall') { const side = q.a < 0.36 ? -1 : q.a < 0.72 ? 1 : 0; const w = Math.sin(t * 0.25 * q.v + q.c * 40) * 5; if (side) { x = side * (55.6 - q.b); z = 52 - q.c * 134 + w; turn = Math.cos(t * 0.25 * q.v + q.c * 40) > 0 ? 0 : Math.PI; } else { x = q.s * (8 + q.c * 42) + w; z = 57.2 - q.b; turn = Math.cos(t * 0.25 * q.v + q.c * 40) > 0 ? Math.PI / 2 : -Math.PI / 2; } on = on && walls > 0 && tomb < 4.4; if (z < -57 && Math.abs(x) < 33) on = false; }
      else if (q.kind === 'floor') { const [a, b, w] = square(q.a + q.s * t * q.v * 0.011, 16.4 + q.b * 4); x = a; z = -75 + b; if (Math.abs(b) > 14.6) z = -75 + Math.sign(b) * Math.min(Math.abs(b), 14.6 + q.b * 1.6); y = 4.5; turn = q.s > 0 ? w : w + Math.PI; on = on && tomb > 4.4; }
      else if (q.kind === 'top') { const w = t * 0.35 * q.v + q.a * 30, R = tomb < 17 ? 8.8 : 0; x = Math.sin(w * 0.5 + q.b * 9) * R; z = -75 + Math.cos(w * 0.37 + q.c * 7) * R; y = tomb - 0.02; turn = w; on = on && tomb > 5 && tomb < 17; }
      else { const roof = q.a > 0.5 && tomb > 18, lv = roof ? [3.9, 7.7, 11.5, 15.4] : [3.42, 6.92, 10.42, 13.82], base = roof ? 18 : 4.5, fit = lv.filter((h) => base + h < scaffold - 0.2); on = on && fit.length > 0; if (on) { const k = q.b + q.s * t * q.v * (roof ? 0.02 : 0.012); y = base + fit[Math.min(fit.length - 1, (q.c * fit.length) | 0)]; if (roof) { const a = k * 6.2832; x = Math.cos(a) * 9; z = -75 + Math.sin(a) * 9; turn = -a + (q.s > 0 ? 0 : Math.PI); } else { const [a, b, w] = square(k, 13); x = a; z = -75 + b; turn = q.s > 0 ? w : w + Math.PI; } } }
      o.position.set(x, y + Math.abs(Math.sin(t * 5 * q.v + i)) * 0.05, z); o.rotation.y = turn; o.scale.setScalar(on ? 1.08 : 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  } };
}

export function createMaking(scene, { earth, lawn, ground, water, soft, extras, works, relight, heightAt, low }) {
  // the plan, pulled out in gold string across the bare earth
  const runs = [];
  const line = (ax, az, bx, bz, t0, dur) => runs.push({ ax, az, bx, bz, t0, dur });
  line(0, 58, 0, -58, 0.8, 2.6); line(-57, 0, 57, 0, 1.6, 2.6);
  for (const s of [-1, 1]) { line(s * 57, 58, s * 57, -88, 3, 2.6); line(0, s > 0 ? 58 : -88, 57, s > 0 ? 58 : -88, 3.4, 1.8); line(0, s > 0 ? 58 : -88, -57, s > 0 ? 58 : -88, 3.4, 1.8); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { line(s * 28.5, 0, s * 28.5, e * 56, 4.8, 1.9); line(0, e * 28, s * 57, e * 28, 5.2, 1.9); }
  for (const s of [-1, 1]) { line(s * 32, -88, s * 32, -58, 6.2, 1.4); line(0, -58, s * 32, -58, 6.4, 1.2); line(s * 10, -85, s * 10, -65, 7.2, 1); line(-s * 10, -75 + s * 10, s * 10, -75 + s * 10, 7.2, 1); }
  const mat = new THREE.MeshBasicMaterial({ color: '#ffd873', toneMapped: false, fog: false }), strings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 1), mat, runs.length);
  strings.frustumCulled = false; strings.visible = false; scene.add(strings);
  const o = new THREE.Object3D(), softly = soft.map((m) => ({ m, k: m.material.opacity }));
  // bare earth over the lawn, until the grass is sown
  const soilMat = new THREE.MeshLambertMaterial({ map: earth, transparent: true }), soil = new THREE.Mesh(new THREE.PlaneGeometry(ground.x1 - ground.x0, ground.z1 - ground.z0).rotateX(-Math.PI / 2).translate(0, -0.33, (ground.z0 + ground.z1) / 2), soilMat);
  soil.visible = false; soil.renderOrder = -1; scene.add(soil);
  const scaffold = scaffolding(scene, low), people = labourers(scene, heightAt, low);
  const M = {
    on: false, sun: 1, t: 0,
    start() { if (!M.on) for (const e of extras) e.userData.shown = e.visible; M.on = true; uB.value.z = 1; M.at(0); },
    at(t) {
      M.t = t; const [, a, b, c, d] = STEPS;
      // heights are in metres: a wall of thirteen, the terrace, then the tomb, from its floor to the tip of the finial
      const even = (q) => q * 0.75 + 0.25 * q * q * (3 - 2 * q), walls = -0.6 + 19 * even(clamp((t - b - 0.2) / 8.6, 0, 1)), floor = -0.6 + 6.4 * even(clamp((t - c + 0.4) / 3, 0, 1));
      const built = clamp((t - c - 2.8) / 9.4, 0, 1), tomb = Math.min(floor - 0.3, 4.3) + 37 * even(built), down = clamp((t - c - 12.4) / 2.9, 0, 1), stage = t < c + 2.6 ? 0 : Math.min(tomb + 1.6, 34) * (1 - down) + 4.4 * down;
      uA.value.set(S(t, a + 0.3, a + 8.5), walls, 1, floor); uB.value.x = built < 1 ? tomb : 99; uB.value.y = clamp((t - d - 0.3) / 9, 0, 1);
      scaffold.to(stage); people.to(t, { walls: t > b ? walls : 0, tomb: t < c + 2.8 ? 0 : tomb, scaffold: stage, come: S(t, a + 6, b + 1.5), go: S(t, d - 1.5, d + 2.5) });
      water.uniforms.uFlow.value = 72 * clamp((t - a - 3) / 7, 0, 1) ** 1.3; M.sun = S(t, d + 3, d + 10);
      soilMat.opacity = 1 - S(t, d, d + 6.5); soil.visible = soilMat.opacity > 0.01; soilMat.transparent = lawn.visible = soilMat.opacity < 1; for (const q of softly) q.m.material.opacity = q.k * M.sun;
      const thick = 0.62 * (1 - S(t, d, d + 3)); strings.visible = thick > 0.01;
      runs.forEach((q, i) => { const k = S(t, q.t0, q.t0 + q.dur), x = q.ax + (q.bx - q.ax) * k, z = q.az + (q.bz - q.az) * k, L = Math.hypot(x - q.ax, z - q.az);
        o.position.set((q.ax + x) / 2, -0.24, (q.az + z) / 2); o.rotation.y = Math.atan2(x - q.ax, z - q.az); o.scale.set(k > 0 ? thick : 0, 1, L); o.updateMatrix(); strings.setMatrixAt(i, o.matrix); });
      strings.instanceMatrix.needsUpdate = true; relight();
    },
    // called last in every frame: nobody is in the garden while it is being made, but the well is there with the water
    hide(fountains) { for (const e of extras) e.visible = e === works && M.t > STEPS[1] + 1; fountains.visible = M.t > STEPS[1] + 9.5; },
    end(fountains) {
      if (!M.on) return; M.on = false; M.at(99); water.uniforms.uFlow.value = 1e4; uA.value.set(1, 99, 1, 99); uB.value.set(99, 1, 0, 0); scaffold.mesh.visible = people.mesh.visible = false; M.sun = 1; strings.visible = soil.visible = false; lawn.visible = fountains.visible = true;
      for (const e of extras) e.visible = e.userData.shown; relight();
    },
  };
  return M;
}
