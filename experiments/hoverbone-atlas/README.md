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

## SUSTAINED PERFORMANCE — perceptual anatomy, bounded riding cost

Mechanical anatomy and perceptual anatomy are now separate. The renderer draws a **rendering derivative** of the cranium. Everything else keeps the authoritative 829,568-triangle mesh:
- support, collision and contact identity;
- surface anchors, recordings and ghosts;
- IMPRINT, which always draws FULL;
- sculpture exports.

Locomotion, the camera architecture and the recording format are unchanged. A deterministic 2-minute ride records byte-identical output before and after (same SHA-256).

**ANATOMY chip (ride HUD) and `?anatomy=full|200k|100k|40k`.** Tap to cycle FULL → 200K → 100K → 40K. The default is **100K**, and the choice persists like SHOT. Derivatives exist for the cranium only; other territories show `FULL · ONLY`.

### Rendering derivatives (`derive-anatomy.mjs`, `anatomy-lod.mjs`, `anatomy/`)

The derivatives are made with meshoptimizer 1.3.0. Simplification never moves a vertex, so every derivative vertex is a vertex of the source and keeps the source's full-resolution normal (normals transferred, no baking needed). Each file carries the source part, digest, SHA-256, counts and frame. The page refuses a derivative that does not match and draws FULL instead, with the reason.

| | triangles | file | method | mean / p95 / max deviation | normal error p95 | silhouette shift | contact error p95 | trail hidden → with render lift |
|---|---|---|---|---|---|---|---|---|
| FULL | 829,568 | (15 MB GLB) | — | 0 | 0 | 0 | 0 | 0 |
| 200K | 200,000 | 4.2 MB | attribute-aware | 0.013 / 0.037 / 0.14 mm | 1.6° | 0.011 mm (0.03%) | 1.7 px | 0.43% → 0.00% |
| **100K** | 100,000 | 1.5 MB | attribute-aware | 0.023 / 0.062 / 0.18 mm | 2.6° | 0.023 mm (0.06%) | 2.8 px | 2.97% → 0.00% |
| 40K | 39,998 | 0.6 MB | position-only | 0.042 / 0.105 / 0.31 mm | 8.5° | 0.039 mm (0.10%) | 4.4 px | 9.35% → 0.03% |

Notes on the table:
- **Deviation** is two-sided, in mm of the source anatomy.
- **Silhouette** is measured over 14 views.
- **Contact error** is where the drawn surface sits relative to 15,000 recorded contacts from two iPhone cranium rides, in px at CINEMA zoom (`evidence/anatomy-fidelity.json`).
- **Method choice:** I compared 12 candidates (2 methods × 2 normal sources × 3 sizes). Attribute-aware wins on shading at 200K and 100K at equal geometry; position-only wins at 40K, where geometry dominates.

**Render lift.** A coarser surface can rise above the true contact and hide trail ribbons, contact rings and the contact shade. Over a derivative, those three are lifted by about the p99.9 of that rise: 3, 4 and 8 × 10⁻⁴ local au × scale (≈0.06, 0.08 and 0.16 mm of anatomy). This is render-only. FULL keeps the accepted lifts exactly, and recordings are never touched.

**In-place comparison** (`evidence/anatomy-compare/`): ride, freeze, then switch quality with the same camera and the same trails. The noise floor (FULL vs FULL) is 0.

| | visibly different pixels, 3× VERTEX | visibly different pixels, 2.5× |
|---|---|---|
| 200K | 0.37% | 0.41% |
| 100K | 0.52% | 0.55% |
| 40K | 0.73% | 0.77% |

The differences are about one pixel of trail edge (the lift) plus low-frequency shading. 40K shows visible faceting along the suture ridge. 100K is the lightest tier that reads as the same anatomy.

### What degraded over long rides, and why (`sustain-profile.mjs`, `evidence/sustained-node.txt`)

A 10-minute profile at a1a6af9 separated the work and found growth in the app, not the device:
- **Trail draw calls grew without bound:** 37 → 635 per frame. Stride reduced vertices per chunk, never the chunk count.
- **Buffer churn:** the open tail of each trail was a new GPU buffer every frame, about 120 creates and deletes per second.
- **Checkpoints:** every 10 s a checkpoint snapshotted the whole ride inside a physics step, growing to about 35 ms by minute 10.

