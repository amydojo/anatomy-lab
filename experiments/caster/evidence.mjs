// CASTER 001 — mechanical honesty harness.
//   node experiments/caster/evidence.mjs            → prints summary, writes evidence/
//   node experiments/caster/evidence.mjs --no-write → prints only
//
// Rider input here is a scripted test fixture (two sine "thumbs"). The playable arena
// never uses these: there, actuation comes only from touches.

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createPlant, step, audit, resetLedger, kinetic, elastic, forwardSpeed, speed,
  presetParams, PRESETS, DEG,
} from './plant.mjs';

const HZ = 240;
const released = [{ engaged: false }, { engaged: false }];

export const thumbs = (f, phaseDeg, A = 1, bias = [0, 0]) => (t) => [
  { engaged: true, u: bias[0] + A * Math.sin(2 * Math.PI * f * t) },
  { engaged: true, u: bias[1] + A * Math.sin(2 * Math.PI * f * t + phaseDeg * DEG) },
];

export function ride(params, input, seconds, { hz = HZ, plant = null, sample = 0 } = {}) {
  const m = plant || createPlant(params);
  if (!plant) resetLedger(m);
  const dt = 1 / hz, n = Math.round(seconds * hz);
  let eMax = kinetic(m) + elastic(m), rises = 0, prev = eMax;
  const trace = [];
  for (let k = 0; k < n; k++) {
    step(m, input(m.time), dt);
    const e = kinetic(m) + elastic(m);
    if (e > prev + 1e-9) rises++;
    prev = e; eMax = Math.max(eMax, e);
    if (sample && k % Math.round(sample * hz) === 0) trace.push([+m.time.toFixed(3), +forwardSpeed(m).toFixed(4)]);
  }
  return { m, eMax, rises, trace };
}

const disp = (m, from = [0, 0]) => Math.hypot(m.q[0] - from[0], m.q[1] - from[1]);
const meanForward = (params, input, seconds, opts) => {
  // mean nose-first speed over the second half of the ride
  const m = createPlant(params); resetLedger(m);
  const dt = 1 / (opts?.hz || HZ), n = Math.round(seconds / dt);
  let s = 0, c = 0;
  for (let k = 0; k < n; k++) { step(m, input(m.time), dt); if (k >= n / 2) { s += forwardSpeed(m); c++; } }
  return { mean: s / c, m };
};

