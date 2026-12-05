// HOVER BONE / ATLAS — measured evidence.
//   node experiments/hoverbone-atlas/evidence.mjs qualify <femur|ilium|cranium>   (slow: riding grid)
//   node experiments/hoverbone-atlas/evidence.mjs assemble                       (bands, presets, qualification.json)
//   node experiments/hoverbone-atlas/evidence.mjs memory                         (preservation, spatial memory, sculpture)
// Scripted fixtures ride the unchanged RIDER 002. The playable page only uses touches.
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadLegacy, fetchBytes, femurArena } from '../reincarnation/node-legacy.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';
import { thumbs, steeringRider } from '../reincarnation/evidence.mjs';
import { createRecorder } from '../hoverbone-afterburn/ride-telemetry.mjs';
import { advanceSpin, afterburnPose } from '../hoverbone-afterburn/afterburn-pose.mjs';
import { ACCEPTED } from '../hoverbone-afterburn/accepted.mjs';
import { TERRITORIES, loadTerritory, at } from './territory.mjs';
import { namedSpawns, survey, vertexNormals } from './terrain-intel.mjs';
import { qualify, ADMISSION } from './qualify-atlas.mjs';
import { createAtlasRecorder, framesFromPose, anchorToWorld, rideToJson, rideFromJson, POSE_FIELDS, SPACING, BREAK } from './spatial.mjs';
import { makeLine, lineToJson, lineFromJson, fidelity } from './lines.mjs';
import { buildSculpture, writeGLB, validateGLB, STYLES, strips } from './sculpture.mjs';
import { ghostPoseAt, createTrailLayer } from './drawing.mjs';

const HERE = new URL('./', import.meta.url), ROOT = new URL('../../', import.meta.url), EV = new URL('./evidence/', import.meta.url);
const sha = (path) => createHash('sha256').update(readFileSync(new URL(path, ROOT))).digest('hex');
export const GRID = { femur: [0.5, 0.75, 0.9, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8], ilium: [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 8], cranium: [2, 2.5, 2.75, 3, 3.5, 4, 4.5, 5, 6, 8] };
export const SEEDS = [7, 11, 23, 31, 47];
// AFTERBURN 001 (2a80f00, PR #71), the playable predecessor, hash-pinned in addition to the
// two archived implementations ACCEPTED already pins.
export const AFTERBURN_001 = ['afterburn-pose.mjs', 'qualify.mjs', 'ride-telemetry.mjs', 'ride-store.mjs', 'renderer.mjs', 'app.mjs', 'index.html', 'accepted.mjs'];

export function envNode() { const g = loadLegacy(); return { VHF: g.BodyVHF, fetchBytes, Marrow: g.BodyMarrow, MarrowRide: g.BodyMarrowRide, MarrowSurface: g.BodyMarrowSurface }; }

// ------------------------------------------------------------ qualification grid
async function qualifyTerritory(id) {
  const t = await loadTerritory(id, envNode()), rows = [];
  for (const s of GRID[id]) {
    const q = qualify(t, s, { seconds: 30, seeds: SEEDS });
    rows.push({ scale: s, admitted: q.admitted, fails: q.fails || [q.reason], survey: q.survey, spawns: q.spawns, ...(q.aggregate || {}) });
    console.log(id, s, q.admitted ? 'ADMIT' : 'fail ' + (q.fails || [q.reason]).join('+'));
  }
  mkdirSync(EV, { recursive: true });
  writeFileSync(new URL(`qualify-${id}.json`, EV), JSON.stringify({ territory: id, seeds: SEEDS, seconds: 30, straight: 20, admission: ADMISSION, triangles: t.triangles, digest: t.digests[t.def.part], source: `${t.source.label} · ${t.source.license} · doi:${t.source.doi}`, rows }, null, 1));
}

// Contiguous admitted band containing the anchor scale; presets from the band.
export function band(rows, anchor) {
  const ok = rows.map((r) => r.admitted), i0 = rows.findIndex((r) => Math.abs(r.scale - anchor) < 1e-9);
  let k = i0 >= 0 && ok[i0] ? i0 : rows.findIndex((r) => r.admitted);
  if (k < 0) return null;
  // the longest contiguous admitted run (by log-span), preferring the one holding the anchor
  const runs = []; let a = null;
  rows.forEach((r, i) => { if (r.admitted) { if (a === null) a = i; } else if (a !== null) { runs.push([a, i - 1]); a = null; } });
  if (a !== null) runs.push([a, rows.length - 1]);
  const hold = runs.find(([x, y]) => i0 >= x && i0 <= y);
  const best = hold || runs.sort((p, q) => Math.log(rows[q[1]].scale / rows[q[0]].scale) - Math.log(rows[p[1]].scale / rows[p[0]].scale))[0];
  return { lo: rows[best[0]].scale, hi: rows[best[1]].scale, members: rows.slice(best[0], best[1] + 1) };
}

