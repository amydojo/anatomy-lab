# HOVER BONE / IMPRINT 004

## Topological Echo

MAPO DOFU™ INDUSTRIES

An anatomical memory scored in thirty-two passes. Earlier inverse works looked for a particular image in the tracks. Here each new ride is valuable for what the earlier boards have yet to touch. As the vertebra fades, the negative space through the arch survives because the casters followed its walls. All holes in the record remain open.

The selected cut is T12.32. Outer and Inner isolate its first and final eight passes. Coda uses six additional passes with no shared rides. The 72-second full cut opens on a board at riding speed, accelerates through the remainder of its first pass, then spends two seconds per 36-second pass. Each cut starts a fresh sextet. No inter-pass connections. The score is written for T12.32. The alternates use excerpts. Turn sound on with the waveform. Drag to orbit, pinch or scroll for detail, double-click to return to the director. Scrubbing the lower line also isolates earlier stages of accumulation.

### Rebuild and audit

From this directory in a checkout of this branch, run the following on Linux with Bash, Node 24, Python with NumPy 2.3.5 and SciPy 1.17.0, and ffmpeg with MP3 support. Allow 600 MB of temporary disk. The build creates local trace.bin, cast.bin, room.mp3 and receipt.json. The hosted private edition contains the media. Git stores the source, receipt and digests.

```sh
scratch=$(mktemp -d)
bash run.sh "$scratch"
sha256sum trace.bin cast.bin
git diff -- receipt.json
```

The scratch folder holds every seed, each rider's 240 Hz positions, both 60 Hz contacts and their triangle anchors, full 60 Hz poses and qualification records. Use WORKERS=3 for a smaller machine. Serve the repository root over HTTP on localhost or HTTPS and open experiments/hoverbone-atlas/echo/index.html. Query flags include ?residue, ?revelation, ?cut=Inner, ?cut=Outer, ?cut=Coda, ?at=3 and ?cpu. The private preview uses a separate root redirect. The production entry point and prior experiments are unchanged.

### Discovery

The source is the same T12 as 003.1 at scale 20. stage.mjs checks the atlas manifest and GLB hashes. seed.py samples launch sites by surface area with extra probability near the arch and canal. conductor.mjs supplies only two bounded resonant control inputs per board. It reacts to pose, normal and heading with an oblique tangent and sweeping lateral error. Controls share an oscillator frequency, with independent phases, steering and drive. A launch ray verifies each initial condition. Every subsequent position is integrated by the existing rider and plant.

Each 36-second ride runs independently with no forces between boards. The ensemble is assembled offline on a common clock. A greedy search scores new area, upweights sheltered patches and canal approaches, and discounts repeat visits. The provisional neighborhood search uses a subset of contact samples. Reported coverage is recomputed from all contacts in each edit. Pairings whose centers come closer than 0.19 atlas units at any physics tick are refused. The order moves from anterior emphasis toward arch and recesses. The six remain independent throughout. The ordering, music, lighting and camera are authored. The paths, returns and missing patches follow from the integrated movement.

### What the figures mean

- A direct hit is a face containing a recorded caster point. The area of hit faces counts the entire triangle even for a single touch. It does not measure painted area.
- Footprint compares each triangle centroid to its nearest contact, requiring distance below 0.09 and normal dot product above 0.5. This matches the 003.1 neighborhood test at common scale. Duration and rider count differ. The seven landmark zones are coordinate approximations.
- A sheltered triangle has an obstruction along all six signed coordinate axes, tested from just beyond its center. This is a visibility proxy. A returning excursion requires 12 consecutive nose samples there, bracketed on both sides by one second of unsheltered samples. Amber marks sheltered samples. Fresh contacts also glow briefly during performance.
- At 240 Hz the tests reject support loss, interventions, intrusion above 1e-6, nonfinite state, excessive inputs or position and contact steps of 0.01 or more. Relative energy closure must be below 0.001. At 60 Hz a contact jump of 0.025 fails. check.mjs and select_take.py test all ten transformed assembly bounds and both barycentric anchors, outward normals and reconstruction error. Clearance subtracts twice the maximum observed assembly radius from the smallest simultaneous center separation. These are sampled checks. There is no live collision response or continuous swept-volume certificate.
- clock-test.mjs checks time mapping and binary parity with the simulation. The player renders recorded native AFTERBURN poses. It never solves a replacement trajectory between samples. The time-lapse displays two physical pose samples per simulated second, the opening uses thirty. Each stored contact remains a float32 position. GPU points use quantized normals for light and a one-byte recess classification. The CPU fallback subsamples while moving at wide angles and restores full detail on inspection. Once Revelation finishes fading, no bone geometry contributes pixels or depth.
- room.py writes a 36-bar score at 120 BPM. Sheltered contact frequency controls filtered noise swells in the full edit. Bass, chords, swing and percussion are composed. Audio activation requires a gesture.

T12 from BoneHub, [Visible Human Female CT](https://doi.org/10.57967/hf/10464), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recentered and uniformly scaled.
