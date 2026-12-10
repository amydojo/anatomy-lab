// Isolated CONTINUUM 002 fork of magnet-rider. Ground plant and sampled flight envelope preserved.
// HOVER BONE / REINCARNATION — RIDER 002 on bone.
//
// Mechanical model
// · The RIDER 002 plant (unchanged parameters, Jacobians and actuator) integrates in a
//   chart: the tangent plane at the gimbal's magnetic support, axes E1 and E2 = N × E1.
// · Each caster's magnetic contact region finds its own support on the bone. Its normal
//   sets the plane its directional resistance acts in (surface-plant.mjs).
// · The chart displacement is laid onto the bone through the legacy qualified contact
//   (BodyMarrowSurface.contact). The frame is parallel-transported to the new support
//   normal, and chart velocities are untouched, so speed survives curvature.
// · VECTOR's central gimbal lets each deck pitch and roll at its hinge; its pod hovers on
//   the bone. Deck pitch has no mass or stiffness in the plant, so it adds no energy. It
//   is the kinematic consequence of a hovering pod, not an animation.
// · Whole-body validation runs exact rays against every source triangle: linkage, decks,
//   pods. A move is rejected only if it drives some body point further into bone than it
//   already is. Rejected motion gets a velocity-level contact projection: each blocked
//   point loses its approach velocity through an inelastic impulse in the plant's own
//   generalised coordinates, logged as impact. Positions are rebuilt and the lay retried.
//   If it still cannot resolve, only what is blocked is frozen (gimbal, then the jammed
//   deck) by constraint impulses, so the rider can always pump their way out.
// No gravity, thrust, target velocity, steering assist, RHYTHM or recovery controller.

import { createPlant, resetLedger, contacts, kinetic, elastic, audit, presetParams } from '../caster/plant.mjs';
import { surfaceStep, bodyPointJacobian, blockImpulse, generalizedImpulse } from './surface-plant.mjs';

export const PRESET = 'rider002';
// Atlas units per plant metre: VECTOR's pod centre sits exactly at RIDER 002's caster
// pivot (VECTOR deck root → pod centre 0.0184 au × SKIN; RIDER 002 reach 0.12 m).
// VECTOR is drawn uniformly at SKIN of its native size so the complete RIDER 002 vehicle
// (linkage included, 0.1338 au tip to tip at SKIN = 1) matches VECTOR's accepted 0.0742 au
// footprint, preserving MARROW's accepted vehicle-to-bone ratio and camera framing.
export const SKIN = 0.0742 / 0.1338;
export const SCALE = (0.0184 * SKIN) / 0.12;
export const HOVER = 0.011;            // BodyMarrowSurface hover height (au)
export const STEP = 1 / 240;           // RIDER 002 integration rate
export const VECTOR_DECK = Object.fromEntries(Object.entries({ length: 0.0362, halfWidth: 0.0093, rootZ: 0.0016, podZ: 0.020, underside: 0.0043, podDrop: 0.0057 }).map(([k, v]) => [k, v * SKIN]));
const POD_HOVER = HOVER - VECTOR_DECK.podDrop + 0.0043;   // pod ring hovers like the board origin
const GRAZE = 0.0025;                  // tolerated magnetic skim of a deck underside (au)
const REACH = 0.08;                    // magnetic reach of a support query (au)

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a, f = [0, 1, 0]) => { const l = len(a); return l > 1e-12 ? mul(a, 1 / l) : f.slice(); };
const plane = (a, n) => sub(a, mul(n, dot(a, n)));

export function transport(v, a, b) {
  const axis = cross(a, b), c = Math.max(-1, Math.min(1, dot(a, b))), s = len(axis);
  if (s < 1e-9) return c > 0 ? v.slice() : mul(v, -1);
  const k = mul(axis, 1 / s);
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
}

