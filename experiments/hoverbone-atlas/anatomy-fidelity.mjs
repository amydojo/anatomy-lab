// node experiments/hoverbone-atlas/anatomy-fidelity.mjs [dir] [files…] — fidelity of rendering derivatives
// against the authoritative cranium: two-sided surface deviation, shading-normal error, silhouette,
// and the visible error at recorded caster contacts and trails. Read-only measurement.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { envNode } from './evidence.mjs';
import { loadTerritory } from './territory.mjs';
import { vertexNormals } from './terrain-intel.mjs';
import { decodeDerivative, verifyDerivative, RENDER_LIFT_LOCAL } from './anatomy-lod.mjs';

const MM_PER_AU = 200;            // territory local au → source millimetres (0.005 au per mm)
const TRAIL_LIFT = 0.0007;         // world au: ribbon lift above the contact (drawing.mjs)
const RING_LIFT = 0.0008;          // world au: contact ring lift (app.mjs)
const PX_PER_WORLD_AU = 26.8 * 120; // CINEMA on a 390 pt portrait screen: median zoom 26.8 × (390 / 3.25)

// ---------- exact closest point on a mesh via a uniform grid ----------
function closestOnTriangle(p, a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]], d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
  const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return [0, 1 - w, w]; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return [1 - v - w, v, w];
}
export function meshQuery(P, I, h = 0.006) {
  const cells = new Map(), key = (x, y, z) => (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
  const cell = (v) => Math.floor(v / h);
  for (let t = 0; t < I.length / 3; t++) {
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k++) { const v = I[t * 3 + k] * 3; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[v + a]); hi[a] = Math.max(hi[a], P[v + a]); } }
    for (let x = cell(lo[0]); x <= cell(hi[0]); x++) for (let y = cell(lo[1]); y <= cell(hi[1]); y++) for (let z = cell(lo[2]); z <= cell(hi[2]); z++) {
      const k = key(x, y, z); let list = cells.get(k); if (!list) cells.set(k, (list = [])); list.push(t);
    }
  }
  const vert = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  return function closest(p, maxR = 10) {
    const cx = cell(p[0]), cy = cell(p[1]), cz = cell(p[2]); let best = null, seen = new Set();
    for (let r = 0; r <= maxR; r++) {
      for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (let z = cz - r; z <= cz + r; z++) {
        if (Math.max(Math.abs(x - cx), Math.abs(y - cy), Math.abs(z - cz)) !== r) continue;
        const list = cells.get(key(x, y, z)); if (!list) continue;
        for (const t of list) {
          if (seen.has(t)) continue; seen.add(t);
          const a = vert(I[t * 3]), b = vert(I[t * 3 + 1]), c = vert(I[t * 3 + 2]), w = closestOnTriangle(p, a, b, c);
          const q = [a[0] * w[0] + b[0] * w[1] + c[0] * w[2], a[1] * w[0] + b[1] * w[1] + c[1] * w[2], a[2] * w[0] + b[2] * w[1] + c[2] * w[2]];
          const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
          if (!best || d < best.d) best = { d, t, w, q };
        }
      }
      if (best && best.d <= r * h) break;
    }
    return best;
  };
}

// Area-weighted surface samples with barycentrics (seeded).
function samples(P, I, n, seed = 7) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const T = I.length / 3, cum = new Float64Array(T); let acc = 0;
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    acc += 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); cum[t] = acc;
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = rnd() * acc; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    const w = [1 - r1 - r2, r1, r2], t = lo, p = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const v = I[t * 3 + k] * 3; p[0] += P[v] * w[k]; p[1] += P[v + 1] * w[k]; p[2] += P[v + 2] * w[k]; }
    out.push({ p, t, w });
  }
  return out;
}
const interp = (N, I, t, w) => { const n = [0, 0, 0]; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k] * 3; n[0] += N[v] * w[k]; n[1] += N[v + 1] * w[k]; n[2] += N[v + 2] * w[k]; } const l = Math.hypot(...n) || 1; return n.map((x) => x / l); };
const stats = (a) => { const s = Float64Array.from(a).sort(); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; return { mean: s.reduce((x, y) => x + y, 0) / s.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: s[s.length - 1] }; };

