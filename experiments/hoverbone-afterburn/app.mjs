// HOVER BONE / AFTERBURN — playable anatomical preview.
// RIDER 002 riding on bone exactly as REINCARNATION 001 (rider, terrain and controls are
// imported or copied unchanged), embodied by AFTERBURN, with VECTOR kept for comparison,
// and every ride recorded on the device.
import { createRider, STEP, SCALE, SKIN, HOVER } from '../reincarnation/rider.mjs';
import { loadFemoralWorld, vertexNormals, femoralSpawn } from '../reincarnation/terrain.mjs';
import { createRenderer, frameMatrix } from './renderer.mjs';
import { linkEnergy, DEG } from '../caster/plant.mjs';
import { MATERIALS } from '../caster/afterburn.mjs';
import { afterburnPose, advanceSpin, rigFor } from './afterburn-pose.mjs';
import { createRecorder, toCsv, toJson, STATES } from './ride-telemetry.mjs';
import { createStore } from './ride-store.mjs';
import { decodeVelocityGLB } from '../hairpin/vector/velocity/glb-material.mjs';
import { VECTOR_SHA } from '../hairpin/vector/velocity/ride-asset.mjs';

const BUILD = 'HOVER BONE / AFTERBURN 001';
const VECTOR_GLB = '/experiments/hairpin/vector/velocity/generated/VECTOR-005-VELOCITY-20000.glb';
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rotate = (v, n, a) => add(add(mul(v, Math.cos(a)), mul(cross(n, v), Math.sin(a))), mul(n, dot(n, v) * (1 - Math.cos(a))));
const status = (t) => { $('loadState').textContent = t; };
const sha = async (buf) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)), (v) => v.toString(16).padStart(2, '0')).join('');
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

// ---------------- thumbs: the accepted CASTER controls, unchanged ----------------
const canvas = $('arena');
let W = innerWidth, H = innerHeight;
addEventListener('resize', () => { W = innerWidth; H = innerHeight; });
const thumbs = [0, 1].map(() => ({ id: null, ax: 0, ay: 0, y: 0, u: 0, active: false, fade: 0 }));
const keys = {};
const travel = () => clamp(H * 0.15, 56, 120);
let touched = false;
function firstTouch() { if (touched) return; touched = true; setTimeout(() => $('hint').classList.add('gone'), 2200); }
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const i = e.clientX >= W / 2 ? 0 : 1, t = thumbs[i];
  if (t.id !== null) return;
  t.id = e.pointerId; t.ax = e.clientX; t.ay = e.clientY; t.y = e.clientY; t.u = 0; t.active = true; t.fade = 1;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  firstTouch();
});
canvas.addEventListener('pointermove', (e) => {
  for (const t of thumbs) { if (t.id !== e.pointerId) continue; e.preventDefault(); t.y = e.clientY; t.u = clamp((t.ay - t.y) / travel(), -1, 1); }
});
const lift = (e) => { for (const t of thumbs) if (t.id === e.pointerId) { t.id = null; t.active = false; t.u = 0; } };
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, lift);
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('keydown', (e) => { keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) { e.preventDefault(); firstTouch(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const t of thumbs) { t.id = null; t.active = false; } });
function readInput() {
  const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const n = thumbs[0], t = thumbs[1];
  return [{ engaged: n.active || !!kn, u: n.active ? n.u : kn }, { engaged: t.active || !!kt, u: -(t.active ? t.u : kt) }];
}

