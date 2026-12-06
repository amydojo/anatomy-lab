// Spatial titles: immutable world-space anchor, controlled depth travel.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
const arr=p=>[p.x,p.y,p.z],clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return clamp(x*x*x*(10+x*(-15+6*x)));};
const scale=c=>Math.min(c.width/3.25,c.height/c.frameSpan)*c.zoom;
const eye=c=>add(arr(c.target),mul(c.marrowBasis.slice(6,9),c.marrowDistance));
export function unproject(c,x,y,d){const B=c.marrowBasis,w=d/c.marrowDistance;return add(add(sub(eye(c),mul(B.slice(6,9),d)),mul(B.slice(0,3),(x-c.anchorX)*c.width*w/scale(c))),mul(B.slice(3,6),(c.anchorY-y)*c.height*w/scale(c)));}
export function projectType(c,p){const B=c.marrowBasis,q=sub(p,arr(c.target)),d=c.marrowDistance-dot(q,B.slice(6,9)),w=d/c.marrowDistance;return [c.anchorX+dot(q,B.slice(0,3))*scale(c)/(c.width*w),c.anchorY-dot(q,B.slice(3,6))*scale(c)/(c.height*w),d];}
function coverage(world,c,s,d){if(!world?.ray)return 1;let visible=0,total=0;const h=s.width*c.width/c.height/s.aspect,e=eye(c);for(const x of [-.4,-.2,0,.2,.4])for(const y of [-.25,.25]){const p=unproject(c,s.x+x*s.width,s.y+y*h,d),v=sub(p,e),l=len(v);if(l>.006&&!world.ray(e,mul(v,1/l),Math.max(0,l-.003)))visible++;total++;}return visible/total;}
function place(c,world,s){
 const D=c.marrowDistance;let best=null;
 for(const k of s.near?[.78,.62,.48,.32,.2]:[1.06,1,.94,.88,.80,.68,.50,.35]){
  const d=Math.max(.012,D*k),visible=coverage(world,c,s,d),score=s.near?visible-.1*Math.abs(k-.62):1-Math.abs(visible-.75)-.1*Math.abs(k-.94);
  if(!best||score>best.score)best={d,visible,score};}
 if(best.visible<.4)for(const k of [.25,.15,.08]){const d=Math.max(.009,D*k),visible=coverage(world,c,s,d);if(visible>best.visible)best={d,visible,score:0};if(visible>=.8)break;}
 const d=best.d,halfW=s.width*c.width*d/(2*D*scale(c)),B=c.marrowBasis;
 return {text:s.text,origin:unproject(c,s.x,s.y,d),right:B.slice(0,3),up:B.slice(3,6),normal:B.slice(6,9),halfW,halfH:halfW/s.aspect,depth:d,visible:best.visible,weight:s.weight,tracking:s.tracking??3,italic:!!s.italic,ink:s.ink||[.97,.95,.90],travel:Math.min(D*.10,d*.16)};
}
const alpha=(t,a,b,attack=.4,release=.5)=>clamp(ease((t-a)/attack)*(1-ease((t-b+release)/release)));
export function createSpatialTitles(){
 const anchors=new Map();let event='';
 const get=(key,c,world,s)=>{if(!anchors.has(key))anchors.set(key,place(c,world,s));return anchors.get(key);};
 const move=(p,u,a,amount=1)=>({...p,origin:add(p.origin,mul(p.normal,p.travel*(ease(u)-.5)*amount)),opacity:a});
 return {reset(){anchors.clear();event='';},frame(t,c,world,opts={}){
 const portrait=c.width<c.height,planes=[];event='';
 if(t>=10.15&&t<15.9){
 event='recognition';
 const a=get('r1',c,world,{text:"YOU’VE LIVED HERE",x:.5,y:portrait?.35:.38,width:portrait?.94:.82,aspect:8.2,weight:580,tracking:3});
 const b=get('r2',c,world,{text:"YOUR ENTIRE LIFE",x:.5,y:portrait?.53:.58,width:portrait?.90:.76,aspect:8,weight:430,tracking:5});
 if(t<13.1)planes.push(move(a,(t-10.15)/2.95,alpha(t,10.15,13.1,.45,.5),1.7));
 if(t>=12.85)planes.push(move(b,(t-12.85)/3.05,alpha(t,12.85,15.9,.42,.55),1.4));
 }else if(t>=77.65&&t<80){
 event='identity';const p=get('title',c,world,{text:'HOVER BONE',x:.5,y:.47,width:portrait?.96:.90,aspect:5.1,weight:710,tracking:0,italic:true});
 planes.push(move(p,(t-77.65)/2.35,alpha(t,77.65,80,.38,.28),.9));
 }else if(t>=93&&t<96){
 event='invitation';const close=opts.arrivalCamera||c;
 const p=get('invite',close,world,{text:'NOW EXPLORE IT',x:.5,y:portrait?.32:.29,width:portrait?.94:.72,aspect:7.4,weight:500,tracking:5,near:true});
 planes.push(move(p,(t-93)/3,alpha(t,93,96,.5,.75),.35));
 }
 return planes.filter(p=>p.opacity>.005);
 },get diagnostics(){return {event,planes:[...anchors].map(([id,p])=>({id,origin:p.origin,depth:p.depth,visibilityEstimate:p.visible}))};}};
}
