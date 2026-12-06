// CASTER 001 — playable arena.
// Thumbs are the only input. They set bounded deck actuation; the plant does the rest.
import {
  createPlant, step, contacts, audit, resetLedger, kinetic, elastic, linkEnergy,
  forwardSpeed, speed, PRESETS, PARAM_SPECS, presetParams, DEG,
} from './mechanics.mjs';
import {
  STORE_KEY, resolve, isModified, presetRate, toStored, fromStored, toExport, parseImport, toQuery, fromQuery,
} from './config.mjs';
import { createRecorder, toCsv, toJson } from './telemetry.mjs';
import { createStore } from './telemetry-store.mjs';
import { createRenderer, buildRig, poses, exportGLB, stats } from '../caster/afterburn.mjs';

import { modeInput, directionalBias, ADDITIVE_GAIN } from '../caster-intent/intent.mjs';
import { drawField } from '../caster-intent/field.mjs';
import { createFlow, advanceFlow, drawFlow } from '../caster-intent/flow.mjs';
import {CAPACITY,MIN_CHARGE,launch} from './mechanics.mjs';
import {createGesture,cancelGesture,updateGesture} from './gesture.mjs';
import {drawCharge} from './charge.mjs';
import {createClutch,cancelClutch,updateClutch} from './clutch.mjs';
import {createRecoil,cancelRecoil,updateRecoil,liftRecoil} from './recoil.mjs';
import {createRelease,drawRelease} from './release.mjs';
import {createResonance,resetResonance,advanceResonance,drawResonance} from './resonance.mjs';
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const C = {
  ground: '#0f1214', petrol: '#1C486A', obsidian: '#292D34', titanium: '#424750', orange: '#F9731C',
  orchid: '#F11F89', silver: '#C7CBD3', ivory: '#EFE7D7', amber: '#FF8E2C',
};

// ---------------- state ----------------
const canvas = $('arena');
const g = canvas.getContext('2d', { alpha: false });
const scope = $('scope');
const sg = scope.getContext('2d');
let W = 0, H = 0, dpr = 1, S = 160;

// Configuration source, in order: a shared link, this device's saved tuning, the default preset.
function loadInitial() {
  const fromLink = fromQuery(location.search);
  if (fromLink) return { ...fromLink, source: 'link' };
  try {
    const saved = localStorage.getItem(STORE_KEY);
    const cfg = saved && fromStored(saved);
    if (cfg) return { ...cfg, source: 'saved' };
  } catch {}
  return { ...resolve({}), source: 'default' };
}
const initial = loadInitial();
let presetKey = initial.preset, modified = initial.modified;
let plant = createPlant(initial.params);
resetLedger(plant);
let hz = initial.hz, showForces = false;
let saveTimer = 0;

// Telemetry observes the ride; it never feeds anything back into the plant.
const storeReady = createStore();
const recorder = createRecorder({
  getConfig: () => ({ ...currentConfig(), label: PRESETS[presetKey].label }),
  onCheckpoint: (rec) => { storeReady.then((st) => st.put(rec)).catch(() => {}); },
  onEnd: (rec) => { storeReady.then((st) => st.put(rec)).then(renderRides).catch(() => {}); },
});
let ridden = 0, peak = 0;
let tracks = [[], []], spin = [0, 0];
const cam = { x: 0, y: 0, h: 0 };
const phaseTrail = [];
let powerAvg = 0, lastWork = 0, lastLedgerT = 0;

// thumbs: 0 = nose (right half), 1 = tail (left half)
const thumbs = [0, 1].map(() => ({ id: null, ax: 0, ay: 0, px: 0, y: 0, x: 0, u: 0, active: false, fade: 0 }));
const keys = {};
let intentMode = 'A', intentX = 0, lastModeRide = null;
const intentModes = ['A','B','C'];
const gesture=createGesture(),clutch=createClutch();
let clutchMode='RECOIL',releaseVisual=null;
const recoil=createRecoil();
const canRelease=()=>plant.overdrive.enabled&&!plant.overdrive.boost&&plant.overdrive.stored>=MIN_CHARGE&&speed(plant)<8&&!sheet.classList.contains('open');
function cancelInteraction(){cancelGesture(gesture);cancelClutch(clutch);cancelRecoil(recoil);releaseVisual=null;}
$('clutchBtn').onclick=()=>{clutchMode=['RECOIL','CLUTCH','LEGACY'][(['RECOIL','CLUTCH','LEGACY'].indexOf(clutchMode)+1)%3];$('clutchBtn').textContent=clutchMode;cancelInteraction();recorder.event('overdrive-interaction',{mode:clutchMode});};
function requestLaunch(source,profile){
 const r=plant.overdrive;
 if(sheet.classList.contains('open')||!launch(plant,profile))return false;
 cancelInteraction();
 recorder.event('overdrive-launch',{source,stored:r.stored,allocated:r.remaining,powerScale:r.powerScale,depth:profile?.depth??1,snap:profile?.snap===null?null:profile?.snap??1,liftGap:profile?.liftGap??null,speed:speed(plant),count:r.launches});
 return true;
}
$('chargeStatus').onclick=()=>requestLaunch('tap');
$('overdriveBtn').onclick=()=>{
 const r=plant.overdrive;r.enabled=!r.enabled;r.boost=false;cancelInteraction();
 $('overdriveBtn').textContent='OVERDRIVE · '+(r.enabled?'ON':'OFF');
 recorder.event('overdrive-toggle',{enabled:r.enabled,stored:r.stored});
};
let fieldMode = 'C', fieldStyle = 'FLOW';
const flowState = createFlow();
const resonance=createResonance();
let visualMode='UNIFIED';
$('visualBtn').onclick=()=>{visualMode=visualMode==='UNIFIED'?'STACKED':'UNIFIED';$('visualBtn').textContent='VISUAL · '+visualMode;resetResonance(resonance);resetFlow();};
const showField = () => fieldMode === 'ALL' || (fieldMode === 'C' && intentMode === 'C');
const resetFlow = () => {Object.assign(flowState,createFlow());resetResonance(resonance);};
$('flowBtn').onclick = () => {
  fieldStyle=fieldStyle==='FLOW'?'THREAD':'FLOW';
  $('flowBtn').textContent=fieldStyle;
  resetFlow();
};
$('fieldBtn').onclick = () => {
  const modes=['C','ALL','OFF'];
  fieldMode=modes[(modes.indexOf(fieldMode)+1)%modes.length];
  $('fieldBtn').textContent='FIELD · '+fieldMode;
  resetFlow();
};
const intentLabels = { A: 'CLASSIC A', B: 'INTENT B', C: 'ADDITIVE C' };
$('intentBtn').onclick = () => {
  intentMode = intentModes[(intentModes.indexOf(intentMode)+1)%intentModes.length];
  $('intentBtn').textContent = intentLabels[intentMode];
  cancelInteraction();
  resetFlow();
  recorder.event('intent-mode', { mode: intentMode, enabled: intentMode !== 'A' });
};

