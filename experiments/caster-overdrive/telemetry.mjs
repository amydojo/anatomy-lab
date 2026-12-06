// CASTER 001 — automatic ride telemetry.
// Read-only observer of the plant: it samples state, never writes to it.
// A ride starts at the first thumb (or key) engagement and ends when the board has
// been released and nearly still for a while, after a long input-free coast, on reset,
// or at a length cap (a new ride then begins if the rider is still going).
import { audit, kinetic, elastic, linkEnergy, forwardSpeed, speed, DEG } from './mechanics.mjs';

export const FIELDS = [
  't', 'x', 'y', 'headingDeg', 'forward', 'speed', 'noseDeg', 'tailDeg', 'noseThumb', 'tailThumb',
  'noseTorque', 'tailTorque', 'work', 'kinetic', 'elastic', 'dissipated', 'link', 'ridden', 'stored', 'recovered', 'launchWork', 'conversionLoss', 'boost',
];
export const UNITS = {
  t: 's', x: 'm', y: 'm', headingDeg: '°', forward: 'm/s', speed: 'm/s', noseDeg: '°', tailDeg: '°',
  noseThumb: '-1..1 (blank = released)', tailThumb: '-1..1 (blank = released)', noseTorque: 'N·m',
  tailTorque: 'N·m', work: 'J', kinetic: 'J', elastic: 'J', dissipated: 'J', link: 'J', ridden: 'm', stored:'J', recovered:'J', launchWork:'J', conversionLoss:'J', boost:'0/1',
};

export function createRecorder({ rate = 20, stillEnd = 3, quietEnd = 30, maxSeconds = 1800, checkpointEvery = 10, getConfig, onCheckpoint, onEnd } = {}) {
  let cur = null, count = 0;
  const period = 1 / rate;

  function snapshot(m, input, ridden) {
    const a = audit(m);
    // thumbs: the rider's own frame (up = tip up on screen); NaN while released
    const nose = input[0].engaged ? input[0].u : NaN;
    const tail = input[1].engaged ? -input[1].u : NaN;
    return [
      cur ? cur.time : 0, m.q[0], m.q[1], m.q[2] / DEG, forwardSpeed(m), speed(m), m.q[3] / DEG, -m.q[4] / DEG,
      nose, tail, m.torque[0], m.torque[1], a.work, kinetic(m), elastic(m), a.dissipated, linkEnergy(m), ridden, a.stored, a.harvested, a.delivered, a.conversionLoss, Number(m.overdrive.boost),
    ];
  }

  function push(row) {
    FIELDS.forEach((_, i) => cur.cols[i].push(row[i]));
    const s = row[5];
    cur.peak = Math.max(cur.peak, s);
    cur.peakForward = Math.max(cur.peakForward, row[4]);
    cur.maxDeck = Math.max(cur.maxDeck, Math.abs(row[6]), Math.abs(row[7]));
  }

  function start(m, input, ridden) {
    count++;
    const cfg = getConfig ? getConfig() : {};
    const now = new Date();
    cur = {
      id: `ride-${now.toISOString().replace(/[-:]/g, '').replace(/\..+/, '')}-${Math.floor(Math.random() * 1e4).toString(36)}`,
      startedAt: now.toISOString(), time: 0, acc: 0, still: 0, quiet: 0, lastCheckpoint: 0,
      config: cfg, events: [], cols: FIELDS.map(() => []),
      from: { x: m.q[0], y: m.q[1], ridden, work: m.ledger.work, dissipated: audit(m).dissipated },
      peak: 0, peakForward: 0, maxDeck: 0, sequence: count,
    };
    push(snapshot(m, input, ridden));
  }

  function summary(m, ridden, endReason) {
    const a = audit(m);
    const c = cur;
    return {
      id: c.id, startedAt: c.startedAt, endedAt: new Date().toISOString(), endReason,
      duration: c.time, sampleRate: rate, samples: c.cols[0].length,
      preset: c.config.preset, presetLabel: c.config.label, modified: c.config.modified, hz: c.config.hz,
      params: c.config.params, events: c.events,
      distance: ridden - c.from.ridden,
      displacement: Math.hypot(m.q[0] - c.from.x, m.q[1] - c.from.y),
      meanSpeed: c.time > 0 ? (ridden - c.from.ridden) / c.time : 0,
      peakSpeed: c.peak, peakForward: c.peakForward, maxDeckDeg: c.maxDeck,
      riderWork: a.work - c.from.work, dissipated: a.dissipated - c.from.dissipated,
      endKinetic: kinetic(m), endElastic: elastic(m), closure: a.closure, sessionRidden: ridden, overdrive:{...m.overdrive},
    };
  }

  function record(m, ridden, endReason) {
    return { summary: summary(m, ridden, endReason), columns: Object.fromEntries(FIELDS.map((f, i) => [f, Float32Array.from(cur.cols[i])])) };
  }

  function end(m, ridden, reason) {
    if (!cur) return null;
    const r = record(m, ridden, reason);
    cur = null;
    if (onEnd) onEnd(r);
    return r;
  }

  return {
    get active() { return !!cur; },
    get current() { return cur ? { id: cur.id, time: cur.time, sequence: cur.sequence, distance: null } : null; },
    get count() { return count; },
    tick(m, input, ridden, dt) {
      const engaged = !!(input[0].engaged || input[1].engaged);
      if (!cur) { if (engaged) start(m, input, ridden); return; }
      cur.time += dt;
      cur.acc += dt;
      if (cur.acc >= period - 1e-9) { cur.acc -= period; push(snapshot(m, input, ridden)); }
      cur.quiet = engaged ? 0 : cur.quiet + dt;
      cur.still = !engaged && speed(m) < 0.05 && Math.abs(m.v[2]) < 0.05 ? cur.still + dt : 0;
      if (cur.still >= stillEnd) end(m, ridden, 'settled');
      else if (cur.quiet >= quietEnd) end(m, ridden, 'coasted out');
      else if (cur.time >= maxSeconds) end(m, ridden, 'length cap');
      else if (onCheckpoint && cur.time - cur.lastCheckpoint >= checkpointEvery) {
        cur.lastCheckpoint = cur.time;
        onCheckpoint(record(m, ridden, 'interrupted'));
      }
    },
    event(type, data) { if (cur) cur.events.push({ t: +cur.time.toFixed(3), type, ...data }); },
    checkpoint(m, ridden) { if (cur && onCheckpoint) onCheckpoint(record(m, ridden, 'interrupted')); },
    end,
    distance(ridden) { return cur ? ridden - cur.from.ridden : 0; },
  };
}

