# YOKE / REINTEGRATION II — runtime clearance

Parent: eab82a17056b826ae41e6f21fdd82e78ec98b2fa. VECTOR and FLUX frozen. Anatomical runtime gate remains closed; no default or production activation.

Fixed-step reintegration follows an actual tagged YOKE launch and landing. Gain equals clamp(1-max(normal lag, normal change)/(pi/2),0,1)^2; the preceding fixed-step presentation normal is used to match the C reference. Gain affects push alone. Retained pair ownership maintains the support-conditioned session, full compatibility restores unity, grip loss, manual flight or reset clears the session. The adapter and ordinary RHYTHM calibration are unchanged. This is not a predictive swept-clearance controller.

Results using immutable asset and manifest digests:
- matched: 60 steps of authority, touchdown step 760, 1548/1548 refined clearance checks, onward displacement 0.12947165635034386, 0 blocked.
- left: 1548/1548; different midpoint and aim but identical realized heading and displacement. Not evidence of distinct directional flight authority.
- long: 120 authority steps, landing 845; 1182/1183 checks before rejection at step 853, nine transverse crossings, 114 blocked onward steps; 0.000871738549272271 onward displacement. Rejected.
- original: reconstructed with original qualification script, untouched default oracle and no YOKE tag; 937/938 executed checks, original conservative failure at 778 reproduced, endpoint zero crossings. Original eab82a1 remains parent. Historical refined A rejection at 791 (23 crossings) and D at 785 (401 crossings) documented in prior investigation; raw historical temporary sandbox outputs unavailable. Do not confuse original conservative failure with later demonstrated intersection.
- matched gain at sampled onward steps: 0.6047869–0.8999527; neutral samples 888 and 900 show termination. No universal gain stability claim. Compatibility-controlled gain can fluctuate on rapidly changing support.
- Native Chromium mobile trusted touch ownership and cancellation tested while flight gate closed. Two taps, Enter and Space each increment remount count by exactly one (0→1→2→3→4). Nine YOKE unit tests passed. No native airborne or physical Safari qualification.

Reproduction from repo root: YOKE_VARIANT=matched (or left, long) node --max-old-space-size=3072 scripts/qualify_impulse_002.mjs docs/evidence/yoke-reintegration-ii/seed.json --yoke-study --reintegration. Gzip reports retain full emitted sampled traces and independent witness summaries. The refinement uses the original oracle first, then a single-triangle conservative separating-axis test with vertex displacement bound; unresolved intervals remain fail-closed. No geometry modified. Original seed extracted from historical baseline as two required frames; synthetic gestures, not physical trace replay.

Browser: npx playwright test tests/yoke-reintegration-native.spec.mjs --project=chromium-mobile --workers=1 --retries=0.
