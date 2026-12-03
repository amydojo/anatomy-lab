# HOVER BONE / AFTERBURN 001

*MAPO DOFU™ INDUSTRIES. CASTER is the instrument. Anatomy is its terrain. AFTERBURN is its body.*

Open `/experiments/hoverbone-afterburn/` on the iPhone. You ride exactly as in REINCARNATION 001:

- **Thumbs:** the left half of the screen drives the tail and the right half drives the nose. Let go to coast.
- **CINEMA** cycles the accepted camera modes (CINEMA, CHASE, IMMERSIVE).
- **RESPAWN** returns you to the femoral crest.
- **RIDES** opens a sheet where you can switch between AFTERBURN and the VECTOR comparison, and export every recorded ride.

## What is preserved

The work is consolidation: both accepted implementations are reused untouched.

- **REINCARNATION 001** is archived at `971b1a2` (branch `archive/hoverbone-reincarnation-001-accepted`). Its rider, surface plant and terrain are *imported* from `experiments/reincarnation/`, not copied. The RIDER 002 plant, its exact 240 Hz configuration, the thumb mapping, the surface-relative contact mechanics and the collision response are therefore the accepted code itself.
- **CASTER AFTERBURN** is archived at `8a9cb6e` (branch `archive/caster-afterburn-accepted`). Its `experiments/caster/` files are brought in byte-for-byte: the rig, its materials and its own qualification test.

The test suite hash-pins all 29 files of both implementations and fails if any of them changes. It also runs the page's per-tick path (wheel spin, telemetry, AFTERBURN posing) against the bare REINCARNATION rider and requires a state difference of exactly zero.

## AFTERBURN on bone

AFTERBURN's accepted rig (10 assemblies, 6,368 triangles, 7 PBR materials) is drawn from the plant's actual state. Its hierarchy stays rigid: spine, then deck, then caster, with the segment ring and wheel under the caster.

- **Spine and ignition button:** sit on the gimbal's support on the bone. They take the plant's heading θ, and the button depresses with the linkage's stored energy.
- **Decks:** each deck's hinge tube sits on the mechanical hinge. AFTERBURN's hinge tube height equals the accepted hover to within 0.3 mm. The deck pitches and rolls so that its rigid caster seat aims at the plant's caster pivot laid on bone; its yaw is the plant's ψ.
- **Casters:** each caster sits on the plant's pivot, with its trail aimed at the plant's contact laid on bone. The tread therefore stands on the magnetic contact region where the directional resistance acts. Caster steer is the plant's δ.
- **Wheels:** wheel roll is the plant's rolling speed along the wheel, integrated per tick. The segment ring follows AFTERBURN's own spin relation.

On flat ground this reproduces AFTERBURN's accepted planar rig node for node (1.5 µm).

**Contact positions are never moved for the model.** The femur shaft is tightly curved relative to the 0.84 m vehicle, so the hinge-to-pivot chord laid on bone rarely equals AFTERBURN's rigid length. That difference appears as the caster travelling along the deck's pod slot (median 19 mm, 99th percentile 140 mm). It never shows up as a moved contact or an inward deck slide, so AFTERBURN's qualified spine-to-shell clearance only opens: minimum 12.4 mm against 11.6 mm planar.

Measured over 1,450 poses on the femur (`evidence/EVIDENCE.md`):

- **Treads:** sit a median 1.9 mm from the plant's contact.
- **Body contact with bone:** the spine, decks and casters touch bone in 0.41% of poses, the deepest by 12 mm. AFTERBURN's lower spine and caster forks sit below the collision envelope that validates motion, which is REINCARNATION's (linkage, deck tips, pods).
- **Wheels dipping into bone:** wheels meet bone by design. Where the shaft curves across the tread, they dip in, by a median 1.7 mm (1% of poses past 11 mm).

These are visual measurements. The collision response is unchanged.

VECTOR stays available in the RIDES sheet, drawn exactly as REINCARNATION 001 draws it.

## Riding telemetry

Every ride records automatically on the device, using CASTER 001's recorder, segmentation and export formats, extended to 81 channels at 20 Hz:

- **Position and surface:** world position, heading and velocity; surface identity; gimbal and per-contact support normals.
- **Articulation:** deck yaw, pitch and rate; caster steer; wheel spin.
- **Riding:** forward, lateral and net speeds; thumbs and torques; energy ledger.
- **Contact:** rejected motion (count and kind), resolved impulses, impact energy, pinned and held time, current held run, intrusion.
- **Presentation:** camera mode, target, view direction, distance, zoom and anchor; frame interval, worst frame, physics cost, ticks and capped frames.
- **Body:** which body was on screen.

Each 50 ms window is classed from what the board actually travelled:

- **riding / slow / lateral:** judged on net progress over the trailing pump cycle (0.5 s) in the board's own frame. RIDER 002's gimbal swings sideways on every stroke and runs off its heading, so instantaneous velocity would mislabel it.
- **oscillating:** moving without net progress (wiggling in place).
- **held / pinned / blocked:** immobilized by contact.
- **stalled:** pumping but not travelling, with nothing rejected.
- **rest:** no input and no travel.

`net3s` (net displacement over the trailing 3 s) exposes confinement while travelling. Each ride summary lists immobilization episodes with duration, cause and whether locomotion resumed.

Exports are per-ride CSV and JSON, or all rides as JSON (`mapo-dofu/hoverbone-afterburn-telemetry`).

## Presentation

The changes are restrained:

- **HUD contrast:** stronger scrims, brighter labels, thumb rail labels and footer.
- **Contact shade:** a soft footprint laid on the bone under the vehicle.
- **Lighter tracks:** track ribbons are slightly lighter so the vehicle reads first.
- **Portrait framing:** a constant lift of the camera anchor keeps the vehicle above the thumbs.

The camera modes, the rig and its tracking are unchanged. The camera has no locomotion authority.

## Evidence and tests

- `node experiments/hoverbone-afterburn/evidence.mjs` writes `evidence/EVIDENCE.md`.
- `node --test experiments/hoverbone-afterburn/afterburn.test.mjs` asserts:
  - both implementations are byte-for-byte preserved;
  - AFTERBURN's own qualification still passes;
  - the page's tick path is read-only;
  - on flat ground the rig matches AFTERBURN's planar rig;
  - femur qualification bounds hold;
  - telemetry classification separates riding, lateral motion, oscillation and contact immobilization (straight run, wall, tight pen);
  - exports carry every channel;
  - no propulsion, assist, flight or recovery code is present.

## Honest limits

- **Femur only.** No additional anatomy (per the brief), no gravity, and the same spiral drift as REINCARNATION 001.
- **Large vehicle on a tight shaft.** On strong transverse wraps the casters lean up to about 30° against their decks (99th percentile), and the caster can travel past the deck tip.
- **Validation envelope.** The validated collision envelope is VECTOR-shaped, so AFTERBURN's low spine can touch bone in rare poses.
- **Emulation only.** Verified in Chrome iPhone 13 emulation with software GL. Physical iPhone Safari evaluation is what this preview is for.
