import {readFileSync} from 'node:fs';
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs';
import {presetParams} from '../../caster/plant.mjs';
const A=new Float32Array(readFileSync('work.bin').buffer),anchors=new Float32Array(readFileSync('work.anchors').buffer);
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
const info=JSON.parse(readFileSync('work.json'));
const clearance=info.minGap-2*radius;
console.log({radius,clearance,baryError});
if(!(A.length===1324800&&anchors.length===57600&&clearance>0&&baryError<1e-5))throw Error('failed')
