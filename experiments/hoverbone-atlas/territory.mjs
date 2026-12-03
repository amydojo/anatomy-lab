// HOVER BONE / ATLAS — terrain provider.
// One mechanical instrument, several anatomical territories, relative world scale.
//
// Every territory exposes the same contract: anatomical identity (source, license, part ids,
// content digests), geometry (local, unscaled), the canonical ↔ world transform, a scaled
// collision world (support and collision queries), a stable triangle index for surface
// anchors, spawn configurations and scale.
//
// Coordinates
//   canonical  the source mesh as the atlas decodes it (BodyVHF.parse), atlas units
//              (0.005 au per source mm for both the Denver and BoneHub sources)
//   local      R·(canonical − o): the territory's rigid layout, unscaled
//   world      s·local: what the rider, camera, renderer and recorder see
// Scale is applied as a transformed query against the unchanged acceleration structure:
// world.ray(o, d, l) = s · local.ray(o/s, d, l/s). Uniform scale keeps normals, so support,
// collision, curvature and spawn transforms all scale consistently, and nothing is rebuilt
// when the scale changes. At s = 1 every operation is bit-identical to the unscaled world.
// RIDER 002 is never scaled: its 0.085 au per plant metre, inertia, actuators, resistance,
// linkage and input stay exactly as accepted.
import { loadFemoralWorld, femoralSpawn, supine } from '../reincarnation/terrain.mjs';

export const AU_PER_MM = 0.005;
const LOWER = '/assets/atlas/vhf/world/', AXIS = '/assets/atlas/vhf/axis/v1/';
export const AXIS_MANIFEST_SHA = '2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7';

const hex = (buf) => Array.from(new Uint8Array(buf), (v) => v.toString(16).padStart(2, '0')).join('');
export const sha256 = async (buf) => hex(await crypto.subtle.digest('SHA-256', buf));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const center = (p) => p.min.map((v, k) => (v + p.max[k]) / 2);

// ---------------------------------------------------------------- territories
export const TERRITORIES = {
  femur: {
    id: 'femur', name: 'FEMUR', feature: 'RUNWAY', part: 'vhf-left-bone-femur',
    blurb: 'The accepted runway. Canonical comparison at 1.0×.',
    source: 'denver', canonicalScale: 1,
  },
  cranium: {
    id: 'cranium', name: 'CRANIUM', feature: 'DOME', part: 'bonehub-vhf-skull_cranial_maxilla',
    blurb: 'Convex carving, orbits, spirals, continuous change of orientation.',
    source: 'bonehub', canonicalScale: 1,
  },
  ilium: {
    id: 'ilium', name: 'ILIUM', feature: 'BOWL', part: 'vhf-left-bone-pelvis',
    blurb: 'Concave fossa, banked transitions, the iliac crest ridge.',
    source: 'denver', canonicalScale: 1,
  },
};

export const SOURCES = {
  denver: { label: 'University of Denver Center for Orthopaedic Biomechanics, Visible Human Female, Final 3D STL Models', license: 'CC BY 4.0', doi: '10.56902/COB.vh.2022.0' },
  bonehub: { label: 'BoneHub/visible-human-3d-models (Visible Human Female CT meshes), revision 53bd6245', license: 'CC BY 4.0', doi: '10.57967/hf/10464' },
};

