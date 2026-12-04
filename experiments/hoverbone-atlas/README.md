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

**The problem.** The accepted camera rig (pinned legacy) re-aims in one frame when bone covers its view (a *safety cut*), and IMMERSIVE re-aims just as fast when the board's frame flips:
- **Phone ride (cranium 3×, 3 December):** CINEMA turned 45° at 1:44.30 and 30° at 1:44.70.
- **QA stress rides on `308578d`:** 56.9° in CINEMA on cranium 3×, and 133.5° in IMMERSIVE on cranium 2.5×, landscape. The first version of CONTINUITY skipped to the first clear view when the gradual path went through bone, and passed IMMERSIVE's own jumps straight through.

**How it works now.** `continuity.mjs` runs after `rig.step`, and the presented view obeys one hard rule: **it never turns more than 2.8 rad/s** (2.67° per 60 Hz frame). Nothing skips and nothing falls back.
- **Pass-through.** While the rig is continuous, the presented camera is the rig's, value for value.
- **When the rig jumps, or its view is about to close**, each frame CONTINUITY turns toward the reachable view that:
  - keeps the centre line to the gimbal clear now;
  - keeps it clear 0.15–0.3 s ahead along the board's travel (projected onto the bone);
  - is not closing;
  - and is otherwise closest to the rig's view.

  "About to close" means the view looks up from below the board's plane and bone will come within 0.09 au on that sightline. The step back toward the rig always wins when its centre line is clear now and ahead. Otherwise the view leans up over the board, by 25°, 50° or straight down the board's normal.
- **Distance and lens stay the rig's.**

**The cutaway.** A view the bone still covers is reported (`blocked`). The ATLAS renderer then opens a **sightline cutaway**: bone inside a capsule from the board to the eye is not drawn, so the board stays visible. It opens over about 80 ms and closes over about 250 ms.

**Tuning.** `escape` (default 2.8 rad/s) lets the camera turn faster only while it is covered. It trades a faster pan for shorter cutaways:

| Escape rate | Max per frame | Covered frames (48-case sweep) | Longest cutaway |
|---|---|---|---|
| 2.8 rad/s (default) | 2.67° | 1.9% | 2.6 s |
| 4.5 rad/s | 4.3° | 0.8% | 0.58 s |
| 7 rad/s | 6.7° | 0.4% | 0.35 s |

**Checks.**
- **iPhone window** (`evidence/iphone-cranium3x-20261203.json`, replayed through the unchanged rig on the exact cranium 3× world):
  - at most 2.67° per frame and 8° between samples (the rig: 54°);
  - bone never on the sightline;
  - pass-through frames identical to the rig.
- **QA sweep** (48 cases: femur 1×, cranium 2.5× and 3×, ilium 4×; two inputs; three cameras; two orientations), the QA's own harness, unmodified:
  - per-frame turn: at most 2.67° (was 133.5°);
  - the board never leaves the frame;
  - frames with a pod hidden: 2,842 (was 3,435);
  - bone on the centre line: 2.2% of frames (was 0), covered by the cutaway.

  Per case: `evidence/camera-sweep.json`.
- **Acceptance tests** include both QA failures and the iPhone window.

## SHOT and GHOST — continuity across the whole shot (comparison build)

**What the phone showed** (cranium 3×, 33096b8). Rotation was bounded, but the rest of the shot still jumped, because CONTINUITY passed the rig's distance, zoom and composition straight through:
- **158.15 s:** zoom went 26.8 → 54.3 → 21.4 in two samples, so the board doubled on screen, then shrank.
- **189.30 s:** distance went 0.27 → 0.10 → 0.27 au.

In the pinned rig, distance snaps to the clearance behind the camera and snaps back out once the board is framed better farther away. The lens drops instantly and recovers over about 1.5 s. The hard cutaway also opened as a conspicuous porthole onto the dark inside of the skull.

**The shot is one coupled state.** `continuity.mjs` keeps the 2.8 rad/s rotation bound, unchanged, as the comparison baseline, and adds:
- **The other components:** distance, screen scale (zoom), composition (anchor) and target offset follow the rig's desired shot by **one shared progress fraction** each frame. The fraction is set by whichever component is most constrained, and mid-swing by the rotation's progress, so a shot change arrives as one move.

  | Component | Bound |
  |---|---|
  | Screen scale (ln zoom) | 1.2/s |
  | Distance (ln d) | 1.2/s |
  | Anchor | 0.5 screen per s |
  | Target offset | 0.2 au/s |

- **Pass-through:** when the rig is steady, the fraction is 1 and the presented shot is the rig's, value for value.
- **Visibility:** measured from the presented eye.

