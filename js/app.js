import * as THREE from 'three';
import { createGarden, heightAt, clampWalk, WALL_IN } from './garden.js';
import { TOUR, PLACES, FLORA } from './content.js';
import { planSVG, floraSVG } from './drawings.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');
const isPhone = matchMedia('(pointer: coarse)').matches;
const lowPower = isPhone && (navigator.hardwareConcurrency || 4) <= 4;

let G;
try {
  G = createGarden(canvas, { lowPower });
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
const walk = { x: 0, z: 55, yaw: 0, pitch: 0.06, y: EYE, tx: null, tz: null };
let fly = null;
let lastInput = performance.now();

function placeOrbit() {
  const { yaw, pitch, dist, target } = orbit;
  camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(target);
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
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); down = null; }
  lastInput = performance.now(); Sound.start();
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY; lastInput = performance.now();
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (mode === 'overview' && pinch0) orbit.dist = THREE.MathUtils.clamp(orbit.dist * pinch0 / d, 45, 300);
    pinch0 = d; return;
  }
  if (down) down.moved += Math.abs(dx) + Math.abs(dy);
  const k = 0.0042 * (isPhone ? 1.25 : 1);
  if (mode === 'overview') {
    orbit.yaw -= dx * k; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * k, 0.12, 1.45);
  } else if (mode === 'walk') {
    walk.yaw += dx * k * 0.9; walk.pitch = THREE.MathUtils.clamp(walk.pitch + dy * k * 0.9, -0.9, 0.9);
  }
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch0 = 0;
  if (down && e.type === 'pointerup' && down.moved < 10 && performance.now() - down.t < 500) onTap(e.clientX, e.clientY);
  if (pointers.size === 0) down = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); lastInput = performance.now();
  if (mode === 'overview') orbit.dist = THREE.MathUtils.clamp(orbit.dist * Math.exp(e.deltaY * 0.001), 45, 300);
}, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const marker = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false }));
scene.add(marker);

function onTap(cx, cy) {
  if (mode === 'tour' || mode === 'fly') return;
  closeCard();
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(G.pickables, false)[0];
  let x, z;
  if (hit) {
    const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    x = hit.point.x; z = hit.point.z;
    if (Math.abs(n.y) < 0.6) { x += n.x * 2.5; z += n.z * 2.5; } // tapped a wall: stop in front of it
  } else if (mode === 'walk') {
    const d = ray.ray.direction; x = walk.x + d.x * 30; z = walk.z + d.z * 30;
  } else return;
  if (x < WALL_IN.x0 - 5 || x > WALL_IN.x1 + 5 || z < WALL_IN.z0 - 5 || z > WALL_IN.z1 + 12) { toast('That is outside the garden walls'); return; }
  [x, z] = clampWalk(x, z);
  hideHint();
  if (mode === 'overview') {
    const back = new THREE.Vector3(camera.position.x - x, 0, camera.position.z - z).normalize();
    const p = [x + back.x * 0.01, heightAt(x, z) + EYE, z + back.z * 0.01];
    const look = [x - back.x * 20, heightAt(x, z) + EYE + 0.6, z - back.z * 20];
    setMode('fly');
    flyTo(p, look, 2.6, () => enterWalk(p, look));
    return;
  }
  walk.tx = x; walk.tz = z;
  marker.position.set(x, heightAt(x, z) + 0.06, z); marker.material.opacity = 0.95; marker.scale.setScalar(1);
  Sound.click();
}

function enterWalk(p, look) {
  walk.x = p[0]; walk.z = p[2]; walk.y = p[1];
  [walk.yaw, walk.pitch] = lookToYawPitch(new THREE.Vector3(...p), new THREE.Vector3(...look));
  walk.tx = walk.tz = null; setMode('walk');
}
function enterOverview() {
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  orbit.yaw = Math.atan2(-fwd.x, -fwd.z) + Math.PI; // keep facing roughly the same way
  orbit.yaw = Math.atan2(Math.sin(orbit.yaw), Math.cos(orbit.yaw));
  orbit.pitch = 0.62; orbit.dist = 175;
  const { yaw, pitch, dist, target } = orbit;
  const p = [target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist];
  setMode('fly'); flyTo(p, target.toArray(), 2.4, () => setMode('overview'));
}
function goToPlace(pl) {
  closeAll();
  const p = [pl.walk[0], heightAt(pl.walk[0], pl.walk[1]) + EYE, pl.walk[1]];
  // look at the place, but never tilt more than ~20 degrees up or down
  const dx = pl.at[0] - p[0], dz = pl.at[2] - p[2], hd = Math.max(Math.hypot(dx, dz), 0.1);
  const dy = THREE.MathUtils.clamp(pl.at[1] - 3 - p[1], -hd * 0.35, hd * 0.35);
  const look = [pl.at[0], p[1] + dy, pl.at[2]];
  setMode('fly'); flyTo(p, look, undefined, () => enterWalk(p, look));
}

