// CASTER 001 — configuration codec: local persistence, JSON export/import, share URLs.
// Pure functions, no DOM: the arena wires them up, the tests run them in Node.
import { DEFAULTS, PRESETS, PARAM_SPECS, presetParams } from '../caster/plant.mjs';

export const STORE_KEY = 'mapo-dofu.caster-overdrive-001.config.v1';
export const FORMAT = 'mapo-dofu/caster-001-config';
export const DEFAULT_PRESET = 'rider002';
const RATES = [120, 240];
const SPEC = Object.fromEntries(PARAM_SPECS.map((s) => [s[0], s]));

export const presetRate = (key) => (PRESETS[key] && PRESETS[key].integration) || null;

// Accept only known parameters with finite values. Slider-backed values are held to
// their slider range so the tuning surface can always represent them.
export function sanitizeParams(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(DEFAULTS)) {
    if (!(key in raw)) continue;
    const v = typeof raw[key] === 'string' ? Number(raw[key]) : raw[key];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    if (SPEC[key]) {
      const [, , min, max] = SPEC[key];
      out[key] = Math.min(max, Math.max(min, v));
    } else if (v >= 0) out[key] = v;
  }
  return out;
}

export function isModified(presetKey, params) {
  const base = presetParams(presetKey);
  return Object.keys(DEFAULTS).some((k) => Math.abs((params[k] ?? base[k]) - base[k]) > 1e-9);
}

// Build a complete, validated configuration from any partial description.
export function resolve({ preset, params, hz } = {}) {
  const key = PRESETS[preset] ? preset : DEFAULT_PRESET;
  const full = { ...presetParams(key), ...sanitizeParams(params) };
  const rate = RATES.includes(Number(hz)) ? Number(hz) : presetRate(key) || 240;
  return { preset: key, params: full, hz: rate, modified: isModified(key, full) };
}

// ---------- local persistence ----------
export function toStored(cfg) {
  return JSON.stringify({ v: 1, preset: cfg.preset, hz: cfg.hz, params: cfg.params });
}

export function fromStored(text) {
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1) return null;
    return resolve(o);
  } catch { return null; }
}

// ---------- JSON export / import ----------
export function toExport(cfg) {
  const pr = PRESETS[cfg.preset];
  return {
    format: FORMAT,
    version: 1,
    preset: cfg.preset,
    presetLabel: pr ? pr.label : cfg.preset,
    modified: cfg.modified,
    integrationHz: cfg.hz,
    params: { ...cfg.params },
  };
}

// Accepts our export, a bare { param: value } object, a share URL, or a query string.
export function parseImport(input) {
  const text = String(input ?? '').trim();
  if (!text) throw new Error('Nothing to import');
  if (text.startsWith('{')) {
    let o;
    try { o = JSON.parse(text); } catch { throw new Error('Not valid JSON'); }
    if (o.format && o.format !== FORMAT) throw new Error('Not a CASTER 001 configuration');
    const params = o.params && typeof o.params === 'object' ? o.params : o;
    if (!Object.keys(sanitizeParams(params)).length && !PRESETS[o.preset]) throw new Error('No CASTER parameters found');
    const hz = o.integrationHz ?? o.hz;
    if (PRESETS[o.preset]) return resolve({ preset: o.preset, params, hz });
    // No preset named: if the values are exactly a preset, call it by its name.
    const cfg = resolve({ params, hz });
    const match = Object.keys(PRESETS).find((k) => !isModified(k, cfg.params));
    return match ? resolve({ preset: match, params, hz }) : cfg;
  }
  const q = text.includes('?') ? text.slice(text.indexOf('?')) : text.startsWith('#') ? text.slice(1) : text;
  const cfg = fromQuery(q);
  if (!cfg) throw new Error('No CASTER configuration in that link');
  return cfg;
}

// ---------- share URL ----------
const num = (v) => String(Number(v.toPrecision(10)));

// Unmodified presets share by name. Edited configs carry only what differs from the preset.
export function toQuery(cfg) {
  const q = new URLSearchParams();
  q.set('preset', cfg.preset);
  const base = presetParams(cfg.preset);
  for (const k of Object.keys(DEFAULTS)) {
    if (Math.abs(cfg.params[k] - base[k]) > 1e-9) q.set(k, num(cfg.params[k]));
  }
  if (cfg.hz !== (presetRate(cfg.preset) || 240)) q.set('hz', String(cfg.hz));
  return '?' + q.toString();
}

export function fromQuery(search) {
  const q = new URLSearchParams(search || '');
  const keys = [...q.keys()];
  if (!keys.some((k) => k === 'preset' || k === 'hz' || k in DEFAULTS)) return null;
  const params = {};
  for (const k of Object.keys(DEFAULTS)) if (q.has(k)) params[k] = q.get(k);
  return resolve({ preset: q.get('preset'), params, hz: q.get('hz') });
}
