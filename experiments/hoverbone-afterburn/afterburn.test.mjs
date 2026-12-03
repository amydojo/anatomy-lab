// node --test experiments/hoverbone-afterburn/afterburn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collect } from './evidence.mjs';
import { classify, STATES, FIELDS } from './ride-telemetry.mjs';

const e = await collect();
const c = e.checks;

test('both accepted implementations and the RIDER 002 plant are preserved byte for byte', () => {
  assert.equal(c.preservation.acceptedFiles, 29);
  assert.deepEqual(c.preservation.changed, []);
  assert.equal(c.preservation.plantMatchesPR69, true);
  assert.equal(c.preservation.legacyUnchanged, true);
});

test("AFTERBURN's own qualification still passes in this tree", async () => {
  await import('../caster/afterburn.test.mjs');
});

test('embodiment, wheel spin and telemetry never touch the ride', () => {
  assert.equal(c.readOnly.maxStateDifference, 0);
  assert.equal(c.readOnly.statsEqual, true);
  assert.equal(c.readOnly.ledgerEqual, true);
});

test("on flat ground the 3D rig is AFTERBURN's accepted planar rig", () => {
  assert.ok(c.planarEquivalence.samples > 50);
  assert.ok(c.planarEquivalence.maxNodePositionErrorM < 1e-5, `${c.planarEquivalence.maxNodePositionErrorM}`);
  assert.ok(c.planarEquivalence.maxAxisError < 1e-5, `${c.planarEquivalence.maxAxisError}`);
});

test('AFTERBURN qualified on the femur: spine clearance kept, tread on the contact, rare shallow body contact', () => {
  const q = c.qualification;
  assert.ok(q.spineGapM.min > 0, `spine gap ${q.spineGapM.min}`);
  assert.ok(q.treadToContactM.p50 < 0.005, `tread median ${q.treadToContactM.p50}`);
  assert.ok(q.bodyPenetratingFraction < 0.01, `body penetration ${q.bodyPenetratingFraction}`);
  assert.ok(q.bodyClearanceM.min > -0.03, `deepest body contact ${q.bodyClearanceM.min}`);
  assert.ok(q.contactUnsupportedFraction < 0.01);
});

test('telemetry tells riding, lateral motion, oscillation and contact immobilization apart', () => {
  const t = c.telemetry;
  const total = (s) => Object.values(s.states).reduce((a, b) => a + b, 0);
  for (const s of [t.straight, t.steering, t.wall, t.pen]) assert.ok(Math.abs(total(s) - s.duration) < 0.06, 'classes cover the ride');
  assert.ok(t.straight.states.riding / t.straight.duration > 0.9, 'straight pumping reads as riding');
  assert.equal(t.straight.immobilization.episodes, 0);
  assert.equal(t.wall.immobilization.contactSeconds, 0, 'deflected by a wall is not immobilized');
  assert.ok(t.pen.immobilization.contactSeconds > 0.5 && t.pen.immobilization.contactEpisodes > 0, 'a tight pen immobilizes by contact');
  assert.ok(t.pen.states.oscillating > 1, 'wiggling in place is reported as oscillating');
  assert.equal(classify({ rate: 1, netForward: 0.1, netLateral: 0.9, ticks: 12, held: 0, pinned: 0, rejected: 0, engaged: true }), 'lateral');
  assert.equal(classify({ rate: 1, netForward: 0.2, netLateral: 0.05, ticks: 12, held: 0, pinned: 0, rejected: 0, engaged: true }), 'slow');
  assert.equal(classify({ rate: 0, netForward: 0, netLateral: 0, ticks: 12, held: 0, pinned: 0, rejected: 0, engaged: true }), 'stalled');
  assert.equal(classify({ rate: 0, netForward: 0, netLateral: 0, ticks: 12, held: 0, pinned: 0, rejected: 0, engaged: false }), 'rest');
  assert.equal(classify({ rate: 0, netForward: 0, netLateral: 0, ticks: 12, held: 9, pinned: 0, rejected: 9, engaged: true }), 'held');
  assert.equal(STATES.length, 9);
});

test('rides export to CSV and JSON with every channel', () => {
  const x = c.telemetry.export;
  assert.equal(FIELDS.length, 81);
  assert.equal(x.csvHeaderFound, true);
  assert.equal(x.csvDataRows, x.samples);
  assert.equal(x.jsonColumns, FIELDS.length);
  for (const k of ['wx', 'surface', 'nx', 'noseNx', 'nosePitchDeg', 'noseSteerDeg', 'forward', 'netLateral', 'noseThumb', 'rejected', 'impactJ', 'heldRun', 'camTx', 'camDist', 'frameMs', 'state']) assert.ok(FIELDS.includes(k), k);
});

test('no propulsion, steering assist, flight or recovery is introduced', () => {
  for (const f of ['afterburn-pose.mjs', 'qualify.mjs', 'ride-telemetry.mjs', 'app.mjs', 'renderer.mjs']) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const banned of ['thrust', 'targetSpeed', 'targetVelocity', 'boost', 'autopilot', 'assist', 'RHYTHM', 'BodyCockpit', 'skateStick', 'skatePad', 'steerToward', 'createImpulse', 'recover\\(', 'flight', 'gravity', '\\.step\\(.*boost', 'm\\.v\\[\\d\\]\\s*=', 'm\\.q\\[\\d\\]\\s*=', 'stats\\.\\w+\\s*=[^=]']) {
      assert.ok(!new RegExp(banned).test(src), `${f} matches ${banned}`);
    }
  }
});
