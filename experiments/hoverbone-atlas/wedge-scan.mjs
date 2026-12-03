// node experiments/hoverbone-atlas/wedge-scan.mjs [points] — map wedge pockets with the accepted rider.
// A pose is a candidate when RIDER 002, seeded there and left alone for 0.25 s, has every step
// pinned or held. A candidate is a wedge when no thumb pattern below moves the gimbal more than
// 0.004 au within 2 s. Read-only: the rider and the territories are used exactly as ridden.
import { readFileSync, writeFileSync } from 'node:fs';
import { envNode } from './evidence.mjs';
import { TERRITORIES, loadTerritory, at } from './territory.mjs';
import { survey } from './terrain-intel.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';

export const PATTERNS = {
  released: () => [{ engaged: false, u: 0 }, { engaged: false, u: 0 }],
  pump: (t) => { const s = Math.sin(2 * Math.PI * 2 * t); return [{ engaged: true, u: s }, { engaged: true, u: -s }]; },
  pumpOffset: (t) => [{ engaged: true, u: Math.sin(2 * Math.PI * 2 * t) }, { engaged: true, u: -Math.sin(2 * Math.PI * 2 * t - Math.PI / 3) }],
  noseUpTailDown: () => [{ engaged: true, u: 1 }, { engaged: true, u: -1 }],
  noseDownTailUp: () => [{ engaged: true, u: -1 }, { engaged: true, u: 1 }],
  bothUp: () => [{ engaged: true, u: 1 }, { engaged: true, u: 1 }],
  bothDown: () => [{ engaged: true, u: -1 }, { engaged: true, u: -1 }],
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const rotate = (v, n, a) => { const c = Math.cos(a), s = Math.sin(a), k = n[0] * v[0] + n[1] * v[1] + n[2] * v[2], x = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]]; return v.map((q, i) => q * c + x[i] * s + n[i] * k * (1 - c)); };
const tangent = (n) => { const r = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d = r[0] * n[0] + r[1] * n[1] + r[2] * n[2], f = r.map((v, i) => v - n[i] * d), l = Math.hypot(...f); return f.map((v) => v / l); };

export function trapped(T, spawn, deck = null) {
  const make = () => { const r = createRider({ world: T.world, surface: T.surface, spawn }); if (deck) { r.m.q[3] = deck[0]; r.m.q[4] = deck[1]; } return r; };
  const r = make(); const s0 = { ...r.stats };
  for (let k = 0; k < 60; k++) r.step(PATTERNS.released(k * STEP), STEP);
  const blocked = r.stats.pinned + r.stats.held - s0.pinned - s0.held;
  if (blocked < 60) return { candidate: false };
  const escapes = {};
  for (const [name, f] of Object.entries(PATTERNS)) {
    const q = make(), p0 = q.visual().p; let out = null;
    for (let k = 0; k < 480 && out === null; k++) { q.step(f(k * STEP), STEP); if (dist(q.visual().p, p0) > 0.004) out = k * STEP; }
    escapes[name] = out;
  }
  const ways = Object.values(escapes).filter((v) => v !== null);
  return { candidate: true, wedge: ways.length === 0, ways: ways.length, escapes, blockedBy: r.blocked()?.kind || null };
}

export async function scan({ points = 160, headings = 4, territories = Object.keys(TERRITORIES) } = {}) {
  const qual = JSON.parse(readFileSync(new URL('./qualification.json', import.meta.url)));
  const out = [];
  for (const id of territories) {
    const t = await loadTerritory(id, envNode()), q = qual.territories[id];
    for (const [preset, scale] of Object.entries(q.presets)) {
      const T = at(t, scale), sv = survey(T, points); let poses = 0, candidates = 0; const pockets = [];
      for (const s of sv.samples) for (let h = 0; h < headings; h++) {
        const spawn = { id: T.def.part, point: s.point, normal: s.normal, forward: rotate(tangent(s.normal), s.normal, (h * 2 * Math.PI) / headings) };
        const r = trapped(T, spawn); poses++;
        if (!r.candidate) continue; candidates++;
        if (r.wedge || r.ways <= 1) pockets.push({ point: s.point.map((v) => +v.toFixed(4)), heading: h, wedge: r.wedge, ways: r.ways, escapes: r.escapes, kind: s.kind, kL: +s.kL.toFixed(3), rideable: s.rideable });
      }
      out.push({ territory: id, preset, scale, poses, candidates, wedges: pockets.filter((p) => p.wedge).length, oneWayOut: pockets.filter((p) => !p.wedge).length, pockets });
      console.log(`${id.padEnd(8)} ${preset.padEnd(11)} ${String(scale).padEnd(5)} poses ${poses}  pinned-at-rest ${candidates}  wedges ${out.at(-1).wedges}  one-way-out ${out.at(-1).oneWayOut}`);
    }
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('wedge-scan.mjs')) {
  const t0 = Date.now();
  // Positive control: the pocket from the iPhone ride (cranium TECHNICAL 2.5×, t = 42 s).
  const cr = at(await loadTerritory('cranium', envNode()), 2.5);
  const control = trapped(cr, { id: cr.def.part, q: [0.4048, -0.6127, -0.0889], normal: [0.786, -0.223, -0.577], forward: [0.559, 0.654, 0.509] }, [-9.0 * Math.PI / 180, 1.6 * Math.PI / 180]);
  console.log('control (iPhone pocket):', JSON.stringify(control));
  const results = await scan({ points: Number(process.argv[2] || 160) });
  writeFileSync(new URL('./evidence/wedge-pockets.json', import.meta.url), JSON.stringify({ generated: new Date().toISOString(), method: 'RIDER 002 seeded at surveyed surface points × 4 headings; candidate = every step pinned/held over 0.25 s at rest; wedge = no thumb pattern moves the gimbal > 0.004 au within 2 s', patterns: Object.keys(PATTERNS), control, results }, null, 1));
  console.log('done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
}
