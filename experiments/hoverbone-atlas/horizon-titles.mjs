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
// The horizon is measured against the actual mesh, not a screen mask.
function sunrise(c,world,s){
 let best=null;
 for(const y of [.25,.33,.41,.49,.57,.65,.73]){
  for(const k of [.96,.84,.72,.60]){
   const d=Math.max(.012,c.marrowDistance*k),top=coverage(world,c,{...s,y:y-.12},d),bottom=coverage(world,c,{...s,y:y+.12},d);
   const score=(top-bottom)*2+top-.35*Math.abs(y-.48);
   if(!best||score>best.score)best={y,d,top,bottom,score};
  }
 }
 const b=best,d=b.d,B=c.marrowBasis,halfW=s.width*c.width*d/(2*c.marrowDistance*scale(c)),h=halfW/s.aspect;
 return {text:s.text,origin:unproject(c,s.x,b.y+.10,d),right:B.slice(0,3),up:B.slice(3,6),normal:B.slice(6,9),halfW,halfH:h,weight:s.weight,tracking:s.tracking??3,italic:false,ink:s.ink||[.97,.95,.90],rise:.29*c.height*d/(c.marrowDistance*scale(c)),travel:Math.min(d*.20,c.marrowDistance*.13),horizon:b};
}
export function createHorizonTitles(){
 const anchors=new Map();let event='';
 const get=(key,c,w,s)=>{if(!anchors.has(key))anchors.set(key,sunrise(c,w,s));return anchors.get(key)};
 const rise=(p,u,a)=>({...p,origin:add(add(p.origin,mul(p.up,p.rise*ease(u))),mul(p.normal,p.travel*ease(u))),opacity:a});
 return {reset(){anchors.clear();event='';},frame(t,c,w,opts={}){
 const portrait=c.width<c.height,planes=[];event='';
 // One sentence distributed across distinct compositions. The rider/camera
 // departs one landmark before another enters the frame.
 const cues=[{id:'lived',text:"YOU’VE LIVED",a:8.05,b:10,aspect:6.2,width:portrait?.78:.68,x:.48,weight:520},
 {id:'here',text:'HERE',a:10.15,b:12.8,aspect:2.8,width:portrait?.73:.52,x:.48,weight:660},
 {id:'life',text:'YOUR ENTIRE LIFE',a:12.95,b:15.95,aspect:8,width:portrait?.94:.78,x:.51,weight:470},
 {id:'explore',text:'NOW EXPLORE IT',a:93.05,b:96,aspect:7.4,width:portrait?.90:.72,x:.5,weight:500}];
 for(const q of cues)if(t>=q.a&&t<q.b){event=q.id==='explore'?'invitation':'recognition';const ref=q.id==='explore'?(opts.arrivalCamera||c):c,p=get(q.id,ref,w,q);planes.push(rise(p,(t-q.a)/(q.b-q.a),alpha(t,q.a,q.b,.25,.40)));}
 return planes.filter(p=>p.opacity>.005);
 },get diagnostics(){return {event,planes:[...anchors].map(([id,p])=>({id,origin:p.origin,horizon:p.horizon}))};}};
}
