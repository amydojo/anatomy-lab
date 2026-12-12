// Only controls cross this boundary. State is sensed in parallel transported charts.
const {sin,cos,atan2,hypot,PI}=Math;
const wrap=x=>atan2(sin(x),cos(x)),clip=(x,l)=>Math.max(-l,Math.min(x,l));
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
export function conductor(initial,{radius=.24,drive=.54,spread=.065,K=5}={}){
 const n=initial.length;
 const dancers=initial.map(({P},i)=>({P,x:radius*cos(2*PI*i/n),y:radius*sin(2*PI*i/n),rotation:2*PI*i/n+PI/2,phase:.65*sin(i*2.5+.3),offset:0,heading:2*PI*i/n+PI/2}));
 function step(poses,dt,t){
  for(const [i,p] of dancers.entries()){
   const {P,E1,E2,forward}=poses[i],d=sub(P,p.P),a=dot(d,E1),b=dot(d,E2);
   p.P=P;p.x+=a*cos(p.rotation)-b*sin(p.rotation);p.y+=a*sin(p.rotation)+b*cos(p.rotation);
   p.angle=atan2(p.y,p.x);p.distance=hypot(p.x,p.y);
   p.heading+=.027*wrap(atan2(dot(forward,E2),dot(forward,E1))+p.rotation-p.heading);
   const canon=Math.max(0,Math.min(1,(t-3)/2,(14-t)/2));
   p.offset+=dt*4*(canon*(i-(n-1)/2)*.83-p.offset);
  }
  const inputs=dancers.map((p,i)=>{
   const before=dancers[(i+n-1)%n],after=dancers[(i+1)%n];
   const sync=q=>sin(q.phase-p.phase-q.offset+p.offset);
   p.omega=11.1+.115*cos(i*2.7)+K*(sync(before)+sync(after))/2;
   const gap=wrap(after.angle-p.angle-2*PI/n)-wrap(p.angle-before.angle-2*PI/n);
   const reach=radius+spread*sin(1.32*t-p.offset)+.025*cos(2*p.angle-.55*t);
   const aim=p.angle+PI/2+clip((p.distance-reach)*6,.82);
   const bias=clip(.51*wrap(p.heading-aim),.32);
   const amp=drive+(n===2?clip(.21*gap+.22*(p.distance-radius),.09):clip(.34*gap+.48*(p.distance-radius),.115));
   return [0,1].map(j=>({engaged:true,u:amp*sin(p.phase+j*2*PI/3)+bias*(j?1:-1)}))
  });
  for(const p of dancers)p.phase+=p.omega*dt;
  return inputs
 }
 return {dancers,step}
}
