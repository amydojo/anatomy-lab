#!/usr/bin/env node
// ARCH 006: source-coordinate preflight, not a runtime terrain admission.
// node scripts/arch006-preflight.mjs SOURCE_DIR OUTPUT.json
// Requires original D33–D37 binary STL exports from DOI 10.17632/97c3pf8h2h.1.
// Never recenter, scale, rotate or repair individual teeth independently.
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {join, basename} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
export const FDI=[33,34,35,36,37];
export function decodeSTL(bytes){
  if(bytes.length<84)throw Error('Incomplete STL');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=view.getUint32(80,true);
  if(n<1||84+50*n!==bytes.length)throw Error('Expected exact binary STL; ASCII or other format requires explicit conversion');
  const vertices=[],indices=[],lookup=new Map(),edges=new Map(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  let degenerate=0;
  for(let t=0;t<n;t++){
    const tri=[];
    for(let j=0;j<3;j++){
      const p=[0,1,2].map(k=>view.getFloat32(84+50*t+12+12*j+4*k,true));
      if(!p.every(Number.isFinite))throw Error('Nonfinite vertex');
      const key=p.join(',');let idx=lookup.get(key);
      if(idx===undefined){idx=vertices.length;lookup.set(key,idx);vertices.push(p);p.forEach((v,k)=>{min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);});}
      tri.push(idx);
    }
    const [a,b,c]=tri.map(i=>vertices[i]),u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);
    if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])===0)degenerate++;
    indices.push(...tri);
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3],key=a<b?a+','+b:b+','+a;
      const edge=edges.get(key)||{count:0,direction:0};edge.count++;edge.direction+=a<b?1:-1;edges.set(key,edge);
    }
  }
  let boundary=0,nonmanifold=0,winding=0;
  for(const e of edges.values()){if(e.count===1)boundary++;if(e.count>2)nonmanifold++;if(e.count===2&&e.direction!==0)winding++;}
  return {triangles:n,vertices:vertices.length,min,max,boundary,nonmanifold,winding,degenerate};
}
export function aabbDistance(a,b){
  return Math.hypot(...a.min.map((v,k)=>Math.max(0,v-b.max[k],b.min[k]-a.max[k])));
}
async function walk(dir){
  const out=[];
  for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(e.isFile())out.push(p);}
  return out;
}
export async function preflight(dir){
  const files=await walk(dir),teeth=[];let triangleStart=0;
  for(const fdi of FDI){
    const matches=files.filter(p=>new RegExp('^D'+fdi+'(?:[^0-9].*)?\\.stl$','i').test(basename(p)));
    if(matches.length!==1)throw Error('FDI '+fdi+': expected one original STL, found '+matches.length);
    const bytes=await readFile(matches[0]),mesh=decodeSTL(bytes);
    teeth.push({fdi,filename:basename(matches[0]),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),triangleStart,triangleEndExclusive:triangleStart+mesh.triangles,...mesh});
    triangleStart+=mesh.triangles;
  }
  const pairs=teeth.slice(1).map((b,i)=>({a:teeth[i].fdi,b:b.fdi,aabbDistanceSourceUnits:aabbDistance(teeth[i],b),note:'Bounding-box lower bound only; not anatomical gap width or transfer clearance'}));
  return {status:'REVIEW_REQUIRED',source:'Díaz, Ferro Sánchez & Campo (2024), DOI 10.17632/97c3pf8h2h.1',license:'CC BY 4.0',sourceUnits:'unverified',frame:'original shared source coordinates; no transformations applied',teeth,pairs,triangles:triangleStart,notes:['Inspect original alignment and occlusal axis visually before applying one shared transform.','Triangle ranges describe original file concatenation only; recompute ranges and hashes after any optimization.','Zero edge defects do not prove absence of self-intersections.','No mesh has been admitted for collision or traversal.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('Usage: node scripts/arch006-preflight.mjs SOURCE_DIR OUTPUT.json');
  await writeFile(process.argv[3],JSON.stringify(await preflight(process.argv[2]),null,2)+'\n',{flag:'wx'});
}
