// node --test experiments/hoverbone-atlas/atlas.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { memory, envNode, band } from './evidence.mjs';
import { TERRITORIES, loadTerritory, at } from './territory.mjs';
import { rideFromJson } from './spatial.mjs';
import { loadRideWindow, replayCamera } from './continuity-check.mjs';
import { createWedgeWatch } from './wedge.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';

const ev = await memory({ seconds: 20, longSeconds: 90 });
const qual = JSON.parse(readFileSync(new URL('./qualification.json', import.meta.url)));

test('archived REINCARNATION and AFTERBURN, and the AFTERBURN 001 preview, are untouched', () => {
  assert.equal(ev.preservation.archivedFiles, 29);
  assert.deepEqual(ev.preservation.archivedChanged, []);
  assert.ok(ev.preservation.afterburn001Files >= 8);
  assert.deepEqual(ev.preservation.afterburn001Changed, []);
});

test('the femur at 1.0× through the ATLAS provider rides exactly like AFTERBURN (recording, drawing, ghost, lines, sculpture included)', () => {
  assert.equal(ev.preservation.spawnIsAccepted, true);
  assert.equal(ev.preservation.femurOneIdentical, true);
});

test('scale is an exact transformed query: 1.0× is bit-identical, s× is the unscaled world scaled', async () => {
  const t = await loadTerritory('femur', envNode());
  const o = [0.01, 0.4, -0.02], d = [0, -1, 0];
  const h0 = t.base.ray(o, d, 1), h1 = at(t, 1).world.ray(o, d, 1);
  assert.deepEqual(h1, h0);
  const h3 = at(t, 3).world.ray(o.map((v) => v * 3), d, 3);
  assert.ok(Math.abs(h3.distance - 3 * h0.distance) < 1e-12);
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(h3.point[k] - 3 * h0.point[k]) < 1e-12);
  assert.deepEqual(h3.normal, h0.normal);
});

test('every territory band is a contiguous run of admitted, measured scales; presets lie inside it', () => {
  assert.equal(qual.protocol.seeds.length, 5);
  for (const [id, q] of Object.entries(qual.territories)) {
    if (!q.admitted) continue;
    const inBand = q.measured.filter((m) => m.scale >= q.min && m.scale <= q.max);
    assert.ok(inBand.length >= 2, id);
    assert.ok(inBand.every((m) => m.admitted), `${id}: every measured scale in the band is admitted`);
    for (const s of Object.values(q.presets)) { assert.ok(s >= q.min && s <= q.max, `${id} preset ${s}`); assert.ok(q.measured.some((m) => m.scale === s && m.admitted), `${id} preset ${s} is measured`); }
    assert.deepEqual(band(q.measured, id === 'femur' ? 1 : null).lo, q.min);
  }
  assert.equal(qual.territories.femur.presets.ACCEPTED, 1);
  assert.ok(Object.values(qual.territories).filter((q) => q.admitted).length >= 2, 'at least two territories admitted');
});

test('surface anchors rebuild the recorded contacts exactly and remap exactly across scale; nothing bridges a discontinuity', () => {
  for (const [id, m] of Object.entries(ev.territories)) {
    assert.equal(m.poseRowsAligned, true, id);
    assert.ok(m.poseReconstructionMaxErr < 1e-5, `${id} pose ${m.poseReconstructionMaxErr}`);
    assert.ok(m.anchors > 500, id);
    assert.ok(m.anchorReconstructionMaxErrAu < 1e-9, `${id} anchor ${m.anchorReconstructionMaxErrAu}`);
    assert.ok(m.remapMaxErrAu < 1e-9, `${id} remap ${m.remapMaxErrAu}`);
    assert.equal(m.bridgedSegments, 0, id);
    assert.equal(m.roundTrip, true, id);
    assert.equal(m.line.fidelityHere, 'exact');
    assert.equal(m.line.fidelityElsewhere, 'remapped');
  }
});

