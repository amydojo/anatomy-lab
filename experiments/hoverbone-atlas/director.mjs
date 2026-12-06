// DIRECTOR / OVERTURE — presentation only; no plant or input authority.
import {turnAngle,turnToward} from './continuity.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice();
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),logmix=(a,b,t)=>Math.exp(Math.log(Math.max(1e-5,a))*(1-t)+Math.log(Math.max(1e-5,b))*t);
const rows=m=>[m.slice(0,3),m.slice(3,6),m.slice(6,9)];
const arr=p=>[p.x,p.y,p.z],obj=p=>({x:p[0],y:p[1],z:p[2]});
export function copyCamera(c){return {...c,target:{...c.target},marrowBasis:[...c.marrowBasis]};}
export function eyeOf(c){return add(arr(c.target),mul(c.marrowBasis.slice(6,9),c.marrowDistance));}
function camera(eye,target,up,zoom,ride,anchorY=.5){
 const back=unit(sub(eye,target)),r0=cross(up,back),right=unit(r0,unit(cross([0,0,1],back),[1,0,0])),vertical=unit(cross(back,right));
 return {...ride,target:obj(target),marrowBasis:[...right,...vertical,...back],marrowDistance:Math.max(.01,len(sub(eye,target))),zoom,anchorX:.5,anchorY};
}
export function blendCamera(a,b,t){
 t=clamp(t);if(t<=0)return copyCamera(a);if(t>=1)return copyCamera(b);
 const A=rows(a.marrowBasis),B=rows(b.marrowBasis),angle=turnAngle(A,B);
 const basis=angle<1e-7?A:turnToward(A,B,angle*t);
 return {...b,target:obj(mix(arr(a.target),arr(b.target),t)),marrowBasis:basis.flat(),marrowDistance:logmix(a.marrowDistance,b.marrowDistance,t),zoom:logmix(a.zoom,b.zoom,t),anchorX:a.anchorX+(b.anchorX-a.anchorX)*t,anchorY:a.anchorY+(b.anchorY-a.anchorY)*t,frameSpan:a.frameSpan+(b.frameSpan-a.frameSpan)*t};
}
export function boundsOf(T){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of T.parts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.min[i]*T.scale);hi[i]=Math.max(hi[i],p.max[i]*T.scale);}
 const center=mix(lo,hi,.5);return {center,radius:Math.max(.06,len(sub(hi,lo))*.5)};
}
function segmentClear(world,a,b){const d=sub(b,a),L=len(d);return L<1e-7||!world.ray(a,mul(d,1/L),L+.003);}
function sightClear(world,c,p){const e=eyeOf(c),d=sub(p,e),L=len(d);return L<.008||!world.ray(e,mul(d,1/L),L-.006);}
function outward(radial,side,angle){return unit(add(mul(radial,Math.cos(angle)),mul(side,Math.sin(angle))));}
export const DURATION=14;
export function createDirector({T,pose,ride,world=T.world}){
 const {center,radius:R}=boundsOf(T),p=pose.P.slice(),n=unit(pose.N),rad=unit(sub(p,center),n),f=unit(pose.E1,[0,0,1]);
 // Frontward profile, selected relative to the source's face sign, not screen axes.
 const front=[0,0,T.faceSign||1],side=unit(sub(front,mul(rad,dot(front,rad))),f);
 const up=unit(mix([0,1,0],rad,.15)),right=unit(cross(n,f),[1,0,0]);
 const nearTarget=add(sub(p,mul(n,.009)),mul(f,.034));
 // The macro eye remains on the exterior side of the actual spawn.
 const macro=cam=>camera(add(add(p,mul(n,.065)),mul(right,.046)),nearTarget,n,38,cam,.53);
 const wide=(cam,a)=>camera(add(center,mul(outward(rad,side,a),R*4.1)),center,up,1.24/R,cam,.49);
 const close=cam=>camera(add(add(p,mul(n,.105)),mul(f,-.11)),add(p,mul(n,.006)),n,16,cam,.54);
 const compose=(t,cam)=>{
  const A=macro(cam),B=wide(cam,.80),C=wide(cam,1.10),D=close(cam);
  // Eye paths follow exterior arcs, not Cartesian chords through anatomy.
  if(t<2.6){
   const u=smooth(t/2.6);return camera(add(eyeOf(A),mul(f,.012*u)),add(nearTarget,mul(f,.012*u)),n,38,cam,.53);
  }
  if(t<6.4){
   const u=smooth((t-2.6)/3.8),a=eyeOf(A),end=eyeOf(B);
   const da=unit(sub(a,center)),db=unit(sub(end,center)),dir=unit(mix(da,db,u),rad);
   const e=add(center,mul(dir,logmix(len(sub(a,center)),len(sub(end,center)),u)));
   return camera(e,mix(nearTarget,center,u),unit(mix(n,up,u)),logmix(38,1.24/R,u),cam,.53-.04*u);
  }
  if(t<8.8)return wide(cam,.80+.30*smooth((t-6.4)/2.4));
  if(t<11.6){
   const u=smooth((t-8.8)/2.8),a=eyeOf(C),b=eyeOf(D),dir=unit(mix(unit(sub(a,center)),unit(sub(b,center)),u),rad);
   const e=add(center,mul(dir,logmix(len(sub(a,center)),len(sub(b,center)),u)));
   return camera(e,mix(center,arr(D.target),u),unit(mix(up,n,u)),logmix(C.zoom,D.zoom,u),cam,.49+.05*u);
  }
  if(t<DURATION)return blendCamera(D,cam,smooth((t-11.6)/(DURATION-11.6)));
  return copyCamera(cam);
 };
 // Offline sample of the authored path using the current exact source collision.
 // If an authored shot is unsafe, opt for the live rig rather than invent geometry.
 let safe=true,previous=null,failAt=null;
 for(let i=0;i<=168;i++){
  const t=i*DURATION/168,c=compose(t,ride),e=eyeOf(c);
  if(!e.every(Number.isFinite)||!Number.isFinite(c.zoom)||(previous&&!segmentClear(world,previous,e))){safe=false;failAt=t;break;}
  previous=e;
 }
 if(safe&&!sightClear(world,close(ride),p)){safe=false;failAt=11.6;}
 let elapsed=0,mode=safe?'overture':'invitation',shown=copyCamera(ride),handoff=0,from=null,reason=safe?'':'path-clearance',lastEye=null;
 if(safe){shown=compose(0,ride);lastEye=eyeOf(shown);}
 const api={
  get mode(){return mode;},get elapsed(){return elapsed;},get qualification(){return {safe,failAt,reason};},get active(){return mode!=='ride';},
  touch(){if(mode==='ride'||mode==='handoff')return;if(mode==='invitation'){mode='ride';return;}from=copyCamera(shown);handoff=0;mode='handoff';},
  frame(dt,live){
   dt=clamp(dt,0,.05);
   if(mode==='ride')return {camera:copyCamera(live),veil:0,copy:'',invite:false,mode};
   if(mode==='handoff'){
    handoff+=dt;const u=clamp(handoff/.75),c=blendCamera(from,live,smooth(u)),e=eyeOf(c);
    // A distant/occluded early skip is an intentional short fade, not an unsafe fly-through.
    if(!segmentClear(world,lastEye||eyeOf(from),e)||!sightClear(world,c,arr(live.target))){reason='early-skip-clearance';mode='skip-fade';handoff=0;return {camera:copyCamera(shown),veil:0,copy:'',invite:false,mode};}
    shown=c;lastEye=e;if(u>=1)mode='ride';
    return {camera:copyCamera(shown),veil:0,copy:'',invite:false,mode};
   }
   if(mode==='skip-fade'){
    handoff+=dt;const u=clamp(handoff/.32),veil=Math.sin(Math.PI*u);if(u>=1)mode='ride';
    return {camera:u<.5?copyCamera(shown):copyCamera(live),veil,copy:'',invite:false,mode};
   }
   if(mode==='overture'){
    elapsed=Math.min(DURATION,elapsed+dt);
    const c=compose(elapsed,live),e=eyeOf(c);
    if(lastEye&&!segmentClear(world,lastEye,e)){reason='runtime-clearance';mode='skip-fade';handoff=0;return {camera:copyCamera(shown),veil:0,copy:'',invite:false,mode};}
    shown=c;lastEye=e;if(elapsed>=DURATION)mode='invitation';
   }
   if(mode==='invitation')shown=copyCamera(live);
   const invite=mode==='invitation',copy=invite?'Now explore it.':elapsed>=.8&&elapsed<4.6?"You've lived here your entire life.":'';
   const opacity=invite?1:copy?smooth((elapsed-.8)/.7)*(1-smooth((elapsed-3.8)/.8)):0;
   return {camera:copyCamera(shown),veil:mode==='overture'?1-smooth(elapsed/.7):0,copy,opacity,invite,mode};
  }
 };return api;
}
// Purely sensory invitation: no fake charge, no activation or mechanical state.
export function drawInvitation(g,W,H,thumbs){
 const points=[[W*.76,H*.72],[W*.24,H*.72]],active=thumbs.map(t=>t.active);
 const a=points[0],b=points[1],c=[W*.5,H*.72+Math.min(10,H*.015)];
 g.save();g.lineCap='round';g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...c,...b);g.strokeStyle='rgba(180,160,255,.42)';g.lineWidth=1.25;g.stroke();
 for(let i=0;i<2;i++){if(active[i])continue;const p=points[i];g.beginPath();g.arc(p[0],p[1],14,i===0?1.9:-1.25,i===0?4.4:1.25);g.strokeStyle=i?'rgba(241,143,212,.75)':'rgba(255,185,130,.75)';g.lineWidth=1.4;g.stroke();}
 g.restore();
}
