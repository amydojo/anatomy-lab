// CONTINUUM 003 — compatibility adapter: physical bones remain independent;
// a deterministic composite provides the existing archive/export triangle namespace.
import {loadContinuum,atContinuum,qualifyStarts,candidateBones,bounds} from './continuum-territory.mjs';
import {sha256} from './territory.mjs';
import {createContinuumRider,createContinuumLock} from './continuum-flight.mjs';
import {STEP} from '../reincarnation/continuum-rider.mjs';
import {FOOTPRINT} from './terrain-intel.mjs';
const ID='continuum-thorax-pilot',PART='continuum-thorax-pilot-composite';
export const TERRITORIES={[ID]:{id:ID,part:PART,name:'THORAX',feature:'T4–T6',blurb:'Three vertebrae and six ribs in shared anatomical space.'}};
export const PRESETS={MACRO:4,PARK:8,MONUMENT:16};
export const evidence={storage:'bundled',asset:null,spawns:[],trials:[]};
export const chooseAsset=async()=>ID;
let cached=null;
export function compositeOf(parts,index){
 const nv=parts.reduce((n,p)=>n+p.positions.length/3,0),nt=parts.reduce((n,p)=>n+p.indices.length/3,0);
 const positions=new Float32Array(nv*3),indices=new Uint32Array(nt*3),ranges=[];
 let v=0,t=0;
 for(const p of parts){
  positions.set(p.positions,v*3);
  for(let k=0;k<p.indices.length;k++)indices[t*3+k]=p.indices[k]+v;
  ranges.push({id:p.id,start:t,end:t+p.indices.length/3,min:p.min,max:p.max});
  v+=p.positions.length/3;t+=p.indices.length/3;
 }
 const mesh={id:PART,name:'Thorax',category:'Bone',color:[.87,.81,.70],positions,indices,...bounds(parts)};
 const namespace={
  locate(id,q,tol=4e-6){
   if(id!==PART)return index.locate(id,q,tol);
   let best=null;
   for(const r of ranges){
    if(q.some((x,i)=>x<r.min[i]-tol||x>r.max[i]+tol))continue;
    const hit=index.locate(r.id,q,tol);
    if(hit&&(!best||hit.dist<best.dist))best={...hit,tri:hit.tri+r.start,bone:r.id};
   }
   return best;
  },
  point(id,tri,bary){
   if(id!==PART)return index.point(id,tri,bary);
   const r=ranges.find(r=>tri>=r.start&&tri<r.end);if(!r)throw Error('Unknown composite triangle');
   return index.point(r.id,tri-r.start,bary);
  }
 };
 return {mesh,namespace,ranges};
}
export async function loadTerritory(id,env){
 if(id!==ID)throw Error('Unknown territory');
 if(cached)return cached;
 const physical=await loadContinuum(env),{mesh,namespace,ranges}=compositeOf(physical.parts,physical.index);
 const digest=await sha256(new TextEncoder().encode(JSON.stringify({version:1,parts:physical.parts.map(p=>[p.id,physical.digests[p.id]]),origin:physical.transform.o})));
 evidence.asset=digest;
 cached={...physical,physical,def:TERRITORIES[ID],parts:[mesh],bones:physical.parts,index:namespace,digests:{[PART]:digest},assets:{...physical.assets,boneRanges:ranges},unitConversion:{auPerSourceMm:0.005,plantMetresPerAu:1/.085}};
 return cached;
}
export function at(base,scale){
 const physical=atContinuum(base.physical,scale);
 return {...base,physical,scale,world:physical.world,transform:physical.transform,identity:{...physical.identity,part:PART,digest:base.digests[PART],assets:base.assets,unitConversion:base.unitConversion}};
}
const spawnCache=new Map();
export function namedSpawns(T){
 if(!spawnCache.has(T.scale))spawnCache.set(T.scale,qualifyStarts(T.physical,{samples:160,maxPerBone:1}).map(s=>({name:shortBone(s.bone),spawn:{...s.spawn,name:shortBone(s.bone)}})));
 const starts=spawnCache.get(T.scale);evidence.spawns=starts.map(s=>s.spawn.id);return starts;
}
export function shortBone(id){
 if(!id)return '—';return String(id).replace('bonehub-vhf-vertebra_','').replace('bonehub-vhf-rib_','RIB ').replace('_left',' L').replace('_right',' R').toUpperCase();
}
export function trial(T,spawn){
 const r=createContinuumRider(T.physical,spawn);let maxIntrusion=-Infinity;
 for(let k=0;k<24;k++){r.step([{engaged:false},{engaged:false}],STEP);maxIntrusion=Math.max(maxIntrusion,r.intrusion());}
 const result={maxIntrusion,displacement:0,supported:r.regions().every(g=>g.supported)};evidence.trials.push(result);return result;
}
export function createRide(T,spawn,{enabled=true}={}){
 const r=createContinuumRider(T.physical,spawn),m=r.m,baseAudit=r.audit.bind(r);
 m.overdrive.enabled=enabled;
 r.cancelDischarge=()=>{m.overdrive.boost=false;m.overdrive.output=0;};
 r.audit=()=>{const a=baseAudit(),od=m.overdrive;return {...a,rolling:a.rolling-od.harvested,dissipated:a.dissipated-od.harvested+od.loss,closure:a.closure+od.harvested-od.loss-od.stored,grossRolling:a.rolling,stored:od.stored,harvested:od.harvested,delivered:od.delivered,conversionLoss:od.loss};};
 return r;
}
export function neighbors(T,r){return candidateBones(T.physical,r.currentBone(),r.pose().P,FOOTPRINT*T.scale*2.5);}
export function createMagnet(){
 const lock=createContinuumLock();
 return {start:(T,r,target)=>lock.start(T.physical,r,{target,samples:160,maxPerBone:5}),step:(T,r)=>lock.step(T.physical,r),cancel:why=>lock.cancel(why),get preview(){return lock.preview;},get state(){const s=lock.state;return {...s,why:s.reason};}};
}
