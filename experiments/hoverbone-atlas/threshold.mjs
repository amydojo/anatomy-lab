// THRESHOLD: an optical change of scale; exact anatomy and rider unchanged.
import {copyCamera,eyeOf,boundsOf,blendCamera} from './director.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice(),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),arr=o=>[o.x,o.y,o.z];
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
export function segmentClear(world,a,b){const d=sub(b,a),l=len(d);return l<1e-7||!world.ray(a,mul(d,1/l),l);}
function look(eye,target,up,zoom,live){const back=unit(sub(eye,target)),right=unit(cross(up,back),[1,0,0]),vertical=unit(cross(back,right),[0,1,0]);return {...live,target:{x:target[0],y:target[1],z:target[2]},marrowBasis:[...right,...vertical,...back],marrowDistance:Math.max(.004,len(sub(eye,target))),zoom};}
export function opticalBlend(a,b,u){u=clamp(u);if(!u)return copyCamera(a);if(u===1)return copyCamera(b);const c=blendCamera(a,b,u);return look(mix(eyeOf(a),eyeOf(b),u),mix(arr(a.target),arr(b.target),u),c.marrowBasis.slice(3,6),c.zoom,c);}
export function probeAhead(T,actor,trail){
 const v=actor.visual(),f=unit(v.f),n=unit(v.n),p0=actor.regions().find(g=>g.supported)?.point||v.p;let p=p0,normal=n,points=[],rise=0;
 const old=trail.slice(0,Math.max(0,trail.length-24)).filter((_,i)=>i%Math.max(1,Math.ceil(trail.length/400))===0);
 for(let k=0;k<12;k++){const step=unit(sub(f,mul(normal,dot(f,normal))),f),q=add(p,mul(step,.036)),h=T.world.ray(add(q,mul(normal,.055)),mul(normal,-1),.11);if(!h||h.id!==v.id||dot(h.normal,normal)<.68)break;rise+=Math.max(0,dot(sub(h.point,p),normal));p=h.point;normal=unit(h.normal);points.push(p);}
 if(points.length<5)return null;const target=points[points.length-1],clearance=old.length?Math.min(...old.map(q=>len(sub(q,target)))):999;return {target,probedPoints:points.length,clearance,rise,unridden:clearance>=.075};
}
export function createThreshold(T,from,live,actor,trail){
 const {center,radius:R}=boundsOf(T),v=actor.visual(),n=unit(v.n),rad=unit(sub(v.p,center),n),out=unit(sub(eyeOf(live),center),rad);let wide=null;
 for(const direction of [out,rad,unit(add(out,n)),unit(add(rad,n)),unit(sub(eyeOf(from),center),rad)]){for(const factor of [3.3,2.1,1.5]){const eye=add(center,mul(direction,R*factor));if(!segmentClear(T.world,eyeOf(from),eye)||!segmentClear(T.world,eye,eyeOf(live)))continue;const zoom=Math.min(live.width,live.height)*.40/(Math.min(live.width/3.25,live.height/live.frameSpan)*R);wide=look(eye,center,live.marrowBasis.slice(3,6),zoom,{...live,anchorX:.5,anchorY:.49});break;}if(wide)break;}
 if(!wide){const e=eyeOf(live),d=unit(sub(e,v.p),n);for(const d0 of [.5,.25,.10]){const eye=add(e,mul(d,d0));if(segmentClear(T.world,eyeOf(from),eye)&&segmentClear(T.world,eye,e)){wide=look(eye,arr(live.target),live.marrowBasis.slice(3,6),live.zoom*.45,live);break;}}}
 let shown=copyCamera(from),blocked=0;const chosen=wide||copyCamera(live);
 return {route:probeAhead(T,actor,trail),wide:!!wide,get blocked(){return blocked;},frame(t,close){
 const desired=t<91?opticalBlend(from,chosen,ease((t-88)/3)):opticalBlend(chosen,close,ease((t-91)/5));
 if(segmentClear(T.world,eyeOf(shown),eyeOf(desired)))shown=desired;else blocked++;
 return {camera:copyCamera(shown),ready:t>=96&&len(sub(eyeOf(shown),eyeOf(close)))<1e-6,cut:!segmentClear(T.world,eyeOf(shown),actor.board().gimbal),blocked};}};
}
