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
  for (const f of ['territory.mjs', 'terrain-intel.mjs', 'spatial.mjs', 'drawing.mjs', 'lines.mjs', 'sculpture.mjs', 'imprint.mjs', 'app.mjs', 'store.mjs', 'continuity.mjs', 'wedge.mjs', 'diagnostics.mjs', 'input.mjs', 'gamepad.mjs']) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const banned of ['thrust', 'targetSpeed', 'targetVelocity', 'boost', 'autopilot', 'assist', 'RHYTHM', 'steerToward', 'createImpulse', 'recover\\(', 'escape\\(', 'gravity', 'm\\.v\\[\\d\\]\\s*=[^=]', 'm\\.q\\[\\d\\]\\s*=[^=]', 'stats\\.\\w+\\s*=[^=]', 'm\\.p\\.\\w+\\s*=[^=]']) {
      assert.ok(!new RegExp(banned).test(src), `${f} matches ${banned}`);
    }
  }
  assert.ok(Object.keys(TERRITORIES).length === 3);
});

test('CONTINUITY: the iPhone cranium 3× camera cuts (1:44.30, 1:44.70) never reach the screen: rotation bounded, sightline clear, rig untouched', async () => {
  const ride = loadRideWindow(new URL('./evidence/iphone-cranium3x-20261203.json', import.meta.url));
  // The fixture is the phone's own record: two between-sample turns of 45° and 30°, nothing else above 12°.
  const recorded = ride.rows.slice(1).map((r, k) => ({ t: r.t, deg: Math.acos(Math.min(1, r.camBx * ride.rows[k].camBx + r.camBy * ride.rows[k].camBy + r.camBz * ride.rows[k].camBz)) * 180 / Math.PI }));
  assert.deepEqual(recorded.filter((x) => x.deg > 12).map((x) => [+x.t.toFixed(2), Math.round(x.deg)]), [[104.3, 45], [104.7, 30]]);
  assert.ok(ride.rows.every((r) => r.rejected === 0) && ride.rows.slice(1).every((r) => r.frameMs < 20));
  const t = await loadTerritory('cranium', envNode()), T = at(t, 3);
  for (const [mode, anchor, width, height] of [['STEADY', 'contact', 390, 844], ['STEADY', 'contact', 844, 390], ['IMMERSIVE', '', 390, 844]]) {
    const r = replayCamera(T, ride, { mode, anchor, width, height });
    if (mode === 'STEADY') {
      // The accepted rig, replayed on the same board path, still cuts in the same place.
      const rigSnaps = r.rig.sampled.filter((x) => x.deg > 12 && x.t > 104.2 && x.t < 104.8);
      assert.ok(rigSnaps.length >= 1 && Math.max(...rigSnaps.map((x) => x.deg)) > 30, `rig snaps ${JSON.stringify(rigSnaps)}`);
    }
    // Presented: never more than the hard bound per frame, nothing above 12° between samples, no bone on the sightline.
    assert.ok(r.shown.perFrame <= 2.7, `${mode} per frame ${r.shown.perFrame}`);
    assert.ok(Math.max(...r.shown.sampled.map((x) => x.deg)) <= 12, `${mode} shown max ${Math.max(...r.shown.sampled.map((x) => x.deg))}`);
    assert.equal(r.shown.blocked, 0);
    // Wherever CONTINUITY passes the rig through, the presented camera is the rig's, value for value.
    for (const f of r.frames) if (!f.swing) assert.deepEqual(f.shown, f.rig);
    assert.ok(r.shown.altered < 3, `altered ${r.shown.altered}s of 11 s`);
  }
});

