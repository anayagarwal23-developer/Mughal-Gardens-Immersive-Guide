import * as THREE from 'three';
import { createGarden, heightAt, floorAt, clampWalk, avoidTrees, WALL_IN, TOMB, walkRoute, smoothWay, stepWalk, CANOPY, onCarpet } from './garden.js';
import { STEPS } from './making.js';
import { MAKING, WATER, TOUR, PLACES, FLORA, GARDENS, describe } from './content.js';
import { PAGE, drawPage } from './postcard.js';
import { planSVG, floraSVG, realMapSVG } from './drawings.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const isPhone = matchMedia('(pointer: coarse)').matches;
const lowPower = isPhone && (navigator.hardwareConcurrency || 4) <= 4;

let G;
try {
  G = createGarden(canvas, { lowPower, maxPR: lowPower ? 1.5 : isPhone ? 1.75 : 2 });
} catch (e) {
  console.error(e);
  $('#loading').classList.add('hidden');
  $('#nogl').classList.remove('hidden');
  throw e;
}
const { renderer, scene, camera } = G;
const EYE = 1.65;

// ---------------- camera state ----------------
let mode = 'overview'; // overview | walk | fly | tour
const orbit = { yaw: 0.65, pitch: 0.62, dist: 175, target: new THREE.Vector3(0, 0, -14) };
let baseFov = 64;
const walk = { x: 0, z: 55, yaw: 0, pitch: 0.06, y: EYE, tx: null, tz: null, pace: 0, spin: 0 };
let fly = null;
let lastInput = performance.now();

function placeOrbit() {
  const { yaw, pitch, dist, target } = orbit;
  camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(target);
}
// Arriving. The doors of the drawn gate open and we go in through its arch, which looks out over the whole garden from
// above, and come to rest there with the first screen. A tap takes us straight in.
const arrival = { t: -1, len: 2.9 };
const arriving = () => arrival.t >= 0;
const smooth5 = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * k * (k * (6 * k - 15) + 10); }; // starts and stops without a jolt
const heavy = (k) => { k = Math.min(1, Math.max(0, k)); return 1 - Math.pow(1 - k, 2.2) * (1 + 1.2 * k); }; // heavy doors: slow to start, easing to a stop
function placeArrival(dt) {
  arrival.t += dt; if (arrival.drawing) arrival.drawing(arrival.t);
  const near = orbit.dist; orbit.dist *= 1.5 - 0.5 * smooth5((arrival.t - 0.7) / (arrival.len - 0.7)); placeOrbit(); orbit.dist = near;
  if (arrival.t >= 2.1) document.body.classList.remove('arriving'); // the title and buttons come up as the arch passes
  if (arrival.t >= arrival.len) endArrival();
}
function endArrival() { if (!arriving()) return; arrival.t = -1; arrival.drawing = null; $('#loading')?.remove(); document.body.classList.remove('arriving'); placeOrbit(); }
function startArrival() { arrival.t = 0; arrival.drawing = openDrawing(); document.body.classList.add('arriving'); placeArrival(0); }
// The drawn gate, frame by frame. Its arch is cut right through the dark screen, so once the doors are open the garden
// itself is on the other side. In the drawing the arch runs from 50 to 150 across and stands on 210.
function openDrawing() {
  const el = $('#loading'), svg = el.querySelector('.gate'), box = el.querySelector('.gatebox'), dark = el.querySelector('.dark'), halo = el.querySelector('.halo'), words = el.querySelector('p');
  const b = box.getBoundingClientRect(), u0 = b.width / 200, W = innerWidth, H = innerHeight, x0 = b.left + 100 * u0, y0 = b.top + 140 * u0;
  box.style.height = b.height + 'px';
  const NS = 'http://www.w3.org/2000/svg', all = document.createElementNS(NS, 'g'); all.append(...svg.childNodes); svg.append(all); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const beyond = svg.querySelector('.beyond'), leaves = [...svg.querySelectorAll('.leaf')].map((g, i) => {
    g.replaceChildren(...[['#4d2c19', 'none', 0], ['none', '#2c170b', 1], ['none', '#d9a94e', 3], ['#1a0d06', 'none', 0]].map(([fill, stroke, w]) => { const p = document.createElementNS(NS, 'path'); for (const [k, v] of Object.entries({ fill, stroke, 'stroke-width': w, 'stroke-linecap': w === 3 ? 'round' : 'butt' })) p.setAttribute(k, v); return p; }));
    return { hinge: i ? 150 : 50, side: i ? -1 : 1, paths: [...g.children] };
  });
  // each leaf turns away from us on its hinge, drawn in true perspective
  const swing = (th) => { for (const { hinge, side, paths } of leaves) {
    const P = (d, y) => { const f = 1 / (1 + d * Math.sin(th) / 150); return `${(hinge + side * d * Math.cos(th) * f + side * (1 - f) * (50)).toFixed(2)} ${(146 + (y - 146) * f).toFixed(2)}`; };
    const face = `M${P(0, 40)}L${P(50, 40)}L${P(50, 212)}L${P(0, 212)}Z`; let lines = '', studs = '';
    for (const d of [12.5, 25, 37.5, 49.5]) lines += `M${P(d, 40)}L${P(d, 212)}`;
    for (const y of [106, 130, 154, 178, 200]) for (let i = 0; i < 5; i++) studs += `M${P(6 + i * 8.5, y)}h.01`;
    paths[0].setAttribute('d', face); paths[1].setAttribute('d', lines); paths[2].setAttribute('d', studs); paths[3].setAttribute('d', face); paths[3].setAttribute('opacity', 0.45 * Math.sin(th));
  } };
  // how far in until the arch has passed the edges of the screen
  const past = 1.15 * Math.max((1.28 * W + H) / 184, H / 140), S = THREE.MathUtils.smoothstep;
  el.classList.add('open');
  return (t) => {
    const k = smooth5((t - 0.95) / 1.75);
    if (k >= 1) { arrival.drawing = null; el.remove(); return; }
    swing(1.38 * heavy((t - 0.1) / 1.5));
    const u = u0 * Math.pow(past / u0, k), c = smooth5(k * 1.6), x = x0 + (W / 2 - x0) * c, y = y0 + (H / 2 - y0) * c;
    all.setAttribute('transform', `translate(${x} ${y}) scale(${u}) translate(-100 -140)`);
    const q = (px, py) => `${(x + (px - 100) * u).toFixed(1)} ${(y + (py - 140) * u).toFixed(1)}`;
    dark.style.clipPath = `path(evenodd, "M-2 -2H${W + 2}V${H + 2}H-2ZM${q(50, 210)}L${q(50, 112)}C${q(50, 86)} ${q(74, 74)} ${q(100, 48)}C${q(126, 74)} ${q(150, 86)} ${q(150, 112)}L${q(150, 210)}Z")`;
    beyond.setAttribute('opacity', 1 - S(t, 0.55, 1.25)); halo.style.opacity = 1 - S(t, 0.8, 1.3); words.style.opacity = 1 - S(t, 0.8, 1.2);
  };
}
function placeWalk() {
  camera.position.set(walk.x, walk.y, walk.z);
  camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
}
function lookToYawPitch(from, to) {
  const d = new THREE.Vector3().subVectors(to, from).normalize();
  return [Math.atan2(-d.x, -d.z), Math.asin(THREE.MathUtils.clamp(d.y, -1, 1))];
}
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function flyTo(pos, look, dur, done) {
  const to = new THREE.Vector3(...pos), lk = new THREE.Vector3(...look);
  const m = new THREE.Matrix4().lookAt(to, lk, new THREE.Vector3(0, 1, 0));
  const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
  const from = camera.position.clone();
  const dist = from.distanceTo(to);
  dur = dur ?? THREE.MathUtils.clamp(dist / 28, 1.6, 4.5);
  // arc upward for long flights so we don't go through buildings
  const lift = Math.min(dist * 0.25, 40) * (Math.max(from.y, to.y) < 30 ? 1 : 0.3);
  fly = { from, to, q0: camera.quaternion.clone(), q1, t: 0, dur, lift, done };
}

// ---------------- input ----------------
const pointers = new Map();
let down = null, pinch0 = 0;
const lookVel = { x: 0, y: 0 };      // keeps the view gliding a little after a swipe
let lastMoveT = 0;
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch { /* some browsers refuse for synthetic or stale pointers */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); down = null; }
  lookVel.x = lookVel.y = 0;
  lastInput = performance.now(); Sound.start();
});
function turnView(dx, dy) {
  const k = 0.0042 * (isPhone ? 1.25 : 1) * (camera.fov / 64);
  if (mode === 'overview' || mode === 'making') { orbit.yaw -= dx * k; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * k, 0.12, 1.45); }
  else if (mode === 'walk') { walk.yaw += dx * k * 0.9; walk.pitch = THREE.MathUtils.clamp(walk.pitch + dy * k * 0.9, -1.0, 0.9); walk.autoTurn = false; present = null; }
  else if ((mode === 'tour' || mode === 'water') && tourView && !fly && !sliced) { tourView.yaw = THREE.MathUtils.clamp(tourView.yaw + dx * k * 0.9, -1.3, 1.3); tourView.pitch = THREE.MathUtils.clamp(tourView.pitch + dy * k * 0.9, -0.5, 0.5); }
}
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y, now = performance.now();
  p.x = e.clientX; p.y = e.clientY; lastInput = now;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0) {
      if (mode === 'overview' || mode === 'making') orbit.dist = THREE.MathUtils.clamp(orbit.dist * pinch0 / d, 45, 300);
      else if (mode === 'walk') { walk.fov = THREE.MathUtils.clamp(walk.fov * pinch0 / d, 30, 75); present = null; presentZoom = false; }
    }
    pinch0 = d; return;
  }
  if (down) down.moved += Math.abs(dx) + Math.abs(dy);
  if (down && down.moved < 10) return; // not a drag yet: it may still be a tap
  turnView(dx, dy);
  const ddt = Math.max(8, now - lastMoveT); lastMoveT = now;
  lookVel.x = lookVel.x * 0.5 + (dx / ddt) * 0.5; lookVel.y = lookVel.y * 0.5 + (dy / ddt) * 0.5;
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch0 = 0;
  if (down && e.type === 'pointerup' && down.moved < 10 && performance.now() - down.t < 600) { lookVel.x = lookVel.y = 0; onTap(e.clientX, e.clientY); }
  if (performance.now() - lastMoveT > 80) lookVel.x = lookVel.y = 0; // finger stopped before lifting
  if (pointers.size === 0) down = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); lastInput = performance.now();
  if (mode === 'overview' || mode === 'making') orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 45, 300);
  else if (mode === 'walk') { walk.fov = THREE.MathUtils.clamp(walk.fov * Math.exp(e.deltaY * 0.001), 30, 75); present = null; presentZoom = false; }
}, { passive: false });

// keyboard, for computers: arrows or WASD to walk and turn
const keys = new Set();
addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD])/.test(e.code) && !e.target.closest?.('input,textarea')) { keys.add(e.code); lastInput = performance.now(); } });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const marker = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false }));
const picked = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
picked.renderOrder = 5;
scene.add(marker, picked);
// a faint line of dots showing the way you are about to walk. The nearest dot is the last one, so passing it just means drawing one fewer.
const trail = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.8, depthWrite: false }), 140);
trail.count = 0; trail.frustumCulled = false; scene.add(trail);
const trailAt = [];
function layTrail(points) {
  trailAt.length = 0;
  let [px, pz] = [walk.x, walk.z], next = 2.4, gone = 0; // the first dot sits a little ahead of your feet
  for (const [qx, qz] of points) {
    const d = Math.hypot(qx - px, qz - pz);
    for (; next < gone + d; next += 1.15) { const k = (next - gone) / d; trailAt.push([px + (qx - px) * k, pz + (qz - pz) * k]); }
    gone += d; px = qx; pz = qz;
  }
  while (trailAt.length && Math.hypot(trailAt.at(-1)[0] - px, trailAt.at(-1)[1] - pz) < 0.9) trailAt.pop(); // leave the ring clear
  trailAt.length = Math.min(trailAt.length, 140); trailAt.reverse();
  const m = new THREE.Matrix4(); trailAt.forEach(([x, z], i) => trail.setMatrixAt(i, m.makeTranslation(x, floorAt(x, z) + 0.05, z)));
  trail.count = trailAt.length; trail.instanceMatrix.needsUpdate = true;
}

const WALKABLE = new Set(['path', 'lawn', 'tomb-floor', 'steps']);
// the walk hint comes back each time you start walking (and after an info card closes) until you have walked twice by tapping
let hintShown = true, walkLearned = false, walkTaps = 0;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const WALK_HINT = finePointer
  ? '<b>Click anywhere</b> to walk there&ensp;·&ensp;<b>Drag</b> to look&ensp;·&ensp;<b>Arrow keys</b> move'
  : '<b>Tap anywhere</b> to walk there&ensp;·&ensp;<b>Drag</b> to look around';
