// HOVER BONE / REINCARNATION — femoral terrain from the existing pinned VHF lower-body world.
// Reuses BodyVHF (vhf-source.js) for decoding and BodyMarrow.collision (exact triangles,
// lazy BVH, BodyMarrowRide.exactChunks) for every ray. Source arrays are never modified.
// The leg is laid supine by one rigid rotation (anterior faces up), so the accepted
// world-up camera rides the femoral shaft. The plant has no gravity, so the rotation is
// presentation of the arena, not physics.

export const ENVIRONMENT = { side: 'Left', tissue: 'Bone', spawn: 'vhf-left-bone-femur', include: ['vhf-left-bone-femur'] };
const ROOT = '/assets/atlas/vhf/world/';

const hex = (buf) => Array.from(new Uint8Array(buf), (v) => v.toString(16).padStart(2, '0')).join('');
const sha256 = async (buf) => hex(await crypto.subtle.digest('SHA-256', buf));

// fetchBytes(path) → ArrayBuffer. Browser: fetch. Node tests: fs.
export async function loadFemoralWorld({ VHF, fetchBytes, onProgress = () => {} }) {
  onProgress('Verifying lower-body manifest');
  const manifestBytes = await fetchBytes(ROOT + 'lower-body-manifest.json');
  if ((await sha256(manifestBytes)) !== VHF.worldHash) throw Error('World manifest hash mismatch');
  const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
  const bundle = manifest.bundles.find((b) => b.side === ENVIRONMENT.side && b.tissue === ENVIRONMENT.tissue);
  if (!bundle) throw Error('Femoral bundle missing from manifest');
  onProgress(`Loading ${bundle.file}`);
  const data = await fetchBytes(ROOT + bundle.file);
  if (data.byteLength !== bundle.bytes || (await sha256(data)) !== bundle.sha256) throw Error('Femoral bundle integrity failure');
  onProgress('Decoding anatomy');
  const structures = manifest.structures.filter((s) => s.side === bundle.side && s.tissue === bundle.tissue);
  const source = VHF.parse(data, { structures }, true);
  // The arena begins on the femur alone: every rendered surface is rideable and collides.
  // (Neighbouring bones are left for later regions; with them, both joint ends become
  // pockets narrower than the vehicle.)
  const parts = supine(source).filter((p) => ENVIRONMENT.include.includes(p.id));
  parts.sourceInfo = { manifestHash: VHF.worldHash, bundle: bundle.file, sha256: bundle.sha256, structures: parts.length, triangles: parts.reduce((n, p) => n + p.indices.length / 3, 0) };
  return parts;
}

const center = (p) => p.min.map((v, k) => (v + p.max[k]) / 2);

// One rigid rotation about x so the anatomical anterior points along +y, recentred on the femur.
export function supine(parts) {
  const femur = parts.find((p) => p.id === ENVIRONMENT.spawn);
  const patella = parts.find((p) => /patella/.test(p.id));
  if (!femur) throw Error('Femur not present');
  // Anterior is the side of the knee the patella sits on.
  const fc = center(femur), anteriorZ = patella ? Math.sign(center(patella)[2] - fc[2]) || 1 : 1;
  const rot = anteriorZ > 0 ? (x, y, z) => [x, z, -y] : (x, y, z) => [x, -z, y];
  const o = rot(...fc);
  return parts.map((p) => {
    const src = p.positions, positions = new Float32Array(src.length);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < src.length; i += 3) {
      const r = rot(src[i], src[i + 1], src[i + 2]);
      for (let k = 0; k < 3; k++) {
        const v = r[k] - o[k];
        positions[i + k] = v;
        if (v < min[k]) min[k] = v;
        if (v > max[k]) max[k] = v;
      }
    }
    return { ...p, positions, min, max, supine: { anteriorZ } };
  });
}

// Area-weighted smooth normals for display only.
export function vertexNormals(p) {
  const pos = p.positions, idx = p.indices, n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
    const e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const x = e1[1] * e2[2] - e1[2] * e2[1], y = e1[2] * e2[0] - e1[0] * e2[2], z = e1[0] * e2[1] - e1[1] * e2[0];
    for (const v of [a, b, c]) { n[v] += x; n[v + 1] += y; n[v + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}

// Spawn on the broad anterior crest of the femoral shaft, heading along its long axis
// (distal). Exact BVH ray, then the legacy qualified contact confirms support.
export function femoralSpawn(parts, world, surface, legacySpawn) {
  const femur = parts.find((p) => p.id === ENVIRONMENT.spawn);
  const mid = center(femur), P = femur.positions;
  // centroid of the shaft cross-section at a given position along the long axis
  const slice = (z) => { let sx = 0, n = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - z) < 0.02) { sx += P[i]; n++; } return n ? sx / n : mid[0]; };
  for (const t of [0, -0.1, 0.1, -0.2, 0.2]) {
    const z = mid[2] + t * (femur.max[2] - femur.min[2]);
    const hit = world.ray([slice(z), femur.max[1] + 0.2, z], [0, -1, 0], femur.max[1] - femur.min[1] + 0.4);
    if (!hit || hit.id !== femur.id || hit.normal[1] < 0.8) continue;
    const n = hit.normal, f0 = [0, 0, 1], d = f0[0] * n[0] + f0[1] * n[1] + f0[2] * n[2];
    const fl = [f0[0] - n[0] * d, f0[1] - n[1] * d, f0[2] - n[2] * d], l = Math.hypot(...fl);
    const forward = fl.map((v) => v / l);
    const q = [hit.point[0] + n[0] * 0.011, hit.point[1] + n[1] * 0.011, hit.point[2] + n[2] * 0.011];
    const confirmed = surface.contact(world, q, n, forward, hit.id, null);
    if (confirmed) return { ...confirmed, forward, source: 'anterior-crest' };
  }
  const fallback = legacySpawn(parts, world, ENVIRONMENT.spawn);
  return fallback ? { ...fallback, source: 'legacy-spawn' } : null;
}
