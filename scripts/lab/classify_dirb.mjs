/* Classify the stop of the preserved directional-recapture mode-B arms (exact bitwise replays) with the
 * full-mesh crossing audit: confirmed intersection vs conservative refusal vs unresolved interval. */
import fs from "node:fs";
import * as L from "./regulation_core.mjs";
const seeds = L.loadSeeds().seeds.filter((s) => s.kind === "impulse-cycle");
const out = [];
for (const seed of seeds) {
  const D = L.localDomain(seed.seed.p);
  for (const mode of ["A", "B"]) {
    const { sim } = L.seededSim(L.Solver, seed, { directional: mode === "B" });
    const kin = L.newKinetic(), poses = [{ step: 0, pose: L.articulate(kin, sim.visual()) }];
    for (let k = 1; k <= seed.steps; k++) {
      sim.advance(L.STEP, L.operatorInput(seed, k));
      poses.push({ step: k, pose: L.articulate(kin, sim.visual()) });
    }
    const c = L.certify(D, poses);
    let intersecting = 0;
    for (const p of poses) if (L.classifyPose(D, p.pose).geometry === "confirmed-intersection") intersecting++;
    out.push({ seed: seed.id, mode, certifiedPrefix: c.prefix, poses: c.total, stop: c.stop, intersectingPoses: intersecting });
    console.log(JSON.stringify(out.at(-1)));
  }
}
fs.writeFileSync(process.argv[2] || "dirb-classification.json", JSON.stringify(out));
