// CAMERA HARDENING 005. Final presentation authority for ride/flight, never physics.
import {copyCamera,eyeOf} from './director.mjs';
import {turnAngle,turnToward,project} from './continuity.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),len=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rows=b=>[b.slice(0,3),b.slice(3,6),b.slice(6,9)],arr=t=>[t.x,t.y,t.z],obj=a=>({x:a[0],y:a[1],z:a[2]});
const finite3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const valid=c=>!!c&&finite3([c.target?.x,c.target?.y,c.target?.z])&&c.marrowBasis?.length===9&&Array.from(c.marrowBasis).every(Number.isFinite)&&[c.marrowDistance,c.zoom,c.width,c.height,c.frameSpan].every(v=>Number.isFinite(v)&&v>0)&&[c.anchorX,c.anchorY].every(Number.isFinite);
const toward=(a,b,max)=>a+clamp(b-a,-max,max);
const logToward=(a,b,max)=>Math.exp(toward(Math.log(a),Math.log(b),max));
const boundedVector=(a,b,max)=>{const d=sub(b,a),l=len(d);return l<=max?b.slice():add(a,mul(d,max/Math.max(l,1e-12)));};
export const HARDENING=Object.freeze({turnRate:2.5,lensRate:1.7,dollyRate:1.65,anchorRate:.6,minDistance:.075,clearDwell:.24,ghostRelease:.42,focusLag:.035,focusRate:19});
function clear(world,a,b,margin=.003){const d=sub(b,a),l=len(d);if(l<=margin)return true;const u=mul(d,1/l);return !world.ray(add(a,mul(u,.0005)),u,Math.max(0,l-margin-.0005));}
function inspect(world,c,marks,previousEye=null){
 const eye=eyeOf(c),seen=marks.map(p=>clear(world,p,eye)),swept=previousEye?clear(world,previousEye,eye,.001):true;
 const projection=marks.map(p=>project(c,p,c.width,c.height));
 const framed=projection.every(p=>p.every(Number.isFinite)&&p[2]>.008&&p[0]>.09&&p[0]<.91&&p[1]>.23&&p[1]<.76);
 return {seen,visible:seen.filter(Boolean).length,blocked:seen.some(v=>!v),swept,framed,eye,projection};
}
// The camera eye is not a physics collider. Use real sightlines and a bounded
// recovery direction. If no reachable view is readable, reveal the specimen
// optically instead of hiding the instrument behind an opaque surface.
function fitRider(c,marks){
 const portrait=c.height>c.width,loY=portrait?.25:.17,hiY=portrait?.72:.80;
 const out=copyCamera(c),screen=marks.map(p=>project(out,p,out.width,out.height));
 if(screen.some(p=>!p.every(Number.isFinite)||p[2]<=.008))return out;
 const xs=screen.map(p=>p[0]),ys=screen.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min(1,.64/Math.max(.001,x1-x0),(hiY-loY-.07)/Math.max(.001,y1-y0));
 out.zoom*=scale;
 const mx=out.anchorX+((x0+x1)/2-out.anchorX)*scale,my=out.anchorY+((y0+y1)/2-out.anchorY)*scale;
 const hx=(x1-x0)*scale*.5,hy=(y1-y0)*scale*.5;
 out.anchorX+=clamp(mx,.12+hx,.88-hx)-mx;
 out.anchorY+=clamp(my,loY+hy,hiY-hy)-my;
 return out;
}
function recoveryView(c,old,world,p,n,marks,dt){
 const A=rows(old.marrowBasis),normal=unit(n||[0,1,0]),side=unit(cross(normal,A[2]),A[0]);
 const back=unit(A[2]),goals=[normal,unit(add(normal,back)),unit(add(normal,side)),unit(sub(normal,side)),unit(add(normal,mul(back,-1)))];
 let best=null;
 for(const d of goals){
  const axis=Math.abs(d[1])<.85?[0,1,0]:[1,0,0],right=unit(sub(A[0],mul(d,dot(A[0],d))),unit(cross(axis,d))),up=unit(cross(d,right)),B=[right,up,d];
  const angle=turnAngle(A,B),turn=Math.min(angle,HARDENING.turnRate*dt),basis=turn>1e-9?turnToward(A,B,turn).flat():old.marrowBasis.slice();
  const distance=logToward(old.marrowDistance,Math.max(.23,c.marrowDistance),HARDENING.dollyRate*dt);
  const goal=fitRider({...copyCamera(c),target:obj(p),marrowBasis:basis,marrowDistance:distance,zoom:Math.min(c.zoom,old.zoom)},marks);
  const q=inspect(world,goal,marks,eyeOf(old));
  const eventual=inspect(world,{...goal,marrowBasis:B.flat(),marrowDistance:Math.max(.23,distance)},marks);
  const score=q.visible*8+(q.swept?3:0)+(q.framed?2:0)+eventual.visible*.6-angle*.15;
  if(!best||score>best.score)best={camera:goal,result:q,score,eventualVisible:eventual.visible};
 }
 return best;
}
export function createCameraGuard({trace=false}={}){
 let shown=null,focus=null,previousP=null,previousN=null,clearAge=0,ghost=0,veil=0,blockedAge=0,locked=false,clock=0,nextSample=0,last=null,buffer=[],counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0},peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};
 function reset(){shown=focus=previousP=previousN=null;clearAge=ghost=veil=blockedAge=clock=nextSample=0;locked=false;last=null;buffer=[];counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0};peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};}
 function suspend(){shown=focus=previousP=previousN=null;locked=false;clearAge=ghost=veil=blockedAge=0;last=null;}
 function frame(raw,{world,p,n,marks=[p],dt=0,meta={}}){
  if(!valid(raw)||!finite3(p)||!world?.ray){counts.invalid++;return shown?copyCamera(shown):raw;}
  dt=clamp(Number.isFinite(dt)?dt:0,0,.05);marks=marks.filter(finite3);if(!marks.length)marks=[p];
  const had=!!shown,old=had?shown:null,bodyStep=previousP?len(sub(p,previousP)):0,normalTurn=finite3(n)&&finite3(previousN)?Math.acos(clamp(dot(n,previousN),-1,1)):0;
  previousP=p.slice();previousN=finite3(n)?n.slice():null;
  const wantedFocus=arr(raw.target),alpha=1-Math.exp(-HARDENING.focusRate*dt);
  focus=focus?add(focus,mul(sub(wantedFocus,focus),alpha)):wantedFocus.slice();
  // Limit only presentation lag. Fast legitimate body translation remains responsive.
  focus=boundedVector(p,focus,HARDENING.focusLag);
  const distance=Math.max(HARDENING.minDistance,raw.marrowDistance),desired={...copyCamera(raw),target:obj(focus),marrowDistance:distance,zoom:raw.zoom*raw.marrowDistance/distance};
  let candidate=desired,rawTurn=0;
  if(old){
   const A=rows(old.marrowBasis),B=rows(raw.marrowBasis);rawTurn=turnAngle(A,B);
   const turn=Math.min(rawTurn,HARDENING.turnRate*dt);
   const basis=turn>1e-10?turnToward(A,B,turn).flat():old.marrowBasis.slice();
   candidate={...desired,marrowBasis:basis,marrowDistance:logToward(old.marrowDistance,desired.marrowDistance,HARDENING.dollyRate*dt),zoom:logToward(old.zoom,desired.zoom,HARDENING.lensRate*dt),anchorX:toward(old.anchorX,desired.anchorX,HARDENING.anchorRate*dt),anchorY:toward(old.anchorY,desired.anchorY,HARDENING.anchorRate*dt)};
  }
  // Inspect the actual final composed eye, not the pre-flight rig. Keep a stable
  // orientation during short occlusion oscillations, rather than alternating sides.
  const oldEye=old?eyeOf(old):null;
  candidate=fitRider(candidate,marks);
  let result=inspect(world,candidate,marks,oldEye),held=false;
  if(result.blocked||!result.swept){locked=true;clearAge=0;}
  else if(locked){clearAge+=dt;if(clearAge>=HARDENING.clearDwell){locked=false;clearAge=0;}}
  if(old&&locked){
   const hold={...candidate,marrowBasis:old.marrowBasis.slice(),marrowDistance:old.marrowDistance,zoom:old.zoom};
   const h=inspect(world,hold,marks,oldEye);
   if(h.swept&&(h.visible>result.visible||!result.swept||(h.visible===result.visible&&h.framed&&!result.framed))){candidate=hold;result=h;held=true;}
  }
  // When all nearby views are covered, retain a bounded camera and reveal the
  // occluding anatomy. A visual cutaway is preferable to a one-frame teleport.
  if(old&&(result.blocked||!result.swept||!result.framed)){
   const escape=recoveryView(candidate,old,world,p,n,marks,dt);
   if(escape&&(escape.result.visible>result.visible||(!result.swept&&escape.result.swept)||(!result.framed&&escape.result.framed&&escape.result.visible>=result.visible)||(result.blocked&&escape.result.swept&&escape.result.visible>=result.visible&&escape.eventualVisible>result.visible))){candidate=escape.camera;result=escape.result;}
  }
  const obstructed=result.blocked||!result.swept;
  blockedAge=obstructed?blockedAge+dt:0;
  if(obstructed){ghost=1;veil=1;locked=true;clearAge=0;}
  else if(!locked){ghost=Math.max(0,ghost-dt/HARDENING.ghostRelease);veil=Math.max(0,veil-dt/.5);}
  // Emergency full-specimen reveal draws the vehicle first, with anatomy
  // translucent over it. No camera teleport and no collision authority change.
  const actualTurn=old?turnAngle(rows(old.marrowBasis),rows(candidate.marrowBasis)):0;
  shown=copyCamera(candidate);clock+=dt;counts.frames++;if(result.blocked)counts.occluded++;if(!result.swept)counts.sweepBlocked++;if(!result.framed)counts.unframed++;if(held)counts.held++;
  peak.turn=Math.max(peak.turn,actualTurn);peak.rawTurn=Math.max(peak.rawTurn,rawTurn);peak.bodyStep=Math.max(peak.bodyStep,bodyStep);peak.normalTurn=Math.max(peak.normalTurn,normalTurn);
  last={...meta,clock,dt,bodyStep,normalTurn,rawTurn,turn:actualTurn,distance:shown.marrowDistance,zoom:shown.zoom,visible:result.visible,marks:marks.length,blocked:result.blocked,sweepBlocked:!result.swept,framed:result.framed,locked,held,ghost,veil,blockedAge};
  if(trace&&clock>=nextSample){nextSample=clock+.1;buffer.push({...last,p:p.slice()});if(buffer.length>3600)buffer.shift();}
  return copyCamera(shown);
 }
 return {reset,suspend,frame,get ghost(){return ghost;},get veil(){return veil;},get last(){return last;},report(){return {schema:'hoverbone.camera-clearance.006',counts:{...counts},peak:{...peak},samples:buffer.slice()};}};
}
