import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlant,presetParams,step,speed,snapshot,restore} from '../caster/plant.mjs';
import {mixBias,intentInput,mixAdditive,modeInput,ADDITIVE_GAIN} from './intent.mjs';
const raw=[{engaged:true,u:.7},{engaged:true,u:-.3}];
test('neutral and disabled preserve input identity; release is not steered',()=>{
 assert.equal(intentInput(raw,0),raw); assert.equal(intentInput(raw,.8,false),raw);
 const released=[raw[0],{engaged:false,u:0}]; assert.equal(intentInput(released,1),released);
});
test('bounded output',()=>{for(let i=-100;i<=100;i++){let a=[{engaged:true,u:i/100},{engaged:true,u:-i/100}];for(let x of [-1,0,1])assert.ok(intentInput(a,x).every(i=>Math.abs(i.u)<=1));}});
test('paired directional sweep',()=>{
 let passed=0,total=0,minimum=1;
 for(const period of [.65,.9,1.3,1.7])for(const phase of [0,Math.PI/4])for(const start of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  const m=createPlant(presetParams('rider002'));
  const tick=(i,b)=>{const a=2*Math.PI*i/240/period+start;step(m,mixBias([{engaged:true,u:.85*Math.sin(a)},{engaged:true,u:.85*Math.sin(a+phase)}],b),1/240);};
  for(let i=0;i<960;i++)tick(i,0);const s=snapshot(m), runs=[];
  for(const b of [-.25,0,.25]){restore(m,s);let d=0;for(let i=960;i<1920;i++){tick(i,b);d+=speed(m)/240;}runs.push({a:Math.atan2(m.q[1]-s.q[1],m.q[0]-s.q[0]),d});}
  const deg=x=>Math.atan2(Math.sin(x),Math.cos(x))*180/Math.PI;
  const lo=deg(runs[0].a-runs[1].a),hi=deg(runs[2].a-runs[1].a),keep=Math.min(runs[0].d,runs[2].d)/runs[1].d;
  assert.ok(lo<0&&hi>0);minimum=Math.min(minimum,keep);total++;if(lo< -10&&hi>10&&keep>.7)passed++;
 }
 assert.equal(total,32);assert.ok(passed>=28);assert.ok(minimum>.84);
 console.log({total,passed,minimum});
});

test('C preserves neutral and release; bounded additive mapping',()=>{
  assert.equal(modeInput(raw,0,'C'),raw);
  assert.equal(modeInput(raw,1,'A'),raw);
  const released=[raw[0],{engaged:false,u:0}];
  assert.equal(modeInput(released,1,'C'),released);
  for(let i=-100;i<=100;i++){const a=[{engaged:true,u:i/100},{engaged:true,u:-i/100}];for(const x of [-1,0,1])assert.ok(modeInput(a,x,'C').every(j=>Math.abs(j.u)<=1));}
  const a=mixAdditive([{engaged:true,u:.1},{engaged:true,u:-.1}],.2);
  assert.ok(Math.abs(a[0].u-.3)<1e-12);assert.ok(Math.abs(a[1].u-.1)<1e-12);
});
test('C versus B, development and separate holdout fixtures',()=>{
 const deg=x=>Math.atan2(Math.sin(x),Math.cos(x))*180/Math.PI;
 for(const holdout of [false,true]){
  const totals={B:[],C:[]};
  for(const amp of (holdout?[.7,.95]:[.85,1]))for(const period of (holdout?[.75,1.1,1.5,1.9]:[.65,.9,1.3,1.7]))for(const phase of (holdout?[-Math.PI/4,Math.PI/2]:[0,Math.PI/4]))for(const start of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   const m=createPlant(presetParams('rider002'));
   const tick=(i,b,mode)=>{const a=2*Math.PI*i/240/period+start;let raw=[{engaged:true,u:amp*Math.sin(a)},{engaged:true,u:amp*Math.sin(a+phase)}];step(m,mode==='B'?mixBias(raw,b):mixAdditive(raw,b),1/240);};
   for(let i=0;i<960;i++)tick(i,0,'B');const s=snapshot(m);
   for(const mode of ['B','C']){
    const g=mode==='B'?.25:ADDITIVE_GAIN,runs=[];
    for(const b of [-g,0,g]){restore(m,s);let d=0;for(let i=960;i<1920;i++){tick(i,b,mode);d+=speed(m)/240;}runs.push({a:Math.atan2(m.q[1]-s.q[1],m.q[0]-s.q[0]),d});}
    totals[mode].push({lo:deg(runs[0].a-runs[1].a),hi:deg(runs[2].a-runs[1].a),ret:Math.min(runs[0].d,runs[2].d)/runs[1].d});
   }
  }
  const summary=Object.fromEntries(Object.entries(totals).map(([m,r])=>[m,{sign:r.filter(x=>x.lo<0&&x.hi>0).length,strong:r.filter(x=>x.lo< -10&&x.hi>10).length,mean:r.reduce((s,x)=>s+x.ret,0)/r.length}]));
  assert.equal(summary.C.sign,64);assert.ok(summary.C.strong>summary.B.strong);assert.ok(summary.C.mean>summary.B.mean);
  console.log({holdout,summary});
 }
});