// ---------------------------------------------------------------- transforms
// R is a row-major 3×3 rotation; local = R·(c − o); canonical = Rᵀ·local + o.
export function makeTransform(R, o, s = 1) {
  const apply = (c) => { const d = [c[0] - o[0], c[1] - o[1], c[2] - o[2]]; return [R[0] * d[0] + R[1] * d[1] + R[2] * d[2], R[3] * d[0] + R[4] * d[1] + R[5] * d[2], R[6] * d[0] + R[7] * d[1] + R[8] * d[2]]; };
  const invert = (l) => [R[0] * l[0] + R[3] * l[1] + R[6] * l[2] + o[0], R[1] * l[0] + R[4] * l[1] + R[7] * l[2] + o[1], R[2] * l[0] + R[5] * l[1] + R[8] * l[2] + o[2]];
  const rotN = (n) => [R[0] * n[0] + R[1] * n[1] + R[2] * n[2], R[3] * n[0] + R[4] * n[1] + R[5] * n[2], R[6] * n[0] + R[7] * n[1] + R[8] * n[2]];
  const rotNinv = (n) => [R[0] * n[0] + R[3] * n[1] + R[6] * n[2], R[1] * n[0] + R[4] * n[1] + R[7] * n[2], R[2] * n[0] + R[5] * n[1] + R[8] * n[2]];
  return {
    R: [...R], o: [...o], s,
    canonicalToLocal: apply, localToCanonical: invert,
    canonicalToWorld: (c) => { const l = apply(c); return [l[0] * s, l[1] * s, l[2] * s]; },
    worldToCanonical: (w) => invert([w[0] / s, w[1] / s, w[2] / s]),
    normalToWorld: rotN, normalToCanonical: rotNinv,
  };
}

function transformParts(parts, R, o) {
  const T = makeTransform(R, o);
  return parts.map((p) => {
    const src = p.positions, positions = new Float32Array(src.length);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < src.length; i += 3) {
      const l = T.canonicalToLocal([src[i], src[i + 1], src[i + 2]]);
      for (let k = 0; k < 3; k++) { positions[i + k] = l[k]; if (l[k] < min[k]) min[k] = l[k]; if (l[k] > max[k]) max[k] = l[k]; }
    }
    return { ...p, positions, min, max };
  });
}

// Rotation (row-major) taking unit vector a onto +y, with the given horizontal reference.
export function rotationToUp(a, ref = [0, 0, 1]) {
  const y = unit(a), z0 = sub(ref, y.map((v) => v * dot(ref, y))), z = unit(Math.hypot(...z0) > 1e-6 ? z0 : cross([1, 0, 0], y)), x = cross(y, z);
  return [...x, ...y, ...z];   // rows: new x, y, z axes expressed in canonical coordinates
}

// ---------------------------------------------------------------- scaled world
// Transformed queries against the territory's unchanged exact-triangle structure.
export function scaledWorld(world, s) {
  if (s === 1) return { ray: world.ray, stats: world.stats, scale: 1, base: world };
  const inv = 1 / s;
  return {
    scale: s, base: world, stats: world.stats,
    ray(o, d, limit) {
      const h = world.ray([o[0] * inv, o[1] * inv, o[2] * inv], d, limit * inv);
      return h ? { ...h, point: [h.point[0] * s, h.point[1] * s, h.point[2] * s], distance: h.distance * s } : null;
    },
  };
}

