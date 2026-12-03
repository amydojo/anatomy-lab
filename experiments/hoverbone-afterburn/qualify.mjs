// HOVER BONE / AFTERBURN — geometric qualification of the AFTERBURN rig on bone.
// Measures the visual model against the exact femur triangles while the accepted rider
// runs unchanged. Nothing is fed back: contact positions and collision stay mechanical.
import { SCALE } from '../reincarnation/rider.mjs';
import { afterburnPose, rigFor, ASSEMBLIES } from './afterburn-pose.mjs';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const TOP = 0.2;   // m: above every AFTERBURN vertex (tallest is 0.161 m)

// Unique local vertices per assembly (metres), plus the deck shells for the spine gap test.
export function rigSamples(p) {
  return rigFor(p).map((m) => {
    const seen = new Set(), pts = [], shell = [];
    for (const [mat, d] of m.parts) for (let j = 0; j < d.p.length; j += 3) {
      const v = [d.p[j], d.p[j + 1], d.p[j + 2]], k = v.map((x) => x.toFixed(5)).join();
      if (!seen.has(k)) { seen.add(k); pts.push(v); if (mat === 0) shell.push(v); }
    }
    return { name: m.name, pts, shell };
  });
}

const toWorld = (f, v) => add(f.o, mul(add(add(mul(f.X, v[0]), mul(f.Y, v[1])), mul(f.Z, v[2])), SCALE));

// Signed clearance (m) of a world point along an assembly's up axis, measured from the
// rig's top level straight down through the point. Negative = the point is inside bone.
function clearance(world, P, up, base) {
  const h = dot(sub(P, base), up) / SCALE, L0 = (TOP - h) * SCALE;
  const hit = world.ray(add(P, mul(up, L0)), mul(up, -1), L0 + 0.05);
  return hit ? ((hit.distance - L0) * Math.abs(dot(up, hit.normal))) / SCALE : Infinity;
}

export function measure(rider, world, samples, spin = [0, 0]) {
  const pose = afterburnPose(rider, world, spin, 0);
  const out = { body: Infinity, bodyAt: null, wheel: Infinity, spineGap: Infinity, seats: pose.seats };
  pose.frames.forEach((f, k) => {
    const wheel = ASSEMBLIES[k].endsWith('WHEEL');
    // Wheels spin: measure them along their caster's up axis, from the caster's ground plane.
    const ref = wheel ? pose.frames[k - 2] : f;
    for (const v of samples[k].pts) {
      const c = clearance(world, toWorld(f, v), ref.Y, ref.o);
      if (wheel) { if (c < out.wheel) out.wheel = c; }
      else if (c < out.body) { out.body = c; out.bodyAt = ASSEMBLIES[k]; }
    }
  });
  // AFTERBURN's own spine-to-deck-shell clearance, measured along the spine as its test does.
  const G = pose.ground, X0 = pose.frames[0].X, inner = rider.m.p.hinge - 0.037;
  for (const [k, side] of [[2, 1], [6, -1]]) for (const v of samples[k].shell) {
    const x = dot(sub(toWorld(pose.frames[k], v), G), X0) / SCALE;
    out.spineGap = Math.min(out.spineGap, side * x - inner);
  }
  return out;
}
