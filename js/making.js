// "Watch it being built": the garden made again from bare ground, in the order the Mughals worked. Nothing is drawn twice:
// the finished garden itself is let down into the earth and brought up again, part by part.
import * as THREE from 'three';

const S = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
export const STEPS = [0, 11, 22, 32, 44, 56]; // when each step begins, in seconds, and when the last one ends

// a: the paths, the walls and gateway, (spare), the terrace · b: the tomb, the planting, whether any of this is going on
const uA = { value: new THREE.Vector4(1, 1, 1, 1) }, uB = { value: new THREE.Vector4(1, 1, 0, 0) };
// kind 1: masonry, where low outer edges belong to the walls and not to the paths
export function rises(m, kind = 0) {
  if (m.userData.rises || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial)) return; m.userData.rises = true;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
  m.customProgramCacheKey = () => `rises ${key}`;
  m.onBeforeCompile = (sh, rd) => {
    before?.call(m, sh, rd); sh.uniforms.uRiseA = uA; sh.uniforms.uRiseB = uB; sh.uniforms.uRiseK = { value: kind };
    sh.vertexShader = 'uniform vec4 uRiseA, uRiseB; uniform float uRiseK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if (uRiseB.z > 0.5) {
        #ifdef USE_INSTANCING
          // plants grow from the ground up, beginning by the gate
          vec3 rp = instanceMatrix[3].xyz;
          if (abs(rp.x) < 59.0 && rp.z < 60.5 && rp.z > -91.0) {
            float g = clamp((uRiseB.y * 1.75 - (60.0 - rp.z) / 150.0 - fract(sin(dot(rp.xz, vec2(12.9, 78.2))) * 437.5) * 0.22) / 0.5, 0.0, 1.0); g = g * g * (3.0 - 2.0 * g);
            transformed = transformed * g - vec3(0.0, (1.0 - g) * (max(rp.y, 0.0) + 0.3) / max(length(instanceMatrix[1].xyz), 0.001), 0.0);
          }
        #else
          vec3 rp = position; float ax = abs(rp.x), tz = abs(rp.z + 75.0), sink = 0.0;
          if (ax < 33.0 && rp.z < -51.0) { if (max(ax, tz) < 12.5 && rp.y > 4.76) sink = (1.0 - uRiseB.x) * 54.0; else sink = (1.0 - uRiseA.w) * 10.0; }
          else if (rp.z > 55.0 && ax < 13.0 && (uRiseK > 0.5 || rp.y > 0.6 || rp.z > 59.0)) sink = (1.0 - uRiseA.y) * 27.0;
          else if (max(ax, max(rp.z - 2.0, -rp.z - 32.0)) > 57.0 && (uRiseK > 0.5 || rp.y > 0.6)) sink = (1.0 - uRiseA.y) * 27.0;
          else sink = 2.4 * (1.0 - smoothstep(0.0, 1.0, uRiseA.x * 1.5 - length(rp.xz) / 180.0));
          if (ax < 70.0 && rp.z < 78.0 && !(rp.x < -59.9 && rp.z > -34.0 && rp.z < 28.0)) transformed.y -= sink; // not the water lift, outside the west wall
        #endif
      }`);
  };
}

export function createMaking(scene, { earth, lawn, ground, water, soft, extras, works, relight }) {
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
  const M = {
    on: false, sun: 1, t: 0,
    start() { if (!M.on) for (const e of extras) e.userData.shown = e.visible; M.on = true; uB.value.z = 1; M.at(0); },
    at(t) {
      M.t = t; const [, a, b, c, d] = STEPS;
      uA.value.set(S(t, a + 0.3, a + 8.5), S(t, b + 0.2, b + 8), 1, S(t, c - 0.6, c + 3.4)); uB.value.x = S(t, c + 2.4, c + 10.4); uB.value.y = clamp((t - d - 0.3) / 9, 0, 1);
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
      if (!M.on) return; M.on = false; M.at(99); water.uniforms.uFlow.value = 1e4; uA.value.set(1, 1, 1, 1); uB.value.set(1, 1, 0, 0); M.sun = 1; strings.visible = soil.visible = false; lawn.visible = fountains.visible = true;
      for (const e of extras) e.visible = e.userData.shown; relight();
    },
  };
  return M;
}
