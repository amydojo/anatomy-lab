// HOVER BONE / ATLAS — terrain intelligence.
// Computational geometry of anatomy measured relative to the instrument's footprint.
// Everything here is world-design information: where to spawn, which scales are worth
// riding. None of it is ever fed to the rider as steering, propulsion or escape.
import { rotationToUp } from './territory.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';

export const FOOTPRINT = 0.0742;            // au, the accepted vehicle footprint (tip to tip)
export const HALF = FOOTPRINT / 2;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const deg = (r) => (r * 180) / Math.PI;

// Area-weighted vertex normals (local or canonical, whatever the part is in).
export function vertexNormals(p) {
  const P = p.positions, I = p.indices, N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const n = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]);
    for (const v of [a, b, c]) { N[v] += n[0]; N[v + 1] += n[1]; N[v + 2] += n[2]; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}

// Deterministic vertex subsample (every k-th vertex).
function sampleVertices(p, count) {
  const n = p.positions.length / 3, step = Math.max(1, Math.floor(n / count)), out = [];
  for (let i = 0; i < n; i += step) out.push(i);
  return out;
}

// Ilium layout: the iliac fossa — the largest coherent concave surface of the hip bone —
// faces +y; origin at the fossa; the superior direction becomes +z (forward on screen).
export function orientIlium(pelvis) {
  const P = pelvis.positions, N = vertexNormals(pelvis), ids = sampleVertices(pelvis, 9000);
  const r = 0.07, cell = r, grid = new Map(), key = (x, y, z) => `${x},${y},${z}`;
  for (const i of ids) { const k = key(Math.floor(P[3 * i] / cell), Math.floor(P[3 * i + 1] / cell), Math.floor(P[3 * i + 2] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  let best = null;
  for (const i of ids) {
    const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]], n = [N[3 * i], N[3 * i + 1], N[3 * i + 2]];
    const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell), cz = Math.floor(p[2] / cell);
    let up = 0, count = 0, coherent = 0; const mean = [0, 0, 0];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get(key(cx + dx, cy + dy, cz + dz)) || []) {
      const q = [P[3 * j], P[3 * j + 1], P[3 * j + 2]], d = sub(q, p), dl = Math.hypot(...d);
      if (dl > r || dl < 1e-9) continue;
      const nj = [N[3 * j], N[3 * j + 1], N[3 * j + 2]];
      if (dot(nj, n) < 0.5) continue;          // same face of the thin wing only
      coherent++; up += dot(d, n) / (dl * dl); count++; mean[0] += nj[0]; mean[1] += nj[1]; mean[2] += nj[2];
    }
    if (count < 30) continue;
    const score = (up / count) * Math.min(1, coherent / 150);   // concavity × coherent extent
    if (!best || score > best.score) best = { score, i, p, n: unit(mean) };
  }
  // superior: away from the hip socket (acetabulum is the inferior end of the ilium);
  // approximated by the bone's long vertical extent in Denver canonical space (+y superior).
  const R = rotationToUp(best.n, [0, 1, 0]);
  return { R, o: best.p, fossa: best };
}

// Footprint probe: the surface under the vehicle at one place, in world units.
// Rays come down the local normal from above a ring at radius r and r/2; heights over the
// tangent plane give a quadratic fit (principal curvatures), support continuity and the
// largest normal change; a ray up the normal gives clearance under overhangs.
export function probe(world, hit, r = HALF, ring = 12) {
  const n = unit(hit.normal), t1 = unit(Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0])), t2 = cross(n, t1);
  const rows = [], rhs = [];
  let supported = 0, total = 0, maxTurn = 0;
  for (const rr of [r, r / 2]) for (let k = 0; k < ring; k++) {
    const a = (k / ring) * Math.PI * 2, x = rr * Math.cos(a), y = rr * Math.sin(a);
    const above = add(add(hit.point, add(mul(t1, x), mul(t2, y))), mul(n, rr));
    const h = world.ray(above, mul(n, -1), 3 * rr);
    total++;
    if (!h || h.id !== hit.id || dot(h.normal, n) < 0.2) continue;
    supported++;
    maxTurn = Math.max(maxTurn, Math.acos(Math.max(-1, Math.min(1, dot(h.normal, n)))));
    const d = sub(h.point, hit.point), u = dot(d, t1), v = dot(d, t2), z = dot(d, n);
    rows.push([u * u / 2, u * v, v * v / 2]); rhs.push(z);
  }
  let k1 = NaN, k2 = NaN;
  if (rows.length >= 6) {
    // least squares for [a, b, c] in z = a u²/2 + b u v + c v²/2
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], y = [0, 0, 0];
    rows.forEach((row, i) => { for (let p = 0; p < 3; p++) { y[p] += row[p] * rhs[i]; for (let q = 0; q < 3; q++) M[p][q] += row[p] * row[q]; } });
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M);
    if (Math.abs(D) > 1e-30) {
      const sol = [0, 1, 2].map((c) => det(M.map((row, i) => row.map((v, j) => (j === c ? y[i] : v)))) / D);
      const [a, b, c] = sol, tr = (a + c) / 2, dd = Math.sqrt(Math.max(0, ((a - c) / 2) ** 2 + b * b));
      k1 = tr + dd; k2 = tr - dd;    // > 0 curves toward the normal (concave), < 0 away (convex)
    }
  }
  const up = world.ray(add(hit.point, mul(n, 0.002)), n, 0.25);
  const kind = !Number.isFinite(k1) ? 'unknown' : Math.abs(k1) * HALF < 0.05 && Math.abs(k2) * HALF < 0.05 ? 'flat' : k1 > 0 && k2 > 0 ? 'concave' : k1 < 0 && k2 < 0 ? 'convex' : 'saddle';
  return { k1, k2, kL: Math.max(Math.abs(k1), Math.abs(k2)) * HALF, kind, support: supported / total, maxTurnDeg: deg(maxTurn), clearance: up ? up.distance + 0.002 : Infinity };
}