**GHOST replaces HOLE in B.** Bone in a soft capsule from the board to the eye is drawn in a second, translucent pass, glass-like as the replay GHOST: faces turned to the eye clear to about 14%, contours stay lit. The anatomy keeps its shape and the board stays visible, with no ring and no porthole. It opens over 120 ms and closes over 350 ms.

**A/B comparison.**
- **The toggle:** **SHOT A · HOLE / SHOT B · GHOST**, top right during a ride. Or open the page with `?shot=a` or `?shot=b`.
- **A** is 33096b8's presentation: rotation-bounded orientation only, with the hard HOLE.
- **B** is the coupled shot with GHOST.
- The choice is remembered, and each switch is logged as a `shot` event.

**Results on the phone's own recorded shot**, run through both presentations at 60 Hz (`evidence/shot-comparison.json`). Resize is the camera-caused board resize per frame:

| | A | B |
|---|---|---|
| 158.15 s resize | ×2.62 | ×1.06 |
| 158.15 s zoom range | 21–54 | 23–28 |
| 189.30 s resize | ×2.66 | ×1.05 |
| 189.30 s distance range | 0.10–0.27 | 0.235–0.27 au |
| Whole ride: worst resize | ×2.80 | ×1.08 |
| Whole ride: frames where the board resizes by >25% | 22 | 1 |

The one B frame is the board itself turning end-on. In the 48-case stress sweep (`evidence/camera-sweep.json`), B keeps distance changes to ≤2% per frame (A: up to 194%) with rotation still ≤2.67° per frame, and the board never leaves the frame. Because B no longer dives in front of bone, bone covers the board in about 9% more frames, and those frames are veiled by GHOST.

**Phone check of B** (cranium 3×, IMMERSIVE, 159 s, 7e4a7d9).
- **What held:**
  - rotation never above 2.80 rad/s;
  - zoom and distance moved at most 0.041 per frame on the log scale (the rig: 0.454);
  - rig flips of up to 124° were absorbed into swings;
  - the vehicle never left the screen.
- **What failed:** after a 124° flip, the presented view **stood still for 0.7 s** (129.97–130.63 s) while bone covered the board, about 100° from the rig's view. A lean target the camera had already reached kept winning on a small persistence bonus. Reached targets are no longer candidates, and persistence does not apply while covered.
- **Results:**

  | | Before | After |
  |---|---|---|
  | Stress sweep: frames stalled while covered | 167 | 0 |
  | Stress sweep: longest covered stretch | 155 frames | 54 frames |
  | Phone's own episode (`evidence/iphone-cranium3x-20261204-immersive.json`): longest covered | 1.07 s | 0.45 s |

- **Frame rate:** the ride ran at about 41 fps (24.5 ms median). CONTINUITY and the diagnostics row add about 0.1 ms per frame, so they are not the cause. RIDER 002, unchanged, also ran about 1.6× slower per step than on earlier rides, which points to the device's state (thermal or Low Power Mode).

**Camera diagnostics.** Every presented frame of a ride is kept with it, and IMPRINT exports them as **CAMERA .CSV** (`diagnostics.mjs`; the ride CSV keeps AFTERBURN's format). Columns:
- presented and desired full basis;
- presented and desired distance, zoom, anchor and target, plus the eye position;
- per-frame presented and desired rotation, and the lag between them;
- the shot fraction;
- swing and rig-cut flags;
- the vehicle's screen-space bounds, size and nearest depth;
- the sightline treatment strength;
- visibility of the gimbal and each pod, and the blocked flag;
- which shot was active.

## WEDGE WATCH — knowing you're stuck

**The problem.** On the 3 December iPhone ride (cranium TECHNICAL 2.5×, OCCIPITAL spawn), the board wedged twice in one crease of the occipital bone:
- for 9 s from 22.4 s;
- from 38.25 s until the rider opened IMPRINT.

Through both, the thumbs were working and the decks were swinging, but the speed stayed exactly 0.

**The cause** is RIDER 002's own contact rule, unchanged here. A move is refused if it drives any body point into bone. In this crease the nose-deck tip rests against a steep wall, so every re-lay of the board swings it in, and every step is refused (72 per 50 ms sample). Rebuilt at the recorded pose in Node, the same wedge holds. A thumb pattern frees it only in rare cases.

**What ATLAS does.** The carve stays exactly as it is. `wedge.mjs` only reads the rider's step counters and the gimbal position:
- **The notice.** After 2 s of trying (a thumb down; time pinned while idle does not count) with the gimbal within 0.002 au and at least 80% of steps refused, the page shows **WEDGED IN A CREASE · TAP RESPAWN TO RIDE ON** and RESPAWN glows.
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
- `node --test experiments/hoverbone-atlas/atlas.test.mjs` runs the 15 assertions, including the iPhone camera, shot, stall and wedge checks.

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
