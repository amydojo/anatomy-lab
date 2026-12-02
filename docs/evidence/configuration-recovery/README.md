# Configuration recovery feasibility — preserved CI evidence

Preserved on CONVERGENCE under operator FOUNDATION AUTHORIZATION (2026-12-01, step 3). Evidence only: no runtime, solver, geometry or envelope change accompanies this record.

| Field | Value |
| --- | --- |
| Workflow | `MARROW configuration feasibility` (`.github/workflows/configuration-recovery.yml` on `research/marrow-gyroscope-002`) |
| Run | 46594761240, conclusion `success` (job completed; this is not a geometric pass) |
| Source SHA | `5f3b67f289f2c2d4e8fc293122ac80ed0f6abc5d` |
| Created | 2026-12-01T06:59:40Z |
| Command | `timeout 660s node --max-old-space-size=6144 scripts/qualify_configuration_recovery.mjs archived/report.json` |
| Input artifact | `recovery-anchor-888940afb7a634277f5952418e91b8f2848b7905` (ID 15450175114, run 46569408883, digest `sha256:bc9f38336b9127d6b5f55e195f8e9d6827457b47f641e3485aea9004b1f65d18`) |
| Output artifact | `configuration-recovery-5f3b67f289f2c2d4e8fc293122ac80ed0f6abc5d` (ID 15460043932, 9491 B, digest `sha256:a4af502e7de9082b7e634e0fe730197547b8890647098f8140b5550d387a6caf`, expires 2027-03-01) |
| Preserved here | `ci-records.json.gz`: all 13 JSON result records the job printed, verbatim with log timestamps (uncompressed SHA-256 `90c6fd299e5b1113a3d3f912fb07de3b5cbecb337880992c8ce71652455a1038`) |

The output artifact itself could not be downloaded from this session (artifact blob host blocked), and the study cannot be re-run locally because it reads the run-46569408883 artifact. The CI log records are the preserved form.

## Result

From both archived lodged states (63.071 s and 76.040 s of physical trace `2a583a63…`), every strategy stops at fixed step 1 with `envelope-contact`: recorded input (modes A and B), redirect +90° and 180°, recoil, and lift. Net displacement is 0 in all 12 trials.

KINESIS conservative-envelope comparison on 108 sampled poses against the full-mesh audit (56 observed clear, 52 observed intersecting or ambiguous):

| Depth | Admitted clear | Admitted intersecting/ambiguous | p95 ms |
| --- | --- | --- | --- |
| 0 | 47/56 | 0/52 | 0.61 |
| 2 | 47/56 | 0/52 | 0.72 |
| 5 | 48/56 | 0/52 | 1.53 |
| 16 | 48/56 | 0/52 | 0.90 |

Correction attempts: from 63.071 s, crossing pairs 472 → 442 over 2 steps, then stopped (`no-monotonic-crossing-reduction`; final support not valid, centre gap −0.0182). From 76.040 s: `no-sampled-start-crossing` (0 sampled crossing pairs at the start).

Source topology: C1, C2, maxilla and mandible are each closed, single-component, with no boundary, non-manifold, inconsistent or degenerate faces.

## Conservative rejection versus confirmed intersection

These are different findings and must not be merged:

- **63.071 s start — confirmed sampled intersection.** The reconstructed vehicle already crosses bone (472 sampled triangle pairs here; 472–503 in run 46569408883).
- **76.040 s start — conservative rejection only.** The full-mesh sample finds 0 crossing pairs at the start, yet the depth-limited KINESIS envelope reports contact at step 1 for every strategy. Intersection at this start is **not** demonstrated.
- The envelope's 8–9 false rejections of observed-clear poses (out of 56) are the expected cost of zero false admissions. A stop by the envelope is a refusal, not proof of collision.

A falling crossing-pair count is recorded here as a diagnostic only. It is not geometric admission.

## Limits

Sparse sample-hold reconstruction of physical inputs; not full physical replay, exact original articulation or swept-volume certification. Sampled poses only.