// Validated spawn: the accepted rider is created there and held still for 24 ticks; it must
// lay without a single rejection, with both contacts supported and nothing intruding.
export function validateSpawn(T, spawn) {
  try {
    const r = createRider({ world: T.world, surface: T.surface, spawn });
    for (let k = 0; k < 24; k++) r.step([{ engaged: false }, { engaged: false }], STEP);
    const regions = r.regions();
    const ok = r.stats.rejected === 0 && r.stats.held === 0 && r.intrusion() <= 0 && regions.every((x) => x.supported);
    return { ok, rejected: r.stats.rejected, intrusion: r.intrusion(), supported: regions.filter((x) => x.supported).length };
  } catch (e) { return { ok: false, error: e.message }; }
}

// Surface hit at a local vertex, in world units at the territory's scale.
function hitAt(T, part, i, N) {
  const s = T.scale, P = part.positions, p = [P[3 * i] * s, P[3 * i + 1] * s, P[3 * i + 2] * s], n = [N[3 * i], N[3 * i + 1], N[3 * i + 2]];
  const h = T.world.ray(add(p, mul(n, 0.01)), mul(n, -1), 0.03);
  return h && h.id === part.id ? h : null;
}

const forwardOf = (n, ref = [0, 0, 1]) => { const f = sub(ref, mul(n, dot(ref, n))); return Math.hypot(...f) > 1e-6 ? unit(f) : unit(cross(n, [1, 0, 0])); };

// Survey a territory at its current scale: sampled footprint probes and their statistics.
export function survey(T, count = 600) {
  const part = T.parts.find((p) => p.id === T.def.part), N = vertexNormals(part), out = [];
  for (const i of sampleVertices(part, count)) {
    const h = hitAt(T, part, i, N); if (!h) continue;
    const pr = probe(T.world, h);
    out.push({ i, point: h.point, normal: h.normal, ...pr, rideable: pr.support >= 0.95 && pr.maxTurnDeg < 55 && pr.clearance > 0.03 });
  }
  const r = out.filter((x) => x.rideable), q = (a, f) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(f * (s.length - 1))] : NaN; };
  const kinds = {}; for (const x of r) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  return { samples: out, stats: { probes: out.length, rideableFraction: r.length / Math.max(1, out.length), kL50: q(r.map((x) => x.kL), 0.5), kL90: q(r.map((x) => x.kL), 0.9), kinds } };
}

// Named spawns derived from the anatomy, each validated at the current scale.
export function namedSpawns(T, sv = survey(T)) {
  const rideable = sv.samples.filter((x) => x.rideable);
  const pick = (name, score, ref) => {
    const ranked = [...rideable].sort((a, b) => score(b) - score(a));
    for (const c of ranked.slice(0, 24)) {
      const spawn = { id: T.def.part, point: c.point, normal: c.normal, forward: forwardOf(c.normal, ref), name };
      const v = validateSpawn(T, spawn);
      if (v.ok) return { name, spawn, probe: { kind: c.kind, kL: c.kL, support: c.support, maxTurnDeg: c.maxTurnDeg, clearance: c.clearance } };
    }
    return null;
  };
  const list = [];
  if (T.id === 'femur') {
    // REINCARNATION's accepted spawn, found on the unscaled femur and carried to this scale.
    const s1 = T.femoral(T.parts, T.base, T.surface, T.marrowSpawn);
    let s = s1;
    if (T.scale !== 1 && s1) { const p = mul(s1.point, T.scale), h = T.world.ray(add(p, mul(s1.normal, 0.01)), mul(s1.normal, -1), 0.03); s = h ? { id: h.id, point: h.point, normal: h.normal, forward: forwardOf(h.normal, s1.forward), source: s1.source } : null; }
    if (s && validateSpawn(T, s).ok) list.push({ name: 'ANTERIOR CREST', spawn: { ...s, name: 'ANTERIOR CREST' }, accepted: T.scale === 1 });
    list.push(pick('LINEA ASPERA', (x) => -x.point[1] - Math.abs(x.point[2]) * 0.2, [0, 0, 1]));
    list.push(pick('GREATER TROCHANTER', (x) => x.point[2] - Math.abs(x.point[1]) * 0.1, [0, 0, 1]));
  } else if (T.id === 'cranium') {
    const face = T.faceSign || 1;
    list.push(pick('VERTEX', (x) => x.point[1], [0, 0, face]));
    list.push(pick('FRONTAL', (x) => x.point[1] * 0.5 + x.point[2] * face, [0, 1, 0]));
    list.push(pick('PARIETAL', (x) => x.point[1] * 0.5 + Math.abs(x.point[0]), [0, 0, face]));
    list.push(pick('OCCIPITAL', (x) => x.point[1] * 0.3 - x.point[2] * face, [0, 1, 0]));
  } else if (T.id === 'ilium') {
    list.push(pick('FOSSA', (x) => (x.kind === 'concave' ? 1 : 0) - Math.hypot(x.point[0], x.point[2]) * 2, [0, 0, 1]));
    list.push(pick('ILIAC CREST', (x) => x.point[2] + x.point[1] * 0.5, [1, 0, 0]));
    list.push(pick('GLUTEAL WING', (x) => -x.normal[1] + 0.3 * x.point[2], [0, 0, 1]));
  }
  return list.filter(Boolean);
}
