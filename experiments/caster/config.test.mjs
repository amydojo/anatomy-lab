// node --test experiments/caster/config.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, presetParams, DEFAULTS } from './plant.mjs';
import { resolve, toQuery, fromQuery, toExport, parseImport, toStored, fromStored, sanitizeParams } from './config.mjs';

test('RIDER 002 is preserved exactly as physically tested', () => {
  const pr = PRESETS.rider002;
  assert.equal(pr.label, 'RIDER 002');
  assert.equal(pr.integration, 240);
  assert.deepEqual(pr.params, {
    ratio: 120, longitudinal: 4.5, linkStiffness: 40, linkDamping: 4.7, rake: 20, trail: 0.14,
    reach: 0.12, maxDeck: 35, sensitivity: 1.05, torqueLimit: 101, stanceStiffness: 5, mass: 33,
  });
  // every value survives the slider surface untouched
  assert.deepEqual(sanitizeParams(pr.params), pr.params);
  const cfg = resolve({ preset: 'rider002' });
  assert.equal(cfg.hz, 240);
  assert.equal(cfg.modified, false);
  for (const [k, v] of Object.entries(pr.params)) assert.equal(cfg.params[k], v, k);
});

test('RIDER 002 matches the rider\'s full exported state, all 21 values + 240 Hz', () => {
  const ridden = {
    mass: 33, riderInertia: 0.25, deckInertia: 0.3, hinge: 0.2, reach: 0.12, trail: 0.14, rake: 20,
    longitudinal: 4.5, ratio: 120, linkStiffness: 40, linkDamping: 4.7, stanceStiffness: 5, stanceDamping: 0.6,
    drive: 240, driveDamping: 4, torqueLimit: 101, sensitivity: 1.05, maxDeck: 35, stopMargin: 6,
    stopStiffness: 900, stopDamping: 6,
  };
  const cfg = resolve({ preset: 'rider002' });
  assert.deepEqual(cfg.params, ridden);
  assert.equal(cfg.hz, 240);
  // pasting that raw state is recognised as RIDER 002, unedited
  const pasted = parseImport(JSON.stringify({ ...ridden, hz: 240 }));
  assert.equal(pasted.preset, 'rider002');
  assert.equal(pasted.modified, false);
  assert.equal(pasted.hz, 240);
});

test('existing presets and defaults are unchanged', () => {
  assert.deepEqual(PRESETS.caster.params, {});
  assert.deepEqual(PRESETS.grip.params, { ratio: 20, longitudinal: 3 });
  assert.deepEqual(PRESETS.isotropic.params, { ratio: 1 });
  assert.equal(DEFAULTS.ratio, 5);
  assert.equal(DEFAULTS.maxDeck, 21);
});

test('share link: unmodified presets travel by name', () => {
  const cfg = resolve({ preset: 'rider002' });
  assert.equal(toQuery(cfg), '?preset=rider002');
  assert.deepEqual(fromQuery(toQuery(cfg)), cfg);
});

test('share link: edited configs round-trip exactly', () => {
  const cfg = resolve({ preset: 'rider002', params: { linkDamping: 3.3, trail: 0.125 }, hz: 120 });
  assert.equal(cfg.modified, true);
  const back = fromQuery(toQuery(cfg));
  assert.deepEqual(back, cfg);
  const viaUrl = parseImport('https://example.vercel.app/experiments/caster/' + toQuery(cfg));
  assert.deepEqual(viaUrl, cfg);
});

test('export / import round-trips and rejects foreign files', () => {
  const cfg = resolve({ preset: 'grip', params: { mass: 51 } });
  const text = JSON.stringify(toExport(cfg));
  assert.deepEqual(parseImport(text), cfg);
  assert.deepEqual(parseImport(JSON.stringify({ ratio: 120, mass: 33 })).params.ratio, 120);
  assert.throws(() => parseImport('{"format":"something-else","params":{"ratio":3}}'));
  assert.throws(() => parseImport('not json and not a link'));
  assert.throws(() => parseImport(''));
});

test('local storage round-trips and ignores garbage', () => {
  const cfg = resolve({ preset: 'rider002', params: { sensitivity: 1.3 } });
  assert.deepEqual(fromStored(toStored(cfg)), cfg);
  assert.equal(fromStored('{'), null);
  assert.equal(fromStored('{"v":9}'), null);
});

test('sanitizing: unknown keys dropped, junk ignored, sliders held in range', () => {
  const s = sanitizeParams({ ratio: 500, mass: 'abc', thrust: 9, trail: '0.1', reach: NaN });
  assert.deepEqual(s, { ratio: 120, trail: 0.1 });
  assert.equal(resolve({ preset: 'nope' }).preset, 'caster');
  assert.equal(resolve({ preset: 'caster', hz: 999 }).hz, 240);
  assert.deepEqual(resolve({ preset: 'caster' }).params, presetParams('caster'));
});