// ---------------- body: AFTERBURN, with VECTOR for comparison ----------------
const urlBody = new URLSearchParams(location.search).get('body');
let body = (urlBody || store('hoverbone-afterburn.body') || 'AFTERBURN').toUpperCase() === 'VECTOR' ? 'VECTOR' : 'AFTERBURN';
let vectorReady = false, vectorFailed = false;
function setBody(next) {
  if (next === 'VECTOR' && !vectorReady) next = 'AFTERBURN';
  if (next === body) return syncBody();
  body = next; store('hoverbone-afterburn.body', body);
  if (recorder) recorder.event('body', { body });
  syncBody();
}
function syncBody() {
  for (const [id, b] of [['bodyAfterburn', 'AFTERBURN'], ['bodyVector', 'VECTOR']]) { const el = $(id); el.classList.toggle('on', body === b); el.setAttribute('aria-pressed', String(body === b)); }
  $('bodyVector').disabled = !vectorReady;
  $('bodyState').textContent = vectorFailed ? 'VECTOR unavailable on this device · AFTERBURN retained.'
    : !vectorReady ? 'Loading VECTOR for comparison…'
    : body === 'AFTERBURN' ? 'AFTERBURN · articulated from the plant: deck yaw and pitch, caster steer and trail, wheel roll, link tension.'
    : 'VECTOR comparison · identical mechanical plant, contacts and collision.';
  $('bodyChip').textContent = body;
}

// ---------------- boot ----------------
let renderer, rider, rig, world, spawn, parts, names = {}, terrainName = '';
const cam = { width: W, height: H, frameSpan: 3.25 };
const camInput = { anchor: 'contact', contactTracking: 'optical', lookahead: true, footprintRest: false, field: false, sync: false, calm: false, fieldManual: false, steering: false, x: 0, y: 0 };
// Camera presets are the rig's own options, unmodified (REINCARNATION 001).
const CAMERAS = [
  { label: 'CINEMA', mode: 'STEADY', anchor: 'contact' },
  { label: 'CHASE', mode: 'CHASE', anchor: 'contact' },
  { label: 'IMMERSIVE', mode: 'IMMERSIVE', anchor: '' },
];
let cameraIndex = 0;
function applyCamera() { const c = CAMERAS[cameraIndex]; camInput.anchor = c.anchor; rig.setMode(c.mode); $('camBtn').textContent = c.label; }
// Framing: in portrait the thumbs occupy the lower screen, so the rig's anchor is lifted by
// a constant. The rig's own tracking (its screen shift) is untouched. Presentation only.
const PORTRAIT_LIFT = 0.085;

async function boot() {
  try {
    renderer = createRenderer(canvas);
    const fetchBytes = async (path) => { const r = await fetch(path, { credentials: 'same-origin' }); if (!r.ok) throw Error(`${path} · HTTP ${r.status}`); return r.arrayBuffer(); };
    parts = await loadFemoralWorld({ VHF: globalThis.BodyVHF, fetchBytes, onProgress: status });
    status('Shading anatomy');
    for (const p of parts) { renderer.addBone(p, vertexNormals(p)); names[p.id] = p.name; }
    status('Building exact contact');
    world = globalThis.BodyMarrow.collision(parts, null, true);
    spawn = femoralSpawn(parts, world, globalThis.BodyMarrowSurface, globalThis.BodyMarrow.spawn);
    if (!spawn) throw Error('No qualified femoral spawn');
    status('Assembling AFTERBURN');
    reset();
    renderer.setAfterburn(rigFor(rider.m.p), MATERIALS);
    $('loader').classList.add('done');
    requestAnimationFrame(frame);
    // VECTOR loads after the ride is live: comparison only, never on the boot path.
    loadVector(fetchBytes);
  } catch (e) {
    status('Unavailable · ' + e.message);
    console.error(e);
  }
}
async function loadVector(fetchBytes) {
  try {
    const vbuf = await fetchBytes(VECTOR_GLB);
    if ((await sha(vbuf)) !== VECTOR_SHA) throw Error('VECTOR digest mismatch');
    const vparts = await decodeVelocityGLB(vbuf);
    if (vparts.length !== 5 || vparts.reduce((n, p) => n + p.indices.length / 3, 0) !== 19986) throw Error('VECTOR assembly contract mismatch');
    renderer.setVector(vparts);
    vectorReady = true;
    if (urlBody && urlBody.toUpperCase() === 'VECTOR') body = 'VECTOR';
  } catch (e) { vectorFailed = true; if (body === 'VECTOR') body = 'AFTERBURN'; console.warn('VECTOR unavailable', e); }
  syncBody();
}