function assemble() {
  const out = { generated: new Date().toISOString(), protocol: { seeds: SEEDS, steeringSeconds: 30, straightSeconds: 20, admission: ADMISSION, rider: 'RIDER 002 (REINCARNATION 001, unchanged)', note: 'A scale is admitted only on its own measurements. The continuous band is the contiguous run of admitted grid scales; presets are its ends and the admitted grid scale nearest its logarithmic midpoint.' }, territories: {} };
  for (const id of Object.keys(TERRITORIES)) {
    const f = new URL(`qualify-${id}.json`, EV);
    if (!existsSync(f)) { out.territories[id] = { admitted: false, reason: 'not measured' }; continue; }
    const q = JSON.parse(readFileSync(f)), b = band(q.rows, id === 'femur' ? 1 : null);
    if (!b) { out.territories[id] = { admitted: false, reason: 'no admitted scale', measured: q.rows }; continue; }
    const mid = Math.sqrt(b.lo * b.hi), free = b.members.reduce((x, r) => (Math.abs(Math.log(r.scale / mid)) < Math.abs(Math.log(x.scale / mid)) ? r : x)).scale;
    const presets = { TECHNICAL: b.lo, ...(id === 'femur' && b.lo <= 1 && b.hi >= 1 ? { ACCEPTED: 1 } : {}), FREESTYLE: free, MONUMENTAL: b.hi };
    out.territories[id] = {
      admitted: true, min: b.lo, max: b.hi, presets, default: id === 'femur' ? 'ACCEPTED' : 'FREESTYLE', triangles: q.triangles, digest: q.digest, source: q.source,
      spawns: (q.rows.find((r) => r.scale === presets[id === 'femur' ? 'ACCEPTED' : 'FREESTYLE']) || q.rows[0]).spawns.map((s) => s.name),
      measured: q.rows.map((r) => ({ scale: r.scale, admitted: r.admitted, fails: r.admitted ? [] : r.fails, meanSpeed: r.meanSpeed, ridden: r.ridden, heldFraction: r.heldFraction, rejectionsPerSecond: r.rejectionsPerSecond, contactImmobileFraction: r.contactImmobileFraction, immobileEpisodes: r.immobileEpisodes, recovered: r.recovered, support: r.support, closureFraction: r.closureFraction, cpuMsPerSimSecond: r.cpuMsPerSimSecond, bodyClipFraction: r.bodyClipFraction, deepestClipM: r.deepestClipM, kL50: r.survey?.kL50, rideableFraction: r.survey?.rideableFraction })),
      excluded: q.rows.filter((r) => r.scale < b.lo || r.scale > b.hi).map((r) => ({ scale: r.scale, admitted: r.admitted, fails: r.fails })),
    };
  }
  writeFileSync(new URL('qualification.json', HERE), JSON.stringify(out, null, 1));
  return out;
}

// ------------------------------------------------------------ preservation + spatial memory
function tickRide(r, input, seconds, onTick) {
  const spin = [0, 0];
  for (let k = 0; k < seconds / STEP; k++) {
    const before = { held: r.stats.held, pinned: r.stats.pinned, rejected: r.stats.rejected }, inp = input(r.m.time, r.stats.ridden);
    r.step(inp, STEP); advanceSpin(spin, r.m, STEP); if (onTick) onTick(inp, before, spin, k);
  }
}
const stateOf = (r) => JSON.stringify({ q: [...r.m.q], v: [...r.m.v], P: r.pose().P, N: r.pose().N, E1: r.pose().E1, stats: r.stats, ledger: r.m.ledger });

