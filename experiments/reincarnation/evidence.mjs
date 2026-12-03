// HOVER BONE / REINCARNATION — measured evidence (Node, real legacy stack, pinned femur).
//   node experiments/reincarnation/evidence.mjs            → prints summary, writes evidence/
// Rider input here is a scripted fixture (two sine "thumbs", or a scripted steering rider).
// The playable page only ever uses touches.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createPlant, step, resetLedger, presetParams, forwardSpeed, PRESETS, DEG } from '../caster/plant.mjs';
import { surfaceStep } from './surface-plant.mjs';
import { createRider, STEP, SCALE, SKIN } from './rider.mjs';
import { femurArena, syntheticArena, LEGACY } from './node-legacy.mjs';

export const PINNED = {
  plant: '032278186e2ebb67bbcb38ec815dc13c4eb5dc49630aa9222ca16c9a25542a68',          // PR #69 fa9843f
  'assets/atlas/vhf-source.js': '99293e49dc2f0238fb30b4c884a8aa43f1b7bd615a6b2c99e9aafacfbc031611',
  'assets/atlas/marrow-ride.js': '14fff218deea8243b25b821673bd141aa8b871fc58d3e0cf97da5470d653d5f2',
  'assets/atlas/marrow-surface.js': '80476c4d30013158aec3df45494ba60713f5ba3818ba30c54681bb96a622e1ab',
  'assets/atlas/marrow.js': '72d618811f465313f5ae89528382f3ed14592d8efa8b4a506c0fe51578c43a75',
};
const ROOT = new URL('../../', import.meta.url);
const sha = (path) => createHash('sha256').update(readFileSync(new URL(path, ROOT))).digest('hex');

export const thumbs = (f, ph, A = 1) => (t) => [{ engaged: true, u: A * Math.sin(2 * Math.PI * f * t) }, { engaged: true, u: A * Math.sin(2 * Math.PI * f * t + ph * DEG) }];

// A scripted rider who pumps, carves with a held bias, coasts, and backs off when blocked.
export function steeringRider(seed) {
  let s = seed, mode = 'pump', until = 2, bias = 0, lastRidden = 0;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  return (t, ridden) => {
    if (t >= until) {
      const moved = ridden - lastRidden; lastRidden = ridden;
      if (moved < 0.5) { mode = 'back'; until = t + 1.2; }
      else { const x = rnd(); mode = x < 0.55 ? 'pump' : x < 0.85 ? 'carve' : 'coast'; until = t + (mode === 'coast' ? 1 + rnd() : 1.5 + 2 * rnd()); bias = (rnd() < 0.5 ? -1 : 1) * (0.25 + 0.35 * rnd()); }
    }
    const w = 2 * Math.PI * 2 * t;
    if (mode === 'coast') return [{ engaged: false }, { engaged: false }];
    if (mode === 'back') return [{ engaged: true, u: Math.sin(w) }, { engaged: true, u: Math.sin(w + 300 * DEG) }];
    if (mode === 'carve') return [{ engaged: true, u: 0.8 * Math.sin(w) + bias }, { engaged: true, u: 0.8 * Math.sin(w + 120 * DEG) + bias }];
    return [{ engaged: true, u: Math.sin(w) }, { engaged: true, u: Math.sin(w + 120 * DEG) }];
  };
}

