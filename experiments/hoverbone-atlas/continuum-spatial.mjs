// HOVER BONE / ATLAS — spatial memory.
// A ride is a mechanical performance, a surface-anchored drawing, a replayable composition
// and a potential sculpture. This module extends AFTERBURN's 81-channel recorder (unchanged,
// composed, never replaced) with the spatial record needed to rebuild all of that:
//   pose      the full articulated AFTERBURN pose at the recorder's own 20 Hz grid
//   anchors   gimbal and both caster contacts: source triangle + barycentrics, canonical and
//             world positions, support normals (absent support is recorded as absent)
//   contacts  each caster's complete drawing, sampled by distance, with surface anchors,
//             speed and link energy, broken into segments at every discontinuity
//   identity  territory, source mesh, content digest, scale and the canonical ↔ world transform
// Read-only: it samples the rider and writes nothing back.
import { createRecorder, FIELDS as BASE_FIELDS } from '../hoverbone-afterburn/continuum-telemetry.mjs';
import { afterburnPose, contactSupport, WHEEL_RADIUS } from '../hoverbone-afterburn/afterburn-pose.mjs';
import { linkEnergy } from '../caster/plant.mjs';
import { SCALE } from '../reincarnation/rider.mjs';
import { createCameraTrack } from './diagnostics.mjs';
import { growCol } from './cols.mjs';

export const FORMAT = 'mapo-dofu/hoverbone-atlas-ride', VERSION = 2;
export const SPACING = 0.0025;      // au of contact travel between drawing samples (≈ 2.9 cm of RIDER 002)
export const BREAK = 12;            // a contact jump > BREAK × SPACING in one tick is a discontinuity

// Pose: spine frame, link tension, and per deck the deck and caster frames and wheel spin.
// Ring, wheel and button frames follow from these exactly as AFTERBURN poses them.
const F = (p) => [p + 'x', p + 'y', p + 'z'];
export const POSE_FIELDS = ['t', ...F('g'), ...F('h'), ...F('n'), 'tension',
  ...['nose', 'tail'].flatMap((d) => [...F(d + 'DeckX'), ...F(d + 'DeckY'), ...F(d + 'DeckO'), ...F(d + 'CastX'), ...F(d + 'CastY'), ...F(d + 'CastO'), d + 'Spin'])];
export const ANCHOR_FIELDS = ['gTri', 'gB1', 'gB2', ...F('gc'),
  ...['nose', 'tail'].flatMap((d) => [d + 'Supported', d + 'Tri', d + 'B1', d + 'B2', ...F(d + 'W'), ...F(d + 'N'), ...F(d + 'C')])];
export const CONTACT_FIELDS = ['t', 'seg', 'x', 'y', 'z', 'nx', 'ny', 'nz', 'tri', 'b1', 'b2', 'speed', 'link'];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotate = (v, n, a) => add(add(mul(v, Math.cos(a)), mul(cross(n, v), Math.sin(a))), mul(n, dot(n, v) * (1 - Math.cos(a))));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// Anchor a world point on the territory's source mesh, or null where it cannot be resolved.
export function anchor(T, partId, world) {
  const local = [world[0] / T.scale, world[1] / T.scale, world[2] / T.scale];
  const a = T.index.locate(partId, local, 4e-6);
  return a ? { tri: a.tri, b1: a.bary[1], b2: a.bary[2], canonical: T.transform.localToCanonical(local) } : null;
}
// Rebuild an anchor's position in the territory at any scale (the surface-remapped point).
export function anchorToWorld(T, partId, tri, b1, b2) {
  const l = T.index.point(partId, tri, [1 - b1 - b2, b1, b2]);
  return [l[0] * T.scale, l[1] * T.scale, l[2] * T.scale];
}

