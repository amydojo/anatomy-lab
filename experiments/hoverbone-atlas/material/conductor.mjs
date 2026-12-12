const {sin,cos,atan2,hypot,PI}=Math,tau=2*PI;
const clip=(x,l)=>Math.max(-l,Math.min(x,l));
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=v=>v.map(x=>x/hypot(...v));
export function conductor(world,{scale,parts}){
 const dancers=parts.map(({axis,origin,offset,amp,drive=0.5,rate=.31,phase=0,dir=1})=>{
 const U=unit(axis),V=unit(cross(U,[0,0,1])),W=cross(U,V),rad=V.map((v,i)=>v*cos(offset)+W[i]*sin(offset)),O=origin.map(x=>x*scale/10);
 const inside=world.ray(O,rad,scale);
 if(!inside)throw Error('spawn');
 const h=world.ray(inside.point.map((x,j)=>x-.045*inside.normal[j]),inside.normal,.09);
 if(!h||dot(h.normal,rad)<.08)throw Error('rim');
 const direction=n=>unit(cross(U,n)).map(x=>x*dir);
 return {spawn:{...h,forward:direction(h.normal)},phase,amp,drive,O,U,bias:0,rate,direction}
 });
 function step(poses,dt,t){
 return dancers.map((p,i)=>{
 const {P,N,forward}=poses[i],{U}=p;
 const reach=p.amp*(sin(t*p.rate)+.27*sin(t*.87));
 const D=p.direction(N),v=clip((reach-dot(sub(P,p.O),U))*3,.88);
 const aim=D.map((d,j)=>d+v*(U[j]-N[j]*dot(U,N)));
 const e=atan2(dot(cross(aim,forward),N),dot(aim,forward));
 p.bias+=.033*(clip(.6*e,.345)-p.bias);
 const phase=11.31*t+p.phase*Math.min(1,t*.2,Math.max(0,(84-t)*.24));
 const amp=p.drive+.045*sin(.56*t+p.phase);
 return [0,1].map(j=>({engaged:true,u:amp*sin(phase+j*tau/3)+p.bias*(j?1:-1)}))
 })
 }
 return {dancers,step}
}