function setMode(m) {
  mode = m;
  document.body.dataset.mode = m;
  const v = $('#btnView'), over = m === 'overview';
  v.querySelector('span').textContent = over ? 'Walk in' : 'Above';
  v.querySelector('use').setAttribute('href', over ? '#i-walk' : '#i-above');
}

// ---------------- name tags ----------------
const tagLayer = $('#tags');
const tags = PLACES.map((pl) => {
  const b = document.createElement('button'); b.className = 'tag'; b.textContent = pl.name;
  b.addEventListener('click', (e) => { e.stopPropagation(); openCard(pl); });
  tagLayer.appendChild(b); return { pl, el: b, v: new THREE.Vector3(...pl.at) };
});
const tmpV = new THREE.Vector3();
const placed = [];
function updateTags() {
  const show = mode === 'overview' || mode === 'walk';
  placed.length = 0;
  for (const t of tags) t.d = camera.position.distanceTo(t.v);
  for (const t of [...tags].sort((a, b) => a.d - b.d)) {
    tmpV.copy(t.v).project(camera);
    const d = t.d;
    const vis = show && tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05 && d < (mode === 'walk' ? 95 : 400) && d > 3;
    if (!vis) { if (t.on) { t.el.style.opacity = 0; t.el.style.pointerEvents = 'none'; t.on = false; } continue; }
    const sx = (tmpV.x + 1) / 2 * innerWidth, sy = (1 - tmpV.y) / 2 * innerHeight;
    t.w ||= t.el.offsetWidth || 120;
    // skip a tag that would cover a nearer one
    const box = [sx - t.w / 2 - 4, sy - 40, sx + t.w / 2 + 4, sy];
    if (placed.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) { if (t.on) { t.el.style.opacity = 0; t.el.style.pointerEvents = 'none'; t.on = false; } continue; }
    placed.push(box);
    t.on = true; t.el.style.opacity = 1; t.el.style.pointerEvents = 'auto';
    t.el.style.transform = `translate(-50%,-100%) translate(${sx}px, ${sy}px)`;
    t.el.style.zIndex = String(1000 - Math.round(d));
  }
}

// ---------------- info card ----------------
const card = $('#card');
let cardTimer = 0;
function openCard(pl) {
  closeAll(true);
  $('#cardTitle').textContent = pl.name; $('#cardText').textContent = pl.text;
  $('#cardGo').onclick = () => goToPlace(pl);
  card.classList.add('open'); Sound.click();
  clearTimeout(cardTimer); cardTimer = setTimeout(closeCard, 25000);
}
function closeCard() { card.classList.remove('open'); }
$('#cardClose').onclick = closeCard;

// ---------------- sheets (plan, flora, about) ----------------
function openSheet(id) { closeAll(); $(id).classList.add('open'); Sound.click(); }
function closeAll(keepCard) {
  for (const s of document.querySelectorAll('.sheet.open')) s.classList.remove('open');
  if (!keepCard) closeCard();
}
for (const b of document.querySelectorAll('.sheet .close')) b.onclick = () => closeAll();

$('#planWrap').innerHTML = planSVG(PLACES);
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

$('#floraGrid').innerHTML = FLORA.map(f => `<article class="flora"><div class="pic">${floraSVG(f.id)}</div><div><h3>${f.name}</h3><p class="local">${f.local}</p><p>${f.text}</p></div></article>`).join('');

