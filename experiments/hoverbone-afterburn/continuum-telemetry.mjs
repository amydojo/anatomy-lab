// HOVER BONE / AFTERBURN — anatomical ride telemetry.
// CASTER 001's recorder (experiments/caster/telemetry.mjs) extended to riding on bone: the
// same ride segmentation (first engagement → settled, coasted out, reset or length cap),
// checkpoints and CSV/JSON export, with every CASTER channel kept and the anatomical state
// added. A read-only observer: it samples the rider and the presentation and writes nothing.
//
// Motion classes, per 50 ms window, from what was actually travelled rather than from
// instantaneous velocity. RIDER 002's gimbal swings sideways on every pump stroke and its
// path runs well off its heading, so direction is judged on net progress over the trailing
// pump cycle (0.5 s), decomposed tick by tick in the board's own frame:
//   travelling     path rate this window ≥ 0.05 m/s
//     riding       net progress forward-dominant, ≥ 0.5 m/s
//     slow         net progress forward-dominant, < 0.5 m/s
//     lateral      net progress sideways-dominant (crabbing, or sliding along a wall)
//     oscillating  moving, but no net progress over the cycle (wiggling in place)
//   immobile       path rate this window < 0.05 m/s
//     held         most ticks held (no motion could be committed)
//     pinned       most ticks pinned (gimbal frozen by contact, decks still articulating)
//     blocked      rejected motion resolved by impulses left the board in place
//     stalled      the rider is pumping, nothing is rejected, the board does not travel
//     rest         no input and no travel
// held, pinned and blocked are immobilization by contact; stalled is immobilization without
// contact restriction; rest is not immobilization. Separately, net3s (net displacement over
// the trailing 3 s) exposes confinement: travelling without getting anywhere.
import { audit, kinetic, elastic, linkEnergy, forwardSpeed, speed, DEG } from '../caster/plant.mjs';
import { SCALE } from '../reincarnation/rider.mjs';

export const STATES = ['riding', 'slow', 'lateral', 'oscillating', 'rest', 'stalled', 'blocked', 'pinned', 'held'];
export const IMMOBILE = new Set(['stalled', 'blocked', 'pinned', 'held']);
export const CONTACT = new Set(['blocked', 'pinned', 'held']);
export const BLOCK_KINDS = ['none', 'wall', 'depth', 'edge'];
export const BODIES = ['AFTERBURN', 'VECTOR'];
export const MOVING = 0.05, SLOW = 0.5, CYCLE = 0.5, HORIZON = 3, CONFINED = 0.3;   // m/s, m/s, s, s, m

