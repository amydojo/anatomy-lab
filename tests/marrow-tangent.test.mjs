import test from 'node:test';import assert from 'node:assert/strict';import '../assets/atlas/marrow-ride.js';import '../assets/atlas/marrow-surface.js';import '../assets/atlas/marrow.js';import '../assets/atlas/marrow-cockpit.js';
const C=globalThis.BodyCockpit,M=globalThis.BodyMarrow,S=globalThis.BodyMarrowSurface;
const base={stick:[0,0],direction:null,controlYaw:0,push:0,brake:0,boost:0,assist:false,land:false,descend:false,grind:false};
const basis=[1,0,0,0,0,-1,0,1,0];
function fixture(size=4){const flat={id:'flat',name:'flat',category:'Bone',positions:Float32Array.from([-size,0,-size,size,0,-size,size,0,size,-size,0,size]),indices:Uint16Array.from([0,1,2,0,2,3]),min:[-size,0,-size],max:[size,0,size]},w=M.collision([flat]),h=w.ray([0,.2,0],[0,-1,0],.3),sim=S.create(w,{...h,forward:[0,0,-1]},{bounds:{min:flat.min,max:flat.max}});return {w,sim};}
function step(sim,c,n,b=basis){let maxRate=0,maxSlew=0,prev=0;for(let j=0;j<n;j++){const t=c.read(sim.s),i=C.merge(base,t);if(i.mono){i.mono={...i.mono,screen:true};i.screenBasis=b;}sim.advance(1/120,i);const rate=sim.report().monoSteering?.commandRate||0;maxRate=Math.max(maxRate,Math.abs(rate));maxSlew=Math.max(maxSlew,Math.abs(rate-prev)*120);prev=rate;}return {maxRate,maxSlew};}
test('independent thumb channels, neutral recontact, no implicit lift',()=>{const c=C.createTangent();c.down(1,'carve',80,600);c.move(1,100,580);let t=c.read();assert.equal(t.push,0);assert.ok(t.mono.handle[0]>.7);assert.ok(t.mono.handle[1]>.7);assert.equal(t.propulsion.lift,0);c.down(2,'flow',300,600);c.move(2,200,559);t=c.read();assert.equal(t.push,1);assert.equal(t.propulsion.lift,0);c.up(2);assert.equal(c.read().push,0);c.down(3,'flow',300,600);assert.equal(c.read().push,0);c.up(1);assert.equal(c.read().mono.handle,null);});
test('right and up handles yield corresponding projected world headings',()=>{for(const [dx,dy,axis,sign] of [[40,0,0,1],[-40,0,0,-1],[0,-40,2,-1],[0,40,2,1]]){const {sim}=fixture(),c=C.createTangent();c.down(1,'carve',0,0);c.move(1,dx,dy);step(sim,c,1);assert.ok(sim.s.syncAim[axis]*sign>.999);const rev=c.read().mono.revision;step(sim,c,120);assert.equal(c.read().mono.revision,rev);assert.ok(sim.s.f.every(Number.isFinite));}});
test('edge-on handle preserves prior heading without flip',()=>{const {sim}=fixture(),c=C.createTangent();c.down(1,'carve',0,0);c.move(1,40,0);step(sim,c,1,[1,0,0,0,1,0,0,0,1]);assert.ok(sim.s.syncAim[2]<-.99);assert.equal(sim.report().monoSteering.screenDegenerate,true);});
test('bounded rate and continuous response on flat, preview bounded',()=>{const {sim}=fixture(),c=C.createTangent();c.down(1,'carve',0,0);c.down(2,'flow',0,0);c.move(2,0,-41);step(sim,c,60);c.move(1,40,0);const q=step(sim,c,180);assert.ok(q.maxRate<=2.32);assert.ok(q.maxSlew<=7.001);assert.ok(sim.s.f[0]>.65);assert.equal(sim.s.explicitFlights,0);const p=S.tangentPreview(sim.s);assert.equal(p.length,11);assert.ok(Math.hypot(...p[10].map((x,k)=>x-p[0][k]))<=.101);});
test('explicit lift only, release stops authority, no repeated launch while held',()=>{const c=C.createTangent();c.down(1,'rise',0,0);assert.equal(c.read({ground:true}).propulsion.lift,.45);c.read({glide:true});assert.equal(c.read({ground:true}).propulsion.lift,0);c.up(1);assert.equal(c.read().push,0);});
test('deliberate retreat waits for pivot, releases to neutral',()=>{const c=C.createTangent();c.down(1,'retreat',0,0);let t=c.read({ground:true,f:[0,0,-1]});assert.equal(t.push,0);assert.deepEqual(t.mono.world.map(v=>v===0?0:v),[0,0,1]);t=c.read({ground:true,f:[0,0,1]});assert.equal(t.push,.48);c.up(1);assert.equal(c.read().push,0);});
function replay(mode){const {sim,w}=fixture(),c=mode==='tangent'?C.createTangent():C.createRiptide(),rig=S.rig(sim.s,w),camera={width:402,height:874,frameSpan:3.25};let cr,framed=0,maxRate=0,maxError=0,errors=[],start=null,response=null,prev=0,rateDelta=0;const run=(n,turning=false)=>{for(let j=0;j<n;j++){let i=C.merge(base,c.read(sim.s));if(i.mono){i.mono={...i.mono,screen:true};i.screenBasis=cr?.basis||basis;}sim.advance(1/120,i);const st=sim.report().monoSteering,rate=st?.commandRate||0;maxRate=Math.max(maxRate,Math.abs(rate));rateDelta=Math.max(rateDelta,Math.abs(rate-prev)*120);prev=rate;if(turning){if(response===null&&Math.abs(rate)>.05)response=(j+1)/120;if(st?.aimError!==undefined)errors.push(st.aimError);}if(j%2===0){cr=rig.step(sim.visual(),{anchor:'contact',contactTracking:'optical'},1/60,w,camera);framed+=Number(cr.framed);}}};c.down(1,'carve',0,0);c.down(2,'flow',0,0);c.move(2,0,-30);run(120);c.move(1,30,-20);run(240,true);c.up(1);c.up(2);run(12);return {mode,framed,frames:186,ride:sim.s.rideDistance,flights:sim.s.explicitFlights,blocked:sim.s.blockedSteps,maxRate,maxRateDelta:rateDelta,response,meanAimError:errors.reduce((a,b)=>a+b,0)/Math.max(1,errors.length),f:sim.s.f};}
test('matched fixture keeps framing and no implicit flight',()=>{for(const mode of ['riptide','tangent']){const q=replay(mode);assert.equal(q.framed,q.frames);assert.equal(q.flights,0);assert.ok(q.ride>.1);}});
function recoveryReplay(){const {sim}=fixture(.12),c=C.createTangent();c.down(1,'flow',0,0);c.move(1,0,-41);step(sim,c,300);const blocked=sim.s.blockedSteps,before=sim.s.rideDistance;c.up(1);step(sim,c,1);c.down(2,'retreat',0,0);step(sim,c,400);c.up(2);step(sim,c,12);return {blocked,before,after:sim.s.rideDistance,flights:sim.s.explicitFlights,heading:sim.s.f,position:sim.s.p};}
test('bounded retreat attempts recovery using actual contact solver',()=>{const q=recoveryReplay();assert.ok(q.blocked>0);assert.ok(q.after>q.before+.01);assert.equal(q.flights,0);});