function reset() {
  rider = createRider({ world, surface: globalThis.BodyMarrowSurface, spawn });
  rig = globalThis.BodyMarrowSurface.rig(rider.visual(), world);
  applyCamera();
  tracks = [[], []]; lastRejected = 0; flashUntil = 0; spin = [0, 0]; shade = null;
}

// ---------------- telemetry: observes, never feeds back ----------------
const storeReady = createStore();
const recorder = createRecorder({
  getConfig: () => ({ preset: 'rider002', label: 'RIDER 002', hz: 240, dt: STEP, params: { ...rider.m.p }, body, terrain: terrainName, names, build: BUILD }),
  onCheckpoint: (rec) => { storeReady.then((st) => st.put(rec)).catch(() => {}); },
  onEnd: (rec) => { storeReady.then((st) => st.put(rec)).then(renderRides).catch(() => {}); },
});

// ---------------- loop ----------------
let last = performance.now(), acc = 0, tracks = [[], []], lastRejected = 0, flashUntil = 0, physMs = 0, spin = [0, 0], shade = null;
function frame(now) {
  const realMs = now - last, real = Math.min(0.05, realMs / 1000);
  last = now; acc += real;
  const inp = readInput();
  const t0 = performance.now();
  let n = 0;
  const view = { dt: STEP, cam, camMode: cameraIndex, spin, body };
  while (acc >= STEP && n < 24) {
    const before = { held: rider.stats.held, pinned: rider.stats.pinned, rejected: rider.stats.rejected };
    rider.step(inp, STEP);
    advanceSpin(spin, rider.m, STEP);
    recorder.tick(rider, inp, view, before);
    acc -= STEP; n++;
  }
  const capped = n >= 24;
  if (capped) acc = 0;
  const cost = performance.now() - t0;
  physMs = physMs * 0.9 + cost * 0.1;
  if (!rider.m.v.every(Number.isFinite)) { recorder.end(rider, 'reset'); reset(); }
  cam.width = W; cam.height = H;
  camInput.steering = inp[0].engaged || inp[1].engaged;
  rig.step(rider.visual(), camInput, real, null, cam);   // presentation only
  if (H > W) cam.anchorY -= PORTRAIT_LIFT;
  recorder.frame(realMs, cost, n, capped);
  draw(now);
  hud(now);
  requestAnimationFrame(frame);
}

// ---------------- VECTOR from mechanical state (REINCARNATION 001, unchanged) ----------------
const ROOT_Z = 0.0016, POD_CENTER = { front: [0, -0.0043, 0.020], rear: [0, -0.0043, -0.021] };
function vehicleModels(b) {
  const models = {}, k = SKIN;
  const Y = b.normal, Z = b.heading, X = cross(Y, Z);
  models.joint = frameMatrix(mul(X, k), mul(Y, k), mul(Z, k), b.gimbal);
  b.decks.forEach((d, i) => {
    const front = i === 0;
    const Zd = front ? d.axis : mul(d.axis, -1), Yd = d.normal, Xd = cross(Yd, Zd);
    const off = [0, 0, front ? -ROOT_Z : ROOT_Z];
    models[front ? 'front' : 'rear'] = frameMatrix(mul(Xd, k), mul(Yd, k), mul(Zd, k), d.hinge, off);
    const c = POD_CENTER[front ? 'front' : 'rear'];
    const Wc = add(add(d.hinge, mul(Yd, c[1] * k)), mul(Zd, (c[2] + off[2]) * k));
    const Xs = rotate(Xd, Yd, d.steer), Zs = rotate(Zd, Yd, d.steer);
    models[front ? 'front_pod' : 'rear_pod'] = frameMatrix(mul(Xs, k), mul(Yd, k), mul(Zs, k), Wc, [-c[0], -c[1], -c[2]]);
  });
  return models;
}