export async function collect() {
  const out = { generated: new Date().toISOString(), integrationHz: 1 / STEP, scale: { auPerMetre: SCALE, vectorSkin: SKIN }, checks: {} };

  // 0 — isolation: the plant and the legacy stack are byte-identical to their sources
  out.checks.isolation = {
    plantMatchesPR69: sha('experiments/caster/plant.mjs') === PINNED.plant,
    legacyUnchanged: Object.fromEntries(LEGACY.map((f) => [f, sha(f) === PINNED[f]])),
    rider002: PRESETS.rider002.params,
  };

  // 1 — transplant identity: surfaceStep on flat ground ≡ CASTER plant.step, bit for bit
  {
    const a = createPlant(presetParams('rider002')), b = createPlant(presetParams('rider002'));
    resetLedger(a); resetLedger(b);
    const inp = thumbs(2, 120);
    let maxDiff = 0;
    for (let k = 0; k < 20 / STEP; k++) {
      step(a, inp(a.time), STEP); surfaceStep(b, inp(b.time), STEP);
      for (let j = 0; j < 5; j++) maxDiff = Math.max(maxDiff, Math.abs(a.q[j] - b.q[j]), Math.abs(a.v[j] - b.v[j]));
    }
    out.checks.identity = { seconds: 20, maxStateDifference: maxDiff, ledgerEqual: JSON.stringify(a.ledger) === JSON.stringify(b.ledger) };
  }

  // 2 — flat exact-triangle slab through the whole rider: same ride as the planar plant
  {
    const arena = syntheticArena();
    const r = createRider(arena);
    const p = createPlant(presetParams('rider002')); resetLedger(p);
    const inp = thumbs(2, 120);
    let maxSpeedErr = 0;
    for (let k = 0; k < 10 / STEP; k++) {
      r.step(inp(r.m.time), STEP); step(p, inp(p.time), STEP);
      maxSpeedErr = Math.max(maxSpeedErr, Math.abs(r.speed() - Math.hypot(p.v[0], p.v[1])));
    }
    const pose = r.pose(), d = Math.hypot(pose.P[0], pose.P[2]) / SCALE, dp = Math.hypot(p.q[0], p.q[1]);
    out.checks.flat = { seconds: 10, planarDisplacement: dp, slabDisplacement: d, displacementRelError: Math.abs(d - dp) / dp, maxSpeedError: maxSpeedErr, rejected: r.stats.rejected };
  }

  // 3 — femur, straight scripted pumping: speed profile against planar RIDER 002
  const arena = await femurArena();
  out.checks.femur = { spawn: { id: arena.spawn.id, source: arena.spawn.source, normal: arena.spawn.normal }, triangles: arena.parts.sourceInfo.triangles, bundle: arena.parts.sourceInfo.bundle };
  {
    const r = createRider(arena), p = createPlant(presetParams('rider002')); resetLedger(p);
    const inp = thumbs(2, 120), trace = [];
    const t0 = performance.now();
    for (let k = 0; k < 20 / STEP; k++) {
      r.step(inp(r.m.time), STEP); step(p, inp(p.time), STEP);
      if ((k + 1) % 120 === 0 && trace.length < 16) trace.push([+r.m.time.toFixed(1), +r.speed().toFixed(3), +Math.hypot(p.v[0], p.v[1]).toFixed(3)]);
    }
    const cpu = performance.now() - t0, a = r.audit();
    out.checks.straight = {
      seconds: 20, ridden: r.stats.ridden, planarDistance: Math.hypot(p.q[0], p.q[1]), speedTrace: trace,
      maxSpeedRelErrFirst8s: Math.max(...trace.filter(([t]) => t > 0.4 && t <= 8).map(([, b, q]) => Math.abs(b - q) / q)),
      rejected: r.stats.rejected, held: r.stats.held, hoverErrorMean: r.stats.hoverError / r.stats.hoverSamples,
      riderWork: a.work, impact: a.impact, closure: a.closure, closureFraction: Math.abs(a.closure) / a.work, cpuMsPerSimSecond: cpu / 20,
    };
  }

  // 4 — scripted steering riders, 90 s each
  {
    const rows = [];
    for (const seed of [7, 11, 23]) {
      const r = createRider(arena), rider = steeringRider(seed);
      const t0 = performance.now();
      for (let k = 0; k < 90 / STEP; k++) r.step(rider(r.m.time, r.stats.ridden), STEP);
      const a = r.audit();
      rows.push({ seed, ridden: r.stats.ridden, meanSpeed: r.stats.ridden / 90, heldFraction: r.stats.held / r.stats.steps, rejected: r.stats.rejected, pinned: r.stats.pinned, impact: a.impact, riderWork: a.work, closure: a.closure, intrusionAtEnd: r.intrusion(), cpuMsPerSimSecond: (performance.now() - t0) / 90 });
    }
    out.checks.steering = rows;
  }

  // 5 — whole-body collision: drive straight into an exact wall
  {
    const arena2 = syntheticArena({ wallZ: 0.12 });
    const r = createRider(arena2);
    const inp = thumbs(2, 120);
    let worst = -Infinity, firstBlock = null;
    for (let k = 0; k < 8 / STEP; k++) {
      const before = r.stats.rejected;
      r.step(inp(r.m.time), STEP);
      worst = Math.max(worst, r.intrusion());
      if (r.stats.rejected > before && !firstBlock) firstBlock = { t: r.m.time, speedBefore: r.speed() };
    }
    const a = r.audit(), front = Math.max(...r.board().decks.map((d) => d.hinge[2]));
    out.checks.wall = { wallZ: 0.12, firstBlock, worstIntrusionBeyondSkim: worst, frontHingeZ: front, rejected: r.stats.rejected, resolved: r.stats.resolved, pinned: r.stats.pinned, held: r.stats.held, impact: a.impact, riderWork: a.work, closure: a.closure, closureFraction: Math.abs(a.closure) / a.work };
  }
  return out;
}

const f = (x, d = 3) => (Math.abs(x) < 1e-3 && x !== 0 ? x.toExponential(1) : x.toFixed(d));

