# HOVER BONE 003.1 / Material & Groove

MAPO DOFU™ INDUSTRIES

Isolated from WRAP 003 at 6a0679c. No shared module is edited. The performance is a recorded take. Only the camera, audition controls and audio clock run interactively.

## Reproduce

Run in experiments/hoverbone-atlas/material on Linux with Node 24, bash, Python 3 with NumPy and SciPy, and ffmpeg with MP3 encoding. Use a clean scratch environment. Audio scripts use intermediate files in /tmp. The full build can use over 1 GB of temporary space. Binary recordings and tracks are generated on demand.

- Run `bash build.sh` to rebuild the control data in a temporary directory and render the selected sculpture, anchors, four mixes and eight stem clips. The script also writes two renderer siblings with the -material suffix.
- Use `bash build.sh search` to repeat the full search and audit the six finalists. The printed directories contain the separate controls and search outputs.
- Serve the repository root over HTTP on localhost or HTTPS. Open experiments/hoverbone-atlas/material/index.html, listen.html or listen.html?stems. Use ?mix=B or ?mix=C, ?residue and ?revelation on the performance page. The hosted preview has a separate root redirect.

## Music

isolate.py splits the pinned sibling's score in memory, preserving all event and random calls. It checks that all eight stems recompose the pre-master within 1e-10. The listening loop isolates bars 9–12 at equal relative gain, without saturation. For the full comparison the original is re-rendered through its bus and level matched alongside A, B and C. levels.json reports integrated loudness and true peak after encoding. verify.py cross-correlates high-passed percussion in three windows with the 003 kick and snare. It also records a mono Welch power estimate above 1.5 kHz. The 72.76% high-frequency fraction for Rider bells is diagnostic, not proof of the listener's culprit. Staggered keys have a 4 ms per-note offset.

The same drum samples and swing underpin all three. A uses short gliding bass notes, B uses longer bass holds, dub delays and additional offbeat noise, C adds dry rim doubles. All three remove the old pitched rider, key, lead and metal tick lines. 202 compression peaks on bends excite filtered friction. Their timing comes from the new recording. Pitch and harmony are authored. Mix changes use a shared Web Audio clock and gain ramps. The 84-second simulation maps to 24 bars at 108 BPM (53.33 seconds). True peak and device latency are different measurements. Device-specific latency is untested.

## Sculpture

The cast is organized into two opposing oblique sweeps and a transverse pair around the body and posterior arch. Each performer uses its own surface normal, a local tangent, transverse displacement feedback, shared rhythmic reference and individual phase. No pose is copied. The three duets are assigned roles on a common score. Inter-rider collision handling is rejection during search. There is no live reaction force. Surface contacts and pose remain under the native rider's authority.

36 independent routes at 240 Hz yield 287,496 possible groups. rank.py screens 30 Hz position and normal samples, requires pair clearance and a reach toward the posterior tip, and scores 94,185 surviving groups. Spatial occupancy, normal directions, seven anatomical zones, smallest relative axis extent and the mean and worst of six projected occupancies contribute. These are combinations of simulated routes. Six distinct groups then run full 240 Hz qualification independently with both caster anchors at 60 Hz. The groups have no runtime dependence on each other. See rank.json, finalists.json, coverage.json and work0.json.

Take c0 was chosen after comparing front, side and oblique projections. It keeps the paired gold and blue branches legible at the sides, with a rose loop around the opening and an extension to the posterior tip. c2 scores slightly higher on area alone. The paths produce apparent branches at crossings. No extra connections are drawn.

measure.py compares both recordings at common scale 10. Coverage estimates the fraction of mesh area whose triangle centroids are within 0.045 of a contact with normal dot product above 0.5. It measures a neighborhood, not literal caster width. Normal entropy uses 72 equal-solid-angle bins and is divided by log(72). Seven coordinate zones approximate the upper and lower body, front wall, lateral projections, posterior tip and canal margin. They are geometric proxies, not clinical segmentation. Projected cell counts use pitch 0.094 in each view. Ranges are X/Y/Z, spread is standard deviation along principal axes.

check.mjs audits the outward orientation and barycentric reconstruction of each recorded point, and bounds all ten articulated assemblies at each stored pose. Center distances are sampled at physics ticks. This is not continuous swept collision certification. The CPU fallback shades the same geometry with simpler lighting. Native WebGL and iPhone frame rate require device validation.

T12 by BoneHub, [Visible Human Female CT](https://doi.org/10.57967/hf/10464), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Translated and uniformly scaled.