if (finePointer) $('#hint').innerHTML = '<b>Drag</b> to look&ensp;·&ensp;<b>Scroll</b> to zoom&ensp;·&ensp;<b>Click</b> anything to learn about it';
const LOOK_HINT = $('#hint').innerHTML;
// how far back to stand to look at each kind of thing
const STAND = { peacock: 6.2, rose: 1.8, tulip: 1.8, narcissus: 1.8, iris: 1.8, jasmine: 1.8, shrub: 2.2, lawn: 3, cypress: 4.5, mango: 5, orange: 4.5, pomegranate: 4, chinar: 8, elephant: 6, fountain: 6, lotus: 4.5, pool: 9, qfountain: 5, channel: 3, wall: 6, tower: 10, gate: 16, 'chhatri-gate': 18, steps: 8, terrace: 9, 'terrace-top': 6, tomb: 26, dome: 34, chhatri: 30, cenotaph: 3.4, 'tomb-inside': 4, peacock: 4.2, canopy: 7, fruit: 1.7, ewer: 1.7, book: 1.5 };

// at night, a tap on the sky sends up a firework that bursts just there
let rainSeen = false;
const indoors = () => mode === 'walk' && camera.position.y > 4.5 && Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z - TOMB.z)) < TOMB.half;
function skyTap(r) {
  if (hour < 1.3 && (mode === 'walk' || mode === 'overview')) { // by day it brings a monsoon shower, and the peacocks dance
    if (!G.storm.start()) return;
    rainSeen = true; Sound.start(); toast('A monsoon shower. In this season peacocks spread their tails and dance', 5200); setTimeout(() => { for (const h of G.peacocks.hits) G.peacocks.court(h); }, 6500);
    setTimeout(() => { if (G.storm.on && !night && mode !== 'tour' && !card.classList.contains('open')) toast('Look for the rainbow, opposite the sun', 4600); }, 23000);
    return;
  }
  if (hour < 1.3 || mode === 'fly') return;
  Sound.start(); const k = 150 / Math.max(0.2, Math.hypot(r.direction.x, r.direction.z)), p = r.at(Math.min(k, 190), new THREE.Vector3());
  G.fireworks.launch(p.x, Math.max(34, p.y), p.z, 22 + Math.random() * 8);
}

// ---- follow the water: five short steps, told on the info card, from the well to the roots of the trees ----
let water = -1, sliced = 0; // sliced: how far the garden is cut open, 0 to 1
const cutTags = $('#cutTags'); cutTags.innerHTML = WATER.find((s) => s.labels).labels.map(([name]) => `<span><b>${name}</b></span>`).join('');
// the line across the top of a story's card: one part for each step, filled as far as you have come; tap a part to go to it
const stepLine = $('#cardSteps');
function showSteps(list, i, go) {
  stepLine.hidden = $('#cardBack').hidden = !list; if (!list) return;
  if (stepLine.children.length !== list.length) stepLine.innerHTML = list.map(() => '<button><i></i></button>').join('');
  [...stepLine.children].forEach((b, k) => { b.setAttribute('aria-label', `Step ${k + 1}: ${list[k].title}`); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.onclick = () => go(k); });
  $('#cardBack').disabled = i === 0; $('#cardBack').onclick = () => { if (i > 0) go(i - 1); };
}
const fillSteps = (far) => [...stepLine.children].forEach((b, k) => { b.firstChild.style.transform = `scaleX(${THREE.MathUtils.clamp(far(k), 0, 1).toFixed(3)})`; });
function followWater(i = 0) {
  const s = WATER[i], v = (innerWidth < innerHeight && s.phone) || s; closeAll(true); Sound.start(); water = i; tourView = null;
  openCard({ name: s.title, kind: `The water’s journey · ${i + 1} of ${WATER.length}`, text: s.text }, { water: true }); fillSteps((k) => (k <= i ? 1 : 0));
  setMode('fly'); G.works.show(i); cardLift = { off: 0, side: panelsAtSide() };
  flyTo(v.pos, v.look, THREE.MathUtils.clamp(camera.position.distanceTo(new THREE.Vector3(...v.pos)) / 40, 1.6, 3.2), () => { setMode('water'); setTourView(v); });
}
function endWater() { if (water < 0) return; water = -1; G.works.show(0); if (mode === 'water' || mode === 'fly') { fly = null; tourView = null; enterOverview(); } }

// ---- watch it being built: the garden comes up out of bare ground in five steps; the card tells each one ----
let making = -1, makingT = 0, makingTo = 0, seeking = false; // seeking: running on, or back, to the step that was asked for
function startMaking() {
  closeAll(); Sound.start(); fly = null; making = 0; makingT = makingTo = 0; seeking = false; lastInput = 0;
  if (hour !== 1) setNightTo(false, true);
  // a breath of dust hides the moment the finished garden goes
  const dust = $('#dust'); dust.classList.add('on'); setTimeout(() => { if (making < 0) return; G.making.start(); const m = MAKING[0]; Object.assign(orbit, { yaw: m.yaw + 0.25, pitch: m.pitch, dist: m.dist * makingFar() }); orbit.target.set(...m.target); setMode('making'); tellMaking(0); }, 420); setTimeout(() => dust.classList.remove('on'), 620);
}
const makingFar = () => (innerWidth < innerHeight ? 1.16 : 0.92);
function tellMaking(i) {
  making = i; const m = MAKING[i];
  if (!card.classList.contains('open')) openCard({ name: m.title, text: m.text }, { making: true });
  $('#cardKind').textContent = `How it was built · ${i + 1} of ${MAKING.length}`; $('#cardTitle').textContent = m.title; $('#cardText').textContent = m.text; $('#cardText').scrollTop = 0;
  $('#cardMore').querySelector('span').textContent = i + 1 < MAKING.length ? 'Next' : 'Walk in'; showSteps(MAKING, i, seekMaking);
}
function seekMaking(i) { Sound.click(); makingTo = STEPS[i]; seeking = true; lastInput = 0; tellMaking(i); }
function nextMaking() { if (making + 1 < MAKING.length) seekMaking(making + 1); else { closeCard(); goToPlace({ walk: [0, 55], at: [0, 9, -75] }); } }
function placeMaking(dt) {
  // "Next" runs the rest of a step quickly, so nothing is ever skipped; going back takes the garden down again the same way
  if (seeking) {
    const gap = makingTo - makingT, go = dt * Math.max(7, Math.abs(gap) * 1.5);
    makingT = Math.abs(gap) <= go ? makingTo : makingT + Math.sign(gap) * go; seeking = makingT !== makingTo;
  } else {
    makingT += dt;
    const i = Math.min(MAKING.length - 1, STEPS.findLastIndex((s) => makingT >= s)); if (i !== making) tellMaking(i);
  }
  fillSteps((k) => (makingT - STEPS[k]) / (STEPS[k + 1] - STEPS[k]));
  G.making.at(makingT);
  if (performance.now() - lastInput > 3500) { // left alone, the view finds its own way round
    const m = MAKING[making], k = 1 - Math.exp(-dt * 0.9), far = makingFar(); if (!calm.matches) orbit.yaw += dt * 0.012;
    orbit.yaw += Math.atan2(Math.sin(m.yaw - orbit.yaw), Math.cos(m.yaw - orbit.yaw)) * k * 0.6; orbit.pitch += (m.pitch - orbit.pitch) * k; orbit.dist += (m.dist * far - orbit.dist) * k; orbit.target.lerp(tmpV.set(...m.target), k);
  }
  placeOrbit();
}
function endMaking() { if (making < 0) return; making = -1; if (!G.making.on) return; G.endMaking(); $('#dust').classList.remove('on'); orbit.target.set(0, 0, -14); if (mode === 'making') enterOverview(); }

let fedOnce = false, satOnce = false;
function onTap(cx, cy) {
  if (mode === 'tour' || mode === 'fly' || mode === 'water' || mode === 'making') return;
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(G.pickables, false)[0];
  if (!hit) { closeCard(); if (!indoors()) skyTap(ray.ray); return; } // the sky (seen through an arch from inside the tomb, it is left alone)
  let id = G.identify(hit, ray.ray);
  if (hit.object === G.waterMesh) { // the water answers a touch, and in the big pool the fish come to be fed
    const w = hit.point; if (mode === 'walk') G.ripple(w.x, w.z);
    if (id === 'pool' && mode === 'walk') {
      if (G.pond.near(w.x, w.z)) id = 'fish';
      else { closeCard(); G.pond.feed(w.x, w.z); if (!fedOnce) { fedOnce = true; toast('The fish are coming to be fed. Tap one to learn more', 4200); } return; }
    }
  }
  if (id === 'peacock') G.peacocks.court(hit.object);
  if (id === 'elephant' && G.elephants.greet(hit.object)) { Sound.start(); Sound.trumpet(camera.position.distanceTo(hit.point)); }
  // in walk mode the terrace top is somewhere to walk to as well
  if (WALKABLE.has(id) || (mode === 'walk' && id === 'terrace-top')) {
    closeCard();
    if (id === 'steps') {
      // tapping the stairs climbs them (or goes back down if you're already at the top)
      const sx = THREE.MathUtils.clamp(hit.point.x, -3.5, 3.5), up = camera.position.z > -56;
      goTo(sx, up ? -61 : -49.5);
    } else goTo(hit.point.x, hit.point.z);
    if (mode === 'walk' && ++walkTaps >= 2 && !walkLearned) { walkLearned = true; setTimeout(hideHint, 1500); }
    return;
  }
  // the carpet under the canopy: sit down on it, and look out over the garden
  if (id === 'carpet' && mode === 'walk' && !walk.sit) {
    closeCard(); const [x, z] = CANOPY.sit;
    goTo(x, z, new THREE.Vector3(3, 1.5, -22), () => { walk.sit = true; if (!satOnce) { satOnce = true; toast('Sitting under the canopy. Tap anywhere to get up', 3600); } });
    return;
  }
  // standing on the terrace and tapping through a doorway (the hall, the cenotaph, or the doorway itself): walk in
  if (mode === 'walk' && camera.position.y > 4.5) {
    const lx = hit.point.x, lz = hit.point.z - TOMB.z, inside = Math.max(Math.abs(lx), Math.abs(lz)) < TOMB.half - TOMB.wall;
    const camIn = Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z - TOMB.z)) < TOMB.half - TOMB.wall;
    const atDoor = id === 'tomb' && hit.point.y < camera.position.y + 4 && Math.min(Math.abs(lx), Math.abs(lz)) < 1.8 && Math.max(Math.abs(lx), Math.abs(lz)) < TOMB.half + 1.5;
    if (!camIn && ((inside && (id === 'cenotaph' || id === 'tomb-inside' || id === 'tomb-floor')) || atDoor)) {
      closeCard();
      // stop in front of the cenotaph, on the side we came in from, and turn to it
      const dx = camera.position.x, dz = camera.position.z - TOMB.z;
      const [sx, sz] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) * 4.2, 0] : [0, Math.sign(dz) * 5.5];
      goTo(sx, TOMB.z + sz, new THREE.Vector3(0, heightAt(0, TOMB.z) + 1, TOMB.z));
      return;
    }
  }
  if (mode !== 'walk') hideHint();
  const info = describe(id);
  if (!info) { closeCard(); return; }
  // ring at the foot of what was tapped
  const gx = hit.point.x, gz = hit.point.z;
  const groundY = hit.point.y < 2 ? hit.point.y : heightAt(gx, gz);
  picked.position.set(gx, groundY + 0.08, gz); picked.material.opacity = 1; picked.userData.t = 0;
  if (id === 'peacock' && mode === 'walk') picked.material.opacity = 0; // it walks off, and the ring would stay behind
  picked.material.depthTest = false;
  picked.scale.setScalar(Math.max(0.6, Math.min(4, camera.position.distanceTo(hit.point) / 14)));
  if (id === 'elephant') { // the ring goes round its feet, and close by the whole animal is shown above its card
    const e = hit.object.parent.position, at = new THREE.Vector3(e.x, 2.5, e.z); picked.position.set(e.x, 0.08, e.z); picked.scale.setScalar(3.4); picked.material.depthTest = true;
    if (mode === 'walk' && camera.position.distanceTo(at) < 13) { at.span = { low: 0, high: 5.6, r: 2.7 }; walk.facing = null; present = at; openCard(info, { point: at, id, arrived: true }); return; }
  }
  if (id === 'peacock' && mode === 'walk' && camera.position.distanceTo(hit.point) < 13) { // the view goes with the bird, and leaves room for its tail
    const at = G.peacocks.birds.find((b) => b.hit === hit.object)?.g.position;
    if (at) { at.span = { low: 0, high: 2.5, r: 1.75 }; walk.facing = null; present = at; openCard(info, { point: at, id, arrived: true }); return; }
  }
  // a fountain close by: the whole jet above its card
  if (mode === 'walk' && (id === 'fountain' || id === 'qfountain') && hit.object.userData.what) {
    const big = id === 'fountain', s = hit.object.geometry.boundingSphere.center, at = new THREE.Vector3(big ? 0 : s.x, 0, big ? 0 : s.z), far = Math.hypot(camera.position.x - at.x, camera.position.z - at.z);
    if (far < (big ? 16 : 10)) { at.span = big ? { low: 0, high: 3.9, r: 2 } : { low: 0, high: 1.5, r: 1.3 }; picked.material.opacity = 0; walk.facing = null; present = at; openCard(info, { point: at, id, arrived: true }); return; }
  }
  openCard(info, { point: hit.point.clone(), id });
}

