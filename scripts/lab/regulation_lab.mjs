/* HOVER BONE / CYBERNETIC REGULATION — offline laboratory.
 *
 *   node scripts/lab/regulation_lab.mjs <experiment> [out.json]
 *   experiments: proprioception | counterfactual | regulators | population | all
 *
 * Evidence class of every output: reconstructed (seeds from physical traces re-entered into the
 * exact solver) or synthetic (population). Nothing here is native-runtime or physical evidence.
 * No runtime file is modified; regulators B and C act only on the reconstructed operator command
 * (reference), never on the solver, and never command flight the operator did not command.
 */
import fs from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import * as L from "./regulation_core.mjs";
const { add, sub, mul, dot, len, unit, cross, plane, tangent, rotate, angle, signedAngle, STEP } = L;

const SPEED = 0.18 * 0.65; // operator's recorded drive (push .65), atlas units / s
const ESCAPE = 0.012; // net escape threshold already used by the ledger and prior studies
const RECAPTURE_R = 0.006; // return within this distance of an earlier obstructed configuration
const LODGING = [0.010127772, 3.042046932, -0.536399347]; // recurring lodging centre, trace 0dea18c7
const H = 0.011;
const deg = (r) => (r * 180) / Math.PI;
const rad = (d) => (d * Math.PI) / 180;
const q = (xs, p) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))];
};
const dist = (xs) => (xs.length ? { n: xs.length, min: q(xs, 0), p10: q(xs, 0.1), p50: q(xs, 0.5), p90: q(xs, 0.9), max: q(xs, 1), mean: xs.reduce((a, b) => a + b, 0) / xs.length } : { n: 0 });
const round = (x, k = 6) => (typeof x === "number" ? +x.toFixed(k) : x);
let rngState = 0x9e3779b9;
const rng = () => {
  rngState ^= rngState << 13;
  rngState >>>= 0;
  rngState ^= rngState >>> 17;
  rngState ^= rngState << 5;
  rngState >>>= 0;
  return rngState / 4294967296;
};

const seeds = L.loadSeeds().seeds;
const domains = new Map();
function domainFor(seed) {
  if (!domains.has(seed.id)) domains.set(seed.id, L.localDomain(seed.seed.p));
  return domains.get(seed.id);
}
const visualOf = (st, v = [0, 0, 0]) => ({ p: st.p, n: st.n, f: st.f, frame: st.f, v, ground: true, glide: false, contactNormal: st.n });

// ---------------------------------------------------------------- closed-loop observed run
// Runs the exact solver on an input function and records the proprioceptive stream per fixed step.
function observedRun(seed, inputAt, { steps = seed.steps, directional = false, record = true, onSim = null } = {}) {
  const audit = L.reasonAudit();
  const { sim, origin } = L.seededSim(L.Solver, seed, { contactAudit: audit, directional });
  onSim?.(sim);
  const kin = L.newKinetic();
  const poses = [{ step: 0, pose: L.articulate(kin, sim.visual()), ground: true }];
  const rows = [];
  let prev = origin.slice(),
    solverMs = 0;
  for (let step = 1; step <= steps; step++) {
    const i = inputAt(step, sim.s);
    const was = sim.s.ground,
      t = performance.now();
    sim.advance(STEP, i);
    solverMs += performance.now() - t;
    const s = sim.s,
      n = sim.report().contactNormal,
      dp = sub(s.p, prev),
      aimW = i.recoveryProbe?.aim || i.mono?.world || s.syncAim || s.f,
      aimT = tangent(n, aimW),
      wanted = 0.18 * Math.max(0, Math.min(1, i.push || 0)) * (1 - Math.max(0, Math.min(1, i.brake || 0)));
    poses.push({ step, pose: L.articulate(kin, sim.visual()), ground: s.ground });
    if (record)
      rows.push({
        step,
        p: s.p.slice(),
        n: n.slice(),
        f: s.f.slice(),
        v: s.v.slice(),
        ground: s.ground,
        wasGround: was,
        blocked: !!s.edgeBlocked,
        adm: s.__adm,
        reasons: audit.take(),
        push: i.push || 0,
        lift: i.propulsion?.lift || 0,
        aim: aimT,
        syncAim: s.syncAim ? s.syncAim.slice() : null,
        requested: wanted * STEP,
        along: dot(plane(dp, n), aimT),
        moved: len(dp),
        heading: s.f.slice(),
        landings: s.landings,
        flights: s.explicitFlights,
        probe: !was && s.ground ? (s.probeCandidates || []).map((c) => ({ id: c.id, q: c.q, gap: c.gap })) : undefined,
      });
    prev = s.p.slice();
  }
  return { sim, origin, poses, rows, solverMs };
}