function resize() {
  cancelInteraction();resetResonance(resonance);
  W = innerWidth; H = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  scope.width = 160; scope.height = 160;
  S = clamp(Math.min(Math.min(W, H) * 0.4, W * 0.5), 110, 230);
}
addEventListener('resize', resize);
resize();

// ---------------- input ----------------
const travel = () => clamp(H * 0.15, 56, 120);
let touched = false;
function firstTouch() {
  if (touched) return;
  touched = true;
  setTimeout(() => $('hint').classList.add('gone'), 2200);
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const i = e.clientX >= W / 2 ? 0 : 1;
  const t = thumbs[i];
  if (t.id !== null) return;
  if(recoil.pending)cancelRecoil(recoil);
  t.id = e.pointerId; t.ax = e.clientX; t.ay = e.clientY; t.px=e.clientX; t.y = e.clientY; t.x = 0; t.u = 0; t.active = true; t.fade = 1;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  firstTouch();
});
canvas.addEventListener('pointermove', (e) => {
  for (const t of thumbs) {
    if (t.id !== e.pointerId) continue;
    e.preventDefault();
    t.px=e.clientX; t.y = e.clientY;
    t.x = clamp((e.clientX - t.ax) / travel(), -1, 1);
    t.u = clamp((t.ay - t.y) / travel(), -1, 1);
  }
});
const lift = (e) => {
  const t=thumbs.find(t=>t.active&&t.id===e.pointerId);
  if(!t)return; // normal lostpointercapture after pointerup is not cancellation
  let event=null;
  if(clutchMode==='RECOIL'){
    if(e.type==='pointerup'&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){t.px=e.clientX;t.y=e.clientY;}
    event=liftRecoil(recoil,thumbs,e.pointerId,e.type,Math.min(W,H),canRelease(),performance.now());
  }else cancelInteraction();
  t.id=null;t.active=false;t.u=0;
  if(event?.type==='pending')recorder.event('recoil-lift-first',{depth:event.depth});
  if(event?.type==='release'){
    const before=plant.overdrive.stored/CAPACITY;
    if(requestLaunch('recoil-lift',event))releaseVisual=createRelease(event.points,event.depth,before,performance.now());
  }
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, lift);
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) { e.preventDefault(); firstTouch(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { cancelInteraction();plant.overdrive.boost=false; for (const k in keys) keys[k] = false; for (const t of thumbs) { t.id = null; t.active = false; } });

// Thumb up = that deck's outer tip swings up on screen. The tail points backwards,
// so lifting its tip is a negative articulation in plant coordinates.
function readInput() {
  const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
  const kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const n = thumbs[0], t = thumbs[1];
  const raw = [
    { engaged: n.active || !!kn, u: n.active ? n.u : kn },
    { engaged: t.active || !!kt, u: -(t.active ? t.u : kt) },
  ];
  const kx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  intentX = (n.active || t.active) ? ((n.active ? n.x : 0) + (t.active ? t.x : 0))/Math.max(1, Number(n.active)+Number(t.active)) : kx;
  if (!raw.every(i => i.engaged)) intentX = 0;
  return modeInput(raw, intentX, intentMode);
}

// ---------------- simulation loop ----------------
let last = performance.now(), acc = 0, physMs = 0, stepsPerFrame = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000);
  last = now; acc += real;
  const dt = 1 / hz, inp = readInput();
  let n = 0;
  const t0 = performance.now();
  const od=plant.overdrive,eligible=canRelease();
  if(clutchMode==='RECOIL'){
    const e=updateRecoil(recoil,thumbs,Math.min(W,H),eligible,now);
    if(e?.type==='engage')recorder.event('recoil-engage',{depth:e.depth,stored:od.stored});
  }
  if(clutchMode==='CLUTCH'){
    const event=updateClutch(clutch,thumbs,real,Math.min(W,H),eligible);
    if(event?.type==='engage')recorder.event('clutch-engage',{stretch:event.stretch,stored:od.stored});
    if(event?.type==='release')requestLaunch('clutch',event);
  }
  while (acc >= dt && n < 48) {
    const r=plant.overdrive;
    const event=clutchMode==='LEGACY'?updateGesture(gesture,thumbs,dt,r.enabled&&!r.boost&&r.stored>=MIN_CHARGE&&!sheet.classList.contains('open')):'';
    if(event==='armed')recorder.event('overdrive-arm',{stored:r.stored});
    if(event==='fire')requestLaunch('gesture');
    const wasBoost=r.boost;
    step(plant, inp, dt);
    if(wasBoost&&!r.boost)recorder.event('overdrive-end',{stored:r.stored,delivered:r.delivered,speed:speed(plant)});
    ridden += speed(plant) * dt;
    recorder.tick(plant, inp, ridden, dt);
    const currentId = recorder.current?.id;
    if (currentId && currentId !== lastModeRide) {
      lastModeRide = currentId;
      recorder.event('intent-mode', { mode: intentMode, enabled: intentMode !== 'A', initial: true });
    }
    acc -= dt; n++;
  }
  if (n >= 48) acc = 0;
  physMs = physMs * 0.95 + (performance.now() - t0) * 0.05;
  stepsPerFrame = stepsPerFrame * 0.95 + n * 0.05;
  if (!Number.isFinite(plant.q[0]) || !Number.isFinite(plant.v[0])) resetRide();
  sample();
  follow(real);
  if(visualMode==='UNIFIED')advanceResonance(resonance,plant,thumbs,clutchMode==='RECOIL'?recoil:clutchMode==='CLUTCH'?clutch:gesture,releaseVisual,real);
  else advanceFlow(flowState,plant,n*dt,showField() && fieldStyle==='FLOW' && thumbs.every(t=>t.active));
  draw();
  hud(now);
  requestAnimationFrame(frame);
}

