// HOVER BONE / ATLAS — LINES: a riding line as a first-class, portable spatial artifact.
// A line is a time range of a recorded ride: territory and source identity, original scale,
// starting configuration, the articulated pose samples and both contact drawings with their
// surface anchors, duration, actual distance, an optional title and a preview image.
// Shared as plain files (no accounts, no backend). The format is versioned so that future
// shared collections can read it.
import { FORMAT as RIDE_FORMAT } from './spatial.mjs';

export const LINE_FORMAT = 'mapo-dofu/hoverbone-atlas-line', LINE_VERSION = 1;
const enc = (a) => Array.from(a, (v) => (Number.isFinite(v) ? +v.toFixed(7) : null));
const dec = (a, T = Float64Array) => T.from(a, (v) => (v === null ? NaN : v));
const sliceBy = (cols, keep) => Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, v.constructor.from(keep.map((i) => v[i]))]));
const where = (t, t0, t1) => { const out = []; for (let i = 0; i < t.length; i++) if (t[i] >= t0 && t[i] <= t1) out.push(i); return out; };

export function makeLine(rec, t0, t1, { title = '', preview = null } = {}) {
  const sp = rec.spatial;
  if (!sp) throw Error('This ride has no spatial record (recorded before ATLAS)');
  const pk = where(sp.pose.t, t0, t1);
  if (pk.length < 2) throw Error('Select a longer range');
  const ck = where(rec.columns.t, t0, t1), ridden = rec.columns.ridden;
  const pose = sliceBy(sp.pose, pk), anchors = sliceBy(sp.anchors, pk);
  const shift = pose.t[0];
  pose.t = pose.t.map((x) => x - shift);
  const contacts = sp.contacts.map((c) => { const s = sliceBy(c, where(c.t, t0, t1)); s.t = s.t.map((x) => x - shift); return s; });
  const s = rec.summary;
  return {
    format: LINE_FORMAT, version: LINE_VERSION, rideFormat: RIDE_FORMAT, rideVersion: rec.version,
    id: `line-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '')}-${Math.floor(Math.random() * 1e4).toString(36)}`,
    title: title || `${s.territoryName || s.territory} · ${(t1 - t0).toFixed(1)} s`, createdAt: new Date().toISOString(),
    source: { ride: s.id, startedAt: s.startedAt, range: [t0, t1], build: s.build },
    identity: sp.identity, scale: sp.identity.scale, territory: sp.identity.territory,
    start: { pose: Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, v[0]])), anchor: { tri: anchors.gTri[0], b1: anchors.gB1[0], b2: anchors.gB2[0] }, spawn: sp.spawn },
    duration: pose.t[pose.t.length - 1], distance: ck.length ? ridden[ck[ck.length - 1]] - ridden[ck[0]] : 0,
    preview, spatial: { version: sp.version, identity: sp.identity, rate: sp.rate, spacing: sp.spacing, poseFields: sp.poseFields, pose, anchorFields: sp.anchorFields, anchors, contactFields: sp.contactFields, contacts, discontinuities: (sp.discontinuities || []).filter((d) => d.t >= t0 && d.t <= t1).map((d) => ({ ...d, t: d.t - shift })) },
  };
}

export function lineToJson(line) {
  const sp = line.spatial;
  return JSON.stringify({ ...line, spatial: { ...sp, pose: Object.fromEntries(Object.entries(sp.pose).map(([k, v]) => [k, enc(v)])), anchors: Object.fromEntries(Object.entries(sp.anchors).map(([k, v]) => [k, enc(v)])), contacts: sp.contacts.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, enc(v)]))) } });
}

export function lineFromJson(text) {
  const j = typeof text === 'string' ? JSON.parse(text) : text;
  if (j.format !== LINE_FORMAT) throw Error('Not a HOVER BONE riding line');
  if (!(j.version >= 1) || j.version > LINE_VERSION) throw Error(`Line format v${j.version} is not supported by this build (v${LINE_VERSION})`);
  for (const k of ['identity', 'scale', 'territory', 'start', 'duration', 'spatial']) if (j[k] === undefined) throw Error(`Line is missing ${k}`);
  const sp = j.spatial;
  if (!sp.pose || !sp.contacts || sp.contacts.length !== 2) throw Error('Line has no pose or contact drawing');
  return { ...j, spatial: { ...sp, pose: Object.fromEntries(Object.entries(sp.pose).map(([k, v]) => [k, dec(v, Float32Array)])), anchors: Object.fromEntries(Object.entries(sp.anchors).map(([k, v]) => [k, dec(v)])), contacts: sp.contacts.map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, dec(v)]))) } };
}

// Does a line (or ride) play back exactly in this territory/scale, or only surface-remapped?
export function fidelity(identity, T) {
  if (!identity || identity.territory !== T.id) return { mode: 'foreign', exact: false, remap: false, note: 'Recorded on another territory' };
  if (identity.digest !== T.digests[T.def.part]) return { mode: 'unverified', exact: false, remap: false, note: 'Source mesh differs: anchors cannot be trusted' };
  if (identity.scale === T.scale) return { mode: 'exact', exact: true, remap: true, note: 'Exact historical performance (20 Hz pose playback)' };
  return { mode: 'remapped', exact: false, remap: true, note: `Surface-remapped from ${identity.scale}× to ${T.scale}×: the drawing follows the anatomy, not the original trajectory` };
}
