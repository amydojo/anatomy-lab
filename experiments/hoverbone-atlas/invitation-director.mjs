// DIRECTOR 003 / INVITATION. Separate simulated performer, never the player.
// Cinematic edits are intentional; no interpolated body geometry, fake trails or injected energy.
import {copyCamera,eyeOf,boundsOf,blendCamera} from './director.mjs';
import {fitReveal,sampleBounds} from './invitation.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const arr=p=>[p.x,p.y,p.z];
const STEP=1/240;
export const DURATION=34;
const idle=[{engaged:false,u:0},{engaged:false,u:0}];
export function scoreInput(t,boost){
 if(boost||t>=28)return idle;
 // A performed input score, not prescribed motion. Both ports use the real
 // actuator mapping and the accepted collision/energy machinery.
 const phase=2*Math.PI*(1.86*t+.055*Math.sin(t*.8)),a=clamp(t/.55);
 const bias=.13*Math.sin(t*.64);
 return [{engaged:true,u:clamp(a*.92*Math.sin(phase)+bias,-1,1)},{engaged:true,u:clamp(a*.92*Math.sin(phase+2*Math.PI/3)+bias,-1,1)}];
}
function camera(eye,target,up,zoom,live,anchorY=.5){
 const back=unit(sub(eye,target)),right=unit(cross(up,back),unit(cross([0,0,1],back),[1,0,0])),vertical=unit(cross(back,right));
 return {...live,target:{x:target[0],y:target[1],z:target[2]},marrowBasis:[...right,...vertical,...back],marrowDistance:Math.max(.015,len(sub(eye,target))),zoom,anchorX:.5,anchorY};
}
function clear(world,p,e){const d=sub(e,p),L=len(d);return L>.004&&!world.ray(p,mul(d,1/L),Math.max(0,L-.002));}
export function createKineticDirector({T,actor,ride,onStep=()=>{},onDispose=()=>{},onArrival=()=>null,getTrail=()=>[]}){
 const {center,radius:R}=boundsOf(T),world=T.world,front=[0,0,T.faceSign||1];
 const vertices=sampleBounds(T);let reveal=null,revealSize='',arrival=null;
 let elapsed=0,mode='overture',acc=0,steps=0,launched=false,launchTime=null,peak=0,launchPeak=0,launchSpeed=0,delivered=0,lastShot='',shown=copyCamera(ride),motion=null,fade=0,disposed=false,lastSafe=null,blockedShots=0;
 const dispose=()=>{if(!disposed){disposed=true;onDispose();}};
 const actorFrame=(t,live)=>{
  const vis=actor.visual(),p=actor.board().gimbal,n=unit(vis.n),raw=unit(sub(vis.v,mul(n,dot(vis.v,n))),vis.f);
  motion=unit(mix(motion||raw,raw,.12),raw);const f=unit(sub(motion,mul(n,dot(motion,n))),vis.f),side=unit(cross(n,f),[1,0,0]);
  const v=actor.speed(),od=actor.m.overdrive;
  let shot,desired;
  // The edit is motivated by what the instrument is doing. The discharge
  // receives priority over the scheduled shot, and is never synthesized.
  if(od.boost&&!(t>=11&&t<17.4)){shot='discharge';desired={n:.48,f:-.88,s:.17,d:.34,zoom:18,look:.045};}
  else if(t<3.4){shot='mechanism';desired={n:.52,f:-.32,s:.8,d:.105,zoom:58,look:.006};}
  else if(t<7.8){shot='tracking';desired={n:.35,f:-.25,s:.91,d:.25,zoom:23,look:.025};}
  else if(t<11){shot='carve';desired={n:.54,f:.70,s:.47,d:.29,zoom:20,look:.035};}
  else if(t<17.4||t>=28.0){
   shot=t<17.4?'revelation':'imprint';
   const size=live.width+'x'+live.height+':'+shot;
   if(!reveal||revealSize!==size){reveal=fitReveal(T,live,getTrail(),vertices);revealSize=size;}
   // Stable frame: recognition is the event. No zoom-away under the tagline.
   return {camera:copyCamera(reveal.camera),shot,cut:false,actor,wide:true};
  }else if(t<20.2){shot='surface';desired={n:.34,f:-.60,s:-.70,d:.23,zoom:31,look:.025};}
  else{shot='pursuit';desired={n:.57,f:-.78,s:.10,d:.32,zoom:23,look:.05};}
  const target=add(p,mul(f,desired.look*Math.min(1,v/2)));
  // Clearance candidates retain the desired shot when possible; lift away
  // from the surface rather than put the camera inside a ridge.
  let c=null;
  for(const [lift,flip,dist] of [[0,1,1],[.5,1,1],[.9,-1,1],[1.8,1,.8]]){
   const dir=unit(add(add(mul(n,desired.n+lift),mul(f,desired.f)),mul(side,desired.s*flip)),n);
   const eye=add(p,mul(dir,desired.d*dist));
   if(clear(world,p,eye)){c=camera(eye,target,n,desired.zoom*dist,live,.49);break;}
  }
  if(!c){blockedShots++;const eye=add(p,mul(n,.11));c=camera(eye,p,f,25,live,.49);}
  return {camera:c,shot,cut:!clear(world,p,eyeOf(c)),actor,wide:false};
 };
 const api={
  get active(){return mode!=='ride';},get mode(){return mode;},get elapsed(){return elapsed;},
  get qualification(){return {source:'scripted real-physics performer',steps,ridden:actor.stats.ridden,peak,launchTime,launchSpeed,launchPeak,delivered,blockedShots,held:actor.stats.held,reveal:reveal?{visible:reveal.seen,anterior:reveal.frontSeen,samples:reveal.sampleCount}:null,arrival};},
  touch(){if(mode==='ride'||mode==='handoff')return;if(mode==='invitation'){mode='ride';dispose();return;}mode='handoff';fade=0;dispose();},
  close(){mode='ride';dispose();},
  frame(dt,live){
   dt=clamp(dt,0,.05);
   if(mode==='ride')return {camera:copyCamera(live),veil:0,copy:'',invite:false,mode};
   if(mode==='handoff'){
    fade+=dt;const u=clamp(fade/.38);
    if(u>=1)mode='ride';
    return {camera:copyCamera(live),veil:1-smooth(u),copy:'',invite:false,mode};
   }
   if(mode==='invitation')return {camera:copyCamera(live),veil:0,copy:'Now explore it.',opacity:1,invite:true,mode};
   elapsed+=dt;acc+=dt;
   while(acc>=STEP){
    const od=actor.m.overdrive;
    if(!launched&&elapsed>=17.5&&od.stored>=400&&actor.speed()>.8){launched=actor.launch({fraction:1,powerScale:1});if(launched){launchTime=elapsed;launchSpeed=actor.speed();}}
    actor.step(scoreInput(actor.m.time,od.boost),STEP);steps++;
    peak=Math.max(peak,actor.speed());if(od.boost)launchPeak=Math.max(launchPeak,actor.speed());delivered=od.delivered;
    onStep(actor,STEP,steps);acc-=STEP;
   }
   if(elapsed>=DURATION){mode='invitation';arrival=onArrival();dispose();return {camera:copyCamera(arrival?.camera||live),veil:0,copy:'Now explore it.',opacity:1,invite:true,mode};}
   const f=actorFrame(elapsed,live);
   // Edits occur at intentional shot changes. Within a shot use a modest
   // camera blend only if the interpolated eye preserves the subject sightline.
   const changed=f.shot!==lastShot;
   if(changed){shown=f.camera;lastShot=f.shot;}
   else if(f.wide)shown=f.camera;
   else{
    const c=blendCamera(shown,f.camera,1-Math.exp(-dt*17));
    shown=clear(world,actor.board().gimbal,eyeOf(c))?c:f.camera;
   }
   const copy=elapsed>=11.8&&elapsed<17.2?"You've lived here your entire life.":'';
   const opacity=copy?smooth((elapsed-11.8)/.65)*(1-smooth((elapsed-16.4)/.8)):0;
   // End with a deliberate fade back to the waiting player instrument.
   const veil=Math.max(1-smooth(elapsed/.40),smooth((elapsed-33.35)/.65));
   return {...f,camera:copyCamera(shown),veil,copy,opacity,invite:false,mode,cut:f.cut||(!f.wide&&!clear(world,actor.board().gimbal,eyeOf(shown)))};
  }
 };return api;
}
// Optional original procedural sound. Explicit click to unlock Web Audio.
// No external media, no auto-play promise, no change to simulation.
export function createScore(){
 let ctx=null,master=null,bass=null,air=null,shimmer=null;
 return {
  get enabled(){return !!ctx&&ctx.state==='running';},
  async toggle(){
   if(ctx?.state==='running'){await ctx.suspend();return false;}
   if(!ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;ctx=new C();master=ctx.createGain();master.gain.value=.0;master.connect(ctx.destination);
    const tone=(type,freq,gain)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=gain;o.connect(g);g.connect(master);o.start();return {o,g};};
    bass=tone('sine',48,.32);air=tone('triangle',96,.10);shimmer=tone('sine',192,.04);
   }
   await ctx.resume();return ctx.state==='running';
  },
  frame(f){
   if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime,a=f?.actor,od=a?.m.overdrive,v=a?.speed()||0;
   const wide=f?.wide,release=od?.boost,level=f?.mode==='overture' ? .11 : 0;
   master.gain.setTargetAtTime(level,t,.18);
   bass.o.frequency.setTargetAtTime(48+v*5+(release?12:0),t,.13);
   air.o.frequency.setTargetAtTime(wide?144:96+v*10,t,.24);
   air.g.gain.setTargetAtTime(wide ? .16 : .06+v*.015,t,.18);
   shimmer.g.gain.setTargetAtTime(release ? .12 : .02,t,.09);
  },
  silence(){if(ctx&&master)master.gain.setTargetAtTime(0,ctx.currentTime,.08);}
 };
}
