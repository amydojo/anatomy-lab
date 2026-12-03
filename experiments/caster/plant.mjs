// HOVER BONE / CASTER 001 — mechanical plant
// MAPO DOFU™ INDUSTRIES — Experimental Mechanics
//
// Minimal planar multibody model. Movement is not commanded: there is no thrust,
// target-velocity, speed bonus or oscillation detector anywhere in this file.
// The only energy source is rider actuation torque between the rider and each deck.
//
// Generalized coordinates  q = [x, y, θ, ψf, ψr]
//   (x, y, θ)  rider + central gimbal: position and yaw (carries the rider's mass)
//   ψf, ψr     front / rear deck articulation relative to the gimbal (yaw)
//
// Each deck ends in a raked, trailing caster. Its wheel heading is the deck heading
// plus a steer angle set by caster geometry, δ(ψ) = atan(sin ψ · cot λ). The wheel
// contact sits a trail distance behind the caster pivot. Contact resistance is
// linear-viscous and directional: low along the wheel's rolling direction, high
// across it.
//
// Integration: linearly implicit in every dissipative (velocity-linear) term, explicit
// in springs and the rider actuator, so stiff lateral grip cannot blow up. The ledger
// uses the step-average velocity, which makes the kinetic-energy bookkeeping exact.
// What remains in the closure error is the elastic-integration error alone.

export const DEG = Math.PI / 180;

export const DEFAULTS = Object.freeze({
  mass: 45,            // kg — rider + board, lumped at the gimbal
  riderInertia: 0.25,  // kg·m² — rider + gimbal yaw inertia (low: the gimbal floats)
  deckInertia: 0.3,    // kg·m² — each deck + foot, about its hinge
  hinge: 0.2,          // m — half-length of the central linkage
  reach: 0.42,         // m — hinge → caster pivot
  trail: 0.12,         // m — caster pivot → wheel contact (trailing)
  rake: 25,            // deg — caster axis from vertical; lower = more steer per articulation
  longitudinal: 5,     // N·s/m — rolling resistance coefficient, per wheel
  ratio: 5,            // lateral / longitudinal resistance
  linkStiffness: 45,   // N·m/rad — central torsion linkage, acts on deck-to-deck bend
  linkDamping: 1.2,    // N·m·s/rad
  stanceStiffness: 5,  // N·m/rad — rider stance centering of each deck
  stanceDamping: 0.6,  // N·m·s/rad
  drive: 240,          // N·m/rad — thumb actuator stiffness
  driveDamping: 4,     // N·m·s/rad — thumb actuator damping
  torqueLimit: 45,     // N·m — actuator saturation (bounded actuation)
  sensitivity: 1,      // thumb displacement gain
  maxDeck: 21,         // deg — maximum commanded deck oscillation
  stopMargin: 6,       // deg — soft end-stop beyond maxDeck
  stopStiffness: 900,  // N·m/rad
  stopDamping: 6,      // N·m·s/rad
});

// Presets are parameter sets only — none of them carries a propulsion term.
export const PRESETS = Object.freeze({
  caster: { label: 'CASTER 5:1', note: 'Initial preset · 5:1 resistance · 21° decks · tuned caster geometry', params: {} },
  // RIDER 002 — recorded from a physical ride (928 m displayed cumulative distance).
  // Preserved exactly as tested. Do not optimize or round. Unlisted values inherit DEFAULTS.
  rider002: {
    label: 'RIDER 002',
    note: 'Physically tested configuration · 928 m ridden · preserved exactly',
    integration: 240,
    params: {
      ratio: 120, longitudinal: 4.5, linkStiffness: 40, linkDamping: 4.7, rake: 20, trail: 0.14,
      reach: 0.12, maxDeck: 35, sensitivity: 1.05, torqueLimit: 101, stanceStiffness: 5, mass: 33,
    },
  },
  grip: { label: 'GRIP 20:1', note: 'Grippier contact, freer rolling', params: { ratio: 20, longitudinal: 3 } },
  isotropic: { label: 'ISO 1:1', note: 'Control · equal resistance in every direction', params: { ratio: 1 } },
  firstPass: {
    label: 'FIRST PASS',
    note: 'Pre-tuning 5:1 geometry · wiggles in place',
    params: { mass: 62, riderInertia: 1.6, deckInertia: 0.12, hinge: 0.08, reach: 0.3, trail: 0.05, rake: 60, longitudinal: 6, linkStiffness: 55, stanceStiffness: 18 },
  },
});

export function presetParams(key) {
  return { ...DEFAULTS, ...(PRESETS[key] ? PRESETS[key].params : {}) };
}