test('CONTINUITY: the QA stress cuts (cranium 3× VERTEX CINEMA 56.9°, cranium 2.5× OCCIPITAL IMMERSIVE 133.5°) are rotation-bounded; covered frames open the cutaway', async () => {
  // Same seeded rides as the QA sweep (24 s, "short" input), RIDER 002 unchanged, at 60 Hz.
  const { namedSpawns, survey } = await import('./terrain-intel.mjs');
  const { createContinuity, turnAngle } = await import('./continuity.mjs');
  const rows = (m) => [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)];
  for (const [scale, name, mode, w, h, rawAtLeast] of [[3, 'VERTEX', 'STEADY', 390, 844, 50], [3, 'VERTEX', 'STEADY', 844, 390, 50], [2.5, 'OCCIPITAL', 'IMMERSIVE', 844, 390, 120]]) {
    const T = at(await loadTerritory('cranium', envNode()), scale), spawn = namedSpawns(T, survey(T, 160)).find((x) => x.name === name);
    const r = createRider({ world: T.world, surface: T.surface, spawn: spawn.spawn });
    const rig = globalThis.BodyMarrowSurface.rig(r.visual(), T.world, { mode }), cnt = createContinuity(T.world);
    const cam = { width: w, height: h, frameSpan: 3.25 }, input = { anchor: mode === 'IMMERSIVE' ? '' : 'contact', contactTracking: 'optical', lookahead: true };
    let raw = 0, shown = 0, prevR = null, prevS = null, covered = 0, run = 0, longest = 0, unflagged = 0;
    for (let f = 0; f < 24 * 60; f++) {
      const t = f / 60, on = t >= 0.5 && t < 22.5, a = on ? 0.95 * Math.sin((t * 2 * Math.PI) / 0.86) : 0, b = on ? 0.86 * Math.sin((t / 0.86 + 0.2) * 2 * Math.PI) : 0;
      for (let j = 0; j < 4; j++) r.step([{ engaged: on, u: a }, { engaged: on, u: b }], STEP);
      const s = r.visual(); input.steering = on;
      const rep = rig.step(s, input, 1 / 60, null, cam), R = rows(cam.marrowBasis), bd = r.board();
      cnt.apply(cam, rep, s, 1 / 60, [bd.gimbal, ...bd.decks.map((d) => d.pod)]);
      const S = rows(cam.marrowBasis);
      if (prevR) { raw = Math.max(raw, turnAngle(prevR, R) * 180 / Math.PI); shown = Math.max(shown, turnAngle(prevS, S) * 180 / Math.PI); }
      prevR = R; prevS = S;
      // The QA's sightline: gimbal to eye.
      const eye = [cam.target.x, cam.target.y, cam.target.z].map((v, k) => v + S[2][k] * cam.marrowDistance), d = eye.map((v, k) => v - bd.gimbal[k]), L = Math.hypot(...d);
      const hit = !!T.world.ray(bd.gimbal, d.map((v) => v / L), L - 0.002);
      if (hit) { covered++; run++; longest = Math.max(longest, run); if (!cnt.blocked) unflagged++; } else run = 0;
    }
    assert.ok(raw >= rawAtLeast, `rig still cuts (${raw.toFixed(1)}°)`);
    assert.ok(shown <= 2.7, `${scale}× ${mode} ${w}: presented ${shown.toFixed(2)}° per frame`);
    assert.equal(unflagged, 0);                       // every covered frame opens the cutaway
    assert.ok(covered <= 0.06 * 1440 && longest <= 90, `${scale}× ${mode} ${w}: covered ${covered} frames, longest ${longest}`);
  }
});