function sample() {
  const cs = contacts(plant);
  for (let i = 0; i < 2; i++) {
    const tr = tracks[i], p = cs[i].point;
    const lastP = tr[tr.length - 1];
    if (!lastP) { tr.push([p[0], p[1]]); continue; }
    const dx = p[0] - lastP[0], dy = p[1] - lastP[1];
    spin[i] += (dx * cs[i].h[0] + dy * cs[i].h[1]) / 0.035;
    if (dx * dx + dy * dy > 0.0004) { tr.push([p[0], p[1]]); if (tr.length > 1400) tr.shift(); }
  }
  const maxA = plant.p.maxDeck * DEG;
  phaseTrail.push([clamp(plant.q[3] / maxA, -1.4, 1.4), clamp(-plant.q[4] / maxA, -1.4, 1.4)]);
  if (phaseTrail.length > 100) phaseTrail.shift();
}

function follow(dt) {
  const cs = contacts(plant);
  const f = cs[0].pivot, r = cs[1].pivot;
  const chord = Math.atan2(f[1] - r[1], f[0] - r[0]);
  const tx = plant.q[0] + plant.v[0] * 0.32, ty = plant.q[1] + plant.v[1] * 0.32;
  const kp = 1 - Math.exp(-dt / 0.22), kh = 1 - Math.exp(-dt / 0.55);
  cam.x += (tx - cam.x) * kp; cam.y += (ty - cam.y) * kp;
  cam.h += wrap(chord - cam.h) * kh;
}

// ---------------- drawing ----------------
function hash(ix, iy) {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function drawGround(px) {
  const R = Math.hypot(W, H) / S * 0.75 + 1;
  const x0 = cam.x - R, x1 = cam.x + R, y0 = cam.y - R, y1 = cam.y + R;
  const lines = (step, color, width) => {
    g.beginPath();
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) { g.moveTo(x, y0); g.lineTo(x, y1); }
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y); }
    g.strokeStyle = color; g.lineWidth = width * px; g.stroke();
  };
  lines(0.25, 'rgba(28,72,106,0.16)', 1);
  lines(1, 'rgba(28,72,106,0.42)', 1);
  lines(5, 'rgba(199,203,211,0.10)', 1.5);
  // survey markers: fixed in the world, so motion and rotation read immediately
  for (let ix = Math.floor(x0 / 2); ix <= Math.ceil(x1 / 2); ix++) {
    for (let iy = Math.floor(y0 / 2); iy <= Math.ceil(y1 / 2); iy++) {
      const h = hash(ix, iy);
      if (h > 0.42) continue;
      const mx = ix * 2 + 0.3 + hash(iy, ix) * 1.4, my = iy * 2 + 0.3 + hash(ix + 7, iy - 3) * 1.4;
      const s = 0.06;
      g.beginPath(); g.moveTo(mx - s, my); g.lineTo(mx + s, my); g.moveTo(mx, my - s); g.lineTo(mx, my + s);
      g.strokeStyle = h < 0.05 ? 'rgba(249,115,28,0.55)' : 'rgba(239,231,215,0.22)';
      g.lineWidth = 1.2 * px; g.stroke();
      if (h < 0.05) { g.beginPath(); g.arc(mx, my, 0.12, 0, Math.PI * 2); g.strokeStyle = 'rgba(249,115,28,0.3)'; g.stroke(); }
    }
  }
  // origin
  g.beginPath(); g.arc(0, 0, 0.35, 0, Math.PI * 2); g.strokeStyle = 'rgba(239,231,215,0.18)'; g.lineWidth = 1 * px; g.stroke();
}

function drawTracks(px) {
  const colors = ['249,115,28', '241,31,137'];
  for (let i = 0; i < 2; i++) {
    const tr = tracks[i];
    if (tr.length < 2) continue;
    const chunk = 28, chunks = Math.ceil(tr.length / chunk);
    g.lineWidth = 1.6 * px; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let c = 0; c < chunks; c++) {
      const a = Math.pow((c + 1) / chunks, 1.6) * 0.6;
      g.beginPath();
      const s = c * chunk, e = Math.min(tr.length, s + chunk + 1);
      g.moveTo(tr[s][0], tr[s][1]);
      for (let k = s + 1; k < e; k++) g.lineTo(tr[k][0], tr[k][1]);
      g.strokeStyle = `rgba(${colors[i]},${a.toFixed(3)})`;
      g.stroke();
    }
  }
}

function deckShape(len, wid, r) {
  g.beginPath();
  if (g.roundRect) g.roundRect(0.03, -wid / 2, len, wid, r); else g.rect(0.03, -wid / 2, len, wid);
}

