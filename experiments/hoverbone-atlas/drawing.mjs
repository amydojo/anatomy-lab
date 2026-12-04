// HOVER BONE / ATLAS — persistent drawings and ghost playback (presentation only).
// Trail layers turn contact paths into ribbon chunks on the GPU: finished chunks are baked
// once, only the open tail is rebuilt per frame, and when a layer outgrows its budget its
// finished chunks are re-baked at a coarser stride. That bounds rendering work on long rides;
// it never touches the recording, which keeps every sample.
import { framesFromPose, anchorToWorld } from './spatial.mjs';
import { modelMatrix } from '../hoverbone-afterburn/afterburn-pose.mjs';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Ribbon triangles for one strip of points (6 vertices per segment); seg times returned for
// partial (scrubbed) drawing.
export function ribbonStrip(pts, width, lift = 0.0007) {
  const P = [], N = [], times = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], dir = sub(b.p, a.p);
    if (dot(dir, dir) < 1e-14) continue;
    const pa = add(a.p, mul(a.n, lift)), pb = add(b.p, mul(b.n, lift));
    const sa = mul(unit(cross(a.n, dir)), width), sb = mul(unit(cross(b.n, dir)), width);
    const q = [sub(pa, sa), add(pa, sa), add(pb, sb), sub(pb, sb)];
    for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { P.push(...v); N.push(...a.n); }
    times.push(b.t);
  }
  return { P, N, times };
}

export function createTrailLayer(renderer, { color, alpha = 0.42, width = 0.0006, chunk = 160, budget = 30000 } = {}) {
  let strips = [], baked = [], tail = null, total = 0, stride = 1, lastSeg = null;
  const bake = (pts) => { const g = ribbonStrip(pts, width); return { chunk: renderer.trailChunk(new Float32Array(g.P), new Float32Array(g.N)), times: g.times, color, alpha }; };
  function rebakeAll() {
    for (const b of baked) b.chunk.dispose(); baked = [];
    for (const s of strips) for (let i = 0; i + 1 < s.done; i += chunk) {
      const end = Math.min(s.done, i + chunk + 1), pts = s.pts.slice(i, end).filter((_, j, a) => j % stride === 0 || j === a.length - 1);
      baked.push(bake(pts));
    }
  }
  return {
    get points() { return total; }, get stride() { return stride; },
    add(p, n, t, seg) {
      if (seg !== lastSeg || !strips.length) { strips.push({ pts: [], done: 0 }); lastSeg = seg; }
      const s = strips[strips.length - 1];
      s.pts.push({ p, n, t }); total++;
      if (s.pts.length - s.done > chunk) {              // close a chunk (shares its end point)
        const pts = s.pts.slice(s.done, s.done + chunk + 1).filter((_, j, a) => j % stride === 0 || j === a.length - 1);
        baked.push(bake(pts)); s.done += chunk;
        if (total > budget * stride) { stride *= 2; rebakeAll(); }
      }
    },
    clear() { for (const b of baked) b.chunk.dispose(); if (tail) tail.chunk.dispose(); baked = []; tail = null; strips = []; total = 0; stride = 1; lastSeg = null; },
    // Items for renderer.frame({ trails }), optionally drawn only up to time tLimit.
    items(tLimit = Infinity, a = alpha) {
      if (tail) { tail.chunk.dispose(); tail = null; }
      const s = strips[strips.length - 1];
      if (s && s.pts.length - s.done >= 2) tail = bake(s.pts.slice(s.done));
      const out = [];
      for (const b of [...baked, ...(tail ? [tail] : [])]) {
        if (!b.times.length) continue;
        let n = b.times.length;
        if (tLimit < b.times[n - 1]) { if (tLimit < b.times[0]) continue; let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (b.times[m] <= tLimit) lo = m + 1; else hi = m; } n = lo; }
        out.push({ chunk: n === b.times.length ? b.chunk : { vao: b.chunk.vao, count: n * 6 }, color: b.color, alpha: a });
      }
      return out;
    },
  };
}

// Feed a recorded contact (or its surface remap into territory T) into a trail layer.
export function fillLayer(layer, c, { T = null, part = null, remap = false } = {}) {
  for (let i = 0; i < c.t.length; i++) {
    let p = [c.x[i], c.y[i], c.z[i]], n = [c.nx[i], c.ny[i], c.nz[i]];
    if (remap) {
      if (!(c.tri[i] >= 0)) continue;                    // no anchor: nothing is invented
      p = anchorToWorld(T, part, c.tri[i], c.b1[i], c.b2[i]);
      n = triangleNormal(T, part, c.tri[i]);
    }
    layer.add(p, n, c.t[i], remap ? `${c.seg[i]}` : c.seg[i]);
  }
}
const triangleNormal = (T, part, tri) => {
  const pp = T.parts.find((x) => x.id === part), P = pp.positions, I = pp.indices, a = I[3 * tri] * 3, b = I[3 * tri + 1] * 3, c = I[3 * tri + 2] * 3;
  return unit(cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]));
};

// Articulated ghost pose at time t: 20 Hz pose rows interpolated for presentation (vectors
// lerped and renormalised, spin lerped). It is a recording played back, not physics.
export function ghostPoseAt(sp, t, p) {
  const T = sp.pose.t, n = T.length;
  if (!n || t < T[0] || t > T[n - 1]) return null;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
  const f = hi > lo ? (t - T[lo]) / (T[hi] - T[lo]) : 0, row = {};
  for (const k of sp.poseFields) row[k] = sp.pose[k][lo] + (sp.pose[k][hi] - sp.pose[k][lo]) * f;
  for (const k of ['h', 'n', 'noseDeckX', 'noseDeckY', 'noseCastX', 'noseCastY', 'tailDeckX', 'tailDeckY', 'tailCastX', 'tailCastY']) {
    const v = unit([row[k + 'x'], row[k + 'y'], row[k + 'z']]); row[k + 'x'] = v[0]; row[k + 'y'] = v[1]; row[k + 'z'] = v[2];
  }
  const frames = framesFromPose(row, p);
  return { frames, matrices: frames.map((fr) => modelMatrix(fr)), row };
}
export { lerp };