// CASTER 001 channels (x, y replaced by world position: the chart re-centres on bone) …
const CASTER = ['t', 'headingDeg', 'forward', 'speed', 'noseDeg', 'tailDeg', 'noseThumb', 'tailThumb', 'noseTorque', 'tailTorque', 'work', 'kinetic', 'elastic', 'dissipated', 'link', 'ridden'];
// … plus the anatomical state.
const ANATOMY = [
  'state', 'moved', 'rate', 'netForward', 'netLateral', 'net3s', 'lateral', 'yawRate',
  'wx', 'wy', 'wz', 'fx', 'fy', 'fz', 'vx', 'vy', 'vz', 'surface', 'transfers',
  'nx', 'ny', 'nz', 'noseNx', 'noseNy', 'noseNz', 'noseSupported', 'tailNx', 'tailNy', 'tailNz', 'tailSupported',
  'noseSteerDeg', 'tailSteerDeg', 'nosePitchDeg', 'tailPitchDeg', 'noseRate', 'tailRate', 'noseSpin', 'tailSpin',
  'rejected', 'resolved', 'blockKind', 'pinnedMs', 'heldMs', 'heldRun', 'impactJ', 'impact', 'closure', 'intrusion',
  'camMode', 'camTx', 'camTy', 'camTz', 'camBx', 'camBy', 'camBz', 'camDist', 'camZoom', 'camAx', 'camAy',
  'frameMs', 'frameMaxMs', 'physMs', 'steps', 'capped', 'body',
];
export const FIELDS = [...CASTER, ...ANATOMY];
export const UNITS = {
  t: 's', headingDeg: '°', forward: 'm/s', speed: 'm/s', noseDeg: '°', tailDeg: '°',
  noseThumb: '-1..1 (blank = released)', tailThumb: '-1..1 (blank = released)', noseTorque: 'N·m', tailTorque: 'N·m',
  work: 'J', kinetic: 'J', elastic: 'J', dissipated: 'J', link: 'J', ridden: 'm',
  state: `index: ${STATES.join('|')}`, moved: 'm in window', rate: 'm/s path over window', netForward: 'm/s net, trailing cycle, board frame', netLateral: 'm/s net, trailing cycle, board frame', net3s: 'm net world displacement over trailing 3 s', lateral: 'm/s instantaneous', yawRate: '°/s',
  wx: 'au', wy: 'au', wz: 'au', fx: 'unit', fy: 'unit', fz: 'unit', vx: 'au/s', vy: 'au/s', vz: 'au/s',
  surface: 'index into summary.surfaces', transfers: 'count (cumulative)',
  nx: 'unit · gimbal support normal', ny: 'unit', nz: 'unit', noseNx: 'unit · nose contact support normal', noseNy: 'unit', noseNz: 'unit', noseSupported: '0|1',
  tailNx: 'unit · tail contact support normal', tailNy: 'unit', tailNz: 'unit', tailSupported: '0|1',
  noseSteerDeg: '° caster steer', tailSteerDeg: '° caster steer', nosePitchDeg: '° deck pitch to gimbal plane', tailPitchDeg: '° deck pitch to gimbal plane',
  noseRate: '°/s deck yaw rate', tailRate: '°/s deck yaw rate', noseSpin: 'rad wheel', tailSpin: 'rad wheel',
  rejected: 'count in window', resolved: 'count in window', blockKind: `last in window: ${BLOCK_KINDS.join('|')}`,
  pinnedMs: 'ms in window', heldMs: 'ms in window', heldRun: 's consecutive held at sample', impactJ: 'J in window', impact: 'J (cumulative)',
  closure: 'J', intrusion: 'au beyond skim (≤ 0 clear)',
  camMode: 'index: CINEMA|CHASE|IMMERSIVE', camTx: 'au target', camTy: 'au', camTz: 'au', camBx: 'unit view back', camBy: 'unit', camBz: 'unit',
  camDist: 'au', camZoom: '×', camAx: 'anchor 0..1', camAy: 'anchor 0..1',
  frameMs: 'ms mean frame interval', frameMaxMs: 'ms worst frame', physMs: 'ms physics per frame', steps: 'physics ticks in window', capped: 'frames hitting the step cap',
  body: `index: ${BODIES.join('|')}`,
};
const IDX = Object.fromEntries(FIELDS.map((f, i) => [f, i]));

export function classify({ rate, netForward, netLateral, ticks, held, pinned, rejected, engaged }) {
  if (rate >= MOVING) {
    if (Math.hypot(netForward, netLateral) < MOVING) return 'oscillating';
    if (Math.abs(netLateral) > Math.abs(netForward)) return 'lateral';
    return Math.abs(netForward) < SLOW ? 'slow' : 'riding';
  }
  if (held * 2 >= ticks && held > 0) return 'held';
  if (pinned * 2 >= ticks && pinned > 0) return 'pinned';
  if (rejected > 0 || held > 0 || pinned > 0) return 'blocked';
  return engaged ? 'stalled' : 'rest';
}