export function createRider({ world, surface, spawn, params = null }) {
  const m = createPlant(params || presetParams(PRESET));
  resetLedger(m);
  let N = unit(spawn.normal);
  let P = spawn.q ? spawn.q.slice() : add(spawn.point, mul(N, HOVER));
  let E1 = unit(plane(spawn.forward || [0, 0, 1], N));
  let id = spawn.id;
  const stats = { steps: 0, rejected: 0, resolved: 0, pinned: 0, held: 0, edge: 0, wall: 0, depth: 0, impact: 0, ridden: 0, unsupported: 0, transfers: 0, hoverError: 0, hoverSamples: 0 };
  let lastRegions = [], lastBlocked = null, lastBoard = null;
  const liberation={splitAttempts:0,partialCommits:0,pinnedCommits:0,heldTicks:0,consecutiveHeld:0,failures:{edge:0,wall:0,depth:0},last:null};

  const e2Of = (Nn, A) => cross(Nn, A);
  const chartAt = (c, P0, A, Nn) => add(P0, mul(add(mul(A, c[0]), mul(e2Of(Nn, A), c[1])), SCALE));

  // Magnetic support: nearest exact hit beneath a point along −n. The search starts just
  // above the board plane so an overhanging bone (the patella over the distal femur) is
  // never mistaken for the ground beneath.
  function support(T, n) {
    const up = 0.006;
    const h = world.ray(add(T, mul(n, up)), mul(n, -1), up + REACH);
    return h && dot(h.normal, n) > 0.2 ? h : null;
  }

  // Contact-region directions for the surface step (current pose).
  function contactDirections(countUnsupported=true) {
    const cs = contacts(m), e2 = e2Of(N, E1), dirs = [], regions = [];
    for (let i = 0; i < 2; i++) {
      const c = cs[i];
      const T = chartAt([c.point[0] - m.q[0], c.point[1] - m.q[1]], P, E1, N);
      const hit = support(T, N);
      const ni = hit ? unit(hit.normal) : N;
      if (!hit&&countUnsupported) stats.unsupported++;
      const H3 = add(mul(E1, c.h[0]), mul(e2, c.h[1]));
      const hh = unit(plane(H3, ni), H3);
      const L = cross(ni, hh);
      dirs.push({ a: [dot(hh, E1), dot(hh, e2)], b: [dot(L, E1), dot(L, e2)] });
      regions.push({ supported: !!hit, point: hit ? hit.point : sub(T, mul(N, HOVER)), normal: ni, heading: hh, steer: c.steer });
    }
    return { dirs, regions };
  }

  // 3D pose of the whole vehicle for a gimbal pose and the plant's articulation.
  function board(P0, N0, A0) {
    const cs = contacts(m), th = m.q[2], e2 = e2Of(N0, A0);
    const out = { gimbal: P0, normal: N0, E1: A0, E2: e2, heading: unit(add(mul(A0, Math.cos(th)), mul(e2, Math.sin(th)))), decks: [] };
    for (let i = 0; i < 2; i++) {
      const sg = i === 0 ? 1 : -1, beta = th + m.q[3 + i];
      const hinge = chartAt([sg * m.p.hinge * Math.cos(th), sg * m.p.hinge * Math.sin(th)], P0, A0, N0);
      const pivotPlane = chartAt([cs[i].pivot[0] - m.q[0], cs[i].pivot[1] - m.q[1]], P0, A0, N0);
      const pod = support(pivotPlane, N0);
      const podHover = pod ? add(pod.point, mul(unit(pod.normal), POD_HOVER)) : pivotPlane;
      const outward = unit(add(mul(A0, sg * Math.cos(beta)), mul(e2, sg * Math.sin(beta))));
      const axis = unit(sub(podHover, hinge), outward);
      const nd = unit(plane(pod ? unit(pod.normal) : N0, axis), N0);
      out.decks.push({ hinge, axis, normal: nd, lateral: cross(nd, axis), pod: podHover, podSupported: !!pod, podNormal: pod ? unit(pod.normal) : N0, steer: cs[i].steer, beta, outward });
    }
    return out;
  }

  // Whole-body intrusion metric per body sample (linkage spans, deck corners, pods), each
  // in its own frame, against every exact source triangle. A point is inside bone exactly
  // when the segment from its (clear) hinge crosses a surface; its depth is the crossing
  // length times the incidence. The metric is depth beyond the tolerated magnetic skim:
  // ≤ 0 means clear. Overhanging bone above a point can never read as intrusion.
  const CORNERS = [[1, -1], [1, 1], [0, 0]];
  function intrusions(b, P0) {
    const out = [];
    for (let i = 0; i < 2; i++) {
      const dk = b.decks[i];
      const toHinge = sub(dk.hinge, P0), lh = len(toHinge);
      const w0 = lh > 1e-6 ? world.ray(P0, mul(toHinge, 1 / lh), lh) : null;
      out.push({ value: w0 ? (lh - w0.distance) * Math.abs(dot(mul(toHinge, 1 / lh), w0.normal)) : -1, kind: 'wall', deck: null, local: [0, 0], hit: w0 });
      for (const [tip, side] of CORNERS) {
        const along = tip ? VECTOR_DECK.length : VECTOR_DECK.podZ - VECTOR_DECK.rootZ, across = side * VECTOR_DECK.halfWidth;
        const S = add(add(add(dk.hinge, mul(dk.axis, along)), mul(dk.lateral, across)), mul(dk.normal, -VECTOR_DECK.underside));
        const ray = sub(S, dk.hinge), L = len(ray), dir = mul(ray, 1 / L);
        const w = world.ray(dk.hinge, dir, L);
        const local = [along / SCALE, across / SCALE];
        if (!w) { out.push({ value: -1, kind: 'clear', deck: i, local, hit: null }); continue; }
        const depth = (L - w.distance) * Math.abs(dot(dir, w.normal));
        const steep = dot(w.normal, dk.normal) < 0.7;
        out.push({ value: depth - (steep ? 0 : GRAZE), kind: steep ? 'wall' : 'depth', deck: i, local, hit: w });
      }
    }
    return out;
  }
  let clearance = null;   // intrusion metrics at the committed pose

  // Lay the chart displacement onto the bone. Returns a candidate pose or a block.
  function lay(fixed = false) {
    const d = [m.q[0], m.q[1]], th = m.q[2];
    const T = chartAt(d, P, E1, N);
    const fw = unit(add(mul(E1, Math.cos(th)), mul(e2Of(N, E1), Math.sin(th))));
    let hit = fixed ? support(P,N) : surface.contact(world, T, N, fw, id, null);
    if(fixed&&(!hit||hit.id!==id||Math.hypot(...sub(add(hit.point,mul(N,HOVER)),P))>.012))return {ok:false,kind:'edge',mhat:null,sample:{local:[0,0],deck:null}};
    if (!hit) {
      const h = support(T, N);
      if (h && len(sub(add(h.point, mul(h.normal, HOVER)), T)) < 0.03) hit = { ...h, q: add(h.point, mul(unit(h.normal), HOVER)) };
    }
    if (!hit) {
      const dl = Math.hypot(d[0], d[1]);
      return { ok: false, kind: 'edge', mhat: dl > 1e-12 ? [-d[0] / dl, -d[1] / dl] : null, sample: { local: [0, 0], deck: null } };
    }
    // The legacy qualified contact confirms support. The gimbal sits on the bone directly
    // beneath its chart position, so zero motion is zero displacement even where the
    // qualified fan would choose a neighbouring point on strongly curved bone.
    const below = fixed ? hit : support(T, N);
    const base = below && below.id === hit.id ? below : hit;
    // Support normal, low-passed over travel distance so single facets cannot jitter the frame.
    const nc = unit(base.normal), travel = len(sub(T, P));
    const N2 = fixed ? N.slice() : unit(add(N, mul(sub(nc, N), 1 - Math.exp(-travel / 0.006))));
    const P2 = fixed ? P.slice() : add(base.point, mul(N2, HOVER));
    const E1t = fixed ? E1.slice() : unit(plane((surface.transport || transport)(E1, N, N2), N2), unit(plane(E1, N2)));
    const b = board(P2, N2, E1t);
    const now = intrusions(b, P2);
    // A move is rejected only if it drives some body point further into bone than it
    // already is (or past clear). Moves that keep or reduce intrusion always pass, so a
    // wedged board can be ridden out.
    let bad = null, worst = 0;
    now.forEach((x, k) => {
      const allowed = Math.max(0, clearance ? clearance[k] + 1e-5 : 0);
      const excess = x.value - allowed;
      if (excess > worst) { worst = excess; bad = x; }
    });
    if (!bad) return { ok: true, P: P2, N: N2, E1: E1t, id: hit.id, surface: base, board: b, clearance: now.map((x) => x.value) };
    // Response: away from the obstacle in the chart (a wall's tangential normal), or
    // against the blocked body point's own motion.
    const sample = bad.deck === null ? { local: [0, 0], deck: null } : { local: bad.local, deck: bad.deck };
    const J = bodyPointJacobian(m, sample.local, sample.deck).J;
    const vs = [0, 1].map((k) => J.reduce((s, col, j) => s + col[k] * m.v[j], 0));
    const vl = Math.hypot(vs[0], vs[1]);
    const hn = unit(bad.hit.normal);
    let mh = [dot(hn, E1t), dot(hn, cross(N2, E1t))];
    const ml = Math.hypot(mh[0], mh[1]);
    if (bad.kind === 'wall' && ml > 0.3) mh = [mh[0] / ml, mh[1] / ml];
    else mh = null;
    if ((!mh || mh[0] * vs[0] + mh[1] * vs[1] > -1e-9) && vl > 1e-6) mh = [-vs[0] / vl, -vs[1] / vl];
    return { ok: false, kind: bad.kind, mhat: mh, sample, at: bad.hit ? bad.hit.point : null, excess: worst, obstacle:bad.hit?.id??null, normal:bad.hit?.normal?.slice()??null, depth:bad.value };
  }

  function commit(c) {
    stats.ridden += Math.hypot(m.q[0], m.q[1]);
    if (c.id !== id) stats.transfers++;
    P = c.P; N = c.N; E1 = c.E1; id = c.id; lastBoard = c.board; clearance = c.clearance;
    m.q[0] = 0; m.q[1] = 0;            // re-centre the chart (the plant is translation-invariant)
    stats.hoverError += Math.abs(dot(sub(P, c.surface.point), N) - HOVER); stats.hoverSamples++;
  }

  const snap = () => ({ q: [...m.q], v: [...m.v], time: m.time, ledger: { ...m.ledger }, torque: [...m.torque] });
  const restore = (s) => { m.q = [...s.q]; m.v = [...s.v]; m.time = s.time; m.ledger = { ...s.ledger }; m.torque = [...s.torque]; };
  // Remove a body point's whole chart velocity inelastically (jam response).
  const stopPoint = (sample) => {
    const J = bodyPointJacobian(m, sample.local, sample.deck).J;
    const vs = [0, 1].map((k) => J.reduce((s, col, j) => s + col[k] * m.v[j], 0)), vl = Math.hypot(vs[0], vs[1]);
    if (vl > 1e-9) stats.impact += blockImpulse(m, J, [-vs[0] / vl, -vs[1] / vl]);
  };
  const impulse = (r) => { if (!r || !r.mhat) return; const J = bodyPointJacobian(m, r.sample.local, r.sample.deck).J; stats.impact += blockImpulse(m, J, r.mhat); };

  // TRANSFER 014: isolated, pre-admitted ballistic crown-to-crown experiment.
  // Grounded steps remain the original CASTER solver. No automatic target aim.
  let flight=null, transferState={phase:'ground',reason:'',count:0};
  const G=4.0*SCALE, AIR_LIMIT=1.8;
  function toothAt(T,p){
    const h=T.index.locate(T.def.part,p.map(x=>x/T.scale),4e-6);
    return h?T.assets.toothRanges.find(t=>h.tri>=t.start&&h.tri<t.end)?.fdi??null:null;
  }
  function launchTransfer(T,options={}){
    const probe=options.probe===true;
    const refuse=reason=>{if(!probe)transferState={...transferState,phase:'ground',reason};return {ok:false,reason};};
    if(flight)return {ok:false,reason:'ALREADY AIRBORNE'};
    if(!['pair','arch','full'].includes(T.id))return refuse('DENTAL TERRITORY ONLY');
    const od=m.overdrive,practice=options.practice===true;
    if(!od?.enabled||od.boost||(!practice&&od.stored<400))return refuse('BUILD 400 J CHARGE');
    if(N[1]<.35)return refuse('LAUNCH FROM A CROWN');
    const supportHit=support(P,N),from=supportHit&&toothAt(T,supportHit.point);
    if(!from||!contactDirections(false).regions.every(x=>x.supported)||Math.max(...intrusions(board(P,N,E1),P).map(x=>x.value))>0)return refuse('FIND STABLE CONTACT');
    const old=mul(add(mul(E1,m.v[0]),mul(e2Of(N,E1),m.v[1])),SCALE);
    const horiz=[old[0],0,old[2]],heading=unit(plane(add(mul(E1,Math.cos(m.q[2])),mul(e2Of(N,E1),Math.sin(m.q[2]))),[0,1,0]),[0,0,1]);
    const originalDir=unit(horiz,heading),requested=options.direction;let dir=originalDir;
    if(requested?.length===3&&requested.every(Number.isFinite)){dir=unit([requested[0],0,requested[2]],originalDir);if(len(horiz)/SCALE>.8&&dot(dir,originalDir)<(options.accessible===true?.15:.5))return refuse('TURN TOWARD THE GAP');}
    const mass=m.p.mass,spent=Math.min(practice?800:od.stored,Math.max(100,Math.min(650,Number.isFinite(options.energy)?options.energy:650))),energy=.85*spent;
    const h0=len(horiz)/SCALE,y0=old[1]/SCALE;
    const vh=Math.sqrt(h0*h0+2*energy*.70/mass),vy=Math.sqrt(y0*y0+2*energy*.30/mass);
    const vel=add(mul(dir,vh*SCALE),[0,vy*SCALE,0]);
    const start=P.slice(),initial=board(P,N,E1);
    const pointAt=t=>add(add(start,mul(vel,t)),[0,-.5*G*t*t,0]);
    const velocityAt=t=>add(vel,[0,-G*t,0]);
    const offsets=[[0,0,0]];
    for(const d of initial.decks){
      offsets.push(sub(d.hinge,start),sub(d.pod,start));
      for(const sign of [-1,1]){
        const tip=add(add(add(d.hinge,mul(d.axis,VECTOR_DECK.length)),mul(d.lateral,sign*VECTOR_DECK.halfWidth)),mul(d.normal,-VECTOR_DECK.underside));
        offsets.push(sub(tip,start));
        offsets.push(sub(add(d.hinge,mul(d.lateral,sign*VECTOR_DECK.halfWidth)),start));
      }
    }
    // Search the actual ballistic path for its first descending crown encounter.
    // A failed or same-tooth encounter refuses the launch before energy is spent.
    let land=null;
    for(let k=1;k<=Math.floor(AIR_LIMIT/STEP);k++){
      const t=k*STEP;
      if(t<.12||velocityAt(t)[1]>=0)continue;
      const p=pointAt(t),hit=world.ray(p,[0,-1,0],HOVER+.010);
      if(!hit||hit.normal[1]<.35)continue;
      const to=toothAt(T,hit.point);
      if(to===from)break;
      if(!to)break;
      if(options.target&&to!==options.target)break;
      const order=[37,36,35,34,33,32,31,41,42,43,44,45,46,47];
      if(Math.abs(order.indexOf(from)-order.indexOf(to))!==1)break;
      const nn=unit(hit.normal), pp=add(hit.point,mul(nn,HOVER)), aa=unit(plane((surface.transport||transport)(E1,N,nn),nn));
      if(len(sub(pp,p))>.018)break;
      const b=board(pp,nn,aa);
      if(!b.decks.every(d=>d.podSupported)||Math.max(...intrusions(b,pp).map(x=>x.value))>0)break;
      const supported=contacts(m).every(q=>!!support(chartAt([q.point[0]-m.q[0],q.point[1]-m.q[1]],pp,aa,nn),nn));
      if(!supported)break;
      land={t,P:pp,N:nn,E1:aa,id:hit.id,to,point:hit.point};
      break;
    }
    if(!land)return refuse('NO LANDING IN THIS DIRECTION');
    // Bounded continuous segment rays at the gimbal, hinges, pods and deck edges.
    // Rigid flight envelope: conservative sampled proxy, not a swept mesh proof.
    let prev=start;
    const swept=(a,b)=>{const d=sub(b,a),l=len(d);if(l<1e-8)return true;const u=mul(d,1/l);return offsets.every(o=>!world.ray(add(a,o),u,l));};
    for(let k=1;k<=Math.round(land.t/STEP);k++){
      const t=k*STEP,p=pointAt(t);
      if(!swept(prev,p))return refuse('FLIGHT PATH OBSTRUCTED');
      prev=p;
    }
    if(!swept(prev,land.P))return refuse('LANDING APPROACH OBSTRUCTED');
    const path=Array.from({length:25},(_,k)=>k===24?land.P.slice():pointAt(land.t*k/24));
    const result={ok:true,from,to:land.to,duration:land.t,spent,path,direction:dir.slice()};
    if(probe)return result;
    // Commit only after all admission checks. Assisted heading is selected before takeoff; no waypoint steering.
    if(practice){od.practiceSpent=(od.practiceSpent||0)+spent;}else{od.stored-=spent;od.delivered+=energy;od.loss+=spent-energy;}od.launches++;od.output=0;
    od.remaining=0;od.boost=false;
    flight={t:0,start,initial,land,pointAt,velocityAt,from,spent,energy};
    m.v[2]=m.v[3]=m.v[4]=0;
    transferState={phase:'air',reason:'',count:transferState.count,from,to:land.to,duration:land.t,spent};
    return {...result,...transferState};
  }
  // MAGNETISM: explicit practice actuator. Unlike the ballistic mode, the magnetic
  // field prescribes a smooth, finite-duration trajectory from the actual current
  // pose to a sampled adjacent crown. The complete sampled swept board is admitted
  // before committing. No changes to ground integration, no teleport or midair retarget.
  // CONTINUUM: separate experimental flight admission, using physical bone IDs.
  function magneticTransfer(T,options={}){
    const refuse=reason=>({ok:false,reason});
    if(flight)return refuse('AIRBORNE');
    const od=m.overdrive;if(!od?.enabled||od.boost)return refuse('GROUND DISCHARGE ACTIVE');
    if(T.world!==world||!Array.isArray(T.parts))return refuse('TERRITORY CHANGED');
    const h0=support(P,N),from=h0?.id;
    if(!from)return refuse('NO SURFACE CONTACT');
    const to=options.target,finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
    if(to===from||!T.parts.some(p=>p.id===from)||!T.parts.some(p=>p.id===to))return refuse('INVALID BONE TARGET');
    if(!finite3(options.point)||!finite3(options.normal)||len(options.normal)<1e-8)return refuse('NO RECEIVING SURFACE');
    const approach=unit(options.normal);
    const hit=world.ray(add(options.point,mul(approach,.012)),mul(approach,-1),.025);
    if(!hit||hit.id!==to||len(sub(hit.point,options.point))>.003||dot(hit.normal,approach)<.8)return refuse('RECEIVING SURFACE CHANGED');
    if(dot(N,unit(hit.normal))<-.8)return refuse('OPPOSING CONTACT FRAMES');
    const start=P.slice(),n0=N.slice(),a0=E1.slice(),initial=board(P,N,E1);
    if(!contactDirections(false).regions.every(g=>g.supported)||Math.max(...intrusions(initial,P).map(g=>g.value))>0)return refuse('SETTLE CONTACT');
    const nn=unit(hit.normal),end=add(hit.point,mul(nn,HOVER)),aa=unit(plane((surface.transport||transport)(a0,n0,nn),nn),a0);
    const final=board(end,nn,aa);
    if(!final.decks.every(d=>d.podSupported)||Math.max(...intrusions(final,end).map(x=>x.value))>0)return refuse('LANDING BOARD CLEARANCE');
    if(!contacts(m).every(q=>support(chartAt([q.point[0]-m.q[0],q.point[1]-m.q[1]],end,aa,nn),nn)?.id===to))return refuse('LANDING CONTACT');
    const travel=len(sub(end,start));if(travel>.0742*T.scale*2.5||travel<.025)return refuse('OUT OF MAGNETIC REACH');
    const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*(3-2*t);
    const lift=clamp(travel*.72,.09,.55)*clamp(Number.isFinite(options.lift)?options.lift:1,.72,2);
    const tangent=unit(plane(sub(end,start),nn),aa);
    const outward=n0;
    const c1=add(start,mul(outward,lift));
    const c2=add(add(end,mul(nn,lift*.86)),mul(tangent,-Math.min(.12,travel*.18)));
    const duration= Math.ceil(clamp(.90+travel*1.35,1.15,2.6)/STEP)*STEP;
    const pointAt=t=>{const u=clamp(t/duration,0,1),v=1-u;return add(add(mul(start,v*v*v),mul(c1,3*v*v*u)),add(mul(c2,3*v*u*u),mul(end,u*u*u)));};
    const velocityAt=t=>{const u=clamp(t/duration,0,1),v=1-u;return mul(add(add(mul(sub(c1,start),v*v),mul(sub(c2,c1),2*v*u)),mul(sub(end,c2),u*u)),3/duration);};
    // Blend measured departure and receiving poses, in flight only. This preserves
    // both endpoints and smoothly articulates the two decks toward their landing.
    const frameAt=t=>{
      const u=smooth(clamp(t/duration,0,1)),p=pointAt(t),normal=unit(mix(n0,nn,u),n0),a=unit(plane(mix(a0,aa,u),normal),a0);
      const decks=initial.decks.map((d,i)=>{
        const f=final.decks[i],hinge=add(p,mix(sub(d.hinge,start),sub(f.hinge,end),u)),pod=add(p,mix(sub(d.pod,start),sub(f.pod,end),u)),axis=unit(sub(pod,hinge),d.axis),normal=unit(plane(mix(d.normal,f.normal,u),axis),d.normal);
        return {...d,hinge,pod,axis,normal,lateral:cross(normal,axis),podSupported:false,outward:unit(mix(d.outward,f.outward,u),d.outward),podNormal:unit(mix(d.podNormal,f.podNormal,u),d.podNormal)};
      });
      return {...initial,gimbal:p,normal,E1:a,E2:e2Of(normal,a),heading:unit(mix(initial.heading,final.heading,u),a),decks};
    };
    const marks=b=>{const pts=[b.gimbal];for(const d of b.decks){pts.push(d.hinge,d.pod);for(const side of [-1,1]){pts.push(add(add(add(d.hinge,mul(d.axis,VECTOR_DECK.length)),mul(d.lateral,side*VECTOR_DECK.halfWidth)),mul(d.normal,-VECTOR_DECK.underside)));pts.push(add(d.hinge,mul(d.lateral,side*VECTOR_DECK.halfWidth)));}}return pts;};
    const clear=(a,b)=>{const d=sub(b,a),l=len(d);return l<1e-8||!world.ray(a,mul(d,1/l),l);};
    // Coarse rejection before the 240 Hz admission pass. Every point travels
    // along its actual interpolated flight pose; unlike center-only qualification,
    // the articulated envelope and inter-point spans are also checked.
    for(const stride of [8,1]){
      let prior=marks(initial);
      for(let k=stride;k<=Math.ceil(duration/STEP)+stride;k+=stride){
        const t=Math.min(duration,k*STEP),b=frameAt(t),pts=marks(b);
        if(!pts.every((q,i)=>clear(prior[i],q)))return refuse('MAGNETIC PATH OBSTRUCTED');
        if(t>.035&&t<duration-.035){
          for(const d of b.decks){
            if(!clear(b.gimbal,d.hinge)||!clear(d.hinge,d.pod))return refuse('MAGNETIC LINKAGE OBSTRUCTED');
            for(const sign of [-1,1]){
              const tip=add(add(add(d.hinge,mul(d.axis,VECTOR_DECK.length)),mul(d.lateral,sign*VECTOR_DECK.halfWidth)),mul(d.normal,-VECTOR_DECK.underside));
              if(!clear(d.hinge,tip))return refuse('MAGNETIC DECK OBSTRUCTED');
            }
          }
        }
        prior=pts;if(t>=duration)break;
      }
    }
    const land={t:duration,P:end,N:nn,E1:aa,id:hit.id,to,point:hit.point};
    const path=Array.from({length:33},(_,k)=>pointAt(duration*k/32)),result={ok:true,from,to,duration,path,spent:0,magnetic:true};
    if(options.probe)return result;
    od.magneticTransfers=(od.magneticTransfers||0)+1;od.launches++;
    flight={t:0,start,initial,land,pointAt,velocityAt,frameAt,from,spent:0,energy:0};
    m.v[2]=m.v[3]=m.v[4]=0;
    transferState={phase:'air',reason:'',count:transferState.count,from,to,duration,spent:0,magnetic:true};
    return {...result,...transferState};
  }
  function airBoard(p){
    if(flight.frameAt)return flight.frameAt(flight.t);
    const delta=sub(p,flight.start),b=flight.initial;
    return {...b,gimbal:p.slice(),decks:b.decks.map(d=>({...d,hinge:add(d.hinge,delta),pod:add(d.pod,delta),podSupported:false}))};
  }
  function stepFlight(dt){
    const f=flight;
    f.t=Math.min(f.land.t,f.t+dt);m.time+=dt;stats.steps++;
    const vv=f.velocityAt(f.t);
    if(f.t+1e-9<f.land.t){
      P=f.pointAt(f.t);lastBoard=airBoard(P);if(f.frameAt){N=lastBoard.normal;E1=lastBoard.E1;}
      lastRegions=lastBoard.decks.map(d=>({supported:false,point:d.pod,normal:d.normal,heading:d.outward,steer:d.steer}));
      m.v[0]=dot(vv,E1)/SCALE;m.v[1]=dot(vv,e2Of(N,E1))/SCALE;
      return;
    }
    P=f.land.P;N=f.land.N;E1=f.land.E1;id=f.land.id;
    m.v[0]=dot(vv,E1)/SCALE;m.v[1]=dot(vv,e2Of(N,E1))/SCALE;
    m.q[0]=m.q[1]=0;
    lastBoard=board(P,N,E1);clearance=intrusions(lastBoard,P).map(x=>x.value);
    lastRegions=contactDirections().regions;stats.transfers++;
    transferState={...transferState,phase:'landed',count:transferState.count+1};
    flight=null;
  }

  // Recover only from the original plant proposal. Every accepted pose must pass
  // the same lay/intrusion predicate AND a conservative sampled body sweep.
  // Fixed-gimbal articulation avoids reprojection of a stationary pivot across a seam.
  function bodySamples(b){
    return [b.gimbal,...b.decks.flatMap(d=>[d.hinge,d.pod,...[-1,1].map(s=>add(add(add(d.hinge,mul(d.axis,VECTOR_DECK.length)),mul(d.lateral,s*VECTOR_DECK.halfWidth)),mul(d.normal,-VECTOR_DECK.underside)))])];
  }
  function sweepClear(before,after){
    const a=bodySamples(before),b=bodySamples(after);
    return a.every((p,i)=>{const d=sub(b[i],p),l=len(d);return l<=1e-6||!world.ray(p,mul(d,1/l),l);});
  }
  function note(r,stage){
    if(!r||r.ok)return;
    liberation.failures[r.kind]=(liberation.failures[r.kind]||0)+1;
    liberation.last={kind:r.kind,stage,at:r.at??null,obstacle:r.obstacle??null,normal:r.normal??null,depth:r.depth??null,excess:r.excess??null,sample:r.sample??null,pose:{P:P.slice(),N:N.slice(),E1:E1.slice(),id},proposal:m.q.slice(),velocity:m.v.slice(),time:m.time};
  }
  function groundStep(input,dt,splitAllowed,strictSweep=false){
      const { dirs, regions } = contactDirections();
      lastRegions = regions;
      const pre = snap(), impactPre = stats.impact, before=lastBoard||board(P,N,E1);
      const admit=(r)=>r.ok&&(!strictSweep||sweepClear(before,r.board));
      surfaceStep(m,input,dt,dirs);
      let r=null;
      for(let iter=0;iter<6;iter++){
        r=lay();
        if(admit(r)){commit(r);if(iter)stats.resolved++;return true;}
        if(r.ok)r={ok:false,kind:'wall',mhat:null,sample:{local:[0,0],deck:null}};
        stats.rejected++;stats[r.kind]++;note(r,'projection');
        lastBlocked={kind:r.kind,at:r.at||null,time:m.time,sample:r.sample};
        if(iter<3)impulse(r);else stopPoint(r.sample);
        for(let k=0;k<5;k++)m.q[k]=pre.q[k]+dt*m.v[k];
      }
      // Split the failed tick once, from the original state, not from a
      // rejected pose. Both halves retain the original controls and ledger.
      if(splitAllowed&&input?.some(x=>x?.engaged)){
        restore(pre);stats.impact=impactPre;liberation.splitAttempts++;
        const a=groundStep(input,dt/2,false,true),b=groundStep(input,dt/2,false,true);
        liberation.partialCommits+=Number(a)+Number(b);
        return a||b;
      }
      const freeze=k=>{const g=[0,0,0,0,0];g[k]=1;stats.impact+=generalizedImpulse(m,g);};
      // Candidate from the same integrated state, with the gimbal fixed.
      // No relocation, no new velocity, no invented escape energy.
      const integrated=snap(),integratedImpact=stats.impact;
      // Preserve any admissible tangential component of the plant's attempted
      // motion rather than freezing both translation axes immediately.
      const obstacle=r?.mhat;
      if(obstacle&&obstacle.every(Number.isFinite)){
        restore(integrated);stats.impact=integratedImpact;
        stats.impact+=generalizedImpulse(m,[obstacle[0],obstacle[1],0,0,0],true);
        for(let k=0;k<5;k++)m.q[k]=pre.q[k]+dt*m.v[k];
        const slide=lay();
        if(slide.ok&&Math.hypot(m.q[0],m.q[1])>1e-8&&sweepClear(before,slide.board)){commit(slide);stats.resolved++;liberation.partialCommits++;return true;}
        note(slide,'tangent-projection');
      }
      for(const frozen of [[0,1,2],[0,1,2,3],[0,1,2,4]]){
        restore(integrated);stats.impact=integratedImpact;
        // Coupled angular coordinates need a simultaneous constraint; repeated
        // projections converge, and residual motion is checked before admission.
        for(let pass=0;pass<6;pass++)for(const k of frozen)freeze(k);
        if(frozen.some(k=>Math.abs(m.v[k])>1e-6))continue;
        for(let k=0;k<5;k++)m.q[k]=frozen.includes(k)?pre.q[k]:pre.q[k]+dt*m.v[k];
        r=lay(true);
        if(r.ok&&sweepClear(before,r.board)){commit(r);stats.pinned++;liberation.pinnedCommits++;return true;}
        note(r,'fixed-gimbal');
      }
      restore(pre);stats.impact=impactPre;
      stopPoint(r?.sample||{local:[0,0],deck:null});stopPoint({local:[0,0],deck:null});
      m.time+=dt;stats.held++;return false;
  }
  return {
    m, stats, PRESET,
    get contactLiberation(){return {...liberation,failures:{...liberation.failures},last:liberation.last};},
    magneticTransfer, currentBone(){return flight?null:support(P,N)?.id??null;}, get airborne(){return !!flight;}, get transferState(){return {...transferState};},
    step(input, dt = STEP) {
      if(flight){stepFlight(dt);return;}
      stats.steps++;
      const origin=P.slice(),rejected=stats.rejected;
      const moved=groundStep(input,dt,liberation.consecutiveHeld>=2&&stats.steps%4===0);
      const stalled=stats.rejected>rejected&&len(sub(P,origin))<1e-6;
      liberation.consecutiveHeld=stalled?liberation.consecutiveHeld+1:0;
      if(!moved)liberation.heldTicks++;
      // Refresh committed support observations, not the pre-step contact.
      if(stats.rejected!==rejected)lastRegions=contactDirections(false).regions;
    },
    // ---------- read-only views for the renderer and the camera ----------
    pose: () => ({ P: P.slice(), N: N.slice(), E1: E1.slice(), E2: e2Of(N, E1), id }),
    board: () => lastBoard || board(P, N, E1),
    regions: () => lastRegions,
    blocked: () => lastBlocked,
    forward() { const th = m.q[2]; return unit(add(mul(E1, Math.cos(th)), mul(e2Of(N, E1), Math.sin(th)))); },
    worldVelocity() { return flight?flight.velocityAt(flight.t):mul(add(mul(E1, m.v[0]), mul(e2Of(N, E1), m.v[1])), SCALE); },
    speed: () => flight?len(flight.velocityAt(flight.t))/SCALE:Math.hypot(m.v[0], m.v[1]),
    forwardSpeed() { const th = m.q[2]; return m.v[0] * Math.cos(th) + m.v[1] * Math.sin(th); },
    audit() { const a = audit(m); return { ...a, impact: stats.impact, closure: a.closure - stats.impact }; },
    // camera state in the shape BodyMarrowSurface.rig reads
    visual() { const f = this.forward(); return { p: P.slice(), n: N.slice(), f, frame: f, v: this.worldVelocity(), glide: !!flight, id }; },
    // worst intrusion beyond the tolerated skim at the committed pose (≤ 0 means clear)
    intrusion: () => flight?0:Math.max(...intrusions(board(P, N, E1), P).map((x) => x.value)),
  };
}

export { kinetic, elastic };