function box(out, nrm, a, b, up, w, h) {
  const ax = unit(sub(b, a)), side = unit(cross(up, ax)), upn = unit(cross(ax, side));
  const corner = (p, s, u) => add(add(p, mul(side, s * w)), mul(upn, u * h));
  const faces = [[side, [1, 1], [1, -1]], [mul(side, -1), [-1, -1], [-1, 1]], [upn, [-1, 1], [1, 1]], [mul(upn, -1), [1, -1], [-1, -1]]];
  for (const [fn, s0, s1] of faces) {
    const p0 = corner(a, ...s0), p1 = corner(b, ...s0), p2 = corner(b, ...s1), p3 = corner(a, ...s1);
    for (const p of [p0, p1, p2, p0, p2, p3]) { out.push(...p); nrm.push(...fn); }
  }
}
function ring(out, nrm, c, n, r0, r1, seg = 28) {
  const t = unit(Math.abs(n[0]) < 0.8 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), bt = cross(n, t);
  const at = (r, a) => add(c, add(mul(t, r * Math.cos(a)), mul(bt, r * Math.sin(a))));
  for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
    const q = [at(r0, a0), at(r1, a0), at(r1, a1), at(r0, a1)];
    for (const p of [q[0], q[1], q[2], q[0], q[2], q[3]]) { out.push(...p); nrm.push(...n); }
  }
}
function ribbon(out, nrm, pts, width) {
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], dir = sub(b.p, a.p);
    if (dot(dir, dir) < 1e-12) continue;
    const sa = mul(unit(cross(a.n, dir)), width), sb = mul(unit(cross(b.n, dir)), width);
    const q = [sub(a.p, sa), add(a.p, sa), add(b.p, sb), sub(b.p, sb)];
    for (const p of [q[0], q[1], q[2], q[0], q[2], q[3]]) { out.push(...p); nrm.push(...a.n); }
  }
}

// Contact shade: a soft footprint laid on the bone under the vehicle, for legibility on
// ivory anatomy. Presentation only; recomputed when the board has moved.
const SHADE_RINGS = [[0, 0.45, 0.2], [0.45, 0.7, 0.14], [0.7, 0.88, 0.08], [0.88, 1, 0.035]], SHADE_SEG = 20;
function contactShade(b) {
  const G = sub(b.gimbal, mul(b.normal, HOVER));
  if (shade && dot(sub(G, shade.at), sub(G, shade.at)) < 1e-8 && dot(b.heading, shade.h) > 0.9999) return shade.tris;
  const X = b.heading, Z = cross(X, b.normal), ax = (0.2 + 0.12 + 0.07) * SCALE, az = 0.11 * SCALE;
  const laid = (s, a) => {
    const p = add(G, add(mul(X, ax * s * Math.cos(a)), mul(Z, az * s * Math.sin(a))));
    const hit = world.ray(add(p, mul(b.normal, 0.012)), mul(b.normal, -1), 0.05);
    return hit ? { p: add(hit.point, mul(hit.normal, 0.0003)), n: hit.normal } : null;
  };
  const tris = SHADE_RINGS.map(([s0, s1, alpha]) => {
    const P = [], Nn = [];
    for (let k = 0; k < SHADE_SEG; k++) {
      const a0 = (k / SHADE_SEG) * Math.PI * 2, a1 = ((k + 1) / SHADE_SEG) * Math.PI * 2;
      const q = [laid(s0, a0), laid(s1, a0), laid(s1, a1), laid(s0, a1)];
      if (q.some((v) => !v)) continue;
      for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { P.push(...v.p); Nn.push(...v.n); }
    }
    return { P, Nn, alpha };
  });
  shade = { at: G, h: X, tris };
  return tris;
}

