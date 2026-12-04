// Node harness for CONTINUITY: replay a recorded ride's board path through the accepted (pinned) camera
// rig at 60 Hz, presenting it with and without CONTINUITY, and measure what a 50 ms telemetry sample sees.
// The rig never reads the presented camera, so one rig run serves both presentations.
import { readFileSync } from 'node:fs';
import { createContinuity, turnAngle } from './continuity.mjs';

export function loadRideWindow(url) {
  const fx = JSON.parse(readFileSync(url, 'utf8'));
  const rows = fx.rows.map((r) => Object.fromEntries(fx.columns.map((c, k) => [c, r[k] ?? NaN])));
  return { ...fx, rows };
}

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mix = (a, b, f) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
const deg = (a, b) => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI;
const vec = (r, x, y, z) => [r[x], r[y], r[z]];

function visualAt(rows, t, id) {
  let k = 0;
  while (k < rows.length - 2 && rows[k + 1].t <= t) k++;
  const a = rows[k], b = rows[k + 1], f = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)));
  const fwd = unit(mix(vec(a, 'fx', 'fy', 'fz'), vec(b, 'fx', 'fy', 'fz'), f));
  return {
    vis: { p: mix(vec(a, 'wx', 'wy', 'wz'), vec(b, 'wx', 'wy', 'wz'), f), n: unit(mix(vec(a, 'nx', 'ny', 'nz'), vec(b, 'nx', 'ny', 'nz'), f)), f: fwd, frame: fwd, v: mix(vec(a, 'vx', 'vy', 'vz'), vec(b, 'vx', 'vy', 'vz'), f), glide: false, id },
    steering: Number.isFinite(a.noseThumb) || Number.isFinite(a.tailThumb),
  };
}

export function replayCamera(T, ride, { mode = 'STEADY', anchor = 'contact', width = 390, height = 844, fps = 60, id = 'bonehub-vhf-skull_cranial_maxilla' } = {}) {
  const Surface = globalThis.BodyMarrowSurface, rows = ride.rows, t0 = rows[0].t, t1 = rows[rows.length - 1].t, dt = 1 / fps;
  const cam = { width, height, frameSpan: 3.25 };
  const input = { anchor, contactTracking: 'optical', lookahead: true, footprintRest: false, field: false, sync: false, calm: false, fieldManual: false, steering: false, x: 0, y: 0 };
  const rig = Surface.rig(visualAt(rows, t0, id).vis, T.world); rig.setMode(mode);
  const continuity = createContinuity(T.world);
  const frames = [];
  for (let i = 0, t = t0; t <= t1 + 1e-9; i++, t = t0 + i * dt) {
    const { vis, steering } = visualAt(rows, t, id); input.steering = steering;
    const report = rig.step(vis, input, dt, null, cam);
    const rigBasis = cam.marrowBasis.slice();
    const swing = continuity.apply(cam, report, vis, dt);
    const shown = cam.marrowBasis.slice();
    frames.push({ t, cut: !!report.safetyCut, rig: rigBasis, shown, swing, distance: cam.marrowDistance,
      blocked: !!T.world.ray(vis.p, shown.slice(6, 9), cam.marrowDistance), rigBlocked: !!T.world.ray(vis.p, rigBasis.slice(6, 9), cam.marrowDistance) });
  }
  // What the phone's 50 ms telemetry would record: the presented view at each recorded row time.
  const at = (t) => frames[Math.min(frames.length - 1, Math.max(0, Math.round((t - t0) * fps)))];
  const sampled = (key) => {
    const turns = [];
    for (let k = 1; k < rows.length; k++) if (rows[k].t - t0 >= 0.5) turns.push({ t: rows[k].t, deg: deg(at(rows[k - 1].t)[key].slice(6, 9), at(rows[k].t)[key].slice(6, 9)) });
    return turns;
  };
  const perFrame = (key) => { let m = 0; for (let k = 1; k < frames.length; k++) m = Math.max(m, (turnAngle(rowsOf(frames[k - 1][key]), rowsOf(frames[k][key])) * 180) / Math.PI); return m; };
  const recorded = [];
  for (let k = 1; k < rows.length; k++) recorded.push({ t: rows[k].t, deg: deg(vec(rows[k - 1], 'camBx', 'camBy', 'camBz'), vec(rows[k], 'camBx', 'camBy', 'camBz')) });
  return {
    frames,
    rig: { cuts: frames.filter((f) => f.cut).map((f) => +f.t.toFixed(3)), sampled: sampled('rig'), perFrame: perFrame('rig'), blocked: frames.filter((f) => f.rigBlocked).length },
    shown: { sampled: sampled('shown'), perFrame: perFrame('shown'), blocked: frames.filter((f) => f.blocked).length,
      altered: frames.filter((f) => f.shown.some((x, k) => x !== f.rig[k])).length / fps,
      swings: frames.filter((f) => f.swing && f.swing.started).map((f) => ({ t: +f.t.toFixed(3), deg: +((f.swing.started * 180) / Math.PI).toFixed(1) })) },
    recorded,
  };
}
const rowsOf = (m) => [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)];