test('expressive torsion preserves aim, direct power, braking and release',()=>{
 const a=C.createTangent(),b=C.createTangent({expression:'coupled'});for(const c of [a,b]){c.down(1,'carve',0,0);c.down(2,'flow',100,0);c.move(1,30,-12);c.move(2,70,-25);}
 let t;for(let steps=0;steps<120;steps++){const st={steps,ground:true},x=a.read(st);t=b.read(st);assert.deepEqual(t.mono.handle,x.mono.handle);assert.equal(t.push,x.push);}
 assert.ok(t.tangent.expression.tension>.6);assert.equal(t.tangent.expression.bonus,0);
 b.move(2,70,30);t=b.read({steps:120,ground:true});assert.ok(t.brake>0);assert.equal(t.push,0);assert.equal(t.tangent.expression.tension,0);
 b.up(2);assert.equal(b.read({steps:121,ground:true}).push,0);b.down(3,'flow',100,0);assert.equal(b.read({steps:122,ground:true}).push,0);b.up(1,true);assert.equal(b.read({steps:123,ground:true}).push,0);
});
test('rhythmic propulsion rewards bounded coordination and clears on neutral or blocked input',()=>{
 const c=C.createTangent({expression:'rhythmic'});c.down(1,'carve',0,0);c.down(2,'flow',100,0);let max=0,t;
 for(let steps=0;steps<360;steps++){const x=32*Math.sin(2*Math.PI*steps/120);c.move(1,x,0);c.move(2,100-x,-23);t=c.read({steps,ground:true});max=Math.max(max,t.tangent.expression.bonus);assert.ok(t.push<=1);assert.ok(Math.abs(t.tangent.expression.tension)<=1);if(Math.abs(x)<=4)assert.equal(t.tangent.expression.bonus,0);}
 assert.ok(max>.015&&max<=.18);for(let steps=360;steps<480;steps++)t=c.read({steps,ground:true});assert.ok(t.tangent.expression.bonus<.001);
 c.move(2,100,0);t=c.read({steps:480,ground:true});assert.equal(t.push,0);c.move(2,100,-23);t=c.read({steps:481,ground:true,edgeBlocked:true});assert.equal(t.tangent.expression.bonus,0);c.up(2,true);assert.equal(c.read({steps:482,ground:true}).push,0);
});
test('rapid shaking and same-direction strokes cannot earn rhythmic bonus',()=>{
 for(const [freq,sign] of [[6,-1],[1,1]]){const c=C.createTangent({expression:'rhythmic'});c.down(1,'carve',0,0);c.down(2,'flow',100,0);for(let steps=0;steps<360;steps++){const x=32*Math.sin(2*Math.PI*freq*steps/120);c.move(1,x,-14);c.move(2,100+sign*x,-23);assert.ok(c.read({steps,ground:true}).tangent.expression.bonus<.001);}}
});
test('expressive profiles preserve resolved direction and steering slew on flat fixture',()=>{
 for(const expression of ['coupled','rhythmic']){const {sim}=fixture(),c=C.createTangent({expression});c.down(1,'carve',0,0);c.down(2,'flow',100,0);c.move(2,75,-25);c.move(1,30,-20);const q=step(sim,c,180);assert.ok(q.maxRate<=2.32);assert.ok(q.maxSlew<=7.001);assert.ok(sim.s.syncAim[0]>.8);assert.ok(sim.s.syncAim[2]<-.5);assert.equal(sim.s.explicitFlights,0);}
});


