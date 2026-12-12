import {writeFileSync} from 'node:fs';
import {load} from './node.mjs';
import {company} from './company.mjs';
import {triangleIndex} from '../territory.mjs';
import {afterburnPose} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {sub} from './conductor.mjs';
const [count=6,scale=10,radius=.53,drive=.55,spread=.245,z=-.089,x=-.006,seconds=20,K=.084,bloom=.055]=process.argv.slice(2).map(Number);
const T=await load(scale),C=company(T,count,{radius,drive,spread,z,x,K,bloom,duration:seconds}),index=triangleIndex([T.part]);
const frames=[],anchors=[],joints=[],order=[],dist=Array(count).fill(0),previous=C.cast.map(({r})=>r.pose().P);
let minGap=99,loss=0,intrusion=0,maxRadius=0,unanchored=0,maxStep=0,maxJump=0,maxInput=0;
const last=[];
for(let k=0;k<240*seconds;k++){
 const inputs=C.step();const P=C.cast.map(a=>a.r.pose().P);
 const phase=C.score.dancers.map(p=>p.phase);
 order.push(Math.hypot(...[Math.sin,Math.cos].map(f=>phase.reduce((s,p)=>s+f(p),0)/count)));
 joints.push(C.cast.map(({r})=>r.m.q[3]));
 for(const [i,{r,spin}] of C.cast.entries()){
 const regions=r.regions(),b=r.board();
 maxInput=Math.max(maxInput,...inputs[i].map(c=>Math.abs(c.u)));
 if(regions.length!==2||regions.some(c=>!c.supported))loss++;
 intrusion=Math.max(intrusion,r.intrusion());
 if(![...P[i],...r.m.q,...r.m.v].every(Number.isFinite))throw Error('nonfinite');
 for(let j=0;j<i;j++)minGap=Math.min(minGap,Math.hypot(...sub(P[i],P[j])));
 for(const d of b.decks)maxRadius=Math.max(maxRadius,Math.hypot(...sub(d.hinge,P[i]))+.021,Math.hypot(...sub(d.pod,P[i]))+.005);
 const delta=Math.hypot(...sub(P[i],previous[i]));dist[i]+=delta;maxStep=Math.max(maxStep,delta);previous[i]=P[i];
 if(k%4!==3)continue;
 const pose=afterburnPose(r,T.world,spin,0);
 frames.push(...P[i],...pose.up,...b.decks.flatMap(d=>d.pod));
 for(const [j,c] of regions.entries()){
  if(!c.supported)continue;
  const a=index.locate(T.part.id,c.point.map(v=>v/scale));
  if(!a)unanchored++;else anchors.push(a.tri,...a.bary);
  const idx=2*i+j;if(last[idx])maxJump=Math.max(maxJump,Math.hypot(...sub(last[idx],c.point)));last[idx]=c.point;
  frames.push(...c.point,...c.normal)
 }
 for(const m of pose.matrices)frames.push(...m);
 }
}
function correlation(start,end){
 const y=joints.slice(start*240,end*240),pairs=[];
 for(let i=1;i<count;i++)for(let j=0;j<i;j++){
 const mean=i=>y.reduce((s,a)=>s+a[i],0)/y.length;
 const u=mean(i),v=mean(j),cov=(i,j,u,v)=>y.reduce((s,a)=>s+(a[i]-u)*(a[j]-v),0);
 pairs.push(cov(i,j,u,v)/Math.sqrt(cov(i,i,u,u)*cov(j,j,v,v)))
 }
 return pairs.reduce((s,x)=>s+x,0)/pairs.length
}
const report={count,scale,radius,drive,spread,z,x,seconds,K,bloom,origin:C.origin.point,minGap,maxRadius,loss,intrusion,unanchored,maxStep,maxJump,maxInput,dist,anchors:anchors.length/4,
 order:[3,9,seconds].map(t=>order[t*240-1]),correlation:[[1,3],[8,10],[seconds-2,seconds]].map(a=>correlation(...a)),
 stats:C.cast.map(({r})=>({held:r.stats.held,pinned:r.stats.pinned,rejected:r.stats.rejected,closure:Math.abs(r.audit().closure)/Math.max(1,r.audit().work)}))};
const ok=frames.every(Number.isFinite)&&frames.length===184*count*60*seconds&&minGap>Math.max(.085,maxRadius*2)&&!loss&&!unanchored&&intrusion<=1e-6&&maxJump<.025&&maxStep<.01&&maxInput<=1&&Math.min(...dist)>1&&report.stats.every(a=>!a.held&&!a.pinned&&!a.rejected&&a.closure<.001);
console.log(JSON.stringify({...report,ok}));
if(!ok)process.exitCode=1;
else if(process.env.TAKE){
 const file=process.env.TAKE;
 writeFileSync(file+'.json',JSON.stringify(report));writeFileSync(file+'.bin',new Float32Array(frames));writeFileSync(file+'.anchors',new Float32Array(anchors))
}