function drawBoard(px) {
  const p = plant.p, cs = contacts(plant);
  const [x, y, th] = plant.q;
  const tension = clamp(linkEnergy(plant) / 14, 0, 1);
  const len = p.reach + 0.07, wid = 0.19;
  // shadow
  g.save(); g.translate(0.035, -0.045);
  g.fillStyle = 'rgba(0,0,0,0.38)';
  for (let i = 0; i < 2; i++) {
    g.save(); g.translate(cs[i].hinge[0], cs[i].hinge[1]); g.rotate(cs[i].beta + (i ? Math.PI : 0));
    deckShape(len, wid, 0.07); g.fill(); g.restore();
  }
  g.restore();
  // central torsion linkage
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(cs[1].hinge[0], cs[1].hinge[1]); g.lineTo(cs[0].hinge[0], cs[0].hinge[1]);
  g.strokeStyle = C.titanium; g.lineWidth = 0.055; g.stroke();
  g.strokeStyle = mix(C.silver, C.amber, tension); g.lineWidth = 0.014 + tension * 0.012; g.stroke();
  // decks: two distinct standing zones, asymmetric accents
  for (let i = 0; i < 2; i++) {
    const c = cs[i];
    g.save(); g.translate(c.hinge[0], c.hinge[1]); g.rotate(c.beta + (i ? Math.PI : 0));
    deckShape(len, wid, 0.07);
    g.fillStyle = C.petrol; g.fill();
    g.strokeStyle = 'rgba(199,203,211,0.85)'; g.lineWidth = 1.4 * px; g.stroke();
    g.beginPath(); if (g.roundRect) g.roundRect(0.115, -wid * 0.32, len - 0.25, wid * 0.64, 0.04); else g.rect(0.115, -wid * 0.32, len - 0.25, wid * 0.64);
    g.fillStyle = C.obsidian; g.fill();
    // asymmetric accent: a single stripe across the inner end of each standing zone
    g.beginPath(); g.moveTo(0.075, -wid * 0.36); g.lineTo(0.075, wid * 0.36);
    g.strokeStyle = i ? C.orchid : C.orange; g.lineWidth = 0.026; g.lineCap = 'round'; g.stroke();
    // hinge knuckle
    g.beginPath(); g.arc(0, 0, 0.028, 0, Math.PI * 2); g.fillStyle = C.titanium; g.fill();
    g.strokeStyle = C.silver; g.lineWidth = 1 * px; g.stroke();
    g.restore();
  }
  // casters: fork, segmented ring, wheel at the contact
  for (let i = 0; i < 2; i++) {
    const c = cs[i];
    g.beginPath(); g.moveTo(c.pivot[0], c.pivot[1]); g.lineTo(c.point[0], c.point[1]);
    g.strokeStyle = C.silver; g.lineWidth = 0.016; g.stroke();
    const segs = 8, rr = 0.058;
    g.lineWidth = 0.012;
    for (let k = 0; k < segs; k++) {
      const a0 = spin[i] * 0.35 + (k / segs) * Math.PI * 2;
      g.beginPath(); g.arc(c.pivot[0], c.pivot[1], rr, a0, a0 + (Math.PI * 2) / segs * 0.62);
      g.strokeStyle = k % 2 ? 'rgba(239,231,215,0.85)' : (i ? C.orchid : C.orange);
      g.stroke();
    }
    g.save(); g.translate(c.point[0], c.point[1]); g.rotate(c.alpha);
    g.beginPath(); if (g.roundRect) g.roundRect(-0.04, -0.017, 0.08, 0.034, 0.012); else g.rect(-0.04, -0.017, 0.08, 0.034);
    g.fillStyle = C.ivory; g.fill();
    g.fillStyle = C.titanium; g.fillRect(-0.04 + ((spin[i] * 0.035) % 0.08 + 0.08) % 0.08 - 0.004, -0.017, 0.008, 0.034);
    g.restore();
  }
  // gimbal arch over the rider's centre
  g.save(); g.translate(x, y); g.rotate(th);
  g.beginPath(); g.arc(0, 0, 0.085, 0, Math.PI * 2); g.fillStyle = 'rgba(41,45,52,0.92)'; g.fill();
  g.strokeStyle = C.silver; g.lineWidth = 0.012; g.stroke();
  g.beginPath(); g.moveTo(0, -0.13); g.lineTo(0, 0.13);
  g.strokeStyle = C.ivory; g.lineWidth = 0.02; g.lineCap = 'round'; g.stroke();
  g.beginPath(); g.arc(0, 0, 0.026, 0, Math.PI * 2); g.fillStyle = mix(C.orange, C.amber, tension); g.fill();
  g.restore();
}

function drawForces(px) {
  const p = plant.p, cs = contacts(plant), v = plant.v;
  for (const c of cs) {
    let vx = 0, vy = 0;
    for (let k = 0; k < 5; k++) { vx += c.J[k][0] * v[k]; vy += c.J[k][1] * v[k]; }
    const vl = vx * c.h[0] + vy * c.h[1], vn = vx * c.n[0] + vy * c.n[1];
    const fl = -p.longitudinal * vl, fn = -p.longitudinal * p.ratio * vn;
    const k = 0.012;
    arrow(c.point, [c.point[0] + c.n[0] * fn * k, c.point[1] + c.n[1] * fn * k], C.orchid, px);
    arrow(c.point, [c.point[0] + c.h[0] * fl * k, c.point[1] + c.h[1] * fl * k], C.silver, px);
  }
}

