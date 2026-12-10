// 011 — Film-only optics. ANT fitting is shared with gameplay, never mutates it.
import {extent,fitOverview,chooseOverview,overviewClip} from './ant-camera.mjs';
import {copyCamera,eyeOf} from './director.mjs';
import {project} from './continuity.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>norm(a)>1e-8?mul(a,1/norm(a)):f.slice(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export const SHOTS=Object.freeze([
 [0,'hero','silhouette'],[3,'hero','articulation'],[6,'hero','ignition'],
 [10,'ant','reveal'],[14,'hero','ignition'],[17,'action','pursuit'],[23,'ant','transfer'],[28,'hero','profile'],
 [32,'ant','reveal'],[36,'hero','profile'],[40,'action','release'],[45,'hero','articulation'],[49,'ant','ribbons'],[53,'hero','ignition'],
 [56,'ant','reveal'],[60,'action','transfer'],[65,'ant','transfer'],[70,'hero','profile'],[74,'ant','ribbons'],[78,'ant','ribbons'],
 [80,'ant','reveal'],[84,'hero','ignition'],[87,'action','release'],[90,'hero','articulation'],[93,'ride','embodiment']
].map(([at,kind,detail])=>Object.freeze({at,kind,detail})));
export function shotAt(t){return SHOTS.findLast(s=>t>=s.at)||SHOTS[0];}
function sight(world,cam,p){const e=eyeOf(cam),d=sub(e,p),L=norm(d);return L>.006&&!world.ray(add(p,mul(d,.002/L)),mul(d,1/L),L-.005);}
function fitBoard(live,board,visual,world,variant,age){
 const p=board.gimbal,n=unit(board.normal||visual.n),f=unit(sub(visual.f,mul(n,dot(visual.f,n))),[0,0,1]),side=unit(cross(n,f),[1,0,0]);
 const marks=[p,...board.decks.flatMap(d=>[d.hinge,d.pod])].filter(finite);
 const offsets={silhouette:[.72,-.50,.82,.20],articulation:[1.10,-.20,.80,.18],ignition:[1.70,.20,.44,.19],profile:[.52,-.22,1.05,.21]};
 const [a,b,c,dist]=offsets[variant]||offsets.profile;
 const drift=.12*Math.sin(age*.7);
 for(const [lift,flip] of [[0,1],[.42,1],[.78,-1],[1.4,1]]){
  const back=unit(add(add(mul(n,a+lift),mul(f,b+drift)),mul(side,c*flip)),n);
  const right=unit(cross(f,back),side),up=unit(cross(back,right),n);
  const cam={...copyCamera(live),target:{x:p[0],y:p[1],z:p[2]},marrowBasis:[...right,...up,...back],marrowDistance:dist,zoom:1,anchorX:.5,anchorY:live.height>live.width?.45:.49};
  if(!marks.every(q=>sight(world,cam,q)))continue;
  let lim=Infinity;
  for(const q of marks){const v=project(cam,q,live.width,live.height);if(v[2]<=.008){lim=0;break;}const dx=Math.abs(v[0]-cam.anchorX),dy=Math.abs(v[1]-cam.anchorY);if(dx>1e-8)lim=Math.min(lim,.34/dx);if(dy>1e-8)lim=Math.min(lim,.30/dy);}
  cam.zoom=clamp(lim*.87,8,46);
  if(marks.every(q=>{const v=project(cam,q,live.width,live.height);return v[2]>.008&&v[0]>.07&&v[0]<.93&&v[1]>.08&&v[1]<.87;}))return cam;
 }
 return null;
}
export function createFilmOptics(){
 let current=null,region=null,territory=null,back=null;
 const counts={ant:0,hero:0,action:0,ride:0,fallback:0};
 return {frame(live,T,rider,t,{locking=false,path=[]}={}){
  const planned=shotAt(t),board=rider.board(),p=board.gimbal,vis=rider.visual(),air=!!rider.airborne,boost=!!rider.m.overdrive.boost;
  let kind=planned.kind;
  // Preserve real action: no macro cut in the middle of a transfer or release.
  if(t>=93)kind='ride';
  else if(air||locking)kind=planned.kind==='ant'?'ant':'action';
  else if(boost)kind='action';
  if(territory!==T){territory=T;region=extent(T);current=null;}
  const key=planned.at+':'+kind;
  if(current!==key){current=key;back=null;}
  let camera=copyCamera(live),clip=null,marker=null;
  if(kind==='ant'&&region){
   if(!back)back=chooseOverview(live,region,T.world,p);
   const angle=.08*Math.sin((t-planned.at)*.46),B=unit([back[0]*Math.cos(angle)+back[2]*Math.sin(angle),back[1],back[2]*Math.cos(angle)-back[0]*Math.sin(angle)]);
   camera=fitOverview({...live,zoom:100},region,B,[p,...(air?path:[])]);
   clip=overviewClip(camera,region,[p,...(air?path:[])]);
   const q=project(camera,p,live.width,live.height),h=project(camera,add(p,mul(vis.f,.0371)),live.width,live.height);
   if(q[2]>.004&&q[0]>0&&q[0]<1&&q[1]>0&&q[1]<1)marker={x:q[0]*live.width,y:q[1]*live.height,angle:Math.atan2((h[1]-q[1])*live.height,(h[0]-q[0])*live.width),pixels:Math.min(live.width/3.25,live.height/live.frameSpan)*camera.zoom*camera.marrowDistance/q[2]*.0742,occluded:!sight(T.world,camera,p),alpha:.8};
  }else if(kind==='hero'){
   const shot=fitBoard(live,board,vis,T.world,planned.detail,t-planned.at);
   if(shot)camera=shot;else{kind='fallback';camera=copyCamera(live);}
  }else if(kind==='action'){camera.zoom=air||locking?9:13;}
  counts[kind]++;
  return {camera,kind,clip,marker,detail:planned.detail};
 },get counts(){return {...counts};}};
}
