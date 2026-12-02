# HOVER BONE / CYBERNETIC REGULATION — offline laboratory evidence

Research lane `research/hoverbone-regulation-001`, branched from CONVERGENCE `be726a8`
(runtime tree byte-identical to `b4d0473`). Nothing here is loaded by the runtime, edits the
CONVERGENCE gate, touches PR #68 or production, or adds locomotion authority.

## Evidence classes

| Class | Meaning | Files |
|---|---|---|
| reconstructed | De-identified sampled seeds from physical traces 0dea18c7 and 2a583a63, re-entered into the exact solver | `seeds.json`, `proprioception.json.gz`, `counterfactual.json.gz`, `regulators.json.gz`, `operator-metrics.json` |
| synthetic | Constant drive from random spawns within .12 of each seed, 2 s, 112 valid runs | `population.json.gz`, `population-stats.json` |
| reconstructed (reclassification) | Preserved directional-recapture A/B arms replayed bitwise and classified with the precise oracle + crossing audit | `directional-recapture-reclassified.json` |
| native-runtime | Shipped pages in Chromium (mobile project) on CI | `native-closure.md` |
| physical | Operator rides; not produced here | ledger only (`docs/preferred-experience.json`) |

No class is promoted into another. Nothing here is physical acceptance.

## Reused, unchanged

- Shipped solver `assets/atlas/marrow-surface.js` (SHA-256 `80476c4d…`, blob `04aa02ac` at b4d0473), compiled in memory
  with checked-anchor patches: test seed and recoil history (as the preserved harnesses), landing candidates, the
  directional-recapture mode-B lift, and **observation-only** labels of the admission branch and requested step.
- KINESIS configuration oracle (`kinesis-oracle.mjs`, precise mode, depth 16, margin .00005) with the same three
  open-topology relaxations as the preserved configuration-recovery and directional-recapture harnesses.
- Full-mesh crossing audit (`flow-intersection.mjs`), KINETIC articulation (`hover: .00035`, as the runtime ride asset),
  VECTOR 005 vehicle (19,986 triangles), 965,172 anatomy triangles.

## Integrity checks (all pass)

- `identity-check.json`: plain vs observed solver bitwise identical on all 5 seeds; plain baseline equals the preserved
  directional-recapture mode-A rows on all 3 IMPULSE cycles.
- Regulator continuity (`regulators.json.gz` → `continuity`): baseline and directional-recapture mode-B replays equal the
  preserved CI rows bitwise on all 3 cycles.
- `containment-equivalence.json`: BVH-culled containment parity equals the preserved brute-force parity on 88/88
  point–part tests (23 inside/ambiguous). Reference cost ~185 s per pose; accelerated ~ms after a one-time 4 s build.

## Reproduce

```
node scripts/lab/identity_check.mjs identity-check.json
node scripts/lab/containment_equivalence.mjs containment-equivalence.json
node scripts/lab/regulation_lab.mjs proprioception proprioception.json
node scripts/lab/regulation_lab.mjs counterfactual regulation-lab-counterfactual.json
LAB_SEED=<seed prefix> node --max-old-space-size=5500 scripts/lab/regulation_lab.mjs regulators reg-<seed>.json   # per seed
LAB_SEED=<seed prefix> node --max-old-space-size=3000 scripts/lab/regulation_lab.mjs population pop-<seed>.json   # per seed
node scripts/lab/operator_metrics.mjs operator-metrics.json reg-*.json
node scripts/lab/population_stats.mjs pop-*.json
node scripts/lab/classify_dirb.mjs directional-recapture-reclassified.json
```

Run from the repository root with Node 22. One seed per process: five cached oracle domains exceed 4 GB.

## Limits

Candidates are kinematic motion primitives (a line or arc in the start tangent plane projected on bone), not the
controller's dynamics; the articulation is warmed at rest. Certification is the conservative KINESIS envelope plus
swept intervals and conditional containment, not a solid-body proof. Seeds are sample-held reconstructions, not exact
replays of hidden state. Governor decisions in the regulator arms are computed offline and their cost is measured, not
budgeted. The synthetic population is a context sample around the failure neighbourhoods, not a riding population.
