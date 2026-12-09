// CONTINUUM 004 / ANT — camera-only view of the actual shared anatomical territory.
import {copyCamera,blendCamera,eyeOf} from './director.mjs';
import {project} from './continuity.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,0,1])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const smooth=t=>t*t*t*(10+t*(-15+6*t));
export function extent(T){
 const parts=T.bones?.length?T.bones:T.parts,scale=T.scale;
 if(!parts?.length||!Number.isFinite(scale)||scale<=0)return null;
 const lo=[0,1,2].map(k=>Math.min(...parts.map(p=>p.min[k]*scale))),hi=[0,1,2].map(k=>Math.max(...parts.map(p=>p.max[k]*scale)));
 if(!finite3(lo)||!finite3(hi)||lo.some((v,i)=>v>hi[i]))return null;
 const center=mul(add(lo,hi),.5),radius=Math.max(.05,len(sub(hi,lo))*.5),corners=[];
 for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])corners.push([x,y,z]);
 return {center,radius,corners};
}
function sight(world,cam,p){
 if(!world?.ray)return true;
 const d=sub(p,eyeOf(cam)),l=len(d);
 return l<=.006||!world.ray(eyeOf(cam),mul(d,1/l),l-.006);
}
export function fitOverview(live,region,back,extra=[]){
 const center=region.center,right=unit(cross([0,1,0],back),[1,0,0]),up=unit(cross(back,right),[0,1,0]);
 back=unit(back);const width=Math.max(1,live.width),height=Math.max(1,live.height),portrait=height>width;
 const anchorX=.5,anchorY=portrait?.53:.49,limits=portrait?{x:.43,y:.265}:{x:.40,y:.32};
 const marks=[...region.corners,...extra.filter(finite3)],D=Math.max(region.radius*4.5,...marks.map(p=>dot(sub(p,center),back)+region.radius*1.5));
 const m=Math.min(width/3.25,height/live.frameSpan);
 let zoom=Infinity;
 for(const p of marks){
  const d=sub(p,center),perspective=D/(D-dot(d,back)),x=Math.abs(dot(d,right))*perspective*m,y=Math.abs(dot(d,up))*perspective*m;
  if(x>1e-9)zoom=Math.min(zoom,limits.x*width/x);
  if(y>1e-9)zoom=Math.min(zoom,limits.y*height/y);
 }
 return {...copyCamera(live),target:{x:center[0],y:center[1],z:center[2]},marrowBasis:[...right,...up,...back],marrowDistance:D,zoom:Math.max(1e-5,Math.min(zoom,live.zoom)),anchorX,anchorY};
}
// Match the renderer's perspective depth, including every corner of the actual
// specimen. Near/far are presentation-only and are recomputed during transitions.
export function overviewClip(cam,region,extra=[]){
 const target=[cam.target.x,cam.target.y,cam.target.z],back=cam.marrowBasis.slice(6,9);
 const depths=[...region.corners,...extra.filter(finite3)].map(p=>cam.marrowDistance-dot(sub(p,target),back));
 const lo=Math.min(...depths),hi=Math.max(...depths);
 const far=Math.max(20,hi+Math.max(.5,region.radius*.12));
 const near=lo>.12?Math.max(.004,Math.min(lo*.12,far*.08)): .004;
 return {near,far};
}
export function chooseOverview(live,region,world,p){
 const original=live.marrowBasis.slice(6,9),rad=unit([original[0],0,original[2]],[0,0,1]);
 let best=null;
 for(const a of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
  const horizontal=[rad[0]*Math.cos(a)+rad[2]*Math.sin(a),0,rad[2]*Math.cos(a)-rad[0]*Math.sin(a)];
  for(const rise of [.42,.85]){
   const back=unit(add(horizontal,[0,rise,0])),view=fitOverview(live,region,back,[p]),visible=sight(world,view,p);
   const score=(visible?3:0)+dot(back,original)*.75+.08*view.zoom;
   if(!best||score>best.score)best={back,score};
  }
 }
 return best.back;
}
// Direct manipulation: pick the visible anatomical surface with the exact
// renderer projection. A background drag uses the plane through the pivot.
export function screenGrab(cam,x,y,world,radius=1){
 const B=cam.marrowBasis,R=B.slice(0,3),U=B.slice(3,6),N=B.slice(6,9),D=cam.marrowDistance;
 const m=Math.min(cam.width/3.25,cam.height/cam.frameSpan)*cam.zoom;
 if(!(m>0&&D>0))return null;
 const dx=(x-cam.anchorX)*cam.width/m,dy=-(y-cam.anchorY)*cam.height/m;
 const plane=add([cam.target.x,cam.target.y,cam.target.z],add(mul(R,dx),mul(U,dy)));
 const eye=eyeOf(cam),dir=unit(sub(plane,eye));
 const hit=world?.ray?.(eye,dir,len(sub(plane,eye))+Math.max(.1,3*radius));
 return finite3(hit?.point)?hit.point.slice():plane;
}
export function createAntCamera(){
 let amount=0,back=null,region=null,territory=null,manual=false,held=false,auto=false,flight=false,blocked=false,presented=null,overview=null,baseView=null,explore=false,zoom=1,offset=[0,0],lens=null,grab=null;
 const fit=()=>{zoom=1;offset=[0,0];lens=null;grab=null;};
 const view=()=>baseView?{...baseView,zoom:baseView.zoom*zoom,anchorX:baseView.anchorX+offset[0],anchorY:baseView.anchorY+offset[1]}:null;
 const freeze=()=>{if(baseView&&!lens)lens={zoom:baseView.zoom,marrowDistance:baseView.marrowDistance,frameSpan:baseView.frameSpan,width:baseView.width,height:baseView.height};};
 const basisFor=b=>{const right=unit(cross([0,1,0],b),[1,0,0]),up=unit(cross(b,right),[0,1,0]);return [...right,...up,...b];};
 const refresh=()=>{if(baseView&&back)baseView={...baseView,marrowBasis:basisFor(back)};};
 const moveOffset=(dx,dy)=>{offset=[clamp(offset[0]+dx,-24,24),clamp(offset[1]+dy,-24,24)];};
 const api={
  toggle(){manual=!manual;if(!manual){explore=false;grab=null;}return manual;},
  setExplore(v){explore=!!v;grab=null;if(explore){manual=true;freeze();}return explore;},
  orbit(yaw,pitch){
   if(!explore||!back||![yaw,pitch].every(Number.isFinite))return;
   freeze();const a=Math.atan2(back[0],back[2])+yaw,b=clamp(Math.asin(clamp(back[1],-1,1))+pitch,-1.45,1.45);
   back=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];refresh();
  },
  beginDrag(x,y,w,h){
   if(!explore||!baseView||w<=0||h<=0)return false;
   freeze();const c=view(),point=screenGrab(c,x/w,y/h,territory?.world,region?.radius);
   if(!finite3(point))return false;
   grab={point,x,y,w,h};return true;
  },
  dragTo(x,y,w,h){
   if(!explore||!grab||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return false;
   if(w!==grab.w||h!==grab.h)return this.beginDrag(x,y,w,h);
   const dx=x-grab.x,dy=y-grab.y,sensitivity=2.5/Math.max(1,Math.min(w,h))/Math.sqrt(Math.max(1,zoom));
   // Grab-and-drag: a rightward finger rotates the visible face right; a
   // downward finger rotates it down. Keep the original surface under the finger.
   this.orbit(-dx*sensitivity,dy*sensitivity);
   const c=view(),q=project(c,grab.point,w,h);
   if(q[2]>.004&&q.every(Number.isFinite))moveOffset(x/w-q[0],y/h-q[1]);
   grab.x=x;grab.y=y;return true;
  },
  endDrag(){grab=null;},
  pan(dx,dy){if(explore&&[dx,dy].every(Number.isFinite)){freeze();moveOffset(dx,dy);}},
  zoomBy(f,x=.5,y=.5){
   if(!explore||!Number.isFinite(f)||f<=0)return;
   freeze();const next=clamp(zoom*f,.55,12),ratio=next/zoom,c=view();
   if(c)moveOffset((c.anchorX-x)*(ratio-1),(c.anchorY-y)*(ratio-1));zoom=next;
  },
  fit(){fit();},
  find(p){
   const current=view();if(!current||!finite3(p))return false;
   const [x,y,d]=project(current,p,current.width,current.height);
   if(d<=.004||![x,y].every(Number.isFinite))return false;
   moveOffset(.5-x,(current.height>current.width?.53:.49)-y);return true;
  },
  setHeld(v){held=!!v;},
  setAuto(v){auto=!!v;},
  reset(){amount=0;back=region=territory=presented=overview=baseView=null;held=flight=blocked=explore=false;fit();},
  frame(live,T,p,dt,{airborne=false,path=[]}={}){
   flight=!!airborne;
   const wanted=manual||held||(auto&&flight);
   if(territory!==T){territory=T;region=extent(T);back=null;amount=0;presented=overview=baseView=null;fit();}
   if(!region||!finite3(p))return copyCamera(live);
   if(wanted&&!back)back=chooseOverview(live,region,T.world,p);
   const step=clamp(dt,0,.05)/(wanted?.68:.54);
   amount=clamp(amount+(wanted?step:-step),0,1);
   if(!back||amount===0){blocked=false;lens=null;grab=null;presented=copyCamera(live);return presented;}
   if(lens&&(lens.width!==live.width||lens.height!==live.height)){lens=null;grab=null;}
   // A fit is performed on entry, resize or explicit FIT, not on each orbit angle.
   if(!lens){baseView=fitOverview({...live,zoom:Math.max(live.zoom,100)},region,back,[p,...(flight?path:[])]);if(explore)freeze();}
   else baseView={...copyCamera(live),target:{x:region.center[0],y:region.center[1],z:region.center[2]},marrowBasis:basisFor(back),marrowDistance:lens.marrowDistance,zoom:lens.zoom,frameSpan:lens.frameSpan,anchorX:.5,anchorY:live.height>live.width?.53:.49};
   overview=view();
   presented=blendCamera(live,overview,smooth(amount));
   blocked=!sight(T.world,presented,p);
   return presented;
  },
  clip(cam,p){return amount>0&&region?overviewClip(cam,region,[p]):null;},
  marker(cam,p,heading,footprint=.0742){
   if(amount<.15)return null;
   const [x,y,depth]=project(cam,p,cam.width,cam.height);
   if(depth<=.004||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)return null;
   const h=project(cam,add(p,mul(heading,footprint*.5)),cam.width,cam.height);
   const dx=(h[0]-x)*cam.width,dy=(h[1]-y)*cam.height;
   const pixels=Math.min(cam.width/3.25,cam.height/cam.frameSpan)*cam.zoom*cam.marrowDistance/depth*footprint;
   return {x:x*cam.width,y:y*cam.height,angle:Math.atan2(dy,dx),pixels,occluded:blocked,alpha:smooth(clamp((amount-.15)/.55,0,1))};
  },
  get state(){return {manual,held,auto,flight,amount,blocked,explore,zoom,offset:offset.slice(),back:back?.slice()??null,active:amount>0,grabbed:!!grab,lensLocked:!!lens};}
 };
 return api;
}
// Small, honest location cue: the real model stays its original size. If hidden,
// use an open dashed ring rather than drawing a fake foreground vehicle.
export function drawAntMarker(g,m){
 if(!m||m.alpha<=0||(!m.occluded&&m.pixels>=18))return;
 const r=clamp(m.pixels*.65+5,7,13);
 g.save();g.globalAlpha=m.alpha*(m.occluded?.73:.9);g.lineWidth=1.2;g.strokeStyle='#e7d4ff';g.shadowColor='#b38aff';g.shadowBlur=6;
 if(m.occluded)g.setLineDash([2,3]);g.beginPath();g.arc(m.x,m.y,r,0,2*Math.PI);g.stroke();g.setLineDash([]);
 if(!m.occluded){g.beginPath();g.moveTo(m.x+Math.cos(m.angle)*(r+2),m.y+Math.sin(m.angle)*(r+2));g.lineTo(m.x+Math.cos(m.angle)*(r+6),m.y+Math.sin(m.angle)*(r+6));g.stroke();}
 g.restore();
}