export const PARAM_SPECS = [
  // key, label, min, max, step, unit — the live-tuning surface
  ['ratio', 'Directional resistance', 1, 120, 0.5, ':1'],
  ['longitudinal', 'Rolling resistance', 0.5, 40, 0.5, 'N·s/m'],
  ['linkStiffness', 'Linkage stiffness', 0, 200, 1, 'N·m/rad'],
  ['linkDamping', 'Linkage damping', 0, 12, 0.1, 'N·m·s/rad'],
  ['rake', 'Caster rake', 20, 90, 1, '°'],
  ['trail', 'Caster trail', 0, 0.15, 0.005, 'm'],
  ['reach', 'Caster reach', 0.12, 0.5, 0.01, 'm'],
  ['maxDeck', 'Max deck angle', 5, 35, 0.5, '°'],
  ['sensitivity', 'Actuation sensitivity', 0.3, 2.5, 0.05, '×'],
  ['torqueLimit', 'Actuator strength', 5, 120, 1, 'N·m'],
  ['stanceStiffness', 'Stance centering', 0, 80, 1, 'N·m/rad'],
  ['mass', 'Rider mass', 20, 110, 1, 'kg'],
];

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export function createPlant(params = {}) {
  return {
    p: { ...DEFAULTS, ...params },
    q: [0, 0, 0, 0, 0],
    v: [0, 0, 0, 0, 0],
    time: 0,
    torque: [0, 0],
    ledger: newLedger(),
  };
}

function newLedger() {
  return { work: 0, rolling: 0, scrub: 0, link: 0, stance: 0, stop: 0, e0: 0 };
}

export function resetLedger(m) {
  m.ledger = newLedger();
  m.ledger.e0 = kinetic(m) + elastic(m);
}

// ---------- caster geometry ----------
function steer(p, psi) {
  const c = 1 / Math.tan(clamp(p.rake, 1, 90) * DEG);
  if (c < 1e-9) return [0, 0];
  const s = Math.sin(psi) * c;
  return [Math.atan(s), (Math.cos(psi) * c) / (1 + s * s)];
}

// Contact kinematics for deck i (0 front, 1 rear): world contact point, unit rolling
// heading h, lateral unit n, and the 2×5 Jacobian (columns per generalized coordinate).
export function contacts(m) {
  const { p, q } = m;
  const [x, y, th] = q;
  const out = [];
  for (let i = 0; i < 2; i++) {
    const sg = i === 0 ? 1 : -1;
    const psi = q[3 + i];
    const [d, dd] = steer(p, psi);
    const beta = th + psi;
    const alpha = beta + d;
    const ct = Math.cos(th), st = Math.sin(th);
    const cb = Math.cos(beta), sb = Math.sin(beta);
    const ca = Math.cos(alpha), sa = Math.sin(alpha);
    const hinge = [x + sg * p.hinge * ct, y + sg * p.hinge * st];
    const pivot = [hinge[0] + sg * p.reach * cb, hinge[1] + sg * p.reach * sb];
    const point = [pivot[0] - p.trail * ca, pivot[1] - p.trail * sa];
    // ∂/∂θ and ∂/∂ψ of the contact point (n(a) = [-sin a, cos a])
    const dth = [
      sg * p.hinge * -st + sg * p.reach * -sb - p.trail * -sa,
      sg * p.hinge * ct + sg * p.reach * cb - p.trail * ca,
    ];
    const k = 1 + dd;
    const dpsi = [sg * p.reach * -sb - p.trail * -sa * k, sg * p.reach * cb - p.trail * ca * k];
    const J = [[1, 0], [0, 1], dth, [0, 0], [0, 0]];
    J[3 + i] = dpsi;
    out.push({ hinge, pivot, point, J, h: [ca, sa], n: [-sa, ca], beta, alpha, steer: d });
  }
  return out;
}

// ---------- energy ----------
function massMatrix(p) {
  const Id = p.deckInertia;
  return [
    [p.mass, 0, 0, 0, 0],
    [0, p.mass, 0, 0, 0],
    [0, 0, p.riderInertia + 2 * Id, Id, Id],
    [0, 0, Id, Id, 0],
    [0, 0, Id, 0, Id],
  ];
}

export function kinetic(m) {
  const M = massMatrix(m.p), v = m.v;
  let e = 0;
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) e += v[a] * M[a][b] * v[b];
  return 0.5 * e;
}

function stopLimit(p) { return (p.maxDeck + p.stopMargin) * DEG; }

export function elastic(m) {
  const { p, q } = m;
  const [, , , f, r] = q;
  const lim = stopLimit(p);
  let e = 0.5 * p.stanceStiffness * (f * f + r * r) + 0.5 * p.linkStiffness * (f - r) ** 2;
  for (const a of [f, r]) {
    const ex = Math.abs(a) - lim;
    if (ex > 0) e += 0.5 * p.stopStiffness * ex * ex;
  }
  return e;
}

export function linkEnergy(m) {
  return 0.5 * m.p.linkStiffness * (m.q[3] - m.q[4]) ** 2;
}

export function audit(m) {
  const L = m.ledger;
  const ke = kinetic(m), pe = elastic(m);
  const dissipated = L.rolling + L.scrub + L.link + L.stance + L.stop;
  return {
    work: L.work, kinetic: ke, elastic: pe, dissipated,
    rolling: L.rolling, scrub: L.scrub, link: L.link, stance: L.stance, stop: L.stop,
    closure: L.work + L.e0 - (ke + pe) - dissipated,
  };
}