const ORANGE = [0.98, 0.45, 0.11], ORCHID = [0.95, 0.12, 0.54], IVORY = [0.94, 0.9, 0.84], INK = [0, 0, 0];
function draw(now) {
  const b = rider.board(), regions = rider.regions(), afterburn = body === 'AFTERBURN';
  regions.forEach((r, i) => {
    if (!r.supported) return;
    const p = add(r.point, mul(r.normal, 0.0007)), tr = tracks[i], lastP = tr[tr.length - 1];
    if (!lastP || dot(sub(p, lastP.p), sub(p, lastP.p)) > 0.0015 * 0.0015) { tr.push({ p, n: r.normal }); if (tr.length > 900) tr.shift(); }
  });
  const metalP = [], metalN = [];
  if (!afterburn) for (const d of b.decks) box(metalP, metalN, b.gimbal, d.hinge, b.normal, 0.0013 * SKIN, 0.0011 * SKIN);
  renderer.setMetal(new Float32Array(metalP), new Float32Array(metalN));
  const gp = [], gn = [], runs = [];
  const run = (color, alpha, fn) => { const first = gp.length / 3; fn(); runs.push({ color, alpha, first, count: gp.length / 3 - first }); };
  for (const s of contactShade(b)) run(INK, s.alpha, () => { gp.push(...s.P); gn.push(...s.Nn); });
  tracks.forEach((tr, i) => {
    const chunk = 60, chunks = Math.ceil(tr.length / chunk);
    for (let c = 0; c < chunks; c++) {
      const seg = tr.slice(c * chunk, Math.min(tr.length, (c + 1) * chunk + 1));
      run(i ? ORCHID : ORANGE, Math.pow((c + 1) / chunks, 1.6) * 0.42, () => ribbon(gp, gn, seg, 0.0006));
    }
  });
  regions.forEach((r, i) => {
    const col = i ? ORCHID : ORANGE;
    const c = add(r.point, mul(r.normal, 0.0008));
    run(col, (r.supported ? 0.9 : 0.25) * (afterburn ? 0.75 : 1), () => ring(gp, gn, c, r.normal, 0.0024 * SKIN, 0.0042 * SKIN));
    run(col, (r.supported ? 0.22 : 0.08) * (afterburn ? 0.6 : 1), () => ring(gp, gn, c, r.normal, 0, 0.0024 * SKIN));
    if (!afterburn) { const pod = b.decks[i].pod; run(IVORY, 0.35, () => ribbon(gp, gn, [{ p: pod, n: r.normal }, { p: add(c, mul(r.normal, 0.001)), n: r.normal }], 0.0004)); }
  });
  const blockedFlash = now < flashUntil ? (flashUntil - now) / 260 : 0;
  if (blockedFlash > 0 && rider.blocked()?.at) run(ORCHID, 0.8 * blockedFlash, () => ring(gp, gn, rider.blocked().at, rider.pose().N, 0.001, 0.0035 + 0.006 * (1 - blockedFlash)));
  renderer.setGlow(new Float32Array(gp), new Float32Array(gn));
  const tension = clamp(linkEnergy(rider.m) / 14, 0, 1);
  renderer.frame(cam, { width: W, height: H }, {
    models: afterburn ? null : vehicleModels(b),
    afterburnPose: afterburn ? afterburnPose(rider, world, spin, tension) : null,
    tension, glowColorRuns: runs,
  });
  drawThumbs();
  drawScope();
}

