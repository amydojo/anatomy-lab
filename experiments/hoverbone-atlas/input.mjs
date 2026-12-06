// ATLAS · input sources for the CASTER controls: touchscreen thumbs, keyboard and the Gamepad API.
//
// Every source is reduced to the same normalized actuator pair RIDER 002 has always received:
//   [nose, tail], each { engaged, u } with u in [-1, 1].
// Touch: the right thumb is the nose, the left thumb the tail; a thumb pushed up gives +1, and the tail
// value is sign-flipped on its way to the rider (the accepted CASTER convention, unchanged).
// Gamepad: the right stick Y is the nose, the left stick Y the tail, with exactly the same convention
// (stick pushed up ≡ thumb pushed up). A stick inside its calibrated dead zone is a lifted thumb:
// the actuator disengages. Outside it, the remaining travel maps linearly onto 0…1, so a stick just
// past the dead zone is a thumb resting on its anchor. There is no smoothing, filtering, hysteresis,
// response curve or rate limit: each frame's output is a function of that frame's input alone (the
// only history is a safety arm: a stick must pass through its dead zone before it may engage after
// a connect, a calibration, a lost focus or a touch takeover).

export const DEFAULT_DEAD_ZONE = 0.12;
export const DEAD_ZONE_LIMITS = Object.freeze([0.05, 0.35]);
const idle = () => ({ engaged: false, u: 0 });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------------- touch and keyboard (the accepted controls) ----------------
export function touchActuators(thumbs) {
  const n = thumbs[0], t = thumbs[1];
  return [n.active ? { engaged: true, u: n.u } : idle(), t.active ? { engaged: true, u: -t.u } : idle()];
}
export function keyActuators(keys) {
  const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  return [kn ? { engaged: true, u: kn } : idle(), kt ? { engaged: true, u: -kt } : idle()];
}

// ---------------- gamepad profiles ----------------
// DualShock 4 vendor 054c, products 05c4 / 09cc / 0ba0 (wireless adaptor). Browsers report it as
// 'standard' mapping (Chrome, Edge, Safari macOS/iOS) or raw HID order (Firefox on macOS/Linux).
export const isDualShock4 = (id = '') => /dualshock|054c.{0,24}(05c4|09cc|0ba0)|wireless controller/i.test(id);
export const STANDARD = Object.freeze({ tailAxis: 1, noseAxis: 3, buttons: Object.freeze({ cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, share: 8, options: 9, l3: 10, r3: 11, ps: 16, touchpad: 17 }) });
export const DS4_RAW = Object.freeze({ tailAxis: 1, noseAxis: 5, buttons: Object.freeze({ square: 0, cross: 1, circle: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, share: 8, options: 9, l3: 10, r3: 11, ps: 12, touchpad: 13 }) });
export function profileFor(gp) {
  if (!gp) return null;
  const ds4 = isDualShock4(gp.id);
  if (gp.mapping === 'standard' && gp.axes.length >= 4) return { ...STANDARD, name: ds4 ? 'DUALSHOCK 4' : 'GAMEPAD', ds4, raw: false };
  if (ds4 && gp.axes.length >= 6) return { ...DS4_RAW, name: 'DUALSHOCK 4', ds4, raw: true };
  return null;   // unknown layout: never drives the board
}
export const pressed = (gp, i) => i != null && i < gp.buttons.length && !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));

// ---------------- dead zone ----------------
// cal: { center: [tail, nose], dz: [tail, nose] } in raw axis units.
export const defaultCalibration = () => ({ center: [0, 0], dz: [DEFAULT_DEAD_ZONE, DEFAULT_DEAD_ZONE], calibrated: false });
// One stick's Y: inside its dead zone → null (lifted); otherwise u in [-1, 1], up = +1.
export function stickU(y, center, dz) {
  if (!Number.isFinite(y)) return null;
  const d = y - center, a = Math.abs(d);
  if (a <= dz) return null;
  return -Math.sign(d) * Math.min(1, (a - dz) / (1 - dz));
}
export function padActuators(gp, profile, cal) {
  if (!gp || !profile) return null;
  const uT = stickU(gp.axes[profile.tailAxis], cal.center[0], cal.dz[0]), uN = stickU(gp.axes[profile.noseAxis], cal.center[1], cal.dz[1]);
  return [uN === null ? idle() : { engaged: true, u: uN }, uT === null ? idle() : { engaged: true, u: -uT }];
}
// Minimal calibration: sticks at rest for a short window; the dead zone sits safely above the rest
// noise (never below the default floor), centred on the measured rest position.
export function calibrate(samples) {
  if (samples.length < 20) return { ok: false, reason: 'too few samples' };
  const res = { center: [0, 0], dz: [0, 0], calibrated: true, noise: [0, 0], samples: samples.length };
  for (let s = 0; s < 2; s++) {
    const v = samples.map((x) => x[s]).filter(Number.isFinite);
    if (v.length < 20) return { ok: false, reason: 'stick not reported' };
    const c = v.reduce((a, b) => a + b, 0) / v.length, noise = Math.max(...v.map((x) => Math.abs(x - c)));
    if (Math.abs(c) > 0.25 || noise > 0.15) return { ok: false, reason: 'sticks moved — leave them at rest' };
    res.center[s] = c; res.noise[s] = noise; res.dz[s] = clamp(Math.max(DEFAULT_DEAD_ZONE, 2 * noise + 0.04), DEAD_ZONE_LIMITS[0], DEAD_ZONE_LIMITS[1]);
  }
  return { ok: true, cal: res };
}

// ---------------- arbitration ----------------
// Per actuator, every frame: touch, else an armed gamepad stick, else keyboard. A thumb on the glass
// always wins; the stick it overrode is disarmed, so lifting the thumb never hands the actuator to a
// stick still held off-centre: the stick must return through its dead zone first. A missing pad
// (disconnected) simply supplies nothing, so whatever it held disengages on that frame.
export function createArbiter() {
  const armed = [false, false], owner = [null, null];
  return {
    owner, armed,
    disarm() { armed[0] = armed[1] = false; },
    resolve(touch, pad, keys) {
      const out = [];
      for (let i = 0; i < 2; i++) {
        const p = pad ? pad[i] : null;
        if (p && !p.engaged) armed[i] = true;
        let src = null, v = null;
        if (touch[i].engaged) { src = 'touch'; v = touch[i]; if (p && p.engaged) armed[i] = false; }
        else if (p && p.engaged && armed[i]) { src = 'pad'; v = p; }
        else if (keys[i].engaged) { src = 'keys'; v = keys[i]; }
        owner[i] = src; out.push(src ? { engaged: true, u: v.u } : idle());
      }
      return out;
    },
  };
}
