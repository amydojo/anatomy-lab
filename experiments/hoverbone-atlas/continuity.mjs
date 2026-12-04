// ATLAS · CONTINUITY — presentation only.
//
// The accepted camera rig (pinned legacy, assets/atlas/marrow-surface.js) answers a buried line of
// sight with a one-frame re-aim (a telemetered safety cut), and IMMERSIVE can re-aim just as fast
// when the board's frame turns over. On the phone (cranium 3×, 2026-12-03) and in seeded QA rides
// (femur 1×, cranium 2.5× and 3×, ilium 4×) those re-aims reached 30–180° in one frame.
//
// CONTINUITY presents the rig's view under one hard rule: the presented view never turns more than
// `rate` per second. Nothing skips and nothing falls back. While the rig is continuous the
// presented camera is the rig's camera, value for value. When the rig jumps, every frame CONTINUITY
// turns toward the reachable view (within the bound) whose sightlines to the gimbal and both pods
// are clearest now and along the board's travel a few tenths of a second ahead, leaning up over the
// board when bone is below it, and otherwise closest to the rig's view. Distance and lens stay the
// rig's. A view the bone still covers for a few frames is reported (`blocked`) so the renderer can
// open a sightline cutaway. Runs after rig.step; nothing here is read by the rig, rider or physics.

export const CONTINUITY = Object.freeze({
  rate: 2.8,          // rad/s — hard bound on presented rotation (≈ 2.7° per 60 Hz frame)
  escape: 2.8,        // rad/s — bound while bone covers the current view (raise to clear bone sooner)
  finish: 2.2,        // rad/s — minimum closing rate (above the rig's own 1.7 rad/s, so it always catches up)
  settle: 7,          // 1/s — ease toward the chosen view
  ahead: [0.15, 0.3], // s — sightlines are also checked along the board's travel at these lead times
  closing: 0.09,      // au — bone this close below the board's plane on a sightline: that view is closing
  // Shot continuity (coupled): the rig's distance, screen scale (zoom), composition (anchor) and
  // target offset follow it under perceptual bounds, all by one shared progress fraction, so a shot
  // change arrives as a single move. 0 disables (orientation-only, as in 33096b8).
  coupled: 1,
  scale: 1.2,         // 1/s — screen scale (ln zoom): a doubling takes ≥ 0.58 s
  dolly: 1.2,         // 1/s — camera distance (ln d)
  frame: 0.5,         // screen fractions/s — composition anchor (the rig's own screen-shift bound)
  shift: 0.2,         // au/s — target offset from the board
})

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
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
  let x, y, z;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; x = (W[2][1] - W[1][2]) / s; y = (W[0][2] - W[2][0]) / s; z = (W[1][0] - W[0][1]) / s; }
  else if (W[0][0] > W[1][1] && W[0][0] > W[2][2]) { const s = Math.sqrt(1 + W[0][0] - W[1][1] - W[2][2]) * 2; x = 0.25 * s; y = (W[0][1] + W[1][0]) / s; z = (W[0][2] + W[2][0]) / s; }
  else if (W[1][1] > W[2][2]) { const s = Math.sqrt(1 + W[1][1] - W[0][0] - W[2][2]) * 2; x = (W[0][1] + W[1][0]) / s; y = 0.25 * s; z = (W[1][2] + W[2][1]) / s; }
  else { const s = Math.sqrt(1 + W[2][2] - W[0][0] - W[1][1]) * 2; x = (W[0][2] + W[2][0]) / s; y = (W[1][2] + W[2][1]) / s; z = 0.25 * s; }
  return rotateBasis(A, unit([x, y, z]), angle);
}

function rotateBasis(A, axis, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const rot = (v) => { const k = dot(axis, v), cr = cross(axis, v); return [0, 1, 2].map((i) => v[i] * c + cr[i] * s + axis[i] * k * (1 - c)); };
  const back = unit(rot(A[2])), right0 = unit(rot(A[0])), vertical = unit(cross(back, right0));
  return [unit(cross(vertical, back)), vertical, back];
}

// The basis B tilted by up to `angle` so its back vector leans toward direction n.
function lean(B, n, angle) {
  const axis = cross(B[2], n), l = Math.hypot(axis[0], axis[1], axis[2]);
  if (l < 1e-6) return null;
  return rotateBasis(B, mul(axis, 1 / l), Math.min(angle, Math.acos(clamp(dot(B[2], n), -1, 1))));
}