// ---------------- HUD (CASTER's thumb rails and phase dial) ----------------
const overlay = $('overlay'), og = overlay.getContext('2d'), scope = $('scope'), sg = scope.getContext('2d');
const phaseTrail = [];
function drawThumbs() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (overlay.width !== Math.round(W * dpr)) { overlay.width = Math.round(W * dpr); overlay.height = Math.round(H * dpr); }
  og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, W, H);
  const T = travel();
  for (let i = 0; i < 2; i++) {
    const t = thumbs[i];
    if (!t.active) { t.fade = Math.max(0, t.fade - 0.06); if (t.fade <= 0) continue; }
    og.globalAlpha = t.fade;
    og.strokeStyle = 'rgba(239,231,215,0.3)'; og.lineWidth = 1;
    og.beginPath(); og.moveTo(t.ax, t.ay - T); og.lineTo(t.ax, t.ay + T); og.stroke();
    og.beginPath(); og.moveTo(t.ax - 8, t.ay); og.lineTo(t.ax + 8, t.ay); og.stroke();
    const ky = t.ay - t.u * T;
    og.beginPath(); og.arc(t.ax, ky, 19, 0, Math.PI * 2);
    og.fillStyle = i ? 'rgba(241,31,137,0.18)' : 'rgba(249,115,28,0.18)'; og.fill();
    og.strokeStyle = i ? '#F11F89' : '#F9731C'; og.lineWidth = 1.5; og.stroke();
    og.font = '500 8.5px ui-monospace,Menlo,monospace'; og.fillStyle = 'rgba(239,231,215,0.8)'; og.textAlign = 'center';
    og.shadowColor = 'rgba(8,9,10,0.85)'; og.shadowBlur = 5;
    og.fillText(i ? 'TAIL' : 'NOSE', t.ax, t.ay - T - 10);
    og.shadowBlur = 0; og.globalAlpha = 1;
  }
}
function drawScope() {
  const maxA = rider.m.p.maxDeck * DEG;
  phaseTrail.push([clamp(rider.m.q[3] / maxA, -1.4, 1.4), clamp(-rider.m.q[4] / maxA, -1.4, 1.4)]);
  if (phaseTrail.length > 100) phaseTrail.shift();
  const s = 160, c = s / 2, r = 54;
  sg.clearRect(0, 0, s, s);
  sg.beginPath(); sg.arc(c, c, r + 18, 0, Math.PI * 2); sg.fillStyle = 'rgba(20,18,16,0.82)'; sg.fill();
  sg.strokeStyle = 'rgba(239,231,215,0.16)'; sg.lineWidth = 2; sg.stroke();
  sg.beginPath(); sg.moveTo(c - r, c); sg.lineTo(c + r, c); sg.moveTo(c, c - r); sg.lineTo(c, c + r); sg.strokeStyle = 'rgba(239,231,215,0.12)'; sg.stroke();
  for (let k = 1; k < phaseTrail.length; k++) {
    const a = phaseTrail[k - 1], b = phaseTrail[k], t = k / phaseTrail.length;
    sg.beginPath(); sg.moveTo(c + a[0] * r, c - a[1] * r); sg.lineTo(c + b[0] * r, c - b[1] * r);
    sg.strokeStyle = `rgba(${Math.round(241 + 8 * t)},${Math.round(31 + 84 * t)},${Math.round(137 - 109 * t)},${(t * 0.95).toFixed(3)})`;
    sg.lineWidth = 3.2; sg.lineCap = 'round'; sg.stroke();
  }
  sg.font = '600 13px ui-monospace,Menlo,monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillStyle = 'rgba(249,115,28,0.85)'; sg.fillText('N', c + r + 9, c);
  sg.fillStyle = 'rgba(241,31,137,0.9)'; sg.fillText('T', c, c - r - 9);
}

const clock = (t) => { const m = Math.floor(t / 60), sec = Math.floor(t % 60); return `${m}:${String(sec).padStart(2, '0')}`; };
let hudAt = 0;
function hud(now) {
  if (rider.stats.rejected > lastRejected) { flashUntil = now + 260; lastRejected = rider.stats.rejected; }
  if (now - hudAt < 100) return;
  hudAt = now;
  $('tSpeed').innerHTML = `${rider.forwardSpeed().toFixed(2)}<em>m/s</em>`;
  const ridden = rider.stats.ridden;
  $('tDist').innerHTML = `${ridden < 100 ? ridden.toFixed(1) : ridden.toFixed(0)}<em>m</em>`;
  const le = linkEnergy(rider.m);
  $('tLink').innerHTML = `${le.toFixed(1)}<em>J</em>`;
  $('tLinkBar').style.width = `${clamp(le / 14, 0, 1) * 100}%`;
  terrainName = (names[rider.pose().id] || '').toUpperCase();
  $('terrain').textContent = terrainName;
  $('contact').classList.toggle('on', now < flashUntil + 400);
  const cur = recorder.current, rec = $('rec');
  rec.classList.toggle('on', !!cur);
  if (cur) rec.textContent = `● REC · RIDE ${cur.sequence} · ${clock(cur.time)} · ${recorder.distance(rider).toFixed(1)} m`;
  $('perf').textContent = `RIDER 002 · 240 HZ · ${body} · ${physMs.toFixed(1)} MS`;
}

