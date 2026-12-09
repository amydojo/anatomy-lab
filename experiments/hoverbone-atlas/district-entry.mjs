// Candidate list: offline center-path screening on exact ADJACENCY GLB at 8x,
// 650 J discharge, stationary launch. Not proof of board clearance.
import {createResonantRider} from './district-resonant-rider.mjs';
import {STEP} from '../reincarnation/rider.mjs';
import {validateSpawn} from './terrain-intel.mjs';
const seeds=[[-0.100903,-0.316556,13],[-0.100903,-0.316556,14],[-0.100903,-0.213406,13],[-0.100903,-0.213406,14],[-0.100903,-0.110256,13],[-0.100903,-0.110256,14],[-0.100903,-0.007106,13],[-0.100903,-0.007106,14],[-0.100903,0.096043,13],[-0.01614,-0.316556,13],[-0.01614,-0.316556,14],[-0.01614,-0.213406,13],[-0.01614,-0.213406,14],[-0.01614,-0.110256,13],[-0.01614,-0.110256,14],[-0.01614,-0.007106,13],[0.068623,-0.832305,3],[0.068623,-0.729155,4],[0.068623,-0.626006,4],[0.068623,-0.522856,4],[0.068623,-0.419706,12],[0.068623,-0.419706,13],[0.068623,-0.419706,14],[0.068623,-0.316556,12],[0.068623,-0.316556,13],[0.068623,-0.316556,14],[0.068623,-0.213406,12],[0.068623,-0.213406,13],[0.068623,-0.213406,14],[0.068623,-0.110256,12],[0.068623,-0.110256,13],[0.068623,-0.007106,12],[0.068623,-0.007106,13],[0.068623,0.096043,13],[0.153386,-0.729155,4],[0.153386,-0.729155,5],[0.153386,-0.626006,4],[0.153386,-0.626006,5],[0.153386,-0.419706,12],[0.153386,-0.419706,13],[0.153386,-0.419706,14],[0.153386,-0.316556,12],[0.153386,-0.316556,13],[0.153386,-0.213406,12],[0.153386,-0.213406,13],[0.153386,-0.110256,12],[0.153386,-0.110256,13],[0.153386,-0.007106,12],[0.153386,-0.007106,13],[0.153386,0.096043,12],[0.153386,0.096043,13],[0.238149,-0.935455,4],[0.238149,-0.935455,5],[0.238149,-0.832305,4],[0.238149,-0.832305,5],[0.238149,-0.729155,4],[0.238149,-0.729155,5],[0.238149,-0.626006,5],[0.238149,-0.419706,11],[0.238149,-0.419706,12],[0.238149,-0.419706,13],[0.238149,-0.316556,12],[0.238149,-0.316556,13],[0.238149,-0.213406,12],[0.238149,-0.213406,13],[0.238149,-0.110256,12],[0.238149,-0.110256,13],[0.238149,-0.007106,12],[0.238149,-0.007106,13],[0.322912,-0.935455,4],[0.322912,-0.626006,5],[0.322912,-0.419706,12],[0.322912,-0.316556,11],[0.322912,-0.316556,12],[0.322912,-0.213406,11],[0.322912,-0.213406,12],[0.322912,-0.110256,11],[0.322912,-0.110256,12],[0.407675,-0.626006,5],[0.407675,-0.626006,6],[0.407675,-0.522856,5],[0.407675,-0.522856,6],[0.492438,-1.141755,5],[0.492438,-1.038605,5],[0.492438,-0.935455,5],[0.492438,-0.832305,5],[0.492438,-0.832305,6],[0.492438,-0.729155,5],[0.492438,-0.729155,6],[0.492438,-0.626006,5],[0.492438,-0.626006,6]];
const idle=[{engaged:false},{engaged:false}];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>{const l=Math.hypot(...a);return l>1e-9?a.map(x=>x/l):null;};
export function schoolRider(T,spawn){const r=createResonantRider({world:T.world,surface:T.surface,spawn},{enabled:true});r.m.overdrive.stored=800;return r;}
export async function qualifySchool(T,onProgress=()=>{},yieldWork=()=>new Promise(r=>setTimeout(r,0))){
 if(!['pair','arch','full'].includes(T.id)||T.scale!==8)throw Error('Entry launch qualification requires a dental specimen at PARK 8×.');
 const report={tested:0,centerCandidates:seeds.length,refusals:{},admitted:null};
 const refuse=s=>report.refusals[s]=(report.refusals[s]||0)+1;
 // Prefer broad, flat crown normals. Exact world ray supplies positions and normals.
 const pool=[];
 for(const [x,z,k] of seeds){
   const hit=T.world.ray([x,2,z],[0,-1,0],4);
   if(!hit||hit.normal[1]<.35)continue;
   const n=unit(hit.normal),d=[Math.cos(k*Math.PI/8),0,Math.sin(k*Math.PI/8)],f=unit(d.map((v,i)=>v-dot(d,n)*n[i]));
   if(!f)continue;
   pool.push({id:T.def.part,point:hit.point.slice(),normal:n,forward:f,name:'FLIGHT SCHOOL',rank:n[1]});
 }
 pool.sort((a,b)=>b.rank-a.rank);
 for(const spawn of pool){
   report.tested++;
   if(report.tested%3===1){onProgress(report);await yieldWork();}
   if(!validateSpawn(T,spawn).ok){refuse('SPAWN');continue;}
   const r=schoolRider(T,spawn);
   const admitted=r.launchTransfer(T,{practice:true});
   if(!admitted.ok){refuse(admitted.reason);continue;}
   let count=0;const path=[r.pose().P.slice()];
   while(r.airborne&&count<480){r.step(idle,STEP);count++;if(count%8===0||!r.airborne)path.push(r.pose().P.slice());}
   const state=r.transferState;
   const safe=!r.airborne&&state.phase==='landed'&&state.from!==state.to&&r.regions().every(g=>g.supported)&&r.intrusion()<=0&&r.pose().P.every(Number.isFinite);
   if(!safe){refuse('RECAPTURE');continue;}
   report.admitted={spawn,path,from:state.from,to:state.to,seconds:count*STEP,spent:admitted.spent,contact:r.regions().map(g=>g.supported),intrusion:r.intrusion()};
   onProgress(report);return report;
 }
 onProgress(report);return report;
}
