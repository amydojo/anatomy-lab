// DIRECTOR 003 / INVITATION. Geometry-informed editorial choices only.
import {boundsOf,eyeOf} from './director.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a);
const unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dist=(a,b)=>len(sub(a,b));
const tangent=(v,n)=>unit(sub(v,mul(n,dot(v,n))),[0,0,1]);
export function sampleBounds(T){
 const pts=[];for(const p of T.parts){const P=p.positions;if(!P)continue;const stride=Math.max(1,Math.floor(P.length/3/1800));for(let i=0;i<P.length/3;i+=stride)pts.push([P[i*3]*T.scale,P[i*3+1]*T.scale,P[i*3+2]*T.scale]);}return pts;
}
function sight(world,p,eye){const d=sub(eye,p),L=len(d);return L>.006&&!world.ray(add(p,mul(unit(d),.004)),unit(d),Math.max(0,L-.008));}
export function fitReveal(T,live,trail,vertices=sampleBounds(T)){
 const {center,radius:R}=boundsOf(T),front=T.faceSign||1;
 const samples=trail.filter((_,i)=>i%Math.max(1,Math.ceil(trail.length/90))===0);
 // Candidate eye-socket region is an anterior depth depression, not a labelled
 // anatomical segmentation. Prefer angles that keep actual trails visible.
 const aspect=live.width/live.height,base=Math.min(live.width/3.25,live.height/live.frameSpan);
 let best=null;
 for(const az of [-.85,-.55,-.27,.27,.55,.85]){
  const dir=unit([az,.13,front]),eye=add(center,mul(dir,R*3.3)),back=dir,right=unit(cross([0,1,0],back)),up=unit(cross(back,right));
  let sx=0,sy=0;
  for(const p of vertices){const q=sub(p,center),w=1-dot(q,back)/(R*3.3);if(w<=.1)continue;sx=Math.max(sx,Math.abs(dot(q,right)/w));sy=Math.max(sy,Math.abs(dot(q,up)/w));}
  if(!sx||!sy){sx=R;sy=R;}
  const zoom=Math.min(live.width*.43/(base*sx),live.height*.40/(base*sy));
  let seen=0,frontSeen=0;
  for(const p of samples)if(sight(T.world,p,eye)){seen++;if((p[2]-center[2])*front>R*.18)frontSeen++;}
  const score=seen+frontSeen*1.7-Math.abs(az)*1.5;
  if(!best||score>best.score)best={score,seen,frontSeen,sampleCount:samples.length,camera:{...live,target:{x:center[0],y:center[1],z:center[2]},marrowBasis:[...right,...up,...back],marrowDistance:R*3.3,zoom,anchorX:.5,anchorY:aspect>1?.49:.43}};
 }
 return best;
}
// Probe only plausible tangent directions from already admitted named spawns.
// A corridor is a short sequence of supported footprint centres, not a guarantee
// of future rider locomotion. All proposed spawn orientations use validateSpawn.
export function chooseDeparture(T,spawns,trail,validate){
 let best=null;const sampled=trail.filter((_,i)=>i%Math.max(1,Math.ceil(trail.length/240))===0);
 for(const item of spawns){
  const s=item.spawn,n=unit(s.normal),f=tangent(s.forward,n),side=unit(cross(n,f));
  for(const a of [-.8,-.4,0,.4,.8]){
   const forward=unit(add(mul(f,Math.cos(a)),mul(side,Math.sin(a)))),candidate={...s,forward,name:item.name};
   let p=s.point,normal=n,points=[],ridge=0,ok=true;
   for(let k=0;k<7;k++){
    const step=tangent(forward,normal),q=add(p,mul(step,.036)),h=T.world.ray(add(q,mul(normal,.045)),mul(normal,-1),.09);
    if(!h||h.id!==s.id||dot(h.normal,normal)<.68){ok=false;break;}
    const next=h.point,nn=unit(h.normal);ridge+=Math.max(0,dot(sub(next,p),normal))+.014*(1-dot(nn,normal));points.push(next);p=next;normal=nn;
   }
   if(!ok)continue;
   const near=sampled.length?Math.min(...points.map(q=>Math.min(...sampled.map(v=>dist(q,v))))):Infinity;
   if(near<.075)continue;
   const score=ridge+Math.min(.25,near)*.22+(item.name==='FRONTAL'?.025:0);
   if(!best||score>best.score){const v=validate(T,candidate);if(v.ok)best={spawn:candidate,target:p,score,clearance:near,probedPoints:points.length,ridge};}
  }
 }
 return best;
}
