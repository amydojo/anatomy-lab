# HOVER BONE / CASTER 001
**MAPO DOFU™ INDUSTRIES — Experimental Mechanics**

Isolated planar mechanical toy. No anatomical code, gyroscope, SDF, production files or main-branch changes.

## Launch
Use a local HTTP server in this directory (`python3 -m http.server 8080`), or open the separate CASTER preview deployment. This is a static HTML/CSS/canvas ES-module application with no dependencies. On an iPhone, drag both thumb pads at once. Lateral movement steers each deck; vertical movement contributes a smaller mechanical yaw command. Relax to allow angular elastic return and translational coast. TUNE exposes contact anisotropy (initially 5:1), torsion stiffness, damping, axle spacing, caster offset, and rider gain. Choose 120 or 240 Hz independently of rendering.

## Mechanics
Coordinates are world-fixed. The two caster contact points are attached to a finite-mass chassis at signed lever offsets, with a trailing caster offset behind each independently yawing deck. Each contact point's instantaneous velocity includes chassis translation, yaw velocity and deck articulation velocity. Linear viscous resistance along its rolling direction is low, lateral resistance higher; the same contact force produces a chassis translation impulse, chassis yaw impulse and resisting deck torque. A trailing contact geometry keeps the emergent propulsion aligned with the board nose. A damped torsional spring couples the independent deck angles. Rider input sets a bounded actuation *angle*; a proportional motor applies torque toward that angle, and an angular damper dissipates energy. No target translation, velocity command, forward impulse or sine-triggered bonus exists in the production model.

The model is an exploratory planar constraint instrument, not a precise 3D RipStik rigid-body solver. The caster wheels here are viscous anisotropic skids, not ideal unilateral rolling contacts. The fixed chassis coordinates place deck hinges on a rigid backbone; the energy-storage link acts on their yaw difference. The actuator return to neutral when released is the neutral position of mechanical spring-centering, not a vehicle-velocity reset.

Energy ledger: rider motor torque times angular velocity, kinetic energy for chassis and deck articulations, torsion energy, and dissipative contact, angular, torsional and unilateral-stop losses. Semi-implicit integration introduces a small numerical closure error; it is displayed rather than concealed.

## Verification
`node --test verify.mjs` or `node verify.mjs` runs passive zero-input, rider-propelled, phase sensitivity, anisotropic/isotropic, energy closure and 120/240 Hz convergence checks. The autonomous sine-wave programs are **test fixtures only**, never used to move the ride during real play.

## Isolation
Files in `experiments/caster-001/` only. Deploy separately to a dedicated Vercel project as a preview, with no Git-linked auto-deploy or production promotion.