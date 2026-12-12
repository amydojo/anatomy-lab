import {scaledWorld,sha256,AXIS_MANIFEST_SHA} from '../territory.mjs';
import {vertexNormals} from '../terrain-intel.mjs';
export async function stage(read,scale=10){
 const root='assets/atlas/vhf/axis/v1/';
 const manifest=await read(root+'manifest.json');
 if(await sha256(manifest)!==AXIS_MANIFEST_SHA)throw Error('manifest');
 const entry=JSON.parse(new TextDecoder().decode(manifest)).structures.find(x=>x.id==='bonehub-vhf-vertebra_t12');
 const data=await read(root+entry.file);
 if(await sha256(data)!==entry.sha256)throw Error('mesh');
 const [part]=BodyVHF.parse(data,{structures:[{...entry,tissue:'Bone'}]},true,true);
 const o=part.min.map((x,k)=>(x+part.max[k])/2);
 for(let i=0;i<part.positions.length;i++)part.positions[i]-=o[i%3];
 for(const f of ['min','max'])part[f]=part[f].map((x,k)=>x-o[k]);
 const world=scaledWorld(BodyMarrow.collision([part],null,true),scale);
 return {part,world,scale,surface:BodyMarrowSurface,normals:vertexNormals(part)}
}
