# HOVER BONE / CAMERA CANON 001

This isolated integration branch joins CONTINUUM 011 and DENTITION 027. New shared camera changes should start here, not from the older parallel experiment branches.

## Shared sources
- ant-runtime.mjs: pointer ownership, exploration eligibility, lifecycle and HUD.
- ant-camera.mjs: surface grab, direct rotation, frozen lens, viewport fit, marker and dynamic clip range.
- orbit-gestures.mjs: single-/two-pointer transitions, pinch and pan.
- continuity.mjs, director.mjs, airborne-camera.mjs: existing common camera helpers.
- eclipse-renderer.mjs: shared projection and dynamic clip uniform (dentition ordering retained, mathematically identical).

## Entry points
- continuum.html — skeleton, all 59 source meshes and prior territories.
- induction.html — native teeth collection, accepted induction and direct orbit.
Both hosts expose window.__atlas.cameraCanon and use ant-runtime.mjs.

Keep territory-specific ride physics, air-transfer behavior, archives, camera choreography and asset loaders independent. Do not fork common ANT code to implement a territory feature. Verify both hosts with tests/hoverbone-camera-canon.test.mjs, tests/hoverbone-orbit.test.mjs and tests/hoverbone-ant-camera.test.mjs. Native touch, resize, pinch, fit/find, pause/resume and full-world performance require device verification. No production merge is implied.
