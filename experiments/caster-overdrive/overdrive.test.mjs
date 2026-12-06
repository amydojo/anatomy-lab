import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlant,step,audit,launch,CAPACITY,MIN_CHARGE,EFF,speed,presetParams} from './mechanics.mjs';
import {createPlant as baseCreate,step as baseStep,audit as baseAudit} from '../caster/plant.mjs';
import {createGesture,updateGesture,cancelGesture} from './gesture.mjs';
const inp=(t,p)=>[{engaged:true,u:.85*Math.sin(t*2*Math.PI/p)},{engaged:true,u:.85*Math.sin(t*2*Math.PI/p+.3)}];
const idle=[{engaged:false,u:0},{engaged:false,u:0}];
test('charging leaves motion identical and no idle charge',()=>{
 const m=createPlant(presetParams('rider002')),b=baseCreate(presetParams('rider002'));
 for(let i=0;i<4800;i++){const u=inp(i/240,.9);step(m,u,1/240);baseStep(b,u,1/240);assert.equal(JSON.stringify([m.q,m.v,m.ledger]),JSON.stringify([b.q,b.v,b.ledger]));}
 assert.ok(m.overdrive.stored>=MIN_CHARGE);const r=m.overdrive,stored=r.stored;
 for(let i=0;i<240;i++)step(m,idle,1/240);
 assert.equal(r.stored,stored);assert.ok(Math.abs(audit(m).closure-baseAudit(b).closure)<.1);
 const x=createPlant();for(let i=0;i<240;i++)step(x,idle,1/240);assert.equal(x.overdrive.stored,0);assert.equal(launch(x),false);
});
test('gesture guard, deliberate arm and snap, cancel on lift and ineligible',()=>{
 const g=createGesture(),t=(x,y,u=0)=>[{active:true,x,u},{active:true,x:y,u}];
 for(let i=0;i<100;i++)assert.equal(updateGesture(g,t(.9,.9),.01,true),'');
 for(let i=0;i<100;i++)assert.equal(updateGesture(g,t(.9,-.9,.8),.01,true),'');
 let events=[];for(let i=0;i<20;i++)events.push(updateGesture(g,t(.9,-.9),.01,true));
 assert.equal(events.filter(x=>x==='armed').length,1);
 assert.equal(updateGesture(g,t(0,0),.01,true),'fire');assert.equal(updateGesture(g,t(0,0),.01,true),'');
 cancelGesture(g);for(let i=0;i<20;i++)updateGesture(g,t(.9,-.9),.01,true);
 const released=t(0,0);released[0].active=false;assert.equal(updateGesture(g,released,.01,true),'');assert.equal(updateGesture(g,t(0,0),.01,true),'');
 for(let i=0;i<20;i++)updateGesture(g,t(.9,-.9),.01,true);assert.equal(updateGesture(g,t(0,0),.01,false),'');
});
test('full charge and bounded launch energy, 16 matched trials',()=>{
 for(const hz of [120,240])for(const tuned of [false,true])for(const period of [.65,.9,1.3,1.7]){
  const m=createPlant({...presetParams('rider002'),...(tuned?{linkStiffness:120,linkDamping:3.3,rake:35,reach:.17,ratio:114.5,torqueLimit:64,sensitivity:1.65}:{})});
  for(let i=0;i<60*hz&&m.overdrive.stored<CAPACITY-1e-8;i++)step(m,inp(i/hz,period),1/hz);
  const r=m.overdrive;assert.ok(r.stored>CAPACITY-.001);const pre=speed(m);assert.ok(launch(m));assert.equal(launch(m),false);
  let peak=pre;for(let i=0;i<5*hz;i++){step(m,idle,1/hz);peak=Math.max(peak,speed(m));assert.ok(r.stored>=0&&r.stored<=CAPACITY+1e-8);assert.ok(Math.abs(r.harvested-r.stored-r.delivered-r.loss)<1e-6);assert.ok(Math.abs(audit(m).closure)<.1);}
  assert.ok(peak>pre+.5);assert.ok(Math.abs(r.delivered-CAPACITY*EFF)<.001);assert.ok(!r.boost);
 }
});
test('disabled observer does not move plant differently and cannot discharge',()=>{
 const m=createPlant(presetParams('rider002')),b=baseCreate(presetParams('rider002'));m.overdrive.enabled=false;
 for(let i=0;i<4800;i++){const u=inp(i/240,1.3);step(m,u,1/240);baseStep(b,u,1/240);}
 assert.equal(JSON.stringify([m.q,m.v,m.ledger]),JSON.stringify([b.q,b.v,b.ledger]));assert.equal(m.overdrive.stored,0);assert.equal(launch(m),false);
});

test('relaxed gesture accepts shorter spread and asymmetric return during pumping',()=>{
 const g=createGesture(),t=(x,y,u=0)=>[{active:true,x,u},{active:true,x:y,u:-u}];
 let ev=[];for(let i=0;i<14;i++)ev.push(updateGesture(g,t(.5,-.5,.45),.01,true));
 assert.equal(ev.filter(x=>x==='armed').length,1);
 assert.equal(updateGesture(g,t(.24,-.27,.8),.01,true),'fire');
});
test('charged stationary rider can deliberately launch, conserving energy',()=>{
 const m=createPlant(presetParams('rider002'));
 for(let i=0;i<4800;i++)step(m,inp(i/240,.9),1/240);
 for(let i=0;i<2400;i++)step(m,idle,1/240);
 assert.ok(speed(m)<.6);assert.ok(m.overdrive.stored>=MIN_CHARGE);
 const old=m.overdrive.stored;assert.ok(launch(m));
 let peak=0;for(let i=0;i<240;i++){step(m,idle,1/240);peak=Math.max(peak,speed(m));}
 assert.ok(peak>1);assert.ok(m.overdrive.delivered<=old*EFF+1e-6);
 assert.ok(Math.abs(audit(m).closure)<.1);
});

test('sustained discharge adds meaningful distance versus matched coast',()=>{
 for(const period of [.65,.9,1.3,1.7]){
  const m=createPlant(presetParams('rider002'));
  for(let i=0;i<60*240&&m.overdrive.stored<CAPACITY-1e-8;i++)step(m,inp(i/240,period),1/240);
  const b=baseCreate(m.p);b.q=[...m.q];b.v=[...m.v];b.ledger={...m.ledger};b.time=m.time;b.torque=[...m.torque];
  assert.ok(launch(m));let extra=0,duration=0;
  for(let i=0;i<1200;i++){step(m,idle,1/240);baseStep(b,idle,1/240);extra+=(speed(m)-speed(b))/240;if(m.overdrive.boost)duration+=1/240;}
  assert.ok(extra>10);assert.ok(duration>1.1);assert.ok(m.overdrive.output===0);
 }
});

test('partial discharge preserves reserve and energy ledger',()=>{
 const m=createPlant(presetParams('rider002'));
 for(let i=0;i<60*240&&m.overdrive.stored<CAPACITY-1e-8;i++)step(m,inp(i/240,.9),1/240);
 const before=m.overdrive.stored;
 assert.ok(launch(m,{fraction:.5,powerScale:.65}));
 for(let i=0;i<1200;i++){step(m,idle,1/240);assert.ok(Math.abs(audit(m).closure)<.1);}
 assert.ok(Math.abs(m.overdrive.stored-before*.5)<.001);
 assert.ok(Math.abs(m.overdrive.delivered-before*.5*EFF)<.001);
});
