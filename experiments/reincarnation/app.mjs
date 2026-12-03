// HOVER BONE / REINCARNATION — playable anatomical preview.
// CASTER is the instrument. Anatomy is its terrain. VECTOR is its body.
import { createRider, STEP, SCALE, SKIN } from './rider.mjs';
import { loadFemoralWorld, vertexNormals, femoralSpawn } from './terrain.mjs';
import { createRenderer, frameMatrix } from './renderer.mjs';
import { linkEnergy, DEG } from '../caster/plant.mjs';
import { decodeVelocityGLB } from '../hairpin/vector/velocity/glb-material.mjs';
import { VECTOR_SHA } from '../hairpin/vector/velocity/ride-asset.mjs';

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
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('keydown', (e) => { keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) { e.preventDefault(); firstTouch(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const t of thumbs) { t.id = null; t.active = false; } });
function readInput() {
  const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const n = thumbs[0], t = thumbs[1];
  return [{ engaged: n.active || !!kn, u: n.active ? n.u : kn }, { engaged: t.active || !!kt, u: -(t.active ? t.u : kt) }];
}

// ---------------- boot ----------------
let renderer, rider, rig, world, spawn, parts, names = {};
const cam = { width: W, height: H, frameSpan: 3.25 };
const camInput = { anchor: 'contact', contactTracking: 'optical', lookahead: true, footprintRest: false, field: false, sync: false, calm: false, fieldManual: false, steering: false, x: 0, y: 0 };
// Camera presets are the rig's own options, unmodified. CINEMA is the accepted CONVERGENCE
// configuration (contact anchor, optical tracking, lookahead). IMMERSIVE is the rig's own
// surface-relative mode, which follows the bone's normal when the board wraps the shaft.
const CAMERAS = [
  { label: 'CINEMA', mode: 'STEADY', anchor: 'contact' },
  { label: 'CHASE', mode: 'CHASE', anchor: 'contact' },
  { label: 'IMMERSIVE', mode: 'IMMERSIVE', anchor: '' },
];
let cameraIndex = 0;
function applyCamera() { const c = CAMERAS[cameraIndex]; camInput.anchor = c.anchor; rig.setMode(c.mode); $('camBtn').textContent = c.label; }

async function boot() {
  try {
    renderer = createRenderer(canvas);
    const fetchBytes = async (path) => { const r = await fetch(path, { credentials: 'same-origin' }); if (!r.ok) throw Error(`${path} · HTTP ${r.status}`); return r.arrayBuffer(); };
    parts = await loadFemoralWorld({ VHF: globalThis.BodyVHF, fetchBytes, onProgress: status });
    status('Shading anatomy');
    for (const p of parts) { renderer.addBone(p, vertexNormals(p)); names[p.id] = p.name; }
    status('Verifying VECTOR');
    const vbuf = await fetchBytes(VECTOR_GLB);
    if ((await sha(vbuf)) !== VECTOR_SHA) throw Error('VECTOR digest mismatch');
    const vparts = await decodeVelocityGLB(vbuf);
    if (vparts.length !== 5 || vparts.reduce((n, p) => n + p.indices.length / 3, 0) !== 19986) throw Error('VECTOR assembly contract mismatch');
    renderer.setVector(vparts);
    status('Building exact contact');
    world = globalThis.BodyMarrow.collision(parts, null, true);
    spawn = femoralSpawn(parts, world, globalThis.BodyMarrowSurface, globalThis.BodyMarrow.spawn);
    if (!spawn) throw Error('No qualified femoral spawn');
    reset();
    $('loader').classList.add('done');
    requestAnimationFrame(frame);
  } catch (e) {
    status('Unavailable · ' + e.message);
    console.error(e);
  }
}

function reset() {
  rider = createRider({ world, surface: globalThis.BodyMarrowSurface, spawn });
  rig = globalThis.BodyMarrowSurface.rig(rider.visual(), world);
  applyCamera();
  tracks = [[], []]; lastRejected = 0; flashUntil = 0;
}

