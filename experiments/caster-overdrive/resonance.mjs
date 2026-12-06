// RESONANCE / one medium, read-only sensory observer.
// Spring port flow and reservoir storage are distinct measured quantities;
// shared geometry is a metaphor, never an assertion that their joules are identical.
import {createFlow,advanceFlow} from '../caster-intent/flow.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const damp=(a,b,dt,tau)=>lerp(a,b,1-Math.exp(-dt/tau));
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const mid=(a,b)=>mix(a,b,.5);
const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
const cool='171,148,255',warm='255,232,199',neutral='127,148,255';
export function createResonance(){return {flow:createFlow(),plant:null,launches:0,charge:0,tension:0,output:0,visible:0,points:null,release:null,phase:'idle',enabled:false};}
export function resetResonance(s){Object.assign(s,createResonance());}
export function advanceResonance(s,m,thumbs,clutch,releaseSnapshot,dt){
 dt=Math.max(0,Math.min(.1,dt||0));const r=m.overdrive;
 if(s.plant!==m||r.launches<s.launches){resetResonance(s);s.plant=m;s.launches=r.launches;}
 s.enabled=r.enabled;
 const connected=thumbs.every(t=>t.active&&Number.isFinite(t.px)&&Number.isFinite(t.y));
 const pair=connected?thumbs.map(t=>[t.px,t.y]):null;
 const pending=clutch?.pending?.points;
 const held=Array.isArray(pending)&&pending.length===2&&pending.every(finite);
 const shape=pair||(held?pending:null);
 if(shape)s.points=shape.map(p=>[...p]);
 const charge=r.enabled?clamp(r.stored/800):0;
 const tension=r.enabled?clamp(clutch?.tension||0):0;
 const prevCharge=s.charge,prevTension=s.tension;
 s.charge=damp(s.charge,charge,dt,.075);s.tension=damp(s.tension,tension,dt,.04);
 s.output=damp(s.output,r.enabled&&r.boost?clamp(r.output/900):0,dt,.04);
 if(r.launches!==s.launches){
  const p=releaseSnapshot?.points||s.points;
  const valid=Array.isArray(p)&&p.length===2&&p.every(finite);
  s.release={age:0,points:valid?p.map(q=>[...q]):null,charge:Math.max(prevCharge,charge),tension:Math.max(prevTension,releaseSnapshot?.depth||0),level:s.flow.level,delivered:r.delivered};
  s.launches=r.launches;
 }
 if(!r.enabled)s.release=null;
 if(s.release){s.release.age+=dt;if(!r.boost&&s.release.age>.48&&s.output<.025)s.release=null;}
 const release=!!s.release;
 advanceFlow(s.flow,m,dt,connected&&!release);
 s.visible=damp(s.visible,shape?1:0,dt,shape ? .08 : .12);
 if(!shape&&!release&&s.visible<.008)s.points=null;
 s.phase=release?'release':held?'loaded':s.tension>.2?'loaded':s.charge>.88?'saturated':s.flow.pulses.length?'transfer':s.visible>.02?'idle':'hidden';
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
function bundle(g,points,charge,tension,level,alpha,pulses=[],power=0){
 const [a,b]=points,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
 if(d<3){core(g,mid(a,b),6+14*charge,alpha*.8,tension,0,cool);return;}
 const ux=dx/d,uy=dy/d,nx=-uy,ny=ux,angle=Math.atan2(dy,dx);
 const inset=Math.min(17,d*.16),left=[a[0]+ux*inset,a[1]+uy*inset],right=[b[0]-ux*inset,b[1]-uy*inset];
 const coherence=clamp(.7*tension+.42*charge+.18*level),sag=Math.min(15,d*.045)*(1-coherence);
 const c=[(left[0]+right[0])/2+nx*sag,(left[1]+right[1])/2+ny*sag];
 const center=quad(left,c,right,.5),rgb=power<-.08?warm:power>.08?cool:neutral;
 const width=.85+1.45*charge+.65*tension+.4*level;
 path(g,left,c,right);g.lineWidth=width+3.2;g.strokeStyle=rgba(cool,alpha*(.055+.09*charge));g.stroke();
 path(g,left,c,right);g.lineWidth=width;g.strokeStyle=rgba(rgb,alpha*(.27+.32*charge+.22*tension+.13*level));g.stroke();
 // Both directions occupy the same conduit, not separate decorative ribbons.
 for(const p of pulses){
  const u=clamp(p.age/p.life),t=p.side===0?(p.dir>0?u*.5:(1-u)*.5):(p.dir>0?1-u*.5:.5+u*.5);
  const dir=(p.side===0?1:-1)*p.dir;
  const a=quad(left,c,right,clamp(t-dir*.075)),b=quad(left,c,right,t);
  const intensity=Math.sin(Math.PI*u)*(.35+.65*p.strength)*alpha;
  g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=width+1.4*p.strength;g.strokeStyle=rgba(p.dir>0?cool:warm,intensity);g.stroke();
 }
 core(g,center,7+17*charge+8*level,alpha*(.22+.51*charge+.18*level+.1*tension),tension,angle,cool);
}
export function drawResonance(g,s,thumbs,target,velocity){
 g.save();g.lineCap='round';
 if(s.release){
  const r=s.release,age=r.age,source=r.points;
  // Collapse the existing shape, then advect its core into the board.
  if(source&&age<.36){
   const c=mid(...source),collapse=smooth(age/.16),transfer=smooth((age-.12)/.24);
   const p=source.map(a=>mix(mix(a,c,collapse),target,transfer));
   bundle(g,p,r.charge*(1-.45*transfer),r.tension*(1-collapse),r.level,Math.max(.15,1-.5*transfer),[],0);
  }else if(s.output>.008){
   // Same material stretches behind the board, proportional to actual delivery.
   const n=Math.hypot(...velocity),u=n>1e-6?velocity.map(v=>v/n):[0,0];
   const tail=[target[0]-u[0]*(18+57*s.output),target[1]-u[1]*(18+57*s.output)];
   const grad=g.createLinearGradient(...tail,...target);
   grad.addColorStop(0,rgba(cool,0));grad.addColorStop(1,rgba(warm,.26+.46*s.output));
   g.beginPath();g.moveTo(...tail);g.lineTo(...target);g.strokeStyle=grad;g.lineWidth=1.1+2.3*s.output;g.stroke();
   core(g,target,6+10*s.output,.35+.45*s.output,0,0,warm);
  }else if(age<.48)core(g,target,6,.3*(1-age/.48),0,0,cool);
 }else if(s.points&&s.visible>.008){
  bundle(g,s.points,s.charge,s.tension,s.flow.level,s.visible,s.flow.pulses,s.flow.power);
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