Physics per step, camera, diagnostics, heap and a fixed CPU **metronome** (2.4–2.6 ms throughout) stayed flat. **Thermal throttling remains a hypothesis.** The metronome is now in the camera CSV every 5 s, so a phone run can tell device slowdown (metronome rises) from app growth (metronome flat while frame time rises).

The fixes, none touching locomotion or the camera:
- **Paged trails.** Finished ribbon segments append into a few preallocated GPU pages, one draw per page. The open tail is one persistent buffer rewritten in place. A 10-minute ride now draws 4–10 calls per frame and allocates nothing per frame. Ghost and IMPRINT time cuts work as before.
- **Typed recorder columns.** A checkpoint snapshot is a memcpy instead of re-boxing about 2.6 M camera values. The output is byte-identical.
- **Adaptive checkpoints.** One every 10% of the ride (10–30 s), run after the frame instead of inside a physics step. The worst physics tick drops to 2–6 ms. A checkpoint at 10 minutes still costs 27–31 ms, about half of it the structured clone that IndexedDB also pays, now once every 30 s off the physics loop. Incremental persistence would remove it (see limits).

### Browser runs (`evidence/sustained-browser.json`)

These are 5-minute rides in headless Chrome on SwiftShader (software WebGL), iPhone 13 emulation, cranium 3×.

| | median frame | fps | heap / metronome over 5 min |
|---|---|---|---|
| FULL | ~383 ms | 2.6 | flat |
| 200K | ~233 ms | 4.3 | flat |
| 100K | ~90 ms | 10 | flat |
| 40K | ~95 ms | 10 | flat |

Below 100K the anatomy stops being what limits frames here. Software rendering exaggerates triangle cost, so these are **relative** numbers, not iPhone numbers. `gl.finish` does not block under SwiftShader, so the GPU split (`anatomyGpuMs`) is valid only on the device.

**On the iPhone:** ride 5–10 minutes on each of `?anatomy=full&perf=gpu` and `?anatomy=100k&perf=gpu`, then export CAMERA .CSV. Compare these columns:

| Column | What it separates |
|---|---|
| `frameMs` | frame pacing |
| `physMs` | physics |
| `camMs` | camera |
| `trailItemsMs`, `trailDraws` | trail cost |
| `anatomyGpuMs`, `restGpuMs` | anatomy vs everything else on the GPU |
| `metronomeMs` | device speed (thermal) |
| `heapMB` | memory |
| `boneTris`, `quality` | what was drawn |

## Evidence

- `node experiments/hoverbone-atlas/evidence.mjs qualify <territory>` measures the riding grid.
- `node experiments/hoverbone-atlas/evidence.mjs assemble` computes the bands and presets and writes `qualification.json`, which the page reads.
- `node experiments/hoverbone-atlas/evidence.mjs memory` measures preservation, spatial memory, sculpture and a 10-minute session.
- `node experiments/hoverbone-atlas/evidence.mjs report` writes `evidence/EVIDENCE.md`.
- `node --test experiments/hoverbone-atlas/atlas.test.mjs` runs 20 assertions, including the iPhone camera, shot, stall and wedge checks and four PERF checks (bounded trails, derivative identity, fidelity bounds, mechanics on the authoritative mesh).
- `node experiments/hoverbone-atlas/derive-anatomy.mjs [outDir] [--candidates]` rebuilds the derivatives (deterministic: byte-identical output).
- `node experiments/hoverbone-atlas/anatomy-fidelity.mjs` measures them and writes `evidence/anatomy-fidelity.json`.
- `node experiments/hoverbone-atlas/sustain-profile.mjs <minutes> <scale> <seed>` profiles a long ride per minute (`DUMP=1` prints the recording hash).

## Honest limits