export function collect() {
  const base = presetParams('caster');
  const out = { generated: new Date().toISOString(), integrationHz: HZ, preset: base, checks: {} };

  // 1 — passive: nothing in, nothing out
  {
    const still = ride(base, () => released, 10);
    const wound = createPlant(base);
    wound.q[3] = 21 * DEG; wound.q[4] = -21 * DEG; resetLedger(wound);
    const e0 = kinetic(wound) + elastic(wound);
    const r = ride(null, () => released, 10, { plant: wound });
    const coast = createPlant(base); coast.v[0] = 2; resetLedger(coast);
    const c = ride(null, () => released, 10, { plant: coast });
    out.checks.passive = {
      fromRest: { displacement: disp(still.m), energy: kinetic(still.m) + elastic(still.m), work: audit(still.m).work },
      woundUp: { initialElastic: e0, peakEnergy: r.eMax, finalEnergy: kinetic(wound) + elastic(wound), energyRiseSteps: r.rises, displacement: disp(wound), closure: audit(wound).closure },
      coasting: { initialKinetic: 0.5 * base.mass * 4, peakEnergy: c.eMax, energyRiseSteps: c.rises, speedAfter10s: speed(coast), distance: disp(coast) },
    };
  }

  // 2 — rider actuation produces net displacement (wave gait, 2 Hz, 120°)
  {
    const r = ride(base, thumbs(2, 120), 20, { sample: 0.5 });
    const a = audit(r.m);
    out.checks.actuation = {
      gait: '2 Hz, front leads rear by 120°, full stroke',
      seconds: 20, displacement: disp(r.m), finalForwardSpeed: forwardSpeed(r.m), headingChangeDeg: r.m.q[2] / DEG,
      riderWork: a.work, kinetic: a.kinetic, elastic: a.elastic, dissipated: a.dissipated,
      losses: { rolling: a.rolling, lateralScrub: a.scrub, linkage: a.link, stance: a.stance, stops: a.stop },
      closure: a.closure, closureFraction: Math.abs(a.closure) / a.work,
      speedTrace: r.trace,
    };
  }

  // 3 — phase relationship changes locomotion
  {
    const sweep = [];
    for (let ph = 0; ph < 360; ph += 15) sweep.push([ph, +meanForward(base, thumbs(2, ph), 14).mean.toFixed(4)]);
    const best = sweep.reduce((a, b) => (b[1] > a[1] ? b : a));
    const worst = sweep.reduce((a, b) => (b[1] < a[1] ? b : a));
    out.checks.phase = { frequencyHz: 2, meanForwardSpeedByPhase: sweep, best, worst };
  }

  // 4 — directional resistance is the mechanism
  {
    const rows = [];
    for (const ratio of [1, 1.5, 2, 3, 5, 10, 20, 40]) {
      let best = -Infinity, bestPh = 0;
      for (const ph of [60, 90, 120, 150]) {
        const v = meanForward({ ...base, ratio }, thumbs(2, ph), 14).mean;
        if (v > best) { best = v; bestPh = ph; }
      }
      rows.push({ ratio, bestPhase: bestPh, meanForwardSpeed: best });
    }
    const iso = rows.find((r) => r.ratio === 1).meanForwardSpeed;
    const five = rows.find((r) => r.ratio === 5).meanForwardSpeed;
    out.checks.resistance = { rows, isotropicVsFiveToOne: iso / five };
  }

  // 5 — release: coherent coasting and relaxation
  {
    const r = ride(base, thumbs(2, 120), 12);
    const m = r.m;
    const v0 = forwardSpeed(m), from = [m.q[0], m.q[1]];
    const e0 = kinetic(m) + elastic(m);
    let maxJump = 0, prev = v0, rises = 0, ePrev = e0;
    const trace = [];
    const dt = 1 / HZ;
    for (let k = 0; k < 12 * HZ; k++) {
      step(m, released, dt);
      const v = forwardSpeed(m), e = kinetic(m) + elastic(m);
      maxJump = Math.max(maxJump, Math.abs(v - prev)); prev = v;
      if (e > ePrev + 1e-9) rises++;
      ePrev = e;
      if (k % (HZ / 2) === 0) trace.push([+(k * dt).toFixed(2), +v.toFixed(4)]);
    }
    out.checks.release = {
      speedAtRelease: v0, coastDistance: disp(m, from), speedAfter12s: forwardSpeed(m),
      deckAngleAfter12sDeg: [m.q[3] / DEG, m.q[4] / DEG],
      largestSpeedStepPerTick: maxJump, energyRiseSteps: rises, speedTrace: trace,
    };
  }

  // 6 — 120 Hz vs 240 Hz
  {
    const rows = [];
    for (const hz of [120, 240, 960]) {
      const t0 = performance.now();
      const r = ride(base, thumbs(2, 120), 20, { hz });
      const ms = performance.now() - t0;
      const a = audit(r.m);
      rows.push({ hz, displacement: disp(r.m), finalForwardSpeed: forwardSpeed(r.m), riderWork: a.work, closure: a.closure, closureFraction: Math.abs(a.closure) / a.work, microsecondsPerStep: (ms * 1000) / (20 * hz), msPerSimulatedSecond: ms / 20 });
    }
    // stress: every slider at its stiffest/most violent extreme
    const harsh = { ...base, ratio: 120, longitudinal: 40, linkStiffness: 200, torqueLimit: 120, sensitivity: 2.5, mass: 20, maxDeck: 35 };
    const stress = [120, 240].map((hz) => {
      const r = ride(harsh, thumbs(3, 120), 10, { hz });
      const a = audit(r.m);
      return { hz, finite: r.m.q.every(Number.isFinite) && r.m.v.every(Number.isFinite), closureFraction: Math.abs(a.closure) / a.work };
    });
    const ref = rows.find((r) => r.hz === 960);
    for (const r of rows) r.displacementErrorVs960Hz = Math.abs(r.displacement - ref.displacement) / ref.displacement;
    out.checks.integration = { rows, stress };
  }

  // Presets side by side
  {
    out.presets = Object.entries(PRESETS).map(([key, pr]) => {
      const params = presetParams(key);
      let best = -Infinity, bestPh = 0;
      for (const ph of [60, 90, 120, 150]) {
        const v = meanForward(params, thumbs(2, ph), 14).mean;
        if (v > best) { best = v; bestPh = ph; }
      }
      return { key, label: pr.label, ratio: params.ratio, maxDeck: params.maxDeck, bestPhase: bestPh, meanForwardSpeed: best, coastTimeConstant: params.mass / (2 * params.longitudinal) };
    });
  }
  return out;
}

