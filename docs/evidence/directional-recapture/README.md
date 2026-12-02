# Directional lift and recapture — preserved CI evidence

Preserved on CONVERGENCE under operator FOUNDATION AUTHORIZATION (2026-12-01, step 3). Evidence only. No runtime, solver, geometry or envelope change accompanies this record, and ESCAPE is not authorized by it.

| Field | Value |
| --- | --- |
| Workflow | `MARROW directional recapture` (`.github/workflows/directional-recapture.yml` on `research/marrow-gyroscope-002`) |
| Run | 46599775070, conclusion `success` (job completed; not a geometric pass) |
| Source SHA | `f7c5fbdddd7ad1a9d79b6f4daf27a992dc658192` (report `pin`: `f4e29177bc73667b069d3d6bff5e01ea29ba1982`) |
| Created | 2026-12-01T07:36:42Z |
| Command | `node scripts/qualify_directional_recapture.mjs` (self-contained; reduced seeds embedded in the script) |
| Physical sources | trace `0dea18c7…` (three new IMPULSE cycles) and trace `2a583a63…` (two archived lodged states) |
| Geometry | 965,172 anatomy triangles; 19,986 VECTOR triangles |
| Output artifact | `directional-recapture-f7c5fbdddd7ad1a9d79b6f4daf27a992dc658192` (ID 15464605156, 344,596 B, digest `sha256:977bd3a3f5ab06ac87227e7c9803150e7d20c02c5d51d9f483df5ec62d9d0171`, expires 2027-03-01) |
| `ci-records.json.gz` | all 15 JSON result records the CI job printed, verbatim with log timestamps (uncompressed SHA-256 `e8766ef5b351c01baea660dc08b2d626ee52b75d5aef3a130c3e07a330cb28e5`) |
| `local-reproduction-report.json.gz` | full `report.json` from re-running the same command at the same SHA on 2026-12-01 (Node v22.23.5, 14 m 50 s; uncompressed SHA-256 `0ae901ed32a02090961ec511762397c4dce50e20267d549992f8dcef3945a705`) |

**Reproduction check.** All 15 locally reproduced result records are identical to the CI records except the wall-clock field `proxy.cpuMs`. With `cpuMs` removed, both record sets hash to `b007d77767795a140c21dd5b47747a427e7981d74c5c392486463683533b25ba`. The CI artifact itself could not be downloaded from this session (artifact blob host blocked).

## Modes

- **A**: existing ordinary lift, unchanged.
- **B**: adds a bounded tangential goal, tangent(flightUp, syncAim) × 0.18 × liftAuthority, only while ordinary lift and a valid carve are held.
- **C**: as B, but coasts on the retained grip instead of a tangential capture pull.

B and C are test-only in-memory patches. They have no runtime authority.

## Result — new physical cycles (trace `0dea18c7…`)

| Cycle start (ms) | Mode | Net at landing | Blocked after landing | Envelope audit |
| --- | --- | --- | --- | --- |
| 119160 | A | .000127 | 93/94 | full interval, no stop |
| 119160 | B | .0408 | 81/94 | stopped at step 158, `envelope-contact` |
| 119160 | C | .0415 | 59/94 | stopped at step 146, `envelope-contact` |
| 124478 | A | .000107 | 100/132 | full interval, no stop |
| 124478 | B | .0635 | 132/132 | stopped at step 196, `envelope-contact` |
| 124478 | C | no landing | — | stopped at step 222, `envelope-contact` |
| 128579 | A | .000190 | 5/26 | full interval, no stop |
| 128579 | B | .0108 | 12/26 | stopped at step 158, `envelope-contact` |
| 128579 | C | .0315 | 0/0 | stopped at step 189, `envelope-contact` |

Mode A reproduces the physical observation (recorded launch-to-recapture net .000181 / .000117 / .000221 atlas units). Counterfactual lifts from the two archived lodged states (63.071 s and 76.040 s) stop at step 0: the conservative envelope is already in contact at the start.

## Conservative rejection versus confirmed intersection

Every B and C stop above is the conservative KINESIS envelope (`envelope-contact`). This study does not run the full-mesh audit at those steps, so **articulated intersection during B and C flight is not demonstrated**. It is equally not excluded. The same envelope falsely rejected 8 of 56 observed-clear poses at depth 5 in run 46594761240.

Before any mechanical change is prescribed, each B/C stop must be classified by full-mesh audit as either a confirmed crossing or a conservative refusal. A falling crossing-pair count is a diagnostic, not geometric admission.

## Limits

From the report: sample-held reconstructed world aim and input, not an exact replay of the original screen input or hidden state. The three new cycles use observed fixed-step indices and rounded commands. The older two are deliberate counterfactual ordinary lifts. Geometry uses the prior precise KINESIS surface envelope plus conditional containment, not exact runtime continuous articulation.