// Metrics shared by every arm, computed from the observed stream alone.
function metrics(run, seed, extra = {}) {
  const rows = run.rows,
    driven = rows.filter((r) => r.wasGround && r.ground && r.push > 0.12),
    blockedDriven = driven.filter((r) => r.blocked),
    requested = driven.reduce((a, r) => a + r.requested, 0),
    along = driven.reduce((a, r) => a + r.along, 0),
    moving = rows.filter((r) => r.ground && r.moved > 1e-6),
    deviations = moving.filter((r) => r.push > 0.12).map((r) => deg(angle(plane(sub(r.p, rows[r.step - 2]?.p || run.origin), r.n), r.aim))),
    branches = {};
  for (const r of rows) if (r.wasGround && r.ground) branches[r.adm] = (branches[r.adm] || 0) + 1;
  const interventions = rows
    .filter((r) => r.adm?.startsWith("redirect") || r.adm?.startsWith("short"))
    .map((r) => (r.adm.startsWith("redirect") ? Math.abs(+r.adm.split(":")[1]) / 1.05 : 1 - +r.adm.split(":")[1]));
  // Recovery: first grounded, unblocked step at net >= ESCAPE from the seed.
  let escape = null;
  for (const r of rows)
    if (r.ground && !r.blocked && len(sub(r.p, run.origin)) >= ESCAPE) {
      escape = r.step;
      break;
    }
  // Recapture: after escape (or after any landing), a grounded blocked state within RECAPTURE_R
  // of an earlier obstructed configuration (the seed, the lodging centre, or an earlier block).
  // Recapture recurrence counts distinct blocked EPISODES (onsets) that begin within RECAPTURE_R of an
  // obstructed configuration from an EARLIER episode (or the seed / lodging centre). Continuous
  // blocking in one place is one episode, not many.
  const prior = [run.origin.slice(), LODGING],
    current = [];
  let recaptures = 0,
    onsets = 0,
    lastLandingStep = null,
    flightRecapture = [],
    inEpisode = false;
  for (const r of rows) {
    const blockedNow = r.ground && r.blocked;
    if (blockedNow && !inEpisode) {
      onsets++;
      if (prior.some((o) => len(sub(r.p, o)) <= RECAPTURE_R)) recaptures++;
      inEpisode = true;
    }
    if (blockedNow) current.push(r.p);
    if (!blockedNow && inEpisode) {
      prior.push(...current.splice(0));
      inEpisode = false;
    }
    if (r.ground && !r.wasGround) {
      lastLandingStep = r.step;
      const launchRow = [...rows].reverse().find((x) => x.step < r.step && x.wasGround && !x.ground);
      const launchP = launchRow ? rows[launchRow.step - 2]?.p || run.origin : run.origin;
      flightRecapture.push({ landStep: r.step, netFromLaunch: len(sub(r.p, launchP)), netFromSeed: len(sub(r.p, run.origin)), nearLodging: len(sub(r.p, LODGING)) <= 0.015 });
    }
  }
  const headingRates = [];
  for (let k = 1; k < rows.length; k++) if (rows[k].ground && rows[k - 1].ground) headingRates.push(angle(rows[k].heading, rows[k - 1].heading) / STEP);
  let switches = 0;
  for (let k = 1; k < rows.length; k++) if (rows[k].adm && rows[k - 1].adm && rows[k].adm.split(":")[0] !== rows[k - 1].adm.split(":")[0]) switches++;
  return {
    steps: rows.length,
    driven: driven.length,
    drivenBlocked: blockedDriven.length,
    drivenBlockedFraction: driven.length ? blockedDriven.length / driven.length : null,
    intentionRealization: requested > 0 ? along / requested : null,
    deviationDeg: dist(deviations),
    branches,
    solverInterventionShare: driven.length ? interventions.length / driven.length : null,
    solverInterventionMagnitude: dist(interventions),
    escapeStep: escape,
    escapeSeconds: escape === null ? null : escape * STEP,
    finalNet: len(sub(rows.at(-1).p, run.origin)),
    travel: rows.reduce((a, r) => a + r.moved, 0),
    postEscapeTravel: escape === null ? 0 : rows.filter((r) => r.step > escape).reduce((a, r) => a + r.moved, 0),
    recaptureRecurrence: recaptures,
    blockedEpisodes: onsets,
    flights: rows.at(-1).flights,
    landings: rows.at(-1).landings,
    flightRecapture,
    headingRateP95: q(headingRates, 0.95),
    branchSwitches: switches,
    solverMsPerStep: run.solverMs / rows.length,
    ...extra,
  };
}

function geometryOf(domain, run, { census = true } = {}) {
  const cert = L.certify(domain, run.poses);
  let tally = null;
  if (census) {
    tally = { "certified-clear": 0, "conservative-refusal": 0, "confirmed-intersection": 0, ambiguous: 0, "outside-domain": 0 };
    const blockedStates = { "certified-clear": 0, "conservative-refusal": 0, "confirmed-intersection": 0, ambiguous: 0, "outside-domain": 0 };
    for (const p of run.poses) {
      const c = L.classifyPose(domain, p.pose);
      tally[c.geometry]++;
      const r = run.rows[p.step - 1];
      if (r && r.ground && r.blocked) blockedStates[c.geometry]++;
    }
    tally = { allPoses: tally, blockedPoses: blockedStates };
  }
  return { certifiedPrefixSteps: cert.prefix, poses: cert.total, complete: cert.complete, stop: cert.stop, census: tally };
}

