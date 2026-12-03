# HOVER BONE / CASTER 001

**MAPO DOFU™ INDUSTRIES — Experimental Mechanics.** Movement is not commanded. It is produced.

An isolated, playable mechanical instrument: two thumb-driven decks, an elastic central linkage, raked trailing casters and directional resistance. Nothing in the plant pushes the board forward. If it moves, the rider's actuation, the geometry and the resistance did it.

**Play:** `/experiments/caster/` on any preview of this branch. Locally: `python3 -m http.server 4173` from the repo root, then open `http://127.0.0.1:4173/experiments/caster/`.

- **Left thumb** drives the tail deck. **Right thumb** drives the nose deck. Touch anywhere in that half and drag up or down; up swings that deck's tip up on screen.
- Lift a thumb and its actuator goes limp. The deck relaxes through its springs, and the board coasts on its own momentum.
- The small dial plots nose articulation against tail articulation. It displays the plant's state and does nothing else: no gesture recognition, no assist.
- **TUNE** has the presets, every exposed constraint, 120/240 Hz, contact-force vectors and a live energy ledger.
- On desktop, `W`/`S` drive the tail and `↑`/`↓` drive the nose.

## Save & share — `config.mjs`

- **Auto-save.** Every slider move, preset choice and integration-rate change saves on the device (`localStorage`) and restores on refresh.
- **Live address bar.** The address bar always carries the current setup. An unedited preset travels by name (`?preset=rider002`). An edited setup carries only what differs from its preset (`?preset=rider002&linkDamping=3.3`). Opening a link loads that setup and saves it on the new device.
- **TUNE → SAVE & SHARE:**
  - **SHARE LINK** uses the iPhone share sheet, falling back to copying the link.
  - **EXPORT .JSON** downloads the full parameter set.
  - **IMPORT .JSON** loads a file. You can also paste a file's contents or a link and tap **APPLY PASTED**.
- **Validation.** Imports accept only known parameters with finite values. Slider-backed values are held to slider range.
- **Tests.** `config.test.mjs` round-trips every path and locks RIDER 002's values.

## Telemetry — `telemetry.mjs`, `telemetry-store.mjs`

Every ride records itself. Nothing needs to be armed.

- **Start and end.** A ride starts at the first thumb or key touch. It ends when the board has been released and nearly still for 3 s, after 30 s of input-free coasting, on RESET RIDE, or at 30 minutes; if you're still riding at the cap, a new ride begins.
- **What's sampled, at 20 Hz:** time, position, heading, forward and total speed, nose and tail deck angles, both thumbs (blank while released), both actuator torques, rider work, kinetic, elastic, dissipated and linkage energy, and cumulative ridden distance.
- **What's attached:** each ride carries the full 21-value configuration, preset and integration rate at its start, plus any mid-ride config, slider or rate changes as timed events.
- **Storage.** Rides go to IndexedDB on the device; the last 40 are kept. A ride in progress is saved every 10 s and when the page hides, so a refresh keeps it as *interrupted*.
- **Read-only.** The recorder only reads plant state. `telemetry.test.mjs` proves a recorded ride is bit-identical to an unrecorded one.
- **Export.** TUNE → TELEMETRY lists recent rides. Export one as CSV (the config sits in the `#` header lines) or JSON, export everything as one JSON, or clear.
- **REC indicator.** A small `● REC` line under the speed readout shows the ride number, time and distance while recording.

## Mechanical plant — `plant.mjs`

Planar multibody model with generalized coordinates `[x, y, θ, ψf, ψr]`:

| Part | Model |
|---|---|
| Rider + gimbal | Lumped mass and yaw inertia at the centre of the linkage |
| Decks | Two articulated bodies hinged at ±`hinge`, each with rotational inertia |
| Linkage | Torsion spring + damper on deck-to-deck bend (`ψf − ψr`) — the elastic memory |
| Stance | Weak spring + damper centring each deck on the rider |
| Casters | Pivot at `reach` along each deck. Wheel heading = deck heading + `atan(sin ψ · cot rake)`. Contact sits `trail` behind the pivot. |
| Contact | Linear viscous, directional: `cₗ` along the wheel, `ratio · cₗ` across it. Forces enter through the exact contact Jacobian. |
| Thumbs | Bounded actuator: `τ = clamp(k(ψ_thumb − ψ) − cψ̇, ±τmax)`, applied between rider and deck. Released means `τ = 0`. |
| End stops | Soft spring-damper stops 6° past the maximum deck angle |