// ---------------------------------------------------------------- triangle index
// Stable source-triangle identity for surface anchors. The legacy exact ray returns no
// triangle, so the recorder resolves a hit to (part, source triangle index, barycentrics)
// through this grid, built once per territory on local geometry. Indices are positions in
// the source part's index buffer, which the content digest pins.
export function triangleIndex(parts, cell = 0.004) {
  const grids = parts.map((p) => {
    const P = p.positions, I = p.indices, n = I.length / 3, map = new Map(), inv = 1 / cell;
    const key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0;
    let maxEdge = 0;
    for (let t = 0; t < n; t++) {
      const a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
      const cx = (P[a] + P[b] + P[c]) / 3, cy = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, cz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
      maxEdge = Math.max(maxEdge, Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[b] - P[c], P[b + 1] - P[c + 1], P[b + 2] - P[c + 2]), Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]));
      const k = key(Math.floor(cx * inv), Math.floor(cy * inv), Math.floor(cz * inv));
      let list = map.get(k); if (!list) map.set(k, (list = [])); list.push(t);
    }
    return { p, map, inv, key, reach: Math.max(1, Math.ceil(maxEdge * inv)) };
  });
  // Resolve a local-space point on part `id` to its source triangle and barycentrics.
  function locate(id, q, tol = 2e-6) {
    const g = grids.find((x) => x.p.id === id); if (!g) return null;
    const P = g.p.positions, I = g.p.indices, cx = Math.floor(q[0] * g.inv), cy = Math.floor(q[1] * g.inv), cz = Math.floor(q[2] * g.inv), r = g.reach;
    let best = null, bestD = Infinity;
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
      const list = g.map.get(g.key(cx + dx, cy + dy, cz + dz)); if (!list) continue;
      for (const t of list) {
        const a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
        const A = [P[a], P[a + 1], P[a + 2]], B = [P[b], P[b + 1], P[b + 2]], C = [P[c], P[c + 1], P[c + 2]];
        const e0 = sub(B, A), e1 = sub(C, A), v = sub(q, A), nrm = cross(e0, e1), nl = Math.hypot(...nrm);
        if (nl < 1e-14) continue;
        const dist = Math.abs(dot(v, nrm)) / nl;
        if (dist > tol + bestD) continue;
        const d00 = dot(e0, e0), d01 = dot(e0, e1), d11 = dot(e1, e1), d20 = dot(v, e0), d21 = dot(v, e1), den = d00 * d11 - d01 * d01;
        const b1 = (d11 * d20 - d01 * d21) / den, b2 = (d00 * d21 - d01 * d20) / den, b0 = 1 - b1 - b2, slack = -1e-6;
        if (b0 < slack || b1 < slack || b2 < slack) continue;
        if (dist < bestD) { bestD = dist; best = { tri: t, bary: [b0, b1, b2], dist }; }
      }
    }
    return best && best.dist <= tol ? best : null;
  }
  // Reconstruct the local point of an anchor from the source triangle.
  function point(id, tri, bary) {
    const g = grids.find((x) => x.p.id === id), P = g.p.positions, I = g.p.indices;
    const a = I[3 * tri] * 3, b = I[3 * tri + 1] * 3, c = I[3 * tri + 2] * 3;
    return [0, 1, 2].map((k) => bary[0] * P[a + k] + bary[1] * P[b + k] + bary[2] * P[c + k]);
  }
  return { locate, point, cells: grids.reduce((n, g) => n + g.map.size, 0) };
}

// ---------------------------------------------------------------- loading
async function partDigest(p) {
  const pos = new Uint8Array(p.positions.buffer, p.positions.byteOffset, p.positions.byteLength);
  const idx = new Uint8Array(p.indices.buffer, p.indices.byteOffset, p.indices.byteLength);
  const all = new Uint8Array(pos.length + idx.length); all.set(pos); all.set(idx, pos.length);
  return sha256(all.buffer);
}