// walk (or fly down) to a spot; optionally turn to face something when you get there
function goTo(x, z, face, onArrive) {
  if (x < WALL_IN.x0 - 5 || x > WALL_IN.x1 + 5 || z < WALL_IN.z0 - 5 || z > WALL_IN.z1 + 15.5) { toast('That is outside the garden walls'); return; }
  [x, z] = clampWalk(x, z);
  if (mode === 'overview') {
    let look;
    if (face) look = [face.x, Math.max(face.y, heightAt(x, z) + EYE - 1), face.z];
    else { const back = new THREE.Vector3(camera.position.x - x, 0, camera.position.z - z).normalize(); look = [x - back.x * 20, heightAt(x, z) + EYE + 0.6, z - back.z * 20]; }
    const p = [x, heightAt(x, z) + EYE, z];
    setMode('fly'); flyTo(p, look, 2.6, () => { enterWalk(p, look); onArrive?.(); });
    return;
  }
  // round the pools and buildings, up the steps, through the doorways
  const route = smoothWay(walk.x, walk.z, walkRoute(walk.x, walk.z, x, z));
  layTrail(route);
  walk.sit = false; [walk.tx, walk.tz] = route.shift(); walk.route = route; walk.best = Infinity; walk.held = 0;
  walk.face = face || null; walk.autoTurn = true; walk.arrive = onArrive || null;
  hoverMark = false; marker.position.set(x, floorAt(x, z) + 0.06, z); marker.material.opacity = 0.95; marker.scale.setScalar(1);
  Sound.click();
}
// a good spot to stand to look at something that was tapped
function standFor(id, point) {
  const info = describe(id);
  // close to the tomb already: "Walk closer" takes you inside, in front of the cenotaph
  if (id === 'tomb' && Math.hypot(camera.position.x, camera.position.z - TOMB.z) < 40) return { x: 0, z: TOMB.z + 5.5 };
  if (info?.place && ['tomb', 'gate', 'terrace'].includes(id)) return { x: info.place.walk[0], z: info.place.walk[1] };
  const d = STAND[id] ?? 4;
  const from = new THREE.Vector2(camera.position.x - point.x, camera.position.z - point.z);
  if (from.lengthSq() < 0.01) from.set(0, 1);
  from.normalize();
  return { x: point.x + from.x * d, z: point.z + from.y * d };
}

function turnToward(yawT, rate) {
  let d = yawT - walk.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  walk.yaw += d * Math.min(1, rate);
  return Math.abs(d) < 0.02;
}
function enterWalk(p, look) {
  walk.x = p[0]; walk.z = p[2]; walk.y = p[1];
  [walk.yaw, walk.pitch] = lookToYawPitch(new THREE.Vector3(...p), new THREE.Vector3(...look));
  walk.tx = walk.tz = null; walk.sit = false; walk.face = null; walk.fov = baseFov; setMode('walk');
}
function enterOverview() {
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  orbit.yaw = Math.atan2(-fwd.x, -fwd.z); // keep facing the same way
  orbit.pitch = 0.62; orbit.dist = 175;
  const { yaw, pitch, dist, target } = orbit;
  const p = [target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist];
  setMode('fly'); flyTo(p, target.toArray(), 2.4, () => setMode('overview'));
}
function goToPlace(pl) {
  if (pl.water) { followWater(0); return; }
  closeAll();
  const [wx, wz] = clampWalk(pl.walk[0], pl.walk[1]);
  const p = [wx, heightAt(wx, wz) + EYE, wz];
  // look at the place, but never tilt more than ~20 degrees up or down
  const at = pl.look || pl.at;
  const dx = at[0] - p[0], dz = at[2] - p[2], hd = Math.max(Math.hypot(dx, dz), 0.1);
  const dy = THREE.MathUtils.clamp(at[1] - 3 - p[1], -hd * 0.35, hd * 0.35);
  const look = [at[0], p[1] + dy, at[2]];
  setMode('fly'); flyTo(p, look, undefined, () => enterWalk(p, look));
}

