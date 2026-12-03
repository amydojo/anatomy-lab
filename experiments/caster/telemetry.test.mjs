// node --test experiments/caster/telemetry.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlant, step, resetLedger, presetParams } from './plant.mjs';
import { createRecorder, toCsv, toJson, FIELDS } from './telemetry.mjs';

const HZ = 240, dt = 1 / HZ;
const thumbs = (t) => [{ engaged: true, u: Math.sin(4 * Math.PI * t) }, { engaged: true, u: -Math.sin(4 * Math.PI * t + 2.09) }];
const off = [{ engaged: false }, { engaged: false }];

function session(withRecorder) {
  const m = createPlant(presetParams('rider002')); resetLedger(m);
  const ended = [], checkpoints = [];
  const rec = withRecorder ? createRecorder({ getConfig: () => ({ preset: 'rider002', label: 'RIDER 002', modified: false, hz: HZ, params: { ...m.p } }), onEnd: (r) => ended.push(r), onCheckpoint: (r) => checkpoints.push(r) }) : null;
  let ridden = 0;
  const run = (seconds, input) => {
    for (let k = 0; k < seconds * HZ; k++) {
      const inp = typeof input === 'function' ? input(m.time) : input;
      step(m, inp, dt);
      ridden += Math.hypot(m.v[0], m.v[1]) * dt;
      if (rec) rec.tick(m, inp, ridden, dt);
    }
  };
  run(2, off);                 // idle: nothing recorded
  run(12, thumbs);             // ride 1
  if (rec) rec.event('param', { key: 'linkDamping', value: 3.3 });
  run(40, off);                // released: coast, settle, ride ends
  run(6, thumbs);              // ride 2 begins
  return { m, rec, ended, checkpoints, ridden };
}

test('recording never alters the ride (bit-identical plant state)', () => {
  const a = session(false), b = session(true);
  assert.deepEqual(b.m.q, a.m.q);
  assert.deepEqual(b.m.v, a.m.v);
  assert.deepEqual(b.m.ledger, a.m.ledger);
});

test('rides segment automatically: start on touch, end once released and settled', () => {
  const { rec, ended, checkpoints } = session(true);
  assert.equal(ended.length, 1);
  const s = ended[0].summary;
  assert.ok(['settled', 'coasted out'].includes(s.endReason), s.endReason);
  assert.ok(s.duration > 12 && s.duration < 54, `duration ${s.duration}`);
  assert.ok(s.distance > 5, `distance ${s.distance}`);
  assert.equal(s.preset, 'rider002');
  assert.equal(s.params.ratio, 120);
  assert.deepEqual(s.events.map((e) => e.type), ['param']);
  assert.ok(checkpoints.length >= 1, 'checkpoints during the ride');
  assert.ok(rec.active, 'second ride in progress');
});

test('samples at 20 Hz with every field, thumbs blank while released', () => {
  const r = session(true).ended[0];
  assert.deepEqual(Object.keys(r.columns), FIELDS);
  const n = r.columns.t.length;
  assert.ok(Math.abs(n - r.summary.duration * 20) <= 2, `${n} samples for ${r.summary.duration}s`);
  assert.equal(r.columns.t[0], 0);
  assert.ok(Number.isNaN(r.columns.noseThumb[n - 1]));
  assert.ok(Number.isFinite(r.columns.noseThumb[5]));
});

test('CSV and JSON exports carry config, events and every sample', () => {
  const r = session(true).ended[0];
  const csv = toCsv(r).trim().split('\n');
  assert.ok(csv.some((l) => l === '# param ratio=120'));
  assert.ok(csv.some((l) => l.startsWith('# event t=') && l.includes('linkDamping')));
  const header = csv.findIndex((l) => l === FIELDS.join(','));
  assert.equal(csv.length - header - 1, r.columns.t.length);
  const j = JSON.parse(toJson([r]));
  assert.equal(j.rides[0].columns.speed.length, r.columns.t.length);
  assert.equal(j.rides[0].params.maxDeck, 35);
});
