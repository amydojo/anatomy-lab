# HOVER BONE / REINCARNATION 001

*MAPO DOFU™ INDUSTRIES. CASTER is the instrument. Anatomy is its terrain. VECTOR is its body.*

Open `/experiments/reincarnation/` on a phone in landscape or portrait. Touch with both thumbs: the **left half moves the tail** and the **right half moves the nose**. These are the RIDER 002 controls copied verbatim from CASTER, with the same travel and the same sign convention. On desktop, W/S and the arrow keys behave as they do in CASTER. **CINEMA** cycles the camera (CINEMA, CHASE, IMMERSIVE). **RESPAWN** returns you to the femoral crest.

## What it is

The CASTER RIDER 002 plant from PR #69 is the **only** locomotion authority. `experiments/caster/plant.mjs` is imported unchanged; the test suite checks it byte for byte against fa9843f, together with the exact RIDER 002 parameter set at 240 Hz.

- **Wheels become magnetic contact regions.** Every tick the planar chart is the tangent plane at the gimbal's support point on bone. Each caster contact finds its own support patch below it. The along-wheel and across-wheel directions of each contact Jacobian are projected into that contact's own tangent plane (`surface-plant.mjs: surfaceStep`). On flat ground the projection is the identity, so `surfaceStep` *is* CASTER's `step`: the tests check a maximum state difference of 0 over 20 s.
- **Everything else is preserved.** Directional resistance (120:1), the elastic linkage, the raked caster geometry, passive coasting, independent heading, lateral freedom and the articulated deck dynamics are all intact. There is no thrust, no target velocity, no RHYTHM, no legacy steering and no recovery controller. The test suite also fails if any of those words or legacy entry points show up in the rider code.
- **The chart follows the bone.** The plant is translation-invariant, so the chart is re-centred each tick. Its frame is parallel-transported to the new normal, and that normal is low-passed by distance travelled.
- **The legacy stack is reused, read-only.** This includes `BodyVHF` (asset parse and hash), the exact-triangle lazy BVH from `BodyMarrow.collision`, the contact traversal in `BodyMarrowSurface.contact`/`transport`, and the accepted `BodyMarrowSurface.rig` camera. The camera reads the rider's state and has no locomotion authority. The four scripts are hash-checked unchanged.

## Whole-body validation

Before a step is committed, the linkage segment, each deck's tip corners and each pod are swept against the exact femur triangles.

- **Rule.** A move is rejected only if it *increases* intrusion beyond what was already committed. Shallow grazes under 0.0025 au are tolerated, while steep walls are not.
- **Response.** A rejected move gets a mechanical response, not a scripted one:
  1. Inelastic impulses remove the approach velocity of the offending point, applied through the plant's own mass matrix.
  2. If that is not enough, the gimbal coordinates and then the jammed deck are frozen.
  3. Only as a last resort is the whole step held.
- **Energy accounting.** Kinetic energy removed by impacts is logged, so the energy ledger still closes.

## VECTOR

The vehicle is drawn with VECTOR's own VELOCITY assets and materials, at 0.555× scale, so the complete RIDER 002 vehicle matches VECTOR's accepted 0.0742 au footprint. One metre of plant equals 0.085 atlas units.

Every visible motion is mechanical state:

- deck yaw is ψ;
- pod steer is the caster δ;
- the linkage colour is its stored elastic energy;
- the contact rings sit at the actual support points;
- the trails are the caster contact paths.

The decks also pitch and roll about their hinge to keep their pods over bone. This is massless kinematic conformity and adds no energy.

## Evidence

`node experiments/reincarnation/evidence.mjs` writes `evidence/EVIDENCE.md`. `node --test experiments/reincarnation/reincarnation.test.mjs` asserts:

- **Isolation.** The plant and the legacy scripts are unchanged.
- **Transplant identity.** On flat ground the surface step equals the CASTER step exactly.
- **Flat-slab equivalence.** The full rider on exact triangles matches the planar plant.
- **Femur straight run.** Speed stays within 3% of planar RIDER 002.
- **Free riding.** Three scripted steering riders over 90 s each are never trapped.
- **Wall impact.** No penetration, and the impact is logged.
- **Energy closure.** Closure stays under 0.1% of rider work.
- **No banned locomotion.** None of the propulsion or legacy-locomotion vocabulary appears.

## Honest limits

- **Femur only.** Arena is the left femur only (hash-verified VHF bundle). Pelvis and patella joint pockets trapped the vehicle, so they are left out of this first arena.
- **No gravity.** The leg is laid supine and the vehicle rides wherever its magnetic contact holds. Shaft curvature therefore reads as terrain, not as slope.
- **Spiral drift.** A board pumped dead straight drifts into a slow helix around the shaft. That is RIDER 002's own planar path, which runs about 30° off its starting heading, now wrapped around a cylinder.
- **Edges.** Riding off a contact edge (the condyles, or the open shaft ends of the segmented femur) is treated as a wall.
- **Tested in emulation only.** Checked in headless Chrome with iPhone 13 emulation (software GL). Real iPhone Safari is untested: that evaluation is the point of this preview.