// ---------- linear algebra (5×5, symmetric positive definite) ----------
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (piv !== c) { const t = M[c]; M[c] = M[piv]; M[piv] = t; }
    const d = M[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / d;
      if (f === 0) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

// ---------- the step ----------
// input: [{ engaged, u }, { engaged, u }] for [front, rear]; u ∈ [-1, 1] thumb displacement.
// Released (engaged: false) means the actuator goes limp: zero torque, not a reset.
export function step(m, input, dt) {
  const { p, q, v } = m;
  const M = massMatrix(p);
  const B = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0, 0]);
  const Q = [0, 0, 0, 0, 0];
  const cl = p.longitudinal, cn = p.longitudinal * p.ratio;
  const cs = contacts(m);

  // Directional resistance (implicit): B += Jᵀ (cl·hhᵀ + cn·nnᵀ) J
  for (const c of cs) {
    const Jh = c.J.map(([a, b]) => a * c.h[0] + b * c.h[1]);
    const Jn = c.J.map(([a, b]) => a * c.n[0] + b * c.n[1]);
    c.Jh = Jh; c.Jn = Jn;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) B[a][b] += cl * Jh[a] * Jh[b] + cn * Jn[a] * Jn[b];
  }
  // Stance and linkage damping (implicit)
  B[3][3] += p.stanceDamping + p.linkDamping;
  B[4][4] += p.stanceDamping + p.linkDamping;
  B[3][4] -= p.linkDamping;
  B[4][3] -= p.linkDamping;

  // Conservative springs (explicit)
  const f = q[3], r = q[4], bend = f - r;
  const Qs = [0, 0, 0, -p.stanceStiffness * f - p.linkStiffness * bend, -p.stanceStiffness * r + p.linkStiffness * bend];
  const lim = stopLimit(p);
  const Qstop = [0, 0, 0, 0, 0];
  for (let i = 0; i < 2; i++) {
    const a = q[3 + i], ex = Math.abs(a) - lim;
    if (ex > 0) {
      Qs[3 + i] -= Math.sign(a) * p.stopStiffness * ex;
      Qstop[3 + i] = -p.stopDamping * v[3 + i];
    }
  }

  // Rider actuation: bounded torque toward the thumb's deck angle (explicit)
  const maxA = p.maxDeck * DEG;
  for (let i = 0; i < 2; i++) {
    const inp = input && input[i];
    let tau = 0;
    if (inp && inp.engaged) {
      const target = clamp((inp.u || 0) * p.sensitivity, -1, 1) * maxA;
      tau = clamp(p.drive * (target - q[3 + i]) - p.driveDamping * v[3 + i], -p.torqueLimit, p.torqueLimit);
    }
    m.torque[i] = tau;
  }
  const Qa = [0, 0, 0, m.torque[0], m.torque[1]];

  for (let k = 0; k < 5; k++) Q[k] = Qs[k] + Qstop[k] + Qa[k];

  // (M + dt·B) v' = M v + dt·Q
  const A = M.map((row, a) => row.map((x, b) => x + dt * B[a][b]));
  const rhs = M.map((row, a) => row.reduce((s, x, b) => s + x * v[b], 0) + dt * Q[a]);
  const vn = solve(A, rhs);
  const vb = vn.map((x, k) => 0.5 * (x + v[k]));

  // Ledger (average-velocity power ⇒ exact kinetic bookkeeping)
  const L = m.ledger;
  L.work += dt * (Qa[3] * vb[3] + Qa[4] * vb[4]);
  for (const c of cs) {
    let hn = 0, hb = 0, nn = 0, nb = 0;
    for (let k = 0; k < 5; k++) { hn += c.Jh[k] * vn[k]; hb += c.Jh[k] * vb[k]; nn += c.Jn[k] * vn[k]; nb += c.Jn[k] * vb[k]; }
    L.rolling += dt * cl * hn * hb;
    L.scrub += dt * cn * nn * nb;
  }
  L.stance += dt * p.stanceDamping * (vn[3] * vb[3] + vn[4] * vb[4]);
  L.link += dt * p.linkDamping * (vn[3] - vn[4]) * (vb[3] - vb[4]);
  L.stop -= dt * (Qstop[3] * vb[3] + Qstop[4] * vb[4]);

  for (let k = 0; k < 5; k++) { v[k] = vn[k]; q[k] += dt * vn[k]; }
  m.time += dt;
  return m;
}

// ---------- read-outs ----------
export function speed(m) { return Math.hypot(m.v[0], m.v[1]); }

// Velocity along the board's own heading (positive = nose-first).
export function forwardSpeed(m) {
  const th = m.q[2];
  return m.v[0] * Math.cos(th) + m.v[1] * Math.sin(th);
}

export function snapshot(m) {
  return { q: [...m.q], v: [...m.v], time: m.time, ledger: { ...m.ledger }, torque: [...m.torque] };
}

export function restore(m, s) {
  m.q = [...s.q]; m.v = [...s.v]; m.time = s.time; m.ledger = { ...s.ledger }; m.torque = [...s.torque];
}
