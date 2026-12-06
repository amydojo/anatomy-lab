// TRAILER 002 / CHOREOGRAPHY. Music is editorial authority. Separate simulated performer, never the player.
// Cinematic edits are intentional; no interpolated body geometry, fake trails or injected energy.
import {copyCamera,eyeOf,boundsOf,blendCamera} from './director.mjs';
import {fitReveal,sampleBounds} from './invitation.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const arr=p=>[p.x,p.y,p.z];
const STEP=1/240;
export const DURATION=48;
const idle=[{engaged:false,u:0},{engaged:false,u:0}];
export function scoreInput(t,boost){
 if(boost||(t>=39.5&&t<44)||t>=47.5)return idle;
 // Measured V046 onsets approximately n*0.25 seconds; 120 BPM.
 // Planar qualification: 2 Hz drive gives elastic-energy crests ~22ms
 // after the quarter-second grid at 4–8s. No prescribed deck pose.
 const a=t<2?.55+.25*smooth(t/2):t<8?.89:t<16?.76:t<28?.94:t<36?.83:.72;
 const gain=a*smooth(t/.5)*(t>=44?smooth((t-44)/.35):1);
 const phase=4*Math.PI*t,bias=.12*Math.sin(2*Math.PI*t/4);
 return [{engaged:true,u:clamp(gain*Math.sin(phase)+bias,-1,1)},{engaged:true,u:clamp(gain*Math.sin(phase+2*Math.PI/3)+bias,-1,1)}];
}
function camera(eye,target,up,zoom,live,anchorY=.5){
 const back=unit(sub(eye,target)),right=unit(cross(up,back),unit(cross([0,0,1],back),[1,0,0])),vertical=unit(cross(back,right));
 return {...live,target:{x:target[0],y:target[1],z:target[2]},marrowBasis:[...right,...vertical,...back],marrowDistance:Math.max(.015,len(sub(eye,target))),zoom,anchorX:.5,anchorY};
}
function clear(world,p,e){const d=sub(e,p),L=len(d);return L>.004&&!world.ray(p,mul(d,1/L),Math.max(0,L-.002));}
export function createKineticDirector({T,actor,ride,onStep=()=>{},onDispose=()=>{},onArrival=()=>null,getTrail=()=>[]}){
 const {center,radius:R}=boundsOf(T),world=T.world,front=[0,0,T.faceSign||1];
 const vertices=sampleBounds(T);let reveal=null,revealSize='',arrival=null;
 let elapsed=0,mode='overture',steps=0,maxLag=0,lateFrames=0,launchAttempted=false,launched=false,launchTime=null,peak=0,launchPeak=0,launchSpeed=0,delivered=0,lastShot='',shown=copyCamera(ride),motion=null,fade=0,disposed=false,lastSafe=null,blockedShots=0;
 const dispose=()=>{if(!disposed){disposed=true;onDispose();}};
 const actorFrame=(t,live)=>{
  const vis=actor.visual(),p=actor.board().gimbal,n=unit(vis.n),raw=unit(sub(vis.v,mul(n,dot(vis.v,n))),vis.f);
  motion=unit(mix(motion||raw,raw,.12),raw);const f=unit(sub(motion,mul(n,dot(motion,n))),vis.f),side=unit(cross(n,f),[1,0,0]);
  const v=actor.speed(),od=actor.m.overdrive;
  let shot,desired;
  // The edit is motivated by what the instrument is doing. The discharge
  // receives priority over the scheduled shot, and is never synthesized.
  // Musical edit points are derived from the supplied track's 120 BPM pulse.
  // Actual launch takes precedence during action shots only; reveal stays held.
  // Phrase-scale cuts, not a metronomic slideshow. Start the close-ups on
  // downbeats, hold the recognition, then accelerate the edit in the drop.
  const wide=(t>=10&&t<16)||(t>=28&&t<30)||(t>=36&&t<40);
  if(wide){
   shot=t<16?'anatomical-reveal':t<30?'imprint':'scale';
   const size=live.width+'x'+live.height+':'+shot;
   if(!reveal||revealSize!==size){reveal=fitReveal(T,live,getTrail(),vertices);revealSize=size;}
   return {camera:copyCamera(reveal.camera),shot,cut:false,actor,wide:true};
  }
  if(t>=40&&t<44)return {camera:copyCamera(shown),shot:'title',cut:false,actor,wide:true};
  // Launch framing is on the downbeat; the physical effect is earned or absent.
  if(t>=16&&t<18){shot='release-phrase';desired={n:.55,f:-.88,s:.17,d:.34,zoom:17,look:.05};}
  else if(t<1){shot='caster-detail';desired={n:.45,f:-.22,s:.86,d:.10,zoom:57,look:.004};}
  else if(t<2){shot='articulation';desired={n:.85,f:.15,s:.62,d:.14,zoom:40,look:.01};}
  else if(t<4){shot='lateral';desired={n:.40,f:-.25,s:.91,d:.24,zoom:23,look:.025};}
  else if(t<8){shot='trail-split';desired={n:1.2,f:-.45,s:.35,d:.31,zoom:16,look:-.018};}
  else if(t<10){shot='pullback';desired={n:1.6,f:-.6,s:.4,d:.52,zoom:9,look:.04};}
  else if(t<20){shot='pursuit';desired={n:.57,f:-.78,s:.10,d:.32,zoom:22,look:.05};}
  else if(t<21){shot='head-on';desired={n:.50,f:.88,s:.18,d:.22,zoom:28,look:.015};}
  else if(t<22){shot='bank';desired={n:.48,f:-.35,s:-.91,d:.25,zoom:24,look:.025};}
  else if(t<23){shot='mechanical-insert';desired={n:.8,f:.2,s:.7,d:.13,zoom:45,look:.005};}
  else if(t<24){shot='counterbank';desired={n:.48,f:-.35,s:.91,d:.25,zoom:24,look:.025};}
  else if(t<26){shot='trailing-line';desired={n:1.2,f:-.60,s:.35,d:.38,zoom:14,look:-.025};}
  else if(t<28){shot='chase-low';desired={n:.34,f:-.88,s:.25,d:.24,zoom:26,look:.045};}
  else if(t<32){shot='surface';desired={n:.34,f:-.60,s:-.70,d:.23,zoom:29,look:.025};}
  else if(t<34){shot='countercarve';desired={n:.68,f:.65,s:.50,d:.30,zoom:20,look:.03};}
  else if(t<36){shot='drawing';desired={n:1.5,f:-.3,s:.4,d:.42,zoom:12,look:-.03};}
  else if(t<46){shot='stinger-lateral';desired={n:.48,f:-.30,s:.85,d:.26,zoom:22,look:.025};}
  else {shot='stinger-pursuit';desired={n:.70,f:-.84,s:.15,d:.34,zoom:18,look:.045};}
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
  get qualification(){return {source:'scripted real-physics performer',steps,ridden:actor.stats.ridden,peak,launchTime,launchSpeed,launchPeak,delivered,blockedShots,held:actor.stats.held,maxLag,lateFrames,simulationTime:steps*STEP,editTime:elapsed,reveal:reveal?{visible:reveal.seen,anterior:reveal.frontSeen,samples:reveal.sampleCount}:null,arrival};},
  touch(){if(mode==='ride'||mode==='handoff')return;if(mode==='invitation'){mode='ride';dispose();return;}mode='handoff';fade=0;dispose();},
  close(){mode='ride';dispose();},
  frame(dt,live,mediaTime=null){
   dt=clamp(dt,0,.05);
   if(mode==='ride')return {camera:copyCamera(live),veil:0,copy:'',invite:false,mode};
   if(mode==='handoff'){
    fade+=dt;const u=clamp(fade/.38);
    if(u>=1)mode='ride';
    return {camera:copyCamera(live),veil:1-smooth(u),copy:'',invite:false,mode};
   }
   if(mode==='invitation')return {camera:copyCamera(live),veil:0,copy:'Now explore it.',opacity:1,invite:true,mode};
   // Media position is the edit clock. Audio is never retimed by rendering.
   // Use monotonic time; silent playback falls back to frame time.
   elapsed=Math.min(DURATION,Math.max(elapsed,Number.isFinite(mediaTime)?mediaTime:elapsed+dt));
   const targetSteps=Math.floor(elapsed/STEP+1e-7);
   // Bounded catch-up prevents runaway CPU work. Preserve all fixed steps;
   // do not teleport the actor to conceal a slow device.
   let budget=48;
   while(steps<targetSteps&&budget-->0){
    const od=actor.m.overdrive,t=steps*STEP;
    if(!launchAttempted&&steps>=3840){launchAttempted=true;if(od.stored>=400&&actor.speed()>.8){launched=actor.launch({fraction:1,powerScale:1});if(launched){launchTime=t;launchSpeed=actor.speed();}}}
    actor.step(scoreInput(t,od.boost),STEP);steps++;
    peak=Math.max(peak,actor.speed());if(od.boost)launchPeak=Math.max(launchPeak,actor.speed());delivered=od.delivered;
    onStep(actor,STEP,steps);
   }
   const lag=Math.max(0,elapsed-steps*STEP);maxLag=Math.max(maxLag,lag);if(lag>.05)lateFrames++;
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
   const copy=elapsed>=10.5&&elapsed<15.5?"You've lived here your entire life.":elapsed>=36.5&&elapsed<39.6?'Now explore it.':'';
   const opacity=copy?(elapsed<16?smooth((elapsed-10.5)/.5)*(1-smooth((elapsed-14.8)/.7)):smooth((elapsed-36.5)/.5)*(1-smooth((elapsed-39)/.6))):0;
   // End with a deliberate fade back to the waiting player instrument.
   const title=elapsed>=40&&elapsed<44, titleOpacity=title?smooth((elapsed-40)/.28)*(1-smooth((elapsed-43.55)/.45)):0;
   const titleVeil=smooth((elapsed-39.65)/.35)*(1-smooth((elapsed-43.65)/.35));
   const veil=Math.max(1-smooth(elapsed/.40),titleVeil,smooth((elapsed-47.35)/.65));
   return {...f,camera:copyCamera(shown),veil,copy,opacity,titleOpacity,invite:false,mode,cut:f.cut||(!f.wide&&!clear(world,actor.board().gimbal,eyeOf(shown)))};
  }
 };return api;
}
