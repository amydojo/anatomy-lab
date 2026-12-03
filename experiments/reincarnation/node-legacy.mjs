// Node-only: load the existing HOVER BONE scripts read-only, exactly as the page does, so
// tests and evidence run against the real exact-contact stack and the pinned femur.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../../', import.meta.url);
export const LEGACY = ['assets/atlas/vhf-source.js', 'assets/atlas/marrow-ride.js', 'assets/atlas/marrow-surface.js', 'assets/atlas/marrow.js'];

export function loadLegacy() {
  if (globalThis.BodyMarrow) return globalThis;
  globalThis.requestAnimationFrame ??= (f) => setTimeout(() => f(performance.now()), 0);
  for (const f of LEGACY) vm.runInThisContext(readFileSync(new URL(f, ROOT), 'utf8'), { filename: f });
  return globalThis;
}

export const fetchBytes = async (path) => {
  const b = readFileSync(new URL(path.replace(/^\//, ''), ROOT));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};

export async function femurArena() {
  const g = loadLegacy();
  const { loadFemoralWorld, femoralSpawn } = await import('./terrain.mjs');
  const parts = await loadFemoralWorld({ VHF: g.BodyVHF, fetchBytes });
  const world = g.BodyMarrow.collision(parts, null, true);
  const spawn = femoralSpawn(parts, world, g.BodyMarrowSurface, g.BodyMarrow.spawn);
  return { parts, world, spawn, surface: g.BodyMarrowSurface };
}

// A flat slab or walled slab of exact triangles through the same legacy collision stack.
export function syntheticArena({ wallZ = null } = {}) {
  const g = loadLegacy();
  const quads = [[[-50, 0, -50], [50, 0, -50], [50, 0, 50], [-50, 0, 50]]];
  if (wallZ !== null) quads.push([[-50, 0, wallZ], [50, 0, wallZ], [50, 2, wallZ], [-50, 2, wallZ]]);
  const pos = [], idx = [];
  for (const q of quads) { const b = pos.length / 3; pos.push(...q.flat()); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const positions = new Float32Array(pos), indices = new Uint32Array(idx);
  const part = { id: 'slab', name: 'Slab', category: 'Bone', positions, indices, min: [-50, 0, -50], max: [50, 2, 50] };
  const world = g.BodyMarrow.collision([part], null, false);
  return { parts: [part], world, surface: g.BodyMarrowSurface, spawn: { id: 'slab', point: [0, 0, 0], normal: [0, 1, 0], forward: [0, 0, 1] } };
}