function setMode(m) {
  if (m !== 'walk' && camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
  const prev = mode; mode = m;
  document.body.dataset.mode = m;
  const v = $('#btnView'), over = m === 'overview';
  v.querySelector('span').textContent = over ? 'Walk in' : 'Above';
  v.querySelector('use').setAttribute('href', over ? '#i-walk' : '#i-above');
  if (m === 'walk' && prev !== 'walk' && !walkLearned) showHint(WALK_HINT);
  if (m === 'overview' && prev !== 'overview') hideHint();
}

// ---------------- name tags ----------------
const tagLayer = $('#tags');
const tags = PLACES.map((pl) => {
  const b = document.createElement('button'); b.className = 'tag'; b.textContent = pl.name;
  b.addEventListener('click', (e) => { e.stopPropagation(); openCard({ ...(describe(pl.id) || pl), name: pl.name, text: pl.text || describe(pl.id)?.text, place: pl }); });
  tagLayer.appendChild(b); return { pl, el: b, v: new THREE.Vector3(...pl.at) };
});
const tmpV = new THREE.Vector3();
const placed = [];
const TAG_RANK = ['tomb', 'pool', 'canopy', 'lift', 'elephant', 'beds', 'gate', 'qfountain', 'channel', 'cypress', 'terrace', 'wall', 'view'];
// with the front wall between you and a place, its name shows only if you can see it through the gateway
function behindGate([x, , z]) {
  const c = camera.position, w = WALL_IN.z1; if (c.y > 8 || (c.z > w + 2) === (z > w + 2)) return false;
  return [w - 3.6, w + 6].some((q) => Math.abs(c.x + (x - c.x) * (q - c.z) / (z - c.z)) > 3.3 && (q - c.z) * (q - z) < 0);
}
function updateTags() {
  const show = mode === 'overview' || mode === 'walk';
  placed.length = 0;
  // an open info card counts as taken space, so no tag is cut in half by it
  if (card.classList.contains('open')) { const c = card.getBoundingClientRect(); placed.push([c.left - 6, c.top - 6, c.right + 6, c.bottom + 6]); }
  // and so do the two picture cards, seen from above
  if (mode === 'overview' && !document.body.classList.contains('welcoming')) for (const el of $('#stories').children) { const c = el.getBoundingClientRect(); placed.push([c.left - 6, c.top - 6, c.right + 6, c.bottom + 6]); }
  // keep tags clear of the hint pill when it is showing
  const tagTop = hintShown && mode !== 'tour' ? $('#hint').getBoundingClientRect().bottom + 6 : 64;
  for (const t of tags) t.d = camera.position.distanceTo(t.v);
  // walking: the nearest first. From above: the most important first, so the pool and the tomb never lose their label to a row of trees
  const byRank = mode === 'overview';
  for (const t of [...tags].sort((a, b) => byRank ? TAG_RANK.indexOf(a.pl.id) - TAG_RANK.indexOf(b.pl.id) : a.d - b.d)) {
    tmpV.copy(t.v).project(camera);
    const d = t.d;
    const vis = show && !behindGate(t.pl.at) && tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05 && d < (mode === 'walk' ? 70 : 400) && d > 3 && !(t.pl.id === 'terrace' && mode === 'walk' && heightAt(walk.x, walk.z) > 1); // standing on the steps, their label would hang over the far gateway
    if (!vis) { if (t.on) { t.el.style.opacity = 0; t.el.style.pointerEvents = 'none'; t.on = false; } continue; }
    const sx = (tmpV.x + 1) / 2 * innerWidth, sy = (1 - tmpV.y) / 2 * innerHeight;
    t.w ||= t.el.offsetWidth || 120;
    // skip a tag that would cover a nearer one
    const box = [sx - t.w / 2 - 4, sy - 40, sx + t.w / 2 + 4, sy];
    const inside = box[0] > 6 && box[2] < innerWidth - 6 && box[1] > tagTop && box[3] < innerHeight - (byRank && innerWidth < innerHeight ? 146 : 100);
    if (!inside || placed.length >= (mode === 'walk' ? 3 : 5) + (card.classList.contains('open') ? 1 : 0) || placed.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) { if (t.on) { t.el.style.opacity = 0; t.el.style.pointerEvents = 'none'; t.on = false; } continue; }
    placed.push(box);
    t.on = true; t.el.style.opacity = 1; t.el.style.pointerEvents = 'auto';
    t.el.style.transform = `translate(-50%,-100%) translate(${sx}px, ${sy}px)`;
    t.el.style.zIndex = String(1000 - Math.round(d));
  }
}

// ---------------- info card ----------------
const card = $('#card');
let cardTimer = 0;
// info: from describe(); opts.point: where it was tapped (to walk there)
function openCard(info, opts = {}) {
  if (!opts.arrived) endPresent();
  closeAll(true);
  $('#cardKind').textContent = info.kind || 'In the garden';
  $('#cardTitle').textContent = info.name;
  $('#cardLocal').textContent = info.local ? info.local : '';
  $('#cardText').textContent = info.text;
  const pic = $('#cardPic');
  if (info.plant) { pic.innerHTML = floraSVG(info.id, true); pic.hidden = false; } else { pic.innerHTML = ''; pic.hidden = true; }
  const go = $('#cardGo');
  go.hidden = false;
  if (opts.arrived || opts.point && mode === 'walk' && camera.position.distanceTo(opts.point) < (STAND[opts.id] ?? 4) + 3) {
    go.hidden = true; // already standing in front of it
  } else if (opts.point) {
    go.querySelector('span').textContent = mode === 'overview' ? 'Go and see it' : 'Walk closer';
    go.onclick = () => { closeCard(); if (info.plant) { const pt = G.findPlant(opts.id, opts.point.x, opts.point.z); if (pt && Math.hypot(pt.x - opts.point.x, pt.z - opts.point.z) < 14) { seePlant(opts.id, opts.point); return; } } const s = standFor(opts.id, opts.point); goTo(s.x, s.z, opts.point); };
  } else if (info.place) {
    go.querySelector('span').textContent = 'Go there';
    go.onclick = () => goToPlace(info.place);
  } else go.hidden = true; // nowhere to take you: no button
  // anything to do with water can show where it comes from
  const more = $('#cardMore'), flows = opts.water || opts.making || ['lift', 'pool', 'fountain', 'qfountain', 'channel'].includes(info.id);
  more.hidden = !flows; card.classList.toggle('water', !!(opts.water || opts.making)); more.classList.toggle('primary', !!opts.making); more.classList.toggle('water', !opts.making); more.querySelector('use').setAttribute('href', opts.making ? '#i-next' : '#i-drop');
  if (!opts.making) endMaking();
  if (opts.water) showSteps(WATER, water, followWater); else if (!opts.making) showSteps(null);
  if (opts.water) { more.querySelector('span').textContent = water + 1 < WATER.length ? 'Next' : 'Back to the garden'; more.onclick = () => { if (water + 1 < WATER.length) followWater(water + 1); else closeCard(); }; }
  else if (opts.making) more.onclick = nextMaking;
  else { more.querySelector('span').textContent = 'Follow the water'; more.onclick = () => followWater(0); if (info.id === 'lift') go.hidden = true; if (water >= 0) endWater(); }
  card.classList.add('open'); Sound.click();
  if (present && opts.arrived) cardLift = { off: 0, side: panelsAtSide() }; else liftFor(opts.point);
  hideHint(); // the card has the reader's attention; don't stack the hint over it
  clearTimeout(cardTimer); if (!opts.water && !opts.making) cardTimer = setTimeout(closeCard, 30000);
}
function closeCard() {
  const wasOpen = card.classList.contains('open'); card.classList.remove('open'); endPresent(); endWater(); endMaking();
  if (wasOpen && mode === 'walk' && !walkLearned) showHint(WALK_HINT);
}
// the two stories can be started from the first screen, from above, from the plan and at the end of the tour
for (const b of document.querySelectorAll('[data-story]')) b.onclick = () => { if (document.body.classList.contains('welcoming')) leaveWelcome(); if (b.dataset.story === 'water') followWater(0); else startMaking(); };
$('#cardClose').onclick = closeCard;

// ---------------- sheets (plan, flora, about) ----------------
function openSheet(id) { closeAll(); $(id).classList.add('open'); Sound.click(); }
function closeAll(keepCard) {
  for (const s of document.querySelectorAll('.sheet.open')) s.classList.remove('open');
  if (!keepCard) closeCard();
}
for (const b of document.querySelectorAll('.sheet .close')) b.onclick = () => closeAll();

const planTrees = G.trees.filter((t) => t.id !== 'village-tree');
$('#planWrap').innerHTML = planSVG(PLACES, false, planTrees) + '<p class="youhere"><i></i>You are here</p>';
// the little live plan in the corner while walking; tap it for the full plan
$('#mini').innerHTML = planSVG(PLACES, true, planTrees);
$('#mini').onclick = () => openSheet('#plan');
const meMarks = [...document.querySelectorAll('#mini .me, #planWrap .me')];
const meDir = new THREE.Vector3();
let meKey = '';
function updateMe() {
  const on = mode === 'walk' || (mode === 'fly' && camera.position.y < 12);
  camera.getWorldDirection(meDir);
  const key = on ? `${camera.position.x.toFixed(1)} ${camera.position.z.toFixed(1)} ${Math.round(Math.atan2(meDir.x, -meDir.z) * 180 / Math.PI)}` : 'off';
  if (key === meKey) return; meKey = key;
  document.body.classList.toggle('walking', on);
  for (const g of meMarks) {
    g.style.display = on ? '' : 'none';
    if (on) { const [x, z, a] = key.split(' '); g.setAttribute('transform', `translate(${x} ${z}) rotate(${a})`); }
  }
}
for (const el of document.querySelectorAll('#planWrap [data-place]')) {
  el.addEventListener('click', () => { const pl = PLACES.find(p => p.id === el.dataset.place); showPlanInfo(pl); });
}
$('#planList').innerHTML = PLACES.map((p, i) => `<li><button data-place="${p.id}"><span class="num">${i + 1}</span>${p.name}</button></li>`).join('');
for (const el of document.querySelectorAll('#planList [data-place]')) el.onclick = () => showPlanInfo(PLACES.find(p => p.id === el.dataset.place));
function showPlanInfo(pl) {
  const i = PLACES.indexOf(pl);
  $('#planInfo').innerHTML = `<h3><span class="num">${i + 1}</span>${pl.name}</h3><p>${pl.text}</p><button class="btn primary" id="planGo">See it in 3D</button>`;
  $('#planGo').onclick = () => goToPlace(pl);
  for (const el of document.querySelectorAll('#planWrap .hot')) el.classList.toggle('sel', el.dataset.place === pl.id);
  $('#planInfo').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// the real gardens, on a map: tap a number or a name to read about one
$('#realMap').innerHTML = realMapSVG(GARDENS);
$('#realList').innerHTML = GARDENS.map((g, i) => `<li><button data-garden="${i}"><span class="num">${i + 1}</span>${g.name}</button></li>`).join('');
function showReal(i) {
  const g = GARDENS[i];
  $('#realInfo').innerHTML = `<h3><span class="num">${i + 1}</span>${g.name}</h3><p class="where">${g.city} &middot; ${g.when}</p><p>${g.text}</p>`;
  for (const el of document.querySelectorAll('#realMap .pin')) el.classList.toggle('sel', +el.dataset.garden === i);
  for (const el of document.querySelectorAll('#realList button')) { if (+el.dataset.garden === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); }
}
for (const el of document.querySelectorAll('#realMap .pin')) el.addEventListener('click', () => { Sound.click(); showReal(+el.dataset.garden); });
for (const el of document.querySelectorAll('#realList button')) el.onclick = () => { Sound.click(); showReal(+el.dataset.garden); $('#realMap').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); };
showReal(0);

$('#floraGrid').innerHTML = FLORA.map(f => `<article class="flora" id="flora-${f.id}"><div class="pic">${floraSVG(f.id)}</div><div><h3>${f.name}</h3><p class="local">${f.local}</p><p>${f.text}</p><button class="seeit" data-plant="${f.id}"><svg aria-hidden="true"><use href="#i-walk"/></svg>See it in the garden</button></div></article>`).join('');
// a row of small portraits above the list: tap one to go to it, and the one you are reading about stays lit
{
  const nav = $('#floraNav'), body = $('#flora .sheetbody');
  nav.innerHTML = FLORA.map((f) => `<button data-to="${f.id}"><span class="pic">${floraSVG(f.id, true)}</span>${f.name.replace(/ \(.*/, '').replace('Sacred ', '')}</button>`).join('');
  const tabs = [...nav.children], cards = FLORA.map((f) => $('#flora-' + f.id));
  let lit = 0, held = 0;
  const light = (k) => {
    if (k === lit) return; lit = k;
    tabs.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const b = tabs[k]; nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const reading = () => {
    if (performance.now() < held) return;
    const top = body.getBoundingClientRect().top + 60; // the last card that has reached the top; at the very end, the last of all
    light(body.scrollTop + body.clientHeight > body.scrollHeight - 4 && body.scrollTop > 0 ? cards.length - 1 : Math.max(0, cards.findLastIndex((c) => c.getBoundingClientRect().top <= top)));
  };
  tabs.forEach((b, i) => { b.onclick = () => {
    Sound.click(); held = performance.now() + 900; light(i);
    body.scrollTo({ top: body.scrollTop + cards[i].getBoundingClientRect().top - body.getBoundingClientRect().top - 14, behavior: calm.matches ? 'auto' : 'smooth' });
  }; });
  body.addEventListener('scroll', reading, { passive: true }); tabs[0].setAttribute('aria-current', 'true');
}
// walk to the nearest real one, then show its card there
for (const b of document.querySelectorAll('#floraGrid .seeit')) b.onclick = () => seePlant(b.dataset.plant);
function seePlant(id, near) {
  if (mode === 'tour') endTour(true);
  // walking: the nearest one to you; from above: the nearest to the middle of the view
  const from = near ? [near.x, near.z] : mode === 'walk' ? [walk.x, walk.z] : [orbit.target.x, orbit.target.z];
  const pt = G.findPlant(id, from[0], from[1]);
  if (!pt) return;
  closeAll();
  const flower = pt.span.r < 1;
  goTo(pt.stand[0], pt.stand[1], pt, () => {
    picked.position.set(pt.x, flower ? -0.29 : heightAt(pt.x, pt.z) + 0.08, pt.z); picked.material.opacity = id === 'lotus' ? 0 : 1; picked.userData.t = id === 'lotus' ? 9 : 0; picked.scale.setScalar(flower ? 0.32 : 1.2); picked.material.depthTest = flower;
    present = pt; walk.facing = null;
    openCard(describe(id), { point: pt, id, arrived: true });
  });
}
// Show a plant properly: turn and zoom so that all of it sits in the part of the screen its card leaves free.
// A drag or a step hands the view back; closing the card eases the zoom out again.
let present = null, presentZoom = false;
function endPresent() { present = null; if (presentZoom) { presentZoom = false; walk.fov = baseFov; } }
function framePlant(dt) {
  const w = innerWidth, h = innerHeight, m = 14, top = $("header.top").getBoundingClientRect().bottom;
  let x0 = m, x1 = w - m, y0 = top, y1 = $('.tabbar').offsetTop - m;
  if (!panelsAtSide()) y1 = card.offsetTop - m;
  else if (card.offsetLeft > w / 2) x1 = card.offsetLeft - m;
  else x0 = card.offsetLeft + card.offsetWidth + m;
  const { low, high, r } = present.span, dx = present.x - walk.x, dz = present.z - walk.z, d = Math.hypot(dx, dz);
  const a0 = Math.atan2(low - walk.y, d), a1 = Math.atan2(high - walk.y, d - Math.min(r * 0.5, d * 0.3)), // the crown's near side stands taller
    mid = (a0 + a1) / 2;
  const f = Math.min((y1 - y0) * 0.92 / (2 * Math.tan((a1 - a0) / 2)), (x1 - x0) * 0.92 * d / (2 * r)); // pixels per unit at 1 m
  const fov = THREE.MathUtils.clamp(2 * Math.atan(h / 2 / f) * 180 / Math.PI, 32, 82), px = h / 2 / Math.tan(fov * Math.PI / 360);
  const pitch = mid - Math.atan((h / 2 - (y0 + y1) / 2) / px), yaw = Math.atan2(-dx, -dz) + Math.atan(((x0 + x1) / 2 - w / 2) / px);
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 3);
  turnToward(yaw, k); walk.pitch += (THREE.MathUtils.clamp(pitch, -1, 0.9) - walk.pitch) * k;
  walk.fov += (fov - walk.fov) * k; presentZoom = true;
  camera.fov = walk.fov; camera.updateProjectionMatrix();
}

$('#btnPlan').onclick = () => openSheet('#plan');
$('#btnFlora').onclick = () => openSheet('#flora');
$('#btnAbout').onclick = () => openSheet('#about');
$('#btnView').onclick = () => { closeAll(); Sound.start(); if (mode === 'overview') goToPlace({ walk: [0, 55], at: [0, 9, -75] }); else if (mode === 'walk' || mode === 'fly') { fly = null;  enterOverview(); } };

// ---------------- sound ----------------
const Sound = (() => {
  let ctx, master, water, started = false, muted = localStorage.getItem('mg-muted') === '1';
  function noiseBuf(sec, brown) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function chirp() {
    if (!ctx || muted) return;
    const t = ctx.currentTime, n = 2 + (Math.random() * 4 | 0), f0 = 2200 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * (0.09 + Math.random() * 0.05);
      o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f0 * (0.6 + Math.random() * 0.8), s + 0.07);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.025, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.08);
      o.connect(g).connect(master); o.start(s); o.stop(s + 0.1);
    }
  }
  // a cricket: a few quick pulses of one high note
  let night = false;
  function cricket() {
    if (!ctx || muted) return;
    const t = ctx.currentTime, f0 = 4100 + Math.random() * 500, v = 0.004 + Math.random() * 0.006, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f0; g.gain.setValueAtTime(0, t);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const s = t + k * 0.42 + i * 0.045; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.012); g.gain.linearRampToValueAtTime(0, s + 0.034); }
    o.connect(g).connect(master); o.start(t); o.stop(t + 1.2);
  }
  let stepBuf, boomBuf;
  return {
    setNight(on) { night = on; },
    start() {
      if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
      started = true;
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
      const src = ctx.createBufferSource(); src.buffer = noiseBuf(4, true); src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5;
      water = ctx.createGain(); water.gain.value = 0.05;
      src.connect(f).connect(water).connect(master); src.start();
      stepBuf = noiseBuf(0.12, false);
      const loop = () => { night ? cricket() : chirp(); setTimeout(loop, night ? 1300 + Math.random() * 1500 : 2500 + Math.random() * 6000); }; setTimeout(loop, 1500);
    },
    // a firework bursting far off: a soft low thump, then a crackle
    boom(dist) {
      if (!ctx || muted) return;
      boomBuf ||= noiseBuf(1.6, true); const t = ctx.currentTime + Math.min(0.9, dist / 343), v = Math.min(0.5, 55 / dist);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = boomBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 0.9);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); s.connect(f).connect(g).connect(master); s.start(t);
      for (let i = 0; i < 16; i++) { const c = ctx.createBufferSource(), h = ctx.createBiquadFilter(), k = ctx.createGain(), at = t + 0.75 + Math.random() * 1.3; c.buffer = stepBuf; h.type = 'highpass'; h.frequency.value = 2600; k.gain.setValueAtTime(0.012 + Math.random() * 0.014, at); k.gain.exponentialRampToValueAtTime(0.0003, at + 0.03); c.connect(h).connect(k).connect(master); c.start(at, 0, 0.04); }
    },
    trumpet(dist) { // a brassy call that climbs, wavers and falls away
      if (!ctx || muted) return;
      const t = ctx.currentTime + 0.55, v = Math.min(0.16, 1.6 / Math.max(6, dist)), g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500, t + 0.35); f.frequency.linearRampToValueAtTime(800, t + 1.4); f.Q.value = 0.9;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.setValueAtTime(v, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.5); f.connect(g).connect(master);
      const lfo = ctx.createOscillator(), dep = ctx.createGain(); lfo.frequency.value = 27; dep.gain.value = 24; lfo.connect(dep); lfo.start(t); lfo.stop(t + 1.6);
      for (const k of [1, 1.504, 2.01]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260 * k, t); o.frequency.exponentialRampToValueAtTime(560 * k, t + 0.28); o.frequency.setValueAtTime(560 * k, t + 0.7); o.frequency.exponentialRampToValueAtTime(330 * k, t + 1.45); dep.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + 1.6); }
      const n = ctx.createBufferSource(), ng = ctx.createGain(); n.buffer = boomBuf ||= noiseBuf(1.6, true); ng.gain.value = 0.5; n.connect(ng).connect(f); n.start(t); n.stop(t + 1.5);
    },
    whoosh() {
      if (!ctx || muted) return;
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = boomBuf ||= noiseBuf(1.6, true); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1700, t + 1.3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4); s.connect(f).connect(g).connect(master); s.start(t);
    },
    setWater(v) { if (water) water.gain.setTargetAtTime(v, ctx.currentTime, 0.4); },
    step() {
      if (!ctx || muted) return;
      const s = ctx.createBufferSource(); s.buffer = stepBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + Math.random() * 200;
      const g = ctx.createGain(); g.gain.value = 0.18; s.connect(f).connect(g).connect(master); s.start();
    },
    click() {
      if (!ctx || muted) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = 880; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.1);
    },
    get muted() { return muted; },
    toggle() {
      muted = !muted; localStorage.setItem('mg-muted', muted ? '1' : '0');
      if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
      return muted;
    },
  };
})();
// ---------------- postcard ----------------
// draw the view again at postcard shape and size, without any buttons, and set it in a printed border
let postcard = null, postcardURL = '';
function placeInView() {
  if (mode === 'overview') return 'The garden from above';
  // from the terrace, looking back down the water
  const dir = camera.getWorldDirection(new THREE.Vector3());
  if (camera.position.y > 5 && heightAt(camera.position.x, camera.position.z) > 4 && camera.position.z > TOMB.z + TOMB.half && dir.z > 0.6) return 'View from the Terrace';
  let best = null, bd = 70;
  for (const pl of PLACES) {
    if (pl.id === 'view') continue; // a place to look from, not at
    const v = tmpV.set(...pl.at), d = v.distanceTo(camera.position) * (pl.id === 'tomb' ? 0.15 : 1); v.project(camera); // the tomb outranks the steps in front of it
    if (v.z < 1 && Math.abs(v.x) < 0.75 && Math.abs(v.y) < 0.95 && d < bd) { bd = d; best = pl; }
  }
  return best ? best.name : 'In the garden';
}
async function takePostcard() {
  const { W, H, x: px, y: py, w: pw, h: ph } = PAGE, place = placeInView(), pr = renderer.getPixelRatio();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  // everything up to drawImage has to happen in one go, before the browser clears the 3D picture
  const hid = [marker, picked, trail].map((o) => [o, o.visible]); for (const [o] of hid) o.visible = false;
  renderer.setPixelRatio(1); renderer.setSize(pw, ph, false);
  camera.clearViewOffset(); camera.aspect = pw / ph; camera.zoom = 1; camera.fov = 58; camera.updateProjectionMatrix();
  G.update(0, clockT); renderer.render(scene, camera);
  g.drawImage(renderer.domElement, px, py, pw, ph);
  for (const [o, v] of hid) o.visible = v;
  viewOff = 0; renderer.setPixelRatio(pr); resize(); renderer.render(scene, camera);
  await drawPage(g, 'A Mughal Garden', place + (night ? ', by moonlight' : hour < 0.5 ? ', at sunrise' : hour > 1.5 ? ', at sunset' : ''), location.host);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}