function arrow(a, b, color, px) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 0.01) return;
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
  const ux = dx / L, uy = dy / L, hs = Math.min(0.04, L * 0.4);
  g.moveTo(b[0], b[1]); g.lineTo(b[0] - ux * hs - uy * hs * 0.6, b[1] - uy * hs + ux * hs * 0.6);
  g.moveTo(b[0], b[1]); g.lineTo(b[0] - ux * hs + uy * hs * 0.6, b[1] - uy * hs - ux * hs * 0.6);
  g.strokeStyle = color; g.lineWidth = 2 * px; g.stroke();
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * t)).join(',')})`;
}

function drawThumbs() {
  const T = travel();
  for (let i = 0; i < 2; i++) {
    const t = thumbs[i];
    if (!t.active) { t.fade = Math.max(0, t.fade - 0.06); if (t.fade <= 0) continue; }
    const col = i ? C.orchid : C.orange;
    g.globalAlpha = t.fade;
    // C: local kinesthetic cues, read-only. No rails, crosshair or labels.
    if (intentMode === 'C') {
      const x = t.ax + t.x*T, y = t.ay - t.u*T, R = 20;
      g.strokeStyle = col; g.lineCap = 'round';
      // A quiet ring outside the contact patch. Vertical arc encodes raw stroke.
      g.globalAlpha = t.fade * .24;
      g.lineWidth = 1; g.beginPath(); g.arc(x, y, R, 0, Math.PI*2); g.stroke();
      const magnitude = Math.min(1, Math.abs(t.u));
      if (magnitude > .03) {
        const a = t.u > 0 ? -Math.PI/2 : Math.PI/2, spread = .23 + magnitude*.65;
        g.globalAlpha = t.fade * (.40 + .42*magnitude);
        g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, a-spread, a+spread); g.stroke();
      }
      // Short elastic trace points back toward the original thumb anchor.
      const dx = t.ax-x, dy = t.ay-y, d = Math.hypot(dx,dy);
      if (d > R+5) {
        const end = Math.min(d, R+27), ux = dx/d, uy = dy/d;
        g.globalAlpha = t.fade * .32; g.lineWidth = 1.25;
        g.beginPath(); g.moveTo(x+ux*(R+3),y+uy*(R+3)); g.lineTo(x+ux*end,y+uy*end); g.stroke();
        if (d <= R+27) { g.fillStyle=col; g.beginPath(); g.arc(t.ax,t.ay,2,0,Math.PI*2); g.fill(); }
      }
      // Both rings display shared horizontal intent only when the mixer accepts it.
      // This is an input cue, never a prediction of the actual trajectory.
      const bias = t.active ? directionalBias(intentX, ADDITIVE_GAIN) : 0;
      if (bias !== 0) {
        const side = Math.sign(intentX), a = side > 0 ? 0 : Math.PI;
        g.globalAlpha = t.fade * (.35 + .55*Math.abs(bias)/ADDITIVE_GAIN);
        g.lineWidth = 2; g.beginPath(); g.arc(x,y,R+5,a-.32,a+.32); g.stroke();
      }
      g.lineCap = 'butt'; g.globalAlpha = 1;
      continue;
    }
    g.strokeStyle = 'rgba(239,231,215,0.22)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(t.ax, t.ay - T); g.lineTo(t.ax, t.ay + T); g.stroke();
    g.beginPath(); g.moveTo(t.ax - 8, t.ay); g.lineTo(t.ax + 8, t.ay); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(t.ax - 5, t.ay + s * T); g.lineTo(t.ax + 5, t.ay + s * T); g.stroke(); }
    if (intentMode !== 'A') {
      g.beginPath(); g.moveTo(t.ax-T,t.ay); g.lineTo(t.ax+T,t.ay); g.stroke();
    }
    const kx = t.ax + (intentMode !== 'A' ? t.x*T : 0), ky = t.ay - t.u * T;
    g.beginPath(); g.arc(kx, ky, 19, 0, Math.PI * 2);
    g.fillStyle = i ? 'rgba(241,31,137,0.14)' : 'rgba(249,115,28,0.14)'; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.5; g.stroke();
    g.font = '500 8.5px ui-monospace,Menlo,monospace'; g.fillStyle = 'rgba(239,231,215,0.6)'; g.textAlign = 'center';
    g.fillText(i ? 'TAIL' : 'NOSE', t.ax, t.ay - T - 10);
    g.globalAlpha = 1;
  }
}

function drawScope() {
  // Deck-angle portrait: nose articulation (x) against tail-tip articulation (y).
  // It only displays the plant's state; nothing here feeds back into the ride.
  const s = 160, c = s / 2, r = 54;
  sg.clearRect(0, 0, s, s);
  sg.beginPath(); sg.arc(c, c, r + 18, 0, Math.PI * 2); sg.fillStyle = 'rgba(24,22,19,0.74)'; sg.fill();
  sg.strokeStyle = 'rgba(239,231,215,0.12)'; sg.lineWidth = 2; sg.stroke();
  sg.beginPath(); sg.moveTo(c - r, c); sg.lineTo(c + r, c); sg.moveTo(c, c - r); sg.lineTo(c, c + r);
  sg.strokeStyle = 'rgba(239,231,215,0.1)'; sg.lineWidth = 2; sg.stroke();
  const n = phaseTrail.length;
  for (let k = 1; k < n; k++) {
    const a = phaseTrail[k - 1], b = phaseTrail[k], t = k / n;
    sg.beginPath(); sg.moveTo(c + a[0] * r, c - a[1] * r); sg.lineTo(c + b[0] * r, c - b[1] * r);
    sg.strokeStyle = `rgba(${Math.round(241 + 8 * t)},${Math.round(31 + 84 * t)},${Math.round(137 - 109 * t)},${(t * 0.95).toFixed(3)})`;
    sg.lineWidth = 3.2; sg.lineCap = 'round'; sg.stroke();
  }
  if (n) {
    const b = phaseTrail[n - 1];
    sg.beginPath(); sg.arc(c + b[0] * r, c - b[1] * r, 6, 0, Math.PI * 2); sg.fillStyle = C.ivory; sg.fill();
  }
  sg.font = '600 13px ui-monospace,Menlo,monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillStyle = 'rgba(249,115,28,0.75)'; sg.fillText('N', c + r + 9, c);
  sg.fillStyle = 'rgba(241,31,137,0.8)'; sg.fillText('T', c, c - r - 9);
}

// Read-only visual layer. Neither configuration nor plant is written here.
let requestedSkin='afterburn', afterburnRenderer=null, skinFailed=false;
const eligibleSkin=()=>presetKey==='rider002'&&!modified;
function drawAfterburn(){
  if(requestedSkin!=='afterburn'||!eligibleSkin()||skinFailed)return false;
  try{
    if(!afterburnRenderer)afterburnRenderer=createRenderer();
    const ok=afterburnRenderer.render(g,plant.p,plant.q,contacts(plant),spin,linkEnergy(plant)/14,cam,W,H,S,dpr);
    if(!ok){skinFailed=true;syncSkin();}return ok;
  }catch(e){skinFailed=true;syncSkin();console.warn('AFTERBURN unavailable',e);return false;}
}
function syncSkin(){
  const enabled=requestedSkin==='afterburn'&&eligibleSkin()&&!skinFailed;
  for(const [id,on] of [['skinAfterburn',enabled],['skinOriginal',!enabled]]){const b=$(id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}
  $('skinGLB').disabled=!eligibleSkin();
  $('skinStatus').textContent=skinFailed?'WebGL unavailable · original renderer retained.':!eligibleSkin()?'Original renderer · AFTERBURN requires unmodified RIDER 002.':enabled?'AFTERBURN · visual only · export captures current articulated pose.':'Original comparison · identical mechanical plant.';
}
$('skinAfterburn').onclick=()=>{requestedSkin='afterburn';skinFailed=false;syncSkin();};
$('skinOriginal').onclick=()=>{requestedSkin='original';syncSkin();};
$('skinGLB').onclick=()=>{
  if(!eligibleSkin())return;
  const rig=buildRig(plant.p),ps=poses(plant.p,plant.q,contacts(plant),spin,linkEnergy(plant)/14,true);
  download('caster-rider002-afterburn.glb',exportGLB(rig,ps,plant.p),'model/gltf-binary');
  const s=stats(rig);$('skinStatus').textContent='GLB exported · '+s.assemblies+' articulated assemblies · '+s.triangles+' triangles.';
};
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = C.ground; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * (W < H ? 0.45 : 0.5);
  const px = 1 / S;
  g.save();
  g.translate(cx, cy); g.scale(S, -S); g.rotate(-cam.h); g.translate(-cam.x, -cam.y);
  drawGround(px); drawTracks(px); if(!drawAfterburn())drawBoard(px);
  if (showForces) drawForces(px);
  g.restore();
  if(visualMode==='UNIFIED'){
    const dx=plant.q[0]-cam.x,dy=plant.q[1]-cam.y;
    const target=[cx+S*(dx*Math.cos(cam.h)+dy*Math.sin(cam.h)),cy-S*(-dx*Math.sin(cam.h)+dy*Math.cos(cam.h))];
    const vx=plant.v[0],vy=plant.v[1],velocity=[vx*Math.cos(cam.h)+vy*Math.sin(cam.h),-(-vx*Math.sin(cam.h)+vy*Math.cos(cam.h))];
    drawResonance(g,resonance,thumbs,target,velocity);
  }else{
  if (showField()) {
    if(fieldStyle==='FLOW')drawFlow(g,flowState,plant,thumbs,travel(),intentMode);
    else drawField(g,plant,thumbs,travel(),intentMode);
  }
  drawCharge(g,plant,thumbs,travel(),clutchMode==='RECOIL'?recoil:clutchMode==='CLUTCH'?clutch:gesture,clutchMode);
  // Read-only motion-aligned release wake, visible even when thumbs are lifted.
  const od=plant.overdrive;
  if(od.boost&&od.output>0){
    const a=Math.atan2(plant.v[1],plant.v[0])-cam.h,ux=Math.cos(a),uy=-Math.sin(a);
    const dx=plant.q[0]-cam.x,dy=plant.q[1]-cam.y;
    const x=cx+S*(dx*Math.cos(cam.h)+dy*Math.sin(cam.h)),y=cy-S*(-dx*Math.sin(cam.h)+dy*Math.cos(cam.h)),level=clamp(od.output/900,0,1),length=28+64*level;
    g.save();g.lineCap='round';
    const grad=g.createLinearGradient(x,y,x-ux*length,y-uy*length);
    grad.addColorStop(0,'rgba(230,220,255,'+(.26+.24*level)+')');grad.addColorStop(1,'rgba(110,90,255,0)');
    for(const side of [-1,1]){
      const sx=x-uy*side*13,sy=y+ux*side*13;
      g.beginPath();g.moveTo(sx-ux*8,sy-uy*8);g.lineTo(sx-ux*length,sy-uy*length);
      g.strokeStyle=grad;g.lineWidth=1.6+2*level;g.stroke();
    }
    g.restore();
  }
  if(releaseVisual){
    const dx=plant.q[0]-cam.x,dy=plant.q[1]-cam.y;
    const target=[cx+S*(dx*Math.cos(cam.h)+dy*Math.sin(cam.h)),cy-S*(-dx*Math.sin(cam.h)+dy*Math.cos(cam.h))];
    if(!drawRelease(g,releaseVisual,performance.now(),target,od.output))releaseVisual=null;
  }
  drawThumbs();
  }
  drawScope();
  const bias = directionalBias(intentX, intentMode === 'C' ? ADDITIVE_GAIN : undefined);
  $('intentStatus').textContent = intentMode === 'A' ? 'CLASSIC · Y ONLY' : bias === 0 ? 'NEUTRAL · PUMP' : (intentX > 0 ? 'RIGHT' : 'LEFT') + ' · ' + Math.round(Math.abs(bias)*100) + '% BIAS';
}

// ---------------- HUD + tuning sheet ----------------
let hudT = 0;
function hud(now) {
  if (now - hudT < 90) return;
  const dt = (now - hudT) / 1000; hudT = now;
  const v = forwardSpeed(plant);
  peak = Math.max(peak, v);
  $('tSpeed').innerHTML = `${v.toFixed(2)}<em>m/s</em>`;
  $('tDist').innerHTML = `${ridden < 100 ? ridden.toFixed(1) : ridden.toFixed(0)}<em>m</em>`;
  const le = linkEnergy(plant);
  $('tLink').innerHTML = `${le.toFixed(1)}<em>J</em>`;
  const r=plant.overdrive;
  $('chargeStatus').textContent=!r.enabled?'OVERDRIVE OFF':r.boost?'DISCHARGING · '+Math.round(r.stored)+' J':clutchMode==='RECOIL'&&recoil.pending?'RELEASE BOTH':clutchMode==='RECOIL'&&recoil.armed?'TENSION · LET GO':(clutchMode==='CLUTCH'?clutch.armed:gesture.armed)?'TENSION · RECOIL':r.stored>=MIN_CHARGE?'LAUNCH · '+Math.round(r.stored)+' J':'CHARGING · '+Math.round(r.stored)+' / '+CAPACITY+' J';
  $('chargeStatus').disabled=!r.enabled||r.boost||r.stored<MIN_CHARGE||speed(plant)>=8;
  $('chargeStatus').style.color=r.boost||gesture.armed||clutch.armed||recoil.armed?'#fff4da':r.stored>=MIN_CHARGE?'#c6b5ff':'#a5a3b9';
  $('tLinkBar').style.width = `${clamp(le / 14, 0, 1) * 100}%`;
  const cur = recorder.current, rec = $('rec');
  rec.classList.toggle('on', !!cur);
  if (cur) rec.textContent = `● REC · RIDE ${cur.sequence} · ${clock(cur.time)} · ${recorder.distance(ridden).toFixed(1)} m`;
  const w = plant.ledger.work;
  if (dt > 0 && dt < 1) powerAvg = powerAvg * 0.8 + ((w - lastWork) / dt) * 0.2;
  lastWork = w;
  if (sheet.classList.contains('open') && now - lastLedgerT > 200) { lastLedgerT = now; ledger(); }
}

function ledger() {
  const a = audit(plant);
  const rows = [
    ['Rider work in', a.work, ''], ['Rider power', powerAvg, 'sub', 'W'],
    ['Kinetic now', a.kinetic, ''], ['Elastic now', a.elastic, ''],
    ['Reservoir', a.stored, ''], ['Recovered', a.harvested, 'sub'], ['Launch work', a.delivered, 'sub'], ['Conversion loss', a.conversionLoss, 'sub'],
    ['Dissipated', a.dissipated, ''], ['rolling', a.rolling, 'sub'], ['lateral scrub', a.scrub, 'sub'],
    ['linkage damping', a.link, 'sub'], ['stance damping', a.stance, 'sub'], ['end stops', a.stop, 'sub'],
    ['Closure error', a.closure, 'sum'],
  ];
  $('ledger').innerHTML = rows.map(([k, val, cls, unit]) => `<span class="${cls || ''}">${k}</span><span class="${cls === 'sum' ? 'sum' : ''}">${val.toFixed(2)} ${unit || 'J'}</span>`).join('');
  $('perf').textContent = `${hz} Hz fixed step · ${stepsPerFrame.toFixed(1)} steps/frame · physics ${physMs.toFixed(3)} ms/frame`;
}

const sheet = $('sheet');
const openSheet = () => { cancelInteraction();plant.overdrive.boost=false; sheet.classList.add('open'); ledger(); renderRides(); };
$('tuneBtn').onclick = openSheet;
$('presetChip').onclick = openSheet;
$('closeBtn').onclick = () => sheet.classList.remove('open');

// Parameter edits change what "elastic" and "kinetic" mean mid-ride; re-base the
// ledger reference by exactly that jump so the closure keeps measuring integration.
function applyParams(next) {
  cancelInteraction();plant.overdrive.boost=false;
  const e1 = kinetic(plant) + elastic(plant);
  Object.assign(plant.p, next);
  const e2 = kinetic(plant) + elastic(plant);
  plant.ledger.e0 += e2 - e1;
}

const sliderEls = {};
function fmt(spec, v) {
  const [, , , , st, unit] = spec;
  const d = st < 0.01 ? 3 : st < 0.1 ? 2 : st < 1 ? 1 : 0;
  const n = String(Number((+v).toFixed(d)));
  return unit === ':1' || unit === '°' ? `${n}${unit}` : `${n} ${unit}`;
}
for (const spec of PARAM_SPECS) {
  const [key, label, min, max, st] = spec;
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<div class="lab"><span>${label}</span><output></output></div><input type="range" min="${min}" max="${max}" step="${st}" aria-label="${label}">`;
  const input = row.querySelector('input'), out = row.querySelector('output');
  input.addEventListener('input', () => {
    applyParams({ [key]: +input.value });
    out.textContent = fmt(spec, input.value);
    modified = isModified(presetKey, plant.p); syncPresetLabel(); persist();
    recorder.event('param', { key, value: +input.value });
  });
  sliderEls[key] = { input, out, spec };
  $('sliders').append(row);
}
function syncSliders() {
  for (const [key, el] of Object.entries(sliderEls)) {
    el.input.value = plant.p[key];
    el.out.textContent = fmt(el.spec, plant.p[key]);
  }
}
function syncPresetLabel() {
  syncSkin();
  const pr = PRESETS[presetKey];
  $('presetChip').textContent = pr.label + (modified ? ' · MOD' : '');
  $('presetNote').textContent = pr.note + (modified ? ' — edited live' : '');
  for (const b of document.querySelectorAll('#presets button')) b.classList.toggle('on', b.dataset.key === presetKey && !modified);
}
for (const [key, pr] of Object.entries(PRESETS)) {
  const b = document.createElement('button');
  b.textContent = pr.label; b.dataset.key = key;
  b.onclick = () => applyConfig(resolve({ preset: key, hz: presetRate(key) || hz }));
  $('presets').append(b);
}
function setHz(h) {
  hz = h; acc = 0;
  $('hz120').classList.toggle('on', h === 120);
  $('hz240').classList.toggle('on', h === 240);
}
$('hz120').onclick = () => { setHz(120); persist(); recorder.event('integration', { hz: 120 }); };
$('hz240').onclick = () => { setHz(240); persist(); recorder.event('integration', { hz: 240 }); };
$('forcesBtn').onclick = () => { showForces = !showForces; $('forcesBtn').classList.toggle('on', showForces); };
function resetRide() {
  cancelInteraction();
  resetFlow();
  recorder.end(plant, ridden, 'reset');
  plant = createPlant({ ...plant.p });
  resetLedger(plant);
  $('overdriveBtn').textContent='OVERDRIVE · ON';
  tracks = [[], []]; spin = [0, 0]; ridden = 0; peak = 0; lastWork = 0; powerAvg = 0;
  cam.x = 0; cam.y = 0; cam.h = 0; phaseTrail.length = 0;
}
$('resetRide').onclick = resetRide;
$('resetParams').onclick = () => applyConfig(resolve({ preset: presetKey, hz: presetRate(presetKey) || hz }));
document.addEventListener('visibilitychange', () => {
  last = performance.now(); acc = 0; resetFlow();cancelInteraction();plant.overdrive.boost=false;
  if (document.visibilityState === 'hidden') recorder.checkpoint(plant, ridden);
});
addEventListener('pagehide', () => recorder.checkpoint(plant, ridden));

