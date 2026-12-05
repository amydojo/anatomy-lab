// Sustained CPU profile of the ATLAS ride loop (Node): physics, recording, trails, camera, diagnostics,
// heap and a fixed metronome, per minute over a long ride. The rider keeps riding (scripted steering
// rider) and respawns after 2 s wedged, as a person would. Renderer is a counting stand-in.
import { envNode } from './evidence.mjs';
import { loadTerritory, at } from './territory.mjs';
import { namedSpawns, survey } from './terrain-intel.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';
import { steeringRider } from '../reincarnation/evidence.mjs';
import { createAtlasRecorder, SPACING, BREAK } from './spatial.mjs';
import { createTrailLayer } from './drawing.mjs';
import { createContinuity } from './continuity.mjs';
import { createWedgeWatch } from './wedge.mjs';
import { metronome } from './perf.mjs';
import { advanceSpin } from '../hoverbone-afterburn/afterburn-pose.mjs';
const MIN = Number(process.argv[2] || 10), scale = Number(process.argv[3] || 3), seed = Number(process.argv[4] || 11);
const T = at(await loadTerritory('cranium', envNode()), scale), spawns = namedSpawns(T, survey(T, 160)), sp = spawns.find((x) => x.name === 'VERTEX') || spawns[0];
let r, rig, cont, wedge;
const cam = { width: 390, height: 844, frameSpan: 3.25 }, input = { anchor: 'contact', contactTracking: 'optical', lookahead: true };
let chunkLive = 0, chunkMade = 0, chunkBytes = 0;
const fake = { trailPage: (cap) => { chunkLive++; chunkMade++; return { vao: {}, capacity: cap, write(o, P) { chunkBytes += P.byteLength * 2; }, dispose() { chunkLive--; } }; } };
const layers = [createTrailLayer(fake, { color: [1, 0, 0] }), createTrailLayer(fake, { color: [0, 0, 1] })];
const state = [{ last: null, seg: 0 }, { last: null, seg: 0 }];
const feed = (k) => r.regions().forEach((g, i) => { const s = state[i]; if (!g.supported) { if (s.last) { s.last = null; s.seg++; } return; } if (s.last) { const d = Math.hypot(g.point[0] - s.last[0], g.point[1] - s.last[1], g.point[2] - s.last[2]); if (d > BREAK * SPACING) s.seg++; else if (d < SPACING) return; } layers[i].add(g.point, g.normal, k * STEP, s.seg); s.last = g.point; });
const RR = createAtlasRecorder({ getConfig: () => ({ dt: STEP, spawn: { name: sp.name } }), getTerritory: () => T, deferCheckpoints: true, onCheckpoint: (rec) => { const t0 = performance.now(); structuredClone(rec); W.ckpt += performance.now() - t0; W.ckptN++; }, onEnd: (x) => { globalThis.__END = x; } });
const spawn = () => { r = createRider({ world: T.world, surface: T.surface, spawn: sp.spawn }); rig = globalThis.BodyMarrowSurface.rig(r.visual(), T.world); rig.setMode('STEADY'); cont = createContinuity(T.world); wedge = createWedgeWatch(); };
spawn();
const steer = steeringRider(seed), spin = [0, 0];
const W0 = () => ({ frames: 0, steps: 0, phys: 0, tick: 0, feed: 0, items: 0, camera: 0, diag: 0, ckpt: 0, ckptN: 0, metro: [], ridden0: r.stats.ridden, draws: 0, respawns: 0, tickMax: 0, ckW: 0, ckAll: 0, ckK: 0 });
let W = W0(), k = 0, respawns = 0, riddenTotal = 0, simT = 0;
console.log('min  phys µs/step  tick µs/step  trailFeed µs/step  trailItems µs/frame  draws/frame  camera µs/frame  diag µs/frame  checkpoint ms  heap MB  chunks live/made  metronome ms  ridden m/min  respawns  worst tick ms · checkpoints · worst ckpt ms · ckpt ms/s');
const t00 = performance.now();
for (let f = 0; f < MIN * 3600; f++) {
  simT = f / 60;
  for (let j = 0; j < 4; j++, k++) {
    const inp = steer(simT, r.stats.ridden), before = { held: r.stats.held, pinned: r.stats.pinned, rejected: r.stats.rejected };
    let q = performance.now(); r.step(inp, STEP); advanceSpin(spin, r.m, STEP); W.phys += performance.now() - q;
    q = performance.now(); const c0 = W.ckpt; RR.tick(r, inp, { dt: STEP, cam, camMode: 0, spin, body: 'AFTERBURN' }, before); const dq = performance.now() - q; W.tickMax = Math.max(W.tickMax, dq); W.tick += dq - (W.ckpt - c0);
    q = performance.now(); feed(k); W.feed += performance.now() - q;
    W.steps++;
  }
  let q = performance.now(); const items = [...layers[0].items(), ...layers[1].items()]; W.items += performance.now() - q; W.draws += items.length;
  q = performance.now(); const s = r.visual(), rep = rig.step(s, input, 1 / 60, null, cam), bd = r.board();
  cont.apply(cam, rep, s, 1 / 60, [bd.gimbal, ...bd.decks.map((d) => d.pod)]);
  const w = wedge.update(r.stats, s.p, true, 1 / 60); W.camera += performance.now() - q;
  q = performance.now(); RR.camera({ frameMs: 16.7, shot: 'B', camMode: 0, cam, last: cont.last, rigCut: false, cutaway: 0, W: 390, H: 844, points: [bd.gimbal, ...bd.decks.flatMap((d) => [d.hinge, d.pod])], perf: { physMs: 1, quality: 'FULL' } }); RR.frame(16.7, 1, 4, false); W.diag += performance.now() - q; if (RR.checkpointDue) { const q2 = performance.now(); RR.flushCheckpoint(r); const d2 = performance.now() - q2; W.ckW = Math.max(W.ckW, d2); W.ckAll += d2; W.ckK++; }
  if (w && w.wedged) { riddenTotal += r.stats.ridden; spawn(); respawns++; W.respawns++; state.forEach((x) => { x.last = null; x.seg++; }); }
  if (f % 300 === 0) W.metro.push(metronome());
  W.frames++;
  if ((f + 1) % 3600 === 0) {
    const m = (f + 1) / 3600, us = (x, n) => (1000 * x / n).toFixed(0).padStart(6);
    const heap = process.memoryUsage().heapUsed / 1048576, met = W.metro.sort((a, b) => a - b)[Math.floor(W.metro.length / 2)];
    console.log(`${String(m).padStart(3)}  ${us(W.phys, W.steps)}       ${us(W.tick, W.steps)}        ${us(W.feed, W.steps)}           ${us(W.items, W.frames)}           ${(W.draws / W.frames).toFixed(0).padStart(4)}       ${us(W.camera, W.frames)}        ${us(W.diag, W.frames)}       ${(W.ckptN ? W.ckpt / W.ckptN : 0).toFixed(1).padStart(5)}      ${heap.toFixed(0).padStart(4)}     ${String(chunkLive).padStart(4)}/${chunkMade}      ${met.toFixed(2)}        ${(r.stats.ridden - W.ridden0 + (W.respawns ? 0 : 0)).toFixed(0).padStart(4)}       ${W.respawns}       ${W.tickMax.toFixed(1)} · ${W.ckK} · ${W.ckW.toFixed(1)} · ${(W.ckAll / 60).toFixed(2)}`);
    W = W0();
  }
}
console.log(`wall ${((performance.now() - t00) / 1000).toFixed(0)} s · trail points ${layers[0].points + layers[1].points} · stride ${layers[0].stride}/${layers[1].stride} · respawns ${respawns}`);

if (process.env.DUMP) {
  const { createHash } = await import('node:crypto');
  RR.end(r, 'probe'); const rec = globalThis.__END, h = createHash('sha256');
  const walk = (o, k = '') => { if (ArrayBuffer.isView(o)) { h.update(k + ':' + o.constructor.name + ':'); h.update(Buffer.from(o.buffer, o.byteOffset, o.byteLength)); } else if (Array.isArray(o)) o.forEach((v, i) => walk(v, k + '[' + i + ']')); else if (o && typeof o === 'object') for (const key of Object.keys(o).sort()) { if (/startedAt|endedAt|savedAt|id$/.test(key)) continue; walk(o[key], k + '.' + key); } else h.update(k + '=' + JSON.stringify(o) + ';'); };
  walk(rec); console.log('RECORD SHA', h.digest('hex'), 'camera rows', rec.camera.columns.t.length, 'contacts', rec.spatial.contacts.map((c) => c.t.length).join('+'));
}
