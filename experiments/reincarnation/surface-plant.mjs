// HOVER BONE / REINCARNATION — the RIDER 002 plant, transplanted onto bone.
// MAPO DOFU™ INDUSTRIES — Experimental Mechanics
//
// This is CASTER's mechanical step (../caster/plant.mjs, PR #69) with exactly one
// generalisation: each magnetic contact region applies its directional resistance in
// its OWN surface tangent plane instead of the board's chart plane.
//
// The board integrates in a chart: the tangent plane at the gimbal, axes (E1, E2).
// For contact i with surface normal nᵢ, the wheel heading ĥ and lateral L̂ are the chart
// heading and lateral projected into that contact's tangent plane. Resistance there is
//   F = −cₗ (V·ĥ) ĥ − cₙ (V·L̂) L̂,
// and its chart components follow from aᵢ = (ĥ·E1, ĥ·E2), bᵢ = (L̂·E1, L̂·E2):
//   f = −cₗ (v·a) a − cₙ (v·b) b.
// On a flat surface a = h and b = n exactly, and this step is bit-identical to CASTER's.
// Same parameters, same Jacobians, same mass matrix, same actuator, same ledger.
// Nothing here pushes the board forward.

import { contacts, DEG } from '../caster/plant.mjs';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// Identical to the plant's internal mass matrix.
export function massMatrix(p) {
  const Id = p.deckInertia;
  return [
    [p.mass, 0, 0, 0, 0],
    [0, p.mass, 0, 0, 0],
    [0, 0, p.riderInertia + 2 * Id, Id, Id],
    [0, 0, Id, Id, 0],
    [0, 0, Id, 0, Id],
  ];
}

function stopLimit(p) { return (p.maxDeck + p.stopMargin) * DEG; }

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

// dirs: optional [{ a: [ax, ay], b: [bx, by] }, …] per contact (front, rear): the contact's
// rolling and lateral directions expressed in chart components. Omitted ⇒ flat ground.
export function surfaceStep(m, input, dt, dirs = null) {
  const { p, q, v } = m;
  const M = massMatrix(p);
  const B = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0, 0]);
  const Q = [0, 0, 0, 0, 0];
  const cl = p.longitudinal, cn = p.longitudinal * p.ratio;
  const cs = contacts(m);

  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const h = dirs && dirs[i] ? dirs[i].a : c.h;
    const n = dirs && dirs[i] ? dirs[i].b : c.n;
    const Jh = c.J.map(([a, b]) => a * h[0] + b * h[1]);
    const Jn = c.J.map(([a, b]) => a * n[0] + b * n[1]);
    c.Jh = Jh; c.Jn = Jn;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) B[a][b] += cl * Jh[a] * Jh[b] + cn * Jn[a] * Jn[b];
  }
  B[3][3] += p.stanceDamping + p.linkDamping;
  B[4][4] += p.stanceDamping + p.linkDamping;
  B[3][4] -= p.linkDamping;
  B[4][3] -= p.linkDamping;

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

  const A = M.map((row, a) => row.map((x, b) => x + dt * B[a][b]));
  const rhs = M.map((row, a) => row.reduce((s, x, b) => s + x * v[b], 0) + dt * Q[a]);
  const vn = solve(A, rhs);
  const vb = vn.map((x, k) => 0.5 * (x + v[k]));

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

// Chart Jacobian (2×5) of a point rigidly attached to the gimbal (deck = null) or to a deck.
// local = [along, across] in metres, in that body's own frame.
export function bodyPointJacobian(m, local, deck = null) {
  const { p, q } = m;
  const th = q[2];
  if (deck === null) {
    const c = Math.cos(th), s = Math.sin(th);
    const r = [local[0] * c - local[1] * s, local[0] * s + local[1] * c];
    return { point: [q[0] + r[0], q[1] + r[1]], J: [[1, 0], [0, 1], [-r[1], r[0]], [0, 0], [0, 0]] };
  }
  const sg = deck === 0 ? 1 : -1, beta = th + q[3 + deck];
  const ct = Math.cos(th), st = Math.sin(th), cb = Math.cos(beta), sb = Math.sin(beta);
  const hinge = [sg * p.hinge * ct, sg * p.hinge * st];
  const along = sg * local[0], across = local[1];
  const d = [along * cb - across * sb, along * sb + across * cb];
  const point = [q[0] + hinge[0] + d[0], q[1] + hinge[1] + d[1]];
  const J = [[1, 0], [0, 1], [-(hinge[1] + d[1]), hinge[0] + d[0]], [0, 0], [0, 0]];
  J[3 + deck] = [-d[1], d[0]];
  return { point, J };
}

// Inelastic contact impulse that removes the approach velocity of a body point along the
// chart direction m̂ (pointing away from the obstacle). Returns the kinetic energy removed.
export function blockImpulse(m, J, mhat) {
  const M = massMatrix(m.p), v = m.v;
  const g = J.map(([a, b]) => a * mhat[0] + b * mhat[1]);   // generalized direction (5)
  const approach = g.reduce((s, x, k) => s + x * v[k], 0);
  if (approach >= 0) return 0;
  const Minvg = solve(M, g);
  const denom = g.reduce((s, x, k) => s + x * Minvg[k], 0);
  if (denom <= 1e-12) return 0;
  const lambda = -approach / denom;
  const ke = (vv) => 0.5 * vv.reduce((s, x, a) => s + x * M[a].reduce((t, y, b) => t + y * vv[b], 0), 0);
  const before = ke(v);
  for (let k = 0; k < 5; k++) v[k] += Minvg[k] * lambda;
  return before - ke(v);
}

// Inelastic constraint impulse along a generalised direction g (5-vector): removes the
// velocity component g·v (both signs unless approachOnly). Returns kinetic energy removed.
export function generalizedImpulse(m, g, approachOnly = false) {
  const M = massMatrix(m.p), v = m.v;
  const rate = g.reduce((s, x, k) => s + x * v[k], 0);
  if (approachOnly ? rate >= 0 : Math.abs(rate) < 1e-15) return 0;
  const Minvg = solve(M, g);
  const denom = g.reduce((s, x, k) => s + x * Minvg[k], 0);
  if (denom <= 1e-12) return 0;
  const lambda = -rate / denom;
  const ke = (vv) => 0.5 * vv.reduce((s, x, a) => s + x * M[a].reduce((t, y, b) => t + y * vv[b], 0), 0);
  const before = ke(v);
  for (let k = 0; k < 5; k++) v[k] += Minvg[k] * lambda;
  return before - ke(v);
}