function markdown(e) {
  const c = e.checks, L = [];
  L.push('# HOVER BONE / REINCARNATION — measured evidence', '');
  L.push(`Generated by \`node experiments/reincarnation/evidence.mjs\` · ${e.generated} · ${e.integrationHz} Hz · RIDER 002 · real legacy exact-contact stack, pinned VHF femur (${c.femur.triangles.toLocaleString()} triangles).`, '');
  L.push('Rider input is a scripted fixture: two sine thumbs, or a scripted steering rider that pumps, carves, coasts and backs off. The playable page only uses touches.', '');
  L.push('| Claim | Measurement |', '|---|---|');
  L.push(`| The plant is RIDER 002, unchanged | \`plant.mjs\` byte-identical to PR #69: **${c.isolation.plantMatchesPR69}** · legacy contact/camera scripts unchanged: **${Object.values(c.isolation.legacyUnchanged).every(Boolean)}** |`);
  L.push(`| The transplant reduces to CASTER exactly | Surface step vs CASTER step, 20 s: max state difference **${c.identity.maxStateDifference}**, ledgers equal: **${c.identity.ledgerEqual}** |`);
  L.push(`| Whole rider on flat exact triangles = planar RIDER 002 | 10 s: displacement error ${f(c.flat.displacementRelError * 100, 4)}%, max speed error ${f(c.flat.maxSpeedError, 6)} m/s |`);
  L.push(`| It feels like RIDER 002 on bone | Femur, 20 s straight pumping: ${f(c.straight.ridden, 1)} m, speed within **${f(c.straight.maxSpeedRelErrFirst8s * 100, 2)}%** of planar through 8 s · ${c.straight.rejected} rejections |`);
  L.push(`| Magnetic contact stays on the bone | Mean hover error ${f(c.straight.hoverErrorMean, 3)} au |`);
  const st = c.steering;
  L.push(`| Free riding, no traps | 3 scripted steering riders × 90 s: held ${st.map((r) => (r.heldFraction * 100).toFixed(2) + '%').join(' / ')} · ridden ${st.map((r) => r.ridden.toFixed(0) + ' m').join(' / ')} · mean ${st.map((r) => r.meanSpeed.toFixed(2)).join(' / ')} m/s |`);
  L.push(`| Whole-body collision is honoured | Driven into an exact wall: worst intrusion beyond skim **${f(c.wall.worstIntrusionBeyondSkim, 4)} au** · ${c.wall.rejected} rejections resolved by impulses · ${f(c.wall.impact, 1)} J lost to impact |`);
  L.push(`| Energy is accounted | Closure: straight ${f(c.straight.closure, 3)} J of ${f(c.straight.riderWork, 0)} J · wall ${f(c.wall.closure, 3)} J of ${f(c.wall.riderWork, 0)} J · steering ${st.map((r) => f(r.closure, 2)).join(' / ')} J |`);
  L.push(`| Phone budget | ${f(c.straight.cpuMsPerSimSecond, 1)} ms CPU per simulated second (Node, desktop) |`, '');
  L.push('## Speed on bone vs planar (straight pumping)', '', '| s | femur m/s | planar m/s |', '|---|---|---|');
  for (const [t, b, p] of c.straight.speedTrace) L.push(`| ${t} | ${b} | ${p} |`);
  L.push('', '## Steering riders (90 s)', '', '| Seed | Ridden (m) | Mean m/s | Held | Rejections | Pinned ticks | Impact (J) | Closure (J) | CPU ms/sim-s |', '|---|---|---|---|---|---|---|---|---|');
  for (const r of st) L.push(`| ${r.seed} | ${r.ridden.toFixed(1)} | ${r.meanSpeed.toFixed(2)} | ${(r.heldFraction * 100).toFixed(2)}% | ${r.rejected} | ${r.pinned} | ${r.impact.toFixed(1)} | ${f(r.closure, 3)} | ${r.cpuMsPerSimSecond.toFixed(1)} |`);
  L.push('', `Scale: 1 m of RIDER 002 = ${f(e.scale.auPerMetre, 4)} atlas units; VECTOR drawn at ${f(e.scale.vectorSkin, 3)}× so the complete vehicle matches its accepted 0.0742 au footprint.`, '');
  return L.join('\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const e = await collect();
  console.log(JSON.stringify({ isolation: e.checks.isolation.plantMatchesPR69, legacy: e.checks.isolation.legacyUnchanged, identity: e.checks.identity, flat: e.checks.flat, straight: { ridden: e.checks.straight.ridden, err8s: e.checks.straight.maxSpeedRelErrFirst8s, rejected: e.checks.straight.rejected, closure: e.checks.straight.closure, cpu: e.checks.straight.cpuMsPerSimSecond }, steering: e.checks.steering.map((r) => ({ seed: r.seed, ridden: +r.ridden.toFixed(1), held: r.heldFraction, closure: +r.closure.toFixed(3) })), wall: e.checks.wall }, null, 1));
  const dir = new URL('./evidence/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('evidence.json', dir), JSON.stringify(e, null, 1));
  writeFileSync(new URL('EVIDENCE.md', dir), markdown(e));
}