// AFTERBURN's ten frames from one recorded pose row (same arithmetic as afterburnPose).
export function framesFromPose(row, p) {
  const v = (k) => [row[k + 'x'], row[k + 'y'], row[k + 'z']];
  const G = v('g'), X0 = v('h'), N = v('n'), Z0 = cross(X0, N), S = SCALE;
  const frames = [{ X: X0, Y: N, Z: Z0, o: G }, { X: X0, Y: N, Z: Z0, o: add(G, mul(N, (0.148 - 0.002 * clamp(row.tension, 0, 1)) * S)) }];
  for (const d of ['nose', 'tail']) {
    const Xd = v(d + 'DeckX'), Yd = v(d + 'DeckY'), Xc = v(d + 'CastX'), Yc = v(d + 'CastY'), pivot = v(d + 'CastO'), spin = row[d + 'Spin'];
    const Zc = cross(Xc, Yc), ring = spin * 0.35, roll = -spin;
    const wheel = add(sub(pivot, mul(Xc, p.trail * S)), mul(Yc, WHEEL_RADIUS * S));
    frames.push({ X: Xd, Y: Yd, Z: cross(Xd, Yd), o: v(d + 'DeckO') }, { X: Xc, Y: Yc, Z: Zc, o: pivot },
      { X: rotate(Xc, Yc, ring), Y: Yc, Z: rotate(Zc, Yc, ring), o: pivot }, { X: rotate(Xc, Zc, roll), Y: rotate(Yc, Zc, roll), Z: Zc, o: wheel });
  }
  return frames;
}

const F64 = new Set(['x', 'y', 'z', 't', 'b1', 'b2']);
function columns(fields, type = () => Float32Array) { const c = {}; for (const f of fields) c[f] = growCol(type(f)); return c; }