// ---------------- sheet: body and rides ----------------
const sheet = $('sheet');
$('ridesBtn').onclick = () => { sheet.classList.add('open'); syncBody(); renderRides(); };
$('closeBtn').onclick = () => sheet.classList.remove('open');
$('bodyAfterburn').onclick = () => setBody('AFTERBURN');
$('bodyVector').onclick = () => setBody('VECTOR');
$('camBtn').onclick = () => { cameraIndex = (cameraIndex + 1) % CAMERAS.length; applyCamera(); recorder.event('camera', { mode: CAMERAS[cameraIndex].label }); };
$('resetBtn').onclick = () => { recorder.end(rider, 'reset'); reset(); };
document.addEventListener('visibilitychange', () => {
  last = performance.now(); acc = 0;
  if (document.visibilityState === 'hidden' && rider) recorder.checkpoint(rider);
});
addEventListener('pagehide', () => { if (rider) recorder.checkpoint(rider); });

let ioTimer = 0;
function ioStatus(text, bad = false) { const el = $('ioStatus'); el.textContent = text; el.classList.toggle('bad', bad); clearTimeout(ioTimer); ioTimer = setTimeout(() => { el.textContent = ''; }, 4200); }
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const stamp = (iso) => { const d = new Date(iso); return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
const fileStamp = (iso) => iso.replace(/[-:]/g, '').replace(/\..+/, '');
async function renderRides() {
  const st = await storeReady.catch(() => null);
  if (!st) return;
  const rides = await st.list().catch(() => []);
  const live = recorder.current;
  $('telState').textContent = (st.persistent ? 'Every ride records automatically on this device' : 'This browser cannot store rides: they last until the page closes') + ` · ${rides.length} saved · 20 Hz.`;
  $('rides').innerHTML = rides.length ? rides.map((r) => {
    const state = r.endReason === 'interrupted' ? (live ? ' · recording' : ' · interrupted') : '';
    const im = r.immobilization || { seconds: 0, contactSeconds: 0 };
    return `<div class="ride" data-id="${r.id}"><span><b>${r.body || 'AFTERBURN'} · ${r.presetLabel || 'RIDER 002'}</b><br>${stamp(r.startedAt)} · ${clock(r.duration)} · ${r.distance.toFixed(1)} m · peak ${r.peakSpeed.toFixed(2)} m/s<br>immobile ${im.seconds.toFixed(1)} s (contact ${im.contactSeconds.toFixed(1)} s) · ${r.rejected} rejected${state}</span><span class="acts"><button data-act="csv">CSV</button><button data-act="json">JSON</button></span></div>`;
  }).join('') : '<p class="note" style="margin:0">No rides yet. Touch down and go.</p>';
}
$('rides').onclick = async (e) => {
  const btn = e.target.closest('button'); if (!btn) return;
  const id = btn.closest('.ride').dataset.id;
  const st = await storeReady; const rec = await st.load(id);
  if (!rec) return ioStatus('Ride not found', true);
  const base = `hoverbone-afterburn-${fileStamp(rec.summary.startedAt)}`;
  if (btn.dataset.act === 'csv') download(base + '.csv', toCsv(rec), 'text/csv');
  else download(base + '.json', toJson([rec]), 'application/json');
  ioStatus('Exported ' + base);
};
$('ridesAll').onclick = async () => {
  const st = await storeReady; const list = await st.list();
  if (!list.length) return ioStatus('No rides recorded yet', true);
  const recs = (await Promise.all(list.map((r) => st.load(r.id)))).filter(Boolean);
  download(`hoverbone-afterburn-telemetry-${fileStamp(new Date().toISOString())}.json`, toJson(recs), 'application/json');
  ioStatus(`Exported ${recs.length} rides`);
};
$('ridesClear').onclick = async () => {
  if (!confirm('Delete every recorded ride on this device?')) return;
  const st = await storeReady; await st.clear(); renderRides();
};

syncBody();
window.__afterburn = { get rider() { return rider; }, get rig() { return rig; }, get cam() { return cam; }, get body() { return body; }, setBody, thumbs, readInput, recorder, storeReady, STATES, SCALE };
boot();
