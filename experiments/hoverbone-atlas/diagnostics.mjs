// ATLAS · camera diagnostics — one row per presented frame, recorded with the ride, exported from
// IMPRINT as its own CSV (the ride CSV keeps AFTERBURN's accepted format unchanged).
// Read-only: built from the camera the rig wrote (desired) and the camera actually presented.
import { growCol } from './cols.mjs';
import { turnAngle, project } from './continuity.mjs';

export const SHOTS = Object.freeze({ A: 'A', B: 'B' });
export const SHOT_LABEL = Object.freeze({ A: 'A · ROTATION + HOLE', B: 'B · SHOT + GHOST' });

const basisFields = (p) => ['rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'bx', 'by', 'bz'].map((k) => p + k);
export const CAMERA_FIELDS = Object.freeze([
  't', 'frameMs', 'shot', 'camMode',
  ...basisFields('p'), ...basisFields('d'),
  'pDist', 'dDist', 'pZoom', 'dZoom', 'pAnchorX', 'dAnchorX', 'pAnchorY', 'dAnchorY',
  'pTx', 'pTy', 'pTz', 'dTx', 'dTy', 'dTz', 'eyeX', 'eyeY', 'eyeZ',
  'turnDeg', 'desiredTurnDeg', 'lagDeg', 'shotFraction', 'swinging', 'rigCut',
  'boundsMinX', 'boundsMaxX', 'boundsMinY', 'boundsMaxY', 'boundsSizePx', 'nearestDepth',
  'cutaway', 'visibility', 'gimbalSeen', 'noseSeen', 'tailSeen', 'blocked',
  'physMs', 'trailFeedMs', 'steps', 'camMs', 'trailItemsMs', 'drawMs', 'hudMs', 'anatomyGpuMs', 'restGpuMs', 'metronomeMs', 'heapMB', 'trailPoints', 'trailDraws', 'boneTris', 'quality', 'srcNose', 'srcTail',
]);
export const CAMERA_UNITS = Object.freeze({
  t: 's ride time', frameMs: 'ms real frame', shot: '0 = A (rotation-only + HOLE) · 1 = B (coupled shot + GHOST)', camMode: '0 CINEMA · 1 CHASE · 2 IMMERSIVE',
  p: 'presented basis (right, up, back), unit', d: 'desired (rig) basis, unit', pDist: 'au presented eye distance', dDist: 'au rig distance', pZoom: 'presented zoom (screen scale)', dZoom: 'rig zoom',
  pAnchorX: 'screen fraction (before the portrait lift)', pTx: 'au presented target', dTx: 'au rig target', eyeX: 'au presented eye',
  turnDeg: '° presented rotation since last frame', desiredTurnDeg: '° rig rotation since last frame', lagDeg: '° presented vs rig', shotFraction: '0..1 progress of distance/zoom/anchor/target toward the rig this frame (1 = pass-through)',
  swinging: '0|1 bounded swing active', rigCut: '0|1 rig safety cut this frame', boundsMinX: 'screen fraction, vehicle points (gimbal, hinges, pods)', boundsSizePx: 'px diagonal of the vehicle bounds', nearestDepth: 'au nearest vehicle point in front of the eye',
  cutaway: '0..1 sightline treatment strength', visibility: 'share of gimbal and pods with a clear sightline', blocked: '0|1 bone covers the board',
  physMs: 'ms rider physics + recording this frame (trail feed excluded)', trailFeedMs: 'ms adding contact points to trails', steps: 'physics steps this frame', camMs: 'ms rig + CONTINUITY + wedge watch', trailItemsMs: 'ms assembling trail draws (incl. open-tail rebake)', drawMs: 'ms render submission (CPU, trail assembly excluded)', hudMs: 'ms HUD',
  anatomyGpuMs: 'ms anatomy pass, synchronised (only with ?perf=gpu)', restGpuMs: 'ms rest of the frame, synchronised (only with ?perf=gpu)', metronomeMs: 'ms fixed CPU workload, every 5 s (device speed)', heapMB: 'MB JS heap (Chromium only)', trailPoints: 'live trail points (both)', trailDraws: 'trail draw calls this frame', boneTris: 'anatomy triangles drawn', quality: '0 FULL · 1 200K · 2 100K · 3 40K', srcNose: '0 none · 1 touch · 2 controller · 3 keyboard', srcTail: '0 none · 1 touch · 2 controller · 3 keyboard',
});

const QUALITY_INDEX = { FULL: 0, '200K': 1, '100K': 2, '40K': 3 };
const PERF_KEYS = ['physMs', 'trailFeedMs', 'steps', 'camMs', 'trailItemsMs', 'drawMs', 'hudMs', 'anatomyGpuMs', 'restGpuMs', 'metronomeMs', 'heapMB', 'trailPoints', 'trailDraws', 'boneTris'];
const SRC_KEYS = ['srcNose', 'srcTail'];   // input source per actuator: 0 none · 1 touch · 2 controller · 3 keyboard
const perfRow = (p) => Object.fromEntries([...PERF_KEYS.map((k) => [k, p && Number.isFinite(p[k]) ? p[k] : NaN]), ['quality', p && p.quality in QUALITY_INDEX ? QUALITY_INDEX[p.quality] : NaN], ...SRC_KEYS.map((k) => [k, p && Number.isFinite(p[k]) ? p[k] : NaN])]);
const LIMIT = 36000;   // ≈ 10 minutes at 60 Hz; older frames roll off

export function createCameraTrack() {
  let cols = null, prevP = null, prevD = null, n = 0;
  const reset = () => { cols = Object.fromEntries(CAMERA_FIELDS.map((f) => [f, growCol(Float32Array)])); prevP = prevD = null; n = 0; };
  reset();
  return {
    reset,
    get length() { return n; },
    // t: ride time · frameMs · shot ('A'|'B') · camMode index · cam: presented camera (after CONTINUITY, before
    // the portrait lift) · last: continuity.last · rigCut · points: vehicle points · cutaway · W, H
    push({ t, frameMs, shot, camMode, cam, last, rigCut, points, cutaway, W, H, perf = null }) {
      if (!last) return;
      const P = last.presented, D = last.desired, rows = (m) => [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)];
      const pr = points.map((q) => project(cam, q, W, H)), xs = pr.map((q) => q[0]), ys = pr.map((q) => q[1]);
      const eye = P.target.map((v, k) => v + P.basis[6 + k] * P.distance);
      const row = {
        t, frameMs, shot: shot === 'B' ? 1 : 0, camMode,
        ...Object.fromEntries(basisFields('p').map((k, i) => [k, P.basis[i]])), ...Object.fromEntries(basisFields('d').map((k, i) => [k, D.basis[i]])),
        pDist: P.distance, dDist: D.distance, pZoom: P.zoom, dZoom: D.zoom, pAnchorX: P.anchorX, dAnchorX: D.anchorX, pAnchorY: P.anchorY, dAnchorY: D.anchorY,
        pTx: P.target[0], pTy: P.target[1], pTz: P.target[2], dTx: D.target[0], dTy: D.target[1], dTz: D.target[2], eyeX: eye[0], eyeY: eye[1], eyeZ: eye[2],
        turnDeg: prevP ? (turnAngle(rows(prevP), rows(P.basis)) * 180) / Math.PI : 0, desiredTurnDeg: prevD ? (turnAngle(rows(prevD), rows(D.basis)) * 180) / Math.PI : 0,
        lagDeg: (last.lag * 180) / Math.PI, shotFraction: last.shotFraction, swinging: last.swinging ? 1 : 0, rigCut: rigCut ? 1 : 0,
        boundsMinX: Math.min(...xs), boundsMaxX: Math.max(...xs), boundsMinY: Math.min(...ys), boundsMaxY: Math.max(...ys),
        boundsSizePx: Math.hypot((Math.max(...xs) - Math.min(...xs)) * W, (Math.max(...ys) - Math.min(...ys)) * H), nearestDepth: Math.min(...pr.map((q) => q[2])),
        ...perfRow(perf), cutaway, visibility: last.visibility, gimbalSeen: last.seen[0] ? 1 : 0, noseSeen: last.seen[1] === false ? 0 : 1, tailSeen: last.seen[2] === false ? 0 : 1, blocked: last.blocked ? 1 : 0,
      };
      for (const f of CAMERA_FIELDS) cols[f].push(row[f]);
      if (cols.t.length > LIMIT * 1.25) for (const f of CAMERA_FIELDS) cols[f].dropFront(cols[f].length - LIMIT);   // roll off in batches
      n = cols.t.length; prevP = P.basis; prevD = D.basis;
    },
    snapshot() { return { fields: CAMERA_FIELDS.slice(), columns: Object.fromEntries(CAMERA_FIELDS.map((f) => [f, cols[f].typed()])) }; },
  };
}

export function cameraCsv(rec) {
  const cam = rec && rec.camera;
  if (!cam || !cam.columns || !cam.columns.t || !cam.columns.t.length) return null;
  const s = rec.summary || {}, lines = [
    '# HOVER BONE / ATLAS camera diagnostics · one row per presented frame · MAPO DOFU™ INDUSTRIES',
    `# ride ${s.id || ''} · started ${s.startedAt || ''} · build ${s.config?.build || s.build || ''} · territory ${s.territoryName || ''} ${s.scale ? s.scale + '×' : ''}`,
    '# shot A = rotation-bounded orientation only, hard HOLE cutaway (as 33096b8) · shot B = coupled shot (distance, zoom, composition, target) + GHOST translucency',
    `# units ${Object.entries(CAMERA_UNITS).map(([k, v]) => `${k}[${v}]`).join(' ')}`,
    cam.fields.join(','),
  ];
  const n = cam.columns.t.length;
  for (let i = 0; i < n; i++) lines.push(cam.fields.map((f) => { const v = cam.columns[f][i]; return Number.isFinite(v) ? +v.toFixed(f.startsWith('p') || f.startsWith('d') || f.startsWith('eye') ? 6 : 4) : ''; }).join(','));
  return lines.join('\n') + '\n';
}
