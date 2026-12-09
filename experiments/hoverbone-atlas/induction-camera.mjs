// AIRBORNE 018 / PURSUIT — presentation only. The transfer solver is untouched.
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
// Exact normalized screen projection from eclipse-renderer vertex shader.
// Shift the optical anchor only: no lens, orientation, eye or physics changes.
export function projectSubject(c,p){
 const d=sub(p,arr(c.target)),[right,up,back]=rows(c.marrowBasis);
 const depth=c.marrowDistance-dot(d,back);
 if(!(depth>.004))return null;
 const scale=Math.min(c.width/3.25,c.height/c.frameSpan)*c.zoom*c.marrowDistance/depth;
 return [c.anchorX+dot(d,right)*scale/c.width,c.anchorY-dot(d,up)*scale/c.height];
}
export function subjectBounds(c,marks){
 const pts=marks.map(p=>projectSubject(c,p));
 if(!pts.length||pts.some(p=>!p||!p.every(Number.isFinite)))return null;
 return [Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[1]))];
}
function correction(lo,hi,a,b){
 // A dead zone preserves intentional off-center motion. When the footprint
 // exceeds the window, balance it instead of oscillating between two edges.
 if(hi-lo>b-a)return (a+b-lo-hi)*.5;
 return lo<a?a-lo:hi>b?b-hi:0;
}
export function retainSubject(candidate,previous,marks,dt,weight=1){
 const b=subjectBounds(candidate,marks);
 if(!b||weight<=0)return candidate;
 const portrait=candidate.height>candidate.width;
 const x=correction(b[0]-.025,b[1]+.025,.17,.83);
 const y=correction(b[2]-.035,b[3]+.035,portrait?.22:.18,portrait?.70:.77);
 // Rate-bound the combined original composition and correction, not two
 // independent anchor steps. Optical shift leaves camera eye/sightlines intact.
 const rate=.58,step=rate*dt;
 const axis=(want,old)=>clamp(want,old-step,old+step);
 return {...candidate,anchorX:axis(candidate.anchorX+x*weight,previous.anchorX),anchorY:axis(candidate.anchorY+y*weight,previous.anchorY)};
}

