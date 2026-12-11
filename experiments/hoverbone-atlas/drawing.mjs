// HOVER BONE / ATLAS — persistent drawings and ghost playback (presentation only).
// Trail layers turn contact paths into ribbons on the GPU, appended into a few large pages (see
// createTrailLayer). Rendering work stays bounded on long rides; the recording keeps every sample.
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
  const P = [], N = [], times = [], offsets = [], stamps = [], speeds = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], dir = sub(b.p, a.p);
    if (dot(dir, dir) < 1e-14) continue;
    const pa = add(a.p, mul(a.n, lift)), pb = add(b.p, mul(b.n, lift));
    const sa = mul(unit(cross(a.n, dir)), width), sb = mul(unit(cross(b.n, dir)), width);
    const q = [sub(pa, sa), add(pa, sa), add(pb, sb), sub(pb, sb)];
    for (const j of [0,1,2,0,2,3]) { const v=q[j], end=j>=2; P.push(...v); N.push(...a.n); offsets.push(...sub(v,end?pb:pa),j===0||j===3?-1:1); stamps.push(end?b.t:a.t); speeds.push((end?b:a).speed??0); }
    times.push(b.t);
  }
  return { P, N, times, offsets, stamps, speeds };
}

// Trail layer: contact paths as ribbons. Finished chunks of the path are appended into a few large
// GPU pages (one draw call per page), the open tail lives in one persistent buffer rewritten in
// place, and when a layer outgrows its budget it is re-laid at a coarser stride. Draw calls and live
// geometry stay bounded on long rides, nothing is created or deleted per frame, and the recording,
// which keeps every sample, is never touched. Items can be cut at a time (ghost and IMPRINT scrubbing).
export function createTrailLayer(renderer, { color, alpha = 0.42, width = 0.0006, lift = 0.0007, chunk = 160, budget = 30000, page = 49152 } = {}) {
  let strips = [], pages = [], tail = null, tailTimes = [], tailCount = 0, total = 0, stride = 1, lastSeg = null;
  const thin = (pts) => pts.filter((_, j, a) => j % stride === 0 || j === a.length - 1);
  // Append ribbon geometry (6 vertices per segment) into pages, opening a new page when one is full.
  function append(g) {
    const segs = g.times.length; let i = 0;
    while (i < segs) {
      let pg = pages[pages.length - 1];
      if (!pg || pg.count + 6 > page) { pg = { gpu: renderer.trailPage(page), count: 0, times: [], ends: [] }; pages.push(pg); }
      const n = Math.min(Math.floor((page - pg.count) / 6), segs - i);
      pg.gpu.write(pg.count, new Float32Array(g.P.slice(i * 18, (i + n) * 18)), new Float32Array(g.N.slice(i * 18, (i + n) * 18)), new Float32Array(g.offsets.slice(i*24,(i+n)*24)),new Float32Array(g.stamps.slice(i*6,(i+n)*6)),new Float32Array(g.speeds.slice(i*6,(i+n)*6)));
      for (let k = 0; k < n; k++) { pg.count += 6; pg.times.push(g.times[i + k]); pg.ends.push(pg.count); }
      i += n;
    }
  }
  function relayAll() {
    for (const pg of pages) pg.gpu.dispose(); pages = [];
    for (const s of strips) for (let i = 0; i + 1 < s.done; i += chunk) append(ribbonStrip(thin(s.pts.slice(i, Math.min(s.done, i + chunk + 1))), width, lift));
  }
  const cut = (times, ends, count, tLimit) => {
    if (!times.length || tLimit >= times[times.length - 1]) return count;
    if (tLimit < times[0]) return 0;
    let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] <= tLimit) lo = m + 1; else hi = m; }
    return lo ? ends[lo - 1] : 0;
  };
  return {
    get points() { return total; }, get stride() { return stride; }, get pages() { return pages.length; },
    get lift() { return lift; },
    // Render-only: lift the ribbons off the contact (world au), e.g. above a coarser rendering derivative.
    setLift(l) { if (l === lift) return; lift = l; relayAll(); },
    get vertices() { return pages.reduce((n, pg) => n + pg.count, 0) + tailCount; },
    add(p, n, t, seg) {
      if (seg !== lastSeg || !strips.length) {
        // Seal the previous contact strip, including its unfinished tail, before opening
        // another. Never connect two contacts across a flight or discontinuity.
        const prevStrip=strips[strips.length-1];
        if(prevStrip&&prevStrip.pts.length-prevStrip.done>=2){
          append(ribbonStrip(thin(prevStrip.pts.slice(prevStrip.done)),width,lift));
          prevStrip.done=prevStrip.pts.length-1;
        }
        strips.push({ pts: [], done: 0 }); lastSeg = seg;
      }
      const s = strips[strips.length - 1];
      // Derived display metadata only. Reset at contact discontinuities; never alter samples.
      const prev=s.pts[s.pts.length-1], dt=prev?t-prev.t:0;
      const speed=dt>0?Math.min(2,Math.hypot(...sub(p,prev.p))/dt):0;
      s.pts.push({ p, n, t, speed }); total++;
      if (s.pts.length - s.done > chunk) {              // close a chunk (shares its end point)
        append(ribbonStrip(thin(s.pts.slice(s.done, s.done + chunk + 1)), width, lift)); s.done += chunk;
        if (total > budget * stride) { stride *= 2; relayAll(); }
      }
    },
    clear() { for (const pg of pages) pg.gpu.dispose(); if (tail) tail.dispose(); pages = []; tail = null; tailTimes = []; tailCount = 0; strips = []; total = 0; stride = 1; lastSeg = null; },
    // Items for renderer.frame({ trails }), optionally drawn only up to time tLimit.
    items(tLimit = Infinity, a = alpha, clock = Infinity) {
      const s = strips[strips.length - 1];
      const lastTime=s?.pts[s.pts.length-1]?.t??0, styleClock=Math.min(tLimit,Number.isFinite(clock)?clock:lastTime);
      tailTimes = []; tailCount = 0;
      if (s && s.pts.length - s.done >= 2) {
        const g = ribbonStrip(s.pts.slice(s.done), width, lift);
        if (g.times.length) {
          if (!tail) tail = renderer.trailPage((chunk + 2) * 6);
          tail.write(0, new Float32Array(g.P), new Float32Array(g.N),new Float32Array(g.offsets),new Float32Array(g.stamps),new Float32Array(g.speeds)); tailTimes = g.times; tailCount = g.times.length * 6;
        }
      }
      const out = [];
      for (const pg of pages) { const n = cut(pg.times, pg.ends, pg.count, tLimit); if (n) out.push({ chunk: { vao: pg.gpu.vao, count: n, styled:true }, color, alpha: a, styleClock }); }
      if (tailCount) { const n = cut(tailTimes, tailTimes.map((_, k) => (k + 1) * 6), tailCount, tLimit); if (n) out.push({ chunk: { vao: tail.vao, count: n, styled:true }, color, alpha: a, styleClock }); }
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