test('continuous flight research requires deliberate two-stage overtravel, not pumping or direct overshoot',()=>{
 const c=C.createTangent({expression:'rhythmic',continuousFlight:true});c.down(1,'carve',0,0);c.down(2,'flow',100,0);c.move(1,20,-30);
 let t;for(let steps=0;steps<120;steps++){c.move(2,100,-75);t=c.read({steps,ground:true});assert.equal(t.propulsion.lift,0);}
 for(let steps=120;steps<240;steps++){c.move(2,100+30*Math.sin(steps/10),-42);t=c.read({steps,ground:true});assert.equal(t.propulsion.lift,0);}
 c.move(2,100,-25);c.read({steps:240,ground:true});c.move(2,100,-45);
 for(let steps=241;steps<275;steps++)t=c.read({steps,ground:true});assert.equal(t.tangent.continuousFlight.stage,'armed');assert.equal(t.propulsion.lift,0);
 c.move(2,100,-70);for(let steps=275;steps<299;steps++){t=c.read({steps,ground:true});if(t.propulsion.lift)break;}
 assert.ok(t.propulsion.lift>.15);assert.equal(t.thumbs.length,2);assert.ok(t.mono.handle);
 t=c.read({steps:300,ground:false,glide:true});assert.ok(t.propulsion.lift>.15);
 c.move(2,100,25);t=c.read({steps:301,ground:false,glide:true});assert.equal(t.propulsion.lift,0);assert.ok(t.brake>0&&t.propulsion.descent>0);
 c.move(2,100,-70);t=c.read({steps:302,ground:true});assert.equal(t.propulsion.lift,0);
 for(let steps=303;steps<360;steps++)assert.equal(c.read({steps,ground:true}).propulsion.lift,0);
 c.up(1,true);assert.equal(c.read({steps:361,ground:true}).push,0);
});
test('continuous grip launches, redirects, lands and resumes on real flat triangles',()=>{
 const {sim}=fixture(),c=C.createTangent({expression:'rhythmic',continuousFlight:true});c.down(1,'carve',0,0);c.down(2,'flow',100,0);c.move(1,0,-40);c.move(2,100,-45);step(sim,c,60);c.move(2,100,-70);step(sim,c,70);assert.equal(sim.s.explicitFlights,1);assert.ok(sim.s.glide);c.move(1,35,-20);c.move(2,100,-28);step(sim,c,360);assert.equal(sim.s.landings,1);assert.ok(sim.s.ground);assert.ok(sim.s.f[0]>.3);const d=sim.s.rideDistance;step(sim,c,120);assert.ok(sim.s.rideDistance>d+.02);assert.equal(sim.s.explicitFlights,1);assert.equal(c.report().active,2);
});

