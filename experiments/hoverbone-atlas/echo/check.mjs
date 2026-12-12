import {load} from './node.mjs';const dir=process.argv[2];
import {writeFileSync} from 'node:fs';
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {presetParams} from '../../caster/plant.mjs';
const boxes=rigFor(presetParams('rider002')).map(({parts})=>{
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(const {p} of parts.values())p.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)});
 return Array.from({length:8},(_,i)=>lo.map((x,j)=>i&(1<<j)?hi[j]:x))
});
const T=await load(20)
writeFileSync(dir+'/n',T.normals)
writeFileSync(dir+'/boxes',new Float32Array(boxes.flat(2)))
// Count blocked sightlines from each triangle centroid. Used for ranking and tinting contacts.
const {part:{positions:P,indices:I},scale,world}=T
const hidden=new Uint8Array(I.length/3)
for(let i=0;i<I.length;i+=3){
 const p=[0,1,2].map(k=>scale*(P[I[i]*3+k]+P[I[i+1]*3+k]+P[I[i+2]*3+k])/3)
 for(const s of [-1,1])for(let a=0;a<3;a++){
  const d=[0,0,0];d[a]=s
  const q=p.slice();q[a]+=s*.001
  if(world.ray(q,d,12))hidden[i/3]++
 }
}
writeFileSync(dir+'/occlusion',hidden)
