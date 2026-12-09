// Run with node experiments/hoverbone-atlas/qualify-continuum.mjs [scale].
// Measures actual source assets, not a proxy terrain. No route is claimed
// until the rider accepts the sampled envelope and completes its flight.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import '../../assets/atlas/vhf-source.js';
import '../../assets/atlas/marrow.js';
import '../../assets/atlas/marrow-surface.js';
import {loadContinuum,atContinuum,qualifyStarts} from './continuum-territory.mjs';
import {createContinuumRider,receivingCandidates} from './continuum-flight.mjs';
import {STEP} from '../reincarnation/continuum-rider.mjs';
const root=new URL('../../',import.meta.url);
const scale=Number(process.argv[2]||8);
if(![4,8,16].includes(scale))throw Error('Choose scale 4, 8 or 16');
const fetchBytes=async path=>{
 const b=await readFile(fileURLToPath(new URL(path.replace(/^\//,''),root)));
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const base=await loadContinuum({VHF:globalThis.BodyVHF,Marrow:globalThis.BodyMarrow,MarrowSurface:globalThis.BodyMarrowSurface,fetchBytes,onProgress:s=>console.error(s)});
const T=atContinuum(base,scale),starts=qualifyStarts(T,{samples:160,maxPerBone:1});
const report={scale,triangles:T.triangles,bones:T.parts.map(p=>p.id),registration:T.registration,starts:starts.map(s=>s.bone),trials:[]};
for(const {bone,spawn} of starts){
 const r=createContinuumRider(T,spawn);
 const candidates=receivingCandidates(T,r,{samples:240,maxPerBone:4});
 const trial={from:bone,candidates:candidates.length,refusals:{},completed:null};
 for(const q of candidates.slice(0,24)){
  const result=r.magneticTransfer(T,q);
  if(!result.ok){trial.refusals[result.reason]=(trial.refusals[result.reason]||0)+1;continue;}
  for(let i=0;i<Math.ceil(result.duration/STEP)+2&&r.airborne;i++)r.step([{engaged:false},{engaged:false}],STEP);
  trial.completed={to:result.to,duration:result.duration,landed:!r.airborne&&r.currentBone()===result.to,supported:r.regions().every(g=>g.supported),intrusion:r.intrusion()};
  break;
 }
 report.trials.push(trial);console.error('Trial',bone,trial.completed??trial.refusals);
}
console.log(JSON.stringify(report,null,2));
if(!report.trials.some(t=>t.completed?.landed&&t.completed.supported&&t.completed.intrusion<=0))process.exitCode=1;