export async function memory({ seconds = 30, longSeconds = 600 } = {}) {
  const env = envNode(), ev = { generated: new Date().toISOString() };
  // 1. preservation
  const changed = Object.entries(ACCEPTED).filter(([f, h]) => sha(f) !== h).map(([f]) => f);
  const pins = JSON.parse(readFileSync(new URL('afterburn-001-pins.json', HERE)));
  const changed001 = Object.entries(pins).filter(([f, h]) => sha(f) !== h).map(([f]) => f);
  // canonical femur 1.0 through the ATLAS provider ≡ AFTERBURN's accepted fixture path
  const fa = await femurArena(), ft = await loadTerritory('femur', env), F1 = at(ft, 1), crest = namedSpawns(F1, survey(F1, 120))[0];
  const a = createRider(fa), b = createRider({ world: F1.world, surface: F1.surface, spawn: crest.spawn });
  tickRide(a, steeringRider(11), seconds);
  // b runs through everything the ATLAS page does each tick: telemetry, spatial memory, drawing, posing, ghost, lines
  let rec = null; const R = createAtlasRecorder({ getConfig: () => ({ dt: STEP, spawn: { name: crest.name } }), getTerritory: () => F1, onEnd: (x) => { rec = x; } });
  tickRide(b, steeringRider(11), seconds, (inp, before, spin, k) => { R.tick(b, inp, { dt: STEP, cam: {}, spin, body: 'AFTERBURN' }, before); b.regions(); if (k % 4 === 0) afterburnPose(b, F1.world, spin, 0.5); });
  R.end(b, 'evidence');
  const ln = makeLine(rec, 2, 12); buildSculpture({ contacts: rec.spatial.contacts, style: 'KINETIC' }); ghostPoseAt(rec.spatial, 5, b.m.p); lineFromJson(lineToJson(ln));
  ev.preservation = {
    archivedFiles: Object.keys(ACCEPTED).length, archivedChanged: changed, afterburn001Files: Object.keys(pins).length, afterburn001Changed: changed001,
    spawnIsAccepted: crest.accepted === true && crest.name === 'ANTERIOR CREST',
    femurOneIdentical: stateOf(a) === stateOf(b), seconds,
  };
  // 2. spatial memory on every territory at its freestyle scale
  const qual = JSON.parse(readFileSync(new URL('qualification.json', HERE)));
  ev.territories = {};
  for (const id of Object.keys(TERRITORIES)) {
    const q = qual.territories[id]; if (!q?.admitted) continue;
    const t = await loadTerritory(id, env), s = q.presets.FREESTYLE, T = at(t, s), sp = namedSpawns(T, survey(T, 120))[0];
    const r = createRider({ world: T.world, surface: T.surface, spawn: sp.spawn });
    let rr = null, poseErr = 0, poseN = 0; const RR = createAtlasRecorder({ getConfig: () => ({ dt: STEP, spawn: { name: sp.name } }), getTerritory: () => T, onEnd: (x) => { rr = x; } });
    let lastPose = -1;
    tickRide(r, steeringRider(23), seconds, (inp, before, spin) => {
      RR.tick(r, inp, { dt: STEP, cam: {}, spin, body: 'AFTERBURN' }, before);
      const tr = RR.spatial; if (!tr) return;
      const n = tr.pose.t.length;
      if (n !== lastPose) {    // a pose row was just taken: the live pose must equal its reconstruction
        lastPose = n; const row = Object.fromEntries(POSE_FIELDS.map((f) => [f, tr.pose[f].get(n - 1)]));
        const fr = framesFromPose(row, r.m.p), live = afterburnPose(r, T.world, spin, row.tension).frames;
        for (let i = 0; i < fr.length; i++) for (const k of ['o', 'X', 'Y', 'Z']) poseErr = Math.max(poseErr, Math.hypot(...[0, 1, 2].map((j) => fr[i][k][j] - live[i][k][j])));
        poseN++;
      }
    });
    RR.end(r, 'evidence');
    const spx = rr.spatial;
    let anchorErr = 0, anchors = 0, unanchored = 0, bridge = 0, remapErr = 0;
    const T2 = at(t, s * 1.5);
    for (const c of spx.contacts) {
      for (let i = 0; i < c.t.length; i++) {
        if (!(c.tri[i] >= 0)) { unanchored++; continue; }
        const w = anchorToWorld(T, t.def.part, c.tri[i], c.b1[i], c.b2[i]); anchorErr = Math.max(anchorErr, Math.hypot(w[0] - c.x[i], w[1] - c.y[i], w[2] - c.z[i])); anchors++;
        const w2 = anchorToWorld(T2, t.def.part, c.tri[i], c.b1[i], c.b2[i]); remapErr = Math.max(remapErr, Math.hypot(w2[0] - c.x[i] * 1.5, w2[1] - c.y[i] * 1.5, w2[2] - c.z[i] * 1.5));
      }
      for (const st of strips(c)) for (let k = 1; k < st.idx.length; k++) { const i = st.idx[k - 1], j = st.idx[k]; if (Math.hypot(c.x[j] - c.x[i], c.y[j] - c.y[i], c.z[j] - c.z[i]) > BREAK * SPACING) bridge++; }
    }
    const json = rideToJson(rr), back = rideFromJson(json)[0];
    const roundTrip = back.spatial.contacts.every((c, i) => c.x.length === spx.contacts[i].x.length && Math.abs(c.x[7] - spx.contacts[i].x[7]) < 1e-6) && back.columns.t.length === rr.columns.t.length;
    const line = makeLine(rr, 4, 20, { title: 'evidence' }), lb = lineFromJson(lineToJson(line));
    const sculpt = {};
    for (const style of STYLES) {
      const p = T.parts[0], pos = new Float32Array(p.positions.length); for (let i = 0; i < pos.length; i++) pos[i] = p.positions[i] * s;
      const meshes = buildSculpture({ contacts: spx.contacts, style, anatomy: style === 'OSTEOLOGY' ? { pos, nrm: vertexNormals(p), idx: p.indices } : null });
      const glb = writeGLB(meshes, { copyright: 'evidence', extras: { style, territory: id, worldScale: s } }), v = validateGLB(glb);
      mkdirSync(new URL('sculpture/', EV), { recursive: true });
      if (style !== 'OSTEOLOGY' && id === 'femur') writeFileSync(new URL(`sculpture/${id}-${style.replace(' ', '-').toLowerCase()}.glb`, EV), glb);
      const P = v.json.accessors[v.json.meshes[v.json.meshes.length - 1].primitives[0].attributes.POSITION];
      sculpt[style] = { ok: v.ok, triangles: v.triangles, bytes: v.bytes, materials: v.materials, meshes: v.meshes, yUp: v.json.asset.extras.up === '+Y', extentM: P.max.map((x, k) => +(x - P.min[k]).toFixed(4)) };
    }
    ev.territories[id] = {
      scale: s, spawn: sp.name, rows: rr.columns.t.length, poseRows: spx.pose.t.length, poseRowsAligned: rr.columns.t.length === spx.pose.t.length,
      poseReconstructionMaxErr: poseErr, poseChecks: poseN, drawingPoints: spx.contacts.map((c) => c.t.length), segments: spx.contacts.map((c) => strips(c).length),
      discontinuities: spx.discontinuities.length, anchors, unanchored, anchorReconstructionMaxErrAu: anchorErr, remapTo: s * 1.5, remapMaxErrAu: remapErr, bridgedSegments: bridge,
      anchorMisses: spx.anchorMisses, jsonBytes: json.length, roundTrip, line: { duration: lb.duration, distance: lb.distance, poseRows: lb.spatial.pose.t.length, fidelityHere: fidelity(lb.identity, T).mode, fidelityElsewhere: fidelity(lb.identity, T2).mode },
      sculpture: sculpt,
    };
  }
  // 3. long session: a 10-minute ride's storage and bounded live-drawing work (headless renderer)
  {
    const t = await loadTerritory('femur', env), T = at(t, 2.5), sp = namedSpawns(T, survey(T, 80))[0];
    const r = createRider({ world: T.world, surface: T.surface, spawn: sp.spawn });
    let rr = null, chunks = 0, live = 0; const RR = createAtlasRecorder({ getConfig: () => ({ dt: STEP }), getTerritory: () => T, onEnd: (x) => { rr = x; } });
    const fake = { trailPage: (cap) => { chunks++; let used = 0; return { vao: {}, capacity: cap, write(o, P) { const end = o + P.length / 3; if (end > used) { live += end - used; used = end; } }, dispose() { live -= used; used = 0; } }; } };
    const layer = createTrailLayer(fake, { color: [1, 1, 1] });
    let maxLive = 0, last = null, seg = 0, step = 0, maxDraws = 0;
    tickRide(r, steeringRider(7), longSeconds, (inp, before, spin) => {
      RR.tick(r, inp, { dt: STEP, cam: {}, spin, body: 'AFTERBURN' }, before);
      const g = r.regions()[0]; if (g.supported) { if (!last || Math.hypot(g.point[0] - last[0], g.point[1] - last[1], g.point[2] - last[2]) >= SPACING) { layer.add(g.point, g.normal, r.m.time, seg); last = g.point; } } else if (last) { last = null; seg++; }
      maxLive = Math.max(maxLive, live);
      if (++step % 4 === 0) maxDraws = Math.max(maxDraws, layer.items().length);   // draw calls per frame at 60 Hz
    });
    RR.end(r, 'evidence');
    const json = rideToJson(rr), bin = rr.spatial.contacts.reduce((n, c) => n + Object.values(c).reduce((m, v) => m + v.byteLength, 0), 0) + Object.values(rr.spatial.pose).reduce((m, v) => m + v.byteLength, 0);
    ev.longSession = { seconds: longSeconds, ridden: r.stats.ridden, drawingPoints: rr.spatial.contacts.map((c) => c.t.length), storedBytes: bin, jsonBytes: json.length, liveLayerPoints: layer.points, liveLayerStride: layer.stride, maxLiveRibbonVertices: maxLive, chunksBaked: chunks, pagesAllocated: chunks, maxDrawsPerFrame: maxDraws };
  }
  writeFileSync(new URL('memory.json', EV), JSON.stringify(ev, null, 1));
  return ev;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'pins') { const out = Object.fromEntries(AFTERBURN_001.map((f) => [`experiments/hoverbone-afterburn/${f}`, sha(`experiments/hoverbone-afterburn/${f}`)])); writeFileSync(new URL('afterburn-001-pins.json', HERE), JSON.stringify(out, null, 1)); console.log(out); }
  if (cmd === 'qualify') await qualifyTerritory(arg);
  if (cmd === 'assemble') console.log(JSON.stringify(Object.fromEntries(Object.entries(assemble().territories).map(([k, v]) => [k, v.admitted ? { min: v.min, max: v.max, presets: v.presets, excluded: v.excluded } : v])), null, 1));
  if (cmd === 'memory') { const ev = await memory(); console.log(JSON.stringify(ev, (k, v) => (typeof v === 'number' ? +v.toPrecision(4) : v), 1)); }
}

