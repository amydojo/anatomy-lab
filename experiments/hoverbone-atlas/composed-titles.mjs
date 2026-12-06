// COMPOSITION / 006. Screen-calibrated world-depth staging, not arbitrary world anchors.
// Composition is authoritative; the quad still uses the anatomy's perspective and depth buffer.
import {unproject,projectType} from './spatial-titles.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const scale=c=>Math.min(c.width/3.25,c.height/c.frameSpan)*c.zoom;
const eye=c=>add([c.target.x,c.target.y,c.target.z],mul(c.marrowBasis.slice(6,9),c.marrowDistance));
export function bounds(c,p){const corners=[];for(const x of [-1,1])for(const y of [-1,1])corners.push(projectType(c,add(add(p.origin,mul(p.right,x*p.halfW)),mul(p.up,y*p.halfH))));return {left:Math.min(...corners.map(q=>q[0])),right:Math.max(...corners.map(q=>q[0])),top:Math.min(...corners.map(q=>q[1])),bottom:Math.max(...corners.map(q=>q[1])),near:Math.min(...corners.map(q=>q[2]))};}
function probe(c,w,x,y,halfW,halfH){
 const D=c.marrowDistance,e=eye(c),back=c.marrowBasis.slice(6,9),far=Math.min(19,Math.max(.04,D*2.4)),hits=[];
 for(const u of [-.86,0,.86])for(const v of [-.72,0,.72]){
  const q=unproject(c,x+u*halfW,y+v*halfH,far),ray=sub(q,e),l=len(ray),h=w?.ray?.(e,mul(ray,1/l),l);
  const depth=h?.point?dot(sub(e,h.point),back):Infinity;
  hits.push(depth>.004?depth:Infinity);
 }
 return hits;
}
const readable=(hits,d)=>hits.filter(h=>h>d+.002).length/hits.length;
export function cueAt(t){
 if(t>=10&&t<12.05)return {id:'lived',text:"YOU’VE LIVED",a:10,b:12.05,width:.83,aspect:5.5,weight:610,tracking:1,preferred:.23};
 if(t>=12.05&&t<13.75)return {id:'here',text:'HERE',a:12.05,b:13.75,width:.68,aspect:2.7,weight:720,tracking:1,preferred:.25};
 if(t>=13.75&&t<16)return {id:'life',text:'YOUR ENTIRE LIFE',a:13.75,b:16,width:.89,aspect:7.8,weight:520,tracking:3,preferred:.25};
 if(t>=94.15&&t<96)return {id:'explore',text:'NOW EXPLORE IT',a:94.15,b:96,width:.81,aspect:6.5,weight:560,tracking:2,preferred:.28};
 return null;
}
// The rise/hold/exit are authored in normalized frame coordinates. Only the
// depth and a small horizon adjustment are derived from scene geometry.
function choose(c,w,q,hw,hh){
 let best=null;const D=c.marrowDistance;
 for(const offset of [0,-.065,.065,-.12,.12]){
  const y=clamp(q.preferred+offset,.11+hh,.46-hh),rise=Math.min(.19,.72-y-hh),hits=probe(c,w,.5,y,hw,hh),below=probe(c,w,.5,y+rise,hw,hh);
  for(const k of [.98,.86,.72,.58,.44,.30]){
   const d=Math.max(.012,D*k),end=readable(hits,d),start=readable(below,d),score=3.7*end+1.9*(end-start)-1.2*Math.abs(offset)-.18*Math.abs(k-.86);
   if(end<.89)continue;
   if(!best||score>best.score)best={y,rise,k,end,start,score};
  }
 }
 // If no valid silhouette intersection exists, prioritize a readable word,
 // not a randomly selected hidden plane. This is explicitly a non-occluded fallback.
 if(!best)best={y:clamp(q.preferred,.11+hh,.46-hh),rise:.105,k:.24,end:0,start:0,score:0};
 return best;
}
export function createComposedTitles(){
 let shot=null,last=null,report={},samples=0;
 return {reset(){shot=null;last=null;report={};samples=0;},frame(t,c,w){
 const q=cueAt(t);if(!q){shot=null;last=null;return [];}
 const portrait=c.width<c.height,fullWidth=q.width*(portrait?1:.83),hw=fullWidth/2,hh=Math.min(.11,hw*c.width/c.height/q.aspect);
 if(!shot||shot.id!==q.id||shot.width!==c.width||shot.height!==c.height||t<shot.t){shot={id:q.id,width:c.width,height:c.height,t,...choose(c,w,q,hw,hh),lastProbe:-Infinity,depthRatio:null};}
 const u=clamp((t-q.a)/(q.b-q.a)),rise=ease(u/.30),y=shot.y+shot.rise*(1-rise);
 // Full-weight hold from 30% to 82% of each cue. No caption-like movement here.
 const alpha=clamp(ease(u/.14)*(1-ease((u-.82)/.18)));
 const D=c.marrowDistance;
 // The plane is reprojected against the PRESENT camera, never the future
 // arrival camera. This preserves its designed visual envelope at any scale.
 if(t-shot.lastProbe>=.10||shot.depthRatio===null||Math.abs(D/(shot.lastD||D)-1)>.12){
  const hits=probe(c,w,.5,shot.y,hw,hh),closest=Math.min(...hits),safe=Math.max(.009,Math.min(D*shot.k,closest*.91-.003));
  shot.depthRatio=safe/D;shot.lastProbe=t;shot.lastD=D;samples++;
  shot.holdVisibility=readable(hits,safe);
 }
 const d=clamp(D*(shot.k*(1-rise)+shot.depthRatio*rise),.009,19);
 const B=c.marrowBasis,halfW=hw*c.width*d/(D*scale(c)),halfH=hh*c.height*d/(D*scale(c));
 const p={text:q.text,origin:unproject(c,.5,y,d),right:B.slice(0,3),up:B.slice(3,6),halfW,halfH,weight:q.weight,tracking:q.tracking,italic:false,ink:[.97,.95,.90],opacity:alpha};
 const box=bounds(c,p),safe=Object.values(box).every(Number.isFinite)&&box.left>=.035&&box.right<=.965&&box.top>=.07&&box.bottom<=.90&&box.near>.004;
 last={id:q.id,box,holdVisibility:shot.holdVisibility,horizonContrast:shot.end-shot.start,stage:u<.30?'rise':u<=.82?'hold':'exit',safe};report[q.id]=last;
 return safe&&alpha>.005?[p]:[];
 },get diagnostics(){return {current:last,shots:{...report},samples};}};
}
