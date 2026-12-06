import {createTakeGate,healthyPose} from './take-gate.mjs';
import {gesture,features} from './kinetic-score.mjs';
// TRAILER / KINETIC SCORE 002 — TAKE GATE — typography owns the recognition composition. Music is editorial authority. Separate simulated performer, never the player.
// Cinematic edits are intentional; no interpolated body geometry, fake trails or injected energy.
import {copyCamera,eyeOf,boundsOf,blendCamera} from './director.mjs';
import {fitReveal,sampleBounds} from './invitation.mjs';
import {createThreshold,probeAhead} from './threshold.mjs';
import {createRehearsal} from './rehearsal.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const arr=p=>[p.x,p.y,p.z];
const STEP=1/240;
export const DURATION=96;
export function sceneId(t){return t>=80?'cranium':t>=64?'ilium':t>=44?'femur':'cranium';}
const idle=[{engaged:false,u:0},{engaged:false,u:0}];
export function scoreInput(t,boost){return gesture(t,boost,1);}

function camera(eye,target,up,zoom,live,anchorY=.5){
 const back=unit(sub(eye,target)),right=unit(cross(up,back),unit(cross([0,0,1],back),[1,0,0])),vertical=unit(cross(back,right));
 return {...live,target:{x:target[0],y:target[1],z:target[2]},marrowBasis:[...right,...vertical,...back],marrowDistance:Math.max(.015,len(sub(eye,target))),zoom,anchorX:.5,anchorY};
}
function clear(world,p,e){const d=sub(e,p),L=len(d);return L>.004&&!world.ray(p,mul(d,1/L),Math.max(0,L-.002));}
export function createKineticDirector({T,actor,ride,onStep=()=>{},onDispose=()=>{},onArrival=()=>null,getTrail=()=>[],scenes={},getLiveCamera=()=>ride,onAdopt=()=>{},spatialType=false,takeBanks={},onTake=()=>{},getFallbackActor=()=>null}){
 const primary={id:'cranium',T,actor,getTrail,onStep},sceneFor=t=>scenes[sceneId(t)]||primary;
 const sceneVertices=new Map();let reveal=null,revealSize='',arrival=null,shownScene=null,portal=null,portalWait=0,adopted=false,settle=0;
 const sceneSteps={cranium:0,femur:0,ilium:0},launches=[];const attempted=new Set(),rehearsals=new Map(),gates=new Map(),cuts=[];let arrivalFrozen=false,arrivalChecked=false,finalChecked=false,arrivalReserve=null;
 const gate=scene=>{if(!gates.has(scene))gates.set(scene,createTakeGate());return gates.get(scene);};
 const cut=(scene,t,reason,take)=>{if(!take?.actor)return false;scene.actor=take.actor;if(scene===primary)actor=take.actor;gates.set(scene,createTakeGate());gate(scene).reset(t,scene.actor);rehearsals.delete(scene);lastShot='';motion=null;reveal=null;cuts.push({t,scene:scene.id,reason,spawn:take.name});onTake(scene,t,take);return true;};
 const reserve=(scene)=>takeBanks[scene.id]?.takes?.shift();
 const arrivalTake=()=>takeBanks.arrival?.takes?.shift();
 const monitor=scene=>{if(!rehearsals.has(scene))rehearsals.set(scene,createRehearsal());return rehearsals.get(scene);};
 let elapsed=0,mode='overture',steps=0,maxLag=0,lateFrames=0,launchAttempted=false,launched=false,launchTime=null,peak=0,launchPeak=0,launchSpeed=0,delivered=0,lastShot='',shown=copyCamera(ride),motion=null,fade=0,disposed=false,lastSafe=null,blockedShots=0;
 const dispose=()=>{if(!disposed){disposed=true;onDispose(adopted);}};
 const actorFrame=(t,live)=>{
  const scene=sceneFor(t),{T,actor}=scene,world=T.world;
  if(shownScene!==scene){shownScene=scene;motion=null;reveal=null;revealSize='';lastShot='';}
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
  const cover=(monitor(scene).stalled||gate(scene).stalled)&&t<88&&!(t>=10&&t<18)&&!(t>=80&&t<82);
  const wide=cover||(t>=10&&t<16)||(t>=28&&t<30)||(t>=36&&t<44)||(t>=48&&t<50)||(t>=60&&t<64)||(t>=68&&t<70)||(t>=74&&t<78)||(t>=90&&t<94);
  if(wide){
   shot=cover?'trace-recovery':t<16?'anatomical-reveal':t<30?'imprint':t<44?'cranial-scale':t<50?'runway-reveal':t<64?'runway-scale':t<70?'bowl-reveal':t<78?'bowl-scale':'final-imprint';
   const size=scene.id+':'+live.width+'x'+live.height+':'+shot;
   if(!sceneVertices.has(scene))sceneVertices.set(scene,sampleBounds(T));
   if(!reveal||revealSize!==size){reveal=fitReveal(T,live,scene.getTrail(),sceneVertices.get(scene));revealSize=size;}
   const c=copyCamera(reveal.camera);
   if(t>=10&&t<16){if(live.width<live.height){c.anchorY+=.145;}else{c.anchorX=.72;c.zoom*=.76;}}
   const phase=t<16?(t-10)/6:t<44?(t-36)/8:t<64?(t-60)/4:(t-74)/4;
   const u=smooth(clamp(phase)),B=c.marrowBasis,base=arr(c.target);
   // Gentle world-space lateral reveal, lens breathing; exact camera ray guard.
   const drift=mul(B.slice(0,3),c.marrowDistance*.035*(u-.5)),q=add(base,drift),candidate={...c,target:{x:q[0],y:q[1],z:q[2]},zoom:c.zoom*(1+.09*u)};
   const e=eyeOf(c),e2=eyeOf(candidate),delta=sub(e2,e),L=len(delta);
   const accepted=L<1e-7||!world.ray(e,mul(delta,1/L),L);
   return {camera:accepted?candidate:c,shot,cut:false,actor,scene,wide:true};
  }
  if(t>=78&&t<80)return {camera:copyCamera(shown),shot:'title',cut:false,actor,scene,wide:true};
  if((t>=16&&t<18)||(t>=80&&t<82)){shot='release-'+Math.floor(t/16);desired={n:.55,f:-.88,s:.17,d:.34,zoom:17,look:.05};}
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
  else if(t<46){shot='runway-entry';desired={n:.28,f:.72,s:.56,d:.30,zoom:21,look:.06};}
  else if(t<48){shot='runway-parallax';desired={n:.19,f:-.94,s:.20,d:.30,zoom:23,look:.075};}
  else if(t<52){shot='runway-sidelong';desired={n:.65,f:-.10,s:.87,d:.32,zoom:19,look:.035};}
  else if(t<54){shot='runway-caster';desired={n:.65,f:.24,s:.74,d:.12,zoom:46,look:.005};}
  else if(t<56){shot='runway-top';desired={n:1.7,f:-.4,s:.22,d:.39,zoom:14,look:-.025};}
  else if(t<58){shot='runway-head';desired={n:.45,f:.86,s:.24,d:.28,zoom:23,look:.025};}
  else if(t<60){shot='runway-line';desired={n:.86,f:-.6,s:-.48,d:.37,zoom:16,look:-.035};}
  else if(t<66){shot='bowl-entry';desired={n:.65,f:.70,s:.4,d:.30,zoom:19,look:.035};}
  else if(t<68){shot='bowl-bank';desired={n:.48,f:-.35,s:-.91,d:.23,zoom:25,look:.025};}
  else if(t<72){shot='bowl-orbit';desired={n:1.0,f:.22,s:.8,d:.32,zoom:19,look:.018};}
  else if(t<74){shot='bowl-crest';desired={n:.42,f:-.8,s:.5,d:.28,zoom:22,look:.04};}
  else if(t<84){shot='final-pursuit';desired={n:.55,f:-.88,s:.2,d:.32,zoom:20,look:.06};}
  else if(t<85){shot='final-mechanism';desired={n:.65,f:.24,s:.76,d:.14,zoom:41,look:.006};}
  else if(t<86){shot='final-bank';desired={n:.42,f:-.35,s:-.9,d:.25,zoom:25,look:.02};}
  else if(t<88){shot='final-trails';desired={n:1.4,f:-.48,s:.37,d:.38,zoom:15,look:-.03};}
  else if(t<90){shot='final-head-on';desired={n:.57,f:.85,s:.12,d:.32,zoom:20,look:.045};}
  else {shot='final-stinger';desired={n:.68,f:-.82,s:.22,d:.33,zoom:18,look:.05};}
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
  return {camera:c,shot,cut:!clear(world,p,eyeOf(c)),actor,scene,wide:false};
 };
 const api={
  get active(){return mode!=='ride';},get mode(){return mode;},get elapsed(){return elapsed;},
  get qualification(){return {source:'V046 spectral-envelope kinetic score, physical performer',scoreFeatures:features(elapsed),steps,ridden:actor.stats.ridden,peak,launchTime,launchSpeed,launchPeak,delivered,blockedShots,held:actor.stats.held,maxLag,lateFrames,simulationTime:steps*STEP,editTime:elapsed,sceneSteps:{...sceneSteps},launches:launches.slice(),availableScenes:['cranium',...Object.keys(scenes)],takes:{cuts:cuts.slice(),preflight:Object.fromEntries(Object.entries(takeBanks).map(([k,b])=>[k,b.report])),gates:[...gates].map(([s,g])=>({scene:s.id,...g.report}))},rehearsal:[...rehearsals].map(([scene,m])=>({scene:scene.id,...m.report})),reveal:reveal?{visible:reveal.seen,anterior:reveal.frontSeen,samples:reveal.sampleCount}:null,arrival};},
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
   if(mode==='invitation'){settle+=dt;return {camera:copyCamera(live),veil:arrival?.fallback?Math.max(0,1-settle/.5):0,copy:'Now explore it.',opacity:1,invite:true,mode,threshold:1};}
   // Media position is the edit clock. Audio is never retimed by rendering.
   // Use monotonic time; silent playback falls back to frame time.
   elapsed=Math.min(DURATION,Math.max(elapsed,Number.isFinite(mediaTime)?mediaTime:elapsed+dt));
   const targetSteps=Math.floor(elapsed/STEP+1e-7);
   // Bounded catch-up prevents runaway CPU work. Preserve all fixed steps;
   // do not teleport the actor to conceal a slow device.
   let budget=48;
   while(steps<targetSteps&&budget-->0){
    const t=steps*STEP,scene=sceneFor(t);
    // Replace a failed take at a half-second editorial boundary, never inside a physical step.
    if(t<88&&steps%120===0&&gate(scene).stalled)cut(scene,t,'failed-take',reserve(scene));
    if(steps===19200&&gate(primary).stalled)cut(primary,t,'finale-retake',reserve(primary));
    const a=scene.actor,od=a.m.overdrive;
    for(const beat of [16,80])if(!attempted.has(beat)&&steps>=Math.round(beat/STEP)){
      attempted.add(beat);if(od.stored>=400&&a.speed()>.8&&a.launch({fraction:1,powerScale:1})){launches.push({t,scene:scene.id,speed:a.speed()});launched=true;launchTime=t;launchSpeed=a.speed();}
    }
    const input=scoreInput(t,od.boost);
    if(!arrivalFrozen){a.step(monitor(scene).input(t,a,input),STEP);gate(scene).observe(t,a,input.some(x=>x.engaged));}
    steps++;sceneSteps[scene.id]=(sceneSteps[scene.id]||0)+1;
    peak=Math.max(peak,a.speed());if(od.boost)launchPeak=Math.max(launchPeak,a.speed());delivered=od.delivered;
    if(!arrivalFrozen)scene.onStep(a,STEP,steps);
   }
   const lag=Math.max(0,elapsed-steps*STEP);maxLag=Math.max(maxLag,lag);if(lag>.05)lateFrames++;
   if(elapsed>=88){
    // Do not start the portal until physics has actually reached the final phrase.
    if(!arrivalChecked&&steps>=21120){arrivalChecked=true;if(!gate(primary).arrivalOK(actor,88)){
      arrivalReserve=arrivalTake();if(arrivalReserve){cut(primary,88,'arrival-retake',arrivalReserve);arrivalFrozen=true;}
      else{const fallback=getFallbackActor();if(fallback){cut(primary,88,'validated-player-spawn',{actor:fallback,name:'PLAYER SPAWN'});arrivalFrozen=true;}}
    }}
    if(!arrivalChecked){return {camera:copyCamera(shown),shot:'finale-hold',actor,scene:primary,wide:true,cut:false,veil:0,copy:'',opacity:0,invite:false,mode};}
    const close=getLiveCamera(actor,dt,live);
    if(!portal)portal=createThreshold(T,shown,close,actor,getTrail());
    const p=portal.frame(elapsed,close);
    if(elapsed>=DURATION&&steps>=targetSteps){
     // Final coast can still hit a crease. Fail closed rather than give the player a jam.
     if(!finalChecked){finalChecked=true;if(!arrivalFrozen&&!gate(primary).arrivalOK(actor,88)){
       const take=arrivalTake()||{actor:getFallbackActor(),name:'PLAYER SPAWN'};
       if(cut(primary,96,'final-coast-rejected',take)){arrivalFrozen=true;const safe=getLiveCamera(actor,dt,live);adopted=true;arrival=onAdopt(actor,safe,probeAhead(T,actor,getTrail()),{wide:portal.wide,blocked:portal.blocked,fallback:true,takeSafety:true})||{fallback:true};mode='invitation';dispose();return {camera:copyCamera(safe),veil:1,copy:'Now explore it.',opacity:1,invite:true,mode,threshold:1};}
     }}
     portalWait+=dt;
     if(p.ready||portalWait>=1.5){
      adopted=true;arrival=onAdopt(actor,close,probeAhead(T,actor,getTrail()),{wide:portal.wide,blocked:portal.blocked,fallback:!p.ready,takeSafety:arrivalFrozen})||{fallback:!p.ready};
      mode='invitation';dispose();return {camera:copyCamera(close),veil:p.ready?0:1,copy:'Now explore it.',opacity:1,invite:true,mode,threshold:1};
     }
    }
    shown=p.camera;return {camera:copyCamera(shown),shot:'threshold',actor,scene:primary,wide:true,cut:p.cut,veil:0,copy:elapsed>=92.5?'Now explore it.':'',opacity:smooth((elapsed-92.5)/1.5),invite:false,mode,threshold:smooth((elapsed-91)/5),arrivalCamera:copyCamera(close)};
   }
   const f=actorFrame(elapsed,live);
   // Edits occur at intentional shot changes. Within a shot use a modest
   // camera blend only if the interpolated eye preserves the subject sightline.
   const changed=f.shot!==lastShot;
   if(changed){shown=f.camera;lastShot=f.shot;}
   else if(f.wide)shown=f.camera;
   else{
    const c=blendCamera(shown,f.camera,1-Math.exp(-dt*17));
    shown=clear(f.scene.T.world,f.actor.board().gimbal,eyeOf(c))?c:f.camera;
   }
   const copy=elapsed>=10.5&&elapsed<15.5?"You've lived here your entire life.":elapsed>=90.5&&elapsed<94?'Now explore it.':'';
   const opacity=copy?(elapsed<16?smooth((elapsed-10.5)/.5)*(1-smooth((elapsed-14.8)/.7)):smooth((elapsed-90.5)/.5)*(1-smooth((elapsed-93.4)/.6))):0;
   // End with a deliberate fade back to the waiting player instrument.
   const title=elapsed>=78&&elapsed<80, titleOpacity=title?smooth((elapsed-78)/.18)*(1-smooth((elapsed-79.72)/.28)):0;
   const titleVeil=smooth((elapsed-77.65)/.35)*(1-smooth((elapsed-79.75)/.25));
   const veil=Math.max(1-smooth(elapsed/.40),titleVeil,0);
   return {...f,camera:copyCamera(shown),veil,copy,opacity,titleOpacity,invite:false,mode,cut:f.cut||(!f.wide&&!clear(f.scene.T.world,f.actor.board().gimbal,eyeOf(shown)))};
  }
 };return api;
}