test('IMPULSE timely confirmed hold survives delayed render without extending authority',()=>{const a=globalThis.BodyCockpit.createImpulse(),g={ground:true,glide:false,edgeBlocked:true,p:[0,0,0]};a.arm(0,1,true,true,g.p);a.down(600,2,0,0,1);a.up(820,2,false,1);a.down(1500,3,0,0,1);assert.equal(a.read(2350,1,g).lift,.45);assert.equal(a.read(2850,1,g).lift,0);});
test('IMPULSE tap alone, drag, late hold, cancellation and movement do not launch',()=>{const g={ground:true,glide:false,edgeBlocked:true,p:[0,0,0]};for(const mode of ['tap','drag','late','cancel','moved','wrong-owner']){const a=globalThis.BodyCockpit.createImpulse();a.arm(0,1,true,true,g.p);a.down(100,2,0,0,1);a.up(180,2,false,1);if(mode!=='tap')a.down(mode==='late'?1500:300,3,0,0,1);if(mode==='drag')a.move(330,3,0,-20,1);if(mode==='cancel')a.up(330,3,true,1);assert.equal(a.read(mode==='late'?1700:450,mode==='wrong-owner'?9:1,mode==='moved'?{...g,p:[.002,0,0]}:g).lift,0,mode);}});

test('contextual release survives loss of both original grips; cancellation and movement fail closed',()=>{const a=C.createContextRelease(),g={ground:true,glide:false,edgeBlocked:true,p:[0,0,0],steps:0,explicitFlights:0};a.observe(0,g,.65,0);a.observe(250,{...g,steps:30},.65,0);assert.equal(a.ready(500,{...g,steps:30}),true);assert.equal(a.down(500,99,{...g,steps:30}),true);assert.equal(a.read(600,g).lift,.45);a.up(610,99,'lostpointercapture');assert.equal(a.read(620,g).lift,0);assert.equal(a.down(630,100,g),false);});

test('context release remains available at the same stationary support; changed support or movement rejects',()=>{const g={ground:true,edgeBlocked:true,p:[0,0,0],steps:0,id:'maxilla'},a=C.createContextRelease();a.observe(0,g,.65,0);a.observe(250,{...g,steps:30},.65,0);const later={...g,steps:1230};assert.equal(a.ready(12000,later),true);assert.equal(a.ready(12000,{...later,id:'other'}),false);a.observe(12000,{...later,p:[.002,0,0]},0,0);assert.equal(a.ready(12000,later),false);});