// ---------------------------------------------------------------- kinematic candidates
// A candidate is a surface-following motion of the same vehicle under the solver's own support
// predicates (exact rays, gap, normal, forward progress, offset) WITHOUT the intent predicate, so
// it describes what the support physics affords, not what the current request asks for.
function seedState(seed) {
  const { sim, hit } = L.seededSim(L.Solver, seed);
  const n = unit(sim.report().contactNormal);
  return { p: sim.s.p.slice(), n, f: tangent(n, sim.s.f), id: sim.s.id, aim: tangent(n, seed.seed.aim), hit };
}
function supportStep(st, dir, d, intent) {
  // Geometric support: the solver's own seven-ray contact with NO travel predicates (no forward,
  // intent or offset-distance limits): a surface within reach exists, faces the vehicle, and the
  // reseated reference point still makes progress along the heading.
  const a1 = L.reasonAudit();
  a1.begin();
  const sup = L.Solver.contact(L.world, add(st.p, mul(dir, d)), st.n, dir, st.id, null, a1);
  a1.end();
  const progress = sup ? dot(sub(sup.q, st.p), dir) : 0;
  const ok = sup && progress > 0;
  // The shipped controller's predicates for the same displacement: if the rider asked for this
  // heading (desired = heading) and under the rider's current intent (desired = intent).
  const admits = (desired) => {
    const a = L.reasonAudit();
    a.begin();
    const h = L.Solver.contact(L.world, add(st.p, mul(dir, d)), st.n, dir, st.id, { old: st.p, dir, length: d, desired }, a);
    a.end();
    const q = h && len(sub(h.q, st.p)) <= Math.max(d * 2.7, 0.0018) && dot(sub(h.point, sub(st.p, mul(st.n, H))), desired) > d * 0.12;
    return { ok: !!q, reasons: a.take() };
  };
  const asked = admits(dir),
    current = admits(intent);
  return { sup: ok ? sup : null, jump: sup ? len(sub(sup.q, st.p)) / d : null, supportReasons: ok ? {} : sup ? { "no-progress": 1 } : a1.take(), admittedIfAsked: asked.ok, askedReasons: asked.reasons, admittedUnderIntent: current.ok, admissionReasons: current.reasons };
}
// Certification that also reports exit from an invalid start: if the first pose is not certified,
// find the first certified pose, check containment there and certify the suffix. The exit interval
// itself is never certified.
function certifyWithExit(domain, poses) {
  const cert = L.certify(domain, poses);
  if (cert.prefix > 0 || !poses.length) return { ...cert, exit: null };
  let e = -1;
  for (let k = 1; k < poses.length; k++)
    if (domain.check(poses[k].pose, 16).clear) {
      e = k;
      break;
    }
  if (e < 0) return { ...cert, exit: { reached: false } };
  const suffix = L.certify(domain, poses.slice(e));
  return { ...cert, exit: { reached: true, index: e, step: poses[e].step, suffixPrefix: suffix.prefix, suffixComplete: suffix.complete, suffixStop: suffix.stop } };
}
// Candidate motion primitive: a line (or arc) in the start tangent plane at the rider's speed,
// projected onto bone along the start normal; the vehicle hovers at H over the projected surface
// and its articulated pose follows. Progress in the plane is monotone by construction, so a wall or
// gap appears as a large normal turn or as lost support, never as facet hopping.
function kinematicPath(domain, start, headingAt, steps, { speed = SPEED, intent = start.aim, warm = 12 } = {}) {
  const kin = L.newKinetic(),
    n0 = start.n,
    d = speed * STEP;
  let st = { p: start.p.slice(), n: start.n.slice(), f: start.f.slice(), id: start.id },
    planar = start.p.slice();
  for (let w = 0; w < warm; w++) L.articulate(kin, visualOf(st));
  const poses = [{ step: 0, pose: L.articulate(kin, visualOf(st)), ground: true }],
    states = [st],
    jumps = [],
    turns = [];
  let supportLost = null,
    firstAdmittedIfAsked = null,
    firstAdmittedUnderIntent = null,
    firstReasons = null,
    supportReasons = null,
    controllerRefusals = 0,
    transfers = 0;
  for (let k = 1; k <= steps; k++) {
    const dirPlane = tangent(n0, headingAt(k, st)),
      local = tangent(st.n, dirPlane);
    const ctl = supportStep(st, local, d, tangent(st.n, intent));
    if (k === 1) {
      firstAdmittedIfAsked = ctl.admittedIfAsked;
      firstAdmittedUnderIntent = ctl.admittedUnderIntent;
      firstReasons = ctl.askedReasons;
    }
    planar = add(planar, mul(dirPlane, d));
    const h = L.world.ray(add(planar, mul(n0, 0.03)), mul(n0, -1), 0.08);
    if (!h || dot(h.normal, n0) < 0.06) {
      supportLost = k;
      supportReasons = { [h ? "facing-away" : "no-surface"]: 1 };
      break;
    }
    if (!ctl.admittedIfAsked) controllerRefusals++;
    const n = unit(h.normal),
      q = add(h.point, mul(n, H));
    jumps.push(len(sub(q, st.p)) / d);
    turns.push(deg(angle(n, st.n)));
    if (h.id !== st.id) transfers++;
    st = { p: q, n, f: tangent(n, dirPlane), id: h.id };
    poses.push({ step: k, pose: L.articulate(kin, visualOf(st, mul(st.f, speed))), ground: true });
    states.push(st);
  }
  const cert = certifyWithExit(domain, poses);
  const reached = states[Math.max(0, Math.min(cert.prefix, states.length) - 1)] || states[0];
  let exitNet = null,
    exitSuffixNet = null;
  if (cert.exit?.reached) {
    const a = states[cert.exit.index],
      b = states[Math.min(states.length - 1, cert.exit.index + Math.max(0, cert.exit.suffixPrefix - 1))];
    exitNet = len(sub(a.p, start.p));
    exitSuffixNet = len(sub(b.p, start.p));
  }
  return {
    supportedSteps: states.length - 1,
    supportLost,
    supportReasons,
    transfers,
    firstAdmittedIfAsked,
    firstAdmittedUnderIntent,
    firstControllerReasons: firstReasons,
    controllerWouldRefuseSteps: controllerRefusals,
    maxJumpRatio: jumps.length ? Math.max(...jumps) : null,
    maxNormalTurnDeg: turns.length ? Math.max(...turns) : null,
    reseats: jumps.filter((j) => j > 2.7).length,
    certifiedSteps: Math.max(0, cert.prefix - 1),
    certifiedNet: cert.prefix > 0 ? len(sub(reached.p, start.p)) : 0,
    certifiedAlongAim: cert.prefix > 0 ? dot(plane(sub(reached.p, start.p), start.n), start.aim) : 0,
    complete: cert.complete && supportLost === null,
    stop: cert.stop,
    exit: cert.exit,
    exitNet,
    exitSuffixNet,
    end: reached,
    endNet: len(sub(states.at(-1).p, start.p)),
  };
}
// Feasibility class for a candidate, from what was demonstrated (never from crossing counts).
function feasibility(c, need = ESCAPE) {
  if (c.certifiedNet >= need) return "feasible";
  if (c.exit?.reached) return c.exitSuffixNet >= need && c.exit.suffixPrefix > 1 ? "exit-uncertified-then-feasible" : "unresolved";
  if (c.supportLost !== null && (c.stop === null || c.certifiedSteps + 1 >= c.supportedSteps)) return "infeasible-support";
  if (c.stop?.class === "confirmed-intersection") return "infeasible";
  return "unresolved";
}

// The shipped controller driving a fixed heading from the seed state for the same horizon.
function controllerDrive(seed, D, headingDeg) {
  const st = seedState(seed),
    w = tangent(st.n, rotate(st.aim, st.n, rad(headingDeg)));
  const run = observedRun(
    seed,
    () => ({ stick: [0, 0], push: 0.65, brake: 0, assist: false, boost: 0, propulsion: { lift: 0, descent: 0 }, mono: { steer: 0, reference: "vehicle", flow: true, levitation: true, sync: true, calm: true, screen: true, tangent: true, recoil: true, turn: 0, revision: 600000 + headingDeg, world: w, strength: 1, withdraw: false, attempt: 0 } }),
    { steps: HORIZON },
  );
  const m = metrics(run, seed),
    cert = certifyWithExit(D, run.poses);
  return { net: round(m.finalNet), drivenBlockedFraction: round(m.drivenBlockedFraction, 3), branches: m.branches, certifiedSteps: Math.max(0, cert.prefix - 1), stop: cert.stop?.class ?? null, exit: cert.exit ? { reached: cert.exit.reached, step: cert.exit.step ?? null } : null };
}