$('#snap').onclick = async () => {
  Sound.start(); Sound.click();
  const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  const blob = await takePostcard().catch(() => null);
  if (!blob) { toast('Sorry, the postcard could not be made'); return; }
  URL.revokeObjectURL(postcardURL); postcardURL = URL.createObjectURL(blob);
  postcard = new File([blob], 'mughal-garden.jpg', { type: 'image/jpeg' });
  $('#photoImg').src = postcardURL;
  $('#photoSave').textContent = navigator.canShare?.({ files: [postcard] }) ? 'Save or share' : 'Save postcard';
  openSheet('#photo');
};
$('#photoSave').onclick = async () => {
  if (navigator.canShare?.({ files: [postcard] })) {
    try { await navigator.share({ files: [postcard] }); return; } catch (e) { if (e.name === 'AbortError') return; } // closed the share panel: nothing to do
  }
  const a = document.createElement('a'); a.href = postcardURL; a.download = 'mughal-garden.jpg'; a.click(); toast('Postcard saved');
};

// ---------------- moonlight ----------------
let night = false, nightTold = false;
// the hour of the day: 0 morning, 1 day, 2 evening, 3 night. The button shows which it is; tapping it opens a strip of sky
// with the four of them, and the sun can be slid along it to any moment in between
const nightSwitch = $('#btnNight'), skyPanel = $('#skyPanel'), skySlide = $('#skySlide'), HOURS = ['Morning', 'Day', 'Evening', 'Night'];
let hour = 1, skyTimer = 0;
function paintHour(h) {
  const i = Math.round(h); hour = h; nightSwitch.dataset.hour = i; nightSwitch.querySelector('.dn-word').textContent = HOURS[i]; nightSwitch.setAttribute('aria-label', `Time of day: ${HOURS[i]}. Tap to change`);
  skySlide.value = h; skySlide.style.setProperty('--h', h / 3); skySlide.dataset.hour = i; skySlide.setAttribute('aria-valuetext', HOURS[i]);
  skyPanel.querySelectorAll('[data-set]').forEach((q) => q.setAttribute('aria-pressed', String(Math.abs(+q.dataset.set - h) < 0.02)));
}
const ownHour = () => { tour.day = false; tour.dusk = 0; clearTimeout(tour.more); foundNight(); };
function openSky(on) { skyPanel.classList.toggle('open', on); nightSwitch.setAttribute('aria-expanded', String(on)); clearTimeout(skyTimer); if (on) { foundNight(); hideHint(); skyTimer = setTimeout(() => openSky(false), 9000); } }
nightSwitch.onclick = () => { Sound.start(); Sound.click(); openSky(!skyPanel.classList.contains('open')); };
canvas.addEventListener('pointerdown', () => openSky(false));
skyPanel.querySelectorAll('[data-set]').forEach((q) => { q.onclick = () => { Sound.start(); Sound.click(); ownHour(); openSky(true); goHour(+q.dataset.set); }; });
skySlide.addEventListener('input', () => { openSky(true); ownHour(); clearTimeout(skyHint); const h = +skySlide.value; G.setHour(h, true); paintHour(h); });
skySlide.addEventListener('change', () => { // close to one of the four, it settles there
  const h = +skySlide.value, near = Math.round(h); goHour(Math.abs(h - near) < 0.14 ? near : h, true); lastInput = performance.now();
});
// anyone who has not found the switch after a while is shown it, once
let nightTried = false;
function foundNight() { nightTried = true; document.body.classList.remove('nudge'); }
$('#nightTip').onclick = () => { Sound.start(); Sound.click(); openSky(true); };
{
  let calmFor = 0; const look = setInterval(() => {
    if (nightTried) { clearInterval(look); return; }
    const b = document.body.classList, busy = document.hidden || b.contains('welcoming') || (mode !== 'walk' && mode !== 'overview') || document.querySelector('.card.open, .sheet.open, .toast.show, #tourEnd.open') || hintShown;
    calmFor = busy ? 0 : calmFor + 1;
    if (calmFor >= 12) { clearInterval(look); b.add('nudge'); setTimeout(() => b.remove('nudge'), 7000); }
  }, 1000);
}
// and, once, that the sky answers a touch by day as well
{
  let calmFor = 0; const look = setInterval(() => {
    if (rainSeen) { clearInterval(look); return; }
    if (hour > 1.3 || mode !== 'walk' || document.hidden || hintShown || document.querySelector('.card.open, .sheet.open, .toast.show') || document.body.classList.contains('nudge')) return;
    if (++calmFor >= 30) { clearInterval(look); toast('Tap the sky for rain', 4200); }
  }, 1000);
}
const setNightTo = (on, quiet) => goHour(on ? 3 : 1, quiet);
function goHour(h, quiet) {
  night = h > 2.55; G.setHour(h, calm.matches); Sound.setNight(night); paintHour(h);
  clearTimeout(skyHint);
  if (night && !quiet) {
    if (!calm.matches) G.fireworks.show(6.8); // after the sunset, a display over the tomb
    if (!nightTold && !card.classList.contains('open')) { nightTold = true; toast('Some Mughal gardens were planted to be enjoyed by moonlight', 4200); }
    skyHint = setTimeout(() => { if (night && mode !== 'tour' && !document.body.classList.contains('welcoming')) toast('Tap the sky for fireworks', 4200); }, calm.matches ? 6000 : 17000);
  } else if (!night) G.fireworks.stop();
}
let skyHint = 0;
G.fireworks.listen((q) => Sound.boom(Math.max(90, camera.position.distanceTo(q)) * (mode === 'tour' ? 2.5 : 1)), () => Sound.whoosh());
function paintMute() { const b = $('#btnSound'); b.setAttribute('aria-pressed', String(!Sound.muted)); b.setAttribute('aria-label', Sound.muted ? 'Sound off' : 'Sound on'); b.querySelector('use').setAttribute('href', Sound.muted ? '#i-mute' : '#i-sound'); }
$('#btnSound').onclick = () => { Sound.start(); Sound.toggle(); paintMute(); if (mode === 'tour' && !tour.paused && !tour.spoken) { Narrator.stop(); tell(Narrator.time()); } };
paintMute();

// ---------------- narration (speech + captions) ----------------
const sentences = (text) => text.match(/[^.!?]+[.!?]+/g) || [text];
const Narrator = (() => {
  const ss = window.speechSynthesis;
  let voice = null, token = 0, fallback = 0;
  function pickVoice() {
    if (!ss) return;
    const vs = ss.getVoices(); if (!vs.length) return;
    const by = (f) => vs.find(f);
    const good = /natural|neural|enhanced|premium|siri|google/i;
    voice = by(v => /^en/i.test(v.lang) && good.test(v.name)) || by(v => /en[-_]IN/i.test(v.lang)) || by(v => /en[-_]GB/i.test(v.lang) && /female|Serena|Kate|Martha|Google UK/i.test(v.name)) || by(v => /en[-_]GB/i.test(v.lang)) || by(v => /^en/i.test(v.lang)) || null;
  }
  if (ss) { pickVoice(); ss.onvoiceschanged = pickVoice; }
  // the tour is narrated by recorded voice clips (audio/tour-NN.mp3); the browser's own voice is only a fallback
  const clip = new Audio(); clip.preload = 'auto';
  const file = (i) => `audio/tour-${String(i).padStart(2, '0')}.mp3`;
  const BASE = 1.4, TAIL = 0.42; // the recordings are played faster than they were read, without the silence at the end; the pitch of the voice stays the same
  let speed = 1, PACE = BASE;
  clip.preservesPitch = clip.webkitPreservesPitch = true; clip.defaultPlaybackRate = clip.playbackRate = PACE;
  let at = 0, since = 0, how = ''; // seconds into the stop; how it is being told: 'clip', 'quiet' (sound off) or 'browser'
  const now = () => performance.now() / 1000;
  const time = () => how === 'clip' ? clip.currentTime || at : how === 'quiet' ? at + (now() - since) * PACE : at;
  function speakWithBrowser(s, my, finish) {
    const parts = sentences(s.text);
    if (!ss) return quietly(s, finish);
    // speak one sentence at a time: long utterances get cut off in some browsers
    how = 'browser';
    let k = Math.max(0, s.cues.findLastIndex(c => c <= at + 0.05));
    const next = () => {
      if (my !== token) return;
      if (k >= parts.length) return finish();
      at = s.cues[k];
      const u = new SpeechSynthesisUtterance(parts[k++].trim());
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
      u.rate = 1.2 * speed; u.onend = next; u.onerror = next;
      ss.speak(u);
    };
    next();
    fallback = setTimeout(finish, (s.len * 2 + 6) * 1000); // safety net if the browser never reports the end
  }
  // no sound: the words still move along at the pace of the voice
  function quietly(s, finish) { how = 'quiet'; since = now(); fallback = setTimeout(finish, Math.max(0.5, (s.len - TAIL - at) / PACE) * 1000); }
  return {
    time,
    get speed() { return speed; },
    setSpeed(v) { at = time(); since = now(); speed = v; PACE = BASE * v; clip.defaultPlaybackRate = clip.playbackRate = PACE; return how; },
    say(i, done, from = 0) {
      const s = TOUR[i], my = ++token; clearTimeout(fallback);
      const finish = () => { if (my === token) { at = s.len; how = ''; token++; clearTimeout(fallback); done && done(); } };
      clip.pause(); if (ss) ss.cancel();
      at = from;
      if (Sound.muted) return quietly(s, finish);
      let failed = false;
      const fail = () => { if (failed || my !== token) return; failed = true; clearTimeout(fallback); speakWithBrowser(s, my, finish); };
      clip.onended = finish; clip.ontimeupdate = () => { if (my === token && how === 'clip' && clip.src.endsWith(file(i)) && clip.currentTime > s.len - TAIL) { finish(); clip.pause(); } }; clip.onerror = fail;
      how = 'clip';
      if (!clip.src.endsWith(file(i))) clip.src = file(i);
      clip.onloadedmetadata = null;
      if (clip.readyState >= 1) clip.currentTime = from;
      else if (from) clip.onloadedmetadata = () => { if (my === token) clip.currentTime = from; }; // iPhones ignore a jump made before this
      clip.playbackRate = PACE; // a new recording can reset it
      const p = clip.play(); if (p) p.catch(fail);
      fallback = setTimeout(finish, (s.len - from + 12) * 1000);
    },
    preload(i) { if (TOUR[i]) { const a = new Audio(); a.preload = 'auto'; a.src = file(i); } },
    stop() { at = time(); how = ''; token++; clearTimeout(fallback); clip.pause(); if (ss) ss.cancel(); },
  };
})();

