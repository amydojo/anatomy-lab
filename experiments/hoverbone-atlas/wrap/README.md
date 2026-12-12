# HOVER BONE / WRAP 003
MAPO DOFU™ INDUSTRIES

The 002 control is the untouched ballet directory. In this directory run the following with Node 22, Python with NumPy and SciPy, bash and ffmpeg. Use a fresh working directory for searches. Allow about 1 GB for raw takes. Generated modules use a -wrap suffix. Serve the repository root and open experiments/hoverbone-atlas/wrap/index.html.

```sh
bash search.sh
bash long.sh
bash build.sh
```

The selected recording is long/20-.65-.012, followed by long/18-.65-.012 and long/20-.46-.012. To rebuild only the three accepted works in preview order, run the following instead.

```sh
mkdir -p long
for p in "20 .65" "18 .65" "20 .46";do
 set -- $p
 TAKE=long/$1-$2-.012 node qualify.mjs 6 "$1" "$2" .49 .18 -.09 0 84 .012 3 > long/$1-$2-.012.log
done
bash build.sh
```

## Mechanics

Initial placement samples a radial intersection then casts back from outside to establish exterior orientation. Native riders steer via the tangent perpendicular to both the support normal and lateral axis. Steering bias varies across the procession with phase and local position. Neighbor phase coupling and alternating gap corrections drive the articulated inputs. No positions are prescribed after spawn. A shared passage carries each rider over the endplate, along the canal wall, beneath the body and back around. This is a procession with lateral weaving, not six separate anatomical routes.

The final exterior search tests 24 short scores and 6 long ones. The search.json receipt includes failures. rank.py scores spatial covariance, winding, passage occupancy and projected encounter cells with depth separation. Cells are a visual proxy sampled from the first caster, not a count of exact curve intersections. Reveal travels through the search angle and turns obliquely. Physical support, intrusion, input, energy, step continuity and center separation are tested at 240 Hz. check.mjs additionally audits the three selected recordings at 60 Hz against rig bounding boxes, source triangle positions and oriented normals for both casters. This does not establish continuous swept mesh clearance. Only gap-free takes are playable.

For a depth comparison, regenerate the 002 work.bin and run python depth.py. The metric is the standard deviation perpendicular to the least squares plane, normalized to the same anatomical scale.

## Score

24 bars at 108 BPM. score.py synthesizes the rhythm section, electric keys, lead and stereo delays independently of physics. Compression minima after smoothing excite six pitched percussion voices, with amplitude responding to contact-normal change. Music is rendered to stereo MP3 per take. The audio element clocks the 60 Hz recorded samples across 53.33 seconds. Tap Play with Sound. Scrubbing pauses. Residue retains opaque anatomy and depth occlusion, Revelation removes it. Drag to inspect. The CPU renderer provides simplified lighting and approximate depth tests when WebGL2 is unavailable.

T12 from BoneHub Visible Human Female CT, [Visible Human 3D Models](https://doi.org/10.57967/hf/10464), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Centered and uniformly scaled.
