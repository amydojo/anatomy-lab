/* HOVER BONE / CYBERNETIC REGULATION — shared offline laboratory core.
 *
 * Offline only. Nothing here is loaded by the runtime. It reuses, unchanged:
 *   - the shipped surface solver assets/atlas/marrow-surface.js (byte-identical to b4d0473),
 *     compiled in memory with observational and test-seed patches only (checked anchors);
 *   - the KINESIS configuration oracle experiments/hairpin/vector/velocity/kinesis-oracle.mjs
 *     (precise mode) with the same three open-topology relaxations used by the preserved
 *     configuration-recovery and directional-recapture harnesses;
 *   - the full-mesh crossing audit experiments/hairpin/vector/velocity/flow-intersection.mjs;
 *   - the KINETIC presentation articulation and the VECTOR 005 vehicle asset.
 * The domain, containment and prefix-certification logic is carried over from
 * scripts/qualify_directional_recapture.mjs (research/marrow-gyroscope-002 @ f7c5fbd).
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import "../../assets/atlas/marrow-surface.js";
import "../../assets/atlas/marrow-board.js";
import { createKinetic } from "../../experiments/hairpin/vector/kinetic/kinetic-motion.mjs";
import { createIntersectionAudit } from "../../experiments/hairpin/vector/velocity/flow-intersection.mjs";
import "../../assets/atlas/marrow-ride.js";
import "../../assets/atlas/marrow.js";
import "../../assets/atlas/vhf-source.js";

export const STEP = 1 / 120;
export const add = (a, b) => a.map((x, i) => x + b[i]),
  sub = (a, b) => a.map((x, i) => x - b[i]),
  mul = (a, s) => a.map((x) => x * s),
  dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0),
  len = (a) => Math.hypot(...a),
  unit = (a, f = [0, 1, 0]) => (len(a) > 1e-12 ? mul(a, 1 / len(a)) : f.slice()),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  plane = (v, n) => sub(v, mul(n, dot(v, n))),
  tangent = (n, f) => {
    let a = plane(f, n);
    if (len(a) < 1e-6) a = plane(Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1], n);
    return unit(a);
  },
  rotate = (a, n, t) =>
    add(add(mul(a, Math.cos(t)), mul(cross(n, a), Math.sin(t))), mul(n, dot(a, n) * (1 - Math.cos(t)))),
  angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))),
  signedAngle = (a, b, n) => Math.atan2(dot(cross(a, b), n), dot(a, b)),
  sha = (b) => createHash("sha256").update(b).digest("hex");

const EPS = 1e-8;
const overlap = (a, b) => a.lo.every((v, k) => v <= b.hi[k] + EPS && a.hi[k] >= b.lo[k] - EPS);
function checked(src, a, b) {
  const count = src.split(a).length - 1;
  if (count !== 1) throw Error(`anchor count ${count}: ${a.slice(0, 60)}`);
  return src.replace(a, b);
}

export const PROVENANCE = {
  solver: "assets/atlas/marrow-surface.js",
  solverSha256: "80476c4d30013158aec3df45494ba60713f5ba3818ba30c54681bb96a622e1ab",
  solverBlobAtB4d0473: "04aa02ace6cc753220e139a8bffb12804ab1f8b3",
  oracle: "experiments/hairpin/vector/velocity/kinesis-oracle.mjs",
  oracleBlobAtB4d0473: "64209d490cc83c93dcecef557080fcc3a4d66c7a",
  vehicle: "experiments/hairpin/vector/velocity/generated/VECTOR-005-VELOCITY-20000.glb",
  vehicleSha256: "e64ef983520090af7b07b2e3f67e6fc365a615b17d5ba457faf2039f3920fb66",
  manifestSha256: "2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7",
  triangles: 965172,
  vehicleTriangles: 19986,
};

// ---------- anatomy and vehicle (same loading and integrity checks as the preserved harnesses)
const root = "assets/atlas/vhf/axis/v1/",
  rawManifest = fs.readFileSync(root + "manifest.json"),
  V = globalThis.BodyVHF;
if (sha(rawManifest) !== PROVENANCE.manifestSha256) throw Error("manifest drift");
export const parts = JSON.parse(rawManifest)
  .structures.filter((s) => V.axisIncludes(s, 3))
  .map((s) => {
    const b = fs.readFileSync(root + s.file);
    if (sha(b) !== s.sha256 || b.length !== s.bytes) throw Error("asset drift");
    return V.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), { structures: [{ ...s, tissue: "Bone" }] }, true, true)[0];
  });
if (parts.reduce((a, p) => a + p.indices.length / 3, 0) !== PROVENANCE.triangles) throw Error("triangle count");
export const M = globalThis.BodyMarrow,
  BAPI = globalThis.BodyMarrowBoard,
  world = M.collision(parts, null, true);

function vehicle(buffer) {
  const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    d = new DataView(bytes),
    l = d.getUint32(12, true),
    j = JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + l))),
    start = 28 + l;
  if (d.getUint32(0, true) !== 0x46546c67 || d.getUint32(4, true) !== 2 || d.getUint32(24 + l, true) !== 0x004e4942)
    throw Error("GLB contract");
  function access(i) {
    const a = j.accessors[i],
      v = j.bufferViews[a.bufferView],
      n = a.type === "VEC3" ? 3 : 1,
      read = a.componentType === 5126 ? "getFloat32" : a.componentType === 5123 ? "getUint16" : a.componentType === 5125 ? "getUint32" : "getUint8",
      w = a.componentType === 5123 ? 2 : a.componentType === 5121 ? 1 : 4,
      stride = v.byteStride || n * w,
      arr = a.componentType === 5126 ? new Float32Array(a.count * n) : new Uint32Array(a.count * n);
    for (let q = 0; q < a.count; q++)
      for (let k = 0; k < n; k++) arr[q * n + k] = d[read](start + (v.byteOffset || 0) + (a.byteOffset || 0) + q * stride + k * w, true);
    return arr;
  }
  const out = [];
  for (const node of j.nodes)
    for (const [k, p] of j.meshes[node.mesh].primitives.entries())
      out.push({ id: node.name + "_" + k, assembly: node.extras.assembly, positions: access(p.attributes.POSITION), indices: access(p.indices) });
  if (out.length !== 5 || out.reduce((n, p) => n + p.indices.length / 3, 0) !== PROVENANCE.vehicleTriangles) throw Error("VECTOR geometry");
  return out;
}
const asset = fs.readFileSync(PROVENANCE.vehicle);
if (sha(asset) !== PROVENANCE.vehicleSha256) throw Error("vehicle drift");
export const board = vehicle(asset);
const radius = board.reduce((m, p) => {
  for (let i = 0; i < p.positions.length; i += 3) m = Math.max(m, Math.hypot(p.positions[i], p.positions[i + 1], p.positions[i + 2]));
  return m;
}, 0);

// ---------- KINESIS oracle: precise mode, open-topology relaxations identical to the preserved harnesses
let ksource = fs.readFileSync(PROVENANCE.oracle, "utf8").replace(/export function /g, "function ");
ksource = checked(ksource, "if(!topology.closed)return result(false,'source-topology-unqualified');if(local.some(p=>!p.topology.closed))return result(false,'vehicle-topology-unqualified');", "");
ksource = checked(ksource, "if(!hit){if(!outside(root,c))return result(false,'inside-or-ambiguous');continue;}", "if(!hit)continue;");
ksource = checked(ksource, "for(const point of topology.components){", "for(const point of []){");
const api = new Function(ksource + ";return {createConfigurationOracle,solidTopology,rayTri,tri};")();

// ---------- conditional containment (first pose of a certified sequence), as preserved harness
const dirs = [[0.376, 0.831, 0.409], [-0.643, 0.281, 0.713], [0.763, -0.517, 0.386]].map((d) => unit(d));
const applyT = (q, v) => add(q.t, [0, 1, 2].map((k) => q.r[k] * v[0] + q.r[k + 3] * v[1] + q.r[k + 6] * v[2]));
const inverseT = (q, v) => [0, 3, 6].map((k) => dot(sub(v, q.t), q.r.slice(k, k + 3)));
export function _pointOutsideReference(part, p) {
  return pointOutside(part, p);
}
function pointOutside(part, p) {
  const lo = part.min || part.localMin,
    hi = part.max || part.localMax;
  if (lo && hi && p.some((x, k) => x < lo[k] - 1e-8 || x > hi[k] + 1e-8)) return true;
  for (const d of dirs) {
    let count = 0;
    for (let i = 0; i < part.indices.length / 3; i++) {
      const h = api.rayTri(p, d, api.tri(part, i));
      if (h?.ambiguous) return false;
      if (h) count++;
    }
    if (count % 2) return false;
  }
  return true;
}
const vehicleTopologies = board.map((p) => {
  const t = api.solidTopology(p),
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], p.positions[i]);
    hi[i % 3] = Math.max(hi[i % 3], p.positions[i]);
  }
  p.localMin = lo;
  p.localMax = hi;
  return t;
});
const anatomyTopologies = parts.map((p) => api.solidTopology(p));

// Exact reference containment (as preserved harness): brute-force parity over every triangle.
export function containmentReference(pose) {
  const evidence = { closed: anatomyTopologies.every((x) => x.closed) && vehicleTopologies.every((x) => x.closed), outside: true, tests: 0 };
  if (!evidence.closed) evidence.outside = false;
  for (const [i, b] of board.entries()) {
    const T = BAPI.transform(b.id, pose);
    for (const v of vehicleTopologies[i].components)
      for (const a of parts) {
        evidence.tests++;
        if (!pointOutside(a, applyT(T, v))) evidence.outside = false;
      }
    for (const top of anatomyTopologies)
      for (const v of top.components) {
        evidence.tests++;
        if (!pointOutside(b, inverseT(T, v))) evidence.outside = false;
      }
  }
  return evidence;
}

// Same predicate, same rays, same floating-point arithmetic order as the oracle's rayTri, with
// triangles culled by an inflated bounding-volume hierarchy. Culling only skips triangles whose
// inflated box the ray cannot reach, so the parity and ambiguity results are identical; this is
// asserted against containmentReference on the seed pose (see lab report "containmentEquivalence").
function flatBVH(part) {
  const m = part.indices.length / 3,
    T = new Float64Array(m * 9),
    lo = new Float64Array(m * 3),
    hi = new Float64Array(m * 3),
    c = new Float64Array(m * 3);
  for (let i = 0; i < m; i++)
    for (let v = 0; v < 3; v++) {
      const o = part.indices[i * 3 + v] * 3;
      for (let k = 0; k < 3; k++) T[i * 9 + v * 3 + k] = part.positions[o + k];
    }
  for (let i = 0; i < m; i++)
    for (let k = 0; k < 3; k++) {
      const a = T[i * 9 + k], b = T[i * 9 + 3 + k], d = T[i * 9 + 6 + k];
      lo[i * 3 + k] = Math.min(a, b, d) - 1e-7;
      hi[i * 3 + k] = Math.max(a, b, d) + 1e-7;
      c[i * 3 + k] = (a + b + d) / 3;
    }
  const order = Uint32Array.from({ length: m }, (_, i) => i),
    nodes = [];
  function build(start, end) {
    const nlo = [Infinity, Infinity, Infinity], nhi = [-Infinity, -Infinity, -Infinity];
    for (let j = start; j < end; j++) {
      const i = order[j];
      for (let k = 0; k < 3; k++) {
        nlo[k] = Math.min(nlo[k], lo[i * 3 + k]);
        nhi[k] = Math.max(nhi[k], hi[i * 3 + k]);
      }
    }
    const node = { lo: nlo, hi: nhi, start, end, left: null, right: null };
    nodes.push(node);
    if (end - start > 8) {
      const ext = [0, 1, 2].map((k) => nhi[k] - nlo[k]),
        ax = ext.indexOf(Math.max(...ext)),
        sub = Array.from(order.subarray(start, end)).sort((x, y) => c[x * 3 + ax] - c[y * 3 + ax]);
      order.set(sub, start);
      const mid = (start + end) >> 1;
      node.left = build(start, mid);
      node.right = build(mid, end);
    }
    return node;
  }
  const root = build(0, m);
  return { T, order, root, min: part.min || part.localMin, max: part.max || part.localMax };
}
function rayBoxRay(o, d, b) {
  let a = 0, z = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-14) {
      if (o[k] < b.lo[k] - EPS || o[k] > b.hi[k] + EPS) return false;
      continue;
    }
    const x = (b.lo[k] - o[k]) / d[k], y = (b.hi[k] - o[k]) / d[k];
    a = Math.max(a, Math.min(x, y));
    z = Math.min(z, Math.max(x, y));
    if (a > z + 1e-12) return false;
  }
  return true;
}
// Arithmetic order mirrors kinesis-oracle.mjs rayTri (reduce-based dot from 0, same cross).
function rayTriFlat(o, d, T, i) {
  const b = i * 9,
    t00 = T[b], t01 = T[b + 1], t02 = T[b + 2],
    e0 = T[b + 3] - t00, e1 = T[b + 4] - t01, e2 = T[b + 5] - t02,
    f0 = T[b + 6] - t00, f1 = T[b + 7] - t01, f2 = T[b + 8] - t02,
    h0 = d[1] * f2 - d[2] * f1, h1 = d[2] * f0 - d[0] * f2, h2 = d[0] * f1 - d[1] * f0,
    det = 0 + e0 * h0 + e1 * h1 + e2 * h2;
  if (Math.abs(det) < 1e-13) return 0;
  const p0 = o[0] - t00, p1 = o[1] - t01, p2 = o[2] - t02,
    u = (0 + p0 * h0 + p1 * h1 + p2 * h2) / det;
  if (u < -1e-9 || u > 1 + 1e-9) return 0;
  const q0 = p1 * e2 - p2 * e1, q1 = p2 * e0 - p0 * e2, q2 = p0 * e1 - p1 * e0,
    v = (0 + d[0] * q0 + d[1] * q1 + d[2] * q2) / det;
  if (v < -1e-9 || u + v > 1 + 1e-9) return 0;
  const z = (0 + f0 * q0 + f1 * q1 + f2 * q2) / det;
  if (z <= EPS) return 0;
  return Math.min(u, v, 1 - u - v) < EPS ? 2 : 1;
}
const bvhCache = new Map();
const bvhOf = (part) => {
  if (!bvhCache.has(part)) bvhCache.set(part, flatBVH(part));
  return bvhCache.get(part);
};
export function _pointOutsideFast(part, p) {
  return pointOutsideFast(part, p);
}
function pointOutsideFast(part, p) {
  const lo = part.min || part.localMin,
    hi = part.max || part.localMax;
  if (lo && hi && p.some((x, k) => x < lo[k] - 1e-8 || x > hi[k] + 1e-8)) return true;
  const B = bvhOf(part);
  for (const d of dirs) {
    let count = 0;
    const stack = [B.root];
    while (stack.length) {
      const n = stack.pop();
      if (!rayBoxRay(p, d, n)) continue;
      if (n.left) {
        stack.push(n.left, n.right);
        continue;
      }
      for (let j = n.start; j < n.end; j++) {
        const h = rayTriFlat(p, d, B.T, B.order[j]);
        if (h === 2) return false;
        if (h) count++;
      }
    }
    if (count % 2) return false;
  }
  return true;
}
const containmentCache = new Map();
export const containmentStats = { calls: 0, cached: 0, ms: 0 };
export function containment(pose) {
  const key = JSON.stringify(board.map((p) => BAPI.transform(p.id, pose)));
  containmentStats.calls++;
  if (containmentCache.has(key)) {
    containmentStats.cached++;
    return containmentCache.get(key);
  }
  const t = performance.now();
  const evidence = { closed: anatomyTopologies.every((x) => x.closed) && vehicleTopologies.every((x) => x.closed), outside: true, tests: 0 };
  if (!evidence.closed) evidence.outside = false;
  for (const [i, b] of board.entries()) {
    const T = BAPI.transform(b.id, pose);
    for (const v of vehicleTopologies[i].components)
      for (const a of parts) {
        evidence.tests++;
        if (!pointOutsideFast(a, applyT(T, v))) evidence.outside = false;
      }
    for (const top of anatomyTopologies)
      for (const v of top.components) {
        evidence.tests++;
        if (!pointOutsideFast(b, inverseT(T, v))) evidence.outside = false;
      }
  }
  containmentStats.ms += performance.now() - t;
  containmentCache.set(key, evidence);
  return evidence;
}

// ---------- bounded local domain around a seed (extent .36), as preserved harness
export function localDomain(origin, extent = 0.36) {
  const lo = origin.map((x) => x - extent),
    hi = origin.map((x) => x + extent),
    inside = (pose) =>
      board.every((p) => {
        const q = BAPI.transform(p.id, pose);
        return q.t.every((v, k) => v - radius > lo[k] + 1e-6 && v + radius < hi[k] - 1e-6);
      });
  const cropped = parts.flatMap((p) => {
    if (!overlap({ lo, hi }, { lo: p.min, hi: p.max })) return [];
    const ids = [],
      v = p.positions;
    for (let i = 0; i < p.indices.length; i += 3) {
      const a = p.indices[i] * 3,
        b = p.indices[i + 1] * 3,
        c = p.indices[i + 2] * 3;
      let ok = true;
      for (let k = 0; k < 3; k++)
        if (Math.min(v[a + k], v[b + k], v[c + k]) > hi[k] + EPS || Math.max(v[a + k], v[b + k], v[c + k]) < lo[k] - EPS) {
          ok = false;
          break;
        }
      if (ok) ids.push(p.indices[i], p.indices[i + 1], p.indices[i + 2]);
    }
    return ids.length ? [{ ...p, indices: Uint32Array.from(ids) }] : [];
  });
  let offset = 0;
  const merged = {
    positions: Float32Array.from(cropped.flatMap((p) => Array.from(p.positions))),
    indices: Uint32Array.from(
      cropped.flatMap((p) => {
        const o = offset;
        offset += p.positions.length / 3;
        return Array.from(p.indices, (x) => x + o);
      }),
    ),
  };
  const oracle = api.createConfigurationOracle(merged, board, BAPI, { precise: true }),
    auditors = cropped.map((p) => ({ id: p.id, audit: createIntersectionAudit(p, board, BAPI) })),
    cost = { checks: 0, checkMs: 0, sweeps: 0, sweepMs: 0, audits: 0, auditMs: 0 };
  return {
    inside,
    cost,
    cropped: cropped.map((p) => ({ id: p.id, triangles: p.indices.length / 3 })),
    check(pose, depth = 16) {
      const t = performance.now();
      const r = inside(pose) ? oracle.pose(pose, depth, 0.00005) : { clear: false, reason: "outside-certified-crop" };
      cost.checks++;
      cost.checkMs += performance.now() - t;
      return r;
    },
    sweep(a, b) {
      const t = performance.now();
      const r = inside(a) && inside(b) ? oracle.sweep(a, b, { depth: 16, maxSub: 4 }) : { clear: false, reason: "outside-certified-crop" };
      cost.sweeps++;
      cost.sweepMs += performance.now() - t;
      return r;
    },
    detailed(pose) {
      if (!inside(pose)) return null;
      const t = performance.now();
      const sources = auditors.map((q) => ({ id: q.id, ...q.audit.measure(pose) }));
      cost.audits++;
      cost.auditMs += performance.now() - t;
      return {
        pairs: sources.reduce((n, r) => n + r.pairs, 0),
        ambiguous: sources.reduce((n, r) => n + r.nearCoplanar + r.boundaryCandidates, 0),
        sources: sources.filter((s) => s.pairs).map(({ id, pairs, assemblies }) => ({ id, pairs, assemblies })),
      };
    },
  };
}

// Geometric confidence of one static pose: the distinction the runtime cannot make.
export function classifyPose(domain, pose) {
  const k = domain.check(pose, 16);
  if (k.clear) return { geometry: "certified-clear", kinesis: k.reason };
  const m = domain.detailed(pose);
  if (!m) return { geometry: "outside-domain", kinesis: k.reason };
  if (m.pairs > 0) return { geometry: "confirmed-intersection", kinesis: k.reason, pairs: m.pairs, ambiguous: m.ambiguous, sources: m.sources };
  if (m.ambiguous > 0) return { geometry: "ambiguous", kinesis: k.reason, pairs: 0, ambiguous: m.ambiguous };
  return { geometry: "conservative-refusal", kinesis: k.reason, pairs: 0, ambiguous: 0 };
}

// Prefix certification of a pose sequence. A failed pose or interval is never skipped.
// Returns the certified prefix and, for the stop, whether it is confirmed, conservative or unresolved.
export function certify(domain, poses, { classifyStop = true } = {}) {
  let prefix = 0,
    stop = null,
    prior = null;
  for (const q of poses) {
    const a = domain.check(q.pose, 16);
    if (!a.clear) {
      stop = { index: prefix, step: q.step, reason: a.reason };
      break;
    }
    if (!prior) {
      const c = containment(q.pose);
      if (!c.closed || !c.outside) {
        stop = { index: prefix, step: q.step, reason: "conditional-containment" };
        break;
      }
    } else {
      const sw = domain.sweep(prior.pose, q.pose);
      if (!sw.clear) {
        stop = { index: prefix, step: q.step, reason: "unresolved-swept-envelope", unresolved: sw.unresolved };
        break;
      }
    }
    prior = q;
    prefix++;
  }
  if (stop && classifyStop) {
    const at = poses[stop.index];
    if (stop.reason === "unresolved-swept-envelope") {
      const m = domain.detailed(at.pose);
      stop.class = m && m.pairs > 0 ? "confirmed-intersection" : "unresolved-interval";
      stop.pairs = m?.pairs ?? null;
    } else if (stop.reason === "conditional-containment") stop.class = "containment-unqualified";
    else if (stop.reason === "outside-certified-crop") stop.class = "outside-domain";
    else {
      const m = domain.detailed(at.pose);
      stop.class = !m ? "outside-domain" : m.pairs > 0 ? "confirmed-intersection" : m.ambiguous > 0 ? "ambiguous" : "conservative-refusal";
      stop.pairs = m?.pairs ?? null;
      stop.ambiguous = m?.ambiguous ?? null;
    }
  }
  return { prefix, total: poses.length, complete: !stop, stop };
}

// ---------- the shipped solver, compiled in memory with test-seed and observational patches only
const solverSource = fs.readFileSync(PROVENANCE.solver, "utf8");
if (sha(solverSource) !== PROVENANCE.solverSha256) throw Error("solver drift");
function compileSolver(observe) {
  let s = solverSource;
  // Test seed (identical to the directional-recapture harness) + recoil history (configuration-recovery harness).
  s = checked(
    s,
    "prev=pose();let yokeCycle=false",
    `if(opts.testSeed){const q=opts.testSeed;v=q.v.slice();s.v=v.slice();s.f=tangent(n,q.f);monoHeading=s.f.slice();monoUp=n.slice();monoReference='vehicle';monoRate=q.rate;syncAim=tangent(n,q.aim);syncTurn=q.turn;tangentRevision=q.rev;s.syncAim=syncAim.slice();blocked=true;s.edgeBlocked=true;stall=.12;recoilHistory=(opts.testHistory||[]).map(x=>x.slice());}prev=pose();let yokeCycle=false`,
  );
  // Landing candidates (identical to the directional-recapture harness).
  s = checked(s, "function findLanding(up,dir){", "function findLanding(up,dir){s.probeCandidates=[];");
  s = checked(s, "if(rank<score){score=rank;best={...h,q,gap};}", "s.probeCandidates.push({id:h.id,q:q.slice(),normal:h.normal.slice(),gap,rank});if(rank<score){score=rank;best={...h,q,gap};}");
  // Directional lift (directional-recapture mode B), optionally aimed by the regulator; same magnitude bound.
  s = checked(s, "let yokeCycle=false,", "let directionalCycle=false,yokeCycle=false,");
  s = checked(s, "function launch(manual,authority=1){", "function launch(manual,authority=1){directionalCycle=false;");
  s = checked(
    s,
    "let goal=mul(desired,wantedSpeed),tetherNormal=null;",
    "let goal=mul(desired,wantedSpeed),tetherNormal=null;if(opts.directional&&lift&&!i.yokeGrip&&!i.yokeLift&&i.recoveryProbe?.rise&&i.recoveryProbe?.carve&&!i.recoveryProbe?.degenerate&&syncAim&&brake<.01){goal=mul(tangent(flightUp,i.recoveryProbe.aim||syncAim),.18*liftAuthority*clamp(i.mono.strength||0,0,1));directionalCycle=true;}",
  );
  if (observe) {
    // Observation only: label which existing branch admitted each grounded step. No control effect.
    s = checked(s, "s.steps++;const priorF", "s.steps++;s.__adm='idle';s.__req=null;const priorF");
    s = checked(s, "const dir=unit(v),pred=add(p,mul(dir,d));", "const dir=unit(v),pred=add(p,mul(dir,d));s.__req={d,dir:dir.slice(),desired:desired.slice(),wanted:wantedSpeed};");
    s = checked(s, "if(!qualifies(h))h=null;", "if(!qualifies(h))h=null;s.__adm=h?'direct':'pending';");
    s = checked(
      s,
      "if(qualifies(c)&&dot(alt,desired)>.1){h=c;assisted=true;escapeSide=Math.sign(a);break;}",
      "if(qualifies(c)&&dot(alt,desired)>.1){h=c;assisted=true;escapeSide=Math.sign(a);s.__adm='redirect:'+a.toFixed(2);break;}",
    );
    s = checked(s, "if(c){h=c;assisted=true;break;}}if(h)break;}}}", "if(c){h=c;assisted=true;s.__adm='short:'+fraction;break;}}if(h)break;}}}");
    s = checked(s, "audit?.end?.(!!h);", "audit?.end?.(!!h);if(!h)s.__adm='blocked';");
  }
  const env = {};
  new Function("globalThis", s)(env);
  return env.BodyMarrowSurface;
}
export const SolverPlain = compileSolver(false);
export const Solver = compileSolver(true);

// Contact audit: per-step rejection reasons from the solver's own predicates (observation only).
export function reasonAudit() {
  let cur = null,
    last = {};
  return {
    begin() {
      cur = {};
    },
    reject(reason) {
      if (cur) cur[reason] = (cur[reason] || 0) + 1;
    },
    end() {
      last = cur || {};
      cur = null;
    },
    take() {
      const r = last;
      last = {};
      return r;
    },
    report: () => ({}),
  };
}

export function articulate(kin, state) {
  return kin.update(state, M.boardMatrix(state), STEP, { hover: 0.00035 });
}
export const newKinetic = () => createKinetic(BAPI);

// Reconstructed operator input for one fixed step (seeds from the preserved harnesses).
export function operatorInput(seed, step) {
  let k = 0;
  while (k + 1 < seed.rows.length && seed.rows[k + 1][0] < step) k++;
  const row = seed.rows[k];
  if (seed.kind === "impulse-cycle") {
    const [, rev, push, brake, lift, descent, strength, x, y, z, carve, degenerate, rise] = row;
    return {
      stick: [0, 0], push, brake, assist: false, boost: 0,
      propulsion: { lift, descent },
      mono: { steer: 0, reference: "vehicle", flow: true, levitation: true, sync: true, calm: true, screen: true, tangent: true, recoil: true, turn: 0, revision: rev, world: [x, y, z], strength, withdraw: false, attempt: 0 },
      recoveryProbe: { carve: !!carve, degenerate: !!degenerate, rise: !!rise },
    };
  }
  const [, revision, handle, basis, push, brake, turn, strength, tension] = row;
  return {
    stick: [0, 0], push, brake, boost: 0, assist: false,
    propulsion: { lift: 0, descent: 0 },
    screenBasis: basis,
    mono: { steer: 0, reference: "vehicle", flow: true, levitation: true, sync: true, calm: true, screen: true, tangent: true, recoil: true, turn, revision, handle, strength, withdraw: false, attempt: 0, torsion: { tension } },
  };
}

export function seededSim(S, seed, opts = {}) {
  const q = seed.seed,
    hit = world.ray(q.p, mul(q.contactNormal, -1), 0.04);
  if (!hit) throw Error("seed has no contact");
  const sim = S.create(world, { ...hit, forward: q.f }, { intention: true, testSeed: q, testHistory: seed.history || [], ...opts });
  const delta = len(sub(sim.s.p, q.p));
  if (delta > 0.003 || dot(hit.normal, unit(q.contactNormal)) < 0.95) throw Error("seed contact mismatch " + delta);
  return { sim, hit, origin: sim.s.p.slice(), seedDelta: delta };
}

export function loadSeeds() {
  return JSON.parse(fs.readFileSync("docs/evidence/regulation-lab/seeds.json", "utf8"));
}