// ---------------------------------------------------------------- 1. proprioception at the seeds
function proprioception() {
  const out = [];
  for (const seed of seeds) {
    const D = domainFor(seed),
      st = seedState(seed),
      kin = L.newKinetic();
    for (let w = 0; w < 12; w++) L.articulate(kin, visualOf(st));
    const pose = L.articulate(kin, visualOf(st)),
      g = L.classifyPose(D, pose),
      c = L.containment(pose),
      d = SPEED * STEP,
      req = supportStep(st, st.aim, d, st.aim);
    // Baseline realized stream (A) for requested-vs-realized and recovery history.
    const run = observedRun(seed, (k) => L.operatorInput(seed, k));
    const m = metrics(run, seed);
    out.push({
      seed: seed.id,
      evidenceClass: "reconstructed",
      configuration: { p: st.p.map((x) => round(x)), contactNormal: st.n.map((x) => round(x)), source: st.id, aimVsHeadingDeg: round(deg(angle(st.aim, st.f)), 2) },
      geometry: { ...g, containmentOutside: c.outside, sources: undefined },
      requestedStep: { length: round(d, 7), supported: !!req.sup, admittedUnderIntent: req.admittedUnderIntent, supportRejections: req.supportReasons, admissionRejections: req.admissionReasons },
      runtimeSees: { edgeBlocked: true, reason: null, note: "seeded blocked; the runtime publishes edgeBlocked and cumulative rejection counts only" },
      baselineRun: m,
      cost: { ...D.cost },
    });
    console.log(JSON.stringify({ seed: seed.id, geometry: g.geometry, kinesis: g.kinesis, pairs: g.pairs, supported: !!req.sup, admitted: req.admittedUnderIntent, drivenBlocked: m.drivenBlockedFraction, rho: m.intentionRealization, escape: m.escapeStep }));
  }
  return out;
}

