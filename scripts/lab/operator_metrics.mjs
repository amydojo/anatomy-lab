/* Operator-referenced metrics for the regulator arms (offline post-processing).
 * A governor that holds or re-aims changes the command the solver sees, so metrics computed from the
 * governed command flatter it. Here every arm is scored against the RIDER's command: the
 * reconstructed push/brake and the aim the shipped system interpreted from the rider's input in the
 * unmodified baseline (A) at the same fixed step. Held steps (rider drives, governor sends < .12)
 * count as not realized.
 *   node scripts/lab/operator_metrics.mjs out.json reg-1.json [reg-2.json ...]
 */
import fs from "node:fs";
import * as L from "./regulation_core.mjs";
const { sub, dot, len, unit, tangent, STEP } = L;
const seeds = L.loadSeeds().seeds;
const [outPath, ...files] = process.argv.slice(2);
const result = [];
for (const f of files) {
  const rep = JSON.parse(fs.readFileSync(f, "utf8"));
  const arms = rep.regulators?.arms || [];
  for (const seedId of [...new Set(arms.map((a) => a.seed))]) {
    const seed = seeds.find((s) => s.id === seedId);
    // Interpreted rider aim per step from the unmodified baseline.
    const { sim, origin } = L.seededSim(L.SolverPlain, seed);
    const aims = [];
    for (let k = 1; k <= seed.steps; k++) {
      sim.advance(STEP, L.operatorInput(seed, k));
      const n = unit(sim.report().contactNormal);
      aims.push(tangent(n, sim.s.syncAim || sim.s.f));
    }
    for (const arm of arms.filter((a) => a.seed === seedId)) {
      let requested = 0,
        along = 0,
        driven = 0,
        blocked = 0,
        held = 0,
        prev = origin;
      for (const [step, x, y, z, ground, blk, push] of arm.track) {
        const op = L.operatorInput(seed, step),
          p = [x, y, z],
          d = sub(p, prev);
        prev = p;
        if (!ground || (op.push || 0) <= 0.12) continue;
        driven++;
        requested += 0.18 * op.push * (1 - (op.brake || 0)) * STEP;
        along += dot(d, aims[step - 1]);
        if (blk) blocked++;
        else if (push <= 0.12) held++;
      }
      const end = arm.track.at(-1);
      result.push({
        seed: seedId,
        policy: arm.policy,
        riderDrivenSteps: driven,
        rhoRider: requested > 0 ? along / requested : null,
        blockedFraction: driven ? blocked / driven : null,
        heldFraction: driven ? held / driven : null,
        notRealizedFraction: driven ? (blocked + held) / driven : null,
        finalNet: len(sub([end[1], end[2], end[3]], origin)),
      });
    }
  }
}
console.log(JSON.stringify(result, null, 1));
fs.writeFileSync(outPath, JSON.stringify(result));
