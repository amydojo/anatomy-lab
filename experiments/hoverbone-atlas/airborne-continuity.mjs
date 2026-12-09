// AIRBORNE 017 / CONTINUITY — presentation only. The transfer solver is untouched.
import {copyCamera,blendCamera,eyeOf} from './director.mjs';
import {turnAngle} from './continuity.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const arr=t=>[t.x,t.y,t.z],obj=p=>({x:p[0],y:p[1],z:p[2]}),rows=m=>[m.slice(0,3),m.slice(3,6),m.slice(6,9)];
const clear=(world,a,b,margin=.004)=>{const d=sub(b,a),l=len(d);return l<=margin||!world.ray(a,mul(d,1/l),l-margin);};
export const TIMING=Object.freeze({anticipation:.32,flightEase:.80,landingHold:.20,returnTime:1.30});
const FOLLOW=.56; // movement remains visible: 44% of the board's displacement stays in the composition.
function fitFlight(path,live,world){
 if(!path||path.length<2||!path.every(p=>p.every(Number.isFinite)))return null;
 const start=path[0],end=path.at(-1),direction=unit([end[0]-start[0],0,end[2]-start[2]],[0,0,1]),side=unit(cross([0,1,0],direction),[1,0,0]);
 const lo=[0,1,2].map(i=>Math.min(...path.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...path.map(p=>p[i])));
 const center=mul(add(lo,hi),.5),span=Math.max(.12,len(sub(hi,lo)));
 let best=null;
 // Favor the side closest to the original ride camera. A higher oblique view is
 // a valid alternative, not an abrupt cut to the opposite side of the teeth.
 for(const sign of [-1,1])for(const rise of [.72,1.10,1.60]){
  const back=unit(add(mul(side,sign),[0,rise,0])),right=unit(cross([0,1,0],back),[1,0,0]),up=unit(cross(back,right)),distance=Math.max(.34,span*1.85);
  const samples=path.map(p=>{const target=mix(center,p,FOLLOW),eye=add(target,mul(back,distance)),d=sub(p,target),w=distance/(distance-dot(d,back));return {x:dot(d,right)*w,y:dot(d,up)*w,seen:clear(world,eye,p)};});
  const width=Math.max(1,live.width),height=Math.max(1,live.height),m=Math.min(width/3.25,height/live.frameSpan);
  const maxX=Math.max(.045,...samples.map(p=>Math.abs(p.x)))+.052,maxY=Math.max(.045,...samples.map(p=>Math.abs(p.y)))+.052;
  const zoom=Math.min(live.zoom*.80,.39*width/(m*maxX),.36*height/(m*maxY));
  const visibility=samples.filter(p=>p.seen).length/samples.length;
  const angle=turnAngle(rows(live.marrowBasis),[right,up,back]);
  const score=visibility-.18*angle/Math.PI-.02*Math.abs(rise-1.10);
  if(visibility>=.90&&samples[0].seen&&samples.at(-1).seen&&(!best||score>best.score))best={center,back,basis:[...right,...up,...back],distance,zoom,visibility,score};
 }
 return best;
}
function delta(a,b){
 const turn=turnAngle(rows(a.marrowBasis),rows(b.marrowBasis)),lens=Math.abs(Math.log(b.zoom/a.zoom)),distance=Math.abs(Math.log(b.marrowDistance/a.marrowDistance)),target=len(sub(arr(a.target),arr(b.target))),anchor=Math.max(Math.abs(b.anchorX-a.anchorX),Math.abs(b.anchorY-a.anchorY));
 return {turn,lens,distance,target,anchor};
}
function bounded(a,b,dt){
 const d=delta(a,b),need=Math.max(d.turn/1.85,d.lens/1.15,d.distance/1.40,d.target/.88,d.anchor/.40,1e-8);
 const fraction=Math.min(1,dt/need,1-Math.exp(-dt*8));
 return blendCamera(a,b,fraction);
}
export function createAirborneCamera(){
 let fit=null,phase='track',age=0,duration=0,settle=0,shown=null,lastEye=null,mode='track',blocked=false,amount=0,landAmount=1;
 function init(path,seconds,live,world,p){fit=fitFlight(path,live,world);duration=Math.max(.2,seconds||1);age=settle=amount=0;shown=copyCamera(live);lastEye=eyeOf(shown);blocked=false;mode=fit?'profile':'wide';}
 return {
  prepare(path,seconds,live,world,p){init(path,seconds,live,world,p);phase='anticipation';},
  begin(path,seconds,live,world,p){if(phase!=='anticipation')init(path,seconds,live,world,p);phase='flight';age=0;duration=Math.max(.2,seconds||duration||1);},
  land(){if(phase==='flight'){phase='settle';settle=0;landAmount=amount;}},
  reset(){fit=null;phase=mode='track';age=duration=settle=amount=0;shown=lastEye=null;blocked=false;},
  frame(live,dt,world,p){
   dt=clamp(dt,0,.05);
   if(phase==='track')return copyCamera(live);
   if(phase==='anticipation'){age+=dt;amount=.28*ease(age/TIMING.anticipation);}
   else if(phase==='flight'){age+=dt;amount=.28+.72*ease(age/Math.min(TIMING.flightEase,Math.max(.35,duration*.60)));}
   else if(phase==='settle'){settle+=dt;amount=landAmount*(1-ease((settle-TIMING.landingHold)/TIMING.returnTime));}
   const wide={...copyCamera(live),zoom:live.zoom*(1-.32*amount)};
   const target=fit?mix(fit.center,p,FOLLOW):null;
   const profile=fit?{...live,target:obj(target),marrowBasis:fit.basis.slice(),marrowDistance:fit.distance,zoom:fit.zoom,anchorX:.5,anchorY:.49}:null;
   const desired=profile?blendCamera(live,profile,amount):wide;
   const previous=shown||copyCamera(live);
   // All modes start from the last presented pose. Never replace a blocked frame
   // with a raw wide or live shot: that was the 016 discontinuity.
   const candidates=[desired,wide,live].map(goal=>bounded(previous,goal,dt));
   let c=candidates.find(q=>clear(world,lastEye||eyeOf(previous),eyeOf(q),.002)&&clear(world,eyeOf(q),p));
   blocked=false;
   if(c){mode=c===candidates[0]&&profile?'profile':'wide';}
   else {c=candidates.find(q=>clear(world,lastEye||eyeOf(previous),eyeOf(q),.002))||copyCamera(previous);blocked=!clear(world,eyeOf(c),p);mode='continuity-guard';}
   shown=copyCamera(c);lastEye=eyeOf(c);
   if(phase==='settle'&&amount<=0){
    const d=delta(previous,live);
    if(d.turn<.18*dt&&d.lens<.12*dt&&d.distance<.14*dt&&d.target<.10*dt&&d.anchor<.05*dt&&clear(world,lastEye,eyeOf(live),.002)&&clear(world,eyeOf(live),p)){this.reset();return copyCamera(live);}
   }
   return c;
  },
  get state(){return {mode,phase,age,settle,duration,amount,blocked,visibility:fit?.visibility??null};}
 };
}
