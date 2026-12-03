// node --test experiments/reincarnation/reincarnation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collect } from './evidence.mjs';
import { PRESETS } from '../caster/plant.mjs';

const e = await collect();
const c = e.checks;

test('the plant is RIDER 002 from PR #69, byte for byte, with its exact configuration', () => {
  assert.equal(c.isolation.plantMatchesPR69, true);
  assert.deepEqual(PRESETS.rider002.params, {
    ratio: 120, longitudinal: 4.5, linkStiffness: 40, linkDamping: 4.7, rake: 20, trail: 0.14,
    reach: 0.12, maxDeck: 35, sensitivity: 1.05, torqueLimit: 101, stanceStiffness: 5, mass: 33,
  });
  assert.equal(PRESETS.rider002.integration, 240);
  assert.equal(e.integrationHz, 240);
});

test('the legacy contact, camera and anatomy scripts are reused unchanged', () => {
  for (const [file, same] of Object.entries(c.isolation.legacyUnchanged)) assert.equal(same, true, file);
});

test('the surface transplant reduces to the CASTER step exactly on flat ground', () => {
  assert.equal(c.identity.maxStateDifference, 0);
  assert.equal(c.identity.ledgerEqual, true);
  assert.ok(c.flat.displacementRelError < 1e-9);
  assert.ok(c.flat.maxSpeedError < 1e-9);
  assert.equal(c.flat.rejected, 0);
});

test('on the femur it rides like RIDER 002: speed tracks planar, contact holds, energy closes', () => {
  assert.ok(c.straight.maxSpeedRelErrFirst8s < 0.03, `${c.straight.maxSpeedRelErrFirst8s}`);
  assert.ok(c.straight.ridden > 60);
  assert.ok(c.straight.hoverErrorMean < 1e-9);
  assert.ok(c.straight.closureFraction < 1e-3);
});

test('free riding: scripted steering riders are never trapped', () => {
  for (const r of c.steering) {
    assert.ok(r.heldFraction < 0.01, `seed ${r.seed} held ${r.heldFraction}`);
    assert.ok(r.meanSpeed > 2.5, `seed ${r.seed} mean ${r.meanSpeed}`);
    assert.ok(r.intrusionAtEnd <= 1e-6, `seed ${r.seed} intrusion ${r.intrusionAtEnd}`);
    assert.ok(Math.abs(r.closure) < 1e-3 * r.riderWork, `seed ${r.seed} closure ${r.closure}`);
  }
});

test('whole-body collision: a wall stops the vehicle without penetration, with logged impact', () => {
  assert.ok(c.wall.firstBlock, 'the wall was reached');
  assert.ok(c.wall.worstIntrusionBeyondSkim <= 1e-6);
  assert.ok(c.wall.impact > 0);
  assert.ok(c.wall.closureFraction < 1e-3);
});

test('no propulsion shortcut, steering assist or legacy locomotion is referenced', () => {
  for (const f of ['surface-plant.mjs', 'rider.mjs', 'app.mjs']) {
    const src = readFileSync(new URL('./' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const banned of ['thrust', 'targetSpeed', 'targetVelocity', 'boost', 'autopilot', 'assist', 'RHYTHM', 'BodyCockpit', 'skateStick', 'skatePad', 'steerToward', 'createImpulse', 'recover']) {
      assert.ok(!new RegExp(banned).test(src), `${f} mentions ${banned}`);
    }
  }
});