// ------------------------------------------------------------ report
export function report() {
  const q = JSON.parse(readFileSync(new URL('qualification.json', HERE))), m = JSON.parse(readFileSync(new URL('memory.json', EV)));
  const pct = (x) => (x * 100).toFixed(1) + '%', f2 = (x) => (x == null ? '—' : x.toFixed(2)), L = [];
  L.push('# HOVER BONE / ATLAS — measured evidence', '', `Generated by \`node experiments/hoverbone-atlas/evidence.mjs report\` from \`evidence/qualify-*.json\` and \`evidence/memory.json\`. Scripted fixtures ride the unchanged RIDER 002 (REINCARNATION 001) at 240 Hz on the real exact-contact stack. The playable page only uses touches.`, '');
  L.push('## Preservation', '', '| Claim | Measurement |', '|---|---|');
  L.push(`| Archived REINCARNATION 001 (971b1a2) and CASTER AFTERBURN (8a9cb6e) untouched | ${m.preservation.archivedFiles} files hash-pinned · changed: **${m.preservation.archivedChanged.length || 'none'}** |`);
  L.push(`| AFTERBURN 001 preview (2a80f00, PR #71) untouched | ${m.preservation.afterburn001Files} files hash-pinned · changed: **${m.preservation.afterburn001Changed.length || 'none'}** |`);
  L.push(`| Femur 1.0× through the ATLAS provider ≡ AFTERBURN's accepted ride | ${m.preservation.seconds} s steering fixture, ATLAS tick path (recording, spatial memory, drawing, posing, ghost, line, sculpture) vs REINCARNATION's femur arena: identical state **${m.preservation.femurOneIdentical}** · accepted spawn **${m.preservation.spawnIsAccepted}** |`, '');
  L.push('## Territories and scale', '', q.protocol.note, `Admission (fixed before measuring): held ≤ ${pct(q.protocol.admission.heldFraction)}, mean speed ≥ ${q.protocol.admission.minMeanSpeed} m/s, energy closure ≤ ${q.protocol.admission.maxClosureFraction * 100}% of rider work, both contacts supported ≥ ${pct(q.protocol.admission.minSupport)} of ticks, contact immobilization ≤ ${pct(q.protocol.admission.maxContactImmobileFraction)}. Per scale: 20 s straight pumping + ${q.protocol.seeds.length} scripted steering riders × ${q.protocol.steeringSeconds} s from the territory's first named spawn.`, '');
  for (const [id, t] of Object.entries(q.territories)) {
    if (!t.admitted) { L.push(`### ${id.toUpperCase()} — not admitted (${t.reason})`, ''); continue; }
    L.push(`### ${id.toUpperCase()} — band ${t.min}× – ${t.max}× · presets ${Object.entries(t.presets).map(([k, v]) => `${k} ${v}×`).join(' · ')}`, '', `${t.triangles.toLocaleString()} triangles · ${t.source} · spawns ${t.spawns.join(', ')}`, '');
    L.push('| Scale | Admitted | Mean m/s | Held | Rejections/s | Contact-immobile | Episodes (recovered) | Support | Energy closure | Visual clip | Deepest clip (mm) | κL₅₀ | Rideable | CPU ms/sim-s |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const r of t.measured) L.push(`| ${r.scale}× ${r.scale >= t.min && r.scale <= t.max ? '' : '(outside band)'} | ${r.admitted ? 'yes' : 'no · ' + r.fails.join(', ')} | ${f2(r.meanSpeed)} | ${pct(r.heldFraction)} | ${f2(r.rejectionsPerSecond)} | ${pct(r.contactImmobileFraction)} | ${r.immobileEpisodes} (${r.recovered}) | ${pct(r.support)} | ${(r.closureFraction * 100).toFixed(3)}% | ${r.bodyClipFraction == null ? '—' : pct(r.bodyClipFraction)} | ${(r.deepestClipM * 1000).toFixed(0)} | ${f2(r.kL50)} | ${pct(r.rideableFraction)} | ${r.cpuMsPerSimSecond.toFixed(0)} |`);
    L.push('');
  }
  L.push('κL₅₀ is the median of the largest principal curvature × half the vehicle footprint over rideable probes: the dimensionless measure of how strongly the anatomy curves under the instrument at that scale. Visual clip is AFTERBURN\'s rendered body against bone (sampled 1 Hz); mechanical penetration is governed separately by the unchanged collision response.', '');
  L.push('## Spatial memory', '', '| Territory @ scale | Pose rows aligned | Pose reconstruction | Anchors (unanchored) | Anchor rebuild error | Remap error (to 1.5× scale) | Bridged segments | Round trip | Line here / elsewhere |', '|---|---|---|---|---|---|---|---|---|');
  for (const [id, t] of Object.entries(m.territories)) L.push(`| ${id} @ ${t.scale}× | ${t.poseRowsAligned} (${t.rows}) | ${t.poseReconstructionMaxErr.toExponential(1)} au over ${t.poseChecks} rows | ${t.anchors} (${t.unanchored}) | ${t.anchorReconstructionMaxErrAu.toExponential(1)} au | ${t.remapMaxErrAu.toExponential(1)} au | ${t.bridgedSegments} | ${t.roundTrip} | ${t.line.fidelityHere} / ${t.line.fidelityElsewhere} |`);
  const ls = m.longSession;
  L.push('', `Long session: ${ls.seconds} s, ${ls.ridden.toFixed(0)} m ridden · ${ls.drawingPoints.join(' + ')} drawing points stored · ${(ls.storedBytes / 1e6).toFixed(1)} MB stored (typed arrays) · ${(ls.jsonBytes / 1e6).toFixed(1)} MB as JSON · live drawing re-baked at stride ${ls.liveLayerStride}, at most ${ls.maxLiveRibbonVertices.toLocaleString()} ribbon vertices on the GPU.`, '');
  L.push('## Sculpture', '', '| Territory | Style | Valid | Triangles | MB | Extent (m) |', '|---|---|---|---|---|---|');
  for (const [id, t] of Object.entries(m.territories)) for (const [s, x] of Object.entries(t.sculpture)) L.push(`| ${id} | ${s} | ${x.ok} | ${x.triangles.toLocaleString()} | ${(x.bytes / 1e6).toFixed(1)} | ${x.extentM.join(' × ')} |`);
  L.push('', 'Also checked with the Khronos glTF Validator 2.0.0-dev.3.10: 0 errors, 0 warnings, 0 infos for DUAL TRACE, KINETIC and OSTEOLOGY, and for a GLB exported from the page in emulation. Femur sculptures are in `evidence/sculpture/`.', '');
  writeFileSync(new URL('EVIDENCE.md', EV), L.join('\n'));
}
if (isMain && process.argv[2] === 'report') report();
