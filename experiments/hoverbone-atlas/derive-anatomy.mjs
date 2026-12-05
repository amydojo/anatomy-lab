// node experiments/hoverbone-atlas/derive-anatomy.mjs [outDir] [--candidates]
// Generate the cranium's rendering derivatives (perceptual anatomy) from the authoritative mesh.
// Edge-collapse simplification (meshoptimizer) keeps every output vertex an exact vertex of the
// source; each carries the source's full-resolution normal ("transferred"). With --candidates it
// also writes the alternatives that the fidelity report compares: positions-only vs normal-weighted
// simplification, transferred vs recomputed normals.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import { envNode } from './evidence.mjs';
import { loadTerritory } from './territory.mjs';
import { vertexNormals } from './terrain-intel.mjs';
import { encodeDerivative, DERIVATIVE_METHOD } from './anatomy-lod.mjs';

export const TARGETS = Object.freeze({ '200K': 200000, '100K': 100000, '40K': 40000 });
export const ATTRIBUTE_WEIGHT = 0.5;   // normal weight for 'attr' simplification (relative to position error)

export async function derive({ territory, target, method = 'attr', normalsMode = 'transferred' }) {
  await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
  const part = territory.parts[0], P = Float32Array.from(part.positions), I = Uint32Array.from(part.indices);
  const N = vertexNormals(part);
  const want = target * 3;
  let out, error;
  if (method === 'attr') [out, error] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [ATTRIBUTE_WEIGHT, ATTRIBUTE_WEIGHT, ATTRIBUTE_WEIGHT], null, want, 1, []);
  else [out, error] = MeshoptSimplifier.simplify(I, P, 3, want, 1, []);
  // Reorder for vertex cache and fetch locality, and compact to the vertices still used.
  const idx = Uint32Array.from(out);
  const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, false);
  const pos = new Float32Array(unique * 3), nrm = new Float32Array(unique * 3), source = new Uint32Array(unique);
  for (let v = 0; v < remap.length; v++) { const r = remap[v]; if (r === 0xffffffff) continue; pos.set(P.subarray(v * 3, v * 3 + 3), r * 3); nrm.set(N.subarray(v * 3, v * 3 + 3), r * 3); source[r] = v; }
  const indices = unique < 65536 ? Uint16Array.from(idx) : idx;
  const normals = normalsMode === 'recomputed' ? vertexNormals({ positions: pos, indices }) : nrm;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i + k]); max[k] = Math.max(max[k], pos[i + k]); }
  return { positions: pos, normals, indices, sourceVertex: source, error, triangles: indices.length / 3, vertices: unique, min, max };
}

export function headerFor(territory, quality, d, { method, normalsMode }) {
  const part = territory.parts[0];
  return {
    format: 'mapo-dofu/atlas-rendering-derivative', version: 1, quality,
    source: { part: territory.def.part, sha256: territory.assets.sha256, digest: territory.digests[territory.def.part], vertices: part.positions.length / 3, triangles: part.indices.length / 3, file: territory.assets.file },
    frame: { o: territory.transform.o, R: territory.transform.R, unit: 'au at 1× (territory local)' },
    triangles: d.triangles, vertices: d.vertices, indexType: d.indices instanceof Uint16Array ? 'u16' : 'u32',
    bbox: { min: d.min, max: d.max },
    generator: { tool: 'meshoptimizer 1.3.0', method: method === 'attr' ? `simplifyWithAttributes (normals, weight ${ATTRIBUTE_WEIGHT})` : 'simplify (positions)', reorder: 'reorderMesh (cache)', normals: normalsMode === 'transferred' ? 'transferred: each vertex keeps the source vertex normal (full resolution)' : 'recomputed from the derivative', relativeError: d.error },
    role: 'rendering only — never support, collision, contact identity, anchors, recordings, IMPRINT compositions or sculpture exports',
  };
}

if (process.argv[1] && process.argv[1].endsWith('derive-anatomy.mjs')) {
  const outDir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : new URL('./anatomy/', import.meta.url).pathname;
  const candidates = process.argv.includes('--candidates');
  mkdirSync(outDir, { recursive: true });
  const t = await loadTerritory('cranium', envNode());
  const runs = candidates
    ? Object.keys(TARGETS).flatMap((q) => [['attr', 'transferred'], ['pos', 'transferred'], ['attr', 'recomputed'], ['pos', 'recomputed']].map(([m, n]) => [q, m, n]))
    : Object.keys(TARGETS).map((q) => [q, DERIVATIVE_METHOD[q], 'transferred']);
  for (const [q, method, normalsMode] of runs) {
    const t0 = Date.now(), d = await derive({ territory: t, target: TARGETS[q], method, normalsMode });
    const bytes = encodeDerivative(headerFor(t, q, d, { method, normalsMode }), d.positions, d.normals, d.indices);
    const name = candidates ? `cranium-${q.toLowerCase()}-${method}-${normalsMode}.atld` : `cranium-${q.toLowerCase()}.atld`;
    writeFileSync(outDir + name, bytes);
    console.log(`${name}: ${d.triangles} triangles, ${d.vertices} vertices, ${(bytes.length / 1e6).toFixed(2)} MB, error ${d.error.toExponential(2)}, sha256 ${createHash('sha256').update(bytes).digest('hex').slice(0, 12)}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}
