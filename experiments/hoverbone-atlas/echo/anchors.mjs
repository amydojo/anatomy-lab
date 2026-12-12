// Local AABB bins. Resolve each measured contact to an actual surface triangle.
import {sub,dot} from './conductor.mjs'
export function indexFor(T){
 const I=T.part.indices,P=T.part.positions,grid=new Map()
 const bin=x=>Math.floor(x*10),key=(x,y,z)=>(x*128+y)*128+z,eps=.00004
 for(let j=0;j<I.length;j+=3){
  const [a,b,c]=[0,1,2].map(i=>[0,1,2].map(k=>P[I[j+i]*3+k]*T.scale))
  const u=sub(b,a),v=sub(c,a),uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),d=uu*vv-uv*uv
  if(d<1e-19)continue
  const t={tri:j/3,a,u,v,uu,uv,vv,d}
  const l=a.map((x,k)=>bin(Math.min(x,b[k],c[k])-eps)),h=a.map((x,k)=>bin(Math.max(x,b[k],c[k])+eps))
  for(let x=l[0];x<=h[0];x++)for(let y=l[1];y<=h[1];y++)for(let z=l[2];z<=h[2];z++){
   let k=key(x,y,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)
  }
 }
 return p=>{
  let best=null,e=eps*eps
  for(const {tri,a,u,v,uu,uv,vv,d} of grid.get(key(...p.map(bin)))||[]){
   const w=sub(p,a),wu=dot(w,u),wv=dot(w,v),s=(wu*vv-wv*uv)/d,t=(wv*uu-wu*uv)/d
   if(Math.min(s,t,1-s-t)<-1e-6)continue
   const err=w.reduce((sum,x,k)=>sum+(x-u[k]*s-v[k]*t)**2,0)
   if(err<e){best=[tri,1-s-t,s,t];e=err}
  }
  return best
 }
}
