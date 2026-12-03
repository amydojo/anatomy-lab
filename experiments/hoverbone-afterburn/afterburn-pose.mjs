// HOVER BONE / AFTERBURN — the accepted AFTERBURN rig (experiments/caster/afterburn.mjs,
// commit 8a9cb6e, unmodified), posed on bone from RIDER 002's actual mechanical state.
//
// AFTERBURN's own hierarchy is kept rigid: spine at the gimbal, deck → caster (seated at the
// deck's reach) → segment ring and wheel (at the caster trail, tread on the contact plane).
// Each assembly receives a 3D frame instead of a planar yaw:
//   · spine and button: gimbal support on bone, plant heading θ, support normal
//   · deck: pivots about its hinge tube centre, which sits on the plant's mechanical hinge
//     (AFTERBURN's hinge tube height equals the accepted hover within 0.3 mm), and pitches
//     so its caster seat lands on the plant's caster pivot, laid on bone; it rolls to the
//     pivot's support normal (the gimbal conformity REINCARNATION uses)
//   · caster: at the pivot's support point; its trail points at the plant's actual contact
//     point laid on bone, so the tread sits on the magnetic contact region
//   · segment ring / wheel: AFTERBURN's own spin relations, driven by the plant's rolling speed
// On curved bone the hinge-to-pivot and pivot-to-contact chords differ from the planar
// reach and trail. The rigid parts keep their accepted dimensions; the deck never slides
// on its hinge (AFTERBURN's spine clearance is kept), and the difference appears as the
// caster's carriage travel along the deck's pod slot, measured in qualify.mjs.
// Contact positions are never moved. Nothing here writes to the rider or the plant.
import { buildRig } from '../caster/afterburn.mjs';
import { contacts } from '../caster/plant.mjs';
import { SCALE, HOVER, VECTOR_DECK } from '../reincarnation/rider.mjs';

export const POD_HOVER = HOVER - VECTOR_DECK.podDrop + 0.0043;   // rider.mjs: pod hover above its support
export const WHEEL_RADIUS = 0.035;                                // m, AFTERBURN tread radius
export const ASSEMBLIES = ['GIMBAL_SPINE', 'IGNITION_BUTTON', 'NOSE_DECK', 'NOSE_CASTER', 'NOSE_SEGMENT_RING', 'NOSE_WHEEL', 'TAIL_DECK', 'TAIL_CASTER', 'TAIL_SEGMENT_RING', 'TAIL_WHEEL'];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a, f = [0, 1, 0]) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-12 ? mul(a, 1 / l) : f.slice(); };
const plane = (a, n) => sub(a, mul(n, dot(a, n)));
const rotate = (v, n, a) => add(add(mul(v, Math.cos(a)), mul(cross(n, v), Math.sin(a))), mul(n, dot(n, v) * (1 - Math.cos(a))));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export const rigFor = (p) => buildRig(p);

// Column-major model matrix: AFTERBURN local metres (X forward, Y up, Z right) → atlas units.
export function modelMatrix(f, s = SCALE) {
  const { X, Y, Z, o } = f;
  return new Float32Array([X[0] * s, X[1] * s, X[2] * s, 0, Y[0] * s, Y[1] * s, Y[2] * s, 0, Z[0] * s, Z[1] * s, Z[2] * s, 0, o[0], o[1], o[2], 1]);
}

// Rolling speed of each AFTERBURN wheel: the plant's own contact velocity along the wheel.
export function rollingSpeeds(m) {
  return contacts(m).map((c) => {
    let vx = 0, vy = 0;
    for (let j = 0; j < 5; j++) { vx += c.J[j][0] * m.v[j]; vy += c.J[j][1] * m.v[j]; }
    return vx * c.h[0] + vy * c.h[1];
  });
}
export const advanceSpin = (spin, m, dt) => { const r = rollingSpeeds(m); spin[0] += (r[0] * dt) / WHEEL_RADIUS; spin[1] += (r[1] * dt) / WHEEL_RADIUS; return spin; };

export const HINGE_Y = 0.127;   // m, AFTERBURN hinge tube centre above the rig ground plane