// ---------- export formats ----------
const fmtN = (v) => (Number.isFinite(v) ? String(Number(v.toFixed(4))) : '');

export function toCsv(rec) {
  const s = rec.summary;
  const lines = [
    '# CASTER 001 telemetry · MAPO DOFU™ Experimental Mechanics',
    `# ride ${s.id} · started ${s.startedAt} · ended ${s.endedAt} (${s.endReason})`,
    `# preset ${s.presetLabel}${s.modified ? ' (edited)' : ''} · integration ${s.hz} Hz · sampled ${s.sampleRate} Hz`,
    `# distance ${fmtN(s.distance)} m · peak ${fmtN(s.peakSpeed)} m/s · rider work ${fmtN(s.riderWork)} J · session ridden ${fmtN(s.sessionRidden)} m`,
    ...Object.entries(s.params || {}).map(([k, v]) => `# param ${k}=${v}`),
    ...(s.events || []).map((e) => `# event t=${e.t} ${e.type} ${JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => k !== 't' && k !== 'type')))}`),
    `# units ${FIELDS.map((f) => `${f}[${UNITS[f]}]`).join(' ')}`,
    FIELDS.join(','),
  ];
  const n = rec.columns.t.length;
  for (let i = 0; i < n; i++) lines.push(FIELDS.map((f) => fmtN(rec.columns[f][i])).join(','));
  return lines.join('\n') + '\n';
}

export function toJson(recs) {
  const one = (r) => ({ ...r.summary, units: UNITS, columns: Object.fromEntries(FIELDS.map((f) => [f, Array.from(r.columns[f], (v) => (Number.isFinite(v) ? +v.toFixed(4) : null))])) });
  return JSON.stringify({ format: 'mapo-dofu/caster-overdrive-001-telemetry', version: 1, rides: recs.map(one) });
}