// The ATLAS recorder: AFTERBURN's recorder plus the spatial record, on the same 20 Hz grid.
// Checkpoints are whole-ride snapshots, so each costs more the longer the ride (≈35 ms at 10 min).
// Their cadence follows the ride: every 10% of its length, between 10 s and 30 s, so the amortized
// cost stays flat; with deferCheckpoints the app runs a due checkpoint after the frame instead of
// inside a physics step. The checkpoint content and format are unchanged.
export const checkpointInterval = (t) => Math.min(30, Math.max(10, 0.1 * t));
export function createAtlasRecorder({ getConfig, getTerritory, onCheckpoint, onEnd, rate = 20, deferCheckpoints = false } = {}) {
  let track = null, due = false;
  const period = 1 / rate;
  const cameraTrack = createCameraTrack();   // per presented frame (diagnostics.mjs)
  const merged = (rec) => {
    const T = track.T, sp = {
      version: VERSION, identity: T.identity, spacing: SPACING, rate, spawn: track.spawn,
      poseFields: POSE_FIELDS, pose: Object.fromEntries(POSE_FIELDS.map((f) => [f, track.pose[f].typed(Float32Array)])),
      anchorFields: ANCHOR_FIELDS, anchors: Object.fromEntries(ANCHOR_FIELDS.map((f) => [f, track.anchors[f].typed()])),
      contactFields: CONTACT_FIELDS, contacts: track.contacts.map((c) => Object.fromEntries(CONTACT_FIELDS.map((f) => [f, c.cols[f].typed()]))),
      discontinuities: track.breaks.slice(), anchorMisses: track.misses.slice(),
    };
    return { format: FORMAT, version: VERSION, summary: { ...rec.summary, format: FORMAT, version: VERSION, territory: T.id, territoryName: `${T.def.name} / ${T.def.feature}`, scale: T.scale, spawnName: track.spawn.name || '', drawingPoints: track.contacts.map((c) => c.cols.t.length) }, columns: rec.columns, spatial: sp, camera: cameraTrack.snapshot() };
  };
  const base = createRecorder({
    getConfig, checkpointEvery: Infinity,
    onCheckpoint: (rec) => { if (track && onCheckpoint) onCheckpoint(merged(rec)); },
    onEnd: (rec) => { const m = track ? merged(rec) : rec; track = null; if (onEnd) onEnd(m); },
  });

  function start(r, spin) {
    const T = getTerritory();
    cameraTrack.reset();
    due = false;
    track = { T, spin, part: T.def.part, acc: 0, lastCheckpoint: 0, pose: columns(POSE_FIELDS, () => Float64Array), anchors: columns(ANCHOR_FIELDS, () => Float64Array), contacts: [0, 1].map(() => ({ cols: columns(CONTACT_FIELDS, (f) => (F64.has(f) ? Float64Array : Float32Array)), last: null, seg: 0 })), breaks: [], misses: [0, 0, 0], spawn: { ...(getConfig().spawn || {}) } };
    samplePose(r, 0);
  }

  function samplePose(r, t) {
    const T = track.T, pose = afterburnPose(r, r.airborne?null:T.world, track.spin || [0, 0], clamp(linkEnergy(r.m) / 14, 0, 1));
    const fr = pose.frames, P = track.pose, put = (k, v) => { P[k + 'x'].push(v[0]); P[k + 'y'].push(v[1]); P[k + 'z'].push(v[2]); };
    P.t.push(t); put('g', fr[0].o); put('h', fr[0].X); put('n', fr[0].Y); P.tension.push(clamp(linkEnergy(r.m) / 14, 0, 1));
    [['nose', 2], ['tail', 6]].forEach(([d, k], i) => { put(d + 'DeckX', fr[k].X); put(d + 'DeckY', fr[k].Y); put(d + 'DeckO', fr[k].o); put(d + 'CastX', fr[k + 1].X); put(d + 'CastY', fr[k + 1].Y); put(d + 'CastO', fr[k + 1].o); P[d + 'Spin'].push((track.spin || [0, 0])[i]); });
    const A = track.anchors, ga = r.airborne?null:anchor(T, track.part, pose.ground);
    if (!ga&&!r.airborne) track.misses[0]++;
    A.gTri.push(ga ? ga.tri : -1); A.gB1.push(ga ? ga.b1 : NaN); A.gB2.push(ga ? ga.b2 : NaN);
    ['gcx', 'gcy', 'gcz'].forEach((k, j) => A[k].push(ga ? ga.canonical[j] : NaN));
    ['nose', 'tail'].forEach((d, i) => {
      const h = r.airborne?null:contactSupport(r, T.world, i), a = h ? anchor(T, track.part, h.point) : null;
      if (h && !a) track.misses[i + 1]++;
      A[d + 'Supported'].push(h ? 1 : 0); A[d + 'Tri'].push(a ? a.tri : -1); A[d + 'B1'].push(a ? a.b1 : NaN); A[d + 'B2'].push(a ? a.b2 : NaN);
      ['x', 'y', 'z'].forEach((c, j) => { A[d + 'W' + c].push(h ? h.point[j] : NaN); A[d + 'N' + c].push(h ? h.normal[j] : NaN); A[d + 'C' + c].push(a ? a.canonical[j] : NaN); });
    });
  }

  // Drawing samples from the rider's own magnetic contact regions (already computed by the
  // rider each tick, so no extra queries), by distance, broken at every discontinuity.
  function sampleContacts(r, t) {
    const T = track.T, reg = r.regions(), link = linkEnergy(r.m), sp = Math.hypot(r.m.v[0], r.m.v[1]);
    reg.forEach((g, i) => {
      const c = track.contacts[i];
      if (r.airborne || !g.supported) { if (c.last) { c.last = null; c.seg++; track.breaks.push({ t, kind: 'unsupported', contact: i }); } return; }
      if (c.last) {
        const d = Math.hypot(...sub(g.point, c.last));
        if (d > BREAK * SPACING) { c.seg++; track.breaks.push({ t, kind: 'jump', contact: i }); }
        else if (d < SPACING) return;
      }
      const a = anchor(T, track.part, g.point), C = c.cols;
      C.t.push(t); C.seg.push(c.seg); C.x.push(g.point[0]); C.y.push(g.point[1]); C.z.push(g.point[2]);
      C.nx.push(g.normal[0]); C.ny.push(g.normal[1]); C.nz.push(g.normal[2]);
      C.tri.push(a ? a.tri : -1); C.b1.push(a ? a.b1 : NaN); C.b2.push(a ? a.b2 : NaN); C.speed.push(sp); C.link.push(link);
      c.last = g.point;
    });
  }

  return {
    get active() { return base.active; },
    get current() { return base.current; },
    get count() { return base.count; },
    get spatial() { return track; },
    begin(r,input,view){if(!base.active){base.begin(r,input,view);start(r,view.spin);sampleContacts(r,0);}},
    tick(r, input, view, before) {
      // Sample before the base recorder ticks: it only reads the rider, so the state is
      // identical, and a ride it ends on this tick still receives its final samples. The
      // accumulator mirrors the base recorder's, so pose rows align with its 20 Hz rows.
      if (track) {
        track.spin = view.spin;
        const t = base.current.time + view.dt;
        track.acc += view.dt;
        sampleContacts(r, t);
        if (track.acc >= period - 1e-9) { track.acc -= period; samplePose(r, t); }
      }
      const was = base.active;
      base.tick(r, input, view, before);
      if (!was && base.active) { start(r, view.spin); sampleContacts(r, 0); }
      if (track && base.active && onCheckpoint) {
        const t = base.current.time;
        if (t - track.lastCheckpoint >= (track.lastCheckpoint===0?2:checkpointInterval(t))) { track.lastCheckpoint = t; if (deferCheckpoints) due = true; else base.checkpoint(r); }
      }
    },
    get checkpointDue() { return due; },
    flushCheckpoint(r) { if (!due) return false; due = false; if (track && base.active) base.checkpoint(r); return true; },
    frame: base.frame, event: base.event, distance: base.distance,
    // One presented camera frame (read-only diagnostics), kept with the ride while it records.
    camera(f) { if (track && base.active) cameraTrack.push({ ...f, t: base.current.time }); },
    checkpoint(r) { due=false;base.checkpoint(r); },
    end(r, reason) { due=false;return base.end(r, reason); },
  };
}

