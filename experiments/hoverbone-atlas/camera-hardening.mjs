// CAMERA HARDENING 005. Final presentation authority for ride/flight, never physics.
import {copyCamera,eyeOf} from './director.mjs';
import {turnAngle,turnToward,project} from './continuity.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),len=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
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
 const framed=projection.every(p=>p.every(Number.isFinite)&&p[2]>.008&&p[0]>.025&&p[0]<.975&&p[1]>.025&&p[1]<.975);
 return {seen,visible:seen.filter(Boolean).length,blocked:seen.some(v=>!v),swept,framed,eye,projection};
}
export function createCameraGuard({trace=false}={}){
 let shown=null,focus=null,previousP=null,previousN=null,clearAge=0,ghost=0,locked=false,clock=0,nextSample=0,last=null,buffer=[],counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0},peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};
 function reset(){shown=focus=previousP=previousN=null;clearAge=ghost=clock=nextSample=0;locked=false;last=null;buffer=[];counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0};peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};}
 function suspend(){shown=focus=previousP=previousN=null;locked=false;clearAge=ghost=0;last=null;}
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
  const obstructed=result.blocked||!result.swept;
  if(obstructed)ghost=1;else if(!locked)ghost=Math.max(0,ghost-dt/HARDENING.ghostRelease);
  const actualTurn=old?turnAngle(rows(old.marrowBasis),rows(candidate.marrowBasis)):0;
  shown=copyCamera(candidate);clock+=dt;counts.frames++;if(result.blocked)counts.occluded++;if(!result.swept)counts.sweepBlocked++;if(!result.framed)counts.unframed++;if(held)counts.held++;
  peak.turn=Math.max(peak.turn,actualTurn);peak.rawTurn=Math.max(peak.rawTurn,rawTurn);peak.bodyStep=Math.max(peak.bodyStep,bodyStep);peak.normalTurn=Math.max(peak.normalTurn,normalTurn);
  last={...meta,clock,dt,bodyStep,normalTurn,rawTurn,turn:actualTurn,distance:shown.marrowDistance,zoom:shown.zoom,visible:result.visible,marks:marks.length,blocked:result.blocked,sweepBlocked:!result.swept,framed:result.framed,locked,held,ghost};
  if(trace&&clock>=nextSample){nextSample=clock+.1;buffer.push({...last,p:p.slice()});if(buffer.length>3600)buffer.shift();}
  return copyCamera(shown);
 }
 return {reset,suspend,frame,get ghost(){return ghost;},get last(){return last;},report(){return {schema:'hoverbone.camera-hardening.005',counts:{...counts},peak:{...peak},samples:buffer.slice()};}};
}