// ---------------- loop ----------------
let last = performance.now(), acc = 0, tracks = [[], []], lastRejected = 0, flashUntil = 0, physMs = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000);
  last = now; acc += real;
  const inp = readInput();
  const t0 = performance.now();
  let n = 0;
  while (acc >= STEP && n < 24) { rider.step(inp, STEP); acc -= STEP; n++; }
  if (n >= 24) acc = 0;
  physMs = physMs * 0.9 + (performance.now() - t0) * 0.1;
  if (!rider.m.v.every(Number.isFinite)) reset();
  cam.width = W; cam.height = H;
  camInput.steering = inp[0].engaged || inp[1].engaged;
  rig.step(rider.visual(), camInput, real, null, cam);   // presentation only
  draw(now);
  hud(now);
  requestAnimationFrame(frame);
}

// ---------------- vehicle from mechanical state ----------------
// VECTOR native geometry (au), drawn uniformly at SKIN. Deck roots sit on the plant's hinges,
// pod centres on its caster pivots; pods steer by the caster geometry's actual angle.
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

const ORANGE = [0.98, 0.45, 0.11], ORCHID = [0.95, 0.12, 0.54], IVORY = [0.94, 0.9, 0.84];
function draw(now) {
  const b = rider.board(), regions = rider.regions();
  // tracks follow the magnetic contact regions on the bone
  regions.forEach((r, i) => {
    if (!r.supported) return;
    const p = add(r.point, mul(r.normal, 0.0007)), tr = tracks[i], lastP = tr[tr.length - 1];
    if (!lastP || dot(sub(p, lastP.p), sub(p, lastP.p)) > 0.0015 * 0.0015) { tr.push({ p, n: r.normal }); if (tr.length > 900) tr.shift(); }
  });
  const metalP = [], metalN = [];
  for (const d of b.decks) box(metalP, metalN, b.gimbal, d.hinge, b.normal, 0.0013 * SKIN, 0.0011 * SKIN);
  renderer.setMetal(new Float32Array(metalP), new Float32Array(metalN));
  const gp = [], gn = [], runs = [];
  const run = (color, alpha, fn) => { const first = gp.length / 3; fn(); runs.push({ color, alpha, first, count: gp.length / 3 - first }); };
  tracks.forEach((tr, i) => {
    const chunk = 60, chunks = Math.ceil(tr.length / chunk);
    for (let c = 0; c < chunks; c++) {
      const seg = tr.slice(c * chunk, Math.min(tr.length, (c + 1) * chunk + 1));
      run(i ? ORCHID : ORANGE, Math.pow((c + 1) / chunks, 1.6) * 0.55, () => ribbon(gp, gn, seg, 0.0006));
    }
  });
  regions.forEach((r, i) => {
    const col = i ? ORCHID : ORANGE;
    const c = add(r.point, mul(r.normal, 0.0008));
    run(col, r.supported ? 0.9 : 0.25, () => ring(gp, gn, c, r.normal, 0.0024 * SKIN, 0.0042 * SKIN));
    run(col, r.supported ? 0.22 : 0.08, () => ring(gp, gn, c, r.normal, 0, 0.0024 * SKIN));
    const pod = b.decks[i].pod;
    run(IVORY, 0.35, () => ribbon(gp, gn, [{ p: pod, n: r.normal }, { p: add(c, mul(r.normal, 0.001)), n: r.normal }], 0.0004));
  });
  const blockedFlash = now < flashUntil ? (flashUntil - now) / 260 : 0;
  if (blockedFlash > 0 && rider.blocked()?.at) run(ORCHID, 0.8 * blockedFlash, () => ring(gp, gn, rider.blocked().at, rider.pose().N, 0.001, 0.0035 + 0.006 * (1 - blockedFlash)));
  renderer.setGlow(new Float32Array(gp), new Float32Array(gn));
  renderer.frame(cam, { width: W, height: H }, { models: vehicleModels(b), tension: clamp(linkEnergy(rider.m) / 14, 0, 1), glowColorRuns: runs });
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
    og.strokeStyle = 'rgba(239,231,215,0.22)'; og.lineWidth = 1;
    og.beginPath(); og.moveTo(t.ax, t.ay - T); og.lineTo(t.ax, t.ay + T); og.stroke();
    og.beginPath(); og.moveTo(t.ax - 8, t.ay); og.lineTo(t.ax + 8, t.ay); og.stroke();
    const ky = t.ay - t.u * T;
    og.beginPath(); og.arc(t.ax, ky, 19, 0, Math.PI * 2);
    og.fillStyle = i ? 'rgba(241,31,137,0.14)' : 'rgba(249,115,28,0.14)'; og.fill();
    og.strokeStyle = i ? '#F11F89' : '#F9731C'; og.lineWidth = 1.5; og.stroke();
    og.font = '500 8.5px ui-monospace,Menlo,monospace'; og.fillStyle = 'rgba(239,231,215,0.6)'; og.textAlign = 'center';
    og.fillText(i ? 'TAIL' : 'NOSE', t.ax, t.ay - T - 10);
    og.globalAlpha = 1;
  }
}
function drawScope() {
  const maxA = rider.m.p.maxDeck * DEG;
  phaseTrail.push([clamp(rider.m.q[3] / maxA, -1.4, 1.4), clamp(-rider.m.q[4] / maxA, -1.4, 1.4)]);
  if (phaseTrail.length > 100) phaseTrail.shift();
  const s = 160, c = s / 2, r = 54;
  sg.clearRect(0, 0, s, s);
  sg.beginPath(); sg.arc(c, c, r + 18, 0, Math.PI * 2); sg.fillStyle = 'rgba(24,22,19,0.74)'; sg.fill();
  sg.strokeStyle = 'rgba(239,231,215,0.12)'; sg.lineWidth = 2; sg.stroke();
  sg.beginPath(); sg.moveTo(c - r, c); sg.lineTo(c + r, c); sg.moveTo(c, c - r); sg.lineTo(c, c + r); sg.strokeStyle = 'rgba(239,231,215,0.1)'; sg.stroke();
  for (let k = 1; k < phaseTrail.length; k++) {
    const a = phaseTrail[k - 1], b = phaseTrail[k], t = k / phaseTrail.length;
    sg.beginPath(); sg.moveTo(c + a[0] * r, c - a[1] * r); sg.lineTo(c + b[0] * r, c - b[1] * r);
    sg.strokeStyle = `rgba(${Math.round(241 + 8 * t)},${Math.round(31 + 84 * t)},${Math.round(137 - 109 * t)},${(t * 0.95).toFixed(3)})`;
    sg.lineWidth = 3.2; sg.lineCap = 'round'; sg.stroke();
  }
  sg.font = '600 13px ui-monospace,Menlo,monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillStyle = 'rgba(249,115,28,0.75)'; sg.fillText('N', c + r + 9, c);
  sg.fillStyle = 'rgba(241,31,137,0.8)'; sg.fillText('T', c, c - r - 9);
}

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
  $('terrain').textContent = (names[rider.pose().id] || '').toUpperCase();
  $('contact').classList.toggle('on', now < flashUntil + 400);
  $('perf').textContent = `RIDER 002 · 240 HZ · ${physMs.toFixed(1)} MS`;
}

$('camBtn').onclick = () => { cameraIndex = (cameraIndex + 1) % CAMERAS.length; applyCamera(); };
$('resetBtn').onclick = () => reset();
window.__reincarnation = { get rider() { return rider; }, get rig() { return rig; }, thumbs, readInput, SCALE };
boot();