// ---------- silhouettes (orthographic masks) ----------
function viewDirs() { const d = []; for (const v of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) d.push(v); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) d.push([x, y, z].map((c) => c / Math.sqrt(3))); return d; }
function mask(P, I, dir, frame, S) {
  const up0 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const r = [up0[1] * dir[2] - up0[2] * dir[1], up0[2] * dir[0] - up0[0] * dir[2], up0[0] * dir[1] - up0[1] * dir[0]], rl = Math.hypot(...r); for (let k = 0; k < 3; k++) r[k] /= rl;
  const u = [dir[1] * r[2] - dir[2] * r[1], dir[2] * r[0] - dir[0] * r[2], dir[0] * r[1] - dir[1] * r[0]];
  const m = new Uint8Array(S * S), V = P.length / 3, X = new Float32Array(V), Y = new Float32Array(V);
  for (let i = 0; i < V; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; X[i] = ((x * r[0] + y * r[1] + z * r[2]) / frame + 0.5) * S; Y[i] = ((x * u[0] + y * u[1] + z * u[2]) / frame + 0.5) * S; }
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const x0 = Math.max(0, Math.floor(Math.min(X[a], X[b], X[c]))), x1 = Math.min(S - 1, Math.ceil(Math.max(X[a], X[b], X[c])));
    const y0 = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[c]))), y1 = Math.min(S - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
    const area = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(area) < 1e-12) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = (X[b] - px) * (Y[c] - py) - (X[c] - px) * (Y[b] - py), w1 = (X[c] - px) * (Y[a] - py) - (X[a] - px) * (Y[c] - py), w2 = (X[a] - px) * (Y[b] - py) - (X[b] - px) * (Y[a] - py);
      if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) m[y * S + x] = 1;
    }
  }
  return m;
}
function silhouette(A, B, S = 768) {
  const frame = 1.25; const out = []; let xor = 0, union = 0, perim = 0;
  for (const dir of viewDirs()) {
    const ma = mask(A.P, A.I, dir, frame, S), mb = mask(B.P, B.I, dir, frame, S);
    let x = 0, u = 0, e = 0;
    for (let i = 0; i < S * S; i++) { if (ma[i] !== mb[i]) x++; if (ma[i] || mb[i]) u++; if (ma[i] && (i % S === 0 || !ma[i - 1] || !ma[i + 1] || i < S || !ma[i - S] || !ma[i + S])) e++; }
    xor += x; union += u; perim += e; out.push(x);
  }
  const pxMm = (frame / S) * MM_PER_AU;   // one pixel in source mm
  return { xorShare: xor / union, meanBoundaryShiftMm: (xor / perim) * pxMm, pixelMm: pxMm, views: out.length };
}