const cache = new Map();
// Loads (once) and returns a territory at scale 1; scale is applied with at().
export async function loadTerritory(id, { VHF, fetchBytes, onProgress = () => {}, Marrow, MarrowRide, MarrowSurface }) {
  if (cache.has(id)) return cache.get(id);
  const def = TERRITORIES[id];
  const memo = new Map(), fetchOnce = async (p) => { if (!memo.has(p)) memo.set(p, fetchBytes(p)); return memo.get(p); };
  let parts, canonical, R, o, assets, legacySpawn = null;
  if (def.source === 'denver') {
    // The femur territory is REINCARNATION's own loader, unchanged (the accepted runway).
    const femurParts = await loadFemoralWorld({ VHF, fetchBytes: fetchOnce, onProgress });
    onProgress('Decoding canonical anatomy');
    const manifestBytes = await fetchOnce(LOWER + 'lower-body-manifest.json');
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    const bundle = manifest.bundles.find((b) => b.side === 'Left' && b.tissue === 'Bone');
    const source = VHF.parse(await fetchOnce(LOWER + bundle.file), { structures: manifest.structures.filter((s) => s.side === 'Left' && s.tissue === 'Bone') }, true);
    canonical = source.filter((p) => p.id === def.part);
    assets = { manifest: 'lower-body-manifest.json', manifestSha256: VHF.worldHash, file: bundle.file, sha256: bundle.sha256, schema: manifest.schema };
    if (id === 'femur') {
      // Recover R and o exactly as supine() builds them: rotation about x, recentred on the femur.
      const anteriorZ = femurParts[0].supine.anteriorZ;
      R = anteriorZ > 0 ? [1, 0, 0, 0, 0, 1, 0, -1, 0] : [1, 0, 0, 0, 0, -1, 0, 1, 0];
      o = center(canonical[0]);
      parts = femurParts;
    } else {
      // Ilium: the fossa's mean normal faces +y, recentred on the fossa (terrain-intel picks it).
      const { orientIlium } = await import('./terrain-intel.mjs');
      ({ R, o } = orientIlium(canonical[0]));
      parts = transformParts(canonical, R, o);
    }
    void supine;
  } else {
    onProgress('Verifying axial manifest');
    const manifestBytes = await fetchOnce(AXIS + 'manifest.json');
    if ((await sha256(manifestBytes)) !== AXIS_MANIFEST_SHA) throw Error('Axial manifest hash mismatch');
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    const entry = manifest.structures.find((s) => s.id === def.part);
    onProgress(`Loading ${entry.file}`);
    const mesh = await fetchOnce(AXIS + entry.file);
    if (mesh.byteLength !== entry.bytes || (await sha256(mesh)) !== entry.sha256) throw Error('Cranium integrity failure');
    onProgress('Decoding cranium');
    canonical = VHF.parse(mesh, { structures: [{ ...entry, tissue: 'Bone' }] }, true, true);
    assets = { manifest: 'axis/v1/manifest.json', manifestSha256: AXIS_MANIFEST_SHA, file: entry.file, sha256: entry.sha256, schema: manifest.schema, revision: manifest.revision };
    // Already y-up as the atlas decodes it (MARROW's cranium rides it this way). Recentre the
    // vault over the origin; the face direction is recorded for spawn naming.
    const c = center(canonical[0]);
    R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; o = [c[0], c[1], c[2]];
    parts = transformParts(canonical, R, o);
    legacySpawn = MarrowRide ? MarrowRide.terrain(canonical[0]) : null;
  }
  onProgress('Building exact contact');
  const base = Marrow.collision(parts, null, true);
  onProgress('Indexing source triangles');
  const index = triangleIndex(parts);
  const digests = {};
  for (const p of canonical) digests[p.id] = await partDigest(p);
  const t = {
    id, def, parts, canonical, base, index, digests, assets, surface: MarrowSurface, legacySpawn,
    femoral: femoralSpawn, marrowSpawn: Marrow.spawn, faceSign: id === 'cranium' ? faceSign(parts[0]) : 1,
    source: SOURCES[def.source], unitConversion: { auPerSourceMm: AU_PER_MM, plantMetresPerAu: 1 / 0.085 },
    transform: makeTransform(R, o, 1),
    triangles: parts.reduce((n, p) => n + p.indices.length / 3, 0),
  };
  cache.set(id, t);
  return t;
}

// Anterior (face) direction of the cranium: the maxilla and face sit low and forward, so
// the lower half's centroid leans to the face side along z.
function faceSign(p) {
  const P = p.positions, cy = (p.min[1] + p.max[1]) / 2; let z = 0, n = 0;
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] < cy) { z += P[i + 2]; n++; }
  return z / Math.max(1, n) >= 0 ? 1 : -1;
}

// The territory at world scale s: scaled queries, transform and identity for recording.
export function at(t, s) {
  return {
    ...t, scale: s, world: scaledWorld(t.base, s), transform: makeTransform(t.transform.R, t.transform.o, s),
    identity: { territory: t.id, part: t.def.part, digest: t.digests[t.def.part], source: t.source.label, license: t.source.license, doi: t.source.doi, assets: t.assets, scale: s, R: t.transform.R, o: t.transform.o, unitConversion: t.unitConversion },
  };
}

export { femoralSpawn };