test('WEDGE WATCH: the iPhone occipital pocket (cranium 2.5×) is noticed after 2 s of trying; idle time does not count; ordinary riding never is; the rider is only read', async () => {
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
  // Pinned while left alone does not count: 3 s idle, then trying, warns 2 s after the thumbs go down.
  {
    const r = createRider({ world: cr.world, surface: cr.surface, spawn: pocket }); r.m.q[3] = deck[0]; r.m.q[4] = deck[1];
    const watch = createWedgeWatch(); let fired = null, k = 0;
    for (let f = 0; f < 360; f++) {
      const on = f >= 180; for (let j = 0; j < 4; j++, k++) r.step(on ? pump(k * STEP) : [{ engaged: false, u: 0 }, { engaged: false, u: 0 }], STEP);
      const w = watch.update(r.stats, r.visual().p, on, 1 / 60); if (w && w.wedged && fired === null) fired = (f + 1) / 60;
    }
    assert.ok(fired >= 5.0 && fired <= 5.1, `idle then trying: fired at ${fired}`);
  }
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

test('SHOT: the iPhone zoom (158.15 s) and distance (189.30 s) pops are held to perceptual bounds in B; A reproduces 33096b8', async () => {
  const { createContinuity, project, CONTINUITY } = await import('./continuity.mjs');
  const fx = JSON.parse(readFileSync(new URL('./evidence/iphone-cranium3x-20261204-shot.json', import.meta.url), 'utf8'));
  const T = at(await loadTerritory('cranium', envNode()), 3), W = 390, H = 844;
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (const win of fx.windows) {
    const rows = win.map((r) => Object.fromEntries(fx.columns.map((c, k) => [c, r[k] ?? NaN])));
    // 60 Hz between the 50 ms rows: pose, orientation, anchor and target interpolate; zoom and distance are held (they are the rig's own steps).
    const at60 = (t) => { let k = 0; while (k < rows.length - 2 && rows[k + 1].t <= t + 1e-9) k++; const a = rows[k], b = rows[k + 1], f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))); return Object.fromEntries(Object.keys(a).map((c) => [c, ['camDist', 'camZoom'].includes(c) ? a[c] : a[c] + (b[c] - a[c]) * f])); };
    const resize = {};
    for (const coupled of [0, 1]) {
      const cnt = createContinuity(T.world, { coupled }); let prev = null, worst = 0, lzMax = 0, ldMax = 0, axMax = 0, exact = 0, frames = 0;
      for (let t = rows[0].t; t <= rows[rows.length - 1].t; t += 1 / 60) {
        const r = at60(t), back = unit([r.camBx, r.camBy, r.camBz]), right = unit(cross([0, 1, 0], back)), up = cross(back, right);
        const cam = { width: W, height: H, frameSpan: 3.25, marrowBasis: [...right, ...up, ...back], marrowDistance: r.camDist, zoom: r.camZoom, anchorX: r.camAx, anchorY: r.camAy, target: { x: r.camTx, y: r.camTy, z: r.camTz } };
        const s = { p: [r.wx, r.wy, r.wz], n: [r.nx, r.ny, r.nz], f: [r.fx, r.fy, r.fz], v: [r.vx, r.vy, r.vz] };
        const desired = { z: cam.zoom, d: cam.marrowDistance };
        cnt.apply(cam, { safetyCut: false }, s, 1 / 60, [s.p]);
        if (cnt.last.shotFraction === 1) { exact++; assert.equal(cam.zoom, desired.z); assert.equal(cam.marrowDistance, desired.d); }
        frames++;
        // The camera's own effect on the board on screen: the same board pose through this and the previous frame's camera.
        const n = s.n, x = unit(cross(n, s.f)), pts = []; for (const a of [-0.018, 0.018]) for (const e of [-0.009, 0.012]) for (const g of [-0.038, 0.038]) pts.push(s.p.map((v, k) => v + x[k] * a + n[k] * e + s.f[k] * g));
        const size = (c) => { const pr = pts.map((q) => project(c, q, W, H)); return Math.hypot((Math.max(...pr.map((q) => q[0])) - Math.min(...pr.map((q) => q[0]))) * W, (Math.max(...pr.map((q) => q[1])) - Math.min(...pr.map((q) => q[1]))) * H); };
        if (prev) {
          worst = Math.max(worst, Math.abs(Math.log(size(cam) / size(prev))));
          lzMax = Math.max(lzMax, Math.abs(Math.log(cam.zoom / prev.zoom))); ldMax = Math.max(ldMax, Math.abs(Math.log(cam.marrowDistance / prev.marrowDistance))); axMax = Math.max(axMax, Math.abs(cam.anchorX - prev.anchorX));
        }
        prev = { ...cam, marrowBasis: cam.marrowBasis.slice(), target: { ...cam.target } };
      }
      resize[coupled] = Math.exp(worst);
      if (coupled) {
        assert.ok(lzMax <= CONTINUITY.scale / 60 + 1e-6 && ldMax <= CONTINUITY.dolly / 60 + 1e-6, `B per frame: Δln zoom ${lzMax}, Δln distance ${ldMax}`);
        assert.ok(axMax <= CONTINUITY.frame / 60 + 1e-6, `B anchor per frame ${axMax}`);
        assert.ok(exact / frames > 0.3, `B passes the steady rig through exactly (${exact}/${frames} frames)`);
      }
    }
    assert.ok(resize[0] > 2, `A reproduces the recorded pop (×${resize[0].toFixed(2)})`);
    assert.ok(resize[1] < 1.08, `B camera-caused board resize per frame ×${resize[1].toFixed(3)}`);
  }
});

test('CONTINUITY: never holds a covered view — the iPhone IMMERSIVE stall (130.0–130.6 s, shot B) moves on and clears sooner', async () => {
  const { createContinuity } = await import('./continuity.mjs');
  const fx = JSON.parse(readFileSync(new URL('./evidence/iphone-cranium3x-20261204-immersive.json', import.meta.url), 'utf8'));
  const T = at(await loadTerritory('cranium', envNode()), 3);
  const C = fx.camera.rows.map((r) => Object.fromEntries(fx.camera.columns.map((c, k) => [c, r[k]]))), P = fx.pose.rows.map((r) => Object.fromEntries(fx.pose.columns.map((c, k) => [c, r[k]])));
  // The phone's own record: the presented view stood still for ≥ 0.5 s while covered and far from the rig.
  let held = 0, heldMax = 0; for (const r of C) { if (r.blocked && r.turnDeg === 0 && r.lagDeg > 20) { held += 1; heldMax = Math.max(heldMax, held); } else held = 0; }
  assert.ok(heldMax >= 15, `phone stall ${heldMax} frames`);
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, mix = (a, b, f) => a.map((x, k) => x + (b[k] - x) * f), V = (r, a, b, c) => [r[a], r[b], r[c]];
  const pose = (t) => { let k = 0; while (k < P.length - 2 && P[k + 1].t <= t) k++; const a = P[k], b = P[k + 1], f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), fw = unit(mix(V(a, 'fx', 'fy', 'fz'), V(b, 'fx', 'fy', 'fz'), f)); return { p: mix(V(a, 'wx', 'wy', 'wz'), V(b, 'wx', 'wy', 'wz'), f), n: unit(mix(V(a, 'nx', 'ny', 'nz'), V(b, 'nx', 'ny', 'nz'), f)), f: fw, v: mix(V(a, 'vx', 'vy', 'vz'), V(b, 'vx', 'vy', 'vz'), f) }; };
  const c = createContinuity(T.world); let prevT = null, run = 0, longest = 0, stalled = 0;
  for (const r of C) {
    const dt = prevT === null ? 1 / 60 : r.t - prevT; prevT = r.t;
    const cam = { width: 390, height: 844, frameSpan: 3.25, marrowBasis: [r.drx, r.dry, r.drz, r.dux, r.duy, r.duz, r.dbx, r.dby, r.dbz], marrowDistance: r.dDist, zoom: r.dZoom, anchorX: r.dAnchorX, anchorY: r.dAnchorY, target: { x: r.dTx, y: r.dTy, z: r.dTz } };
    const s = pose(r.t), marks = [s.p, s.p.map((x, k) => x + s.f[k] * 0.03), s.p.map((x, k) => x - s.f[k] * 0.03)];
    c.apply(cam, { safetyCut: r.rigCut === 1 }, s, dt, marks);
    const L = c.last;
    assert.ok(L.turn <= 2.8 * dt + 1e-9, `rotation bound at ${r.t}`);
    if (L.blocked) { run += dt; longest = Math.max(longest, run); if (L.swinging && L.turn < 1e-6) stalled++; } else run = 0;
  }
  assert.equal(stalled, 0);
  assert.ok(longest <= 0.6, `longest covered ${longest.toFixed(2)} s`);
});

