// QUIET 008: single ride camera. Surface-normal transport, fixed optics,
// fixed composition, bounded focus lag. No camera collision chase or shot selection.
import {copyCamera,eyeOf} from './director.mjs';
import {turnAngle,turnToward,project} from './continuity.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),plane=(a,n)=>sub(a,mul(n,dot(a,n))),rows=b=>[b.slice(0,3),b.slice(3,6),b.slice(6,9)];
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function basis(n,right){const axis=Math.abs(n[1])<.85?[0,1,0]:[1,0,0],r=unit(plane(right,n),unit(cross(axis,n))),u=unit(cross(n,r));return [r,u,n];}
export const QUIET=Object.freeze({distance:.34,zoom:14,rate:1.35,follow:14,lag:.015,clearDwell:.32,open:.09,close:.45});
function clear(world,a,b){const d=sub(b,a),l=len(d);return l<.004||!world.ray(add(a,mul(d,.001/l)),mul(d,1/l),Math.max(0,l-.004));}
export function createQuietCamera({trace=false}={}){
 let shown=null,frame=null,focus=null,previousP=null,previousN=null,ghost=0,clearAge=0,clock=0,nextSample=0,last=null,blockedAge=0,buffer=[],counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0},peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};
 function suspend(){shown=frame=focus=previousP=previousN=null;ghost=clearAge=blockedAge=0;last=null;}
 function reset(){suspend();clock=nextSample=0;buffer=[];counts={frames:0,occluded:0,sweepBlocked:0,unframed:0,held:0,invalid:0};peak={turn:0,rawTurn:0,bodyStep:0,normalTurn:0};}
 function step(raw,{world,p,n,f,marks=[p],dt=0,meta={}}){
  if(!finite(p)||!finite(n)||len(n)<.1||!world?.ray||!(raw.width>0&&raw.height>0)){counts.invalid++;return shown?copyCamera(shown):raw;}
  dt=clamp(Number.isFinite(dt)?dt:0,0,.05);const normal=unit(n),old=shown,prev=frame;
  const initialRight=finite(f)?unit(cross(normal,f),[1,0,0]):[1,0,0];
  if(!frame){frame=basis(normal,initialRight);focus=p.slice();}
  const desired=meta.airborne?frame:basis(normal,frame[0]),angle=turnAngle(frame,desired),turn=Math.min(angle,QUIET.rate*dt,angle*(1-Math.exp(-dt*5)));
  if(turn>1e-8)frame=turnToward(frame,desired,turn);
  // A fixed oblique perspective on the local tangent frame, with no tracking
  // of the vehicle's rapidly oscillating heading. Flight holds this orientation.
  const tilt=.44,back=unit(add(frame[2],mul(frame[1],-tilt))),vertical=unit(cross(back,frame[0]));
  focus=add(focus,mul(sub(p,focus),1-Math.exp(-QUIET.follow*dt)));
  const lag=sub(focus,p);if(len(lag)>QUIET.lag)focus=add(p,mul(lag,QUIET.lag/len(lag)));
  const portrait=raw.height>raw.width;
  const candidate={...raw,target:{x:focus[0],y:focus[1],z:focus[2]},marrowBasis:[...frame[0],...vertical,...back],marrowDistance:QUIET.distance,zoom:QUIET.zoom,anchorX:.5,anchorY:portrait?.48:.5,frameSpan:3.25};
  const eye=eyeOf(candidate),validMarks=marks.filter(finite),seen=validMarks.map(q=>clear(world,q,eye)),blocked=seen.some(v=>!v),sweepBlocked=old?!clear(world,eyeOf(old),eye):false;
  if(blocked){clearAge=0;blockedAge+=dt;ghost=Math.min(1,ghost+dt/QUIET.open);}else{blockedAge=0;clearAge+=dt;if(clearAge>=QUIET.clearDwell)ghost=Math.max(0,ghost-dt/QUIET.close);}
  const framed=validMarks.every(q=>{const v=project(candidate,q,raw.width,raw.height);return v.every(Number.isFinite)&&v[0]>.08&&v[0]<.92&&v[1]>.18&&v[1]<.78&&v[2]>.008;});
  const bodyStep=previousP?len(sub(p,previousP)):0,normalTurn=previousN?Math.acos(clamp(dot(normal,previousN),-1,1)):0,actualTurn=old?turnAngle(rows(old.marrowBasis),rows(candidate.marrowBasis)):0;
  previousP=p.slice();previousN=normal;shown=copyCamera(candidate);clock+=dt;counts.frames++;counts.occluded+=Number(blocked);counts.sweepBlocked+=Number(sweepBlocked);counts.unframed+=Number(!framed);
  peak.turn=Math.max(peak.turn,actualTurn);peak.rawTurn=Math.max(peak.rawTurn,angle);peak.bodyStep=Math.max(peak.bodyStep,bodyStep);peak.normalTurn=Math.max(peak.normalTurn,normalTurn);
  last={...meta,clock,dt,bodyStep,normalTurn,rawTurn:angle,turn:actualTurn,distance:QUIET.distance,zoom:QUIET.zoom,visible:seen.filter(Boolean).length,marks:validMarks.length,blocked,sweepBlocked,framed,locked:false,held:false,ghost,blockedAge};
  if(trace&&clock>=nextSample){nextSample=clock+.1;buffer.push({...last,p:p.slice(),n:normal.slice(),basis:candidate.marrowBasis.slice(),eye});if(buffer.length>3600)buffer.shift();}
  return copyCamera(candidate);
 }
 return {frame:step,reset,suspend,get last(){return last;},get ghost(){return ghost;},report(){return {schema:'hoverbone.quiet-camera.008',counts:{...counts},peak:{...peak},samples:buffer.slice()};}};
}