// ---------------- persistence, export / import, share link ----------------
const currentConfig = () => ({ preset: presetKey, params: { ...plant.p }, hz, modified });
const shareUrl = () => location.origin + location.pathname + toQuery(currentConfig());

function applyConfig(cfg) {
  resetFlow();
  presetKey = cfg.preset;
  applyParams(cfg.params);
  modified = cfg.modified;
  setHz(cfg.hz);
  syncSliders(); syncPresetLabel(); persist();
  recorder.event('config', { preset: cfg.preset, modified: cfg.modified, hz: cfg.hz });
}

// Every change is written to this device and mirrored into the address bar,
// so a refresh restores it and the current address is always a shareable link.
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const cfg = currentConfig();
    let saved = true;
    try { localStorage.setItem(STORE_KEY, toStored(cfg)); } catch { saved = false; }
    try { history.replaceState(null, '', location.pathname + toQuery(cfg) + location.hash); } catch {}
    $('linkField').value = shareUrl();
    $('saveState').textContent = saved ? 'Tuning and preset save on this device automatically.' : 'This browser blocked local saving. Use EXPORT or SHARE LINK to keep this setup.';
  }, 250);
}

let statusTimer = 0;
function status(text, bad = false) {
  const el = $('ioStatus');
  el.textContent = text; el.classList.toggle('bad', bad);
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { el.textContent = ''; }, 4200);
}