test('SCULPTURE: long rides export (a 600 m ride\'s 8,500-point strip overflowed push(...) with "Maximum call stack size exceeded")', async () => {
  const { buildSculpture, writeGLB, validateGLB } = await import('./sculpture.mjs');
  // One unbroken 30,000-point contact strip per contact (≈ 3.5× the failing ride), on a helix.
  const N = 30000, mk = (phase) => { const c = { t: [], seg: [], x: [], y: [], z: [], nx: [], ny: [], nz: [], speed: [], link: [] };
    for (let i = 0; i < N; i++) { const a = i * 0.01 + phase; c.t.push(i * 0.01); c.seg.push(0); c.x.push(Math.cos(a) * 0.3); c.y.push(i * 1e-5); c.z.push(Math.sin(a) * 0.3); c.nx.push(0); c.ny.push(1); c.nz.push(0); c.speed.push(3); c.link.push(5); }
    return c; };
  const contacts = [mk(0), mk(0.4)];
  for (const style of ['DUAL TRACE', 'KINETIC']) {
    const glb = writeGLB(buildSculpture({ contacts, style })), v = validateGLB(glb);
    assert.ok(v.ok, `${style}: ${v.error}`);
  }
});

// ---------------- SUSTAINED PERFORMANCE: perceptual anatomy, bounded trails ----------------

test('PERF: live trails draw in a bounded number of calls and allocate nothing per frame', async () => {
  const L = ev.longSession;
  assert.ok(L.maxDrawsPerFrame <= 8, `${L.maxDrawsPerFrame} draws`);
  assert.ok(L.pagesAllocated <= 12, `${L.pagesAllocated} pages`);
  const { createTrailLayer } = await import('./drawing.mjs');
  let made = 0, writes = 0; const fake = { trailPage: (cap) => { made++; return { vao: {}, capacity: cap, write() { writes++; }, dispose() {} }; } };
  const layer = createTrailLayer(fake, { color: [1, 1, 1], budget: 4000 });
  for (let i = 0; i < 40000; i++) { const a = i * 0.002; layer.add([Math.cos(a), i * 1e-6, Math.sin(a)], [0, 1, 0], i / 240, Math.floor(i / 9000)); if (i % 4 === 0) layer.items(); }
  const before = made; for (let k = 0; k < 600; k++) layer.items(); assert.equal(made, before, 'items() must not allocate');
  assert.ok(layer.items().length <= 4, `${layer.items().length} draws`);
  // time cuts (ghost and IMPRINT scrubbing): monotone, nothing before the start, everything at the end
  const n = (t) => layer.items(t).reduce((s, x) => s + x.chunk.count, 0);
  assert.equal(n(-1), 0); assert.equal(n(Infinity), layer.vertices);
  let prev = 0; for (let t = 0; t <= 170; t += 7) { const v = n(t); assert.ok(v >= prev); assert.equal(v % 6, 0); prev = v; }
});

