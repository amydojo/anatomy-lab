# HOVERBONE CANDIDATE 001 — canonical preset (prepared for review, not adopted)

Prepared under operator FOUNDATION AUTHORIZATION (2026-12-01, step 4: prepare for review). This branch is not CONVERGENCE and adopts nothing. Base: CONVERGENCE `be726a8f94f38d5553a9f5ff191da97693c96999`, whose runtime tree equals `b4d0473`.

## What changes

Exactly one URL changes meaning: the bare ordinary entry `/play/?mode=marrow`, with no other parameter. It is the NEXUS "Play / MARROW" link. That entry now resolves exactly as the accepted TELEKINESIS route:

```
/play/?mode=marrow&instrument=embodiment&feedback=kinetic&torsion=rhythmic&rideRefinement=intention&magneticRelease=impulse&cameraRefinement=lookahead&flightStudy=yoke&yokeAuthority=tether&fluxPresentation=force
```

This is the route `tests/yoke-tether-native.spec.mjs` uses for the accepted checkpoint `74fd1b6`. The resolved atlas URL is byte-identical, parameter order included. The CONVERGENCE III audit spelling, which adds `tourRegion=cranial`, resolves to the same parameter set in a different order.

Implementation: `assets/atlas/marrow-profile.js` adds `HOVERBONE_CANDIDATE` and `preset()`, called once at the top of `entry()`. `canonical()` (direct `/atlas/` links and reloads) is untouched.

## What does not change

- Every request with any other parameter, including `/atlas/` deep links, historical opt-outs and every documented route, resolves exactly as at `b4d0473`.
- Flight envelope: tether 120 fixed steps (1.0 s at 120 Hz); ordinary YOKE/vector/IMPULSE 60 (0.5 s); entry-site launch only. No solver, cockpit, camera, geometry or locomotion authority change.
- The previous bare default stays reachable byte-identically as `/play/?mode=marrow&rideProfile=convergence`.

## Evidence on this branch

`tests/marrow-preset.test.mjs` is differential against `tests/fixtures/marrow-profile-b4d0473.js`, a byte-identical copy of the `b4d0473` resolver (SHA-256 `dab3632b…`). It checks:

- the bare entry equals the TELEKINESIS route, byte for byte, on three base URLs;
- every accepted parameter survives `canonical()`;
- all 56 documented deep links in `tests/fixtures/marrow-deep-links.json` (from `docs/`, `tests/`, `scripts/` and PR comments) resolve exactly as before;
- 20,000 seeded generated requests resolve exactly as before, except the bare entry;
- near-miss spellings (duplicate `mode`, extra tracking parameter, wrong case) keep their prior behaviour;
- reload is stable, and the preset is not shared mutable state.

`tests/marrow-preset.spec.mjs` is the browser check: bare entry and the TELEKINESIS route land on the same atlas URL, with a verified vehicle and the YOKE/FORCE cockpit; the explicit baseline and historical spellings keep their routes.

## Reviewable edits to existing checks (assertion intent unchanged)

Three existing checks encoded "bare entry is the baseline". They now spell the baseline explicitly as `mode=marrow&rideProfile=convergence`, which resolves byte-identically to the old bare entry:

- `tests/marrow-profile.test.mjs`: preferred comparisons stay explicit (no `torsion` on baseline);
- `tests/marrow-intention.test.mjs`: baseline has no `rideRefinement`;
- `tests/marrow-convergence.spec.mjs`: the six-region product spec keeps exercising the same baseline route.

Gate workflow (additive): the review branch is added to the push filter so the gate can qualify it before adoption; `marrow-preset.test.mjs` joins the unit job; `[qualify preset]` runs the new browser spec. Remove the review branch from the filter at adoption.

## Not claimed

Physical preference and acceptance are not mechanical qualification. The candidate carries the open failures recorded in `docs/preferred-experience.json`: recovery at obstruction, launch-to-recapture net escape, and TELEKINESIS outside its four entry-site trajectories. Adoption makes the accepted configuration the default development candidate. It is not a production release.

## Rollback

Revert the single profile commit; the bare entry returns to the baseline. The explicit TELEKINESIS route keeps working either way.