// ---------------------------------------------------------------- 2. counterfactual movement lab
const HEADINGS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 150, -150, 180];
const HORIZON = 60; // 0.5 s at the operator's drive
function onward(D, end, heading) {
  // Onward maneuverability from a candidate end state: certified onward headings (of 5) over 20 steps.
  const start = { ...end, aim: heading };
  let ok = 0;
  const detail = [];
  for (const t of [0, 45, -45, 90, -90]) {
    const h0 = tangent(start.n, heading);
    const c = kinematicPath(D, start, () => rotate(h0, start.n, rad(t)), 20, { intent: heading });
    const pass = c.certifiedNet >= 0.75 * 20 * SPEED * STEP;
    ok += pass ? 1 : 0;
    detail.push({ deg: t, certifiedNet: round(c.certifiedNet), stop: c.stop?.class || (c.supportLost ? "support" : null) });
  }
  return { certified: ok, of: 5, detail };
}
function flightCandidate(seed, D, headingDeg, strength = 1) {
  // Directional escape within existing authority: bounded IMPULSE lift .45 for 60 steps (context
  // release), tangential component bounded by ground drive authority, then grounded drive.
  const st = seedState(seed),
    aim = headingDeg === null ? st.aim : tangent(st.n, rotate(st.aim, st.n, rad(headingDeg)));
  let landed = null;
  const run = observedRun(
    seed,
    (k, s) => {
      if (s.ground && s.landings > 0 && landed === null) landed = k;
      const lifting = k <= 60,
        driving = landed !== null;
      return {
        stick: [0, 0], push: driving ? 0.65 : 0, brake: 0, assist: false, boost: 0,
        propulsion: { lift: lifting ? 0.45 : 0, descent: 0 },
        mono: { steer: 0, reference: "vehicle", flow: true, levitation: true, sync: true, calm: true, screen: true, tangent: true, recoil: true, turn: 0, revision: 300000 + (headingDeg ?? 999), world: aim, strength, withdraw: false, attempt: 0 },
        recoveryProbe: { carve: true, degenerate: false, rise: lifting, aim },
      };
    },
    { steps: 300, directional: headingDeg !== null },
  );
  const m = metrics(run, seed),
    geo = geometryOf(D, run, { census: false }),
    ex = geo.certifiedPrefixSteps === 0 ? certifyWithExit(D, run.poses).exit : null;
  const fr = m.flightRecapture[0] || null;
  const certifiedRows = run.rows.slice(0, Math.max(0, geo.certifiedPrefixSteps - 1));
  const certNet = certifiedRows.length ? len(sub(certifiedRows.at(-1).p, run.origin)) : 0;
  const onwardCertified = landed === null ? 0 : run.rows.filter((r) => r.step >= landed && r.step < geo.certifiedPrefixSteps).reduce((a, r) => a + r.moved, 0);
  return {
    heading: headingDeg === null ? "vertical (shipped IMPULSE)" : headingDeg,
    strength,
    exit: ex ? { reached: ex.reached, step: ex.step ?? null, suffixSteps: ex.suffixPrefix ?? null, suffixStop: ex.suffixStop?.class ?? null } : null,
    launched: m.flights > 0,
    landStep: fr?.landStep ?? null,
    netFromLaunchAtLanding: fr ? round(fr.netFromLaunch) : null,
    recapturedInPlace: fr ? fr.netFromLaunch < ESCAPE : null,
    landsNearLodging: fr?.nearLodging ?? null,
    onwardDrivenBlockedFraction: m.drivenBlockedFraction,
    finalNet: round(m.finalNet),
    certifiedPrefixSteps: geo.certifiedPrefixSteps,
    certifiedNet: round(certNet),
    certifiedOnwardTravel: round(onwardCertified),
    stop: geo.stop,
    class: geo.complete && fr && fr.netFromLaunch >= ESCAPE ? "feasible" : ex?.reached && ex.suffixComplete && fr && fr.netFromLaunch >= ESCAPE ? "exit-uncertified-then-feasible" : geo.complete && fr && fr.netFromLaunch < ESCAPE ? "recaptured" : geo.stop?.class === "confirmed-intersection" ? "infeasible" : "unresolved",
  };
}
function counterfactual() {
  const out = [];
  for (const seed of seeds) {
    const D = domainFor(seed),
      st = seedState(seed),
      t0 = performance.now(),
      cost0 = { ...D.cost };
    // Tangential redirection (incl. reverse) and the reduced-displacement prefix along the intent.
    const redirection = HEADINGS.map((h) => {
      const c = kinematicPath(D, st, () => rotate(st.aim, st.n, rad(h)), HORIZON);
      return { deg: h, class: feasibility(c), ...summarize(c), controller: controllerDrive(seed, D, h) };
    });
    // Curvature: constant yaw rate from the intent.
    const curvature = [1.5, -1.5, 3, -3].map((w) => {
      const c = kinematicPath(D, st, (k) => rotate(st.aim, st.n, w * k * STEP), HORIZON);
      return { yawRate: w, class: feasibility(c), ...summarize(c) };
    });
    // Configuration adjustment: yaw in place over 0.25 s (pivot already exists in the solver).
    const pivot = [15, -15, 30, -30, 45, -45, 90, -90].map((a) => {
      const kin = L.newKinetic(),
        poses = [];
      let s = { ...st };
      for (let w = 0; w < 12; w++) L.articulate(kin, visualOf(s));
      for (let k = 0; k <= 30; k++) {
        s = { ...st, f: tangent(st.n, rotate(st.f, st.n, (rad(a) * k) / 30)) };
        poses.push({ step: k, pose: L.articulate(kin, visualOf(s)) });
      }
      const cert = certifyWithExit(D, poses);
      const endClass = L.classifyPose(D, poses.at(-1).pose);
      const cls = cert.complete ? "feasible" : cert.exit?.reached && cert.exit.suffixComplete ? "exit-uncertified-then-feasible" : cert.stop?.class === "confirmed-intersection" && !cert.exit?.reached ? "infeasible" : cert.stop?.class === "confirmed-intersection" && cert.prefix > 0 ? "infeasible" : "unresolved";
      return { deg: a, certifiedSteps: Math.max(0, cert.prefix - 1), complete: cert.complete, stop: cert.stop, exit: cert.exit ? { reached: cert.exit.reached, step: cert.exit.step ?? null, suffixComplete: cert.exit.suffixComplete ?? null } : null, endGeometry: endClass.geometry, endPairs: endClass.pairs ?? 0, class: cls };
    });
    // Reduced displacement: certified fraction of the intended 0.5 s displacement along the intent.
    const intent0 = redirection.find((r) => r.deg === 0);
    const reduced = { intendedDisplacement: round(HORIZON * SPEED * STEP), certifiedAlongIntent: intent0.certifiedAlongAim, fraction: round(intent0.certifiedAlongAim / (HORIZON * SPEED * STEP), 4) };
    // Alternative supports reachable from the seed by the solver's own probe directions.
    const alternatives = [];
    const r = unit(cross(st.f, st.n)),
      probeDirs = [st.n, unit(add(st.n, mul(st.f, 0.65))), unit(sub(st.n, mul(st.f, 0.65))), unit(add(st.n, mul(r, 0.65))), unit(sub(st.n, mul(r, 0.65))), unit(add(st.n, mul(st.f, 1.6))), unit(sub(st.n, mul(st.f, 1.6)))];
    const seen = new Set();
    const kin0 = L.newKinetic();
    for (let w = 0; w < 12; w++) L.articulate(kin0, visualOf(st));
    const seedPose = L.articulate(kin0, visualOf(st));
    for (const [kind, list, reach] of [["contact-fan", probeDirs.map((d) => mul(d, -1)), 0.046], ["landing-fan", [mul(st.n, -1), unit(add(mul(st.n, -1), mul(st.f, 0.55))), unit(sub(mul(st.n, -1), mul(st.f, 0.55))), unit(add(mul(st.n, -1), mul(r, 0.8))), unit(sub(mul(st.n, -1), mul(r, 0.8)))], 0.38]]) {
      for (const d of list) {
        const origin = kind === "contact-fan" ? add(st.p, mul(mul(d, -1), 0.019)) : st.p,
          h = L.world.ray(origin, d, reach);
        if (!h || dot(h.normal, mul(d, -1)) < 0.06) continue;
        const qp = add(h.point, mul(h.normal, H));
        const key = h.id + ":" + qp.map((x) => Math.round(x / 0.002)).join(",");
        if (seen.has(key) || len(sub(qp, st.p)) < 0.002) continue;
        seen.add(key);
        const s2 = { p: qp, n: unit(h.normal), f: tangent(unit(h.normal), st.f), id: h.id },
          kin = L.newKinetic();
        for (let w = 0; w < 12; w++) L.articulate(kin, visualOf(s2));
        const pose = L.articulate(kin, visualOf(s2)),
          g = L.classifyPose(D, pose),
          sw = g.geometry === "certified-clear" ? D.sweep(seedPose, pose) : null;
        alternatives.push({ kind, sameSource: h.id === st.id, offset: round(len(sub(qp, st.p))), normalTurnDeg: round(deg(angle(h.normal, st.n)), 1), geometry: g.geometry, pairs: g.pairs ?? 0, directTransferSwept: sw ? sw.clear : null });
      }
    }
    // Directional escape within existing authority (flight), and the shipped vertical IMPULSE.
    const flights = [[null, 1], [0, 1], [0, 0.5], [0, 0.25], [45, 1], [-45, 1], [90, 1], [-90, 1], [180, 1]].map(([h, k]) => flightCandidate(seed, D, h, k));
    // Onward maneuverability from the end of every feasible grounded candidate (for regulator C).
    for (const c of [...redirection, ...curvature]) if (c.class === "feasible") c.onward = onward(D, c._end, c._endHeading);
    for (const c of [...redirection, ...curvature]) {
      delete c._end;
      delete c._endHeading;
    }
    const cost = Object.fromEntries(Object.entries(D.cost).map(([k, v]) => [k, round(v - (cost0[k] || 0), 1)]));
    const tally = (xs) => xs.reduce((a, x) => ((a[x.class] = (a[x.class] || 0) + 1), a), {});
    const res = {
      seed: seed.id,
      evidenceClass: "reconstructed",
      seedGeometry: L.classifyPose(D, seedPose).geometry,
      redirection,
      curvature,
      pivot,
      reduced,
      alternatives,
      flights,
      summary: { redirection: tally(redirection), curvature: tally(curvature), pivot: tally(pivot), flights: tally(flights), alternativesClear: alternatives.filter((a) => a.geometry === "certified-clear").length, alternatives: alternatives.length, feasibleHeadingsDeg: redirection.filter((r) => r.class === "feasible").map((r) => r.deg), feasibleUnderCurrentIntent: redirection.filter((r) => r.class === "feasible" && r.firstAdmittedUnderIntent).map((r) => r.deg) },
      cpuSeconds: round((performance.now() - t0) / 1000, 1),
      cost,
    };
    out.push(res);
    console.log(JSON.stringify({ seed: seed.id, seedGeometry: res.seedGeometry, ...res.summary, flights: flights.map((f) => [f.heading, f.strength, f.class, f.netFromLaunchAtLanding, f.stop?.class]), ctrl: res.redirection.map((r) => [r.deg, r.class, r.controller.net, r.controller.drivenBlockedFraction, r.reseats]), s: res.cpuSeconds }));
  }
  return out;
}
function summarize(c) {
  return {
    supportedSteps: c.supportedSteps,
    supportLost: c.supportLost,
    supportRejections: c.supportReasons,
    firstAdmittedIfAsked: c.firstAdmittedIfAsked,
    firstAdmittedUnderIntent: c.firstAdmittedUnderIntent,
    firstControllerReasons: c.firstControllerReasons,
    controllerWouldRefuseSteps: c.controllerWouldRefuseSteps,
    maxJumpRatio: c.maxJumpRatio === null ? null : round(c.maxJumpRatio, 2),
    maxNormalTurnDeg: c.maxNormalTurnDeg === null ? null : round(c.maxNormalTurnDeg, 1),
    reseats: c.reseats,
    exit: c.exit ? { reached: c.exit.reached, step: c.exit.step ?? null, suffixSteps: c.exit.suffixPrefix ?? null, suffixStop: c.exit.suffixStop?.class ?? null, exitNet: round(c.exitNet), suffixNet: round(c.exitSuffixNet) } : null,
    certifiedSteps: c.certifiedSteps,
    certifiedNet: round(c.certifiedNet),
    certifiedAlongAim: round(c.certifiedAlongAim),
    transfers: c.transfers,
    stop: c.stop ? { reason: c.stop.reason, class: c.stop.class, pairs: c.stop.pairs ?? null, step: c.stop.step } : null,
    _end: c.end,
    _endHeading: c.end.f,
  };
}