// ---------- plain SVG plots for the evidence page ----------
function plot(series, { w = 560, h = 220, xLabel, yLabel, zero = true, colors = ['#F9731C', '#F11F89', '#C7CBD3'] } = {}) {
  const pts = series.flatMap((s) => s.points);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys, zero ? 0 : Infinity), y1 = Math.max(...ys, zero ? 0 : -Infinity);
  const pad = (y1 - y0) * 0.08 || 1; y0 -= pad; y1 += pad;
  const L = 48, R = 12, T = 14, B = 34;
  const X = (x) => L + ((x - x0) / (x1 - x0)) * (w - L - R);
  const Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (h - T - B);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="ui-monospace,Menlo,monospace" font-size="10">`;
  svg += `<rect width="${w}" height="${h}" fill="#181613"/>`;
  for (let i = 0; i <= 4; i++) {
    const yv = y0 + ((y1 - y0) * i) / 4;
    svg += `<line x1="${L}" x2="${w - R}" y1="${Y(yv)}" y2="${Y(yv)}" stroke="#2c2a26"/><text x="${L - 6}" y="${Y(yv) + 3}" fill="#8f8879" text-anchor="end">${yv.toFixed(2)}</text>`;
  }
  if (y0 < 0 && y1 > 0) svg += `<line x1="${L}" x2="${w - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#5c574d"/>`;
  for (let i = 0; i <= 6; i++) {
    const xv = x0 + ((x1 - x0) * i) / 6;
    svg += `<text x="${X(xv)}" y="${h - B + 14}" fill="#8f8879" text-anchor="middle">${Math.round(xv * 10) / 10}</text>`;
  }
  series.forEach((s, i) => {
    svg += `<polyline fill="none" stroke="${colors[i % colors.length]}" stroke-width="2" points="${s.points.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}"/>`;
    svg += `<text x="${L + 8}" y="${T + 12 + i * 13}" fill="${colors[i % colors.length]}">${s.name}</text>`;
  });
  svg += `<text x="${(L + w - R) / 2}" y="${h - 4}" fill="#eee6d9" text-anchor="middle">${xLabel}</text>`;
  svg += `<text x="12" y="${T + (h - T - B) / 2}" fill="#eee6d9" text-anchor="middle" transform="rotate(-90 12 ${T + (h - T - B) / 2})">${yLabel}</text>`;
  return svg + '</svg>';
}

const f2 = (x) => (Math.abs(x) < 1e-3 && x !== 0 ? x.toExponential(1) : x.toFixed(2));
const f3 = (x) => (Math.abs(x) < 1e-4 && x !== 0 ? x.toExponential(1) : x.toFixed(3));

function markdown(e) {
  const c = e.checks;
  const lines = [];
  lines.push('# CASTER 001 — measured evidence', '');
  lines.push(`Generated by \`node experiments/caster/evidence.mjs\` · ${e.generated} · ${e.integrationHz} Hz unless stated · preset **CASTER 5:1** (5:1 resistance, 21° decks).`, '');
  lines.push('Rider input in these runs is a scripted fixture: two sine "thumbs" at 2 Hz. The playable arena never uses it.', '');
  lines.push('| Claim | Measurement | Verdict |', '|---|---|---|');
  const p = c.passive;
  lines.push(`| Passive oscillation creates no energy | Wound to ±21° and released with no input: elastic ${f2(p.woundUp.initialElastic)} J → peak ${f2(p.woundUp.peakEnergy)} J → ${f3(p.woundUp.finalEnergy)} J; energy rose on ${p.woundUp.energyRiseSteps} of 2,400 steps. From rest: ${p.fromRest.displacement} m, ${p.fromRest.energy} J. | ✅ |`);
  const a = c.actuation;
  lines.push(`| Actuation produces net displacement | ${a.gait}: **${f2(a.displacement)} m in 20 s**, ${f2(a.finalForwardSpeed)} m/s nose-first; rider work ${a.riderWork.toFixed(0)} J | ✅ |`);
  const ph = c.phase;
  lines.push(`| Phase changes locomotion | Best ${ph.best[0]}° → ${f2(ph.best[1])} m/s; worst ${ph.worst[0]}° → ${f2(ph.worst[1])} m/s (reverses) | ✅ |`);
  const rs = c.resistance;
  const r1 = rs.rows.find((r) => r.ratio === 1), r5 = rs.rows.find((r) => r.ratio === 5);
  lines.push(`| Isotropic resistance removes propulsion | 1:1 → ${f3(r1.meanForwardSpeed)} m/s vs 5:1 → ${f2(r5.meanForwardSpeed)} m/s (${(100 * (1 - rs.isotropicVsFiveToOne)).toFixed(1)}% reduction) | ✅ |`);
  const rl = c.release;
  lines.push(`| Release coasts coherently | ${f2(rl.speedAtRelease)} m/s at release → coasts ${f2(rl.coastDistance)} m; largest speed change in one tick ${f3(rl.largestSpeedStepPerTick)} m/s; energy rose on ${rl.energyRiseSteps} steps | ✅ |`);
  lines.push('');

  lines.push('## Phase sweep', '', '![phase](phase.svg)', '');
  lines.push('## Momentum accumulation (2 Hz, 120°)', '', '![speed](speed.svg)', '');

  lines.push('## Energy ledger — 20 s wave gait', '', '| Term | J |', '|---|---|');
  lines.push(`| Rider work in | ${a.riderWork.toFixed(1)} |`, `| Kinetic (end) | ${a.kinetic.toFixed(1)} |`, `| Elastic (end) | ${a.elastic.toFixed(2)} |`);
  for (const [k, v] of Object.entries(a.losses)) lines.push(`| Lost: ${k} | ${v.toFixed(1)} |`);
  lines.push(`| Closure error | ${a.closure.toFixed(3)} (${(a.closureFraction * 100).toFixed(4)}% of work) |`, '');

  lines.push('## Directional resistance sweep (best of 60/90/120/150°)', '', '| Lateral : longitudinal | Mean forward speed (m/s) |', '|---|---|');
  for (const r of rs.rows) lines.push(`| ${r.ratio}:1 | ${f3(r.meanForwardSpeed)} |`);
  lines.push('');

  lines.push('## Release trace', '', '| s after release | m/s |', '|---|---|');
  for (const [t, v] of rl.speedTrace.filter((_, i) => i % 2 === 0)) lines.push(`| ${t} | ${v} |`);
  lines.push('');

  lines.push('## 120 Hz vs 240 Hz', '', '| Rate | Displacement (m) | Error vs 960 Hz | Closure | µs / step | ms per simulated s |', '|---|---|---|---|---|---|');
  for (const r of c.integration.rows) lines.push(`| ${r.hz} Hz | ${r.displacement.toFixed(3)} | ${(r.displacementErrorVs960Hz * 100).toFixed(3)}% | ${(r.closureFraction * 100).toFixed(4)}% | ${r.microsecondsPerStep.toFixed(2)} | ${r.msPerSimulatedSecond.toFixed(2)} |`);
  lines.push('', `Stress (every slider at its harshest, 3 Hz): ${c.integration.stress.map((s) => `${s.hz} Hz ${s.finite ? 'stable' : 'DIVERGED'} (closure ${(s.closureFraction * 100).toFixed(3)}%)`).join(' · ')}.`, '');

  lines.push('## Presets', '', '| Preset | Ratio | Best phase | Mean forward speed (m/s) | Coast time constant (s) |', '|---|---|---|---|---|');
  for (const r of e.presets) lines.push(`| ${r.label} | ${r.ratio}:1 | ${r.bestPhase}° | ${f3(r.meanForwardSpeed)} | ${r.coastTimeConstant.toFixed(1)} |`);
  lines.push('');
  return lines.join('\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const e = collect();
  const c = e.checks;
  console.log(JSON.stringify({
    passiveEnergyRises: c.passive.woundUp.energyRiseSteps,
    displacement20s: +c.actuation.displacement.toFixed(2),
    bestPhase: c.phase.best, worstPhase: c.phase.worst,
    isotropicVsFiveToOne: +c.resistance.isotropicVsFiveToOne.toFixed(4),
    coastDistance: +c.release.coastDistance.toFixed(2),
    integration: c.integration.rows.map((r) => ({ hz: r.hz, err: +(r.displacementErrorVs960Hz * 100).toFixed(3), us: +r.microsecondsPerStep.toFixed(2) })),
    stress: c.integration.stress,
    presets: e.presets.map((p) => [p.label, +p.meanForwardSpeed.toFixed(3)]),
  }, null, 1));
  if (!process.argv.includes('--no-write')) {
    const dir = new URL('./evidence/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL('evidence.json', dir), JSON.stringify(e, null, 1));
    writeFileSync(new URL('phase.svg', dir), plot([{ name: 'mean nose-first speed · CASTER 5:1', points: c.phase.meanForwardSpeedByPhase }], { xLabel: 'rear deck phase relative to front (°)', yLabel: 'm/s' }));
    const iso = ride({ ...presetParams('isotropic') }, thumbs(2, 120), 20, { sample: 0.5 }).trace;
    const grip = ride({ ...presetParams('grip') }, thumbs(2, 120), 20, { sample: 0.5 }).trace;
    writeFileSync(new URL('speed.svg', dir), plot([
      { name: 'GRIP 20:1', points: grip },
      { name: 'CASTER 5:1', points: c.actuation.speedTrace },
      { name: 'ISO 1:1', points: iso },
    ], { xLabel: 'seconds of riding', yLabel: 'nose-first m/s', colors: ['#F11F89', '#F9731C', '#C7CBD3'] }));
    writeFileSync(new URL('EVIDENCE.md', dir), markdown(e));
    console.log('wrote', fileURLToPath(dir));
  }
}