test('PERF: rendering derivatives are verified against the authoritative cranium and never stand in for it', async () => {
  const { decodeDerivative, verifyDerivative, renderingPart, DERIVATIVE_FILES, RENDER_LIFT_LOCAL } = await import('./anatomy-lod.mjs');
  const t = await loadTerritory('cranium', envNode()), A = t.parts[0];
  assert.equal(A.indices.length / 3, 829568);
  const key = new Map(); for (let i = 0; i < A.positions.length; i += 3) key.set(`${A.positions[i]},${A.positions[i + 1]},${A.positions[i + 2]}`, 1);
  for (const [q, file] of Object.entries(DERIVATIVE_FILES)) {
    const d = decodeDerivative(readFileSync(new URL('./anatomy/' + file, import.meta.url)));
    assert.equal(d.header.quality, q);
    assert.ok(verifyDerivative(d.header, t).ok, q);
    assert.ok(Math.abs(d.header.triangles - Number(q.replace('K', '')) * 1000) <= 2, `${q}: ${d.header.triangles}`);
    // every derivative vertex is a vertex of the authoritative surface (simplification never moves one)
    for (let i = 0; i < d.positions.length; i += 3 * 97) assert.ok(key.has(`${d.positions[i]},${d.positions[i + 1]},${d.positions[i + 2]}`), `${q} vertex ${i / 3}`);
    const bad = { ...d.header, source: { ...d.header.source, digest: 'x' } }; assert.equal(verifyDerivative(bad, t).ok, false);
    assert.ok(RENDER_LIFT_LOCAL[q] > 0);
  }
  assert.equal(RENDER_LIFT_LOCAL.FULL, 0);
  const fem = await loadTerritory('femur', envNode()), r = await renderingPart(fem, '40K', async () => { throw Error('must not fetch'); });
  assert.equal(r.quality, 'FULL'); assert.equal(r.part, fem.parts[0]);
  const broken = await renderingPart(t, '100K', async () => new Uint8Array(16)); assert.equal(broken.quality, 'FULL'); assert.ok(broken.reason);
});

test('PERF: measured fidelity — derivatives stay within bounds and the render lift keeps trails visible', () => {
  const f = JSON.parse(readFileSync(new URL('./evidence/anatomy-fidelity.json', import.meta.url)));
  assert.ok(f.contactsOnAuthoritativeWorldAu.max < 1e-5, 'recorded contacts lie on the authoritative surface (float precision)');
  const by = Object.fromEntries(f.derivatives.map((d) => [d.quality, d]));
  for (const q of ['200K', '100K', '40K']) {
    const d = by[q]; assert.ok(d && d.verified, q);
    assert.ok(d.deviationMm.hausdorff < 0.5, `${q} hausdorff ${d.deviationMm.hausdorff}`);
    assert.ok(d.silhouette.xorShare < 0.002, `${q} silhouette ${d.silhouette.xorShare}`);
    assert.ok(d.contacts.trailHiddenShareLifted < 0.001, `${q} trail hidden ${d.contacts.trailHiddenShareLifted}`);
  }
  assert.ok(by['200K'].normalErrorDeg.transferred.p95 < 2 && by['100K'].normalErrorDeg.transferred.p95 < 3, 'shading stays within 2° (200K) and 3° (100K, the default) p95');
  assert.ok(/const ANATOMY_DEFAULT = '100K'/.test(readFileSync(new URL('./app.mjs', import.meta.url), 'utf8')));
});

