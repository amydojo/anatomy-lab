// FACE VALUE 001: read-only presentation and deliberate pointer reservation.
export function ignitionVisual(od,capacity,min,pressed=false,age=Infinity){
 const charge=Math.max(0,Math.min(1,(od?.stored||0)/capacity)),ready=!!od?.enabled&&!od.boost&&od.stored>=min,discharge=!!od?.boost;
 return {charge,ready,discharge,press:pressed?1:Math.max(0,1-age/220),emission:discharge?.95:ready?.48+.24*charge:.035+.24*charge};
}
export function buttonTarget(cam,pose,W,H,scale,project,world){
 if(!pose?.frames?.[1]||!cam.marrowBasis)return null;
 const f=pose.frames[1],add=(a,b,s)=>a.map((v,i)=>v+b[i]*s),p=add(f.o,f.Y,.004*scale),B=cam.marrowBasis;
 const eye=[cam.target.x,cam.target.y,cam.target.z].map((v,i)=>v+B[6+i]*cam.marrowDistance),d=eye.map((v,i)=>v-p[i]),L=Math.hypot(...d);
 if(L<.004||d.reduce((s,v,i)=>s+v*f.Y[i],0)/L<.18)return null;
 if(world?.ray(p,d.map(v=>v/L),Math.max(0,L-.002)))return null;
 const q=project(cam,p,W,H);if(q[2]<.004||q[0]<=0||q[0]>=1||q[1]<=0||q[1]>=1)return null;
 const edges=[f.X,f.Z].map(v=>project(cam,add(p,v,.027*scale),W,H));
 const radius=Math.max(...edges.map(e=>Math.hypot((e[0]-q[0])*W,(e[1]-q[1])*H)));
 if(radius<2)return null;
 return {x:q[0]*W,y:q[1]*H,r:Math.min(22,Math.max(12,radius+5)),radius};
}
export function createIgnition(){
 let pending=null,lastPress=-Infinity;
 return {get pending(){return pending!==null},get age(){return lastPress;},
 begin(e,target,allowed,now){if(pending||!allowed||!target||Math.hypot(e.clientX-target.x,e.clientY-target.y)>target.r)return false;pending={id:e.pointerId,x:e.clientX,y:e.clientY,t:now,cancelled:false};return true;},
 move(e){if(pending?.id!==e.pointerId)return false;if(Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>10)pending.cancelled=true;return true;},
 finish(e,now,allowed,launch){if(pending?.id!==e.pointerId)return false;const p=pending;pending=null;if(e.type==='pointerup'&&!p.cancelled&&now-p.t<=450&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=10&&allowed&&launch())lastPress=now;return true;},
 reset(){pending=null;lastPress=-Infinity;}
 };
}