- **Two physical iPhone rides so far** (3 December: cranium 3× and cranium 2.5×). The camera cuts are fixed (CONTINUITY, confirmed on the second ride: a 129° rig cut showed as at most 3.4° per sample). The wedge is now noticed (WEDGE WATCH).
- **Open: a 4.5-second hitch at 2:13 on the first ride.** It is not a wedge: the board was never pinned there, but frames stalled for up to 1.1 s. It is being debugged separately.
- **Wedges remain possible** in cranium creases (see WEDGE WATCH). ATLAS tells the rider; only a change to RIDER 002's contact rule would remove them.
- **Remaining device checks.** The rendering-quality comparison and the sustained runs were measured in Node and in software WebGL, not on the iPhone. The default (100K) rests on fidelity and visual evidence; whether 100K buys anything over 200K on the phone's GPU is the open measurement (columns above). If the phone shows no difference, 200K is the safer default.
- **Checkpoints are still whole-ride snapshots.** About 30 ms at 10 minutes, once every 30 s, off the physics loop. Appending only the new rows to storage would make them constant-time; that is a store change I have not made.
- **The derivative is drawn while a FULL copy can stay resident** after IMPRINT is opened (instant swap; about 20 MB of GPU memory).
- **Qualification is scripted.** Bands come from scripted riders. A human rider can reach places the fixtures did not, and on the cranium in particular those places include rough anatomy outside the qualified behaviour.
- **AFTERBURN's visual clipping persists.** It comes from the VECTOR-shaped validation envelope. On the cranium at 2.5× and 4×, the rendered body touched bone in 1.8% of sampled poses, up to 54 mm (visual only).
- **Large exports.** OSTEOLOGY of the cranium is about 22 MB. A 10-minute ride is 11 MB on the device and 32 MB as JSON.
- **The ghost is pose playback.** It is not physics replay, and a remapped ghost shows only the drawing.
- **The scale slider snaps to 0.05×.**

## HOVER BONE / RESONANCE 001
Isolated on ATLAS PERF 100a553, source CLASSIC / RESONANCE 541fe84. Exact pinned plant and rider, accepted recoil and unified renderer copied byte-for-byte. Accepted overdrive equations factored into post-step hook. Only clean committed steps with both supported regions harvest/deliver; next original step admits positions. Rejected/pinned/held/unsupported step cancels discharge, retains reserve and original impact accounting. No collision bypass. Reset clears charge. Navigation/blur/hidden stop release. Overlay projects board with presented camera. LINK HUD becomes charge; ?resonance=off restores rails and disabled reservoir. Recorder events and session reservoir summary; existing column and spatial formats retained. RIDER 002 / touch A; no gamepad branch integration. Native acceptance pending.

## RESONANCE 002 / VISUAL REGULATION
Presentation only. Default regulated field, ?visual=classic restores 001 visual. Distinguish actual eligible 400 J READY from 800 J FULL, armed lift cue from actual clutch state, discharge from actual output, catch from real paired touch reacquisition. No forced waiting: early re-touch stays valid, and field reappears even during discharge. No pseudo-contact or camera change. Small existing HUD labels, no new visual overlays. Interrupted contact cancels wake. Core collapses over .095 s and transfers over .18 s (visual timings only). Original mechanics, launch, recoil, camera, contact and readInput preserved. Native legibility still to be tested.

## RESONANCE 003 / RECEPTIVITY
Default visual only. ?visual=regulation retains 002, ?visual=classic retains 001. Measured discharge power falling to 72% of its observed peak (or completed/interrupted discharge) latches a soft return invitation. That threshold is an authored perceptual cue, not a mechanically optimal catch point. The same core opens toward the prior finger positions, persists until paired touch, and follows actual contact immediately, including one finger early and paired touch before the cue. No targets, forced timing, input or energy changes. Offscreen board: return field uses prior screen contact midpoint without claiming a board position. No native acceptance yet.

## DIRECTOR / OVERTURE 001
Isolated cinematic branch from accepted RECEPTIVITY 003 5d6620d. Default cranium 3× VERTEX, same qualified anatomy, actual vehicle and live ride rig. 14-second macro/revelation/orbit/descent/hand-off followed by indefinite invitation. Canon copy: "You've lived here your entire life." then "Now explore it." Touch interrupts sequence and is processed by the unchanged thumb mapping immediately. Normal camera continues independently; authored camera affects only render, restored for next frame. Path sampled at 12 Hz against exact world rays; runtime segment clearance guard; unsafe path falls back to invitation/live rig, unsafe skip uses a brief fade. No fake charge or rider motion, no forced waiting. Minimal shell with toggle back to LAB. ?intro=off bypasses intro and restores original launch territory selection. Reduced-motion skips intro. No sound yet; no native visual acceptance claimed.

