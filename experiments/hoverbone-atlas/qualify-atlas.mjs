// HOVER BONE / ATLAS — riding qualification of a territory at a scale.
// Scripted fixtures ride the unchanged RIDER 002 through the page's tick path; every number
// is measured, nothing is tuned. A territory/scale is admitted only on these measurements.
import { createRider, STEP } from '../reincarnation/rider.mjs';
import { thumbs, steeringRider } from '../reincarnation/evidence.mjs';
import { createRecorder } from '../hoverbone-afterburn/ride-telemetry.mjs';
import { advanceSpin } from '../hoverbone-afterburn/afterburn-pose.mjs';
import { rigSamples, measure } from '../hoverbone-afterburn/qualify.mjs';
import { survey, namedSpawns } from './terrain-intel.mjs';
import { at } from './territory.mjs';

export const ADMISSION = { heldFraction: 0.01, minMeanSpeed: 1.0, maxClosureFraction: 1e-3, minSupport: 0.97, maxContactImmobileFraction: 0.05 };

export function ride(T, spawn, input, seconds, { clearanceEvery = 0 } = {}) {
  const r = createRider({ world: T.world, surface: T.surface, spawn }), spin = [0, 0];
  let rec = null, supported = 0, ticks = 0;
  const R = createRecorder({ getConfig: () => ({ dt: STEP, body: 'AFTERBURN' }), onEnd: (x) => { rec = x; } });
  const view = { dt: STEP, cam: {}, camMode: 0, spin, body: 'AFTERBURN' };
  const samples = clearanceEvery ? rigSamples(r.m.p) : null, body = [];
  const t0 = performance.now();
  for (let k = 0; k < seconds / STEP; k++) {
    const before = { held: r.stats.held, pinned: r.stats.pinned, rejected: r.stats.rejected }, inp = input(r.m.time, r.stats.ridden);
    r.step(inp, STEP); advanceSpin(spin, r.m, STEP); R.tick(r, inp, view, before);
    ticks++; if (r.regions().every((x) => x.supported)) supported++;
    if (clearanceEvery && k % clearanceEvery === 0) body.push(measure(r, T.world, samples, spin).body);
  }
  const ms = performance.now() - t0;
  R.end(r, 'qualification');
  const a = r.audit(), s = rec ? rec.summary : null, im = s ? s.immobilization : { contactSeconds: 0, episodes: 0, recovered: 0 };
  return {
    seconds, ridden: r.stats.ridden, meanSpeed: r.stats.ridden / seconds, heldFraction: r.stats.held / r.stats.steps,
    rejectionsPerSecond: r.stats.rejected / seconds, pinnedFraction: r.stats.pinned / r.stats.steps,
    contactImmobileSeconds: im.contactSeconds, immobileEpisodes: im.episodes, recovered: im.recovered,
    states: s ? s.states : null, support: supported / ticks, impact: a.impact, riderWork: a.work,
    closureFraction: Math.abs(a.closure) / Math.max(1, a.work), cpuMsPerSimSecond: ms / seconds,
    bodyClipFraction: body.length ? body.filter((x) => x < 0).length / body.length : null,
    deepestClipM: body.length ? Math.min(...body) : null,
  };
}

export function qualify(t, s, { seconds = 30, seeds = [7, 11, 23], clearanceEvery = 240 } = {}) {
  const T = at(t, s), sv = survey(T, 300), spawns = namedSpawns(T, sv);
  if (!spawns.length) return { scale: s, admitted: false, reason: 'no validated spawn', survey: sv.stats, spawns: [] };
  const main = spawns[0].spawn, runs = [ride(T, main, thumbs(2, 120), 20, { clearanceEvery })];
  for (const seed of seeds) runs.push(ride(T, main, steeringRider(seed), seconds, { clearanceEvery }));
  const total = runs.reduce((x, r) => x + r.seconds, 0), sum = (f) => runs.reduce((x, r) => x + f(r), 0);
  const agg = {
    seconds: total, ridden: sum((r) => r.ridden), meanSpeed: sum((r) => r.ridden) / total,
    heldFraction: sum((r) => r.heldFraction * r.seconds) / total, rejectionsPerSecond: sum((r) => r.rejectionsPerSecond * r.seconds) / total,
    contactImmobileFraction: sum((r) => r.contactImmobileSeconds) / total, immobileEpisodes: sum((r) => r.immobileEpisodes), recovered: sum((r) => r.recovered),
    support: sum((r) => r.support * r.seconds) / total, closureFraction: Math.max(...runs.map((r) => r.closureFraction)),
    cpuMsPerSimSecond: sum((r) => r.cpuMsPerSimSecond * r.seconds) / total,
    bodyClipFraction: runs.every((r) => r.bodyClipFraction !== null) ? sum((r) => r.bodyClipFraction * r.seconds) / total : null,
    deepestClipM: Math.min(...runs.map((r) => r.deepestClipM ?? 0)),
  };
  const fails = [];
  if (agg.heldFraction > ADMISSION.heldFraction) fails.push('held');
  if (agg.meanSpeed < ADMISSION.minMeanSpeed) fails.push('travel');
  if (agg.closureFraction > ADMISSION.maxClosureFraction) fails.push('energy');
  if (agg.support < ADMISSION.minSupport) fails.push('support');
  if (agg.contactImmobileFraction > ADMISSION.maxContactImmobileFraction) fails.push('immobilization');
  return { scale: s, admitted: !fails.length, fails, survey: sv.stats, spawns: spawns.map((x) => ({ name: x.name, accepted: !!x.accepted, kind: x.probe?.kind, kL: x.probe?.kL })), aggregate: agg, runs };
}
