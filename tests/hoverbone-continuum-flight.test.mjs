import test from 'node:test';
import assert from 'node:assert/strict';
import {createContinuumLock,createContinuumRider} from '../experiments/hoverbone-atlas/continuum-flight.mjs';
import {STEP} from '../experiments/reincarnation/continuum-rider.mjs';
const A='bone-a',B='bone-b',C='bone-c';
function fake(){
 let id=A,p=[0,0,0],calls=0,airborne=false;
 const choices=[{target:B},{target:C}];
 return {choices,r:{currentBone:()=>id,pose:()=>({P:p}),get airborne(){return airborne;},magneticTransfer(T,q){calls++;if(q.target===B)return {ok:false,reason:'MAGNETIC PATH OBSTRUCTED'};airborne=true;return {ok:true,to:C};}},move:()=>{p=[.01,0,0];},calls:()=>calls};
}
test('one candidate per step; failed route cannot launch; second route admitted',()=>{
 const f=fake(),lock=createContinuumLock({discover:()=>f.choices});
 assert.equal(lock.start({},f.r),true);
 assert.equal(lock.step({},f.r),null);assert.equal(f.calls(),1);assert.equal(lock.state.state,'locking');
 assert.equal(lock.step({},f.r).to,C);assert.equal(f.calls(),2);assert.equal(lock.state.state,'launched');assert.equal(lock.preview.target,C);
 assert.equal(lock.step({},f.r),null);assert.equal(f.calls(),2);
});
test('position change invalidates pending lock before solver call',()=>{
 const f=fake(),lock=createContinuumLock({discover:()=>f.choices});
 lock.start({},f.r);f.move();assert.equal(lock.step({},f.r),null);
 assert.equal(f.calls(),0);assert.equal(lock.state.reason,'CONTACT CHANGED');
});
test('empty discovery and cancellation fail closed',()=>{
 const f=fake(),lock=createContinuumLock({discover:()=>[]});
 assert.equal(lock.start({},f.r),false);assert.equal(lock.state.state,'unavailable');
 lock.cancel('USER');assert.equal(lock.state.state,'idle');assert.equal(lock.preview,null);
});
function fixture(){
 const parts=[{id:A,min:[-.2,0,-.2],max:[.2,0,.2]},{id:B,min:[.35,0,-.2],max:[.75,0,.2]}];
 const world={ray(o,d,limit){
  if(Math.abs(d[1])<1e-12)return null;const t=-o[1]/d[1];if(t<0||t>limit)return null;
  const point=o.map((x,i)=>x+d[i]*t),p=parts.find(p=>point[0]>=p.min[0]&&point[0]<=p.max[0]&&point[2]>=p.min[2]&&point[2]<=p.max[2]);
  return p?{id:p.id,point,normal:[0,1,0],distance:t}:null;
 }};
 const T={id:'fixture',parts,world,scale:4,surface:{}};
 const r=createContinuumRider(T,{id:A,point:[0,0,0],normal:[0,1,0],forward:[1,0,0]});
 return {T,r};
}
test('real rider: rejects wrong world, same bone, unknown bone, and stale point without movement',()=>{
 const {T,r}=fixture(),before=r.pose();
 const q={target:B,point:[.55,0,0],normal:[0,1,0]};
 assert.equal(r.currentBone(),A);
 assert.equal(r.magneticTransfer({...T,world:{}},q).reason,'TERRITORY CHANGED');
 assert.equal(r.magneticTransfer(T,{...q,target:A}).reason,'INVALID BONE TARGET');
 assert.equal(r.magneticTransfer(T,{...q,target:C}).reason,'INVALID BONE TARGET');
 assert.equal(r.magneticTransfer(T,{...q,point:[.25,0,0]}).reason,'RECEIVING SURFACE CHANGED');
 assert.deepEqual(r.pose(),before);assert.equal(r.airborne,false);
});
test('real rider: admitted transfer between separated flat surfaces, probe is nonmutating',()=>{
 const {T,r}=fixture(),q={target:B,point:[.55,0,0],normal:[0,1,0],lift:1};
 const before=r.pose(),probe=r.magneticTransfer(T,{...q,probe:true});
 assert.equal(probe.ok,true,probe.reason);assert.deepEqual(r.pose(),before);assert.equal(r.airborne,false);
 const result=r.magneticTransfer(T,q);assert.equal(result.ok,true,result.reason);assert.equal(r.airborne,true);
 for(let i=0;i<Math.ceil(result.duration/STEP)+2&&r.airborne;i++)r.step([{engaged:false},{engaged:false}],STEP);
 assert.equal(r.airborne,false);assert.equal(r.currentBone(),B);assert.equal(r.transferState.phase,'landed');assert.ok(r.regions().every(x=>x.supported));
});
