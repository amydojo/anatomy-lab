// HOVER BONE / AFTERBURN — measured evidence (Node, real legacy stack, pinned femur).
//   node experiments/hoverbone-afterburn/evidence.mjs   → prints a summary, writes evidence/
// Rider input is a scripted fixture (two sine thumbs, or REINCARNATION's scripted steering
// rider). The playable page only ever uses touches.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { contacts, presetParams } from '../caster/plant.mjs';
import { poses, worldMatrices, stats as rigStats, buildRig } from '../caster/afterburn.mjs';
import { createRider, STEP, SCALE, HOVER } from '../reincarnation/rider.mjs';
import { femurArena, syntheticArena, loadLegacy, LEGACY } from '../reincarnation/node-legacy.mjs';
import { thumbs, steeringRider, PINNED } from '../reincarnation/evidence.mjs';
import { afterburnPose, advanceSpin, ASSEMBLIES } from './afterburn-pose.mjs';
import { rigSamples, measure } from './qualify.mjs';
import { createRecorder, toCsv, toJson, FIELDS, STATES, IMMOBILE, CONTACT } from './ride-telemetry.mjs';
import { ACCEPTED } from './accepted.mjs';

const ROOT = new URL('../../', import.meta.url);
const sha = (path) => createHash('sha256').update(readFileSync(new URL(path, ROOT))).digest('hex');
const quant = (a, q) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
const dist = (a) => ({ min: quant(a, 0), p01: quant(a, 0.01), p05: quant(a, 0.05), p50: quant(a, 0.5), p95: quant(a, 0.95), p99: quant(a, 0.99), max: quant(a, 1), n: a.length });

