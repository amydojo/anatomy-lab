// ATLAS · CONTINUITY — presentation only.
//
// The accepted camera rig (pinned legacy, assets/atlas/marrow-surface.js) answers a buried line of
// sight with a telemetered safety cut: a one-frame re-aim to a clear view. On the cranium dome,
// CINEMA's slow return toward its fixed world direction can sink below the board's tangent plane;
// the bone then closes the lagging view and the cut turned the camera 30–55° in a single frame
// (iPhone ride 2026-12-03, cranium 3×, t = 104.30 s and 104.70 s).
//
// CONTINUITY shows that re-aim as a short swing through views whose line of sight to the board is
// clear, then hands back to the rig. It runs after rig.step and rewrites only the presented basis:
// nothing here is read by the rig, the rider, contacts or physics. Whenever the rig is continuous
// the presented camera is the rig's camera, value for value.

export const CONTINUITY = Object.freeze({
  pass: 2.4,      // rad/s — above every continuous rate the rig produces (0.85 anchored, 1.7 recovery)
  swing: 2.6,     // rad/s — peak swing rate (≈ 7.4° per 50 ms telemetry sample)
  finish: 2.0,    // rad/s — floor, so the swing always closes on a rig that is itself turning
  settle: 8,      // 1/s — ease toward the rig's view
  rise: 1.5,      // × swing step — how far one frame may lift the view toward the board's normal
  probe: 0.026,   // rad — search step when the direct path is buried (≈ 1.5°)
  margin: 0.012,  // au — same clearance margin the rig uses for its own sight test
});

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rows = (m) => [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Angle of the rotation taking basis A to basis B (same measure as the rig's rotationAngle).
export function turnAngle(A, B) {
  return Math.acos(clamp((dot(A[0], B[0]) + dot(A[1], B[1]) + dot(A[2], B[2]) - 1) * 0.5, -1, 1));
}

// Rotate basis A toward B by `angle` radians about the axis of the A→B rotation.
export function turnToward(A, B, angle) {
  // W = Σ e_B ⊗ e_A maps A onto B; take its quaternion for a stable axis at any angle.
  const W = [0, 1, 2].map((j) => [0, 1, 2].map((k) => B[0][j] * A[0][k] + B[1][j] * A[1][k] + B[2][j] * A[2][k]));
  const tr = W[0][0] + W[1][1] + W[2][2];
  let x, y, z, w;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = 0.25 * s; x = (W[2][1] - W[1][2]) / s; y = (W[0][2] - W[2][0]) / s; z = (W[1][0] - W[0][1]) / s; }
  else if (W[0][0] > W[1][1] && W[0][0] > W[2][2]) { const s = Math.sqrt(1 + W[0][0] - W[1][1] - W[2][2]) * 2; w = (W[2][1] - W[1][2]) / s; x = 0.25 * s; y = (W[0][1] + W[1][0]) / s; z = (W[0][2] + W[2][0]) / s; }
  else if (W[1][1] > W[2][2]) { const s = Math.sqrt(1 + W[1][1] - W[0][0] - W[2][2]) * 2; w = (W[0][2] - W[2][0]) / s; x = (W[0][1] + W[1][0]) / s; y = 0.25 * s; z = (W[1][2] + W[2][1]) / s; }
  else { const s = Math.sqrt(1 + W[2][2] - W[0][0] - W[1][1]) * 2; w = (W[1][0] - W[0][1]) / s; x = (W[0][2] + W[2][0]) / s; y = (W[1][2] + W[2][1]) / s; z = 0.25 * s; }
  const axis = unit([x, y, z]), c = Math.cos(angle), s = Math.sin(angle);
  const rot = (v) => { const k = dot(axis, v), cr = cross(axis, v); return [0, 1, 2].map((i) => v[i] * c + cr[i] * s + axis[i] * k * (1 - c)); };
  const back = unit(rot(A[2])), right = unit(rot(A[0])), vertical = unit(cross(back, right));
  return [unit(cross(vertical, back)), vertical, back];
}

// The shown basis turned so its back vector points along the board normal n (a view from above),
// keeping the roll that a rotation about cross(back, n) gives. Null when back is already along n.
function rise(B, n) {
  if (!n) return null;
  const axis = cross(B[2], n), l = Math.hypot(axis[0], axis[1], axis[2]);
  if (l < 1e-6) return null;
  const k = unit(axis), a = Math.acos(clamp(dot(B[2], n), -1, 1)), c = Math.cos(a), sn = Math.sin(a);
  const rot = (v) => { const kv = dot(k, v), cr = cross(k, v); return [0, 1, 2].map((i) => v[i] * c + cr[i] * sn + k[i] * kv * (1 - c)); };
  return [unit(rot(B[0])), unit(rot(B[1])), unit(rot(B[2]))];
}

export function createContinuity(world, opt = {}) {
  const P = { ...CONTINUITY, ...opt };
  let shown = null, swinging = false;
  const clear = (p, B, distance) => !world.ray(p, B[2], distance + P.margin);
  return {
    get swinging() { return swinging; },
    reset() { shown = null; swinging = false; },
    // cam: the camera the rig just wrote; report: the rig's step report; s: the visual state the rig
    // was given (rider.visual(): board point p, surface normal n); dt: the step handed to the rig.
    apply(cam, report, s, dt) {
      const p = s.p, n = s.n;
      const R = rows(cam.marrowBasis);
      if (!shown || !(dt > 0)) { shown = R; return null; }
      const gap = turnAngle(shown, R);
      let started = null;
      if (!swinging) {
        if (!(report && report.safetyCut && gap > P.pass * dt + 1e-3)) { shown = R; return null; }
        swinging = true; started = gap;
      }
      const step = Math.min(gap, Math.max(P.finish * dt, Math.min(P.swing * dt, gap * (1 - Math.exp(-P.settle * dt)))));
      if (gap - step < 1e-3) { shown = R; swinging = false; return { started, done: true }; }
      const d = cam.marrowDistance;
      let next = turnToward(shown, R, step), skipped = 0, rose = false;
      if (!clear(p, next, d)) {
        // The buried view sits below the board's tangent plane: lifting it toward the surface normal
        // is the shortest way out of the bone. Rise at most a swing-sized step this frame.
        next = null;
        const up = rise(shown, n);
        if (up) for (let a = Math.min(step, P.probe); a <= step * P.rise + 1e-9; a += P.probe) {
          const b = turnToward(shown, up, a);
          if (clear(p, b, d)) { next = b; rose = true; break; }
        }
        // Otherwise skip along the direct path to its first clear view.
        if (!next) for (let a = step + P.probe; a < gap; a += P.probe) {
          const b = turnToward(shown, R, a);
          if (clear(p, b, d)) { next = b; skipped = a - step; break; }
        }
        if (!next) { shown = R; swinging = false; return { started, done: true, skipped: gap - step }; }
      }
      shown = next;
      const [r, v, b] = shown;
      cam.marrowBasis = [...r, ...v, ...b];
      cam.yaw = Math.atan2(-b[0], -b[2]);
      cam.pitch = Math.asin(clamp(b[1], -1, 1));
      return { started, done: false, skipped, rose };
    },
  };
}
