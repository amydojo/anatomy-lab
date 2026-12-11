// GENESIS 013: presentation only. No changes to the performer or contact authority.
import {fitOverview,overviewClip,extent} from './ant-camera.mjs';
import {copyCamera} from './director.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const MARK_START=30,MARK_END=49;
const captions=[
 [8,11.8,'The body is the terrain.'],
 [17,20,'Movement is the medium.'],
 [31,35,'Every movement leaves a mark.'],
 [39,42,'Shape your line.'],
 [46,49,'Make it yours.'],
 [55,58,'Now explore it.']
];
export function story(t){
 const c=captions.find(x=>t>=x[0]&&t<x[1]);
 return {birth:t>=4&&t<8,hook:t<4,mark:t>=MARK_START&&t<MARK_END,
 darkness:t>=4&&t<7?.28*(1-smooth((t-4)/3)):0,
 title:c?.[2]||'',imprintLabel:t>=30.5&&t<35?'IMPRINT':'',
 opacity:c?smooth((t-c[0])/.35)*(1-smooth((t-c[1]+.35)/.35)):1};
}
export function createTraceExtent(){
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],points=0;
 return {add(p){if(!p?.every(Number.isFinite))return;points++;for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}},reset(){lo.fill(Infinity);hi.fill(-Infinity);points=0;},get points(){return points;},region(){if(points<4)return null;const center=lo.map((v,i)=>(v+hi[i])*.5),radius=Math.max(.025,Math.hypot(...hi.map((v,i)=>v-lo[i]))*.5),corners=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])corners.push([x,y,z]);return {center,radius,corners};}};
}
export function imprintView(live,T,region,t){
 if(!region)return null;
 const u=clamp((t-MARK_START)/(MARK_END-MARK_START),0,1),a=.5+1.65*smooth(u),rise=.40+.19*Math.sin(Math.PI*u);
 const back=[Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise)];
 const camera=fitOverview({...live,zoom:100},region,back);
 const boneAlpha=u<.24?1-smooth(u/.24):u<.73?0:.22*smooth((u-.73)/.27);
 const trailLimit=u<.26?1:u<.48?1-.48*smooth((u-.26)/.22):u<.70?.52+.48*smooth((u-.48)/.22):1;
 return {camera,clip:overviewClip(camera,extent(T)||region,region.corners),kind:'imprint',marker:null,boneAlpha,trailLimit,style:u<.53?'classic':'glass',expression:u<.53?'original':'filament'};
}