// ---------------- guided tour ----------------
// The sentence being told is lit and kept in view. Touch the text to read at your own pace; tap a sentence to hear it from there.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let captionHeldT = -1e9, lines = [], lineOn = -1, capY = 0;
for (const ev of ['touchstart', 'touchmove', 'wheel', 'mousedown']) $('#tourText').addEventListener(ev, () => { captionHeldT = performance.now(); }, { passive: true });
function setCaption(s) {
  lines = sentences(s.text).map((tx, k) => {
    const el = document.createElement('span'); el.textContent = tx;
    el.onclick = () => { if (String(getSelection())) return; captionHeldT = -1e9; tour.paused = false; paintPause(false); tell(s.cues[k]); };
    return el;
  });
  const box = $('#tourText'); box.replaceChildren(...lines); box.scrollTop = capY = 0;
  lineOn = -1; captionHeldT = -1e9;
}
function followCaption(dt) {
  const s = TOUR[tour.i], at = tour.spoken ? s.len : Narrator.time(), k = Math.max(0, s.cues.findLastIndex(c => c <= at + 0.05));
  if (k !== lineOn) { lineOn = k; lines.forEach((el, j) => { el.classList.toggle('now', j === k); el.classList.toggle('told', j < k); }); }
  const box = $('#tourText'); box.classList.toggle('up', box.scrollTop > 3);
  if (performance.now() - captionHeldT < 6000) { capY = box.scrollTop; return; }
  const max = box.scrollHeight - box.clientHeight; if (max <= 0) return;
  // keep the lit sentence near the top; one taller than the box slides up while it is told
  const el = lines[k], top = el.offsetTop - box.offsetTop, tall = Math.max(0, el.offsetHeight - box.clientHeight + 50);
  const part = Math.min(1, Math.max(0, (at - s.cues[k]) / ((s.cues[k + 1] ?? s.len) - s.cues[k])));
  const want = Math.min(max, Math.max(0, top - 24 + tall * part));
  capY = calm.matches ? want : capY + (want - capY) * (1 - Math.exp(-dt * 4)); // kept here because some browsers round scrollTop
  if (Math.abs(box.scrollTop - capY) > 0.6) box.scrollTop = capY;
}
const tour = { i: 0, paused: false, arrived: false, spoken: false, timer: 0 };
function startTour(i = 0) {
  closeAll(); Sound.start(); hideHint();
  $('#tourEnd').classList.remove('open');
  document.body.classList.add('touring');
  if (tour.dusk) { tour.dusk = 0; setNightTo(false); } tour.day = hour === 1; setMode('tour'); tour.paused = false; showStop(i);
}
function showStop(i) {
  clearTimeout(tour.timer);
  tour.i = i; tour.arrived = false; tour.spoken = false;
  tour.minUntil = performance.now() + 4000;
  const s = TOUR[i];
  $('#tourStep').textContent = `${i + 1} / ${TOUR.length}`;
  $('#tourTitle').textContent = s.title; setCaption(s);
  segs.forEach((b, j) => { b.classList.toggle('done', j < i); b.classList.toggle('on', j === i); b.setAttribute('aria-current', j === i ? 'step' : 'false'); });
  $('#tourPrev').disabled = i === 0;
  paintPause(false);
  fly = null; tourView = null;
  // a tall phone screen sees less from side to side, so some stops have their own framing
  const v = (innerWidth < innerHeight && s.phone) || s;
  flyTo(v.pos, v.look, i === 0 ? 2 : THREE.MathUtils.clamp(camera.position.distanceTo(new THREE.Vector3(...v.pos)) / 48, 1.1, 2.5), () => { tour.arrived = true; setTourView(v); maybeNext(); });
  tour.paused = false; tell(0); tourLight(i);
  Narrator.preload(i + 1);
}
function tell(from) { clearTimeout(tour.timer); tour.spoken = false; Narrator.say(tour.i, tourSpoken, from); }
// While a stop is being told the camera eases slowly forward, and a drag looks around; let go and it turns back to the subject.
// the tour is a day in the garden: the sun sets as you reach the tomb, and it ends with fireworks under the stars.
// If the visitor chose night already, or changes it on the way, their choice is kept.
function tourLight(i) {
  if (!tour.day) return;
  const want = TOUR[i].light || 0, end = want === 1; if (want === tour.dusk) return; tour.dusk = want;
  if (end !== night) setNightTo(end, true);
  if (!end) { G.setNight(want, calm.matches); paintHour(G.hourFor(want)); } else if (!calm.matches) { G.fireworks.show(3.5); clearTimeout(tour.more); tour.more = setTimeout(() => { if (night && mode === 'tour') G.fireworks.show(0); }, 13500); }
}
let tourView = null;
function setTourView(v) {
  const pos = new THREE.Vector3(...v.pos), ahead = new THREE.Vector3(...v.look).sub(pos), far = ahead.length();
  tourView = { pos, q: camera.quaternion.clone(), ahead: ahead.normalize(), reach: pos.y > 20 ? far * 0.09 : Math.min(0.9, far * 0.1), t: 0, yaw: 0, pitch: 0 };
}
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), tq = new THREE.Quaternion();
function placeTour(dt) {
  const v = tourView; if (!v) return;
  if (!tour.paused && !calm.matches) v.t += dt;
  const k = Math.min(1, v.t / 13);
  camera.position.copy(v.pos).addScaledVector(v.ahead, v.reach * k * k * (3 - 2 * k));
  if (!pointers.size && performance.now() - lastInput > 2500) { const f = Math.exp(-dt * 1.6); v.yaw *= f; v.pitch *= f; }
  camera.quaternion.copy(v.q).premultiply(tq.setFromAxisAngle(UP, v.yaw)).multiply(tq.setFromAxisAngle(SIDE, v.pitch));
}
function tourSpoken() { tour.spoken = true; maybeNext(); }
function maybeNext() {
  if (mode !== 'tour' || tour.paused || !tour.arrived || !tour.spoken) return;
  const wait = Math.max(150, tour.minUntil - performance.now());
  tour.timer = setTimeout(() => { if (mode === 'tour' && !tour.paused) nextStop(); }, wait);
}
function nextStop() { if (tour.i + 1 < TOUR.length) showStop(tour.i + 1); else finishTour(); }
function endTour(toWalk = true) {
  if (tour.dusk) { tour.dusk = 0; setNightTo(false); }
  clearTimeout(tour.timer); Narrator.stop(); fly = null;
  document.body.classList.remove('touring');
  if (toWalk) {
    const p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d);
    if (p.y > 20) { enterOverviewFromHere(); return; }
    const [x, z] = clampWalk(p.x, p.z);
    enterWalk([x, heightAt(x, z) + EYE, z], [x + d.x * 10, heightAt(x, z) + EYE + d.y * 10, z + d.z * 10]);
  }
}
function enterOverviewFromHere() {
  const p = camera.position, t = orbit.target;
  orbit.dist = THREE.MathUtils.clamp(p.distanceTo(t), 45, 300);
  orbit.yaw = Math.atan2(p.x - t.x, p.z - t.z);
  orbit.pitch = THREE.MathUtils.clamp(Math.asin((p.y - t.y) / orbit.dist), 0.12, 1.45);
  setMode('overview');
}
function finishTour() {
  Narrator.stop(); document.body.classList.remove('touring');
  setMode('fly'); flyTo([0, 55, 115], [0, 6, -30], 2, () => { enterOverviewFromHere(); });
  $('#tourEnd').classList.add('open');
}
function paintPause(paused) { const b = $('#tourPause'); b.querySelector('use').setAttribute('href', paused ? '#i-play' : '#i-pause'); b.setAttribute('aria-label', paused ? 'Play' : 'Pause'); }
$('#btnTour').onclick = () => startTour(0);
// first screen
function leaveWelcome() { endArrival(); $('#welcome').classList.add('gone'); document.body.classList.remove('welcoming'); Sound.start(); }
$('#welcomeTour').onclick = () => { leaveWelcome(); startTour(0); };
$('#welcomeExplore').onclick = () => { leaveWelcome(); Sound.click(); // the garden already lies below: the title gives way to the buttons
  lastInput = performance.now(); setMode('overview'); showHint(LOOK_HINT); setTimeout(() => { if (mode === 'overview') hideHint(); }, 8000);
};
// one segment per stop: shows how far along you are, and tapping one jumps straight to that stop
const segs = TOUR.map((st, j) => {
  const b = document.createElement('button'); b.className = 'seg'; b.setAttribute('aria-label', `Stop ${j + 1}: ${st.title}`); b.title = st.title;
  b.onclick = () => { if (j !== tour.i) { Sound.click(); showStop(j); } };
  $('#tourBar').appendChild(b); return b;
});
$('#tourNext').onclick = () => { Sound.click(); nextStop(); };
$('#tourPrev').onclick = () => { Sound.click(); if (tour.i > 0) showStop(tour.i - 1); };
$('#tourPause').onclick = () => {
  tour.paused = !tour.paused; Sound.click();
  paintPause(tour.paused);
  if (tour.paused) { clearTimeout(tour.timer); Narrator.stop(); } else if (tour.spoken) nextStop(); else tell(Narrator.time());
};
// quicker, slower, or as it is: each visitor's own choice, kept for the whole tour
$('#tourSpeed').onclick = () => {
  const v = { 1: 1.25, 1.25: 0.8, 0.8: 1 }[Narrator.speed], how = Narrator.setSpeed(v), b = $('#tourSpeed'); Sound.click();
  b.textContent = `${v}×`; b.setAttribute('aria-label', `Speed ${v} times. Tap to change`); b.classList.toggle('on', v !== 1);
  if (mode === 'tour' && !tour.paused && !tour.spoken && how !== 'clip') tell(Narrator.time());
};
$('#tourClose').onclick = () => { Sound.click(); endTour(true); };
$('#againBtn').onclick = () => startTour(0);
$('#realBtn').onclick = () => { $('#exploreBtn').onclick(); openSheet('#about'); const body = $('#about .sheetbody'); body.scrollTop += $('#realHead').getBoundingClientRect().top - body.getBoundingClientRect().top - 16; };
$('#exploreBtn').onclick = () => { $('#tourEnd').classList.remove('open'); if (tour.dusk) { tour.dusk = 0; setNightTo(false); } }; // and a new morning

// ---------------- computers: keyboard & mouse ----------------
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea')) return;
  const welcoming = document.body.classList.contains('welcoming');
  if (e.key === 'Escape') {
    const open = document.querySelector('.sheet.open');
    if (open) { open.classList.remove('open'); return; }
    if (card.classList.contains('open')) { closeCard(); return; }
    if (mode === 'tour') { Sound.click(); endTour(true); }
    return;
  }
  if (welcoming || document.querySelector('.sheet.open')) return;
  if (!stepLine.hidden && card.classList.contains('open') && /^Arrow(Left|Right)$/.test(e.code)) { e.preventDefault(); $(e.code === 'ArrowRight' ? '#cardMore' : '#cardBack').click(); return; }
  if (mode === 'tour') {
    if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); $('#tourPause').click(); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); $('#tourNext').click(); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); $('#tourPrev').click(); }
    return;
  }
  if (/^Arrow/.test(e.code)) e.preventDefault(); // walk, don't scroll the page
});
// what's under the mouse: a hand for things you can open, grab for the view
let hoverT = 0, hoverMark = false;
canvas.addEventListener('pointerleave', () => { hoverMark = false; });
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  if (down && down.moved >= 10) { canvas.style.cursor = 'grabbing'; return; }
  if (e.buttons) { hoverMark = false; return; }
  const now = performance.now(); if (now - hoverT < 90) return; hoverT = now;
  if (mode === 'tour' || mode === 'fly' || mode === 'water') { canvas.style.cursor = ''; return; }
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(G.pickables, false)[0];
  const id = hit && G.identify(hit, ray.ray);
  canvas.style.cursor = !id ? 'grab' : (mode === 'walk' || !WALKABLE.has(id)) ? 'pointer' : 'grab';
  // in walk mode, show where a click would take you
  hoverMark = mode === 'walk' && walk.tx === null && (WALKABLE.has(id) || id === 'terrace-top') && id !== 'steps';
  if (hoverMark) { marker.position.set(hit.point.x, hit.point.y + 0.04, hit.point.z); marker.material.opacity = 0.45; }
});
canvas.addEventListener('pointerup', () => { if (canvas.style.cursor === 'grabbing') canvas.style.cursor = 'grab'; });