export function createRecorder({ rate = 20, stillEnd = 3, quietEnd = 30, maxSeconds = 1800, checkpointEvery = 10, getConfig, onCheckpoint, onEnd } = {}) {
  let cur = null, count = 0, win = null;
  const period = 1 / rate;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const freshWindow = (r) => ({ dF: 0, dL: 0, ticks: 0, held: 0, pinned: 0, engaged: 0, rejected0: r.stats.rejected, resolved0: r.stats.resolved, impact0: r.stats.impact, ridden0: r.stats.ridden, blockKind: 0, lastBlock: r.blocked(), frames: 0, frameSum: 0, frameMax: 0, phys: 0, steps: 0, capped: 0 });

  function snapshot(r, input, view) {
    const m = r.m, a = r.audit(), pose = r.pose(), b = r.board(), reg = r.regions(), wv = r.worldVelocity(), f = r.forward();
    const th = m.q[2], fwd = forwardSpeed(m), lat = -m.v[0] * Math.sin(th) + m.v[1] * Math.cos(th);
    const moved = r.stats.ridden - win.ridden0, dur = Math.max(win.ticks * view.dt, 1e-9);
    const rej = r.stats.rejected - win.rejected0;
    // trailing pump cycle, this window included
    const ring = [...cur.ring, { dF: win.dF, dL: win.dL, time: dur }].slice(-Math.max(1, Math.round(CYCLE * rate)));
    const span = ring.reduce((x, w) => x + w.time, 0) || 1e-9;
    const netForward = ring.reduce((x, w) => x + w.dF, 0) / span, netLateral = ring.reduce((x, w) => x + w.dL, 0) / span;
    cur.ring = ring;
    const state = classify({ rate: moved / dur, netForward, netLateral, ticks: win.ticks, held: win.held, pinned: win.pinned, rejected: rej, engaged: win.engaged > 0 });
    const sid = cur.surfaceIndex(pose.id);
    const pitch = (d) => Math.asin(Math.max(-1, Math.min(1, dot(d.axis, b.normal)))) / DEG;
    const nose = input[0].engaged ? input[0].u : NaN, tail = input[1].engaged ? -input[1].u : NaN;
    const c = view.cam || {}, B = c.marrowBasis || [0, 0, 0, 0, 0, 0, 0, 0, 0], T = c.target || { x: NaN, y: NaN, z: NaN };
    const rn = (i) => (reg[i] ? reg[i].normal : [NaN, NaN, NaN]);
    const row = new Array(FIELDS.length);
    const put = (k, v) => { row[IDX[k]] = v; };
    put('t', cur.time); put('headingDeg', th / DEG); put('forward', fwd); put('speed', speed(m));
    put('noseDeg', m.q[3] / DEG); put('tailDeg', -m.q[4] / DEG); put('noseThumb', nose); put('tailThumb', tail);
    put('noseTorque', m.torque[0]); put('tailTorque', m.torque[1]); put('work', a.work); put('kinetic', kinetic(m)); put('elastic', elastic(m));
    put('dissipated', a.dissipated); put('link', linkEnergy(m)); put('ridden', r.stats.ridden);
    cur.track.push([cur.time, pose.P]);
    while (cur.track.length > 1 && cur.time - cur.track[1][0] >= HORIZON) cur.track.shift();
    const P0 = cur.track[0][1], net3s = Math.hypot(pose.P[0] - P0[0], pose.P[1] - P0[1], pose.P[2] - P0[2]) / SCALE;
    put('net3s', net3s);
    if (!IMMOBILE.has(state) && state !== 'rest' && cur.time >= HORIZON && net3s < CONFINED) cur.confined += dur;
    put('state', STATES.indexOf(state)); put('moved', moved); put('rate', moved / dur); put('netForward', netForward); put('netLateral', netLateral); put('lateral', lat); put('yawRate', m.v[2] / DEG);
    put('wx', pose.P[0]); put('wy', pose.P[1]); put('wz', pose.P[2]); put('fx', f[0]); put('fy', f[1]); put('fz', f[2]);
    put('vx', wv[0]); put('vy', wv[1]); put('vz', wv[2]); put('surface', sid); put('transfers', r.stats.transfers);
    put('nx', pose.N[0]); put('ny', pose.N[1]); put('nz', pose.N[2]);
    [['nose', 0], ['tail', 1]].forEach(([s, i]) => { const n = rn(i); put(s + 'Nx', n[0]); put(s + 'Ny', n[1]); put(s + 'Nz', n[2]); put(s + 'Supported', reg[i] && reg[i].supported ? 1 : 0); });
    put('noseSteerDeg', b.decks[0].steer / DEG); put('tailSteerDeg', b.decks[1].steer / DEG);
    put('nosePitchDeg', pitch(b.decks[0])); put('tailPitchDeg', pitch(b.decks[1]));
    put('noseRate', m.v[3] / DEG); put('tailRate', -m.v[4] / DEG); put('noseSpin', view.spin ? view.spin[0] : NaN); put('tailSpin', view.spin ? view.spin[1] : NaN);
    put('rejected', rej); put('resolved', r.stats.resolved - win.resolved0); put('blockKind', win.blockKind);
    put('pinnedMs', win.pinned * view.dt * 1000); put('heldMs', win.held * view.dt * 1000); put('heldRun', cur.heldRun);
    put('impactJ', r.stats.impact - win.impact0); put('impact', r.stats.impact); put('closure', a.closure); put('intrusion', r.intrusion());
    put('camMode', view.camMode ?? NaN); put('camTx', T.x); put('camTy', T.y); put('camTz', T.z); put('camBx', B[6]); put('camBy', B[7]); put('camBz', B[8]);
    put('camDist', c.marrowDistance ?? NaN); put('camZoom', c.zoom ?? NaN); put('camAx', c.anchorX ?? NaN); put('camAy', c.anchorY ?? NaN);
    put('frameMs', win.frames ? win.frameSum / win.frames : NaN); put('frameMaxMs', win.frames ? win.frameMax : NaN); put('physMs', win.frames ? win.phys / win.frames : NaN);
    put('steps', win.ticks); put('capped', win.capped); put('body', BODIES.indexOf(view.body));
    return { row, state };
  }

  function push(r, input, view) {
    const { row, state } = snapshot(r, input, view);
    FIELDS.forEach((_, i) => cur.cols[i].push(row[i]));
    cur.peak = Math.max(cur.peak, row[IDX.speed]);
    cur.peakForward = Math.max(cur.peakForward, row[IDX.forward]);
    cur.maxDeck = Math.max(cur.maxDeck, Math.abs(row[IDX.noseDeg]), Math.abs(row[IDX.tailDeg]));
    cur.worstIntrusion = Math.max(cur.worstIntrusion, row[IDX.intrusion]);
    const dt = win.ticks * view.dt;
    cur.stateTime[state] = (cur.stateTime[state] || 0) + dt;
    // immobilization episodes: consecutive immobile windows
    if (IMMOBILE.has(state)) {
      if (!cur.episode) cur.episode = { start: cur.time - dt, duration: 0, contact: false, states: {} };
      cur.episode.duration += dt; cur.episode.states[state] = (cur.episode.states[state] || 0) + dt;
      if (CONTACT.has(state)) cur.episode.contact = true;
    } else if (cur.episode) closeEpisode(true);
    win = freshWindow(r);
  }
  function closeEpisode(recovered) {
    const e = cur.episode; cur.episode = null;
    e.recovered = recovered;
    e.start = +e.start.toFixed(3); e.duration = +e.duration.toFixed(3);
    for (const k in e.states) e.states[k] = +e.states[k].toFixed(3);
    cur.episodes.push(e);
  }

  function start(r, input, view) {
    count++;
    const cfg = getConfig ? getConfig() : {};
    const now = new Date(), surfaces = [];
    cur = {
      id: `ride-${now.toISOString().replace(/[-:]/g, '').replace(/\..+/, '')}-${Math.floor(Math.random() * 1e4).toString(36)}`,
      startedAt: now.toISOString(), time: 0, acc: 0, still: 0, quiet: 0, lastCheckpoint: 0, heldRun: 0, ring: [], ridden: r.stats.ridden, track: [], confined: 0,
      config: cfg, events: [], cols: FIELDS.map(() => []), surfaces,
      surfaceIndex(id) { let k = surfaces.findIndex((s) => s.id === id); if (k < 0) { surfaces.push({ id, name: cfg.names ? cfg.names[id] || id : id }); k = surfaces.length - 1; } return k; },
      from: { ridden: r.stats.ridden, work: r.m.ledger.work, dissipated: r.audit().dissipated, rejected: r.stats.rejected, held: r.stats.held, pinned: r.stats.pinned, impact: r.stats.impact, P: r.pose().P },
      peak: 0, peakForward: 0, maxDeck: 0, worstIntrusion: -Infinity, sequence: count, stateTime: {}, episodes: [], episode: null,
    };
    win = freshWindow(r);
    win.ticks = 1;
    push(r, input, view);
  }

  function summary(r, endReason) {
    const m = r.m, a = r.audit(), c = cur, P = r.pose().P, ep = [...c.episodes, ...(c.episode ? [{ ...c.episode, recovered: false, open: true }] : [])];
    const sum = (f) => ep.filter(f).reduce((s, e) => s + e.duration, 0);
    const longest = ep.reduce((x, e) => Math.max(x, e.duration), 0);
    return {
      format: 'mapo-dofu/hoverbone-afterburn-telemetry', id: c.id, startedAt: c.startedAt, endedAt: new Date().toISOString(), endReason,
      duration: c.time, sampleRate: rate, samples: c.cols[0].length,
      preset: c.config.preset, presetLabel: c.config.label, modified: false, hz: c.config.hz, params: c.config.params,
      body: c.config.body, terrain: c.config.terrain, build: c.config.build, events: c.events, surfaces: c.surfaces,
      distance: r.stats.ridden - c.from.ridden,
      displacementAu: Math.hypot(P[0] - c.from.P[0], P[1] - c.from.P[1], P[2] - c.from.P[2]),
      meanSpeed: c.time > 0 ? (r.stats.ridden - c.from.ridden) / c.time : 0,
      peakSpeed: c.peak, peakForward: c.peakForward, maxDeckDeg: c.maxDeck,
      riderWork: a.work - c.from.work, dissipated: a.dissipated - c.from.dissipated,
      endKinetic: kinetic(m), endElastic: elastic(m), closure: a.closure, sessionRidden: r.stats.ridden,
      ...(m.overdrive?{overdriveSession:{...m.overdrive}}:{}),
      // anatomical
      rejected: r.stats.rejected - c.from.rejected, heldSeconds: (r.stats.held - c.from.held) * (c.config.dt || 1 / 240),
      pinnedSeconds: (r.stats.pinned - c.from.pinned) * (c.config.dt || 1 / 240), impact: r.stats.impact - c.from.impact,
      worstIntrusion: c.worstIntrusion,
      states: Object.fromEntries(STATES.map((s) => [s, +(c.stateTime[s] || 0).toFixed(3)])),
      immobilization: {
        episodes: ep.length, contactEpisodes: ep.filter((e) => e.contact).length,
        seconds: +sum(() => true).toFixed(3), contactSeconds: +sum((e) => e.contact).toFixed(3),
        longest: +longest.toFixed(3), recovered: ep.filter((e) => e.recovered).length, list: ep,
      },
      confinedSeconds: +c.confined.toFixed(3),   // travelling, < 0.3 m net over the trailing 3 s
    };
  }

  function record(r, endReason) {
    return { summary: summary(r, endReason), columns: Object.fromEntries(FIELDS.map((f, i) => [f, Float32Array.from(cur.cols[i])])) };
  }

  function end(r, reason) {
    if (!cur) return null;
    const rec = record(r, reason);
    cur = null; win = null;
    if (onEnd) onEnd(rec);
    return rec;
  }

  return {
    get active() { return !!cur; },
    begin(r,input,view){if(!cur)start(r,input,view);},
    get current() { return cur ? { id: cur.id, time: cur.time, sequence: cur.sequence } : null; },
    get count() { return count; },
    // once per physics tick, after rider.step
    tick(r, input, view, before) {
      const engaged = !!(input[0].engaged || input[1].engaged);
      if (!cur) { if (engaged) start(r, input, view); return; }
      const dt = view.dt;
      cur.time += dt; cur.acc += dt;
      win.ticks++; if (engaged) win.engaged++;
      // this tick's committed travel, resolved in the board's frame by the velocity direction
      const moved = r.stats.ridden - cur.ridden, v0 = r.m.v[0], v1 = r.m.v[1], vs = Math.hypot(v0, v1), th = r.m.q[2];
      cur.ridden = r.stats.ridden;
      if (moved > 0 && vs > 1e-12) { win.dF += (moved * (v0 * Math.cos(th) + v1 * Math.sin(th))) / vs; win.dL += (moved * (-v0 * Math.sin(th) + v1 * Math.cos(th))) / vs; }
      const held = r.stats.held > before.held, pinned = r.stats.pinned > before.pinned;
      if (held) win.held++; if (pinned) win.pinned++;
      cur.heldRun = held ? cur.heldRun + dt : 0;
      if (r.stats.rejected > before.rejected) { const bk = r.blocked(); win.blockKind = Math.max(0, BLOCK_KINDS.indexOf(bk ? bk.kind : 'none')); }
      if (cur.acc >= period - 1e-9) { cur.acc -= period; push(r, input, view); }
      cur.quiet = engaged ? 0 : cur.quiet + dt;
      cur.still = !engaged && speed(r.m) < 0.05 && Math.abs(r.m.v[2]) < 0.05 ? cur.still + dt : 0;
      if (cur.still >= stillEnd) end(r, 'settled');
      else if (cur.quiet >= quietEnd) end(r, 'coasted out');
      else if (cur.time >= maxSeconds) end(r, 'length cap');
      else if (onCheckpoint && cur.time - cur.lastCheckpoint >= checkpointEvery) {
        cur.lastCheckpoint = cur.time;
        onCheckpoint(record(r, 'interrupted'));
      }
    },
    // once per animation frame: presentation and frame performance for the current window
    frame(ms, physMs, steps, capped) {
      if (!win) return;
      win.frames++; win.frameSum += ms; win.frameMax = Math.max(win.frameMax, ms); win.phys += physMs; win.steps += steps; if (capped) win.capped++;
    },
    event(type, data) { if (cur) cur.events.push({ t: +cur.time.toFixed(3), type, ...data }); },
    checkpoint(r) { if (cur && onCheckpoint) onCheckpoint(record(r, 'interrupted')); },
    end,
    distance(r) { return cur ? r.stats.ridden - cur.from.ridden : 0; },
  };
}