$('#btnPlan').onclick = () => openSheet('#plan');
$('#btnFlora').onclick = () => openSheet('#flora');
$('#btnAbout').onclick = () => openSheet('#about');
$('#btnView').onclick = () => { closeAll(); Sound.start(); if (mode === 'overview') goToPlace({ walk: [0, 55], at: [0, 9, -75] }); else if (mode === 'walk') enterOverview(); };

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
  let stepBuf;
  return {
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
      const loop = () => { chirp(); setTimeout(loop, 2500 + Math.random() * 6000); }; setTimeout(loop, 1500);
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
function paintMute() { const b = $('#btnSound'); b.setAttribute('aria-pressed', String(!Sound.muted)); b.setAttribute('aria-label', Sound.muted ? 'Sound off' : 'Sound on'); b.querySelector('use').setAttribute('href', Sound.muted ? '#i-mute' : '#i-sound'); }
$('#btnSound').onclick = () => { Sound.start(); Sound.toggle(); paintMute(); if (Sound.muted) Narrator.stop(); else if (mode === 'tour' && !tour.paused) Narrator.say(TOUR[tour.i].text, tourSpoken); };
paintMute();

// ---------------- narration (speech + captions) ----------------
const Narrator = (() => {
  const ss = window.speechSynthesis;
  let voice = null, token = 0, fallback = 0;
  function pickVoice() {
    if (!ss) return;
    const vs = ss.getVoices(); if (!vs.length) return;
    const by = (f) => vs.find(f);
    voice = by(v => /en[-_]IN/i.test(v.lang)) || by(v => /en[-_]GB/i.test(v.lang) && /female|Serena|Kate|Martha|Google UK/i.test(v.name)) || by(v => /en[-_]GB/i.test(v.lang)) || by(v => /^en/i.test(v.lang)) || null;
  }
  if (ss) { pickVoice(); ss.onvoiceschanged = pickVoice; }
  return {
    available: !!ss,
    say(text, done) {
      const my = ++token; clearTimeout(fallback);
      const words = text.split(/\s+/).length;
      const finish = () => { if (my === token) { token++; clearTimeout(fallback); done && done(); } };
      if (!ss || Sound.muted) { fallback = setTimeout(finish, Math.max(9, words / 2.6) * 1000); return; }
      ss.cancel();
      // speak one sentence at a time: long utterances get cut off in some browsers
      const parts = text.match(/[^.!?]+[.!?]+/g) || [text];
      let k = 0;
      const next = () => {
        if (my !== token) return;
        if (k >= parts.length) return finish();
        const u = new SpeechSynthesisUtterance(parts[k++].trim());
        if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
        u.rate = 0.95; u.onend = next; u.onerror = next;
        ss.speak(u);
      };
      next();
      fallback = setTimeout(finish, (words / 1.6 + 6) * 1000); // safety net if the browser never reports the end
    },
    stop() { token++; clearTimeout(fallback); if (ss) ss.cancel(); },
  };
})();

// ---------------- guided tour ----------------
const tour = { i: 0, paused: false, arrived: false, spoken: false, timer: 0 };
function startTour(i = 0) {
  closeAll(); Sound.start(); hideHint();
  $('#tourEnd').classList.remove('open');
  document.body.classList.add('touring');
  setMode('tour'); tour.paused = false; showStop(i);
}
function showStop(i) {
  clearTimeout(tour.timer);
  tour.i = i; tour.arrived = false; tour.spoken = false;
  tour.minUntil = performance.now() + Math.max(8, TOUR[i].text.split(/\s+/).length / 3.4) * 1000;
  const s = TOUR[i];
  $('#tourStep').textContent = `${i + 1} / ${TOUR.length}`;
  $('#tourTitle').textContent = s.title; $('#tourText').textContent = s.text;
  $('#tourBar').style.width = `${(i + 1) / TOUR.length * 100}%`;
  $('#tourPrev').disabled = i === 0;
  paintPause(false);
  $('#tourText').scrollTop = 0;
  fly = null;
  flyTo(s.pos, s.look, i === 0 ? 3.2 : undefined, () => { tour.arrived = true; maybeNext(); });
  if (!tour.paused) Narrator.say(s.text, tourSpoken);
}
function tourSpoken() { tour.spoken = true; maybeNext(); }
function maybeNext() {
  if (mode !== 'tour' || tour.paused || !tour.arrived || !tour.spoken) return;
  const wait = Math.max(1600, tour.minUntil - performance.now());
  tour.timer = setTimeout(() => { if (mode === 'tour' && !tour.paused) nextStop(); }, wait);
}
function nextStop() { if (tour.i + 1 < TOUR.length) showStop(tour.i + 1); else finishTour(); }
function endTour(toWalk = true) {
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
function leaveWelcome() { $('#welcome').classList.add('gone'); document.body.classList.remove('welcoming'); Sound.start(); }
$('#welcomeTour').onclick = () => { leaveWelcome(); startTour(0); };
$('#welcomeExplore').onclick = () => { leaveWelcome(); Sound.click(); setTimeout(hideHint, 8000); };
$('#tourNext').onclick = () => { Sound.click(); nextStop(); };
$('#tourPrev').onclick = () => { Sound.click(); if (tour.i > 0) showStop(tour.i - 1); };
$('#tourPause').onclick = () => {
  tour.paused = !tour.paused; Sound.click();
  paintPause(tour.paused);
  if (tour.paused) { clearTimeout(tour.timer); Narrator.stop(); } else { tour.spoken = false; Narrator.say(TOUR[tour.i].text, tourSpoken); }
};
$('#tourClose').onclick = () => { Sound.click(); endTour(true); };
$('#againBtn').onclick = () => startTour(0);
$('#exploreBtn').onclick = () => { $('#tourEnd').classList.remove('open'); };

// ---------------- hints & toasts ----------------
let hintShown = true;
function hideHint() { if (hintShown) { hintShown = false; $('#hint').classList.add('hidden'); } }
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

// ---------------- resize & loop ----------------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 68 : 58; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

setMode('overview'); placeOrbit();
const tourPanel = $('#tourPanel'); let viewOff = 0;
let last = performance.now(), frames = 0, fpsT = 0, stepAcc = 0, running = true, goodWindows = 0, qualityLast = performance.now();
const maxPR = renderer.getPixelRatio();
const clock0 = performance.now();
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) { last = performance.now(); requestAnimationFrame(loop); } else Narrator.stop();
});

