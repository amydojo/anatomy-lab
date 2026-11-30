/* GYROSCOPE 003 — targeted exact-asset sampled-state replay.
 * Run in the repository checkout: node scripts/replay_gyroscope_003_anatomy.mjs <convergence-evidence.json> <motion.json> > results.json
 * Input files are recovered historical artifacts 15284043751 and 15297279643.
 * No continuous motion is invented across recorded gaps. This is not a render/video,
 * a physical iPhone acceptance test, or a full swept-volume proof.
 */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import '../assets/atlas/marrow-ride.js';
import '../assets/atlas/marrow.js';
import '../assets/atlas/vhf-source.js';
const M=globalThis.BodyMarrow,V=globalThis.BodyVHF;
const source='assets/atlas/marrow-surface.js',refs=['3cb0f301edfa3be9d0a41f705ce498c2f58e2370','3532aa99b0df2813888532521260420ed7652281'];
const variants=[...refs.map(r=>execFileSync('git',['show',r+':'+source],{encoding:'utf8'})),fs.readFileSync(source,'utf8')].map(src=>{const env={};new Function('globalThis',src)(env);return env.BodyMarrowSurface;});
const root='assets/atlas/vhf/axis/v1/',sha=b=>createHash('sha256').update(b).digest('hex'),raw=fs.readFileSync(root+'manifest.json'),manifest=JSON.parse(raw);
if(sha(raw)!=='2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7')throw Error('Source manifest mismatch');
const axes={cranial:3,iliac:0,dorsal:1,costal:1,vertebral:1,lumbar:0},cache=new Map();
function region(axis){if(!cache.has(axis)){const parts=manifest.structures.filter(s=>V.axisIncludes(s,axis)).flatMap(s=>{const b=fs.readFileSync(root+s.file);if(b.length!==s.bytes||sha(b)!==s.sha256)throw Error('Source asset mismatch: '+s.file);return V.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{structures:[{...s,tissue:'Bone'}]},true,true);});cache.set(axis,parts);}return cache.get(axis);}
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-12,len(a))),clamp=x=>Math.max(-1,Math.min(1,x)),angle=(a,b)=>Math.acos(clamp((dot(a,b)-1)/2)),q95=a=>a.length?a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*.95)]:null;
function project(b,n,h){if(!b||!h)return null;const R=b.slice(0,3),U=b.slice(3,6),B=b.slice(6,9),den=dot(n,B);if(Math.abs(den)<=.22)return null;const screen=add(mul(R,h[0]),mul(U,h[1])),t=sub(screen,mul(B,dot(n,screen)/den));return len(t)>.1?unit(t):null;}
function rows(frames){return frames.map(q=>({t:q.t/1000,state:{...q,f:q.visualF||q.f,frame:q.f,syncAim:q.aim,edgeBlocked:q.blocked},handle:q.intent?.handle,revision:q.intent?.revision,recordedCamera:q.camera}));}
function routeRows(poses){return poses.map((q,j)=>{const p=q.p,r=q.pose.r,v=j?mul(sub(p,poses[j-1].p),120/(q.step-poses[j-1].step)):[0,0,0];return {t:q.step/120,state:{p,n:r.slice(3,6),f:r.slice(6,9),frame:r.slice(6,9),v,ground:true,glide:false,edgeBlocked:len(v)<.002},handle:null,revision:null,phase:q.phase};});}
function replay(items,axis,index){const world=M.collision(region(axis),null,true),c={width:390,height:660,frameSpan:3.25},S=variants[index];let rig=null,prev=null,priorTime=null,priorVel=0,priorAcc=0,gaps=0,records=[];
 for(const f of items){const dt=priorTime===null?1/60:f.t-priorTime,reset=!rig||dt>.251||dt<=0;if(reset){if(rig)gaps++;rig=S.rig(f.state,world,{continuous:index!==0,pathPlanning:index===2});prev=null;priorVel=priorAcc=0;}
  const elapsed=reset?1/60:dt,before=performance.now(),q=rig.step(f.state,{anchor:'contact',contactTracking:'optical',lookahead:true,pathPlanning:index===2,steering:!!f.handle},elapsed,null,c),ms=performance.now()-before;
  const step=prev?angle(prev.basis,q.basis):null,velocity=step===null?null:step/elapsed,acc=velocity===null?null:(velocity-priorVel)/elapsed,jerk=acc===null?null:(acc-priorAcc)/elapsed,eye=add(q.target,mul(q.basis.slice(6,9),q.distance));
  const normal=f.state.contactNormal||f.state.n,h=f.handle,nav=project(q.navigationBasis||q.basis,normal,h),display=project(q.basis,normal,h);
  // Vehicle proxy witness rays, not pixel visibility or full exact vehicle mesh.
  const witnesses=[f.state.p,add(f.state.p,mul(f.state.f,.035)),add(f.state.p,mul(f.state.f,-.035)),add(f.state.p,mul(f.state.n,.012))];let visible=0;
  for(const w of witnesses){const d=sub(eye,w),l=len(d);const hit=l>.001?world.ray(w,unit(d),l):null;if(!hit||hit.distance>=l-.001)visible++;}
  records.push({t:f.t,reset,dt,step,velocity,acc,jerk,ms,eye,phase:f.phase||null,revision:f.revision,navValid:h?!!nav:null,displayValid:h?!!display:null,headingMismatch:nav&&display?Math.acos(clamp(dot(nav,display))):null,witnessVisible:visible,camera:q});
  if(velocity!==null)priorVel=velocity;if(acc!==null)priorAcc=acc;prev=q;priorTime=f.t;
 }
 const valid=k=>records.map(q=>q[k]).filter(Number.isFinite),max=k=>valid(k).length?Math.max(...valid(k)):null;
 return {summary:{samples:records.length,gaps,matchedIntervals:records.filter(x=>!x.reset).length,cutFlags:records.filter(x=>x.camera.safetyCut).length,proxyUnframed:records.filter(x=>!x.camera.framed).length,segmentProxyFailures:records.filter(x=>x.camera.path?.segmentClear===false).length,maxStepRad:max('step'),peakAngularRadPerSec:max('velocity'),accelerationP95:q95(valid('acc').map(Math.abs)),jerkP95:q95(valid('jerk').map(Math.abs)),navInvalid:records.filter(x=>x.navValid===false).length,maxHeadingMismatchRad:max('headingMismatch'),cameraCpuP95Ms:q95(valid('ms')),proxyWitnessOccluded:records.filter(x=>x.witnessVisible<4).length,rayStats:world.stats()},records};
}
const [desktopPath,routePath]=process.argv.slice(2);if(!desktopPath||!routePath)throw Error('Provide extracted convergence-evidence.json and motion.json');
const desktop=JSON.parse(fs.readFileSync(desktopPath,'utf8')),route=JSON.parse(fs.readFileSync(routePath,'utf8')).trials.find(x=>x.mode==='baseline');
const inputs=desktop.filter(x=>x.phase==='ride'&&Object.hasOwn(axes,x.id)).map(x=>({label:'desktop-'+x.id,axis:axes[x.id],items:rows(x.trace.frames)}));inputs.push({label:'cranial-reconstructed-route',axis:3,items:routeRows(route.poses)});
const report={sourceArtifacts:[15284043751,15297279643],sourceDigests:[sha(fs.readFileSync(desktopPath)),sha(fs.readFileSync(routePath))],references:refs,manifest:sha(raw),limitations:'Sampled actual desktop poses and reconstructed route; 251ms gaps reset rig, no physical interpolation, no matched render recordings, exact anatomical mesh ray queries with approximate vehicle witnesses, CPU timing includes camera call only and depends on host, not mobile qualification. Cranial geometry includes mandible, but not a separately qualified mandible route.',trials:[]};
for(const x of inputs)for(let index=0;index<3;index++)report.trials.push({label:x.label,variant:['original','002','003'][index],...replay(x.items,x.axis,index)});
console.log(JSON.stringify(report,null,2));