// ---------------------------------------------------------------- 3. comparative regulators
// A: operator command as reconstructed. B: intention-preserving reference governor (never changes
// the aim; holds drive at the certified boundary; in operator-commanded lift, keeps the aim as the
// bounded tangential component). C: maneuverability-predictive governor (may rotate the reference
// aim by at most 60 degrees, the existing redirect bound, toward the candidate with the best
// certified progress x onward maneuverability; in operator-commanded lift, may choose among
// lift headings within +-45 degrees). Neither B nor C starts flight, adds lift or adds duration.
function governedInput(seed, policy, D, ctx) {
  const memo = new Map();
  const evalPath = (st, dirH, steps, intent) => {
    const key = [...st.p, ...st.n, ...dirH].map((x) => x.toFixed(9)).join(",") + st.id + steps;
    if (!memo.has(key)) {
      const t = performance.now();
      memo.set(key, kinematicPath(D, { ...st, aim: dirH }, () => dirH, steps, { intent, warm: 6 }));
      ctx.freshMs = (ctx.freshMs || 0) + performance.now() - t;
    }
    return memo.get(key);
  };
  const memoOnward = new Map();
  const evalOnward = (end, dirH) => {
    const key = [...end.p, ...dirH].map((x) => x.toFixed(9)).join(",");
    if (!memoOnward.has(key)) {
      const t = performance.now();
      memoOnward.set(key, onward(D, end, dirH));
      ctx.freshMs = (ctx.freshMs || 0) + performance.now() - t;
    }
    return memoOnward.get(key);
  };
  return (k, s) => {
    const base = L.operatorInput(seed, k);
    if (policy === "A") return base;
    const lifting = (base.propulsion?.lift || 0) > 0.07;
    const operatorAim = base.mono.world ? base.mono.world : s.syncAim || s.f;
    if (lifting && seed.kind === "impulse-cycle") {
      // Operator commanded IMPULSE. Neither governor adds lift, duration or flight; they only set
      // the bounded tangential component. B: largest certified scale of the operator's own aim
      // (1, .5, .25, else vertical). C: best certified option among vertical and aim +-45 deg.
      if (ctx.flight === undefined) {
        const t = performance.now();
        ctx.flight = policy === "B" ? ctx.chooseB() : ctx.chooseC();
        ctx.decisionMs.push(performance.now() - t);
      }
      const f = ctx.flight;
      if (f.vertical) return { ...base, recoveryProbe: { ...base.recoveryProbe, rise: false } };
      if (f.heading === 0 && f.strength === 1) return base; // identical to directional-recapture mode B
      const nrm = unit(ctx.contactNormal()),
        aim = tangent(nrm, rotate(tangent(nrm, operatorAim), nrm, rad(f.heading)));
      return { ...base, mono: { ...base.mono, strength: (base.mono.strength || 0) * f.strength }, recoveryProbe: { ...base.recoveryProbe, aim } };
    }
    if (!s.ground || (base.push || 0) <= 0.12) return ctx.override ? { ...base, mono: { ...base.mono, world: ctx.override, revision: ctx.rev } } : base;
    // Decision at 10 Hz on the grounded, driven stream.
    if (k % 12 === 1 || ctx.next === undefined) {
      ctx.freshMs = 0;
      const t = performance.now(),
        st = { p: s.p.slice(), n: unit(ctx.contactNormal()), f: s.f.slice(), id: s.id };
      st.aim = tangent(st.n, ctx.override && policy === "C" ? ctx.override : operatorAim);
      const opAim = tangent(st.n, operatorAim);
      if (policy === "B") {
        const c = evalPath(st, opAim, 24, opAim);
        ctx.hold = c.certifiedAlongAim < 2 * SPEED * STEP;
        ctx.next = true;
      } else {
        const c0 = evalPath(st, opAim, 24, opAim);
        if (c0.certifiedAlongAim >= 0.75 * 24 * SPEED * STEP) {
          ctx.override = null;
          ctx.hold = false;
        } else {
          let best = null;
          for (const h of [15, -15, 30, -30, 45, -45, 60, -60]) {
            const dirH = tangent(st.n, rotate(opAim, st.n, rad(h))),
              c = evalPath(st, dirH, 24, dirH);
            if (c.certifiedNet < 0.5 * 24 * SPEED * STEP) continue;
            const o = evalOnward(c.end, dirH),
              J = Math.cos(rad(h)) * Math.min(1, c.certifiedNet / (24 * SPEED * STEP)) * (0.5 + 0.5 * (o.certified / 5));
            if (!best || J > best.J) best = { J, h, dirH };
          }
          if (best) {
            ctx.override = best.dirH;
            ctx.rev = 500000 + k;
            ctx.hold = false;
            ctx.overrides.push({ step: k, deg: best.h });
          } else {
            ctx.override = null;
            ctx.hold = true; // nothing certified within the bound: hold, keep resistance
          }
        }
        ctx.next = true;
      }
      ctx.decisionMs.push(performance.now() - t);
      if (ctx.freshMs > 0) ctx.freshDecisionMs.push(ctx.freshMs);
    }
    let out = base;
    if (ctx.hold) out = { ...out, push: 0 };
    if (policy === "C" && ctx.override) out = { ...out, mono: { ...out.mono, world: ctx.override, revision: ctx.rev, handle: undefined } };
    return out;
  };
}
function regulators(counterfactuals) {
  const out = [];
  const preserved = JSON.parse(gunzipSync(fs.readFileSync("docs/evidence/directional-recapture/local-reproduction-report.json.gz")));
  const continuity = [];
  const only = process.env.LAB_SEED;
  for (const seed of seeds.filter((x) => x.kind === "impulse-cycle" && (!only || x.id.startsWith(only))))
    for (const mode of ["A", "B"]) {
      const run = observedRun(seed, (k) => L.operatorInput(seed, k), { directional: mode === "B" });
      const ref = preserved.results.find((r) => r.start === seed.start && r.mode === mode);
      continuity.push({ seed: seed.id, mode, identical: !!ref && ref.rows.length === run.rows.length && ref.rows.every((r, i) => r.p.every((x, k) => Object.is(x, run.rows[i].p[k])) && r.blocked === run.rows[i].blocked) });
    }
  console.log("continuity", JSON.stringify(continuity));
  out.continuity = continuity;
  for (const seed of seeds.filter((x) => !only || x.id.startsWith(only))) {
    const D = domainFor(seed),
      cf = counterfactuals?.find((c) => c.seed === seed.id);
    for (const policy of ["A", "B", "C"]) {
      const flights = cf?.flights || [];
      const rank = { feasible: 3, "exit-uncertified-then-feasible": 2, recaptured: 1, unresolved: 0.5, infeasible: 0 };
      const ctx = {
        decisionMs: [],
        freshDecisionMs: [],
        overrides: [],
        chooseB: () => {
          for (const k of [1, 0.5, 0.25]) {
            const f = flights.find((x) => x.heading === 0 && x.strength === k);
            if (f && (f.class === "feasible" || f.class === "recaptured")) return { heading: 0, strength: k, basis: f.class };
          }
          return { vertical: true, basis: "no certified scale of the operator aim" };
        },
        chooseC: () => {
          const opts = flights.filter((x) => (x.heading === "vertical (shipped IMPULSE)" || [0, 45, -45].includes(x.heading)) && x.strength === 1);
          const score = (f) => rank[f.class] * 10 + (f.certifiedOnwardTravel || 0) * 100 + (typeof f.heading === "number" ? Math.cos(rad(f.heading)) : 0.5) * 0.01;
          const best = opts.sort((a, b) => score(b) - score(a))[0];
          return !best || typeof best.heading !== "number" ? { vertical: true, basis: best?.class || "none" } : { heading: best.heading, strength: 1, basis: best.class };
        },
      };
      let simRef = null;
      ctx.contactNormal = () => simRef.report().contactNormal;
      const inputAt = governedInput(seed, policy, D, ctx);
      const run = observedRun(seed, (k, s) => inputAt(k, s), { directional: policy !== "A" && seed.kind === "impulse-cycle", steps: seed.steps, record: true, onSim: (sim) => (simRef = sim) });
      out.push({ seed: seed.id, policy, evidenceClass: "reconstructed", metrics: metrics(run, seed), geometry: geometryOf(D, run), exit: certifyWithExit(D, run.poses).exit, decisions: ctx.decisionMs.length, decisionMs: dist(ctx.decisionMs), freshDecisionMs: dist(ctx.freshDecisionMs), track: run.rows.map((r) => [r.step, ...r.p.map((x) => round(x, 7)), r.ground ? 1 : 0, r.blocked ? 1 : 0, round(r.push, 3), r.adm]), overrides: ctx.overrides, flight: ctx.flight ?? null });
      const o = out.at(-1);
      fs.writeFileSync(outPath + ".partial", JSON.stringify({ continuity, arms: [...out] }));
      console.log(JSON.stringify({ seed: seed.id, policy, rho: o.metrics.intentionRealization, blocked: o.metrics.drivenBlockedFraction, escape: o.metrics.escapeStep, net: round(o.metrics.finalNet), recap: o.metrics.recaptureRecurrence, episodes: o.metrics.blockedEpisodes, flight: o.metrics.flightRecapture, choice: o.flight, prefix: o.geometry.certifiedPrefixSteps, stop: o.geometry.stop?.class, census: o.geometry.census?.allPoses, decP90: o.decisionMs.p90, freshP90: o.freshDecisionMs.p90, overrides: o.overrides.length }));
    }
  }
  return out;
}

