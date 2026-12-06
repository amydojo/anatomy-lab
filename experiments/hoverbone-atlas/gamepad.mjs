// ATLAS · Gamepad API controller (DualShock 4 first). Polled once per animation frame, like the touch
// state is read once per frame. Produces the normalized actuator pair (input.mjs) or null when no
// usable controller is present, plus button presses (edges) and connection / calibration events.
//
// Safety: a controller that disappears, reports disconnected or changes identity supplies nothing
// from that frame on, so any actuator it held disengages immediately (onEvent 'disconnected').
// Browsers may only expose a controller after one of its buttons is pressed (Safari, Chrome).
import { profileFor, padActuators, pressed, calibrate, defaultCalibration } from './input.mjs';

export const CALIBRATION_MS = 800;
export const CALIBRATION_GIVE_UP_MS = 4000;
const COMBO_MS = 600;   // hold L3 + R3 to recalibrate

export function createGamepadInput({ getGamepads = () => (typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []), load = () => null, save = () => {}, onEvent = () => {}, onButton = () => {} } = {}) {
  let index = null, id = '', profile = null, cal = defaultCalibration(), prev = {}, calib = null, combo = null, unsupported = '', lastSeen = '';
  const key = (gid) => 'atlas.pad.' + gid;
  function connect(gp, t) {
    index = gp.index; id = gp.id; profile = profileFor(gp); prev = {}; combo = null; unsupported = ''; lastSeen = profile.name;
    for (const [name, i] of Object.entries(profile.buttons)) prev[name] = pressed(gp, i);   // a held button is not a press
    let stored = null; try { stored = JSON.parse(load(key(id)) || 'null'); } catch {}
    cal = stored && stored.calibrated ? stored : defaultCalibration();
    onEvent('connected', { id, name: profile.name, mapping: gp.mapping || 'raw', calibrated: cal.calibrated });
    if (!cal.calibrated) begin(t, true);
  }
  function drop(reason) {
    const was = { id, name: profile && profile.name };
    index = null; id = ''; profile = null; calib = null; combo = null; prev = {};
    onEvent('disconnected', { ...was, reason });
  }
  function begin(t, auto = false) { if (!profile) return false; calib = { t0: t, samples: [], auto }; onEvent('calibrating', { auto }); return true; }
  return {
    poll(t) {
      const list = Array.from(getGamepads() || []);
      let gp = index != null ? list[index] : null;
      if (index != null && (!gp || !gp.connected || gp.id !== id)) { drop(!gp ? 'missing' : !gp.connected ? 'disconnected' : 'replaced'); gp = null; }
      if (index == null) {
        const c = list.find((g) => g && g.connected && profileFor(g));
        if (c) { connect(c, t); gp = c; }
        else { const u = list.find((g) => g && g.connected); unsupported = u ? u.id : ''; return null; }
      }
      // buttons: presses are edges, never repeats
      for (const [name, i] of Object.entries(profile.buttons)) { const p = pressed(gp, i); if (p && !prev[name] && !calib) onButton(name); prev[name] = p; }
      if (prev.l3 && prev.r3) { if (!combo) combo = t; else if (t - combo >= COMBO_MS && !calib) { combo = null; begin(t); } } else combo = null;
      if (calib) {   // hands off: the sticks drive nothing while the rest position is measured
        calib.samples.push([gp.axes[profile.tailAxis], gp.axes[profile.noseAxis]]);
        if ((t - calib.t0 >= CALIBRATION_MS && calib.samples.length >= 20) || t - calib.t0 >= CALIBRATION_GIVE_UP_MS) {   // enough time and enough frames (slow devices)
          const r = calibrate(calib.samples), auto = calib.auto; calib = null;
          if (r.ok) { cal = r.cal; try { save(key(id), JSON.stringify(cal)); } catch {} onEvent('calibrated', { auto, dz: cal.dz.map((v) => +v.toFixed(3)), center: cal.center.map((v) => +v.toFixed(3)) }); }
          else onEvent('calibration-failed', { auto, reason: r.reason, dz: cal.dz });
        }
        return null;
      }
      return padActuators(gp, profile, cal);
    },
    calibrate(t) { return begin(t); },
    get status() { return { connected: index != null, name: profile ? profile.name : '', id, raw: !!(profile && profile.raw), ds4: !!(profile && profile.ds4), calibrating: !!calib, calibration: cal, unsupported, lastSeen }; },
    get profile() { return profile; },
  };
}
