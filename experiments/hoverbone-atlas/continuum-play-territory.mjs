// CONTINUUM 003 — compatibility adapter: physical bones remain independent;
// a deterministic composite provides the existing archive/export triangle namespace.
import {loadContinuum,atContinuum,qualifyStarts,candidateBones,bounds,PILOT_IDS,THORAX_IDS,AXIS_IDS,BASIN_IDS,PELVIS_IDS,SHOULDER_IDS,GATE_IDS,SHOULDER_PARK_IDS,FEMUR_IDS,FEMUR_GATE_IDS,LEG_PARK_IDS,CRANIAL_IDS,CRANIAL_GATE_IDS,CRANIAL_PARK_IDS,ARM_IDS,ARM_GATE_IDS,ARM_PARK_IDS,LOWER_LEG_IDS,LEG_GATE_IDS,KNEE_PARK_IDS,HAND_IDS,HAND_GATE_IDS,HAND_PARK_IDS,HAND_ENTRY_IDS,FOOT_IDS,FOOT_GATE_IDS,FOOT_PARK_IDS,FOOT_ENTRY_IDS} from './continuum-territory.mjs';
import {sha256} from './territory.mjs';
import {createContinuumRider,createContinuumLock} from './continuum-flight.mjs';
import {STEP} from '../reincarnation/continuum-rider.mjs';
import {FOOTPRINT} from './terrain-intel.mjs';
export const PILOT='continuum-thorax-pilot',THORAX='continuum-thorax-full',AXIS='continuum-axis',BASIN='continuum-basin',PELVIS='continuum-pelvis',GATE='continuum-shoulder-gate',SHOULDER_PARK='continuum-shoulder-park',FEMUR_GATE='continuum-femur-gate',LEG_PARK='continuum-leg-park',CRANIAL_GATE='continuum-cranial-gate',CRANIAL_PARK='continuum-cranial-park',ARM_GATE='continuum-arm-gate',ARM_PARK='continuum-arm-park',LEG_GATE='continuum-leg-gate',KNEE_PARK='continuum-knee-park',HAND_GATE='continuum-hand-gate',HAND_PARK='continuum-hand-park',FOOT_GATE='continuum-foot-gate',FOOT_PARK='continuum-foot-park';
const ID=PILOT,PART=PILOT+'-composite';
export const TERRITORIES={
 [FOOT_GATE]:{id:FOOT_GATE,part:FOOT_GATE+'-composite',name:'FOOT GATE',feature:'SKULL–TOES',blurb:'Complete recovered specimen inventory · 143 structures.'},
 [FOOT_PARK]:{id:FOOT_PARK,part:FOOT_PARK+'-composite',name:'FOOT PARK',feature:'LOCAL PARK',blurb:'Both feet plus tibiae and fibulae · 38 structures.'},
 [HAND_GATE]:{id:HAND_GATE,part:HAND_GATE+'-composite',name:'HAND GATE',feature:'SKULL–ANKLES + HANDS',blurb:'Both hands extend the connected world · 109 structures.'},
 [HAND_PARK]:{id:HAND_PARK,part:HAND_PARK+'-composite',name:'HAND PARK',feature:'LOCAL PARK',blurb:'Both hands plus radii and ulnae · 40 structures.'},
 [LEG_GATE]:{id:LEG_GATE,part:LEG_GATE+'-composite',name:'LEG GATE',feature:'SKULL–ANKLES',blurb:'Bilateral tibiae, fibulae and patellae · 73 structures.'},
 [KNEE_PARK]:{id:KNEE_PARK,part:KNEE_PARK+'-composite',name:'KNEE PARK',feature:'LOCAL PARK',blurb:'Both femurs, patellae, tibiae and fibulae · 8 structures.'},
 [ARM_GATE]:{id:ARM_GATE,part:ARM_GATE+'-composite',name:'ARM GATE',feature:'SKULL–WRISTS',blurb:'Both humeri, radii and ulnae extend the connected world · 67 structures.'},
 [ARM_PARK]:{id:ARM_PARK,part:ARM_PARK+'-composite',name:'ARM PARK',feature:'LOCAL PARK',blurb:'Bilateral arms and shoulder girdles, sternum and T1 · 12 structures.'},
 [CRANIAL_GATE]:{id:CRANIAL_GATE,part:CRANIAL_GATE+'-composite',name:'CRANIAL GATE',feature:'SKULL–FEMURS',blurb:'Complete pinned axial source inventory · 61 structures.'},
 [CRANIAL_PARK]:{id:CRANIAL_PARK,part:CRANIAL_PARK+'-composite',name:'CRANIAL PARK',feature:'LOCAL PARK',blurb:'Cranium/maxilla, mandible and C1–C3 · 5 structures.'},
 [FEMUR_GATE]:{id:FEMUR_GATE,part:FEMUR_GATE+'-composite',name:'FEMUR GATE',feature:'C1–FEMURS',blurb:'SHOULDER GATE plus both femurs · 59 structures.'},
 [LEG_PARK]:{id:LEG_PARK,part:LEG_PARK+'-composite',name:'LEG PARK',feature:'LOCAL PARK',blurb:'Both femurs, hips and sacrum · 5 structures.'},
 [GATE]:{id:GATE,part:GATE+'-composite',name:'SHOULDER GATE',feature:'C1–PELVIS',blurb:'BASIN plus bilateral shoulder girdles · 57 structures.'},
 [SHOULDER_PARK]:{id:SHOULDER_PARK,part:SHOULDER_PARK+'-composite',name:'SHOULDER PARK',feature:'LOCAL PARK',blurb:'Clavicles, scapulae and upper thoracic context · 24 structures.'},
 [BASIN]:{id:BASIN,part:BASIN+'-composite',name:'BASIN',feature:'C1–PELVIS',blurb:'AXIS plus both hip bones · 53 structures in shared space.'},
 [PELVIS]:{id:PELVIS,part:PELVIS+'-composite',name:'PELVIS',feature:'LOCAL PARK',blurb:'Both hip bones and sacrum · focused pelvic playground.'},
 [AXIS]:{id:AXIS,part:AXIS+'-composite',name:'AXIS',feature:'C1–SACRUM',blurb:'Full source spinal column, rib cage and sternum · 51 structures.'},
 [THORAX]:{id:THORAX,part:THORAX+'-composite',name:'THORAX',feature:'T1–T12',blurb:'24 ribs, 12 vertebrae and sternum · one shared world.'},
 [PILOT]:{id:PILOT,part:PART,name:'THORAX',feature:'T4–T6',blurb:'Original nine-bone playground.'}
};
export function inventoryFor(id){if(id===FOOT_GATE)return FOOT_GATE_IDS.slice();if(id===FOOT_PARK)return FOOT_PARK_IDS.slice();if(id===HAND_GATE)return HAND_GATE_IDS.slice();if(id===HAND_PARK)return HAND_PARK_IDS.slice();if(id===LEG_GATE)return LEG_GATE_IDS.slice();if(id===KNEE_PARK)return KNEE_PARK_IDS.slice();if(id===ARM_GATE)return ARM_GATE_IDS.slice();if(id===ARM_PARK)return ARM_PARK_IDS.slice();if(id===CRANIAL_GATE)return CRANIAL_GATE_IDS.slice();if(id===CRANIAL_PARK)return CRANIAL_PARK_IDS.slice();if(id===FEMUR_GATE)return FEMUR_GATE_IDS.slice();if(id===LEG_PARK)return LEG_PARK_IDS.slice();if(id===GATE)return GATE_IDS.slice();if(id===SHOULDER_PARK)return SHOULDER_PARK_IDS.slice();if(id===BASIN)return BASIN_IDS.slice();if(id===PELVIS)return PELVIS_IDS.slice();if(id===AXIS)return AXIS_IDS.slice();if(id===THORAX)return THORAX_IDS.slice();if(id===PILOT)return PILOT_IDS.slice();throw Error('Unknown territory');}
export function entryBones(id){if(id===FOOT_GATE)return [...FOOT_ENTRY_IDS,...entryBones(HAND_GATE).filter(x=>!FOOT_ENTRY_IDS.includes(x))];if(id===FOOT_PARK)return FOOT_ENTRY_IDS.slice();if(id===HAND_GATE)return [...HAND_ENTRY_IDS,...entryBones(LEG_GATE).filter(x=>!HAND_ENTRY_IDS.includes(x))];if(id===HAND_PARK)return HAND_ENTRY_IDS.slice();if(id===LEG_GATE)return [...LOWER_LEG_IDS,...entryBones(ARM_GATE)];if(id===KNEE_PARK)return [...LOWER_LEG_IDS,...KNEE_PARK_IDS.filter(x=>!LOWER_LEG_IDS.includes(x))];if(id===ARM_GATE)return [...ARM_IDS,...entryBones(CRANIAL_GATE)];if(id===ARM_PARK)return ARM_PARK_IDS.slice();if(id===CRANIAL_GATE)return [...CRANIAL_PARK_IDS,...entryBones(FEMUR_GATE).filter(x=>!CRANIAL_PARK_IDS.includes(x))];if(id===CRANIAL_PARK)return CRANIAL_PARK_IDS.slice();if(id===FEMUR_GATE)return [...FEMUR_IDS,'bonehub-vhf-hip_left','bonehub-vhf-hip_right','bonehub-vhf-sacrum',...entryBones(GATE).filter(x=>!LEG_PARK_IDS.includes(x))];if(id===LEG_PARK)return [...FEMUR_IDS,...PELVIS_IDS];if(id===GATE)return [...SHOULDER_IDS,...entryBones(BASIN)];if(id===SHOULDER_PARK)return [...SHOULDER_IDS,'bonehub-vhf-sternum','bonehub-vhf-vertebra_c7','bonehub-vhf-vertebra_t1',...PILOT_IDS];if(id===BASIN)return ['bonehub-vhf-hip_left','bonehub-vhf-hip_right','bonehub-vhf-sacrum',...entryBones(AXIS).filter(x=>x!=='bonehub-vhf-sacrum')];if(id===AXIS)return ['bonehub-vhf-vertebra_c1','bonehub-vhf-vertebra_c4','bonehub-vhf-vertebra_c7','bonehub-vhf-vertebra_t1',...PILOT_IDS,'bonehub-vhf-vertebra_t12','bonehub-vhf-vertebra_l1','bonehub-vhf-vertebra_l3','bonehub-vhf-vertebra_l6','bonehub-vhf-sacrum','bonehub-vhf-sternum'];return id===THORAX?[...PILOT_IDS,'bonehub-vhf-sternum','bonehub-vhf-vertebra_t1','bonehub-vhf-vertebra_t12','bonehub-vhf-rib_1_left','bonehub-vhf-rib_1_right','bonehub-vhf-rib_10_left','bonehub-vhf-rib_10_right']:inventoryFor(id);}
export const PRESETS={MACRO:4,PARK:8,MONUMENT:16};
export const evidence={storage:'bundled',asset:null,spawns:[],trials:[]};
export const chooseAsset=async()=>FOOT_PARK;
let cached=null;
export function compositeOf(parts,index,partId=PART){
 const nv=parts.reduce((n,p)=>n+p.positions.length/3,0),nt=parts.reduce((n,p)=>n+p.indices.length/3,0);
 const positions=new Float32Array(nv*3),indices=new Uint32Array(nt*3),ranges=[];
 let v=0,t=0;
 for(const p of parts){
  positions.set(p.positions,v*3);
  for(let k=0;k<p.indices.length;k++)indices[t*3+k]=p.indices[k]+v;
  ranges.push({id:p.id,start:t,end:t+p.indices.length/3,min:p.min,max:p.max});
  v+=p.positions.length/3;t+=p.indices.length/3;
 }
 const mesh={id:partId,name:partId===FOOT_GATE+'-composite'?'Foot Gate':partId===FOOT_PARK+'-composite'?'Foot Park':partId===HAND_GATE+'-composite'?'Hand Gate':partId===HAND_PARK+'-composite'?'Hand Park':partId===LEG_GATE+'-composite'?'Leg Gate':partId===KNEE_PARK+'-composite'?'Knee Park':partId===ARM_GATE+'-composite'?'Arm Gate':partId===ARM_PARK+'-composite'?'Arm Park':partId===CRANIAL_GATE+'-composite'?'Cranial Gate':partId===CRANIAL_PARK+'-composite'?'Cranial Park':partId===FEMUR_GATE+'-composite'?'Femur Gate':partId===LEG_PARK+'-composite'?'Leg Park':partId===GATE+'-composite'?'Shoulder Gate':partId===SHOULDER_PARK+'-composite'?'Shoulder Park':partId===BASIN+'-composite'?'Basin':partId===PELVIS+'-composite'?'Pelvis':partId===AXIS+'-composite'?'Axis':'Thorax',category:'Bone',color:[.87,.81,.70],positions,indices,...bounds(parts)};
 const namespace={
  locate(id,q,tol=4e-6){
   if(id!==partId)return index.locate(id,q,tol);
   let best=null;
   for(const r of ranges){
    if(q.some((x,i)=>x<r.min[i]-tol||x>r.max[i]+tol))continue;
    const hit=index.locate(r.id,q,tol);
    if(hit&&(!best||hit.dist<best.dist))best={...hit,tri:hit.tri+r.start,bone:r.id};
   }
   return best;
  },
  point(id,tri,bary){
   if(id!==partId)return index.point(id,tri,bary);
   const r=ranges.find(r=>tri>=r.start&&tri<r.end);if(!r)throw Error('Unknown composite triangle');
   return index.point(r.id,tri-r.start,bary);
  }
 };
 return {mesh,namespace,ranges};
}
export async function loadTerritory(id,env){
 const def=TERRITORIES[id];if(!def)throw Error('Unknown territory');
 if(cached?.id===id)return cached;
 const physical=await loadContinuum(env,{ids:inventoryFor(id),id}),{mesh,namespace,ranges}=compositeOf(physical.parts,physical.index,def.part);
 const digest=await sha256(new TextEncoder().encode(JSON.stringify({version:1,parts:physical.parts.map(p=>[p.id,physical.digests[p.id]]),origin:physical.transform.o})));
 evidence.asset=digest;
 cached={...physical,physical,def,parts:[mesh],bones:physical.parts,index:namespace,digests:{[def.part]:digest},assets:{...physical.assets,boneRanges:ranges},unitConversion:{auPerSourceMm:0.005,plantMetresPerAu:1/.085}};
 return cached;
}
export function at(base,scale){
 const physical=atContinuum(base.physical,scale);
 return {...base,physical,scale,world:physical.world,transform:physical.transform,identity:{...physical.identity,part:base.def.part,digest:base.digests[base.def.part],assets:base.assets,unitConversion:base.unitConversion}};
}
const spawnCache=new Map();
export function namedSpawns(T){return spawnCache.get(T.id+':'+T.scale)||[];}
export async function prepareSpawns(T,onProgress=()=>{}){
 const key=T.id+':'+T.scale;
 if(!spawnCache.has(key)){
  const ids=entryBones(T.id),starts=[];
  for(const [i,id] of ids.entries()){
   onProgress('Checking entry '+(i+1)+' / '+ids.length);
   const found=qualifyStarts(T.physical,{samples:160,maxPerBone:1,boneIds:[id]});
   starts.push(...found.map(s=>({name:shortBone(s.bone),spawn:{...s.spawn,name:shortBone(s.bone)}})));
   await new Promise(r=>setTimeout(r,0));
  }
  spawnCache.set(key,starts);
 }
 const starts=spawnCache.get(key);evidence.spawns=starts.map(s=>s.spawn.id);return starts;
}
export function shortBone(id){
 if(FOOT_IDS.includes(id))return id.replace('bonehub-vhf-','').replace('phalange_foot_','TOE ').replace('metatarsal_','METATARSAL ').replace(/_left$/,' L').replace(/_right$/,' R').replaceAll('_',' ').toUpperCase();
 if(HAND_IDS.includes(id))return id.replace('bonehub-vhf-','').replace('phalange_hand_','DIGIT ').replace('metacarpal_','METACARPAL ').replace(/_left$/,' L').replace(/_right$/,' R').toUpperCase();
 if(!id)return '—';return String(id).replace('bonehub-vhf-skull_cranial_maxilla','CRANIUM').replace('bonehub-vhf-skull_mandible','MANDIBLE').replace('bonehub-vhf-tibia_','TIBIA ').replace('bonehub-vhf-fibula_','FIBULA ').replace('bonehub-vhf-patella_','PATELLA ').replace('bonehub-vhf-humerus_','HUMERUS ').replace('bonehub-vhf-radius_','RADIUS ').replace('bonehub-vhf-ulna_','ULNA ').replace('bonehub-vhf-femur_','FEMUR ').replace('bonehub-vhf-clavicle_','CLAVICLE ').replace('bonehub-vhf-scapula_','SCAPULA ').replace('bonehub-vhf-hip_','HIP ').replace('bonehub-vhf-sacrum','SACRUM').replace('bonehub-vhf-sternum','STERNUM').replace('bonehub-vhf-vertebra_','').replace('bonehub-vhf-rib_','RIB ').replace('_left',' L').replace('_right',' R').replace('HIP left','HIP L').replace('HIP right','HIP R').replace('CLAVICLE left','CLAVICLE L').replace('CLAVICLE right','CLAVICLE R').replace('SCAPULA left','SCAPULA L').replace('SCAPULA right','SCAPULA R').replace('FEMUR left','FEMUR L').replace('FEMUR right','FEMUR R').replace(/(HUMERUS|RADIUS|ULNA|TIBIA|FIBULA|PATELLA) left/g,'$1 L').replace(/(HUMERUS|RADIUS|ULNA|TIBIA|FIBULA|PATELLA) right/g,'$1 R').toUpperCase();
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
