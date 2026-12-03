// CASTER 001 — planar two-deck dynamics. No translation motor.
export const defaults = Object.freeze({ratio:5, stiffness:28,damping:2.8,geometry:.72,sensitivity:1,maxAngle:21*Math.PI/180,longitudinal:2,actuation:95,actuationDamping:8, mass:2.8,inertia:.95,deckInertia:.24,arm:.55});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createPlant(params={}){return {p:{...defaults,...params},s:{x:0,y:0,heading:0,vx:0,vy:0,w:0,theta:[0,0],omega:[0,0]},work:0,dissipation:0,actuationLoss:0,time:0};}
export function energy(m){const {s,p}=m;return .5*p.mass*(s.vx*s.vx+s.vy*s.vy)+.5*p.inertia*s.w*s.w+.5*p.deckInertia*(s.omega[0]**2+s.omega[1]**2)+.5*p.stiffness*(s.theta[0]-s.theta[1])**2;}
export function step(m,targets=[0,0],dt=1/120){const {s,p}=m;let fx=0,fy=0,tau=0,forces=[0,0],pow=0,dLoss=0;
 const ca=Math.cos(s.heading),sa=Math.sin(s.heading);
 for(let i=0;i<2;i++){
  const side=i===0?1:-1, lever=side*p.geometry/2;
  const a=s.heading+s.theta[i],tx=Math.cos(a),ty=Math.sin(a),nx=-ty,ny=tx;
  const ax=ca*lever,ay=sa*lever,trail=-p.arm;
  const rx=ax+trail*Math.cos(a),ry=ay+trail*Math.sin(a);
  const pvx=s.vx-s.w*ry-trail*Math.sin(a)*s.omega[i],pvy=s.vy+s.w*rx+trail*Math.cos(a)*s.omega[i];
  const parallel=pvx*tx+pvy*ty, lateral=pvx*nx+pvy*ny;
  const fl=-p.longitudinal*parallel, fs=-p.longitudinal*p.ratio*lateral;
  const fxi=fl*tx+fs*nx,fyi=fl*ty+fs*ny;
  fx+=fxi;fy+=fyi;tau+=rx*fyi-ry*fxi;forces[i]=trail*(Math.cos(a)*fyi-Math.sin(a)*fxi);
  dLoss+=dt*(p.longitudinal*parallel**2+p.longitudinal*p.ratio*lateral**2);
 }
 const spring=p.stiffness*(s.theta[0]-s.theta[1]);const diff=s.omega[0]-s.omega[1];
 for(let i=0;i<2;i++){
  const target=clamp(targets[i]||0,-1,1)*p.maxAngle;
  const motor=p.actuation*p.sensitivity*(target-s.theta[i]);
  const link=(i===0?-1:1)*(spring+p.damping*diff);
  const torque=motor-p.actuationDamping*s.omega[i]+link+forces[i];
  const before=s.omega[i];
  s.omega[i]+=dt*torque/p.deckInertia;
  s.theta[i]+=dt*s.omega[i];
  // Hard bounds are unilateral stops. The impulses dissipate the blocked angular velocity.
  if(Math.abs(s.theta[i])>p.maxAngle){s.theta[i]=clamp(s.theta[i],-p.maxAngle,p.maxAngle);if(s.omega[i]*s.theta[i]>0){dLoss+=.5*p.deckInertia*s.omega[i]**2;s.omega[i]=0;}}
  m.work+=motor*(before+s.omega[i])*.5*dt;
  dLoss+=dt*(p.actuationDamping*before**2+p.damping*.5*diff**2);
 }
 s.vx+=fx/p.mass*dt;s.vy+=fy/p.mass*dt;s.w+=tau/p.inertia*dt;
 s.x+=s.vx*dt;s.y+=s.vy*dt;s.heading+=s.w*dt;
 m.dissipation+=dLoss;m.time+=dt;
 return m;
}
export function simulate({ratio=5,phase=0,hz=1.6,amplitude=.9,seconds=12,dt=1/240,passive=false,params={}}={}){const m=createPlant({...params,ratio});const N=Math.round(seconds/dt);let start=energy(m),max=0;for(let k=0;k<N;k++){const t=k*dt;const u=passive?[0,0]:[amplitude*Math.sin(t*Math.PI*2*hz),amplitude*Math.sin(t*Math.PI*2*hz+phase)];step(m,u,dt);max=Math.max(max,energy(m));}const s=m.s;return {distance:Math.hypot(s.x,s.y),x:s.x,y:s.y,heading:s.heading,work:m.work,loss:m.dissipation,energy:energy(m),peakEnergy:max,seconds,stepHz:Math.round(1/dt)};}