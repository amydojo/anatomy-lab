# HOVER BONE / ATLAS 001

*MAPO DOFU™ INDUSTRIES. One instrument. Infinite anatomical landscapes. Every movement leaves an impression.*

Open `/experiments/hoverbone-atlas/`. You land on FEMUR / RUNWAY at the accepted 1.0×. The controls are AFTERBURN's, unchanged:

- **Thumbs:** the left half of the screen drives the tail, the right half the nose. Let go to coast.
- **CINEMA:** cycles CINEMA, CHASE and IMMERSIVE.
- **RESPAWN:** returns you to the spawn.

There are three destinations:

- **TERRITORY:** choose the anatomy, its scale (presets or a continuous slider inside the qualified band) and an anatomically named spawn.
- **RIDE:** uninterrupted riding. Both caster drawings persist for the whole session, and every ride records automatically.
- **IMPRINT:** revisit a ride as a drawing wrapped around the anatomy. From there you can ghost it, save a time range as a line, sculpt it, and export or import.

## Preservation

- **The locomotion authority is unchanged.** RIDER 002 is imported unchanged from REINCARNATION 001: all 21 plant parameters, 240 Hz, the thumb mapping, the surface-relative contacts and the collision response.
- **The body is unchanged.** AFTERBURN's rig, articulation, materials and ignition button are imported unchanged too.
- **Archives are pinned.** REINCARNATION 001 (`971b1a2`) and CASTER AFTERBURN (`8a9cb6e`) are archived on `archive/…` branches. The tests hash-pin all 29 of their files plus the AFTERBURN 001 preview (`2a80f00`).
- **The canonical femur is reproduced exactly.** The femur at 1.0×, ridden through the whole ATLAS tick path (recording, spatial memory, drawing, posing, ghost, lines, sculpture), reproduces AFTERBURN's accepted ride state bit for bit.

## TERRITORY — anatomy as architecture

`territory.mjs` is the terrain provider. Every territory exposes the same set of properties:

- **Identity:** source, license, part, and a SHA-256 content digest of the decoded mesh.
- **Geometry:** the mesh itself.
- **Transform:** canonical ↔ local ↔ world.
- **Queries:** a scaled collision world for support and collision.
- **Anchors:** a stable source-triangle index.
- **Spawns** and **scale**.

The anatomy comes from the existing pinned atlas assets, recovered rather than regenerated. Both sources are CC BY 4.0 at 0.005 atlas units per source millimetre:

- **FEMUR / RUNWAY:** REINCARNATION's own loader, the accepted runway, unchanged.
- **ILIUM / BOWL:** the left pelvis from the same Denver Visible Human Female bundle. It is laid so the iliac fossa faces up; the fossa is found geometrically as the largest coherent concave surface.
- **CRANIUM / DOME:** BoneHub's `SKULL_CRANIAL_MAXILLA`, the pinned source MARROW rides (829,568 triangles), as the atlas decodes it.

**Terrain intelligence** (`terrain-intel.mjs`) probes the surface under the instrument's fixed footprint at the current scale. Each probe measures principal curvatures, classifies the spot (convex, concave, saddle, flat), and records support continuity, the largest normal change and clearance under overhangs. These measurements pick validated spawns:

- **FEMUR:** ANTERIOR CREST (the accepted spawn), LINEA ASPERA, GREATER TROCHANTER.
- **CRANIUM:** VERTEX, FRONTAL, PARIETAL, OCCIPITAL.
- **ILIUM:** FOSSA, ILIAC CREST, GLUTEAL WING.

They also report κL, curvature × half-footprint, per scale. This is world-design information only: none of it reaches the rider.

## SCALE — transform the world, preserve the instrument

Scale is applied as a transformed query against the unchanged exact-triangle structure: `world.ray(o, d, l) = s · base.ray(o/s, d, l/s)`. Normals, support, collision, curvature, spawns and recorded references all scale consistently. Nothing is rebuilt, and 1.0× is bit-identical. The vehicle, its inertia, actuators, resistance, linkage and input are never scaled.

Scale changes happen between rides: the current recording is finalised, a validated spawn is found at the new scale, and the scale, source identity, transform and unit conversion are stored with every recording.

Each territory was ridden on a grid of scales: 20 s of straight pumping plus five scripted steering riders × 30 s each. Admission criteria were fixed before measuring: held ≤ 1%, mean speed ≥ 1 m/s, energy closure ≤ 0.1%, both contacts supported ≥ 97% of ticks, and contact immobilization ≤ 5%. The continuous band is the contiguous run of admitted grid scales.

| Territory | Band | TECHNICAL | FREESTYLE | MONUMENTAL | Not in the band |
|---|---|---|---|---|---|
| FEMUR / RUNWAY | 0.75× – 8× | 0.75× | 2.5× (ACCEPTED 1.0×) | 8× | 0.5× fails support, energy, immobilization |
| ILIUM / BOWL | 2× – 8× | 2× | 4× | 8× | 1× and 1.25× fail; 1.5× passes alone, cut off by 1.75× (energy, immobilization) |
| CRANIUM / DOME | 2.5× – 4× | 2.5× | 3× | 4× | 2× fails (held, immobilization); 4.5× and 6× fail; 5× and 8× pass alone |

