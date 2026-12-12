import {createResonantRider} from '../resonant-rider.mjs';
import {STEP,transport} from '../../reincarnation/rider.mjs';
import {advanceSpin} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {conductor,dot,sub} from './conductor.mjs';
export {STEP};
const add=(a,b,s)=>a.map((x,i)=>x+s*b[i]),unit=a=>a.map(x=>x/Math.hypot(...a)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export function company(T,n,options={}){
 const {world,surface,scale}=T,{radius=.24,x=0,z=-.084}=options;
 const origin=world.ray([x*scale,scale*.18,z*scale],[0,-1,0],scale*.3);
 if(!origin)throw Error('origin');
 const cast=Array.from({length:n},(_,i)=>{
  const th=2*Math.PI*i/n;
  let h=origin,D=[Math.cos(th),0,-Math.sin(th)];
  D=unit(add(D,h.normal,-dot(D,h.normal)));
  // Short tangent walk with successive surface projections for initial placement only.
  for(let k=0;k<24;k++){
   const q=world.ray(add(add(h.point,D,radius/24),h.normal,.025),h.normal.map(x=>-x),.05);
   if(!q||dot(h.normal,q.normal)<.8)throw Error('unwalkable spawn');
   D=transport(D,h.normal,q.normal);h=q;
  }
  const spawn={...h,forward:unit(cross(h.normal,D))};
  return {r:createResonantRider({world,surface,spawn}),spin:[0,0],spawn}
 });
 const read=()=>cast.map(({r})=>({...r.pose(),forward:r.forward()}));
 const score=conductor(read(),options);let tick=0;
 function step(){
  const input=score.step(read(),STEP,tick*STEP);
  cast.forEach(({r,spin},i)=>{r.step(input[i],STEP);advanceSpin(spin,r.m,STEP)});tick++;
  return input
 }
 return {cast,score,step,origin,get tick(){return tick}}
}
