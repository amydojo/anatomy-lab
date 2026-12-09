// CONTINUUM 002 — destination discovery independent of anatomical numbering.
// Candidate discovery is read-only; the isolated rider alone admits flight.
import {candidateBones} from './continuum-territory.mjs';
import {vertexNormals,probe,FOOTPRINT} from './terrain-intel.mjs';
import {createRider} from '../reincarnation/continuum-rider.mjs';
import {reservoir,launch,settleOverdrive} from '../caster-overdrive/mechanics.mjs';
import {STEP} from '../reincarnation/continuum-rider.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
export function createContinuumRider(T,spawn){
 const r=createRider({world:T.world,surface:T.surface,spawn}),m=r.m,step=r.step.bind(r);
 m.overdrive=reservoir();m.overdrive.enabled=true;
 r.launch=profile=>launch(m,profile);
 r.step=(input,dt=STEP)=>{
  const rolling=m.ledger.rolling,work=m.ledger.work,rejected=r.stats.rejected,held=r.stats.held,pinned=r.stats.pinned,wasAir=r.airborne;
  step(input,dt);
  if(wasAir||r.airborne||!m.overdrive.enabled)return;
  if(r.stats.rejected!==rejected||r.stats.held!==held||r.stats.pinned!==pinned||!r.regions().every(c=>c.supported)){m.overdrive.boost=false;m.overdrive.output=0;return;}
  settleOverdrive(m,input,dt,rolling,work);
 };
 return r;
}
const normalCache=new WeakMap();
export function receivingCandidates(T,r,{target=null,samples=240,maxPerBone=8}={}){
 const from=r.currentBone(),pose=r.pose(),p=pose.P,reach=FOOTPRINT*T.scale*2.5;
 const targets=candidateBones(T,from,p,reach).filter(x=>target===null||target===x.id),out=[];
 for(const {id} of targets){
  const part=T.parts.find(p=>p.id===id);let ns=normalCache.get(part);if(!ns){ns=vertexNormals(part);normalCache.set(part,ns);}
  const count=part.positions.length/3,stride=Math.max(1,Math.floor(count/samples)),pool=[];
  for(let i=0;i<count;i+=stride){
   const q=Array.from(part.positions.subarray(i*3,i*3+3),v=>v*T.scale),raw=Array.from(ns.subarray(i*3,i*3+3)),l=len(raw);
   if(l<.5||len(sub(q,p))>reach)continue;
   const n=mul(raw,1/l),h=T.world.ray(add(q,mul(n,.012)),mul(n,-1),.025);
   if(!h||h.id!==id||len(sub(h.point,q))>.003||dot(h.normal,n)<.8)continue;
   const distance=len(sub(h.point,p));if(distance<.025||distance>reach)continue;
   const quality=probe(T.world,h,FOOTPRINT/2,8);
   if(quality.support<.94||quality.maxTurnDeg>=55||quality.clearance<=.03)continue;
   pool.push({target:id,point:h.point.slice(),normal:h.normal.slice(),distance,rank:distance+quality.maxTurnDeg*.001});
  }
  pool.sort((a,b)=>a.rank-b.rank);
  const spread=[];
  for(const q of pool){if(spread.some(x=>len(sub(q.point,x.point))<FOOTPRINT*.5))continue;spread.push(q);if(spread.length>=maxPerBone)break;}
  out.push(...spread);
 }
 return out.sort((a,b)=>a.rank-b.rank||a.target.localeCompare(b.target)).flatMap(q=>[1,1.45,.72,2].map(lift=>({...q,lift})));
}
export function createContinuumLock({discover=receivingCandidates}={}){
 let choices=[],cursor=0,from=null,state='idle',reason='',admitted=null,origin=null;
 return {
  start(T,r,options={}){
   this.cancel();if(r.airborne)return false;
   from=r.currentBone();if(!from){reason='NO CONTACT';return false;}
   origin=r.pose().P.slice();choices=discover(T,r,options);state=choices.length?'locking':'unavailable';reason=choices.length?'':'NO RECEIVING SURFACE';return state==='locking';
  },
  step(T,r){
   if(state!=='locking')return null;
   if(r.airborne||r.currentBone()!==from||len(sub(r.pose().P,origin))>.002){this.cancel('CONTACT CHANGED');return null;}
   const q=choices[cursor++];if(!q){state='unavailable';reason='NO CLEAR ROUTE';return null;}
   const result=r.magneticTransfer(T,q);
   if(result.ok){state='launched';admitted={...q};return result;}
   reason=result.reason;
   if(cursor>=choices.length||['SETTLE CONTACT','NO SURFACE CONTACT','GROUND DISCHARGE ACTIVE','TERRITORY CHANGED'].includes(reason))state='unavailable';
   return null;
  },
  cancel(why=''){choices=[];cursor=0;from=null;origin=null;admitted=null;state='idle';reason=why;},
  get preview(){return state==='launched'?admitted:state==='locking'?choices[cursor]??null:null;},
  get state(){return {state,from,checked:cursor,total:choices.length,reason};}
 };
}