One universal multiplier would have been wrong:

- **Femur:** already playable at 1.0×.
- **Ilium and cranium:** need 2× and more before RIDER 002's unchanged whole-body validation stops rejecting their fine features.
- **Cranium in particular:** its admission is non-monotonic, because the steering riders reach the orbits, foramina and skull base. The band stops at 4×.

Full per-scale tables are in `evidence/EVIDENCE.md`, including travel, holds, rejections, contact immobilization and recovery, support, energy closure, AFTERBURN's visual clipping (reported separately from mechanical penetration), κL and CPU.

## IMPRINT — movement becomes a spatial artifact

`spatial.mjs` composes AFTERBURN's 81-channel recorder rather than replacing it. Ride segmentation and every channel are unchanged, and the spatial record is added on the recorder's own 20 Hz grid:

- **Pose:** the full articulated AFTERBURN pose. It rebuilds all ten assemblies, with an error of 0 at record time.
- **Anchors:** gimbal and both caster contacts, each as source triangle + barycentrics with canonical and world positions and support normals. Absent support is recorded as absent and never fabricated.
- **Drawings:** both casters' complete drawings, sampled every 0.0025 au of travel from the rider's own contact regions (no extra queries). They carry anchors, speed and link energy, and are broken into segments at every discontinuity.
- **Identity:** territory, part, digest, scale, transform and unit conversion.

Rides are format v2. AFTERBURN's own database is read-only, and its rides (v1) are listed as legacy gimbal paths with nothing spatial invented.

Live drawings persist for the whole session in chunked GPU ribbons. When a layer outgrows its budget, its finished chunks are re-baked at a coarser stride, which bounds rendering work; the recording keeps every sample.

In the IMPRINT viewer you can:

- orbit, pinch or wheel zoom, and double-tap to reset;
- scrub and play the drawing;
- isolate the nose or tail drawing;
- show the anatomy visible, translucent or hidden;
- show or hide the articulated body;
- select an IN/OUT range.

## GHOST

Previous rides and lines play back read-only, as an articulated AFTERBURN ghost or as trails only, with play, pause, restart and scrub. Playback is exact on the original territory and scale. At any other scale it is a surface-remapped trail drawn through the anchors, and it is labelled REMAPPED. Playback is 20 Hz pose interpolation for presentation, not a 240 Hz physics replay, and it never draws across a discontinuity.

## SCULPTURE

`sculpture.mjs` builds glTF 2.0 binaries (Y-up, metres, PBR, provenance and scale in `asset.extras`) from the recorded contact paths, with no smoothing:

- **DUAL TRACE:** Ignition and Orchid tubes with rotation-minimizing frames.
- **KINETIC:** surface ribbons whose width follows recorded speed, with a restrained colour response to link energy.
- **OSTEOLOGY:** the anatomy plus the drawing. Both sources are CC BY 4.0, so the anatomy is included with attribution.

1 atlas unit = 0.2 m, so a sculpture at world scale s is s × life size. PNG artwork is captured from the composed viewpoint. Every export is structurally validated before it is offered. The Khronos glTF Validator reports 0 errors and 0 warnings for all three styles.

## LINES

A line is a saved time range of a ride, stored as a versioned JSON artifact (`mapo-dofu/hoverbone-atlas-line` v1). It carries:

- territory and source identity, and the original scale;
- the starting configuration;
- the pose and both anchored drawings;
- duration and actual distance;
- a title and a preview image.

Lines save locally and export or import as files: no accounts and no backend. A line can be ghosted, or ridden from its validated start beside its own ghost.

## CONTINUITY — the camera never jumps

Under certain conditions the accepted camera rig (pinned legacy) makes a one-frame **safety cut**: when bone covers the line of sight, it re-aims instantly to a clear view. On the cranium dome, CINEMA (and CHASE, which shares its contact anchor) slowly returns toward its fixed world direction. That lagging view can sink below the board's tangent plane, and the bone then closes it. On the 3 December iPhone ride (cranium 3×), this turned the view 45° at 1:44.30 and 30° at 1:44.70 between telemetry samples. Both turns came mid-carve, with normal frame pacing and no rejected steps.

`continuity.mjs` runs after `rig.step` and changes only the presented view:

- **When it acts:** only on a frame the rig itself reports as a safety cut, and only when that cut turns faster than any continuous rig motion.
- **What it shows instead:** a swing toward the rig's new view, at up to 2.6 rad/s (about 7° per 50 ms sample). It eases out and always closes on the rig.
- **Bone check:** every frame of the swing is ray-checked. If the direct path is still buried, the view first rises toward the board's normal, the shortest way out of bone below the board.
- **Otherwise:** the presented camera is the rig's camera, value for value.