test('PERF: only the renderer sees a derivative; mechanics, recordings, IMPRINT and sculpture keep the authoritative mesh', () => {
  const app = readFileSync(new URL('./app.mjs', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  const uses = [...app.matchAll(/renderingPart\(/g)].length; assert.equal(uses, 1);
  const body = app.slice(app.indexOf('async function applyAnatomy'), app.indexOf('function syncAnatomyChip'));
  assert.ok(/renderer\.addBone\(r\.part, r\.normals\)/.test(body));
  assert.ok(!/T\.parts\s*=|t\.parts\s*=|\.parts\[0\]\s*=/.test(app), 'nothing replaces the authoritative parts');
  for (const f of ['territory.mjs', 'spatial.mjs', 'sculpture.mjs', 'imprint.mjs', 'lines.mjs', 'terrain-intel.mjs', '../reincarnation/rider.mjs', '../caster/plant.mjs']) {
    assert.ok(!/anatomy-lod|\.atld/.test(readFileSync(new URL('./' + f, import.meta.url), 'utf8')), `${f} must not know about derivatives`);
  }
  assert.ok(/showFullAnatomy\(\); imprint\.open\(\)/.test(app), 'IMPRINT draws the full anatomy');
});

// ---------------- CONTROLLER: Gamepad API (DualShock 4) as a CASTER input source ----------------
// Automated input tests: synthetic Gamepad objects, not a physical DualShock 4.
const IN = await import('./input.mjs');
const GP = await import('./gamepad.mjs');
const idle2 = () => [{ engaged: false, u: 0 }, { engaged: false, u: 0 }];
const thumbsOf = (nose, tail) => [nose ? { active: true, u: nose } : { active: false, u: 0 }, tail ? { active: true, u: tail } : { active: false, u: 0 }];
// A DualShock 4 as browsers expose it: standard mapping, 8-bit sticks, rest offset and noise.
const q8 = (v) => Math.round((Math.max(-1, Math.min(1, v)) + 1) * 127.5) / 127.5 - 1;
function ds4(axes, pressedIdx = [], { mapping = 'standard', id = 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', nButtons = 18 } = {}) {
  return { id, index: 0, connected: true, mapping, axes: axes.map(q8), buttons: Array.from({ length: nButtons }, (_, i) => ({ pressed: pressedIdx.includes(i), value: pressedIdx.includes(i) ? 1 : 0 })) };
}
function stickTrajectory(seconds, seed) {   // [tailY, noseY] per 60 Hz frame, raw axis units (up = −1)
  let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5);
  const out = [];
  for (let f = 0; f < seconds * 60; f++) {
    const t = f / 60, rest = [0.02 + rnd() * 0.06, -0.015 + rnd() * 0.06];
    let y;
    if (t < 1.2) y = rest;                                               // hands off: auto-calibration window
    else if (t % 9 < 6) { const w = 2 * Math.PI * 1.15 * t; y = [-0.95 * Math.sin(w) + rest[0], -0.95 * Math.sin(w - Math.PI / 2.4) + rest[1]]; }   // rhythmic pumping
    else if (t % 9 < 7.5) y = rest;                                      // centre both: coast
    else y = [rest[0], -0.7 * Math.sin(2 * Math.PI * 0.8 * t) + rest[1]];   // nose alone
    out.push(y);
  }
  return out;
}

test('CONTROLLER: touch-only input is unchanged (normalized pair identical to the accepted readInput)', () => {
  const old = (th, keys) => { const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), n = th[0], t = th[1]; return [{ engaged: n.active || !!kn, u: n.active ? n.u : kn }, { engaged: t.active || !!kt, u: -(t.active ? t.u : kt) }]; };
  const arb = IN.createArbiter(); let s = 7; const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 5000; k++) {
    const th = [{ active: r() < 0.6, u: r() * 2 - 1 }, { active: r() < 0.6, u: r() * 2 - 1 }], keys = { ArrowUp: r() < 0.1, ArrowDown: r() < 0.1, KeyW: r() < 0.1, KeyS: r() < 0.1 };
    const a = arb.resolve(IN.touchActuators(th), null, IN.keyActuators(keys)), b = old(th, keys);
    for (let i = 0; i < 2; i++) { assert.equal(a[i].engaged, b[i].engaged); if (a[i].engaged) assert.ok(Object.is(a[i].u, b[i].u), `${k}/${i}`); }
  }
});

test('CONTROLLER: sticks map to the CASTER convention; the dead zone is a lifted thumb; the range is continuous and full', () => {
  const p = IN.profileFor(ds4([0, 0, 0, 0])), cal = IN.defaultCalibration();
  assert.equal(p.name, 'DUALSHOCK 4'); assert.equal(p.tailAxis, 1); assert.equal(p.noseAxis, 3);
  const act = (tailY, noseY) => IN.padActuators({ axes: [0, tailY, 0, noseY] }, p, cal);
  // left stick up ≡ left thumb up (tail), right stick up ≡ right thumb up (nose): same normalized pair
  for (const v of [0.3, 0.75, 1]) {
    const a = act(-v, -v), b = IN.touchActuators(thumbsOf(IN.stickU(-v, 0, cal.dz[1]), IN.stickU(-v, 0, cal.dz[0])));
    assert.deepEqual(a, b);
    assert.ok(a[0].u > 0 && a[1].u < 0, 'nose up positive, tail sign-flipped as for thumbs');
  }
  // inside the dead zone: disengaged (thumb lifted), on either side, for either stick
  for (const y of [0, 0.05, -0.11, 0.12]) assert.deepEqual(act(y, y), idle2());
  // just outside: engaged at ~0 (thumb resting on its anchor); full deflection reaches exactly ±1; monotone
  const e = act(0, -(cal.dz[1] + 1e-6)); assert.equal(e[0].engaged, true); assert.ok(e[0].u > 0 && e[0].u < 1e-5);
  assert.equal(act(-1, -1)[0].u, 1); assert.equal(act(1, 1)[0].u, -1); assert.equal(act(-1, 1)[1].u, -1);
  let prev = -Infinity; for (let y = 1; y >= -1; y -= 0.01) { const u = IN.stickU(y, 0, cal.dz[1]); if (u !== null) { assert.ok(u >= prev); prev = u; } }
  // X axes never engage anything
  assert.deepEqual(IN.padActuators({ axes: [1, 0, -1, 0] }, p, cal), idle2());
});

test('CONTROLLER: identical normalized sequences from controller and touchscreen give identical RIDER 002 mechanics (cranium 3×, 75 s)', async () => {
  const T = at(await loadTerritory('cranium', envNode()), 3), { namedSpawns, survey } = await import('./terrain-intel.mjs');
  const sp = namedSpawns(T, survey(T, 160)).find((x) => x.name === 'VERTEX') || namedSpawns(T, survey(T, 160))[0];
  const traj = stickTrajectory(75, 2026), STEPS_PER_FRAME = Math.round(1 / 60 / STEP);
  // A: the whole controller path — Gamepad API poll, auto-calibration, dead zone, arbitration
  let gp = null; const pad = GP.createGamepadInput({ getGamepads: () => [gp] }), arbA = IN.createArbiter(), seqA = [];
  for (let f = 0; f < traj.length; f++) { gp = ds4([0, traj[f][0], 0, traj[f][1]]); seqA.push(arbA.resolve(IN.touchActuators(thumbsOf(0, 0)), pad.poll(f * 1000 / 60), IN.keyActuators({}))); }
  assert.ok(pad.status.calibration.calibrated, 'auto-calibrated on connect');
  // B: the same normalized pair produced by touchscreen thumbs (nose = right thumb, tail = left thumb, sign-flipped)
  const arbB = IN.createArbiter(), seqB = seqA.map((a) => arbB.resolve(IN.touchActuators([a[0].engaged ? { active: true, u: a[0].u } : { active: false, u: 0 }, a[1].engaged ? { active: true, u: -a[1].u } : { active: false, u: 0 }]), null, IN.keyActuators({})));
  for (let f = 0; f < seqA.length; f++) for (let i = 0; i < 2; i++) { assert.equal(seqA[f][i].engaged, seqB[f][i].engaged); if (seqA[f][i].engaged) assert.ok(Object.is(seqA[f][i].u, seqB[f][i].u)); }
  const lifts = seqA.reduce((n, a, f) => n + (f && a.some((x, i) => seqA[f - 1][i].engaged && !x.engaged) ? 1 : 0), 0);
  assert.ok(lifts >= 20, `dead-zone lifts exercised (${lifts})`);
  // run the accepted plant on both, frame by frame (one input sample per 60 Hz frame, 240 Hz steps)
  const ride = (seq) => { const r = createRider({ world: T.world, surface: T.surface, spawn: sp.spawn }), states = [];
    for (let f = 0; f < seq.length; f++) { for (let k = 0; k < STEPS_PER_FRAME; k++) r.step(seq[f], STEP); if (f % 60 === 0) states.push(JSON.stringify({ q: [...r.m.q], v: [...r.m.v], stats: r.stats })); }
    return { r, states }; };
  const a = ride(seqA), b = ride(seqB);
  assert.deepEqual(a.states, b.states);
  assert.equal(JSON.stringify({ q: [...a.r.m.q], v: [...a.r.m.v], P: a.r.pose().P, ledger: a.r.m.ledger }), JSON.stringify({ q: [...b.r.m.q], v: [...b.r.m.v], P: b.r.pose().P, ledger: b.r.m.ledger }));
  assert.ok(a.r.stats.ridden > 20, `rhythmic propulsion from the controller (${a.r.stats.ridden.toFixed(1)} m)`);
});

test('CONTROLLER: disconnect releases at once; reconnecting, calibrating or losing a touch takeover requires the stick to re-centre', () => {
  let list = [ds4([0, 0, 0, 0])]; const events = []; const pad = GP.createGamepadInput({ getGamepads: () => list, onEvent: (t) => events.push(t) }), arb = IN.createArbiter();
  let seen = 0; const frame = (ms, touch = thumbsOf(0, 0)) => { const p = pad.poll(ms); for (; seen < events.length; seen++) if (events[seen] !== 'calibrating') arb.disarm(); return arb.resolve(IN.touchActuators(touch), p, IN.keyActuators({})); };   // as app.mjs onEvent
  let t = 0; for (; t < 1000; t += 16) frame(t);              // connect + auto-calibrate at rest
  assert.ok(events.includes('connected') && events.includes('calibrated'));
  frame(t += 16); list = [ds4([0, -1, 0, -1])]; let o = frame(t += 16); assert.ok(o[0].engaged && o[1].engaged, 'driving');
  list = [null]; o = frame(t += 16); assert.deepEqual(o, idle2(), 'gone: released on the same frame'); assert.equal(events.at(-1), 'disconnected');
  list = [{ ...ds4([0, -1, 0, -1]), connected: false }]; assert.deepEqual(frame(t += 16), idle2());
  list = [ds4([0, -1, 0, -1])]; for (let k = 0; k < 60; k++) assert.deepEqual(frame(t += 16), idle2(), 'reconnected with sticks held: not engaged (and calibration refuses moved sticks)');
  assert.ok(events.includes('calibration-failed'));
  list = [ds4([0, 0, 0, 0])]; frame(t += 16); list = [ds4([0, -1, 0, -1])]; assert.ok(frame(t += 16)[0].engaged, 're-centred: drives again');
  // touch takes over; lifting the thumb does not hand the actuator back to the held stick
  o = frame(t += 16, thumbsOf(0.4, 0)); assert.equal(arb.owner[0], 'touch'); assert.equal(o[0].u, 0.4);
  o = frame(t += 16); assert.equal(o[0].engaged, false, 'stick still held off-centre: disarmed'); assert.equal(o[1].engaged, true);
  list = [ds4([0, -1, 0, 0])]; frame(t += 16); list = [ds4([0, -1, 0, -1])]; assert.ok(frame(t += 16)[0].engaged);
});

test('CONTROLLER: no smoothing or memory — each frame is a function of that frame (beyond the re-centre arm); calibration sits above rest noise', () => {
  const p = IN.profileFor(ds4([0, 0, 0, 0])), cal = IN.defaultCalibration(), traj = stickTrajectory(20, 9);
  const arb = IN.createArbiter(); arb.resolve(IN.touchActuators(thumbsOf(0, 0)), idle2(), IN.keyActuators({}));   // armed
  for (const [ty, ny] of traj) {
    const g = ds4([0, ty, 0, ny]), live = arb.resolve(IN.touchActuators(thumbsOf(0, 0)), IN.padActuators(g, p, cal), IN.keyActuators({}));
    assert.deepEqual(live, IN.padActuators(g, p, cal));
  }
  const rest = Array.from({ length: 48 }, (_, k) => [0.03 + 0.05 * Math.sin(k * 1.7), -0.02 + 0.06 * Math.cos(k * 2.3)]);
  const r = IN.calibrate(rest); assert.ok(r.ok);
  for (let s = 0; s < 2; s++) { assert.ok(r.cal.dz[s] > r.cal.noise[s] * 1.5 && r.cal.dz[s] >= IN.DEFAULT_DEAD_ZONE && r.cal.dz[s] <= IN.DEAD_ZONE_LIMITS[1]); for (const v of rest) assert.equal(IN.stickU(v[s], r.cal.center[s], r.cal.dz[s]), null, 'rest never engages'); }
  assert.equal(IN.calibrate(rest.map(([a, b], k) => [a + (k > 30 ? 0.6 : 0), b])).ok, false, 'moving sticks are refused');
});

test('CONTROLLER: buttons are edges — R1/L1 camera, Triangle respawn, Options territory, touchpad IMPRINT (when exposed), L3+R3 recalibrate; raw and unknown layouts', () => {
  const B = IN.STANDARD.buttons; let held = [], list = () => [ds4([0, 0, 0, 0], held)]; const got = [], ev = [];
  const pad = GP.createGamepadInput({ getGamepads: () => list(), onButton: (n) => got.push(n), onEvent: (t) => ev.push(t) });
  let t = 0; for (; t < 1000; t += 16) pad.poll(t);
  for (const b of ['r1', 'l1', 'triangle', 'options', 'touchpad']) { held = [B[b]]; for (let k = 0; k < 10; k++) pad.poll(t += 16); held = []; pad.poll(t += 16); }
  assert.deepEqual(got, ['r1', 'l1', 'triangle', 'options', 'touchpad'], 'one press each, however long it is held');
  held = [B.l3, B.r3]; for (let k = 0; k < 50; k++) pad.poll(t += 16); assert.equal(ev.filter((e) => e === 'calibrating').length, 2, 'auto on connect + L3/R3 hold');
  // touchpad not exposed (17 buttons, e.g. Safari): everything else still works, nothing is invented
  const short = GP.createGamepadInput({ getGamepads: () => [ds4([0, 0, 0, 0], held, { nButtons: 17 })], onButton: (n) => got.push(n) });
  held = []; for (let k = 0; k <= 60; k++) short.poll(k * 16);   // through auto-calibration (buttons are ignored while it runs)
  const before = got.length; held = [17]; short.poll(1000); held = [B.r1]; short.poll(1016);
  assert.deepEqual(got.slice(before), ['r1'], 'no touchpad press reported where the browser does not expose it');
  // Firefox raw HID DualShock 4: right stick Y on axis 5, touchpad on 13
  const raw = IN.profileFor({ id: '054c-09cc-Wireless Controller', mapping: '', axes: [0, 0, 0, 0, 0, 0], buttons: [] });
  assert.equal(raw.noseAxis, 5); assert.equal(raw.buttons.touchpad, 13); assert.equal(raw.raw, true);
  // an unknown non-standard layout never drives the board
  assert.equal(IN.profileFor({ id: 'Generic USB Joystick', mapping: '', axes: [0, 0, 0, 0], buttons: [] }), null);
  const unk = GP.createGamepadInput({ getGamepads: () => [{ id: 'Generic USB Joystick', index: 0, connected: true, mapping: '', axes: [0, -1, 0, -1], buttons: [] }] });
  assert.equal(unk.poll(0), null); assert.equal(unk.status.unsupported, 'Generic USB Joystick');
});
