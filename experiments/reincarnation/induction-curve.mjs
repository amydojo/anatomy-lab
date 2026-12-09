// INDUCTION 024 — endpoint-constrained guided motion, not a free-flight force integrator.
// Correct the departure tangent to the measured surface velocity while preserving
// the admitted magnetic route's final position and recapture velocity exactly.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const clamp=x=>Math.max(0,Math.min(1,x));
export function inductionCurve(start,c1,c2,end,duration,departure){
 const base0=mul(sub(c1,start),3/duration),correction=mul(sub(departure,base0),duration);
 const pointAt=t=>{const u=clamp(t/duration),v=1-u;return add(add(add(mul(start,v*v*v),mul(c1,3*v*v*u)),add(mul(c2,3*v*u*u),mul(end,u*u*u))),mul(correction,u*v**4));};
 const velocityAt=t=>{const u=clamp(t/duration),v=1-u;return mul(add(mul(add(add(mul(sub(c1,start),v*v),mul(sub(c2,c1),2*v*u)),mul(sub(end,c2),u*u)),3),mul(correction,v**4-4*u*v**3)),1/duration);};
 const accelerationAt=t=>{const u=clamp(t/duration),v=1-u;return mul(add(mul(add(mul(add(sub(c2,mul(c1,2)),start),v),mul(add(sub(end,mul(c2,2)),c1),u)),6),mul(correction,-8*v**3+12*u*v*v)),1/(duration*duration));};
 return {pointAt,velocityAt,accelerationAt};
}