// ---------- export formats (CASTER 001's, extended) ----------
const fmtN = (v) => (Number.isFinite(v) ? String(Number(v.toFixed(6))) : '');

export function toCsv(rec) {
  const s = rec.summary, im = s.immobilization;
  const lines = [
    '# HOVER BONE / AFTERBURN telemetry · MAPO DOFU™ INDUSTRIES',
    `# ride ${s.id} · started ${s.startedAt} · ended ${s.endedAt} (${s.endReason}) · build ${s.build || ''}`,
    `# preset ${s.presetLabel} · integration ${s.hz} Hz · sampled ${s.sampleRate} Hz · body ${s.body} · terrain ${s.terrain}`,
    `# distance ${fmtN(s.distance)} m · mean ${fmtN(s.meanSpeed)} m/s · peak ${fmtN(s.peakSpeed)} m/s · rider work ${fmtN(s.riderWork)} J · impact ${fmtN(s.impact)} J · session ridden ${fmtN(s.sessionRidden)} m`,
    `# states ${STATES.map((k) => `${k}=${s.states[k]}s`).join(' ')}`,
    `# immobilization ${im.episodes} episodes (${im.contactEpisodes} by contact) · ${im.seconds}s total · longest ${im.longest}s · ${im.recovered} recovered · confined while travelling ${s.confinedSeconds}s`,
    ...(im.list || []).map((e) => `# episode t=${e.start} ${e.duration}s ${e.contact ? 'contact' : 'no-contact'} ${e.recovered ? 'recovered' : 'open'} ${JSON.stringify(e.states)}`),
    ...s.surfaces.map((x, i) => `# surface ${i}=${x.id} (${x.name})`),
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
  const one = (r) => ({ ...r.summary, units: UNITS, states: { legend: STATES, seconds: r.summary.states }, columns: Object.fromEntries(FIELDS.map((f) => [f, Array.from(r.columns[f], (v) => (Number.isFinite(v) ? +v.toFixed(6) : null))])) });
  return JSON.stringify({ format: 'mapo-dofu/hoverbone-afterburn-telemetry', version: 1, rides: recs.map(one) });
}
