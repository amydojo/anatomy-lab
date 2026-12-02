/* Observation non-interference and continuity check (offline).
 * 1. The shipped solver compiled plain vs with observation patches + contact audit: every fixed-step
 *    position, blocked flag and ground flag must be bitwise identical on every seed.
 * 2. The plain baseline must equal the preserved directional-recapture mode-A rows bitwise.
 */
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import * as L from "./regulation_core.mjs";
const seeds = L.loadSeeds().seeds;
const preserved = JSON.parse(gunzipSync(fs.readFileSync("docs/evidence/directional-recapture/local-reproduction-report.json.gz")));
const out = [];
for (const seed of seeds) {
  const runs = {};
  for (const [name, S, audit] of [["plain", L.SolverPlain, false], ["observed", L.Solver, true]]) {
    const { sim } = L.seededSim(S, seed, audit ? { contactAudit: L.reasonAudit() } : {});
    const ps = [];
    for (let step = 1; step <= seed.steps; step++) {
      sim.advance(L.STEP, L.operatorInput(seed, step));
      ps.push([...sim.s.p, sim.s.edgeBlocked ? 1 : 0, sim.s.ground ? 1 : 0]);
    }
    runs[name] = ps;
  }
  const same = runs.plain.every((r, i) => r.every((x, k) => Object.is(x, runs.observed[i][k])));
  let preservedA = null;
  if (seed.kind === "impulse-cycle") {
    const ref = preserved.results.find((r) => r.start === seed.start && r.mode === "A");
    preservedA = !!ref && ref.rows.every((r, i) => r.p.every((x, k) => Object.is(x, runs.plain[i][k])) && r.blocked === !!runs.plain[i][3]);
  }
  out.push({ seed: seed.id, steps: seed.steps, observationIdentical: same, matchesPreservedModeA: preservedA });
}
console.log(JSON.stringify(out));
fs.writeFileSync(process.argv[2] || "identity-check.json", JSON.stringify(out));
if (!out.every((r) => r.observationIdentical && r.matchesPreservedModeA !== false)) process.exit(1);