// ---------------------------------------------------------------- 4. synthetic population (baseline distributions)
function population({ perSeed = 48, steps = 240, fan = 2 } = {}) {
  const out = { evidenceClass: "synthetic", perSeed, steps, runs: [] };
  const only = process.env.LAB_SEED;
  for (const seed of seeds.filter((x) => !only || x.id.startsWith(only))) {
    const D = domainFor(seed),
      st0 = seedState(seed),
      e1 = tangent(st0.n, st0.f),
      e2 = unit(cross(st0.n, e1));
    for (let j = 0; j < perSeed; j++) {
      const r0 = 0.12 * Math.sqrt(rng()),
        a0 = 2 * Math.PI * rng(),
        offset = add(mul(e1, r0 * Math.cos(a0)), mul(e2, r0 * Math.sin(a0))),
        hit = L.world.ray(add(add(st0.p, offset), mul(st0.n, 0.05)), mul(st0.n, -1), 0.12);
      if (!hit) {
        out.runs.push({ seed: seed.id, j, spawn: "no-surface" });
        continue;
      }
      const n = unit(hit.normal),
        heading = tangent(n, rotate(tangent(n, e1), n, 2 * Math.PI * rng())),
        aim = heading;
      const audit = L.reasonAudit();
      const sim = L.Solver.create(L.world, { ...hit, forward: heading }, { intention: true, contactAudit: audit });
      const kin = L.newKinetic(),
        origin = sim.s.p.slice();
      for (let w = 0; w < 6; w++) L.articulate(kin, sim.visual());
      const rows = [],
        poses = [{ step: 0, pose: L.articulate(kin, sim.visual()) }];
      let prev = origin.slice(),
        ms = 0;
      for (let k = 1; k <= steps; k++) {
        const i = { stick: [0, 0], push: 0.65, brake: 0, assist: false, boost: 0, propulsion: { lift: 0, descent: 0 }, mono: { steer: 0, reference: "vehicle", flow: true, levitation: true, sync: true, calm: true, screen: true, tangent: true, recoil: true, turn: 0, revision: 1, world: aim, strength: 1, withdraw: false, attempt: 0 } };
        const t = performance.now();
        sim.advance(STEP, i);
        ms += performance.now() - t;
        const s = sim.s,
          cn = unit(sim.report().contactNormal),
          dp = sub(s.p, prev);
        rows.push({ k, id: s.id, p: s.p.slice(), n: cn, blocked: !!s.edgeBlocked, ground: s.ground, adm: s.__adm, reasons: audit.take(), along: dot(plane(dp, cn), tangent(cn, aim)), moved: len(dp), f: s.f.slice() });
        poses.push({ step: k, pose: L.articulate(kin, sim.visual()) });
        prev = s.p.slice();
      }
      // Geometry census every 6 steps + every block onset; counterfactual fan at the first onsets.
      const census = [],
        onsets = [];
      for (let k = 0; k <= steps; k += 6) census.push({ k, blocked: k > 0 && rows[k - 1].blocked, ...pick(L.classifyPose(D, poses[k].pose)) });
      for (let k = 1; k < rows.length; k++)
        if (rows[k].blocked && !rows[k - 1].blocked && rows[k].ground) {
          const g = L.classifyPose(D, poses[k + 1].pose);
          const rec = { k: k + 1, geometry: g.geometry, pairs: g.pairs ?? 0, reasons: rows[k].reasons };
          if (onsets.length < fan) {
            const st = { p: rows[k].p, n: rows[k].n, f: tangent(rows[k].n, rows[k].f), id: rows[k].id, aim: tangent(rows[k].n, aim) };
            const avail = [];
            for (const h of [0, 30, -30, 60, -60, 90, -90, 180]) {
              const c = kinematicPath(D, st, () => rotate(tangent(st.n, aim), st.n, rad(h)), 20, { intent: aim, warm: 6 });
              avail.push({ deg: h, certified: c.certifiedNet >= 0.75 * 20 * SPEED * STEP, admittedUnderIntent: c.firstAdmittedUnderIntent, stop: c.stop?.class || (c.supportLost ? "support" : null) });
            }
            rec.available = avail;
          }
          onsets.push(rec);
        }
      const driven = rows.filter((r) => r.ground),
        blk = driven.filter((r) => r.blocked);
      let run = 0;
      const runs = [];
      for (const r of rows) {
        if (r.blocked) run++;
        else if (run) {
          runs.push(run);
          run = 0;
        }
      }
      if (run) runs.push(run);
      const branches = {};
      for (const r of driven) branches[r.adm] = (branches[r.adm] || 0) + 1;
      const reasons = {};
      for (const r of blk) for (const [k2, v] of Object.entries(r.reasons)) reasons[k2] = (reasons[k2] || 0) + v;
      out.runs.push({
        seed: seed.id,
        j,
        drivenBlockedFraction: blk.length / Math.max(1, driven.length),
        realization: driven.reduce((a, r) => a + r.along, 0) / (driven.length * SPEED * STEP),
        net: len(sub(rows.at(-1).p, origin)),
        blockRunsSteps: runs,
        branches,
        blockedReasons: reasons,
        census,
        onsets,
        solverMsPerStep: ms / steps,
      });
    }
    console.log(JSON.stringify({ seed: seed.id, runs: out.runs.filter((r) => r.seed === seed.id).length, cost: D.cost }));
    out.cost = { ...(out.cost || {}), [seed.id]: { ...D.cost } };
    domains.delete(seed.id);
  }
  return out;
}
const pick = (g) => ({ geometry: g.geometry, pairs: g.pairs ?? 0 });