// Serialisation (JSON export/import of a ride, v2). Older AFTERBURN rides (v1) carry no
// spatial record: they are accepted as such, and nothing spatial is invented for them.
const enc = (a) => Array.from(a, (v) => (Number.isFinite(v) ? +v.toFixed(7) : null));
const dec = (a, T = Float64Array) => T.from(a, (v) => (v === null ? NaN : v));
export function rideToJson(rec) {
  const sp = rec.spatial;
  return JSON.stringify({
    format: FORMAT, version: VERSION, summary: rec.summary,
    columns: Object.fromEntries(Object.entries(rec.columns).map(([k, v]) => [k, enc(v)])),
    ...(rec.camera?{camera:{fields:rec.camera.fields,columns:Object.fromEntries(Object.entries(rec.camera.columns).map(([k,v])=>[k,enc(v)]))}}:{}),
    spatial: sp ? { ...sp, pose: Object.fromEntries(Object.entries(sp.pose).map(([k, v]) => [k, enc(v)])), anchors: Object.fromEntries(Object.entries(sp.anchors).map(([k, v]) => [k, enc(v)])), contacts: sp.contacts.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, enc(v)]))) } : null,
  });
}
export function rideFromJson(text) {
  const j = typeof text === 'string' ? JSON.parse(text) : text;
  if (j.format === 'mapo-dofu/hoverbone-afterburn-telemetry') {
    // v1: AFTERBURN telemetry export (one or more rides). Gimbal path only, femur 1.0×.
    return (j.rides || []).map((r) => ({ format: j.format, version: 1, legacy: true, summary: { ...r, columns: undefined, units: undefined, territory: 'femur', scale: 1 }, columns: Object.fromEntries(Object.entries(r.columns).map(([k, v]) => [k, dec(v, Float32Array)])), spatial: null }));
  }
  if (j.format !== FORMAT) throw Error('Not a HOVER BONE ride file');
  if (j.version > VERSION) throw Error(`Ride format v${j.version} is newer than this build (v${VERSION})`);
  const sp = j.spatial;
  return [{
    format: j.format, version: j.version, summary: j.summary,
    columns: Object.fromEntries(Object.entries(j.columns).map(([k, v]) => [k, dec(v, Float32Array)])),
    camera:j.camera?{fields:j.camera.fields,columns:Object.fromEntries(Object.entries(j.camera.columns).map(([k,v])=>[k,dec(v)]))}:null,
    spatial: sp ? { ...sp, pose: Object.fromEntries(Object.entries(sp.pose).map(([k, v]) => [k, dec(v, Float32Array)])), anchors: Object.fromEntries(Object.entries(sp.anchors).map(([k, v]) => [k, dec(v)])), contacts: sp.contacts.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, dec(v)]))) } : null,
  }];
}

export { BASE_FIELDS };