// phones: pull the card or a sheet's header down to close it
function swipeToClose(el, handle, close) {
  let y0 = null, dy = 0;
  handle.addEventListener('touchstart', (e) => { if (el.scrollTop > 0 && el === handle) return; y0 = e.touches[0].clientY; dy = 0; el.style.transition = 'none'; }, { passive: true });
  handle.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); el.style.transform = dy ? `translateY(${dy}px)` : ''; }, { passive: true });
  const end = () => { if (y0 == null) return; y0 = null; el.style.transition = ''; el.style.transform = ''; if (dy > 70) close(); };
  handle.addEventListener('touchend', end); handle.addEventListener('touchcancel', end);
}
swipeToClose(card, card, closeCard);
for (const s of document.querySelectorAll('.sheet')) swipeToClose(s, s.querySelector('.sheethead') || s, () => s.classList.remove('open'));

// ---------------- the phone as a window: turn it and the view turns with it ----------------
const Motion = (() => {
  const e = new THREE.Euler(), q = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), q0 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), f = new THREE.Vector3(), up = new THREE.Vector3();
  let on = false, heard = false, yaw = null, pitch = 0, dy = 0, dp = 0, timer = 0; const btn = $('#btnMotion');
  function sense(ev) {
    if (ev.alpha == null || ev.beta == null) return; heard = true;
    const d = Math.PI / 180; e.set(ev.beta * d, ev.alpha * d, -ev.gamma * d, 'YXZ');
    q.setFromEuler(e).multiply(q1).multiply(q0.setFromAxisAngle(Z, -(screen.orientation?.angle ?? window.orientation ?? 0) * d));
    f.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
    // pointing almost straight up or down, "which way it faces" is read from the top edge of the phone instead
    const flat = Math.abs(f.y) > 0.85, hx = flat ? -up.x * Math.sign(f.y) : f.x, hz = flat ? -up.z * Math.sign(f.y) : f.z, y = Math.atan2(-hx, -hz), p = Math.asin(THREE.MathUtils.clamp(f.y, -1, 1));
    if (yaw !== null) { const s = Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)); if (Math.abs(s) < 1) { dy += s; dp += p - pitch; } }
    yaw = y; pitch = p;
  }
  function set(v) {
    on = v; yaw = null; dy = dp = 0; clearTimeout(timer); btn.setAttribute('aria-pressed', String(on));
    removeEventListener('deviceorientation', sense); if (on) { heard = false; addEventListener('deviceorientation', sense); timer = setTimeout(() => { if (!heard) { set(false); toast('This phone does not share its movement'); } }, 1500); }
  }
  if (isPhone && 'DeviceOrientationEvent' in window) { btn.hidden = false; $('#howMotion').hidden = false; }
  btn.onclick = async () => {
    Sound.click(); if (on) { set(false); return; }
    try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') { toast('Allow motion to look around with your phone', 3200); return; } } catch { toast('Allow motion to look around with your phone', 3200); return; }
    set(true); toast('Now move your phone to look around', 3000);
  };
  return {
    get on() { return on; },
    // called every frame: eases out the small shake of a hand
    step(dt) {
      if (!on) return; const k = Math.min(1, dt * 16), y = dy * k, p = dp * k; dy -= y; dp -= p;
      if (mode === 'walk' && !present) { walk.yaw += y; walk.pitch = THREE.MathUtils.clamp(walk.pitch + p, -1.0, 0.9); if (Math.abs(y) + Math.abs(p) > 0.004) walk.facing = null; }
      else if (mode === 'tour' && tourView && !fly) { tourView.yaw = THREE.MathUtils.clamp(tourView.yaw + y, -1.3, 1.3); tourView.pitch = THREE.MathUtils.clamp(tourView.pitch + p, -0.5, 0.5); if (Math.abs(y) + Math.abs(p) > 0.002) lastInput = performance.now(); }
    },
  };
})();

// ---------------- hints & toasts ----------------
function hideHint() { if (hintShown) { hintShown = false; $('#hint').classList.add('hidden'); } }
function showHint(html) { const h = $('#hint'); h.innerHTML = html; h.classList.remove('hidden'); hintShown = true; }
let toastT = 0;
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }

// ---------------- resize & loop ----------------
let clockT = 0;
let viewOff = 0, viewSide = false; // how far the picture is shifted to clear a panel (see applyOff)
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; viewSide = null; // the view offset is worked out again for the new size
  baseFov = w < h ? 68 : 58; camera.fov = mode === 'walk' && walk.fov ? walk.fov : baseFov; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

setMode('overview'); placeOrbit();
const tourPanel = $('#tourPanel');
const panelsAtSide = () => innerWidth > innerHeight && (innerWidth >= 760 || innerHeight <= 520); // a tablet held upright has its panels below, like a phone
// Shift the picture without stretching it: off > 0 moves it up (or right, when side is set), off < 0 moves it left.
// The camera's frame is made bigger than the screen and only part of it shown; aspect and zoom keep the scale true.
function applyOff(off, side) {
  const w = innerWidth, h = innerHeight, a = Math.abs(off);
  if (a < 1) { camera.aspect = w / h; camera.zoom = 1; camera.clearViewOffset(); }
  else if (side) { camera.aspect = (w + a) / h; camera.zoom = 1; camera.setViewOffset(w + a, h, off > 0 ? 0 : a, 0, w, h); }
  else { camera.aspect = w / (h + a); camera.zoom = h / (h + a); camera.setViewOffset(w, h + a, 0, a, w, h); }
}
// how far to move the picture so the thing an info card describes stays in view beside or above the card
let cardLift = { off: 0, side: false };
function liftFor(point) {
  cardLift = { off: 0, side: panelsAtSide() };
  if (!point) return;
  applyOff(0, false); const v = point.clone().project(camera); applyOff(viewOff, viewSide);
  if (v.z > 1 || Math.abs(v.x) > 1.2 || Math.abs(v.y) > 1.2) return;
  const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, m = 28;
  if (!cardLift.side) {
    const top = card.offsetTop - m;
    if (y > top) cardLift.off = Math.min(2 * (y - top), innerHeight * 0.9);
  } else if (card.offsetLeft > innerWidth / 2) { // card on the right: move the picture left
    const left = card.offsetLeft - m;
    if (x > left) cardLift.off = -Math.min(2 * (x - left), innerWidth * 0.9);
  } else { // card on the left: move the picture right
    const right = card.offsetLeft + card.offsetWidth + m;
    if (x < right) cardLift.off = Math.min(2 * (right - x), innerWidth * 0.9);
  }
}
let last = performance.now(), frames = 0, fpsT = 0, stepAcc = 0, running = true, qualityLast = performance.now();
const maxPR = renderer.getPixelRatio();
// Order of steps for a slow phone: costly extras first (see setDetail in garden.js), then sharpness, then the mirror itself.
let quality = { detail: 0, pr: maxPR, ceil: maxPR, slow: 0, good: 0, tried: 0, capped: false };
function tuneQuality(q, fps, t) {
  const n = { ...q };
  if (t < 3) return n;
  // Low Power Mode holds iPhones at a steady 30: if two steps lighter changed nothing, that's what it is, so give the full picture back
  const at30 = fps > 28.5 && fps < 31;
  if (at30 && q.capped) return n;
  if (at30 && q.tried >= 2) return { ...n, detail: 0, pr: maxPR, ceil: maxPR, slow: 0, good: 0, tried: 0, capped: true };
  n.slow = fps < 42 ? q.slow + 1 : 0;
  if (n.slow >= 2 || fps < 26) {
    n.slow = 0; n.good = 0; n.tried = at30 ? q.tried + 1 : 0;
    if (q.detail < 2) n.detail++;
    else if (q.pr > 1.05) { n.ceil = q.pr * 0.97; n.pr = Math.max(0.85, q.pr * 0.82); } // a sharpness that proved too slow is never tried again
    else if (q.detail < 3) n.detail++;
    else if (q.pr > 0.86) { n.ceil = q.pr * 0.97; n.pr = Math.max(0.85, q.pr * 0.82); }
  } else if (fps > 57 && q.pr < q.ceil - 0.05) { if ((n.good = q.good + 1) >= 3) { n.pr = Math.min(q.ceil, q.pr * 1.12); n.good = 0; } }
  return n;
}
const clock0 = performance.now();
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(loop); }
  // a tour left behind waits, paused, at the same sentence
  else if (mode === 'tour' && !tour.paused) $('#tourPause').click(); else Narrator.stop();
});