function loop(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = (now - clock0) / 1000;

  if (fly) {
    fly.t += dt / fly.dur; const k = ease(Math.min(1, fly.t));
    // when coming down, travel across first and then descend (and the reverse going up),
    // so the camera never cuts through walls or the gateway
    const fast = ease(Math.min(1, fly.t * 1.35)), slow = ease(Math.max(0, fly.t * 1.35 - 0.35));
    const down = fly.to.y < fly.from.y;
    const kxz = down ? fast : slow, ky = down ? slow : fast;
    camera.position.set(fly.from.x + (fly.to.x - fly.from.x) * kxz, fly.from.y + (fly.to.y - fly.from.y) * ky, fly.from.z + (fly.to.z - fly.from.z) * kxz);
    if (Math.abs(fly.to.y - fly.from.y) < 15) camera.position.y += Math.sin(Math.PI * k) * fly.lift;
    camera.quaternion.slerpQuaternions(fly.q0, fly.q1, ease(Math.min(1, fly.t * 1.15)));
    if (fly.t >= 1) { const d = fly.done; fly = null; d && d(); }
  } else if (mode === 'overview') {
    if (now - lastInput > 4000) orbit.yaw += dt * 0.035;
    placeOrbit();
  } else if (mode === 'walk') {
    if (walk.tx !== null) {
      const dx = walk.tx - walk.x, dz = walk.tz - walk.z, d = Math.hypot(dx, dz);
      const sp = Math.max(4.2, Math.min(14, d * 0.9));
      if (d < 0.15) { walk.tx = walk.tz = null; }
      else {
        const s = Math.min(d, sp * dt); walk.x += dx / d * s; walk.z += dz / d * s;
        // gently turn toward where we are going if it's off to the side
        stepAcc += s; if (stepAcc > 1.4) { stepAcc = 0; Sound.step(); }
      }
    }
    const gy = heightAt(walk.x, walk.z) + EYE;
    walk.y += (gy - walk.y) * Math.min(1, dt * 6);
    placeWalk();
    const dw = Math.min(Math.abs(walk.x), Math.abs(walk.z), Math.hypot(walk.x, walk.z) * 0.6);
    Sound.setWater(0.03 + 0.09 * Math.max(0, 1 - dw / 18));
  }
  if (mode !== 'walk') Sound.setWater(0.04);
  if (marker.material.opacity > 0) {
    marker.material.opacity = walk.tx === null ? Math.max(0, marker.material.opacity - dt * 2) : 0.9;
    marker.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
  }

  // during the tour on a tall screen, lift the picture so it sits above the caption panel
  const wantOff = mode === 'tour' && innerHeight > innerWidth ? tourPanel.offsetHeight * 0.85 : 0;
  if (Math.abs(wantOff - viewOff) > 0.5) {
    viewOff += (wantOff - viewOff) * Math.min(1, dt * 5);
    if (viewOff < 1) camera.clearViewOffset(); else camera.setViewOffset(innerWidth, innerHeight + viewOff, 0, viewOff, innerWidth, innerHeight);
  }
  G.update(dt, t);
  renderer.render(scene, camera);
  updateTags();

  // keep things smooth: every 2.5 s, lower the resolution a step if frames are slow,
  // and raise it again (up to the device's best) when there is time to spare
  frames++; fpsT += (now - qualityLast) / 1000; qualityLast = now;
  if (fpsT > 2.5) {
    const fps = frames / fpsT, pr = renderer.getPixelRatio();
    if (t > 3 && fps < 42 && pr > 0.9) { renderer.setPixelRatio(Math.max(0.85, pr * 0.82)); resize(); goodWindows = 0; }
    else if (fps > 57 && pr < maxPR - 0.05 && ++goodWindows >= 3) { renderer.setPixelRatio(Math.min(maxPR, pr * 1.12)); resize(); goodWindows = 0; }
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(loop);
}
// render shadows once things are in place, then start
renderer.render(scene, camera);
requestAnimationFrame((n) => { last = n; loop(n); });
setTimeout(() => { $('#loading').classList.add('hidden'); }, 150);

// help with debugging from the console
window.__garden = { finishFly: () => { if (fly) fly.t = 1; }, camera, renderer, get mode() { return mode; }, startTour, goToPlace, PLACES };