The rig's state, the rider, the contacts, the input and RIDER 002 are never read or written.

The test replays the phone's own board path (`evidence/iphone-cranium3x-20261203.json`, 95–106 s) through the pinned rig at 60 Hz, using the exact cranium 3× world. The replay reproduces the snaps at 104.35 s (41°) and 104.70 s (54°).

With CONTINUITY, in portrait and landscape:

- no between-sample turn exceeds 12°; the worst is 6.9°;
- no frame-to-frame turn exceeds 3°;
- bone never sits between lens and board;
- the presented camera differs from the rig's for 0.9 s in total.

IMMERSIVE never cuts on this path and passes through untouched. See `evidence/continuity-iphone.json`.

## WEDGE WATCH — knowing you're stuck

**The problem.** On the 3 December iPhone ride (cranium TECHNICAL 2.5×, OCCIPITAL spawn), the board wedged twice in one crease of the occipital bone:
- for 9 s from 22.4 s;
- from 38.25 s until the rider opened IMPRINT.

Through both, the thumbs were working and the decks were swinging, but the speed stayed exactly 0.

**The cause** is RIDER 002's own contact rule, unchanged here. A move is refused if it drives any body point into bone. In this crease the nose-deck tip rests against a steep wall, so every re-lay of the board swings it in, and every step is refused (72 per 50 ms sample). Rebuilt at the recorded pose in Node, the same wedge holds. A thumb pattern frees it only in rare cases.

**What ATLAS does.** The carve stays exactly as it is. `wedge.mjs` only reads the rider's step counters and the gimbal position:
- **The notice.** When the gimbal stays within 0.002 au for 2 s, with at least 80% of steps refused and a thumb used, the page shows **WEDGED IN A CREASE · TAP RESPAWN TO RIDE ON** and RESPAWN glows.
- **The record.** The CSV logs a `wedged` event.
- **Clearing.** The notice clears when the board moves or respawns.

Nothing is freed, moved or steered automatically.

**Checks.** Replayed on the phone's data, the watch fires at 24.3 s and 40.2 s, and once in a 2.5 s pin just before (37.55 s). It gives no false alarm on the 136 s cranium 3× ride. The test runs the real rider in the pocket (it fires at 2.0–2.1 s) and on 20 s carves on femur 1×, cranium 3× and ilium 4× (it never fires). It also checks that the rider's state is identical with and without the watch.

**Where wedges are.** `node experiments/hoverbone-atlas/wedge-scan.mjs [points]` seeds RIDER 002 at surveyed surface points × 4 headings at every preset. A pose counts as a wedge when the board is pinned at rest and no thumb pattern moves it within 2 s. Results are in `evidence/wedge-pockets.json`.

## Evidence

- `node experiments/hoverbone-atlas/evidence.mjs qualify <territory>` measures the riding grid.
- `node experiments/hoverbone-atlas/evidence.mjs assemble` computes the bands and presets and writes `qualification.json`, which the page reads.
- `node experiments/hoverbone-atlas/evidence.mjs memory` measures preservation, spatial memory, sculpture and a 10-minute session.
- `node experiments/hoverbone-atlas/evidence.mjs report` writes `evidence/EVIDENCE.md`.
- `node --test experiments/hoverbone-atlas/atlas.test.mjs` runs the 12 assertions, including the iPhone camera and wedge checks.

## Honest limits

- **Two physical iPhone rides so far** (3 December: cranium 3× and cranium 2.5×). The camera cuts are fixed (CONTINUITY, confirmed on the second ride: a 129° rig cut showed as at most 3.4° per sample). The wedge is now noticed (WEDGE WATCH).
- **Open: a 4.5-second hitch at 2:13 on the first ride.** It is not a wedge: the board was never pinned there, but frames stalled for up to 1.1 s. It is being debugged separately.
- **Wedges remain possible** in cranium creases (see WEDGE WATCH). ATLAS tells the rider; only a change to RIDER 002's contact rule would remove them.
- **Remaining device checks.** Rendering cost (829,568 triangles) and load time on the cranium were measured only in emulation (5–7 s there).
- **Qualification is scripted.** Bands come from scripted riders. A human rider can reach places the fixtures did not, and on the cranium in particular those places include rough anatomy outside the qualified behaviour.
- **AFTERBURN's visual clipping persists.** It comes from the VECTOR-shaped validation envelope. On the cranium at 2.5× and 4×, the rendered body touched bone in 1.8% of sampled poses, up to 54 mm (visual only).
- **Large exports.** OSTEOLOGY of the cranium is about 22 MB. A 10-minute ride is 11 MB on the device and 32 MB as JSON.
- **The ghost is pose playback.** It is not physics replay, and a remapped ghost shows only the drawing.
- **The scale slider snaps to 0.05×.**