// Whole-board visibility takes precedence over the preferred composition.
// The eye is never teleported across anatomy; blocked escape uses the ghost veil.
function seen(world,c,marks){const e=eyeOf(c);return marks.reduce((n,p)=>n+Number(clear(world,e,p,.002)),0)/Math.max(1,marks.length);}
function escapeGoals(live,p,previous,world,marks){
 const distance=Math.max(.28,previous.marrowDistance);
 const origin=rows(previous.marrowBasis)[2],yaw=Math.atan2(origin[0],origin[2]);
 const out=[];
 for(const step of [0,-.45,.45,-.9,.9,-1.5,1.5,Math.PI])for(const rise of [.65,1.35,2.5]){
  const a=yaw+step,back=unit([Math.sin(a),rise,Math.cos(a)]),right=unit(cross([0,1,0],back)),up=unit(cross(back,right));
  const goal={...copyCamera(live),target:obj(p),marrowBasis:[...right,...up,...back],marrowDistance:distance,zoom:Math.min(live.zoom,previous.zoom)*.90,anchorX:.5,anchorY:live.height>live.width?.43:.49};
  const visibility=seen(world,goal,marks),angle=turnAngle(rows(previous.marrowBasis),rows(goal.marrowBasis));
  out.push({goal,score:visibility-.12*angle/Math.PI});
 }
 return out.sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.goal);
}
export function createAirborneCamera({enabled=true}={}){
 let fit=null,phase='track',age=0,duration=0,settle=0,shown=null,lastEye=null,mode='track',blocked=false,amount=0,landAmount=1,subject=null,visible=1,stable=0,escape=null,escapeAge=0;
 function init(path,seconds,live,world,p){
  fit=fitFlight(path,live,world);duration=Math.max(.2,seconds||1);age=settle=amount=stable=escapeAge=0;escape=null;
  shown=shown?copyCamera(shown):copyCamera(live);lastEye=eyeOf(shown);mode=fit?'profile':'wide';
 }
 return {
  prepare(path,seconds,live,world,p){init(path,seconds,live,world,p);phase='anticipation';},
  begin(path,seconds,live,world,p){if(phase!=='anticipation')init(path,seconds,live,world,p);phase='flight';age=0;duration=Math.max(.2,seconds||duration||1);},
  land(){if(phase==='flight'){phase='settle';settle=stable=0;landAmount=amount;}},
  reset(){fit=null;phase=mode='track';age=duration=settle=amount=stable=escapeAge=0;shown=lastEye=escape=null;blocked=false;visible=1;},
  frame(live,dt,world,p,marks=[p]){
   dt=clamp(dt,0,.05);
   if(phase==='track'){
    shown=copyCamera(live);lastEye=eyeOf(shown);subject=subjectBounds(live,marks);visible=seen(world,live,marks);blocked=false;return shown;
   }
   if(phase==='anticipation'){age+=dt;amount=.28*ease(age/TIMING.anticipation);}
   else if(phase==='flight'){age+=dt;amount=.28+.72*ease(age/Math.min(.65,Math.max(.25,duration*.5)));}
   else if(phase==='settle'){settle+=dt;amount=landAmount*(1-ease((settle-TIMING.landingHold)/TIMING.returnTime));}
   const wide={...copyCamera(live),zoom:live.zoom*(1-.32*amount)};
   const target=fit?mix(fit.center,p,FOLLOW):null;
   const profile=fit?{...live,target:obj(target),marrowBasis:fit.basis.slice(),marrowDistance:fit.distance,zoom:fit.zoom,anchorX:.5,anchorY:live.height>live.width?.43:.49}:null;
   const desired=profile?blendCamera(live,profile,amount):wide,previous=shown||copyCamera(live),eye=lastEye||eyeOf(previous);
   const candidates=[desired,wide,live].map(goal=>bounded(previous,goal,dt));
   const safe=c=>clear(world,eye,eyeOf(c),.002);
   let c=candidates.find(q=>safe(q)&&seen(world,q,marks)===1);
   if(c){mode=c===candidates[0]&&profile?'profile':'wide';escape=null;escapeAge=0;}
   else{
    // Select a visibility recovery view and hold it long enough to make progress.
    // Re-evaluate on a bounded cadence, not every frame, to avoid left/right hunting.
    escapeAge+=dt;
    if(!escape||escapeAge>.35){escape=escapeGoals(live,p,previous,world,marks)[0];escapeAge=0;}
    const e=escape?bounded(previous,{...escape,target:obj(p)},dt):null;
    const pool=[e,...candidates].filter(q=>q&&safe(q));
    const max=pool.reduce((n,q)=>Math.max(n,seen(world,q,marks)),0);
    c=e&&safe(e)&&seen(world,e,marks)>=max-.20?e:pool.find(q=>seen(world,q,marks)===max)||copyCamera(previous);
    mode='visibility-recovery';
   }
   if(enabled)c=retainSubject(c,previous,marks,dt,1);
   subject=subjectBounds(c,marks);visible=seen(world,c,marks);blocked=visible<1;
   shown=copyCamera(c);lastEye=eyeOf(c);
   if(phase==='settle'&&amount<=0){
    const d=delta(c,live),liveVisible=seen(world,live,marks),b=subjectBounds(live,marks);
    const composed=b&&b[0]>.06&&b[1]<.94&&b[2]>.08&&b[3]<.90;
    const ready=visible===1&&liveVisible===1&&composed&&clear(world,lastEye,eyeOf(live),.002)&&d.turn<.018&&d.lens<.018&&d.distance<.018&&d.target<.012&&d.anchor<.012;
    stable=ready?stable+dt:0;
    if(stable>=.18){this.reset();shown=copyCamera(live);lastEye=eyeOf(shown);return shown;}
   }
   return c;
  },
  get state(){return {mode,phase,age,settle,duration,amount,blocked,subject,visible,stable,visibility:fit?.visibility??null};}
 };
}