// A pen of exact walls the vehicle barely fits in: provokes real contact immobilization.
export function penArena(hx = 0.009, hz = 0.038) {
  const g = loadLegacy();
  const quads = [[[-50, 0, -50], [50, 0, -50], [50, 0, 50], [-50, 0, 50]],
    [[-1, 0, hz], [1, 0, hz], [1, 2, hz], [-1, 2, hz]], [[-1, 0, -hz], [1, 0, -hz], [1, 2, -hz], [-1, 2, -hz]],
    [[hx, 0, -1], [hx, 0, 1], [hx, 2, 1], [hx, 2, -1]], [[-hx, 0, -1], [-hx, 0, 1], [-hx, 2, 1], [-hx, 2, -1]]];
  const pos = [], idx = [];
  for (const q of quads) { const b = pos.length / 3; pos.push(...q.flat()); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const part = { id: 'pen', name: 'Pen', category: 'Bone', positions: new Float32Array(pos), indices: new Uint32Array(idx), min: [-50, 0, -50], max: [50, 2, 50] };
  return { parts: [part], world: g.BodyMarrow.collision([part], null, false), surface: g.BodyMarrowSurface, spawn: { id: 'pen', point: [0, 0, 0], normal: [0, 1, 0], forward: [0, 0, 1] } };
}

// The page's per-tick path: step, wheel spin, telemetry. Returns the finished ride record.
export function recordedRide(arena, input, seconds, { poseEvery = 0, onSample = null } = {}) {
  const r = createRider(arena), spin = [0, 0];
  let rec = null;
  const R = createRecorder({ getConfig: () => ({ preset: 'rider002', label: 'RIDER 002', hz: 240, dt: STEP, params: { ...r.m.p }, body: 'AFTERBURN', terrain: 'test', build: 'evidence' }), onEnd: (x) => { rec = x; } });
  const view = { dt: STEP, cam: {}, camMode: 0, spin, body: 'AFTERBURN' };
  for (let k = 0; k < seconds / STEP; k++) {
    const before = { held: r.stats.held, pinned: r.stats.pinned, rejected: r.stats.rejected };
    const inp = input(r.m.time, r.stats.ridden);
    r.step(inp, STEP); advanceSpin(spin, r.m, STEP); R.tick(r, inp, view, before);
    if (poseEvery && k % poseEvery === 0) afterburnPose(r, arena.world, spin, 0.5);
    if (onSample) onSample(r, k, spin);
  }
  R.end(r, 'evidence end');
  return { rider: r, rec };
}

export async function collect({ qualifyEvery = 60 } = {}) {
  const out = { generated: new Date().toISOString(), integrationHz: 1 / STEP, scale: { auPerMetre: SCALE }, checks: {} };
  const p = presetParams('rider002');

  // 0 — preservation: both accepted implementations and the legacy stack, byte for byte
  const changed = Object.entries(ACCEPTED).filter(([f, h]) => sha(f) !== h).map(([f]) => f);
  out.checks.preservation = {
    acceptedFiles: Object.keys(ACCEPTED).length, changed,
    plantMatchesPR69: sha('experiments/caster/plant.mjs') === PINNED.plant,
    legacyUnchanged: LEGACY.every((f) => sha(f) === PINNED[f]),
    afterburnRig: rigStats(buildRig(p)),
  };

  // 1 — the page's tick path (wheel spin, telemetry, AFTERBURN posing) never touches the ride
  const arena = await femurArena();
  {
    const bare = createRider(arena), input = steeringRider(11);
    const { rider: full } = recordedRide(arena, steeringRider(11), 30, { poseEvery: 8 });
    for (let k = 0; k < 30 / STEP; k++) bare.step(input(bare.m.time, bare.stats.ridden), STEP);
    let maxDiff = 0;
    for (let j = 0; j < 5; j++) maxDiff = Math.max(maxDiff, Math.abs(bare.m.q[j] - full.m.q[j]), Math.abs(bare.m.v[j] - full.m.v[j]));
    const pb = bare.pose(), pf = full.pose();
    for (let j = 0; j < 3; j++) maxDiff = Math.max(maxDiff, Math.abs(pb.P[j] - pf.P[j]), Math.abs(pb.N[j] - pf.N[j]));
    out.checks.readOnly = { seconds: 30, maxStateDifference: maxDiff, statsEqual: JSON.stringify(bare.stats) === JSON.stringify(full.stats), ledgerEqual: JSON.stringify(bare.m.ledger) === JSON.stringify(full.m.ledger) };
  }

  // 2 — on flat exact triangles the 3D pose is AFTERBURN's accepted planar pose, node for node
  {
    const slab = syntheticArena();
    let posErr = 0, axisErr = 0, samples = 0;
    recordedRide(slab, thumbs(2, 120), 10, {
      onSample(r, k, spin) {
        if (k % 24) return;
        const b = r.board(), N = b.normal, G = [b.gimbal[0] - N[0] * HOVER, b.gimbal[1] - N[1] * HOVER, b.gimbal[2] - N[2] * HOVER];
        const q = [0, 0, r.m.q[2], r.m.q[3], r.m.q[4]];
        const planar = worldMatrices(poses(p, q, contacts(r.m), spin, 0.5));
        const mine = afterburnPose(r, slab.world, spin, 0.5).matrices;
        const map = (v, w) => [0, 1, 2].map((i) => (w ? G[i] : 0) + SCALE * (b.E1[i] * v[0] + N[i] * v[1] - b.E2[i] * v[2]));
        for (let n = 0; n < planar.length; n++) {
          const P = planar[n], M = mine[n];
          const o = map([P[12], P[13], P[14]], true);
          posErr = Math.max(posErr, Math.hypot(o[0] - M[12], o[1] - M[13], o[2] - M[14]) / SCALE);
          for (let c = 0; c < 3; c++) { const a = map([P[c * 4], P[c * 4 + 1], P[c * 4 + 2]], false); axisErr = Math.max(axisErr, Math.hypot(a[0] - M[c * 4], a[1] - M[c * 4 + 1], a[2] - M[c * 4 + 2]) / SCALE); }
        }
        samples++;
      },
    });
    out.checks.planarEquivalence = { seconds: 10, samples, nodes: ASSEMBLIES.length, maxNodePositionErrorM: posErr, maxAxisError: axisErr };
  }

  // 3 — AFTERBURN geometry qualified against the femur over scripted rides
  {
    const sm = rigSamples(p), A = { body: [], wheel: [], gap: [], tread: [], travel: [], tilt: [], unsupported: 0, contacts: 0, worstAt: {} };
    const sample = (r, k, spin) => {
      if (k % qualifyEvery) return;
      const q = measure(r, arena.world, sm, spin);
      A.body.push(q.body); A.wheel.push(q.wheel); A.gap.push(q.spineGap);
      if (q.body < 0) A.worstAt[q.bodyAt] = (A.worstAt[q.bodyAt] || 0) + 1;
      for (const s of q.seats) { A.contacts++; if (s.treadError === null) A.unsupported++; else A.tread.push(s.treadError); A.travel.push(s.travel); A.tilt.push(s.bearingTiltDeg); }
    };
    const t0 = performance.now();
    recordedRide(arena, thumbs(2, 120), 20, { onSample: sample });
    for (const seed of [7, 11, 23]) recordedRide(arena, steeringRider(seed), 90, { onSample: sample });
    const cost = performance.now() - t0;
    out.checks.qualification = {
      rides: '20 s straight + 3 × 90 s steering', sampleHz: 240 / qualifyEvery, samples: A.body.length,
      bodyClearanceM: dist(A.body), bodyPenetratingFraction: A.body.filter((x) => x < 0).length / A.body.length, bodyPenetratingBy: A.worstAt,
      wheelClearanceM: dist(A.wheel), spineGapM: dist(A.gap), planarSpineGapM: 0.011609827804565431,
      treadToContactM: dist(A.tread), contactUnsupportedFraction: A.unsupported / A.contacts,
      carriageTravelM: dist(A.travel), bearingTiltDeg: dist(A.tilt), wallMs: cost,
    };
  }

  // 4 — telemetry: classification, immobilization, export
  {
    const row = (rec) => ({ duration: rec.summary.duration, states: rec.summary.states, immobilization: { ...rec.summary.immobilization, list: undefined }, confinedSeconds: rec.summary.confinedSeconds, distance: rec.summary.distance, rejected: rec.summary.rejected, heldSeconds: rec.summary.heldSeconds, samples: rec.summary.samples });
    const straight = recordedRide(arena, thumbs(2, 120), 20).rec;
    const steer = recordedRide(arena, steeringRider(7), 90).rec;
    const wall = recordedRide(syntheticArena({ wallZ: 0.12 }), thumbs(2, 120), 12).rec;
    const pen = recordedRide(penArena(), thumbs(2, 120), 10).rec;
    const csv = toCsv(pen), json = JSON.parse(toJson([pen]));
    const lines = csv.trim().split('\n'), header = lines.findIndex((l) => l === FIELDS.join(','));
    const t0 = performance.now(); const pose = recordedRide(arena, steeringRider(23), 10, { poseEvery: 1 }); const withPose = performance.now() - t0;
    const t1 = performance.now(); recordedRide(arena, steeringRider(23), 10); const withoutPose = performance.now() - t1;
    out.checks.telemetry = {
      fields: FIELDS.length, states: STATES,
      straight: row(straight), steering: row(steer), wall: row(wall), pen: row(pen),
      export: { csvDataRows: lines.length - header - 1, csvHeaderFound: header > 0, jsonColumns: Object.keys(json.rides[0].columns).length, jsonFormat: json.format, samples: pen.summary.samples },
      costMs: { afterburnPosePerFrame: (withPose - withoutPose) / (10 / STEP), recordingPerSimSecond: withoutPose / 10 },
    };
    void pose;
  }
  return out;
}

const f = (x, d = 1) => (Number.isFinite(x) ? (x * 1000).toFixed(d) : '—');   // metres → mm
const pct = (x) => (x * 100).toFixed(2) + '%';

function markdown(e) {
  const c = e.checks, q = c.qualification, t = c.telemetry, L = [];
  L.push('# HOVER BONE / AFTERBURN — measured evidence', '');
  L.push(`Generated by \`node experiments/hoverbone-afterburn/evidence.mjs\` · ${e.generated} · RIDER 002 at ${e.integrationHz} Hz on the real exact-contact stack and the pinned VHF femur. Rider input is a scripted fixture. Lengths are in RIDER 002 metres (1 m = ${e.scale.auPerMetre.toFixed(4)} au).`, '');
  L.push('## Preservation', '', '| Claim | Measurement |', '|---|---|');
  L.push(`| REINCARNATION 001 (971b1a2) and AFTERBURN (8a9cb6e) are untouched | ${c.preservation.acceptedFiles} files hash-pinned · changed: **${c.preservation.changed.length ? c.preservation.changed.join(', ') : 'none'}** |`);
  L.push(`| RIDER 002 plant is PR #69's | \`plant.mjs\` byte-identical: **${c.preservation.plantMatchesPR69}** · legacy contact/camera scripts unchanged: **${c.preservation.legacyUnchanged}** |`);
  L.push(`| Embodiment, wheel spin and telemetry are read-only | 30 s steering ride through the page's tick path vs bare REINCARNATION: max state difference **${c.readOnly.maxStateDifference}**, stats equal **${c.readOnly.statsEqual}**, ledger equal **${c.readOnly.ledgerEqual}** |`);
  L.push(`| On flat ground the 3D rig is AFTERBURN's accepted planar rig | ${c.planarEquivalence.samples} poses × ${c.planarEquivalence.nodes} nodes: max node position error ${c.planarEquivalence.maxNodePositionErrorM.toExponential(1)} m, axis error ${c.planarEquivalence.maxAxisError.toExponential(1)} |`, '');
  L.push(`## AFTERBURN on the femur (${q.rides}, ${q.samples} poses at ${q.sampleHz} Hz)`, '');
  L.push('Contact positions are the plant\'s; the visual rig accommodates them. Each deck hinges on the mechanical hinge and aims its rigid caster seat at the plant\'s caster pivot laid on bone. Each caster sits on that pivot with its trail aimed at the plant\'s contact laid on bone. On this tightly curved shaft, the bone-laid hinge-to-pivot chord rarely equals AFTERBURN\'s rigid length: the difference appears as caster carriage travel along the deck\'s pod slot.', '');
  L.push('| Measure | min | 1% | median | 99% | max |', '|---|---|---|---|---|---|');
  const r = (name, d) => L.push(`| ${name} | ${f(d.min)} | ${f(d.p01)} | ${f(d.p50)} | ${f(d.p99)} | ${f(d.max)} |`);
  r('Body clearance to bone, mm (spine, button, decks, casters, rings)', q.bodyClearanceM);
  r('Wheel clearance to bone, mm (tread meets bone by design)', q.wheelClearanceM);
  r(`Spine-to-deck-shell gap, mm (planar qualification ${f(q.planarSpineGapM)})`, q.spineGapM);
  r('Tread to plant contact on bone, mm', q.treadToContactM);
  r('Caster carriage travel along deck, mm', q.carriageTravelM);
  L.push(`| Caster bearing tilt to deck, ° | ${q.bearingTiltDeg.min.toFixed(1)} | ${q.bearingTiltDeg.p01.toFixed(1)} | ${q.bearingTiltDeg.p50.toFixed(1)} | ${q.bearingTiltDeg.p99.toFixed(1)} | ${q.bearingTiltDeg.max.toFixed(1)} |`, '');
  L.push(`Body penetration in **${pct(q.bodyPenetratingFraction)}** of poses (${Object.entries(q.bodyPenetratingBy).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}). The validated collision envelope is REINCARNATION's (linkage, deck tips, pods); AFTERBURN's lower spine and caster forks sit below it, so rare shallow visual contact is expected and is reported, not hidden. Contact unsupported in ${pct(q.contactUnsupportedFraction)} of contacts.`, '');
  L.push('## Telemetry', '', `${t.fields} channels at 20 Hz. States: ${t.states.join(', ')}.`, '');
  L.push('| Scenario | Distance (m) | riding | slow | lateral | oscillating | stalled | blocked | pinned | held | Immobilized (contact) | Episodes (recovered) |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [name, s] of [['Femur, straight pumping 20 s', t.straight], ['Femur, steering rider 90 s', t.steering], ['Driven into a wall 12 s', t.wall], ['Tight pen 10 s', t.pen]]) {
    const st = s.states, im = s.immobilization;
    L.push(`| ${name} | ${s.distance.toFixed(1)} | ${st.riding} | ${st.slow} | ${st.lateral} | ${st.oscillating} | ${st.stalled} | ${st.blocked} | ${st.pinned} | ${st.held} | ${im.seconds} s (${im.contactSeconds} s) | ${im.episodes} (${im.recovered}) |`);
  }
  L.push('', `Export: CSV ${t.export.csvDataRows} rows for ${t.export.samples} samples; JSON ${t.export.jsonColumns} columns (\`${t.export.jsonFormat}\`). Cost (Node, desktop): AFTERBURN posing ${t.costMs.afterburnPosePerFrame.toFixed(3)} ms per frame; recording ${t.costMs.recordingPerSimSecond.toFixed(1)} ms per simulated second including physics.`, '');
  return L.join('\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const e = await collect({ qualifyEvery: 48 });
  const c = e.checks;
  console.log(JSON.stringify({ preservation: { ...c.preservation, afterburnRig: undefined }, readOnly: c.readOnly, planar: c.planarEquivalence, qual: { samples: c.qualification.samples, bodyPen: c.qualification.bodyPenetratingFraction, bodyMin: c.qualification.bodyClearanceM.min, gapMin: c.qualification.spineGapM.min, tread50: c.qualification.treadToContactM.p50, tread99: c.qualification.treadToContactM.p99, travel50: c.qualification.carriageTravelM.p50, travel99: c.qualification.carriageTravelM.p99 }, telemetry: { straight: c.telemetry.straight.states, pen: c.telemetry.pen.states, penImmob: c.telemetry.pen.immobilization, export: c.telemetry.export, cost: c.telemetry.costMs } }, null, 1));
  const dir = new URL('./evidence/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('evidence.json', dir), JSON.stringify(e, null, 1));
  writeFileSync(new URL('EVIDENCE.md', dir), markdown(e));
}