## DIRECTOR 002 / KINETIC OVERTURE
Default 30-second edited overture; ?intro=overture retains 001, ?intro=off bypasses. Existing iPhone evidence windows have paths/contacts but not full articulated recorded launch; the performer is explicitly scripted, separate real RIDER 002 / anatomical collision / OVERDRIVE state. No fake motion, fake charge, or player-state transfer. Contact trails are sampled from actual support; demo layers cleared on exit. Discharge is attempted only once after 16s when real reservoir >=400 J and speed >.8; it is not guaranteed in a particular anatomical run. Camera uses close mechanical, lateral tracking, front carving, anatomy reveal, pursuit/discharge and trail reveal shots. Intended cuts, measured sightline checks, ghost fallback. End/early touch clears tagline and HUD; original input and live ride loop preserved. Audio is original optional Web Audio, user unlock required, not native verified. No actual browser/phone capture yet.

## DIRECTOR 003 / INVITATION
Default 34s revision, ?intro=kinetic original 002 (with selected RESONANCE presentation), ?intro=overture original camera tour, ?intro=off lab. Default phase C; ?phase=A/B/C and historical visual flags retained. Separate performer starts at validated FRONTAL when available; original 002 preserved. First shots ease framing outward. Held front-facing cranial reveal chooses among six anterior angles based on visible actual contact trail samples; fits mesh sample bounds to aspect ratio, fog off. No synthetic trail or eye-socket label; exact orbital passage is not guaranteed and needs native visual confirmation. At full completion only, chooses a validated spawn orientation with 7 supported centre probes (0.252 au) and >=0.075 au distance from sampled demo contacts; heuristic ridge score. If unavailable retains original spawn. Player starts untouched; early skip never moves player. Centre probes are not swept ride qualification. No soundtrack redesign, no physics changes. Phase 004 C imported unchanged with A/B comparison and extended CSV.

## DIRECTOR 003 / TEMP SCORE — THE FLOOR IS BREATHING V046
Local-file soundtrack gate for default INVITATION. Import user-supplied original or 34-second edit; first 34 seconds at original pitch, fade final 0.85s, no synth overlay. IndexedDB caches audio locally when supported; no external upload and no audio binary committed. Explicit start for browser audio activation, optional silent entry. Track follows director time (bounded playback-rate drift correction or seek beyond 350ms); pauses on skip/arrival/navigation/hidden. Original KINETIC/O VERTURE comparison paths retain prior audio. No changes to camera composition or rider physics. Native audio playback not verified.

### Local score reliability patch
File selection enables start synchronously, persistence is best-effort only; no physics/camera loop while awaiting entry. Native file picker, explicit audio gesture, bounded playback start, silent exit remains available during an attempted start. Cache not relied on for playback. Original audio source still user-local, not hosted. Native iPhone confirmation pending.

## TRAILER 001 / THE FLOOR IS BREATHING
?trailer=1 selects a 48s real-time editorial cut; default INVITATION remains 34s. Actual supplied track analyzed: 120 BPM pulse, fuller arrangement 16s and break 40s; authored cuts on the approximate half-second beat grid, not live beat tracking. 0–8 mechanical sequence, 8–16 held skull recognition, 16–28 dynamic pursuit and actual gated discharge, 28–40 imprint and world scale, 40–44 title card, 44–48 stinger. One cranial territory, real independently simulated rider and contacts; no prerecorded MP4, no guaranteed orbit passage/discharge. Local audio requires full master or 48s edit, separately cached; no audio binary hosted. Original input and physics untouched; native visual and audio acceptance pending.

### Native media reliability / trailer
Actual 48s MP3 validated offline, no silent source. Native audio element with preview controls, explicit unmute and volume 1 on start. Removed all per-render-frame seeking, playback-rate adjustment and volume writes; audio plays uninterrupted at original rate. Sound chip reflects actual media progress and buffer status. Rendering can drift from audio under heavy load; no claim of frame-exact synchronization. Source file still local. Native device output unverified.

## TRAILER 002 / CHOREOGRAPHY
Default ?trailer=1; ?trailer=1&edit=001 retains previous authored timeline. Source 48s V046 MP3 measured quarter-second transient grid and ~120 BPM kick periodicity. Media currentTime drives edit clock; no repeated audio seeks/rate changes. 240Hz isolated actor catches up to media in up to 48 steps/frame. Max/late-frame lag exposed in director qualification; silent fallback follows frame time. 2Hz phrase-shaped drive with four-second bias; planar check full 800J at 16s, real launch, peak 5.819 m/s, spring energy peak mean ~22ms after quarter-second grid (4–8s). Actual launch attempted once on 16s downbeat; if not eligible no fabricated or late launch. Shot changes on phrase boundaries, longer holds and shorter drop cuts. Original performer/cinematic/player/physics files preserved except wiring and read-only media clock. Native anatomical choreography and exact perceptual alignment unqualified; severe render load can lag physical action, not edit clock. No final MP4 export.

