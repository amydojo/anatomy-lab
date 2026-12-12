const {sin,cos,min,max,PI}=Math
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
export function director({trace,firstPass,count,passes,w,h,mode,t,age,elapsed=age,dx,dy,zoom}){
 const portrait=h>w*1.14,wide=w/h>1.4
 const full=portrait?max(6.49,10.85*w/h):wide?8.05:max(8.6,10.55*h/w)
 const axial=portrait?PI:PI*.5
 let yaw=axial,angle=0,span=full,skin=.54,O=[0,0,0],D=18
 if(mode===2){
  let a=smooth(age/9)
  yaw=axial-.94+.94*a+.18*sin(max(0,age-9)*.25)
  angle=1.22-1.16*a+.23*sin(max(0,age-9)*.22)
  skin=.49*(1-smooth(elapsed/3.6));span=full*(1.05-.08*a)
 }else if(mode===1){
  yaw=axial+.32+age*.078;angle=.54+.31*sin(age*.11);skin=.49
 }else if(firstPass===0&&t<8){
  // Macro on the actual fifth vehicle. The filtered point controls only the camera.
  const k=Math.min(479,Math.floor(t*30)*2)
  let n=0
  for(let j=max(0,k-10);j<=min(479,k+10);j++)for(let l=0;l<2;l++){
   for(let c=0;c<3;c++)O[c]+=trace[(j*12+8+l)*4+c]
   n++
  }
  O=O.map(x=>x/n)
  let lift=smooth((t-3.8)/4.2)
  yaw=.15+t*.16;angle=.96-.79*lift
  span=.134+.165*smooth(t/4)+3.2*lift*lift;D=span*2.2;skin=.59
 }else{
  let u=passes/count
  const arc=firstPass===0?1.85:.58
  yaw=axial-.8+arc*2*PI*u
  angle=.82-.60*cos(u*PI*4)+.17*sin(u*PI*7)
  span=full*(1-.12*sin(PI*u)**2)
  skin=.91-.60*u
  if(firstPass===0&&count===32&&((passes>=10&&passes<13)||(passes>=24&&passes<27))){
   const arch=passes>=24,k=arch?passes-24:passes-10
   O=arch?[.03,0,.43]:[-1.43,.15,1.48];span=(arch?3.75:4.45)*(1+.13*cos(k))
   yaw=(arch?3.15:4.31)+k*.45;angle=arch?.09+.25*sin(k):1.2-.37*k
  }
 }
 yaw+=dx;angle+=dy
 const B=[cos(yaw),0,-sin(yaw),-sin(yaw)*cos(angle),sin(angle),-cos(yaw)*cos(angle),sin(yaw)*sin(angle),cos(angle),cos(yaw)*sin(angle)]
 return {B,D,S:min(w,h)*zoom/span,O,skin}
}