**Integration:** linearly implicit in every velocity-linear (dissipative) term, explicit in springs and actuation. Stiff lateral grip cannot blow up. The ledger uses step-average velocity, so kinetic-energy bookkeeping is exact and the closure error isolates elastic-integration error.

**Presets** (parameters only, no propulsion terms):

| Preset | Notes |
|---|---|
| **CASTER 5:1** | The requested starting point: 5:1 resistance, 21° decks. Default. |
| **RIDER 002** | Physically tested by the rider (928 m displayed riding distance). Preserved exactly; locked by a test. 120:1, 4.5 N·s/m rolling, linkage 40 / 4.7, rake 20°, trail 0.14 m, reach 0.12 m, 35° decks, sensitivity 1.05×, actuator 101 N·m, stance 5, rider 33 kg, 240 Hz. Unlisted internals (gimbal and deck inertia, linkage length, actuator stiffness) are the shared defaults. |
| **GRIP 20:1** | Grippier contact, freer rolling |
| **ISO 1:1** | Control with equal resistance in every direction |
| **FIRST PASS** | The pre-tuning 5:1 geometry, kept so you can feel it wiggle in place |

## What tuning found

The first 5:1 geometry made 0.07 m/s, which is wiggling in place. A geometry search held the ratio at 5:1, the decks at 21° and the linkage stiffness at 40 N·m/rad or more, and found that 5:1 can ride. The levers were:

- a steep caster axis (rake 25°: more steer per articulation)
- a long trail (0.12 m)
- a long reach (0.42 m)
- a floating gimbal (low rider yaw inertia)
- heavier decks

Every search converged on the same corner. Treat these values as exploratory, not optimal.

At 5:1, linear viscous contact trades grip against coasting: rolling resistance is one fifth of lateral resistance by definition. This preset settles at about 0.85 m/s with a 4.5 s coast time constant. More anisotropy buys speed: GRIP 20:1 gives about 1.9 m/s.

## Evidence — `evidence.mjs`, `caster.test.mjs`

```sh
node experiments/caster/evidence.mjs                  # regenerate evidence/
node --test experiments/caster/caster.test.mjs experiments/caster/config.test.mjs experiments/caster/telemetry.test.mjs   # 21 assertions
```

The rider input in the harness is a scripted fixture of two 2 Hz sine thumbs. The arena never uses it. Results are in [`evidence/EVIDENCE.md`](evidence/EVIDENCE.md):

- **Passive:** a linkage wound to ±21° and released never gains energy, on 0 of 2,400 steps. From rest, nothing moves.
- **Actuation:** 15.2 m in 20 s at 5:1.
- **Phase:** 120° gives +0.84 m/s. 300° reverses at −0.28 m/s.
- **Isotropic 1:1:** keeps 1% of the propulsion.
- **Release:** coasts 3.7 m with no velocity discontinuity.
- **120 vs 240 Hz:** both are within 0.2% of a 960 Hz reference. Per-step cost is about 3 µs, so 240 Hz costs about 0.7 ms per simulated second. Both rates survive every slider at its harshest. 240 Hz is the default; 120 Hz is a safe fallback for weak devices.

## Model limits (stated, not hidden)

- **Planar abstraction.** Deck articulation stands in for RipStik deck roll plus caster steer, and there is no 3D roll or rider balance.
- **Contacts are viscous skids.** They are not ideal rolling constraints, and there is no Coulomb saturation.
- **Mass placement.** Rider mass is lumped at the gimbal, and deck mass is represented by rotational inertia only.

## Isolation

Everything lives in `experiments/caster/`. No anatomy, SDF or gyroscope code, and no imports from the rest of the repo. CONVERGENCE, CONTACT CONTINUITY, RHYTHM, TELEKINESIS and the accepted riding experience are untouched. Draft PR only; no merge.
