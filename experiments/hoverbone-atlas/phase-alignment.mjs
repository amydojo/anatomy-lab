// RESONANCE 004 / PHASE ALIGNMENT — controlled presentation comparison.
// Spring port flow and reservoir storage are distinct measured quantities;
// shared geometry is a metaphor, never an assertion that their joules are identical.
import {createFlow,advanceFlow} from '../caster-intent/flow.mjs';
import {CAPACITY,MIN_CHARGE,SPEED_CAP} from '../caster-overdrive/mechanics.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const damp=(a,b,dt,tau)=>lerp(a,b,1-Math.exp(-dt/tau));
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const mid=(a,b)=>mix(a,b,.5);
const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
const cool='171,148,255',warm='255,232,199',neutral='127,148,255';
export function createResonance(arm='B'){return {arm:['A','B','C'].includes(arm)?arm:'B',boost:false,flow:createFlow(),plant:null,launches:0,charge:0,tension:0,output:0,visible:0,points:null,release:null,phase:'idle',enabled:false,ready:false,full:false,armed:false,connected:false,catchAge:1,returning:false,stops:0,interrupted:false,returnAge:0,allocated:0,remaining:0,returnPoints:null,peakOutput:0,receptive:false,opening:0,catchFrom:0,catchOrigin:null};}
export function resetResonance(s){Object.assign(s,createResonance(s.arm));}
export function advanceResonance(s,m,thumbs,clutch,releaseSnapshot,dt){
 dt=Math.max(0,Math.min(.1,dt||0));const r=m.overdrive;
 if(s.plant!==m||r.launches<s.launches){resetResonance(s);s.plant=m;s.launches=r.launches;}
 s.enabled=r.enabled;s.boost=!!r.boost;
 const connected=thumbs.every(t=>t.active&&Number.isFinite(t.px)&&Number.isFinite(t.y));
 const pair=connected?thumbs.map(t=>[t.px,t.y]):null;
 const pending=clutch?.pending?.points;
 const held=Array.isArray(pending)&&pending.length===2&&pending.every(finite);
 const shape=pair||(held?pending:null);
 if(shape)s.points=shape.map(p=>[...p]);
 const charge=r.enabled?clamp(r.stored/CAPACITY):0;
 const wasConnected=s.connected;
 s.connected=connected;
 s.ready=r.enabled&&!r.boost&&r.stored>=MIN_CHARGE&&Math.hypot(m.v[0],m.v[1])<SPEED_CAP;
 s.full=s.ready&&r.stored>=CAPACITY-1e-7;
 s.armed=s.ready&&!!(clutch?.armed||clutch?.pending);
 s.remaining=r.remaining||0;
 const tension=r.enabled?clamp(clutch?.tension||0):0;
 const prevCharge=s.charge,prevTension=s.tension;
 s.charge=damp(s.charge,charge,dt,.075);s.tension=damp(s.tension,tension,dt,.04);
 s.output=damp(s.output,r.enabled&&r.boost?clamp(r.output/900):0,dt,.04);
 const launched=r.launches!==s.launches;
 if(launched){
  const p=releaseSnapshot?.points||s.points;
  const valid=Array.isArray(p)&&p.length===2&&p.every(finite);
  s.release={age:0,points:valid?p.map(q=>[...q]):null,charge:Math.max(prevCharge,charge),tension:Math.max(prevTension,releaseSnapshot?.depth||0),level:s.flow.level,delivered:r.delivered};
  s.launches=r.launches;s.returning=true;s.catchAge=1;s.returnAge=0;s.allocated=r.remaining||0;s.interrupted=false;
  s.returnPoints=valid?p.map(q=>[...q]):null;s.peakOutput=0;s.receptive=false;s.opening=0;s.catchFrom=0;s.catchOrigin=null;
 }
 if((r.contactStops||0)>s.stops){s.interrupted=true;s.stops=r.contactStops||0;}
 // A: original 72% threshold. B: actual discharge completion/contact stop.
 // C: no return invitation, only the real discharge and actual touch.
 if(s.returning){
  const power=r.boost?Math.max(0,r.output||0):0;
  s.peakOutput=Math.max(s.peakOutput,power);
  if(s.arm!=='C'&&(!r.boost||s.interrupted||(s.arm==='A'&&s.peakOutput>1&&power<=.72*s.peakOutput)))s.receptive=true;
  s.opening=damp(s.opening,s.receptive?1:0,dt,.115);
 }
 // Re-touch is always legal, even before receptivity or discharge completion.
 if(s.returning&&connected&&(!wasConnected||launched)){s.catchAge=0;s.catchFrom=s.opening;s.returning=false;s.catchOrigin=s.returnPoints?.map(p=>[...p])||null;}
 s.catchAge=Math.min(1,s.catchAge+dt);
 if(s.returning)s.returnAge+=dt;
 if(!r.enabled){s.release=null;s.returning=false;s.catchAge=1;s.receptive=false;s.opening=0;s.returnPoints=null;}
 if(s.release){s.release.age+=dt;if(!r.boost&&s.release.age>.48&&s.output<.025)s.release=null;}
 const release=!!s.release;
 advanceFlow(s.flow,m,dt,connected&&(!release||s.catchAge<1||!s.returning));
 s.visible=damp(s.visible,shape?1:0,dt,shape ? .08 : .12);
 if(!shape&&!release&&s.visible<.008)s.points=null;
 s.phase=connected&&s.catchAge<.28?'catch':connected&&r.boost?'flow-discharge':s.returning&&s.receptive?(s.interrupted?'contact-stop':'receptive'):release&&r.boost?'discharge':s.returning?'glide':held?'pending':s.armed?'armed':s.full?'full':s.ready?'ready':s.flow.pulses.length?'charging':s.visible>.02?'idle':'hidden';
}
function path(g,a,c,b){g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...c,...b);}
function quad(a,c,b,t){const u=1-t;return [u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]];}
function core(g,p,radius,alpha,compression,angle,rgb){
 radius=Math.max(1,radius);g.save();g.translate(...p);g.rotate(angle);g.scale(1+.55*compression,1-.35*compression);
 const glow=g.createRadialGradient(0,0,0,0,0,radius);
 glow.addColorStop(0,rgba('255,249,244',alpha));glow.addColorStop(.22,rgba(rgb,alpha*.72));glow.addColorStop(1,rgba(rgb,0));
 g.fillStyle=glow;g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fill();g.restore();
}
// One continuous centerline; port pulses travel along its two halves.
function bundle(g,points,charge,tension,level,alpha,pulses=[],power=0,cue={}){
 const [a,b]=points,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
 if(d<3){core(g,mid(a,b),6+14*charge,alpha*.8,tension,0,cool);return;}
 const ux=dx/d,uy=dy/d,nx=-uy,ny=ux,angle=Math.atan2(dy,dx);
 const inset=Math.min(17,d*.16),left=[a[0]+ux*inset,a[1]+uy*inset],right=[b[0]-ux*inset,b[1]-uy*inset];
 const lock=cue.armed?1:cue.full ? .88 : cue.ready ? .52 : 0;
 const coherence=clamp(Math.max(lock,.7*tension+.42*charge+.18*level)),sag=Math.min(15,d*.045)*(1-coherence);
 const c=[(left[0]+right[0])/2+nx*sag,(left[1]+right[1])/2+ny*sag];
 const center=quad(left,c,right,.5),rgb=cue.armed||cue.full?warm:cue.ready?'199,185,255':power<-.08?warm:power>.08?cool:neutral;
 const width=.85+1.45*charge+.65*tension+.4*level+.65*lock;
 path(g,left,c,right);g.lineWidth=width+3.2;g.strokeStyle=rgba(cool,alpha*(.055+.09*charge));g.stroke();
 path(g,left,c,right);g.lineWidth=width;g.strokeStyle=rgba(rgb,alpha*(.27+.32*charge+.22*tension+.13*level+.24*lock));g.stroke();
 // Both directions occupy the same conduit, not separate decorative ribbons.
 for(const p of pulses){
  const u=clamp(p.age/p.life),t=p.side===0?(p.dir>0?u*.5:(1-u)*.5):(p.dir>0?1-u*.5:.5+u*.5);
  const dir=(p.side===0?1:-1)*p.dir;
  const a=quad(left,c,right,clamp(t-dir*.075)),b=quad(left,c,right,t);
  const intensity=Math.sin(Math.PI*u)*(.35+.65*p.strength)*alpha*(1-.48*lock);
  g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=width+1.4*p.strength;g.strokeStyle=rgba(p.dir>0?cool:warm,intensity);g.stroke();
 }
 // Readiness and armed state are a resolved central seam, not another orb.
 core(g,center,7+17*charge+8*level,alpha*(.22+.51*charge+.18*level+.1*tension+.16*lock),Math.max(tension,lock*.58),angle,rgb);
 if(lock>0){const span=(cue.full? .105 : .065)*(cue.armed?1.35:1);const a=quad(left,c,right,.5-span),b=quad(left,c,right,.5+span);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=1.3+.8*lock;g.strokeStyle=rgba(warm,alpha*(.35+.57*lock));g.stroke();}
}
// The return conduit grows from its concentrated core toward the previous
// touch positions. Its ends are open invitations, never hit targets.
export function returnGeometry(s,thumbs,target,viewport=[360,640]){
 const valid=finite(target),W=Math.max(1,viewport[0]),H=Math.max(1,viewport[1]);
 const limit=p=>[Math.max(20,Math.min(W-20,p[0])),Math.max(20,Math.min(H-20,p[1]))];
 const saved=s.returnPoints||[[W*.73,H*.66],[W*.27,H*.66]];
 const home=mid(...saved),origin=valid?target:home;
 const spread=smooth(s.opening);
 const ends=saved.map((p,i)=>{
  const t=thumbs[i];
  if(t.active&&Number.isFinite(t.px)&&Number.isFinite(t.y))return [t.px,t.y];
  // Return slightly inward from the fully extended position. No input constraint.
  return mix(origin,limit(mix(home,p,.84)),spread);
 });
 const center=mix(origin,mid(...ends),spread*.78);
 return {ends,center,spread,origin};
}
function drawReturning(g,ends,center,charge,alpha,opening,thumbs){
 const radius=8+9*(1-opening)+6*charge;
 for(let i=0;i<2;i++){
  const end=ends[i],dx=center[0]-end[0],dy=center[1]-end[1],d=Math.hypot(dx,dy);
  if(d<2)continue;
  const nx=-dy/d,ny=dx/d,c=[(center[0]+end[0])/2+nx*5*(1-opening),(center[1]+end[1])/2+ny*5*(1-opening)];
  const grad=g.createLinearGradient(...center,...end);
  grad.addColorStop(0,rgba(cool,alpha*.8));grad.addColorStop(1,rgba(i?'241,143,212':'255,185,130',alpha*.65));
  path(g,center,c,end);g.lineWidth=1.15+charge*.65;g.strokeStyle=grad;g.stroke();
  if(!thumbs[i].active&&opening>.08){
   // A short open terminal curve integrated with the conduit, not a ring target.
   const a=Math.atan2(dy,dx),r=9+3*opening;
   g.beginPath();g.arc(end[0],end[1],r,a-.95,a+.95);
   g.lineWidth=1.4;g.strokeStyle=rgba(i?'241,143,212':'255,185,130',alpha*opening*.9);g.stroke();
  }
 }
 core(g,center,radius,alpha*(.38+.22*charge),0,0,cool);
}
export function drawResonance(g,s,thumbs,target,velocity,viewport){
 g.save();g.lineCap='round';
 const cue={ready:s.ready,full:s.full,armed:s.armed};
 const validTarget=finite(target)&&finite(velocity);
 const actual=thumbs.every(t=>t.active&&Number.isFinite(t.px)&&Number.isFinite(t.y))?thumbs.map(t=>[t.px,t.y]):null;
 // Catch immediately, from the current returning shape. Actual touch locations
 // anchor the conduit, whether the player follows the invitation or ignores it.
 if(s.arm==='C'&&actual&&!s.returning){
  // Continuum has no travel toward prior anchors; real touch forms the field.
  bundle(g,actual,s.charge,s.tension,s.flow.level,1,s.flow.pulses,s.flow.power,cue);
 }else if(actual&&!s.returning&&s.catchAge<.28){
  const t=smooth(s.catchAge/.28),home=mid(...actual);
  const saved=s.catchOrigin||actual,oldHome=mid(...saved),from=validTarget?mix(target,oldHome,smooth(s.catchFrom)*.78):oldHome;
  const center=mix(from,home,t);
  if(t<.92)drawReturning(g,actual,center,s.charge,.8+.2*t,1,thumbs);
  else bundle(g,actual,s.charge,s.tension,s.flow.level,1,s.flow.pulses,s.flow.power,cue);
 }else if(actual&&!s.returning&&s.release){
  bundle(g,actual,s.charge,s.tension,s.flow.level,1,s.flow.pulses,s.flow.power,cue);
 }else if(s.returning){
  const r=s.release,age=r?.age??1,source=r?.points;
  // Completion/contact-stop may arrive before the visual recoil ends. In that
  // case start the return immediately rather than play a fictitious discharge.
  if(validTarget&&source&&age<.24&&!s.interrupted&&!s.receptive&&(s.arm!=='C'||s.boost)){
   const c=mid(...source),collapse=smooth(age/.095),transfer=smooth((age-.06)/.18);
   const p=source.map(a=>mix(mix(a,c,collapse),target,transfer));
   bundle(g,p,r.charge*(1-.45*transfer),r.tension*(1-collapse),r.level,1-.32*transfer,[],0,{armed:!transfer});
  }else if(s.receptive){
   // Same core unfolds as discharge power declines. No competing wake.
   const geo=returnGeometry(s,thumbs,validTarget?target:null,viewport);
   drawReturning(g,geo.ends,geo.center,s.charge,.52+.40*geo.spread,geo.spread,thumbs);
  }else if(validTarget&&s.output>.008&&(s.arm!=='C'||s.boost)){
   const n=Math.hypot(...velocity),u=n>1e-6?velocity.map(v=>v/n):[0,0];
   const tail=[target[0]-u[0]*(18+57*s.output),target[1]-u[1]*(18+57*s.output)];
   const grad=g.createLinearGradient(...tail,...target);
   grad.addColorStop(0,rgba(cool,0));grad.addColorStop(1,rgba(warm,.26+.46*s.output));
   g.beginPath();g.moveTo(...tail);g.lineTo(...target);g.strokeStyle=grad;g.lineWidth=1.1+2.3*s.output;g.stroke();
   core(g,target,6+10*s.output,.35+.45*s.output,0,0,warm);
  }
 }else if(s.points&&s.visible>.008){
  bundle(g,s.points,s.charge,s.tension,s.flow.level,s.visible,s.flow.pulses,s.flow.power,cue);
 }
 // Contact-local arcs only: no rails, anchors, steering indicators or extra charge orb.
 for(let i=0;i<2;i++){
  const t=thumbs[i];if(!t.active||!Number.isFinite(t.px)||!Number.isFinite(t.y))continue;
  const strength=clamp(Math.abs(t.u)),sat=s.flow.sat[i],color=i?'241,31,137':'249,115,28';
  g.beginPath();g.arc(t.px,t.y,17,0,Math.PI*2);g.lineWidth=.9;g.strokeStyle=rgba(color,.2+.15*s.tension);g.stroke();
  if(strength>.03){const a=t.u>0?-Math.PI/2:Math.PI/2,w=.25+.65*strength;g.beginPath();g.arc(t.px,t.y,17,a-w,a+w);g.lineWidth=1.7;g.strokeStyle=rgba(color,.45+.35*strength);g.stroke();}
  if(sat>.75){g.beginPath();g.arc(t.px,t.y,21,-2,-1.1);g.lineWidth=1.1;g.strokeStyle=rgba('255,248,238',.65*clamp((sat-.75)/.25));g.stroke();}
 }
 g.restore();
}

// Small secondary cue is authoritative, not a timer or a requirement to wait.
export function regulationLabel(s,r){
 if(!r.enabled)return 'LINK';
 if(s.connected&&r.boost)return 'CAUGHT / FLOW';
 if(s.phase==='catch')return 'CAUGHT';
 if(s.returning&&s.receptive)return s.interrupted?'RECONTACT':'CATCH';
 if(r.boost)return 'RELEASE';
 if(s.returning)return s.arm==='C'?'GLIDE':'CATCH';
 if(s.armed)return 'LET GO';
 if(s.full)return 'FULL / STRETCH';
 if(s.ready)return 'READY / STRETCH';
 return 'CHARGE';
}