export async function fidelity(files, { n = 60000 } = {}) {
  const t = await loadTerritory('cranium', envNode()), part = t.parts[0];
  const A = { P: part.positions, I: part.indices, N: vertexNormals(part) };
  const qA = meshQuery(A.P, A.I, 0.004);
  const fx = JSON.parse(readFileSync(new URL('./evidence/cranium-contacts-fixture.json', import.meta.url), 'utf8'));
  // Sanity: recorded contacts sit on the authoritative surface.
  const onA = [];
  for (const ride of fx.rides) for (const c of ride.contacts) for (let i = 0; i < c.x.length; i += 25) { const q = qA([c.x[i] / ride.scale, c.y[i] / ride.scale, c.z[i] / ride.scale]); onA.push(q.d * ride.scale); }
  const sA = samples(A.P, A.I, n, 7);
  const report = { generated: new Date().toISOString(), authoritative: { triangles: A.I.length / 3, vertices: A.P.length / 3 }, contactsOnAuthoritativeWorldAu: stats(onA), units: { deviation: 'mm of the source anatomy (1 local au = 200 mm)', contact: 'world au at the ride scale and px at CINEMA zoom on a 390 pt portrait screen' }, derivatives: [] };
  for (const file of files) {
    const d = decodeDerivative(readFileSync(file)), v = verifyDerivative(d.header, t);
    const B = { P: d.positions, I: d.indices, N: d.normals, Nr: vertexNormals({ positions: d.positions, indices: d.indices }) };
    const qB = meshQuery(B.P, B.I, 0.006), sB = samples(B.P, B.I, Math.floor(n / 2), 11);
    const ab = [], nT = [], nR = [];
    for (const s of sA) { const q = qB(s.p); ab.push(q.d * MM_PER_AU); const na = interp(A.N, A.I, s.t, s.w), nt = interp(B.N, B.I, q.t, q.w), nr = interp(B.Nr, B.I, q.t, q.w); nT.push(Math.acos(Math.min(1, na[0] * nt[0] + na[1] * nt[1] + na[2] * nt[2])) * 180 / Math.PI); nR.push(Math.acos(Math.min(1, na[0] * nr[0] + na[1] * nr[1] + na[2] * nr[2])) * 180 / Math.PI); }
    const ba = sB.map((s) => qA(s.p).d * MM_PER_AU);
    // Recorded contacts: where the rendered surface sits relative to the true contact, along its normal.
    const contact = [], hidden = { trail: 0, ring: 0, trailLifted: 0, ringLifted: 0, n: 0 }, extra = RENDER_LIFT_LOCAL[d.header.quality] || 0;
    for (const ride of fx.rides) for (const c of ride.contacts) for (let i = 0; i < c.x.length; i++) {
      const p = [c.x[i] / ride.scale, c.y[i] / ride.scale, c.z[i] / ride.scale], nn = [c.nx[i], c.ny[i], c.nz[i]], q = qB(p);
      const off = ((q.q[0] - p[0]) * nn[0] + (q.q[1] - p[1]) * nn[1] + (q.q[2] - p[2]) * nn[2]) * ride.scale;   // world au, + = rendered bone above the true surface
      contact.push(off); hidden.n++; if (off > TRAIL_LIFT) hidden.trail++; if (off > RING_LIFT) hidden.ring++;
      if (off > TRAIL_LIFT + extra * ride.scale) hidden.trailLifted++; if (off > RING_LIFT + extra * ride.scale) hidden.ringLifted++;   // with the render-only lift the app applies
    }
    const absPx = contact.map((x) => Math.abs(x) * PX_PER_WORLD_AU);
    report.derivatives.push({
      file: file.split('/').pop(), quality: d.header.quality, verified: v.ok, method: d.header.generator.method, normals: d.header.generator.normals.split(':')[0], triangles: d.header.triangles, vertices: d.header.vertices, bytes: readFileSync(file).length,
      deviationMm: { derivativeFromSource: stats(ab), sourceFromDerivative: stats(ba), hausdorff: Math.max(stats(ab).max, stats(ba).max) },
      normalErrorDeg: { transferred: stats(nT), recomputed: stats(nR) },
      silhouette: silhouette(A, B),
      contacts: { offsetWorldAu: stats(contact.map(Math.abs)), signedMeanWorldAu: contact.reduce((x, y) => x + y, 0) / contact.length, offsetPx: stats(absPx), trailHiddenShare: hidden.trail / hidden.n, ringHiddenShare: hidden.ring / hidden.n, renderLiftLocalAu: extra, trailHiddenShareLifted: hidden.trailLifted / hidden.n, ringHiddenShareLifted: hidden.ringLifted / hidden.n, points: hidden.n },
    });
    const r = report.derivatives.at(-1);
    console.log(`${r.file.padEnd(36)} dev mean ${r.deviationMm.derivativeFromSource.mean.toFixed(3)} p95 ${r.deviationMm.derivativeFromSource.p95.toFixed(3)} max ${r.deviationMm.hausdorff.toFixed(2)} mm · normal transferred mean ${r.normalErrorDeg.transferred.mean.toFixed(1)}° p95 ${r.normalErrorDeg.transferred.p95.toFixed(1)}° / recomputed ${r.normalErrorDeg.recomputed.mean.toFixed(1)}° p95 ${r.normalErrorDeg.recomputed.p95.toFixed(1)}° · silhouette ${r.silhouette.meanBoundaryShiftMm.toFixed(3)} mm (${(r.silhouette.xorShare * 100).toFixed(2)}%) · contact p95 ${r.contacts.offsetPx.p95.toFixed(2)} px max ${r.contacts.offsetPx.max.toFixed(1)} px · trail hidden ${(r.contacts.trailHiddenShare * 100).toFixed(2)}% → ${(r.contacts.trailHiddenShareLifted * 100).toFixed(2)}% with render lift`);
  }
  return report;
}

if (process.argv[1] && process.argv[1].endsWith('anatomy-fidelity.mjs')) {
  const dir = process.argv[2] || new URL('./anatomy/', import.meta.url).pathname;
  const files = process.argv.length > 3 ? process.argv.slice(3).map((f) => dir + f) : readdirSync(dir).filter((f) => f.endsWith('.atld')).sort().map((f) => dir + f);
  const r = await fidelity(files);
  console.log('recorded contacts on the authoritative surface (world au):', JSON.stringify(Object.fromEntries(Object.entries(r.contactsOnAuthoritativeWorldAu).map(([k, v]) => [k, +v.toFixed(5)]))));
  if (process.argv.includes('--write') || process.argv.length <= 3) writeFileSync(new URL('./evidence/anatomy-fidelity.json', import.meta.url), JSON.stringify(r, null, 1));
}