// The plant's contact point laid on bone, found exactly as the rider finds its supports
// (rider.mjs support(): from just above the chart plane along −n, 0.08 au reach).
export function contactSupport(rider, world, i, b = rider.board(), cs = contacts(rider.m)) {
  const c = cs[i], N = b.normal;
  const T = add(b.gimbal, mul(add(mul(b.E1, c.point[0] - rider.m.q[0]), mul(b.E2, c.point[1] - rider.m.q[1])), SCALE));
  const hit = world.ray(add(T, mul(N, 0.006)), mul(N, -1), 0.086);
  return hit && dot(hit.normal, N) > 0.2 ? hit : null;
}

export function afterburnPose(rider, world, spin = [0, 0], tension = 0) {
  const b = rider.board(), m = rider.m, cs = contacts(m), p = m.p, S = SCALE;
  const N = b.normal;
  const G = sub(b.gimbal, mul(N, HOVER));                         // gimbal support: rig ground plane
  const X0 = b.heading, Y0 = N, Z0 = cross(X0, Y0);
  const frames = [
    { X: X0, Y: Y0, Z: Z0, o: G },                                                           // GIMBAL_SPINE
    { X: X0, Y: Y0, Z: Z0, o: add(G, mul(Y0, (0.148 - 0.002 * clamp(tension, 0, 1)) * S)) }, // IGNITION_BUTTON
  ];
  const seats = [], bh = HINGE_Y * S;
  for (let i = 0; i < 2; i++) {
    const d = b.decks[i];
    // Deck: hinge tube centre on the mechanical hinge; caster seat on the pivot's support.
    const H = sub(d.hinge, mul(N, HOVER - bh));
    const pivot = d.podSupported ? sub(d.pod, mul(d.podNormal, POD_HOVER)) : sub(d.pod, mul(N, HOVER));
    const D = sub(pivot, H), dl = Math.hypot(...D);
    const e = unit(D, d.outward), f = unit(plane(d.podNormal, e), N);
    // The deck keeps AFTERBURN's rigid hinge-to-seat geometry and is aimed so its seat lies
    // on the chord from the hinge to the pivot; the caster stays on the pivot, riding the
    // deck's pod slot by the chord's difference from the rigid length (carriage travel).
    const a = p.reach * S, R0 = Math.hypot(a, bh);
    const Xd = unit(add(mul(e, a), mul(f, bh))), Yd = unit(add(mul(e, -bh), mul(f, a))), Zd = cross(Xd, Yd);
    const deckOrigin = sub(H, mul(Yd, bh));
    // Caster: on the plant's pivot; trail aimed at the plant's actual contact on bone.
    const contact = world ? contactSupport(rider, world, i, b, cs) : null;
    let Xc, Yc;
    if (contact) { Xc = unit(sub(pivot, contact.point), Xd); Yc = unit(plane(Yd, Xc), Yd); }
    else { const c = cs[i]; Xc = unit(plane(add(mul(b.E1, c.h[0]), mul(b.E2, c.h[1])), Yd), Xd); Yc = Yd; }
    const Zc = cross(Xc, Yc);
    const ring = spin[i] * 0.35, roll = -spin[i];
    const tread = sub(pivot, mul(Xc, p.trail * S));
    const wheel = add(tread, mul(Yc, WHEEL_RADIUS * S));
    frames.push(
      { X: Xd, Y: Yd, Z: Zd, o: deckOrigin },                                       // DECK
      { X: Xc, Y: Yc, Z: Zc, o: pivot },                                            // CASTER
      { X: rotate(Xc, Yc, ring), Y: Yc, Z: rotate(Zc, Yc, ring), o: pivot },       // SEGMENT_RING
      { X: rotate(Xc, Zc, roll), Y: rotate(Yc, Zc, roll), Z: Zc, o: wheel },       // WHEEL
    );
    seats.push({
      hinge: H, pivot, deckOrigin, tread, contact: contact ? contact.point : null, supported: d.podSupported,
      travel: (dl - R0) / S,                                        // m: caster carriage travel along the deck slot
      treadError: contact ? Math.hypot(...sub(tread, contact.point)) / S : null,   // m: tread to actual contact
      bearingTiltDeg: Math.acos(clamp(dot(Yc, Yd), -1, 1)) * 180 / Math.PI,         // caster vs deck bearing axis
      casterUp: Yc,
    });
  }
  return { frames, matrices: frames.map((f) => modelMatrix(f)), seats, ground: G, up: N };
}