function loop(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = (now - clock0) / 1000;
  if (mode === 'tour') followCaption(dt);
  updateMe();

  Motion.step(dt);
  // glide a little after a swipe
  if (!fly && !pointers.size && (Math.abs(lookVel.x) + Math.abs(lookVel.y)) > 0.01) {
    turnView(lookVel.x * dt * 1000, lookVel.y * dt * 1000);
    const f = Math.exp(-dt * 5); lookVel.x *= f; lookVel.y *= f;
  }
  if (fly) {
    fly.t += dt / fly.dur; const k = ease(Math.min(1, fly.t));
    // when coming down, travel across first and then descend (and the reverse going up),
    // so the camera never cuts through walls or the gateway
    const fast = ease(Math.min(1, fly.t * 1.35)), slow = ease(Math.max(0, fly.t * 1.35 - 0.35));
    const down = fly.to.y < fly.from.y;
    const kxz = down ? fast : slow, ky = down ? slow : fast;
    camera.position.set(fly.from.x + (fly.to.x - fly.from.x) * kxz, fly.from.y + (fly.to.y - fly.from.y) * ky, fly.from.z + (fly.to.z - fly.from.z) * kxz);
    // next to the gateway, swing out into the garden first, clear of its eaves
    const foot = down ? fly.to : fly.from, near = Math.abs(foot.x) < 15 && foot.z < 60 ? Math.max(0, foot.z - 46) : 0;
    if (near && Math.abs(fly.to.y - fly.from.y) > 15) { const q = Math.min(1, down ? 1 - fly.t : fly.t); camera.position.z -= near * THREE.MathUtils.smoothstep(q, 0, 0.16) * (1 - THREE.MathUtils.smoothstep(q, 0.3, 0.6)); }
    if (Math.abs(fly.to.y - fly.from.y) < 15) camera.position.y += Math.sin(Math.PI * k) * fly.lift;
    camera.quaternion.slerpQuaternions(fly.q0, fly.q1, ease(Math.min(1, fly.t * 1.15)));
    if (fly.t >= 1) { const d = fly.done; fly = null; d && d(); }
  } else if (mode === 'tour' || mode === 'water') placeTour(dt);
  else if (mode === 'making') placeMaking(dt);
  else if (mode === 'overview') {
    if (arriving()) placeArrival(dt);
    else if (document.body.classList.contains('welcoming')) { if (!calm.matches) orbit.yaw += dt * 0.02; placeOrbit(); }
    else { if (now - lastInput > 4000) orbit.yaw += dt * 0.035; placeOrbit(); }
  } else if (mode === 'walk') {
    // keyboard walking
    if (keys.size) {
      const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
      const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const side = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
      walk.yaw += turn * dt * 1.6;
      if (fwd || side) {
        walk.tx = walk.tz = null; walk.arrive = null; walk.sit = false;
        const sp = 4.2 * dt, sy = Math.sin(walk.yaw), cy = Math.cos(walk.yaw);
        const [nx, nz] = stepWalk(walk.x, walk.z, walk.x + (-sy * fwd + cy * side) * sp, walk.z + (-cy * fwd - sy * side) * sp);
        stepAcc += Math.hypot(nx - walk.x, nz - walk.z); walk.x = nx; walk.z = nz;
        if (stepAcc > 1.4) { stepAcc = 0; Sound.step(); }
      }
    }
    const wantFov = walk.fov || baseFov;
    if (Math.abs(camera.fov - wantFov) > 0.05 && Math.abs(viewOff) < 1) { camera.fov += (wantFov - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
    if (walk.tx !== null) {
      const way = [[walk.tx, walk.tz], ...(walk.route || [])];
      let left = 0; { let px = walk.x, pz = walk.z; for (const [qx, qz] of way) { left += Math.hypot(qx - px, qz - pz); px = qx; pz = qz; } }
      // look a little way ahead along the walk: the view turns into a bend before we reach it, and we slow down for it
      let ax = walk.x, az = walk.z, ahead = Math.min(left, 2.2 + walk.pace * 0.42);
      for (const [qx, qz] of way) { const l = Math.hypot(qx - ax, qz - az); if (l >= ahead) { ax += (qx - ax) / (l || 1) * ahead; az += (qz - az) / (l || 1) * ahead; break; } ahead -= l; ax = qx; az = qz; }
      const aim = Math.atan2(walk.x - ax, walk.z - az), off = Math.abs(Math.atan2(Math.sin(aim - walk.yaw), Math.cos(aim - walk.yaw)));
      const h = heightAt(walk.x, walk.z), climbing = h > 0.05 && h < 4.45; // take the steps at a calmer pace
      let want = Math.min(climbing ? 5.5 : 13, 0.5 + left * 1.05); if (walk.autoTurn) want = Math.min(want, Math.max(2.4, want * (1 - 0.6 * Math.min(1, off / 1.1))));
      walk.pace += (want - walk.pace) * Math.min(1, dt * (want > walk.pace ? 2.4 : 5)); // gather speed and lose it gently
      let s = Math.min(left, walk.pace * dt), nx = walk.x, nz = walk.z; stepAcc += s;
      for (;;) { // along the line, through as many of its points as this step reaches
        const l = Math.hypot(walk.tx - nx, walk.tz - nz);
        if (l > s && l > 0.02) { nx += (walk.tx - nx) / l * s; nz += (walk.tz - nz) / l * s; break; }
        nx = walk.tx; nz = walk.tz; s -= Math.min(s, l);
        if (walk.route?.length) [walk.tx, walk.tz] = walk.route.shift(); else { walk.tx = walk.tz = null; break; }
      }
      // a tree in the way: ease round it on the side we are already on
      const [cx, cz] = avoidTrees(nx, nz);
      if (cx !== nx || cz !== nz) {
        const mx = nx - walk.x, mz = nz - walk.z, m = Math.hypot(mx, mz) || 1e-6, px = -mz / m, pz = mx / m, sgn = Math.sign((cx - nx) * px + (cz - nz) * pz) || 1;
        [nx, nz] = avoidTrees(cx + px * sgn * m * 0.6, cz + pz * sgn * m * 0.6);
      }
      // held up (a point of the walk lies behind something): go on to the next one
      if (left < walk.best - 0.05) { walk.best = left; walk.held = 0; } else if ((walk.held += dt) > 1.2) { walk.held = 0; walk.best = Infinity; if (walk.route?.length) [walk.tx, walk.tz] = walk.route.shift(); else walk.tx = walk.tz = null; }
      walk.x = nx; walk.z = nz;
      if (walk.tx === null) { walk.pace = 0; if (walk.face) walk.facing = walk.face; const a = walk.arrive; walk.arrive = null; if (a) setTimeout(a, 350); }
      else { // the head turns smoothly too: it starts and stops turning gently, and never whips round
        const d = walk.autoTurn && left > 1.6 ? Math.atan2(Math.sin(aim - walk.yaw), Math.cos(aim - walk.yaw)) : 0;
        walk.spin += (THREE.MathUtils.clamp(d * 3, -2.2, 2.2) - walk.spin) * Math.min(1, dt * 6); walk.yaw += walk.spin * dt;
        // after looking down at a flower or up at a tree, look ahead again on the way (a drag during the walk is left alone)
        if (walk.autoTurn && left > 2.5) { // going up the steps, look up to where they lead
          const up = heightAt(ax, az) > h + 0.3; walk.pitch += (THREE.MathUtils.clamp(walk.pitch, up ? 0.24 : -0.16, up ? 0.4 : 0.2) - walk.pitch) * Math.min(1, dt * 2.2); }
      }
      if (stepAcc > 1.4) { stepAcc = 0; Sound.step(); }
    } else walk.pace = walk.spin = 0;
    if (present && card.classList.contains('open')) { if (walk.tx !== null || keys.size) present = null; else framePlant(dt); }
    // after arriving, turn to look at what was tapped
    if (walk.facing && walk.tx === null) {
      const f = walk.facing, ddx = f.x - walk.x, ddz = f.z - walk.z;
      const yawT = Math.atan2(-ddx, -ddz), hd = Math.max(0.5, Math.hypot(ddx, ddz));
      const pitchT = THREE.MathUtils.clamp(Math.atan2(f.y - walk.y, hd), -0.7, 0.45);
      const done = turnToward(yawT, dt * 3);
      walk.pitch += (pitchT - walk.pitch) * Math.min(1, dt * 3);
      if (done && Math.abs(pitchT - walk.pitch) < 0.02) walk.facing = null;
    }
    // the eyes follow the ground a little late, so aim for the ground a little ahead: then on the steps they rise and sink with the feet
    const ux = dt > 0 && walk.ox !== undefined ? (walk.x - walk.ox) / dt : 0, uz = dt > 0 && walk.oz !== undefined ? (walk.z - walk.oz) / dt : 0, lead = Math.hypot(ux, uz) < 16 ? 1 / 6 : 0; walk.ox = walk.x; walk.oz = walk.z;
    const gh = heightAt(walk.x + ux * lead, walk.z + uz * lead), ground = gh + (gh > 0.05 && gh < 4.45 ? 0.25 : 0); // on a step: the tread stands above the slope
    const gy = ground + (walk.sit ? 1.36 : EYE + (onCarpet(walk.x, walk.z) ? 0.2 : 0));
    walk.y += (gy - walk.y) * Math.min(1, dt * (walk.sit ? 2.6 : 6));
    placeWalk();
    const dw = Math.min(Math.abs(walk.x), Math.abs(walk.z), Math.hypot(walk.x, walk.z) * 0.6);
    Sound.setWater(0.03 + 0.09 * Math.max(0, 1 - dw / 18));
  }
  if (mode !== 'walk') Sound.setWater(0.04);
  if (picked.material.opacity > 0) {
    picked.userData.t += dt;
    picked.material.opacity = Math.max(0, 1 - Math.max(0, picked.userData.t - 1.6) * 1.5);
    picked.rotation.y += dt;
  }
  if (trail.count) {
    if (mode !== 'walk' || walk.tx === null) trail.count = 0;
    else for (let i = trail.count - 1; i >= Math.max(0, trail.count - 4); i--) if (Math.hypot(trailAt[i][0] - walk.x, trailAt[i][1] - walk.z) < 1.5) { trail.count = i; break; }
  }
  if (marker.material.opacity > 0) {
    marker.material.opacity = walk.tx !== null ? 0.9 : hoverMark ? 0.45 : Math.max(0, marker.material.opacity - dt * 2);
    marker.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
  }

  // during the tour on a tall screen, lift the picture so it sits above the caption panel
  // (on a phone held sideways, or a big screen, the panel is at the side, so shift the picture sideways instead)
  const sidePanel = panelsAtSide();
  // the welcome screen does the same, so the garden shows above (or beside) the title instead of under it;
  // and an open info card lifts the view if it would cover the thing it is about
  const welcomeCard = document.body.classList.contains('welcoming') && !(arriving() && arrival.t < 1.5) && $('.wcard');
  const wantOff = mode === 'tour' ? (sidePanel ? (tourPanel.offsetWidth + 20) * 0.9 : tourPanel.offsetHeight * 0.85)
    : welcomeCard ? (sidePanel ? welcomeCard.offsetWidth * 0.9 : welcomeCard.offsetHeight * 0.75)
    : water >= 0 || mode === 'making' ? (sidePanel ? (card.offsetLeft > innerWidth / 2 ? -1 : 1) * (card.offsetWidth + 20) * 0.9 : (card.offsetHeight + 20) * 0.9)
    : mode === 'overview' && !sidePanel && innerWidth < innerHeight && !card.classList.contains('open') ? $('#stories').offsetHeight * 0.7
    : card.classList.contains('open') && cardLift.side === sidePanel ? cardLift.off : 0;
  if (Math.abs(wantOff - viewOff) > 0.5 || sidePanel !== viewSide) {
    if (sidePanel !== viewSide) { viewSide = sidePanel; viewOff = 0; }
    viewOff += (wantOff - viewOff) * Math.min(1, dt * 5);
    if (Math.abs(wantOff - viewOff) <= 0.5) viewOff = wantOff; // settle exactly, so 'no offset' really is zero
    applyOff(viewOff, sidePanel);
  }
  // high above the garden nothing is near the camera, so push the near plane out: far more depth precision,
  // which stops close-together surfaces (paving and its marble edging, the terrace top) flickering from above
  const wantNear = camera.position.y > 42 ? Math.min(10, 0.3 + (camera.position.y - 42) * 0.2) : 0.3; // the dome top is about 42 m up
  // the garden cut open: the picture's front edge moves forward to the channel, so nothing nearer than that is drawn
  const slab = WATER[water], cutting = slab?.cut !== undefined && (mode === 'water' || fly?.t > 0.86);
  sliced = cutting ? Math.min(1, sliced + dt / (calm.matches ? 0.01 : 1.2)) : Math.max(0, sliced - dt / 0.25);
  const near = sliced ? wantNear + Math.max(0, camera.position.z - 0.3 - wantNear) * sliced * sliced * (3 - 2 * sliced) : wantNear;
  if (sliced ? camera.near !== near : Math.abs(camera.near - near) > 0.1) { camera.near = near; camera.updateProjectionMatrix(); }
  G.works.cut(sliced); cutTags.classList.toggle('on', sliced === 1);
  if (sliced && slab?.labels) slab.labels.forEach(([, x, y], i) => { tmpV.set(x, y, 0.3).project(camera); cutTags.children[i].style.transform = `translate(${((tmpV.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tmpV.y) / 2 * innerHeight).toFixed(1)}px)`; });
  clockT = t; G.update(dt, t);
  renderer.render(scene, camera);
  document.body.classList.toggle('presenting', !!present);
  updateTags();

  // keep things smooth: look at the frame rate every 2.5 s, lighten the picture a step if it is slow,
  // and sharpen it again (up to the device's best) when there is time to spare
  const gap = (now - qualityLast) / 1000; qualityLast = now;
  if (gap > 0.8 || G.travelling) { frames = 0; fpsT = 0; } // back from another app, or one long pause: says nothing about speed
  else { frames++; fpsT += gap; }
  if (fpsT > 2.5) {
    const next = tuneQuality(quality, frames / fpsT, t);
    if (next.detail !== quality.detail) G.setDetail(next.detail);
    if (Math.abs(next.pr - quality.pr) > 0.001) { renderer.setPixelRatio(next.pr); resize(); renderer.render(scene, camera); } // resizing wipes the picture: draw it again at once, or the screen blinks
    quality = next;
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(loop);
}
// build the shaders, render shadows once things are in place, then start
await G.prepare();
if (!calm.matches) G.sunrise();
if (!calm.matches) startArrival();
renderer.render(scene, camera);
requestAnimationFrame((n) => { last = qualityLast = n; loop(n); });

if (calm.matches) { const el = $('#loading'); el.classList.add('gone'); setTimeout(() => el.remove(), 300); }
else addEventListener('pointerdown', (e) => { if (arriving() && arrival.t > 0.5 && !e.target.closest('button')) endArrival(); });

// help with debugging from the console
window.__garden = { G, arrival, goTo, get present() { return present; }, tour, get tourView() { return tourView; }, Narrator, finishFly: (t = 1) => { if (fly) fly.t = t; }, screen: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, walkState: () => ({ ...walk }), walk, pickAt: (sx, sy) => { ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(G.pickables, false)[0]; return h ? G.identify(h, ray.ray) : 'sky'; }, camera, renderer, scene, get quality() { return quality; }, tuneQuality, get mode() { return mode; }, startTour, goToPlace, followWater, startMaking, makingAt: (t) => { makingT = makingTo = t; for (let i = 0; i < 200; i++) placeMaking(0.0001 + (i ? 0 : 0)); const m = MAKING[making]; orbit.yaw = m.yaw; orbit.pitch = m.pitch; orbit.dist = m.dist * makingFar(); orbit.target.set(...m.target); }, PLACES };

// keep working offline if the network drops during a visit (see sw.js)
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
