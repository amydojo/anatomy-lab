import {load} from './node.mjs';const name='work'+(process.argv[2]||0);
import {readFileSync} from 'node:fs';
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {presetParams} from '../../caster/plant.mjs';
const A=new Float32Array(readFileSync(name+'.bin').buffer),anchors=new Float32Array(readFileSync(name+'.anchors').buffer);
const boxes=rigFor(presetParams('rider002')).map(({parts})=>{
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(const {p} of parts.values())p.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)});
 return Array.from({length:8},(_,i)=>lo.map((x,j)=>i&(1<<j)?hi[j]:x))
});
let radius=0,baryError=0;
for(let i=0;i<A.length;i+=184)boxes.forEach((box,j)=>{
 const m=A.subarray(i+24+j*16);
 for(const [x,y,z] of box)radius=Math.max(radius,Math.hypot(...[0,1,2].map(d=>m[d]*x+m[d+4]*y+m[d+8]*z+m[d+12]-A[i+d])))
});
for(let i=0;i<anchors.length;i+=4){
 if(!Number.isInteger(anchors[i])||anchors[i]<0)throw Error('triangle');
 baryError=Math.max(baryError,Math.abs(anchors[i+1]+anchors[i+2]+anchors[i+3]-1))
}
const info=JSON.parse(readFileSync(name+'.json'));
const clearance=info.minGap-2*radius;
console.log({radius,clearance,baryError});
if(!(A.length===info.seconds*60*6*184&&anchors.length===info.seconds*60*6*8&&clearance>0&&baryError<1e-5))throw Error('failed')
const T=await load(info.scale);
let lo=1,maxError=0;
for(let i=0;i<anchors.length;i+=4){
 const j=Math.floor(i/8)*184+12+(i%8?6:0);
 let dot=0;
 for(let k=0;k<3;k++){
 let n=0,x=0;
 for(let f=0;f<3;f++){
 const idx=T.part.indices[anchors[i]*3+f]*3+k;
 n+=T.normals[idx]*anchors[i+1+f];x+=T.part.positions[idx]*anchors[i+1+f]
 }
 dot+=n*A[j+3+k];maxError=Math.max(maxError,Math.abs(x*info.scale-A[j+k]))
 }
 lo=Math.min(lo,dot)
}
console.log({lo,maxError});
if(!(lo>0&&maxError<.0001))throw Error('anchor mismatch')