// ---------------------------------------------------------------- main
const which = process.argv[2] || "all",
  outPath = process.argv[3] || `regulation-lab-${which}.json`;
const report = { schema: 1, provenance: L.PROVENANCE, node: process.version, started: new Date().toISOString(), constants: { SPEED, ESCAPE, RECAPTURE_R, HORIZON, LODGING } };
const save = () => {
  fs.writeFileSync(outPath, JSON.stringify(report));
  fs.writeFileSync(outPath + ".gz", gzipSync(JSON.stringify(report)));
};
if (which === "proprioception" || which === "all") {
  report.proprioception = proprioception();
  save();
}
if (which === "counterfactual" || which === "all" || which === "regulators") {
  if (which !== "regulators" || !fs.existsSync("regulation-lab-counterfactual.json")) {
    report.counterfactual = counterfactual();
    save();
  } else report.counterfactual = JSON.parse(fs.readFileSync("regulation-lab-counterfactual.json", "utf8")).counterfactual;
}
if (which === "regulators" || which === "all") {
  const r = regulators(report.counterfactual);
  report.regulators = { continuity: r.continuity, arms: [...r] };
  save();
}
if (which === "population" || which === "all") {
  report.population = population();
  save();
}
report.finished = new Date().toISOString();
save();
console.log("done", outPath);
