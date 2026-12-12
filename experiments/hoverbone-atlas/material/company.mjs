import {createResonantRider} from '../resonant-rider.mjs';
import {STEP} from '../../reincarnation/rider.mjs';
import {advanceSpin} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {conductor} from './conductor.mjs';
export {STEP};
export function company(T,n,options={}){
 const {world,surface,scale}=T,{x=0,z=-.089}=options; if(n!==options.parts.length)throw Error("six performers required");
 const origin=world.ray([x*scale,scale*.18,z*scale],[0,-1,0],scale*.3);
 if(!origin)throw Error('origin');
 const score=conductor(world,{...options,scale});const cast=score.dancers.map(({spawn})=>{
  return {r:createResonantRider({world,surface,spawn}),spin:[0,0],spawn}
 });
 const read=()=>cast.map(({r})=>({...r.pose(),forward:r.forward()}));
 let tick=0;
 function step(){
  const input=score.step(read(),STEP,tick*STEP);
  cast.forEach(({r,spin},i)=>{r.step(input[i],STEP);advanceSpin(spin,r.m,STEP)});tick++;
  return input
 }
 return {cast,score,step,origin,get tick(){return tick}}
}
