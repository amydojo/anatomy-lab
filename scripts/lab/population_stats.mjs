import fs from "node:fs";
const files = process.argv.slice(2);
const runs = files.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")).population.runs).filter((r) => r.census);
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))] : null; };
const d = (xs) => xs.length ? { n: xs.length, p10: +q(xs, .1).toFixed(4), p50: +q(xs, .5).toFixed(4), p90: +q(xs, .9).toFixed(4), max: +q(xs, 1).toFixed(4), mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(4) } : { n: 0 };
const out = { runs: runs.length, noSurface: 0 };
out.drivenBlockedFraction = d(runs.map((r) => r.drivenBlockedFraction));
out.realization = d(runs.map((r) => r.realization));
out.net2s = d(runs.map((r) => r.net));
out.blockRunSeconds = d(runs.flatMap((r) => r.blockRunsSteps.map((x) => x / 120)));
out.solverMsPerStep = d(runs.map((r) => r.solverMsPerStep));
const br = {}; for (const r of runs) for (const [k, v] of Object.entries(r.branches)) { const kk = k.split(":")[0]; br[kk] = (br[kk] || 0) + v; }
const tot = Object.values(br).reduce((a, b) => a + b, 0); out.branchShare = Object.fromEntries(Object.entries(br).map(([k, v]) => [k, +(v / tot).toFixed(4)]));
const rs = {}; for (const r of runs) for (const [k, v] of Object.entries(r.blockedReasons)) rs[k] = (rs[k] || 0) + v;
const rt = Object.values(rs).reduce((a, b) => a + b, 0); out.blockedRejectionShare = Object.fromEntries(Object.entries(rs).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / rt).toFixed(4)]));
const cen = { blocked: {}, admitted: {} };
for (const r of runs) for (const c of r.census) if (c.k > 0) { const b = c.blocked ? "blocked" : "admitted"; cen[b][c.geometry] = (cen[b][c.geometry] || 0) + 1; }
out.censusByAdmission = cen;
const on = runs.flatMap((r) => r.onsets);
const og = {}; for (const o of on) og[o.geometry] = (og[o.geometry] || 0) + 1;
out.onsets = { n: on.length, geometry: og };
const fans = on.filter((o) => o.available);
out.onsetFans = {
  n: fans.length,
  certifiedHeadingsOf8: d(fans.map((o) => o.available.filter((a) => a.certified).length)),
  anyCertified: fans.filter((o) => o.available.some((a) => a.certified)).length,
  intentCertified: fans.filter((o) => o.available.find((a) => a.deg === 0)?.certified).length,
  certifiedAndControllerAdmitsFirstStepUnderIntent: fans.filter((o) => o.available.some((a) => a.certified && a.admittedUnderIntent)).length,
  byGeometry: Object.fromEntries(Object.keys(og).map((g) => [g, { n: fans.filter((o) => o.geometry === g).length, anyCertified: fans.filter((o) => o.geometry === g && o.available.some((a) => a.certified)).length }])),
};
console.log(JSON.stringify(out, null, 1));
