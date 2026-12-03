// CASTER 003: a virtual compliant hand-to-deck coupling, not a speed command.
export const PIVOT=Object.freeze([0,.7]);
export const SCALE=.4; // virtual metres per normalized pad unit
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function gripAt(x,y,theta){
  const u=x-PIVOT[0],v=y-PIVOT[1],c=Math.cos(theta),s=Math.sin(theta);
  return [SCALE*(c*u+s*v),SCALE*(-s*u+c*v)];
}
export function gripPose(grip,theta){
  const c=Math.cos(theta),s=Math.sin(theta);
  return [c*grip[0]-s*grip[1],s*grip[0]+c*grip[1]];
}
export function leverTorque(grip,x,y,theta,p){
  if(!grip)return 0;
  const [rx,ry]=gripPose(grip,theta),dx=SCALE*(x-PIVOT[0])-rx,dy=SCALE*(y-PIVOT[1])-ry;
  // Match local angular stiffness of the original motor at the reference grip.
  const k=p.actuation*p.sensitivity/(SCALE*.7)**2;
  const limit=2*p.actuation*p.sensitivity*p.maxAngle;
  return clamp(k*(rx*dy-ry*dx),-limit,limit);
}