## TRAILER 003 / ATLAS REVEAL
?trailer=full selects a 96-second V046 musical edit; existing ?trailer=1 remains the accepted 48s cut. Measured source has major reduction at 40s, subdued 48–76s, near silence at 78s and full return at 80s. First 44s retain cranial recognition and beat-locked choreography, femur 1x from 44–64s, ilium 3x from 64–80s, title at 78s and cranium finale 80–96s. Secondary worlds preload before audio start, use independently validated spawns, actors, actual contact traces and renderer bone sets. Missing scene falls back to the cranial performer. Player territory and fixed-step mechanics untouched. Edit clock reads native media time; physical catch-up bounded; gated real launch attempts at 16 and 80 seconds, no fabricated effect. Full local MP3 edit required for end fade; original master accepted. No final rendered MP4, no native mobile or real multi-anatomy motion qualification yet. Preloading increases memory/load time; native evaluation required.

## TRAILER 004 / THRESHOLD
?trailer=full default ending: 88–91s clear exterior pullback, 91–96s optical descent into a live rig attached to the same cranial performer. No mesh scale, physics or rider pose replacement. Demo input coasts from 88.5s. At arrival same actor/rig/continuity/spin become player; recorder begins on player input with existing session-relative baseline, demo traces fade over 12s of live play without entering user trace export. Route probe tests actual forward support and sampled trace clearance; not a guarantee of unseen rideable corridor. Optical path guarded by ray segments; safety fallback may use fade after 1.5s if blocked, not claimed seamless in that case. ?ending=003 restores old ending. Typography borrows SOMATIC STUDIO e5a93be paintPhrase glyph measurement and depth-plane shader: cached glyphs, true GL depth test, restrained weights, foreground invitation. Original audio 96s retained; no ambient extension, no native visual or sound verification. Existing intro and 48s unaffected by new path; title styling updated globally.

## SPATIAL TITLES / trailer typography
Default full THRESHOLD only; ?type=004 preserves previous title treatment. Recognition 10.15–15.9s in two independently fixed world planes, title 77.65–80s within the anatomical scene rather than a black card, invitation 93–96s anchored from the actual arrival camera. Ray-sampled approximate visibility, measured glyph textures, bounded world-depth travel, exact ATLAS perspective projection and actual depth test; no screen-following captions. Existing thumb prompt after arrival retained. Original performance, camera, music, threshold and physics unchanged. Native GPU and perceptual legibility unverified.

## TRAILER 005 / HORIZON
Default full trailer, ?type=005 compares prior spatial titles, ?type=004 previous THRESHOLD text. Recognition staged across YOU’VE LIVED (8.05–10), HERE (10.15–12.8), YOUR ENTIRE LIFE (12.95–15.95); NOW EXPLORE IT 93.05–96. Actual world ray probes rank candidate horizons by visibility contrast across vertically separated rays; fixed glyph planes rise in world coordinates and retain actual depth occlusion. The two-tone white/pink identity returns on the dark musical break with gentle recession. Wide holds now have small guarded lateral drift/lens breathing; femur pursuit lowered for parallax. Trailer-only monitor detects half-second windows with <.09m travel, speed <.25m/s and actual rejection/held increments; after .75s accumulated low progress, alternate bounded beat-locked actuator patterns, then use a real anatomy/trace cutaway while struggling. No teleport, energy injection, or modification to live plant. All episodes/recovery attempts exposed in director qualification. Not offline take selection; actual stalls can persist. Native recording review shows long authored static holds but video alone cannot prove exact mechanical jam times. Preserve THRESHOLD mechanism from 88s onward; different demo inputs may change arrival pose. Native legibility, camera and anatomical recovery unqualified.

