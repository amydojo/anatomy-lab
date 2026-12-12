const {sin,cos,atan2,hypot,PI}=Math,tau=2*PI;
const wrap=x=>atan2(sin(x),cos(x)),clip=(x,l)=>Math.max(-l,Math.min(x,l));
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function conductor(world,{radius:A,drive,spread:B,x,z,scale,K,bloom}){
 // Survey a crossing on the endplate. Spacing measured along the relief.
 const line=[];let L=0;
 for(let k=0;k<=512;k++){
 const u=tau*k/512,X=x*scale+A*sin(u),Z=z*scale-B*sin(2*u);
 const h=world.ray([X,1.8,Z],[0,-1,0],3);
 if(!h)throw Error('rim');
 if(k)L+=hypot(...sub(h.point,line[k-1].point));
 line.push({...h,s:L,u})
 }
 const at=s=>{s=(s%L+L)%L;let l=0,r=512;while(r-l>1){let m=(l+r)>>1;if(line[m].s<=s)l=m;else r=m}return line[l]};
 const dancers=Array.from({length:6},(_,i)=>{
 let s=L*(.027+Math.floor(i/2)/3+(i%2)*K),a=at(s),D=sub(at(s+.02).point,at(s-.02).point);
 const d=D.map((v,j)=>v-dot(D,a.normal)*a.normal[j]);
 return {s,spawn:{...a,forward:d.map(v=>v/hypot(...d))},phase:0,offset:0,lag:0,heading:atan2(-D[2],D[0])}
 });
 function step(poses,dt,t){
 const wave=Math.max(0,Math.min(1,(t-2)/2,(16-t)/3));
 for(const [i,p] of dancers.entries()){
 const {P,forward}=poses[i];let best=Infinity,s=p.s;
 for(let j=-5;j<=5;j++){let a=at(p.s+j*.009),d=hypot(...sub(P,a.point));if(d<best){best=d;s=a.s}}
 p.s=s;p.heading+=.042*wrap(atan2(-forward[2],forward[0])-p.heading);
 const grade=(at(s+.09).point[1]-at(s).point[1])/.09;
 p.lag+=.015*(grade-p.lag);
 p.offset+=dt*4*(wave*(i*1.03+2*p.lag)-p.offset)
 }
 const inputs=dancers.map((p,i)=>{
 const q=dancers[(i+1)%6],r=dancers[(i+5)%6],sync=a=>sin(a.phase-p.phase-a.offset+p.offset);
 p.omega=11.1+.09*cos(i*2.7)+3*(sync(q)+sync(r));
 const gap=a=>wrap(a*tau/L)*L/tau;
 const pair=K-.036*sin(t*.57)*wave;
 const err=gap(q.s-p.s)-gap(p.s-r.s)-(i%2?-1:1)*L*(2*pair-1/3);
 const a=at(p.s+.137),D=sub(a.point,poses[i].P),u=a.u;
 const reach=(bloom*sin(t*.84+i*1.9)+.25*p.lag)*sin(u)**2;
 const aim=atan2(-D[2]+reach,D[0]),bias=clip(.68*wrap(p.heading-aim),.39);
 const amp=Math.min(.995-Math.abs(bias),drive+clip(.49*err+.22*p.lag,.125));
 return [0,1].map(j=>({engaged:true,u:amp*sin(p.phase+j*tau/3)+bias*(j?1:-1)}))
 });
 for(const p of dancers)p.phase+=p.omega*dt;
 return inputs
 }
 return {dancers,step}
}