test('anchors are never fabricated: a point off the surface resolves to nothing', async () => {
  const t = await loadTerritory('femur', envNode()), T = at(t, 1);
  const h = T.world.ray([0.01, 0.4, -0.02], [0, -1, 0], 1);
  const on = T.index.locate(T.def.part, h.point), off = T.index.locate(T.def.part, h.point.map((v, k) => v + h.normal[k] * 0.001));
  assert.ok(on && on.tri >= 0);
  assert.equal(off, null);
});

test('sculptures are valid standalone glTF with PBR materials, Y-up', () => {
  for (const [id, m] of Object.entries(ev.territories)) for (const [style, s] of Object.entries(m.sculpture)) {
    assert.equal(s.ok, true, `${id} ${style}`);
    assert.equal(s.yUp, true);
    assert.ok(s.materials.includes('Ignition') && s.materials.includes('Orchid'));
    if (style === 'OSTEOLOGY') assert.ok(s.materials.includes('Bone') && s.meshes.includes('ANATOMY'));
  }
});

test('long rides: every sample stored, live drawing work bounded', () => {
  const L = ev.longSession;
  assert.ok(L.drawingPoints[0] > 1000);
  assert.ok(L.maxLiveRibbonVertices < 30000 * 6 * 1.2, `${L.maxLiveRibbonVertices}`);
});

test('older AFTERBURN recordings load as such, with no invented spatial data', () => {
  // an AFTERBURN 001 telemetry export (format v1): 81 channels, gimbal path only
  const v1 = { format: 'mapo-dofu/hoverbone-afterburn-telemetry', version: 1, rides: [{ id: 'ride-v1', startedAt: '2026-12-03T00:00:00Z', duration: 0.1, distance: 0.2, columns: { t: [0, 0.05, 0.1], wx: [0, 0.001, 0.002], wy: [0, 0, 0], wz: [0, 0, 0], nx: [0, 0, 0], ny: [1, 1, 1], nz: [0, 0, 0] } }] };
  const [r] = rideFromJson(JSON.stringify(v1));
  assert.equal(r.legacy, true);
  assert.equal(r.version, 1);
  assert.equal(r.spatial, null);
  assert.equal(r.summary.territory, 'femur');
  assert.equal(r.columns.wx.length, 3);
  assert.throws(() => rideFromJson(JSON.stringify({ format: 'mapo-dofu/hoverbone-atlas-ride', version: 99 })), /newer/);
});

test('no propulsion, steering, flight, escape or recovery is introduced, and nothing writes mechanics', () => {
  for (const f of ['territory.mjs', 'terrain-intel.mjs', 'spatial.mjs', 'drawing.mjs', 'lines.mjs', 'sculpture.mjs', 'imprint.mjs', 'app.mjs', 'store.mjs', 'continuity.mjs', 'wedge.mjs']) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const banned of ['thrust', 'targetSpeed', 'targetVelocity', 'boost', 'autopilot', 'assist', 'RHYTHM', 'steerToward', 'createImpulse', 'recover\\(', 'escape\\(', 'gravity', 'm\\.v\\[\\d\\]\\s*=[^=]', 'm\\.q\\[\\d\\]\\s*=[^=]', 'stats\\.\\w+\\s*=[^=]', 'm\\.p\\.\\w+\\s*=[^=]']) {
      assert.ok(!new RegExp(banned).test(src), `${f} matches ${banned}`);
    }
  }
  assert.ok(Object.keys(TERRITORIES).length === 3);
});

