const {sin,cos,atan2,hypot,PI}=Math,tau=2*PI;
const wrap=x=>atan2(sin(x),cos(x)),clip=(x,l)=>Math.max(-l,Math.min(x,l));
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function conductor(world,{radius:A,drive,spread:B,x,z,scale,K,bloom,duration}){
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=v=>v.map(x=>x/hypot(...v));
 const dancers=Array.from({length:6},(_,i)=>{
 const u=tau*(i/6+K),inside=world.ray([0,0,-.9*scale/10],[0,cos(u),sin(u)],scale);
 const h=world.ray(inside.point.map((x,j)=>x-.05*inside.normal[j]),inside.normal,.1);
 return {spawn:{...h,forward:unit(cross([1,0,0],h.normal))},phase:0,offset:0,bias:0}
 });
 function step(poses,dt,t){
 const wave=Math.max(0,Math.min(1,(t-3)/4,(duration-2-t)/4));
 for(const [i,p] of dancers.entries()){
 const {P,N,forward}=poses[i],angle=atan2(P[2]+.09*scale,P[1]);p.angle=angle;
 const reach=A*sin(angle*2+i*1.04+.31*t)+wave*B*cos(angle-i*2.1);
 const D=unit(cross([1,0,0],N)),v=clip((reach-P[0])*bloom,.85);
 const aim=D.map((d,j)=>d+v*((j===0?1:0)-N[j]*N[0]));
 const e=atan2(dot(cross(aim,forward),N),dot(aim,forward));
 p.bias+=.033*(clip(.6*e,.345)-p.bias);
 p.offset+=dt*4*(wave*(i*1.04+N[2]*.65)-p.offset)
 }
 const inputs=dancers.map((p,i)=>{
 const q=dancers[(i+1)%6],r=dancers[(i+5)%6],sync=a=>sin(a.phase-p.phase-a.offset+p.offset);
 p.omega=11.1+.09*cos(i*2.7)+3*(sync(q)+sync(r));
 const gap=.63*wave*(i%2?-1:1)*sin(.35*t)+wrap(q.angle-p.angle-tau/6)-wrap(p.angle-r.angle-tau/6);
 const amp=drive+clip(.13*gap,.075);
 return [0,1].map(j=>({engaged:true,u:amp*sin(p.phase+j*tau/3)+p.bias*(j?1:-1)}))
 });
 for(const p of dancers)p.phase+=p.omega*dt;
 return inputs
 }
 return {dancers,step}
}