## TRAILER 006 / COMPOSITION
Default ?trailer=full, ?type=horizon restores HORIZON. Prior horizon placement anchored text to a camera that subsequently moved; invitation incorrectly anchored to future arrival camera. New explicit screen-calibrated world-depth staging: 10–12.05 YOU’VE LIVED, 12.05–13.75 HERE, 13.75–16 YOUR ENTIRE LIFE, 94.15–96 NOW EXPLORE IT. Title card white/pink unchanged. All recognition cues use the sustained cranial reveal. Authored rise / readable hold / exit, bounded projected quad corners each frame. Ray samples choose small horizon adjustment and depth; if no qualified skyline prioritize legibility. Reprojection uses the currently presented camera, not a fixed world landmark; depth testing and anatomical occlusion remain real. Approximate sampled visibility, no per-pixel guarantee. Review mode ?review=12.9 advances actual simulation at .16s/render until selected edit time and freezes silently; accelerated diagnostic framing not exact real-time reproduction. Existing score, mechanical performer, THRESHOLD ending unchanged; recognition recovery cover prevented from changing shot. No native visual certification.

## TRAILER 007 / ART DIRECTION
Recognition designed against supplied native frame, two distinct typographic compositions, not three same-style center labels. Portrait cranial anchor lowered .145; landscape anatomy shifted right and reduced .76 to leave a left column. Fixed Roboto Condensed Bold outline subset (Apache-2.0), crisp cool white and AFTERBURN orchid. First composition small YOU’VE LIVED plus monumental HERE rising behind mesh, second YOUR ENTIRE / LIFE left aligned. The previous final invitation geometry/timing remains from COMPOSITION, ink cool white. Pink title gains halftone gradient via CSS. Prior ?type=006 retained. Same motion/score and threshold path. Static recorded-frame study reviewed, actual GPU/native composition still pending. Font outlines derived from Roboto Condensed, copyright Google, licensed Apache License 2.0 https://www.apache.org/licenses/LICENSE-2.0 .

## KINETIC SCORE 001 / V046 movement translation
Opt-in ?trailer=full&score=kinetic; default 007 unchanged. Original WAV first 96s analyzed at 44.1kHz with 2048-point STFT/512 hop, four bands, average 0.5s envelopes normalized to individual 95th percentile and quantized. Authored phrase masks map low/body to stroke amplitude, mid to inter-deck phase, bright-band to bounded second harmonic articulation, sustained sections to subharmonic carve and steering bias. Retains 2 Hz fundamental, 22ms actuator anticipation selected among 0/22/45ms on real planar RIDER002. Opening 0–44s: original 160.052m, kinetic 159.843m; original 22.14ms vs kinetic 8.61ms mean spring-energy crest absolute distance to nearest quarter-second grid during 4–8s; both reach 800J and launch at 16s. New peak 5.844m/s, closure 0.0454J. Isolated planar femur/ilium-duration score trials 71.763/49.322m, not anatomy runs. Camera, typography, score playback, stall monitor, physical launch gate and THRESHOLD mechanism unchanged. Different performer trajectory can change arrival pose. Not source separation, native choreography/actual anatomical stall reduction not qualified. No fake pose or injected energy. Same 96s audio file required.

## KINETIC SCORE 002 / TAKE GATE
Opt-in kinetic trailer defaults to take safety; ?take=001 restores prior musical score. Actual named-spawn reserve actors are rehearsed before playback: 300 real fixed steps; minimum net displacement .022au, travel .30m, speed .45m/s, <=12% pinned/held, supported nonintruding endpoint. Arrival takes additionally coast 480 real steps, require no pinned/held increments and finite residual speed <=3.5m/s. Work yields every 60 ticks; bounded candidate counts (3 per region, 2 arrival). Runtime monitors net gimbal displacement as well as travelled distance and pin/hold ratio; 1.5s sustained low progress triggers a cut to available reserve on half-second boundary. Intentional idle does not erase unresolved stalls. Independent take cuts retain global musical time and break contact strips; no fake trajectory or modification to the live plant. At 88s reject an unresolved or unqualified finale and choose a preflight arrival actor, otherwise original validated player spawn. Recheck the coast at 96s, use a safety fade if needed. Same actor is adopted for healthy takes. Reserve availability depends on actual geometry and can be exhausted; no claim every stall is eliminated. Arrival reserve held during optical transition rather than driven into another crease; fallback player spawn is stationary-qualified, not guaranteed rideability. Preflight adds startup cost. Native anatomical results available via director qualification.take reports; fixture checks not device validation. Existing music, typography, THRESHOLD interpolation and live physics unchanged.
 
Actual legacy exact-triangle slab test: {"name":"slab","net":0.15488084878345665,"travel":1.8807061386958812,"blocked":0,"ok":true,"arrival":true,"endSpeed":1.4819773111450618,"intrusion":-1}. Safe residual momentum admitted; not a cranial or native hardware test.