test('CONTINUITY: the iPhone cranium 3× camera cuts (1:44.30, 1:44.70) present as clear swings; the rig and the carve are untouched', async () => {
  const ride = loadRideWindow(new URL('./evidence/iphone-cranium3x-20261203.json', import.meta.url));
  // The fixture is the phone's own record: two between-sample turns of 45° and 30°, nothing else above 12°.
  const recorded = ride.recorded = ride.rows.slice(1).map((r, k) => ({ t: r.t, deg: Math.acos(Math.min(1, r.camBx * ride.rows[k].camBx + r.camBy * ride.rows[k].camBy + r.camBz * ride.rows[k].camBz)) * 180 / Math.PI }));
  assert.deepEqual(recorded.filter((x) => x.deg > 12).map((x) => [+x.t.toFixed(2), Math.round(x.deg)]), [[104.3, 45], [104.7, 30]]);
  assert.ok(ride.rows.every((r) => r.rejected === 0) && ride.rows.slice(1).every((r) => r.frameMs < 20));
  const t = await loadTerritory('cranium', envNode()), T = at(t, 3);
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const r = replayCamera(T, ride, { width, height });
    // The accepted rig, replayed on the same board path, cuts in the same place.
    const rigSnaps = r.rig.sampled.filter((x) => x.deg > 12 && x.t > 104.2 && x.t < 104.8);
    assert.ok(rigSnaps.length >= 1 && Math.max(...rigSnaps.map((x) => x.deg)) > 30, `rig snaps ${JSON.stringify(rigSnaps)}`);
    assert.ok(r.rig.cuts.some((c) => c > 104.2 && c < 104.8));
    // Presented: no between-sample turn above 12°, no frame-to-frame turn above 3.5°, bone never between lens and board.
    assert.ok(Math.max(...r.shown.sampled.map((x) => x.deg)) <= 12, `shown max ${Math.max(...r.shown.sampled.map((x) => x.deg))}`);
    assert.ok(r.shown.perFrame <= 3.5, `per frame ${r.shown.perFrame}`);
    assert.equal(r.shown.blocked, 0);
    assert.ok(r.shown.swings.length >= 1);
    // Everywhere else the presented camera is the rig's camera, value for value.
    assert.ok(r.shown.altered < 1.5, `altered ${r.shown.altered}s`);
    for (const f of r.frames) if (!f.swing) assert.deepEqual(f.shown, f.rig);
  }
  // IMMERSIVE does not cut on this path and is passed through untouched.
  const im = replayCamera(T, ride, { mode: 'IMMERSIVE', anchor: '' });
  assert.equal(im.shown.altered, 0);
});

test('WEDGE WATCH: the iPhone occipital pocket (cranium 2.5×) is noticed after 2 s; ordinary riding never is; the rider is only read', async () => {
  const D = Math.PI / 180;
  const pump = (t) => { const s = Math.sin(2 * Math.PI * 2 * t); return [{ engaged: true, u: s }, { engaged: true, u: -s }]; };
  const ride = (T, spawn, seconds, deck, watch) => {
    const r = createRider({ world: T.world, surface: T.surface, spawn });
    if (deck) { r.m.q[3] = deck[0]; r.m.q[4] = deck[1]; }
    let fired = null, k = 0;
    for (let f = 0; f < seconds * 60; f++) {        // 60 Hz frames of 4 rider steps, as on the phone
      for (let j = 0; j < 4; j++, k++) r.step(pump(k * STEP), STEP);
      if (watch) { const w = watch.update(r.stats, r.visual().p, true, 1 / 60); if (w && w.wedged && fired === null) fired = (f + 1) / 60; }
    }
    return { r, fired };
  };
  // The pocket, at the pose the phone recorded at 42 s (still pinned when the ride ended).
  const cr = at(await loadTerritory('cranium', envNode()), 2.5);
  const pocket = { id: cr.def.part, q: [0.404802, -0.612745, -0.088874], normal: [0.78587, -0.222861, -0.576837], forward: [0.55935, 0.653944, 0.509396] };
  const deck = [-8.985134 * D, 1.578267 * D];
  const watched = ride(cr, pocket, 3, deck, createWedgeWatch()), bare = ride(cr, pocket, 3, deck, null);
  assert.ok(watched.fired >= 2.0 && watched.fired <= 2.1, `fired at ${watched.fired}`);
  assert.deepEqual(watched.r.m.q, bare.r.m.q);                       // watching changes nothing
  assert.deepEqual(watched.r.visual(), bare.r.visual());
  // Ordinary riding from the validated spawns never trips it.
  for (const [id, scale] of [['femur', 1], ['cranium', 3], ['ilium', 4]]) {
    const T = at(await loadTerritory(id, envNode()), scale);
    const { namedSpawns } = await import('./terrain-intel.mjs');
    const sp = namedSpawns(T)[0].spawn;
    assert.equal(ride(T, sp, 20, null, createWedgeWatch()).fired, null, `${id} ${scale}×`);
  }
});
