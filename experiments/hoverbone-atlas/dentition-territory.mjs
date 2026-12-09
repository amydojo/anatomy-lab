// FIRST CONTACT: local, hash-bound, render/contact-identical experimental terrain.
import { makeTransform, triangleIndex, sha256, at } from './territory.mjs';
import { validateSpawn, FOOTPRINT } from './terrain-intel.mjs';
import { createRider, STEP } from '../reincarnation/rider.mjs';
export const HASH='3b263bd301a568a0b4a6a7d2ce0d201ef1fe7129324dc5ce7f4761713a1d1f38';
export const PART='fdi-26-exterior-150k';
export const TERRITORIES={molar:{id:'molar',name:'MOLAR 026',feature:'FIRST CONTACT',part:PART,blurb:'Matched reconstructed exterior. Experimental, not the original scan surface.'}};
export const PRESETS={MACRO:4,PARK:8,MONUMENT:16};
export const SOURCE={label:'Melbourne Dental School · FDI 26 · modified closed exterior',license:'CC BY 4.0',doi:null};
const R=[1,0,0,0,1,0,0,0,1], O=[0,0,0];
let bytes=null,base=null;
export const evidence={asset:null,spawns:[],trials:[]};
export async function admitBytes(b){
 if(b.byteLength!==2700996||await sha256(b)!==HASH)throw Error('Choose the exact DENTITION 002 150K GLB; file fingerprint does not match.');
 bytes=b;evidence.asset=HASH;
}
export function chooseAsset(status){
 return new Promise(resolve=>{
 const loader=document.getElementById('loader');const panel=document.createElement('div');
 panel.style.cssText='display:grid;gap:12px;width:min(85vw,360px);text-align:center;color:#efe7d7;touch-action:auto;font:14px system-ui';
 const copy=document.createElement('p');copy.textContent='SPECIMEN 026 · Select the supplied 150K GLB from Files. The scan stays on your device.';
 const input=document.createElement('input');input.type='file';input.accept='.glb,application/octet-stream,model/gltf-binary';input.style.cssText='max-width:100%;font-size:14px;touch-action:auto';
 panel.append(copy,input);loader.append(panel);status('FIRST CONTACT · SPECIMEN REQUIRED');
 input.onchange=async()=>{try{if(!input.files?.[0])return;input.disabled=true;await admitBytes(await input.files[0].arrayBuffer());panel.remove();resolve();}catch(e){status(e.message);input.disabled=false;input.value='';}};
 });
}
export async function loadTerritory(id,{Marrow,MarrowSurface,onProgress=()=>{}}){
 if(id!=='molar'||!bytes)throw Error('No admitted specimen');
 if(base)return base;
 const dv=new DataView(bytes);if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2)throw Error('GLB format');
 const jl=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jl))),bin=28+jl;
 const pos=new Float32Array(75002*3),idx=new Uint32Array(450000);
 const p=j.accessors[1],i=j.accessors[0],pv=j.bufferViews[p.bufferView],iv=j.bufferViews[i.bufferView];
 if(p.count!==75002||i.count!==450000||p.componentType!==5126||i.componentType!==5125)throw Error('Specimen inventory mismatch');
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let k=0;k<pos.length;k++){const v=dv.getFloat32(bin+(pv.byteOffset||0)+(p.byteOffset||0)+4*k,true)*FOOTPRINT;if(!Number.isFinite(v))throw Error('Nonfinite coordinate');pos[k]=v;min[k%3]=Math.min(min[k%3],v);max[k%3]=Math.max(max[k%3],v);}
 for(let k=0;k<idx.length;k++){idx[k]=dv.getUint32(bin+(iv.byteOffset||0)+(i.byteOffset||0)+4*k,true);if(idx[k]>=p.count)throw Error('Invalid triangle');}
 const part={id:PART,name:'Molar 026',category:'Bone',color:[.87,.81,.70],positions:pos,indices:idx,min,max};
 const packed=new Uint8Array(pos.byteLength+idx.byteLength);packed.set(new Uint8Array(pos.buffer));packed.set(new Uint8Array(idx.buffer),pos.byteLength);
 onProgress('Building exact specimen contact');
 const world=Marrow.collision([part],null,true),index=triangleIndex([part]);
 base={id,def:TERRITORIES[id],parts:[part],canonical:[part],base:world,index,digests:{[PART]:await sha256(packed.buffer)},assets:{file:'qualified-geometry-150000.glb',sha256:HASH},surface:MarrowSurface,source:SOURCE,unitConversion:{auPerNormalizedCrownWidth:FOOTPRINT,plantMetresPerAu:1/.085},transform:makeTransform(R,O),triangles:150000};
 return base;
}
const seeds=[[-.14667,.35385],[.18333,-.24769],[-.25667,.35385],[-.14667,.31846],[.18333,-.21231],[-.18333,.31846],[-.22,.31846],[-.18333,.28308],[-.18333,.24769],[-.36667,.21231],[-.33,-.17692],[-.29333,-.17692]];
function forward(n,angle){const d=[Math.cos(angle),0,Math.sin(angle)],a=d.reduce((s,v,k)=>s+v*n[k],0),v=d.map((x,k)=>x-a*n[k]),l=Math.hypot(...v);return l>1e-6?v.map(x=>x/l):null;}
export function namedSpawns(T,sv){
 const points=seeds.map(([x,z])=>[x*FOOTPRINT*T.scale,z*FOOTPRINT*T.scale]);
 for(const s of sv?.samples||[])if(s.rideable&&s.normal[1]>.5&&s.point[1]>.218*FOOTPRINT*T.scale)points.push([s.point[0],s.point[2]]);
 const found=[];evidence.spawns=[];
 for(const [x,z] of points){
 const h=T.world.ray([x,2*FOOTPRINT*T.scale,z],[0,-1,0],4*FOOTPRINT*T.scale);if(!h||h.normal[1]<.45)continue;
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
 const f=forward(h.normal,a);if(!f)continue;
 const spawn={id:PART,point:h.point,normal:h.normal,forward:f,name:'CROWN '+(found.length+1)};
 const check=validateSpawn(T,spawn);evidence.spawns.push({scale:T.scale,point:h.point,heading:a,...check});
 if(check.ok){found.push({name:spawn.name,spawn});break;}
 }
 if(found.length>=3)break;
 }
 return found;
}
export function trial(T,spawn){
 const r=createRider({world:T.world,surface:T.surface,spawn});const start=r.board().gimbal.slice();let unsupported=0,maxIntrusion=0;
 for(let k=0;k<240;k++){const p=Math.floor(k/60)%2?-.35:.35;r.step([{engaged:true,u:p},{engaged:true,u:-p}],STEP);if(!r.regions().every(x=>x.supported))unsupported++;maxIntrusion=Math.max(maxIntrusion,r.intrusion());}
 const end=r.board().gimbal,result={scale:T.scale,spawn:spawn.name,ticks:240,displacement:Math.hypot(...end.map((v,i)=>v-start[i])),unsupported,maxIntrusion,stats:{...r.stats}};
 evidence.trials.push(result);return result;
}
export {at};