function applyImport(text, from) {
  try {
    const cfg = parseImport(text);
    applyConfig(cfg);
    status(`Loaded ${PRESETS[cfg.preset].label}${cfg.modified ? ' · edited' : ''} from ${from}`);
  } catch (e) { status(e.message, true); }
}

$('shareBtn').onclick = async () => {
  const url = shareUrl();
  if (navigator.share) {
    try { await navigator.share({ title: `CASTER 001 · ${PRESETS[presetKey].label}${modified ? ' · MOD' : ''}`, url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); status('Link copied'); }
  catch { $('linkField').focus(); $('linkField').select(); status('Copy the link above'); }
};
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
$('exportBtn').onclick = () => {
  const name = `caster-001-${presetKey}${modified ? '-mod' : ''}.json`;
  download(name, JSON.stringify({ ...toExport(currentConfig()), exportedAt: new Date().toISOString() }, null, 2), 'application/json');
  status('Exported ' + name);
};

// ---------------- telemetry list ----------------
function clock(t) { const m = Math.floor(t / 60), sec = Math.floor(t % 60); return `${m}:${String(sec).padStart(2, '0')}`; }
const stamp = (iso) => { const d = new Date(iso); return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
const fileStamp = (iso) => iso.replace(/[-:]/g, '').replace(/\..+/, '');
async function renderRides() {
  const st = await storeReady.catch(() => null);
  if (!st) return;
  const rides = await st.list().catch(() => []);
  const live = recorder.current;
  $('telState').textContent = (st.persistent ? 'Every ride records automatically on this device' : 'This browser cannot store rides: they last until the page closes')
    + ` · ${rides.length} saved · 20 Hz.`;
  $('rides').innerHTML = rides.length ? rides.map((r) => {
    const state = r.endReason === 'interrupted' ? (live ? ' · recording' : ' · interrupted') : '';
    return `<div class="ride" data-id="${r.id}"><span><b>${r.presetLabel || r.preset}${r.modified ? ' · MOD' : ''}</b><br>${stamp(r.startedAt)} · ${clock(r.duration)} · ${r.distance.toFixed(1)} m · peak ${r.peakSpeed.toFixed(2)} m/s${state}</span><span class="acts"><button data-act="csv">CSV</button><button data-act="json">JSON</button></span></div>`;
  }).join('') : '<p class="note" style="margin:0">No rides yet. Touch down and go.</p>';
}
$('rides').onclick = async (e) => {
  const btn = e.target.closest('button'); if (!btn) return;
  const id = btn.closest('.ride').dataset.id;
  const st = await storeReady; const rec = await st.load(id);
  if (!rec) return status('Ride not found', true);
  const base = `caster-001-${rec.summary.preset}-${fileStamp(rec.summary.startedAt)}`;
  if (btn.dataset.act === 'csv') download(base + '.csv', toCsv(rec), 'text/csv');
  else download(base + '.json', toJson([rec]), 'application/json');
};
$('ridesAll').onclick = async () => {
  const st = await storeReady; const list = await st.list();
  if (!list.length) return status('No rides recorded yet', true);
  const recs = (await Promise.all(list.map((r) => st.load(r.id)))).filter(Boolean);
  download(`caster-001-telemetry-${fileStamp(new Date().toISOString())}.json`, toJson(recs), 'application/json');
};
$('ridesClear').onclick = async () => {
  if (!confirm('Delete every recorded ride on this device?')) return;
  const st = await storeReady; await st.clear(); renderRides();
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (file) applyImport(await file.text(), file.name);
};
$('pasteApply').onclick = () => applyImport($('pasteField').value, 'paste');

setHz(hz); syncSliders(); syncPresetLabel(); persist();
if (initial.source === 'link') status(`Loaded ${PRESETS[presetKey].label}${modified ? ' · edited' : ''} from link`);
window.__caster = { get plant() { return plant; }, get overdrive() { return {...plant.overdrive}; }, thumbs, readInput, get intentMode() { return intentMode; }, get config() { return currentConfig(); }, recorder, storeReady };
requestAnimationFrame(frame);
