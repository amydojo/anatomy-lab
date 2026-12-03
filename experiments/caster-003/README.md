# CASTER 003 / LEVERAGE
Isolated candidate derived from e905f839832cbcf953a70c4b95d25bdee4aeded6. GLIDE is the default plant; DISC retains original motor behavior. CRESCENT uses a virtual compliant spring from the pointer to a deck-local grip captured on touch-down. Offset pivot and moment arm determine torque. No direct forward force or rhythm correction. Release disengages GLIDE actuation. Original CASTER 002 is untouched. New recordings retain applied torque per step; legacy recordings remain readable.

Run `node experiments/caster-003/verify.mjs` in a checkout. In-session source-level JS checks:
```json
{
  "baselineExact": true,
  "grabTorqueZero": true,
  "centerTorque": 13.98214285714286,
  "outerTorque": 23.969387755102048,
  "forwardTravel": 20.68992497133681,
  "sideTravel": 3.2779768851636413,
  "releaseWork": 0,
  "replayExact": true,
  "frames": 3360
}
```
No browser or native iPhone qualification performed. CRESCENT shape is experimental and not a physical footpad geometry change.