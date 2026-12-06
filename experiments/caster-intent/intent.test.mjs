import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlant,presetParams,step,speed,snapshot,restore} from '../caster/plant.mjs';
import {mixBias,intentInput} from './intent.mjs';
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
