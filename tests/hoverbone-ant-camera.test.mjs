import test from 'node:test';
import assert from 'node:assert/strict';
import {extent,fitOverview,createAntCamera} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const T={scale:8,parts:[{min:[-.6,-.3,-.2],max:[.6,.3,.2]}],world:{ray:()=>null}};
const camera=(width,height)=>({width,height,frameSpan:3.25,target:{x:1,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5});
test('all world bounds fit within portrait and landscape safe framing',()=>{
 for(const [w,h] of [[390,844],[844,390],[320,568],[1440,900]]){
  const live=camera(w,h),region=extent(T),c=fitOverview(live,region,[0,.6,.8]);
  for(const p of region.corners){const [x,y,d]=project(c,p,w,h);assert.ok(d>0);assert.ok(x>=.069&&x<=.931);assert.ok(y>=.164&&y<=.81);}
 }
});
test('off mode exactly preserves live camera, toggle returns without mutating inputs',()=>{
 const ant=createAntCamera(),live=camera(390,844),copy=structuredClone(live),p=[1,0,0];
 assert.deepEqual(ant.frame(live,T,p,.016),live);
 ant.toggle();for(let i=0;i<60;i++)ant.frame(live,T,p,1/60);
 assert.equal(ant.state.amount,1);assert.deepEqual(live,copy);
 ant.toggle();let out;for(let i=0;i<60;i++)out=ant.frame(live,T,p,1/60);
 assert.deepEqual(out,live);
});
test('temporary peek and optional flight widen do not latch manual mode',()=>{
 const ant=createAntCamera(),live=camera(390,844),p=[1,0,0];ant.setHeld(true);
 for(let i=0;i<60;i++)ant.frame(live,T,p,1/60);
 assert.equal(ant.state.amount,1);assert.equal(ant.state.manual,false);
 ant.setHeld(false);for(let i=0;i<60;i++)ant.frame(live,T,p,1/60);
 assert.equal(ant.state.amount,0);
 ant.setAuto(true);for(let i=0;i<60;i++)ant.frame(live,T,p,1/60,{airborne:true,path:[[1,0,0],[2,0,0]]});
 assert.equal(ant.state.amount,1);assert.equal(ant.state.manual,false);
 for(let i=0;i<60;i++)ant.frame(live,T,p,1/60);assert.equal(ant.state.amount,0);
});
test('rider moves across fixed overview; marker projects the actual position',()=>{
 const ant=createAntCamera(),live=camera(390,844);ant.toggle();
 let c;for(let i=0;i<60;i++)c=ant.frame(live,T,[0,0,0],1/60);
 const a=ant.marker(c,[0,0,0],[1,0,0]);const c2=ant.frame(live,T,[1,0,0],1/60);
 const b=ant.marker(c2,[1,0,0],[1,0,0]);assert.deepEqual(c.target,c2.target);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>1);assert.ok(b.pixels>0);
 const q=project(c2,[1,0,0],390,844);assert.equal(b.x,q[0]*390);assert.equal(b.y,q[1]*844);
});
