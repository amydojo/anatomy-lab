/* RESONANCE 001 — read-only physics observer; bounded dual-rumble commands. */
(function(root){'use strict';
function synthesize() {
 const clamp=x=>Math.max(0,Math.min(1,x)), norm=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?Math.hypot(...v):null;
 let prev=null, event=null, lastTexture=-Infinity,blockedAt=null, lastRelease=-Infinity,recoveryUntil=0,travel=0,normalChange=0;
 return {reset(){prev=event=null;blockedAt=null;recoveryUntil=0;travel=normalChange=0;lastTexture=lastRelease=-Infinity;},sample(s,now,settings={}){
 const intensity=clamp(settings.intensity??.75),texture=clamp(settings.texture??.65),impact=clamp(settings.impact??.75),restraint=clamp(settings.restraint??.5);
 const speed=norm(s.v), n=s.contactNormal, f=s.f, material=settings.profile==="float"?"float":settings.profile==="grain"?"grain":"conduction", revised=material!=="conduction";
 const silence={name:"SILENCE",strong:0,weak:0};
 if(speed===null||!Number.isFinite(now)){this.reset();return silence;}
 const old=prev,dt=old?(now-old.now)/1000:0,remount=old&&(s.remounts!==old.remounts||s.steps<old.steps);
 prev={now,speed,n:Array.isArray(n)?n.slice():null,f:Array.isArray(f)?f.slice():null,id:s.id,ground:s.ground,glide:s.glide,blocked:s.edgeBlocked,landings:s.landings,remounts:s.remounts,steps:s.steps,p:Array.isArray(s.p)?s.p.slice():null};
 if(!old||dt<=0||dt>.18||remount){event=null;blockedAt=null;recoveryUntil=0;travel=normalChange=0;return silence;}
 const delta=(a,b)=>norm(a)&&norm(b)?Math.acos(Math.max(-1,Math.min(1,a.reduce((z,x,k)=>z+x*b[k],0)/(norm(a)*norm(b))))):0;
 const stable=s.ground&&old.ground&&s.id===old.id&&!s.edgeBlocked&&!old.blocked;
 const normalRate=stable?delta(n,old.n)/dt:0, headingRate=stable?delta(f,old.f)/dt:0;
 const moving=clamp((speed-.008)/.12), accel=stable?clamp((speed-old.speed)/dt/.55):0;
 const landing=Number.isFinite(s.landings)&&s.landings>old.landings;
 const separated=!s.ground||s.glide;
 if(revised){if(stable&&!separated&&norm(s.p)!==null&&norm(old.p)!==null){const d=Math.hypot(...s.p.map((x,k)=>x-old.p[k]));if(d<=.06&&speed>.008){travel+=d;normalChange+=delta(n,old.n);}else if(d>.06){travel=normalChange=0;}}else{travel=normalChange=0;}}
 if(landing){const k=clamp((Number.isFinite(s.impact)?s.impact:0)/.18);event=revised?{name:"CONTACT",until:now+150,strong:(.18+.30*k)*impact,weak:0,duration:Math.round(100+50*k),token:now,priority:true}:{name:"CONTACT",until:now+95,strong:(.12+.38*k)*impact,weak:(.18+.22*k)*impact};}
 else if(s.ground&&s.edgeBlocked&&!old.blocked){blockedAt=now;event={name:"RESISTANCE",until:now+100,strong:.30,weak:.10};}
 else if(old.blocked&&!s.edgeBlocked&&s.ground){blockedAt=null;recoveryUntil=now+400;}
 else if(s.glide&&!old.glide){event=revised?null:{name:"LEVITATION",until:now+75,strong:.035,weak:.18};}
 if(!s.edgeBlocked)blockedAt=null;
 if(s.edgeBlocked||!s.ground)recoveryUntil=0;
 if(recoveryUntil&&now<recoveryUntil&&stable&&speed>.012&&now-lastRelease>350&&!landing){recoveryUntil=0;lastRelease=now;event={name:'RELEASE',until:now+85,strong:.07,weak:.30};}
 let out=silence;
 if(revised&&separated){event=null;return {...silence,cut:old.ground&&!old.glide,speed,normalRate,headingRate};}
 if(event&&now<event.until)out=event;
 else if(s.ground&&s.edgeBlocked){if(blockedAt!==null&&now-blockedAt<650&&now-lastTexture>350&&s.push>.12){lastTexture=now;out={name:"RESISTANCE",strong:.12,weak:.035};}}
 else if(s.glide||!s.ground){out=silence;}
 else if(stable&&moving>0&&now-lastTexture>210+restraint*240){
 const carve=clamp(headingRate/3)*moving, grain=clamp(normalRate/4)*moving;
 if(accel>.32)out={name:"AFTERBURN",strong:.26*accel,weak:.08*moving};
 else if(carve>.19)out={name:"CARVE",strong:.18*carve,weak:.18*grain*texture+.07*carve};
 else if(!revised&&(grain>.04||moving>.15))out={name:"GLIDE",strong:0,weak:(.07*moving+.22*grain)*texture};
 else if(revised&&travel>=(material==="grain" ? .022 : .035)&&normalChange>=(material==="grain" ? .045 : .12)&&texture>0){const rough=clamp(normalChange/Math.max(.01,travel)/8);out={name:"GLIDE",strong:0,weak:(.06+.18*rough)*texture,duration:material==="grain"?115:100};travel=normalChange=0;}
 if(out!==silence){lastTexture=now;if(revised&&out.name!=="GLIDE"){travel=normalChange=0;}}
 }
 const gain=intensity*(1-.24*restraint);const motor=x=>x>0?Math.min(.45,gain*(.19+.46*Math.sqrt(clamp(x/.5)))):0;
 return {name:out.name,strong:motor(out.strong),weak:motor(out.weak),duration:out.duration,token:out.token,priority:out.priority,speed,normalRate,headingRate};
 }};
}
function accent(){
 const clamp=x=>Math.max(0,Math.min(1,x)),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),norm=v=>Math.hypot(...v),angle=(a,b)=>vec(a)&&vec(b)&&norm(a)>1e-8&&norm(b)>1e-8?Math.acos(Math.max(-1,Math.min(1,a.reduce((z,x,k)=>z+x*b[k],0)/(norm(a)*norm(b))))):0;
 let prev=null,flightAt=null,blockedAt=null,blockedAnnounced=false,recoveryAt=null,carveLoad=0,carveArmed=true,accelerating=false,lastAccent=-Infinity,lastContact=-Infinity;
 function reset(){prev=null;flightAt=blockedAt=recoveryAt=null;blockedAnnounced=false;carveLoad=0;carveArmed=true;accelerating=false;lastAccent=lastContact=-Infinity;}
 function sample(s,now,settings={}){
 const silence={name:"SILENCE",strong:0,weak:0}, intensity=clamp(settings.intensity??.75), restraint=clamp(settings.restraint??.5),impact=clamp(settings.impact??.75),texture=clamp(settings.texture??.65);
 if(!vec(s.v)||!Number.isFinite(now)){reset();return {...silence,cut:true};}
 const speed=norm(s.v),airborne=!s.ground||s.glide,old=prev,dt=old?(now-old.now)/1000:0;
 const current={now,speed,airborne,blocked:!!s.edgeBlocked,landings:s.landings,remounts:s.remounts,steps:s.steps,id:s.id,v:s.v.slice(),p:vec(s.p)?s.p.slice():null,n:vec(s.contactNormal)?s.contactNormal.slice():null};
 if(!old||dt<=0||dt>.18||s.remounts!==old.remounts||s.steps<old.steps){reset();prev=current;return {...silence,cut:true,speed};}
 prev=current;
 const gap=650+restraint*650;
 const emit=(name,strong,weak,duration,priority=false)=>{const gain=intensity*(1-.16*restraint);if(gain<=0||(!strong&&!weak))return {...silence,speed};lastAccent=now;return {name,strong:Math.min(.45,strong*gain),weak:Math.min(.45,weak*gain),duration,priority,token:now,speed};};
 if(airborne){if(!old.airborne)flightAt=now;blockedAt=recoveryAt=null;blockedAnnounced=false;carveLoad=0;carveArmed=true;accelerating=false;return {...silence,cut:!old.airborne,speed};}
 const landed=Number.isFinite(s.landings)&&s.landings>old.landings;
 if(landed){const flightMs=flightAt===null?null:now-flightAt;flightAt=null;carveLoad=0;carveArmed=true;accelerating=false;blockedAt=recoveryAt=null;blockedAnnounced=false;
 const k=Number.isFinite(s.impact)?Math.max(0,s.impact):0,hard=k>=.075,meaningful=flightMs!==null&&flightMs>=550&&k>=.012;
 if((hard||meaningful)&&now-lastContact>=300&&impact>0){lastContact=now;return {...emit("CONTACT",(.39+.28*clamp(k/.18))*impact/.75,hard ? .14*impact : 0,Math.round(115+45*clamp(k/.18)),true),flightMs,impactSpeed:k};}
 return {...silence,speed,flightMs,impactSpeed:k,suppressed:"minor-touchdown"};
 }
 flightAt=null;
 if(s.edgeBlocked){if(blockedAt===null)blockedAt=now;recoveryAt=null;carveLoad=0;carveArmed=true;accelerating=false;if(!blockedAnnounced&&now-blockedAt>=180&&s.push>.12&&now-lastAccent>=gap){blockedAnnounced=true;return emit("RESISTANCE",.56,.08,145);}return {...silence,speed};}
 if(old.blocked){if(blockedAnnounced)recoveryAt=now;blockedAt=null;blockedAnnounced=false;}
 if(recoveryAt!==null){if(now-recoveryAt>650)recoveryAt=null;else if(now-recoveryAt>=100&&speed>.045&&now-lastAccent>=gap){recoveryAt=null;return emit("RELEASE",0,.54,115);}}
 const stable=!old.airborne&&!old.blocked&&s.id===old.id,displacement=stable&&vec(current.p)&&vec(old.p)?norm(current.p.map((x,k)=>x-old.p[k])):0;
 const directionRate=stable&&speed>.04&&old.speed>.04?angle(old.v,s.v)/dt:0,normalRate=stable?angle(old.n,current.n)/dt:0;
 const lateral=speed*directionRate, tangentialAcceleration=stable?(speed-old.speed)/dt:0;
 const accepted=stable&&displacement>1e-5&&displacement<.06;
 if(!accepted){carveLoad=0;carveArmed=true;accelerating=false;return {...silence,speed};}
 const load=lateral>.28&&speed>.085;
 carveLoad=load?carveLoad+dt:Math.max(0,carveLoad-dt*2);
 if(lateral<.12&&carveLoad===0)carveArmed=true;
 if(carveArmed&&carveLoad>=.12&&now-lastAccent>=gap&&texture>0){carveArmed=false;return {...emit("CARVE",.32*texture,.50*texture,135),lateral,normalRate};}
 if(speed<.10||tangentialAcceleration<.08)accelerating=false;
 if(!accelerating&&speed>.15&&old.speed<=.15&&tangentialAcceleration>.4&&now-lastAccent>=gap){accelerating=true;return emit("AFTERBURN",.48,.04,155);}
 return {...silence,speed,normalRate,headingRate:directionRate};
 }
 return {sample,reset};
}
function instrument(){
 const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),len=v=>Math.hypot(...v),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((z,x,i)=>z+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>len(v)>1e-8?v.map(x=>x/len(v)):null,clamp=x=>Math.max(0,Math.min(1,x)),angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
 let prior=null,window=[],lastStep=-1,lastTime=null,lastCue=-Infinity,blocked=0,obstruction=false,recovery=null,grindDistance=0,grindCount=0,grindQuiet=0,grindDone=false,curveDone=false,quiet=0,flightStart=null,landingStep=-1;
 const reset=()=>{prior=null;window=[];lastStep=-1;lastTime=null;lastCue=-Infinity;blocked=0;obstruction=false;recovery=null;grindDistance=grindCount=grindQuiet=0;grindDone=curveDone=false;quiet=0;flightStart=null;landingStep=-1;};
 function sample(state,now,settings={},witness){
 const silence=(why,extra={})=>({name:"SILENCE",strong:0,weak:0,reason:why,...extra});
 const rows=witness?.rows;if(!Array.isArray(rows)||!rows.length)return silence("no-contact-witness");
 const fresh=rows.filter(q=>q.step>lastStep);
 if(lastTime!==null&&(now-lastTime>180||now<=lastTime)||prior&&rows.at(-1).remounts!==prior.remounts||rows.at(-1).step<lastStep||fresh.length&&lastStep>=0&&fresh[0].step!==lastStep+1){reset();prior=rows.at(-1);lastStep=prior.step;lastTime=now;return silence("discontinuity",{cut:true});}
 if(lastTime===null){prior=rows.at(-1);lastStep=prior.step;lastTime=now;return silence('observer-initialized');}lastTime=now;if(!fresh.length)return silence("no-new-physics");
 let candidate=null,cut=false,reason="ordinary-glide";
 const gap=1100+700*clamp(settings.restraint??.5);
 function propose(name,score,strong,weak,duration,q,extra={}){if(candidate&&candidate.score>=score)return;candidate={name,score,strong,weak,duration,eventStep:q.step,point:q.point,id:q.contact?.id??extra.id??null,...extra};}
 for(const q of fresh){
 const old=prior;prior=q;lastStep=q.step;
 if(!old)continue;
 const airborne=!q.ground||q.glide,wasAir=!old.ground||old.glide;
 if(airborne){if(!wasAir){flightStart=q.step;cut=true;candidate=null;}window=[];blocked=0;obstruction=false;recovery=null;grindCount=grindDistance=0;grindDone=curveDone=false;quiet=0;reason="magnetic-separation";continue;}
 if(wasAir||q.landings>old.landings){
 const w=witness.landing;
 if(w&&w.step===q.step&&w.step!==landingStep){landingStep=w.step;const approach=w.approach,flight=w.flightSeconds;
 if(Number.isFinite(approach)&&Number.isFinite(flight)&&((approach>=.085)||(approach>=.035&&flight>=.55))&&w.gap<=.013){const k=clamp(approach/.18);propose("ENGAGEMENT",5,.37+.22*k,.09+.07*k,Math.round(125+30*k),q,{point:w.point,id:w.id,approach,flightSeconds:flight,landingGap:w.gap});}else reason="soft-recapture";}
 else reason="unverified-recapture";
 flightStart=null;window=[];curveDone=false;quiet=0;continue;
 }
 if(q.blocked){blocked++;window=[];grindCount=grindDistance=0;curveDone=false;quiet=0;recovery=null;
 if(blocked>=30&&!obstruction&&q.push>.15&&q.brake<.1&&valid(q.v)&&len(q.v)<.065){obstruction=true;propose("RESISTANCE",3,.40,.06,150,q,{blockedSteps:blocked});}
 reason="rejected-contact";continue;}
 if(old.blocked){if(obstruction)recovery={start:q.step,distance:0};blocked=0;obstruction=false;}
 const c=q.contact,oc=old.contact,n=valid(q.normal)?unit(q.normal):null,on=valid(old.normal)?unit(old.normal):null;
 const travel=valid(q.point)&&valid(old.point)?len(sub(q.point,old.point)):0;
 const reliable=c?.kind==="traversal"&&oc?.kind==="traversal"&&c.id===oc.id&&!c.assisted&&!oc.assisted&&Number.isFinite(c.correction)&&c.correction<=Math.max(.0012,c.attempted*.8)&&travel>1e-6&&travel<=Math.max(.003,c.attempted*2.7)&&n&&on&&valid(q.v);
 if(!reliable){window=[];quiet=0;grindCount=grindDistance=0;reason="unqualified-contact";continue;}
 if(recovery){if(q.step-recovery.start>180)recovery=null;else{recovery.distance+=travel;if(recovery.distance>=.018&&len(q.v)>.045){propose("RELEASE",2,0,.48,125,q,{recoveredDistance:recovery.distance});recovery=null;}}}
 if(q.grind){grindQuiet=0;grindCount++;grindDistance+=travel;if(!grindDone&&grindCount>=12&&grindDistance>=.012){grindDone=true;propose("RIDGE",4,.05,.54,120,q,{verifiedGrind:true,travel:grindDistance});}}
 else {grindCount=grindDistance=0;if(++grindQuiet>=24)grindDone=false;}
 const theta=angle(on,n),axis=cross(on,n),speed=len(q.v);
 if(theta>.22){window=[];quiet=0;reason="abrupt-normal-transition";continue;}
 window.push({travel,theta,axis,speed,point:q.point,step:q.step});if(window.length>24)window.shift();
 if(theta<.005)quiet++;else quiet=0;if(quiet>=24){curveDone=false;window=[];}
 if(!curveDone&&window.length>=12&&speed>.08){
 const distance=window.reduce((z,x)=>z+x.travel,0),turn=window.reduce((z,x)=>z+x.theta,0),sum=window.reduce((z,x)=>z.map((v,i)=>v+x.axis[i]),[0,0,0]),coherence=turn>0?len(sum)/turn:0;
 const loading=speed*speed*turn/Math.max(.001,distance);
 if(distance>=.016&&turn>=.11&&coherence>=.78&&loading>=.12){curveDone=true;const k=clamp(loading/.55);propose("CURVATURE",1,.18+.20*k,.25+.14*k,140,q,{distance,turn,coherence,loading});}
 }
 }
 if(!candidate)return silence(reason,{cut});
 if(qIsAir(prior))return silence("airborne",{cut});
 if(now-lastCue<gap)return silence("accent-spacing",{cut,rejected:candidate});
 const intensity=clamp(settings.intensity??.75),texture=clamp(settings.texture??.65),impact=clamp(settings.impact??.75),gain=intensity*(1-.12*clamp(settings.restraint??.5)),scale=candidate.name==="ENGAGEMENT"?impact/.75:["RIDGE","CURVATURE"].includes(candidate.name)?texture/.65:1;
 if(gain*scale<=0)return silence("muted",{cut});
 lastCue=now;
 const {score,...out}=candidate;
 return {...out,strong:Math.min(.45,out.strong*gain*scale),weak:Math.min(.45,out.weak*gain*scale),token:out.eventStep,cut,reason:"qualified-anatomical-event",observedStep:lastStep,observationLagMs:(lastStep-out.eventStep)*1000/120};
 }
 function qIsAir(q){return !q.ground||q.glide;}
 return {sample,reset};
}
function createTransport(){
 let actuator=null, padKey=null, last=-Infinity, playing=false, generation=0, commands=0, failures=0, status="idle", pending=false;const history=[];const clock=()=>typeof performance!=='undefined'?performance.now():Date.now();const record=x=>{history.push(x);if(history.length>240)history.shift();};
 const capability=p=>{const a=p?.connected&&p.vibrationActuator;return a&&typeof a.playEffect==="function"&&(!a.effects||Array.from(a.effects).includes("dual-rumble"))?a:null;};
 function stop(){if(pending)record({kind:'stop-request',at:clock(),command:commands});generation++;pending=false;const a=actuator;actuator=null;padKey=null;if(playing&&a){try{if(typeof a.reset==="function")Promise.resolve(a.reset()).catch(()=>{});else Promise.resolve(a.playEffect("dual-rumble",{duration:1,strongMagnitude:0,weakMagnitude:0})).catch(()=>{});}catch{}}playing=false;status="idle";}
 function send(p,now,out,duration=65,diagnostic=false){const a=capability(p);if(!a){stop();status="unsupported";return false;}const key=String(p.index??0)+":"+String(p.id??"");if(padKey!==key){stop();padKey=key;last=-Infinity;}if(!out.strong&&!out.weak)return false;if((pending||now-last<50)&&!out.priority)return false;actuator=a;last=now;playing=true;pending=true;commands++;status="command sent";const g=++generation,command=commands,submitted=clock();record({kind:"submit",command,at:submitted,event:out.name,token:out.token,duration,strong:out.strong,weak:out.weak});
 try{Promise.resolve(a.playEffect("dual-rumble",{duration:Math.max(1,Math.min(diagnostic?400:160,duration)),startDelay:0,strongMagnitude:Math.max(0,Math.min(diagnostic ? .8 : .45,out.strong)),weakMagnitude:Math.max(0,Math.min(diagnostic ? .8 : .45,out.weak))})).then(result=>{record({kind:"settled",command,at:clock(),elapsedMs:clock()-submitted,result:String(result??"resolved")});if(g===generation){pending=false;status=String(result??"resolved");}}).catch(()=>{record({kind:"rejected",command,at:clock()});if(g===generation){failures++;stop();status="failed";}});}catch{failures++;stop();status="failed";return false;}return true;}
 return {capability,send,stop,history:()=>history.slice(),report:()=>({commands,failures,status,pending})};
}
function mount(getPad){
 const synth=synthesize(),accentSynth=accent(),instrumentSynth=instrument(),transport=createTransport(), settings={intensity:.75,texture:.65,impact:.75,restraint:.5,profile:"instrument"};
 const trace=[];let enabled=false,previewUntil=0,liveAt=0,readAt=0,name="SILENCE",active=false,liveCommands=0,lastLive="—",lastToken=null,lastWitnessStep=-1;
 const ui=document.createElement("details");ui.id="resonance-atelier";ui.style.cssText="position:fixed;right:12px;top:12px;z-index:1000;max-width:min(300px,85vw);color:#eee6d9;background:#181613ed;border:1px solid #84796d;border-radius:8px;padding:8px;font:12px system-ui;max-height:75vh;overflow:auto";
 ui.innerHTML='<summary>RESONANCE / tactile atelier</summary><div style="display:grid;gap:8px;margin-top:8px"><small id="res-status" role="status">Connect controller and press a button.</small><button type="button" id="res-enable">Enable live haptics</button><button type="button" id="res-mute">MUTE / stop now</button><div id="res-sliders"></div><div id="res-tests" style="display:flex;flex-wrap:wrap;gap:4px"></div><button type="button" id="res-export">Download session evidence</button><small>Test pulses are illustrative; live output is derived from ride telemetry. Motor output is not verified by the browser.</small></div>';
 document.body.append(ui);
 const status=ui.querySelector("#res-status"),toggle=ui.querySelector("#res-enable");const diagnosticStatus=document.createElement("small");diagnosticStatus.setAttribute("role","status");diagnosticStatus.textContent="Hardware probe: not run";ui.querySelector("#res-tests").after(diagnosticStatus);
 function stop(){previewUntil=0;transport.stop();synth.reset();accentSynth.reset();instrumentSynth.reset();lastToken=null;lastWitnessStep=-1;name="SILENCE";}
 function mute(){enabled=false;stop();toggle.textContent="Enable live haptics";}
 function safe(){return !document.hidden&&document.hasFocus()&&active;}
 function refresh(now,p){if(now-readAt<250)return;readAt=now;const r=transport.report();ui.querySelector("summary").textContent="RESONANCE / "+(enabled?"LIVE · "+liveCommands+" · "+lastLive:"OFF");status.textContent=(transport.capability(p)?"Dual-rumble API detected":"No dual-rumble API")+" · "+(enabled?"LIVE":"OFF")+" · "+name+" · "+r.status+" · "+r.commands+" commands";}
 const profile=document.createElement("select");profile.setAttribute("aria-label","Contact character");for(const [value,label] of [["instrument","INSTRUMENT / anatomical articulation"],["accent","ACCENT / selective resonance"],["float","FLOAT / minimal contact"],["grain","GRAIN / articulated surface"],["conduction","CONDUCTION / original"]]){const o=document.createElement("option");o.value=value;o.textContent=label;profile.append(o);}profile.value=settings.profile;profile.onchange=()=>{stop();settings.profile=profile.value;};ui.querySelector("#res-sliders").before(profile);
 for(const key of ["intensity","texture","impact","restraint"]){const label=document.createElement("label");label.style.cssText="display:flex;justify-content:space-between;align-items:center";label.textContent=key.toUpperCase();const input=document.createElement("input");input.type="range";input.min="0";input.max="1";input.step=".05";input.value=String(settings[key]);input.setAttribute("aria-label",key);input.oninput=()=>{settings[key]=Number(input.value);if(key==="intensity"&&settings[key]===0)stop();};label.append(input);ui.querySelector("#res-sliders").append(label);}
 const calibration={"LIGHT 120":[0,.45,120],"HEAVY 150":[.45,0,150],"DUAL 155":[.4,.24,155]};for(const [key,pulse] of Object.entries(calibration)){const b=document.createElement("button");b.type="button";b.textContent=key;b.onclick=()=>{stop();const p=getPad();if(!safe()||!transport.capability(p)){diagnosticStatus.textContent="Probe unavailable";return;}const now=performance.now();previewUntil=now+pulse[2]+60;const out={name:key,strong:pulse[0],weak:pulse[1]};const sent=transport.send(p,now,out,pulse[2]);diagnosticStatus.textContent=key+" · "+(sent?"command submitted":"command blocked");trace.push({now,mode:"calibration",...out,sent,durationMs:pulse[2]});if(trace.length>1200)trace.shift();};ui.querySelector("#res-tests").append(b);}
 const demos={HEAVY:[.35,0],LIGHT:[0,.35],GLIDE:[0,.12],CARVE:[.13,.17],AFTERBURN:[.3,.08],LEVITATION:[.03,.18],CONTACT:[.26,.32],RESISTANCE:[.3,.08],RELEASE:[.07,.3]};
 for(const [key,pair] of Object.entries(demos)){const b=document.createElement("button");b.type="button";b.textContent=key;b.onclick=()=>{stop();const hardware=key==="HEAVY"||key==="LIGHT";const p=getPad();if(!safe()){diagnosticStatus.textContent="Probe blocked: ride not ready or window unfocused";return;}if(!transport.capability(p)){diagnosticStatus.textContent="Probe blocked: "+(p?p.id+" has no dual-rumble API":"no standard gamepad detected; press a controller button");return;}const now=performance.now(),g=settings.intensity*(1-.42*settings.restraint);name=key;previewUntil=now+(hardware?450:160);const out={name:key,strong:hardware?(key==="HEAVY" ? .8 : 0):pair[0]*g,weak:hardware?(key==="LIGHT" ? .8 : 0):pair[1]*g};const sent=transport.send(p,now,out,hardware?400:150,hardware);diagnosticStatus.textContent=key+" · "+(sent?"command submitted":"command blocked")+" · "+p.id+(hardware?" · 80% / 400 ms":"");trace.push({now,mode:"preview",...out,sent});if(trace.length>1200)trace.shift();};ui.querySelector("#res-tests").append(b);}
 toggle.onclick=()=>{if(enabled)mute();else{stop();enabled=true;toggle.textContent="Disable live haptics";ui.open=false;}};
 ui.querySelector("#res-mute").onclick=mute;
 ui.querySelector("#res-export").onclick=()=>{const a=document.createElement("a");const url=URL.createObjectURL(new Blob([JSON.stringify({version:2,settings,transport:transport.report(),commandHistory:transport.history(),trace},null,2)],{type:"application/json"}));a.href=url;a.download="resonance-session.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 ui.addEventListener("toggle",stop);
 addEventListener("blur",mute);addEventListener("pagehide",mute);addEventListener("gamepaddisconnected",mute);document.addEventListener("visibilitychange",()=>{if(document.hidden)mute();});
 return {stop,mute,guard(now,ready,p){active=ready;if(!ready||!p?.connected||!safe()){if(enabled||previewUntil)stop();if(!ready)previewUntil=0;}if(previewUntil&&now>=previewUntil){diagnosticStatus.textContent+=" · API result: "+transport.report().status;stop();}refresh(now,p);},sample(now,p,state,visual,input,armed,readEvidence){if(!enabled||ui.open||!safe()||previewUntil)return;if(!armed){stop();return;}if(now-liveAt<50)return;liveAt=now;const stateSample={...state,contactNormal:visual.contactNormal,push:input.push};const witness=readEvidence?.();if(state.steps<lastWitnessStep)lastWitnessStep=-1;const evidenceRows=witness?.rows?.filter(q=>q.step>lastWitnessStep)||[];if(evidenceRows.length)lastWitnessStep=evidenceRows.at(-1).step;const reference=accentSynth.sample(stateSample,now,settings);const experimental=instrumentSynth.sample(stateSample,now,settings,witness);const out=settings.profile==='instrument'?experimental:settings.profile==='accent'?reference:synth.sample(stateSample,now,settings);name=out.name;const t=performance.now();if(out.cut)transport.stop();const duration=out.duration??150;const sent=out.token!=null&&out.token===lastToken?false:transport.send(p,now,out,duration);if(sent){liveCommands++;lastLive=out.name;if(out.token!=null)lastToken=out.token;}trace.push({now,mode:"live",profile:settings.profile,...out,sent,durationMs:duration,physics:{step:state.steps,id:state.id,p:state.p,v:state.v,normal:visual.contactNormal,orientation:visual.f,ground:state.ground,glide:state.glide,push:input.push,brake:input.brake,landing:witness?.landing,contact:witness?.rows?.at(-1),steps:evidenceRows},comparison:{accent:reference,instrument:experimental},transport:transport.report(),overheadMs:performance.now()-t});if(trace.length>1200)trace.shift();},report:()=>transport.report()};
}
root.BodyMarrowResonance=Object.freeze({synthesize,accent,instrument,createTransport,mount});
})(globalThis);
