// AIRBORNE — a presentation-only side-profile shot fitted to the measured flight.
// Does not command the rider, alter the admitted path or change its step duration.
import {copyCamera,blendCamera,eyeOf} from './director.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const arr=t=>[t.x,t.y,t.z],obj=p=>({x:p[0],y:p[1],z:p[2]});
const clear=(world,a,b,margin=.004)=>{const d=sub(b,a),l=len(d);return l<=margin||!world.ray(a,mul(d,1/l),l-margin);};
export function fitFlight(path,live,world){
 if(!path||path.length<2||!path.every(p=>p.every(Number.isFinite)))return null;
 const start=path[0],end=path.at(-1),direction=unit([end[0]-start[0],0,end[2]-start[2]],[0,0,1]),side=unit(cross([0,1,0],direction),[1,0,0]);
 const lo=[0,1,2].map(i=>Math.min(...path.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...path.map(p=>p[i])));
 const center=mul(add(lo,hi),.5),span=Math.max(.12,len(sub(hi,lo)));
 let best=null;
 for(const sign of [-1,1])for(const rise of [.55,.95,1.45]){
  const back=unit(add(mul(side,sign),[0,rise,0])),right=unit(cross([0,1,0],back),[1,0,0]),up=unit(cross(back,right)),distance=Math.max(.45,span*2.5),eye=add(center,mul(back,distance));
  const projected=path.map(p=>{const d=sub(p,center),w=distance/(distance-dot(d,back));return [dot(d,right)*w,dot(d,up)*w];});
  const width=Math.max(1,live.width),height=Math.max(1,live.height),m=Math.min(width/3.25,height/live.frameSpan);
  const maxX=Math.max(.035,...projected.map(p=>Math.abs(p[0])))+.085,maxY=Math.max(.035,...projected.map(p=>Math.abs(p[1])))+.085;
  const zoom=Math.min(live.zoom*.9,.37*width/(m*maxX),.32*height/(m*maxY));
  const visibility=path.filter(p=>clear(world,eye,p)).length/path.length;
  const score=visibility-.03*Math.abs(rise-.95);
  const c={...live,target:obj(center),marrowBasis:[...right,...up,...back],marrowDistance:distance,zoom,anchorX:.5,anchorY:.49};
  if(visibility>=.9&&clear(world,eye,start)&&clear(world,eye,end)&&(!best||score>best.score))best={camera:c,score,visibility};
 }
 return best;
}
export function createAirborneCamera(){
 let fit=null,flight=false,age=0,settle=0,duration=0,lastEye=null,shown=null,mode='track';
 return {
  begin(path,seconds,live,world){fit=fitFlight(path,live,world);flight=true;age=0;duration=Math.max(.2,seconds||1);settle=0;lastEye=eyeOf(live);shown=null;mode=fit?'profile':'wide';},
  land(){if(flight){flight=false;settle=0;}},
  reset(){fit=null;flight=false;age=settle=duration=0;lastEye=shown=null;mode='track';},
  frame(live,dt,world,p){
   dt=clamp(dt,0,.05);
   if(!flight&&mode==='track')return copyCamera(live);
   if(flight)age+=dt;else settle+=dt;
   if(!flight&&settle>=.85){this.reset();return copyCamera(live);}
   const envelope=flight?smooth(age/Math.min(.38,duration*.35)):1-smooth(settle/.85);
   const wide={...copyCamera(live),zoom:live.zoom*(1-.48*envelope)};
   const goal=fit?.camera?{...fit.camera,width:live.width,height:live.height}:null;
   let c=goal?blendCamera(live,goal,envelope):wide;
   let e=eyeOf(c);
   if(!clear(world,e,p)||(lastEye&&!clear(world,lastEye,e,.002))){
    c=wide;e=eyeOf(c);mode='wide-fallback';
   }else mode=goal?'profile':'wide';
   shown=copyCamera(c);lastEye=e;return c;
  },
  get state(){return {mode,flight,age,settle,duration,visibility:fit?.visibility??null};}
 };
}
