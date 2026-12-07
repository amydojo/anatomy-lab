// OVERTURE 005: static, anatomy-relative studio installations. Presentation only.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const cache=new WeakMap();
const cranial=[
 [[.084894,-.479244,1.084367],[.177563,-.741558,.919431],.42,2.6],
 [[.008818,-.416253,1.044450],[.229331,-.267693,1.228580],.43,3.3],
 [[-.158600,-.115213,1.040397],[.338491,.158036,1.197354],.55,3.9],
 [[-.102312,.777509,.799483],[.441514,.363601,1.074679],.65,4.4]
];
export function createInstallation(T){
 const s=T.scale,lo=T.parts[0].min.map(v=>v*s),hi=T.parts[0].max.map(v=>v*s),span=sub(hi,lo),center=mul(add(lo,hi),.5);
 if(T.id==='cranium')return cranial.map(([p,q,r,power])=>({p:mul(p,s/3),q:mul(q,s/3),r:r*s/3,power}));
 const runway=T.id==='femur',axis=span[2]>=span[0]?2:0,side=axis===2?0:2;
 const fractions=runway?[.12,.37,.63,.88]:[.19,.42,.66,.85];
 return fractions.map((f,i)=>{
  const q=center.slice();q[axis]=lo[axis]+span[axis]*f;q[side]+=span[side]*(runway?0:(i%2===0?-.13:.13));
  const o=q.slice();o[1]=hi[1]+Math.max(.1,span[1]*.5);
  const hit=T.world.ray(o,[0,-1,0],span[1]+Math.max(.2,span[1]));
  if(hit)q.splice(0,3,...hit.point);else {
   let best=Infinity;for(const part of T.parts){const P=part.positions;for(let j=0;j<P.length;j+=3){const v=[P[j]*s,P[j+1]*s,P[j+2]*s],d=(v[axis]-q[axis])**2+(v[side]-q[side])**2+.12*(hi[1]-v[1])**2;if(d<best){best=d;o.splice(0,3,...v);}}}q.splice(0,3,...o);
  }
  const r=Math.max(.16,span[axis]*(runway?.19:.24));
  const p=q.slice();p[1]+=r*.88;p[side]+=r*(i%2===0?-.9:.9);p[axis]+=r*.22;
  return {p,q,r,power:[2.7,3.4,3.0,4.0][i]};
 });
}
export function installation(T){let x=cache.get(T);if(!x){x=createInstallation(T);cache.set(T,x);}return x;}
export function viewLighting(T,cam,board,mix=1){
 const lights=installation(T),B=cam.marrowBasis,origin=[cam.target.x,cam.target.y,cam.target.z],view=p=>{const d=sub(p,origin);return [dot(d,B.slice(0,3)),dot(d,B.slice(3,6)),dot(d,B.slice(6,9))];};
 const pos=[],target=[],power=[];
 for(const l of lights){pos.push(...view(l.p),l.r);target.push(...view(l.q),l.power);}
 const shadow=[board.gimbal,...board.decks.map(d=>d.pod)].map((p,i)=>[...view(p),i===0?.012:.018]).flat();
 const fixedKey=unit([-.55,.8,.65]);return {mix,pos,target,shadow,key:[dot(fixedKey,B.slice(0,3)),dot(fixedKey,B.slice(3,6)),dot(fixedKey,B.slice(6,9))]};
}
