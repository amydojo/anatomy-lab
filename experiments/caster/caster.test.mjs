// node --test experiments/caster/caster.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collect } from './evidence.mjs';

const e = collect();
const c = e.checks;

test('passive: no input from rest stays at rest', () => {
  assert.equal(c.passive.fromRest.displacement, 0);
  assert.equal(c.passive.fromRest.energy, 0);
  assert.equal(c.passive.fromRest.work, 0);
});

test('passive: a wound linkage never gains energy while relaxing', () => {
  assert.equal(c.passive.woundUp.energyRiseSteps, 0);
  assert.ok(c.passive.woundUp.peakEnergy <= c.passive.woundUp.initialElastic + 1e-9);
  assert.ok(c.passive.woundUp.finalEnergy < 0.01 * c.passive.woundUp.initialElastic);
  assert.ok(Math.abs(c.passive.woundUp.closure) < 1e-6);
});

test('passive: coasting only loses energy', () => {
  assert.equal(c.passive.coasting.energyRiseSteps, 0);
  assert.ok(c.passive.coasting.peakEnergy <= c.passive.coasting.initialKinetic + 1e-9);
});

test('actuation: rider work produces real net displacement at 5:1', () => {
  assert.ok(c.actuation.displacement > 10, `only ${c.actuation.displacement} m in 20 s`);
  assert.ok(c.actuation.finalForwardSpeed > 0.5);
  assert.ok(c.actuation.closureFraction < 1e-3);
});

test('phase: changing the relationship changes and can reverse locomotion', () => {
  assert.ok(c.phase.best[1] > 0.6);
  assert.ok(c.phase.worst[1] < -0.1);
});

test('resistance: isotropic contact removes the propulsion mechanism', () => {
  assert.ok(c.resistance.isotropicVsFiveToOne < 0.05);
  const speeds = c.resistance.rows.map((r) => r.meanForwardSpeed);
  for (let i = 1; i < speeds.length; i++) assert.ok(speeds[i] > speeds[i - 1], 'more anisotropy, more propulsion');
});

test('release: coasting is continuous and dissipative', () => {
  assert.ok(c.release.coastDistance > 2);
  assert.ok(c.release.largestSpeedStepPerTick < 0.01);
  assert.equal(c.release.energyRiseSteps, 0);
});

test('integration: 120 Hz and 240 Hz agree and survive harsh tuning', () => {
  for (const r of c.integration.rows) assert.ok(r.displacementErrorVs960Hz < 0.01, `${r.hz} Hz`);
  for (const s of c.integration.stress) assert.ok(s.finite, `${s.hz} Hz stress diverged`);
});

test('the plant contains no propulsion shortcut', () => {
  const src = readFileSync(new URL('./plant.mjs', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  for (const banned of ['thrust', 'targetSpeed', 'targetVelocity', 'boost', 'bonus', 'impulse', 'autopilot', 'assist']) {
    assert.ok(!new RegExp(banned, 'i').test(src), `plant mentions ${banned}`);
  }
});
