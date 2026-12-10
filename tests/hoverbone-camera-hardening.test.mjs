import test from 'node:test';
import assert from 'node:assert/strict';
import {createCameraGuard,HARDENING} from '../experiments/hoverbone-atlas/camera-hardening.mjs';
import {turnAngle} from '../experiments/hoverbone-atlas/continuity.mjs';
const basis=[1,0,0,0,1,0,0,0,1],opposite=[-1,0,0,0,1,0,0,0,-1],rows=b=>[b.slice(0,3),b.slice(3,6),b.slice(6,9)];
const cam=(b=basis,d=.3,z=8)=>({marrowBasis:b,marrowDistance:d,zoom:z,target:{x:0,y:0,z:0},width:390,height:844,frameSpan:3.25,anchorX:.5,anchorY:.45});
const p=[0,0,0],n=[0,1,0],marks=[p,[.03,0,0],[-.03,0,0]],opts={p,n,marks,dt:1/60,meta:{territory:'fixture'}};
test('alternating 180 degree rig snaps and collision dolly collapse remain bounded',()=>{
 const g=createCameraGuard(),o={...opts,world:{ray:()=>null}};let c=g.frame(cam(),o);
 for(let i=0;i<120;i++){const old=c;c=g.frame(cam(i%2?opposite:basis,i%2?.007:.3,i%2?300:8),o);
 assert.ok(turnAngle(rows(old.marrowBasis),rows(c.marrowBasis))<=HARDENING.turnRate/60+1e-8);
 assert.ok(Math.abs(Math.log(c.marrowDistance/old.marrowDistance))<=HARDENING.dollyRate/60+1e-8);
 assert.ok(Math.abs(Math.log(c.zoom/old.zoom))<=HARDENING.lensRate/60+1e-8);}
 assert.ok(c.marrowDistance>=HARDENING.minDistance);
});
test('blocked view opens immediately, brief clearing does not flicker, sustained clearing releases',()=>{
 let blocked=false;const g=createCameraGuard(),o={...opts,world:{ray:()=>blocked?{}:null}};g.frame(cam(),o);blocked=true;g.frame(cam(),o);assert.equal(g.ghost,1);blocked=false;
 for(let i=0;i<10;i++)g.frame(cam(),o);assert.equal(g.ghost,1);assert.equal(g.last.locked,true);
 blocked=true;g.frame(cam(),o);blocked=false;for(let i=0;i<50;i++)g.frame(cam(),o);assert.equal(g.ghost,0);assert.equal(g.last.locked,false);
});
test('zero delta, invalid candidate, mode suspension, near-plane and trace retention',()=>{
 const g=createCameraGuard({trace:true}),o={...opts,world:{ray:()=>null}};g.frame(cam(),o);g.frame(cam(opposite),{...o,dt:0});assert.ok(g.last.turn<1e-7);
 assert.ok(Number.isFinite(g.frame({...cam(),zoom:NaN},o).zoom));assert.equal(g.report().counts.invalid,1);
 g.suspend();assert.equal(g.last,null);assert.ok(g.report().samples.length);const c=g.frame(cam(basis,.007,100),o);assert.equal(c.marrowDistance,HARDENING.minDistance);assert.ok(Math.abs(c.zoom*c.marrowDistance-.7)<1e-9);
});