export function createContinuity(world, opt = {}) {
  const P = { ...CONTINUITY, ...opt };
  let shown = null, diverged = false, goal = null, blocked = false, shot = null, last = null;
  // Is the sightline from body point q to the eye clear?
  const sees = (q, eye) => { const d = sub(eye, q), L = Math.hypot(d[0], d[1], d[2]); return L < 1e-6 || !world.ray(q, mul(d, 1 / L), Math.max(0, L - 0.002)); };
  return {
    get swinging() { return diverged; },
    get blocked() { return blocked; },
    get last() { return last; },     // diagnostics: desired vs presented shot of the latest frame
    get coupled() { return !!P.coupled; },
    configure(opt) { Object.assign(P, opt); if (!P.coupled) shot = null; },
    reset() { shown = null; diverged = false; goal = null; blocked = false; shot = null; last = null; },
    // cam: the camera the rig just wrote · report: the rig's step report · s: the visual state the rig
    // was given (p, n, v) · dt: the step handed to the rig · marks: body points to keep in sight
    // (gimbal and both pods; the board point alone when absent).
    apply(cam, report, s, dt, marks = null) {
      const pts = marks && marks.length ? marks : [s.p];
      const desired = { basis: cam.marrowBasis.slice(), distance: cam.marrowDistance, zoom: cam.zoom, anchorX: cam.anchorX, anchorY: cam.anchorY, target: [cam.target.x, cam.target.y, cam.target.z] };
      const before = shown, g0 = before ? turnAngle(before, rows(desired.basis)) : 0;
      const out = this.orientStep(cam, report, s, dt, marks);
      const g1 = turnAngle(shown, rows(desired.basis));
      // Shot continuity: distance, screen scale, composition and target offset follow the rig by one
      // shared fraction, bounded by the slowest of them and, mid-swing, by the rotation's progress.
      const want = { lz: Math.log(desired.zoom), ld: Math.log(desired.distance), ax: desired.anchorX, ay: desired.anchorY, off: sub(desired.target, s.p) };
      let f = 1;
      if (P.coupled && shot && dt > 0) {
        const need = Math.max(Math.abs(want.lz - shot.lz) / P.scale, Math.abs(want.ld - shot.ld) / P.dolly,
          Math.abs(want.ax - shot.ax) / P.frame, Math.abs(want.ay - shot.ay) / P.frame,
          Math.hypot(...sub(want.off, shot.off)) / P.shift);
        f = need <= dt ? 1 : dt / need;
        if (diverged && goal === null && g0 > 1e-6) f = Math.min(f, Math.max(clamp((g0 - g1) / g0, 0, 1), dt / 2));
      }
      if (!P.coupled || !shot || f >= 1) shot = { ...want, off: want.off.slice() };
      else shot = { lz: shot.lz + (want.lz - shot.lz) * f, ld: shot.ld + (want.ld - shot.ld) * f, ax: shot.ax + (want.ax - shot.ax) * f, ay: shot.ay + (want.ay - shot.ay) * f, off: shot.off.map((x, k) => x + (want.off[k] - x) * f) };
      if (P.coupled && f < 1) {
        const t = add(s.p, shot.off);
        cam.zoom = Math.exp(shot.lz); cam.marrowDistance = Math.exp(shot.ld);
        cam.anchorX = shot.ax; cam.anchorY = shot.ay; cam.target = { x: t[0], y: t[1], z: t[2] };
      }
      // Visibility from the presented eye: what the screen actually shows.
      const eye = add([cam.target.x, cam.target.y, cam.target.z], mul(shown[2], cam.marrowDistance));
      const seen = pts.map((q) => sees(q, eye)), visibility = seen.filter(Boolean).length / seen.length;
      blocked = !seen[0] || (seen.length > 2 && !seen[1] && !seen[2]);
      last = { desired, presented: { basis: cam.marrowBasis.slice(), distance: cam.marrowDistance, zoom: cam.zoom, anchorX: cam.anchorX, anchorY: cam.anchorY, target: [cam.target.x, cam.target.y, cam.target.z] },
        turn: before ? turnAngle(before, shown) : 0, lag: g1, shotFraction: f, seen, visibility, blocked, swinging: diverged };
      if (out) out.blocked = blocked;
      return out || (blocked ? { blocked } : null);
    },
    orientStep(cam, report, s, dt, marks = null) {
      const R = rows(cam.marrowBasis), dR = cam.marrowDistance;
      const target = [cam.target.x, cam.target.y, cam.target.z];
      const pts = marks && marks.length ? marks : [s.p];
      const v = s.v || [0, 0, 0];
      blocked = false;
      if (!shown || !(dt > 0)) { shown = R; diverged = false; goal = null; return null; }
      const covered = !sees(pts[0], add(target, mul(shown[2], dR)));
      const step = (covered ? Math.max(P.rate, P.escape) : P.rate) * dt, gap = turnAngle(shown, R);
      const n = s.n || [0, 1, 0];
      // Where the board will be `lead` seconds ahead: along its velocity, laid back onto the bone.
      const ahead = new Map();
      const future = (lead) => {
        if (!ahead.has(lead)) {
          const q = add(s.p, mul(v, lead)), h = world.ray(add(q, mul(n, 0.03)), mul(n, -1), 0.06);
          ahead.set(lead, h ? add(h.point, mul(h.normal, 0.011)) : null);
        }
        return ahead.get(lead);
      };
      // Share of the body points (gimbal, pods) with a clear sightline from an eye at distance d.
      const visible = (B, d) => { const eye = add(target, mul(B[2], d)); let k = 0; for (const q of pts) if (sees(q, eye)) k++; return k / pts.length; };
      // Clear centre line `lead` seconds ahead (the eye travels with the board). Unknown counts as clear.
      const centre = (B, d, lead = 0) => {
        if (!lead) return sees(pts[0], add(target, mul(B[2], d)));
        const f = future(lead); if (!f) return true;
        return sees(f, add(add(target, sub(f, s.p)), mul(B[2], d)));
      };
      // About to close: the view looks up at the board from below its plane, and somewhere ahead
      // along the surface bone comes within `closing` of the board on that sightline.
      const closes = (B) => {
        if (dot(B[2], n) > -0.09) return false;
        for (const t of [0, ...P.ahead]) { const f = t ? future(t) : s.p; if (f && world.ray(f, B[2], P.closing)) return true; }
        return false;
      };
      // Within reach of the rig's view: the presented camera is the rig's camera, value for value.
      if (gap <= step + 1e-9 && !closes(R)) {
        const was = diverged; shown = R; diverged = false; goal = null;
        blocked = !centre(R, dR);
        return was ? { done: true, blocked } : (blocked ? { blocked } : null);
      }
      let started = null;
      if (!diverged) { diverged = true; started = gap; }  // the rig jumped, or its view is closing: present it under the bound
      // Toward the rig's view first: take that step whenever its centre line is clear now and ahead.
      const toward = (X) => { const g = turnAngle(shown, X), turn = Math.min(g, step, Math.max(P.finish * dt, g * (1 - Math.exp(-P.settle * dt)))); return g > 1e-9 ? turnToward(shown, X, turn) : shown; };
      const clearAhead = (B) => centre(B, dR) && P.ahead.every((t) => centre(B, dR, t)) && !closes(B);
      const stepR = toward(R);
      let best = clearAhead(stepR) ? { B: stepR, X: R } : null;
      if (!best) {
        // Otherwise lean up over the board (25°, 50°, or straight down the board's normal) from the
        // rig's view or the current one, and take the reachable step with the clearest sightlines.
        // (Holding a covered view is never an option: the camera keeps moving toward clear sight.)
        const goals = [R];
        for (const a of [0.44, 0.87, Math.PI]) for (const B of [R, shown]) { const l = lean(B, n, a); if (l) goals.push(l); }
        if (goal) goals.push(goal);
        const coveredNow = !centre(shown, dR);
        for (const X of goals) {
          // A goal already reached moves nothing: never a candidate (it would hold a covered view).
          if (X !== R && turnAngle(shown, X) < 0.5 * step) continue;
          const B = X === R ? stepR : toward(X);
          let score = 4 * (centre(B, dR) ? 1 : 0) + 0.5 * visible(B, dR);
          for (const t of P.ahead) score += 0.8 * (centre(B, dR, t) ? 1 : 0);
          if (closes(B)) score -= 1.5;
          score -= 1.2 * (turnAngle(B, R) / Math.PI);
          if (X === goal && !coveredNow) score += 0.15;    // hold a chosen course rather than dither (not while covered)
          if (!best || score > best.score) best = { score, B, X };
        }
      }
      shown = best.B; goal = best.X === R ? null : best.X;
      blocked = !centre(shown, dR);
      const [r, u, b] = shown;
      cam.marrowBasis = [...r, ...u, ...b];
      cam.yaw = Math.atan2(-b[0], -b[2]);
      cam.pitch = Math.asin(clamp(b[1], -1, 1));
      return { started, done: false, blocked, gap: turnAngle(shown, R) };
    },
  };
}

// Screen position of world point q under camera cam (the renderer's projection): [x, y] as fractions
// of the viewport from the top-left, and depth in front of the eye (≤ 0: behind it).
export function project(cam, q, width, height) {
  const B = cam.marrowBasis, p = [q[0] - cam.target.x, q[1] - cam.target.y, q[2] - cam.target.z];
  const x = p[0] * B[0] + p[1] * B[1] + p[2] * B[2], y = p[0] * B[3] + p[1] * B[4] + p[2] * B[5], z = p[0] * B[6] + p[1] * B[7] + p[2] * B[8];
  const D = cam.marrowDistance, depth = D - z, scale = Math.min(width / 3.25, height / cam.frameSpan) * cam.zoom, k = (scale * D) / Math.max(1e-6, depth);
  return [cam.anchorX + (x * k) / width, cam.anchorY - (y * k) / height, depth];
}
