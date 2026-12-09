// ARCH 006: registered disconnected anatomical surfaces, one stable anchor inventory.
import {makeTransform,triangleIndex,sha256,at} from './territory.mjs';
import {validateSpawn,probe,FOOTPRINT} from './terrain-intel.mjs';
import {createRider,STEP} from '../reincarnation/rider.mjs';
const all=[
 {fdi:33,name:'CANINE',start:0,end:15824,bounds:[[-.972,-1.138,.6235],[-.3344,.541,2.0977]]},
 {fdi:34,name:'PREMOLAR 1',start:15824,end:31056,bounds:[[-.6462,-1.0051,.431],[.0276,.6833,1.5622]]},
 {fdi:35,name:'PREMOLAR 2',start:31056,end:44672,bounds:[[-.4007,-1.0224,-.0292],[.345,.7681,.9792]]},
 {fdi:36,name:'MOLAR 1',start:44672,end:74872,bounds:[[-.3128,-.6981,-1.1159],[.6844,1.0433,.3356]]},
 {fdi:37,name:'MOLAR 2',start:74872,end:102576,bounds:[[.0191,-.6602,-2.0973],[.9724,1.1371,-.7519]]}
];
const full=[...all,...[{"fdi":31,"start":102576,"end":113336,"name":"CENTRAL INCISOR","bounds":[[-1.770404,-0.916417,1.166461],[-1.322795,0.27861,2.460398]]},{"fdi":32,"start":113336,"end":126688,"name":"LATERAL INCISOR","bounds":[[-1.374822,-1.04172,0.924211],[-0.789731,0.376579,2.349942]]},{"fdi":41,"start":126688,"end":141240,"name":"CENTRAL INCISOR","bounds":[[-2.271533,-0.978283,1.14619],[-1.778565,0.305149,2.470458]]},{"fdi":42,"start":141240,"end":161184,"name":"LATERAL INCISOR","bounds":[[-2.783408,-1.052384,0.832157],[-2.173312,0.405179,2.304896]]},{"fdi":43,"start":161184,"end":181064,"name":"CANINE","bounds":[[-3.228451,-1.249957,0.578244],[-2.510877,0.501803,1.962004]]},{"fdi":44,"start":181064,"end":210168,"name":"PREMOLAR 1","bounds":[[-3.682426,-1.154862,0.28423],[-2.84871,0.560904,1.519682]]},{"fdi":45,"start":210168,"end":232776,"name":"PREMOLAR 2","bounds":[[-3.866055,-1.013529,-0.109825],[-3.105528,0.740003,0.967704]]},{"fdi":46,"start":232776,"end":278600,"name":"MOLAR 1","bounds":[[-4.138859,-0.815159,-1.167605],[-3.123602,0.979956,0.341138]]},{"fdi":47,"start":278600,"end":299960,"name":"MOLAR 2","bounds":[[-4.238752,-0.660379,-2.096305],[-3.284703,1.136983,-0.753254]]}]];
const specs={
 full:{file:'full-arch-007.glb',sha256:'d641e8e02009673bcccd1ac06c25d1db8bff6a6a35fa2b3d31f8d54ff4e54753',bytes:5400404,vertices:150008,triangles:299960,teeth:full},
 arch:{file:'arch-006.glb',sha256:'f9dda59b53136ce4c6414f3497997353e6a428f6d7d6ce3033805a62e2d805a1',bytes:1847272,vertices:51298,triangles:102576,teeth:all},
 pair:{file:'adjacency-005.glb',sha256:'97200c2a0b94c0228bc641f8b50e670ebc4c88b6e64cff983f104723df3474ab',bytes:1043104,vertices:28956,triangles:57904,teeth:all.slice(3).map(x=>({...x,start:x.start-44672,end:x.end-44672}))}
};
export const TERRITORIES={
 full:{id:'full',name:'FULL ARCH',feature:'14 TEETH',part:'arch007-registered-fourteen',blurb:'Complete mandibular dental district. Source alignment preserved; right-side contacts experimental.'},
 arch:{id:'arch',name:'ARCH',feature:'D33–37',part:'arch006-registered-five',blurb:'Five distinct, registered teeth. Original alignment; no bridges.'},
 pair:{id:'pair',name:'ADJACENCY',feature:'D36–37',part:'arch006-registered-pair',blurb:'Two distinct molars in original alignment.'}
};
export const PRESETS={MACRO:4,PARK:8,MONUMENT:16};
export const SOURCE={label:'Díaz, Ferro Sanchez & Campo · mandibular teeth · modified STL surfaces',license:'CC BY 4.0',doi:'10.17632/97c3pf8h2h.1'};
const R=[1,0,0,0,1,0,0,0,1],O=[0,0,0];
let bytes=null,selected=null,base=null;
export const evidence={asset:null,spawns:[],trials:[]};
export async function admitBytes(b){
 const hash=await sha256(b);const match=Object.entries(specs).find(([id,s])=>s.bytes===b.byteLength&&s.sha256===hash);
 if(!match)throw Error('Select full-arch-007.glb, adjacency-005.glb or arch-006.glb. Fingerprint mismatch.');
 selected=match[0];bytes=b;base=null;evidence.asset=hash;return selected;
}
export function chooseAsset(status){
 return new Promise(resolve=>{
 const loader=document.getElementById('loader'),panel=document.createElement('div');
 panel.style.cssText='display:grid;gap:12px;width:min(85vw,360px);text-align:center;color:#efe7d7;touch-action:auto;font:14px system-ui';
 const copy=document.createElement('p');copy.textContent='Select FULL ARCH, five-tooth ARCH or two-molar ADJACENCY from Files. Geometry stays on this device.';
 const input=document.createElement('input');input.type='file';input.accept='.glb,application/octet-stream,model/gltf-binary';input.style.cssText='max-width:100%;font-size:14px;touch-action:auto';
 panel.append(copy,input);loader.append(panel);status('FULL ARCH 007 · SELECT SPECIMEN');
 input.onchange=async()=>{try{if(!input.files?.[0])return;input.disabled=true;const id=await admitBytes(await input.files[0].arrayBuffer());panel.remove();resolve(id);}catch(e){status(e.message);input.disabled=false;input.value='';}};
 });
}
export async function loadTerritory(id,{Marrow,MarrowSurface,onProgress=()=>{}}){
 if(id!==selected||!bytes)throw Error('This specimen is not loaded. Reload to select the other assembly.');
 if(base)return base;
 const s=specs[id],def=TERRITORIES[id],dv=new DataView(bytes);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.byteLength)throw Error('GLB format');
 const jl=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jl))),bin=28+jl;
 const p=j.accessors[1],i=j.accessors[0],pv=j.bufferViews[p.bufferView],iv=j.bufferViews[i.bufferView];
 if(p.count!==s.vertices||i.count!==s.triangles*3||p.componentType!==5126||i.componentType!==5125)throw Error('Specimen inventory mismatch');
 const pos=new Float32Array(p.count*3),idx=new Uint32Array(i.count),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let k=0;k<pos.length;k++){const v=dv.getFloat32(bin+(pv.byteOffset||0)+(p.byteOffset||0)+4*k,true)*FOOTPRINT;if(!Number.isFinite(v))throw Error('Nonfinite coordinate');pos[k]=v;min[k%3]=Math.min(min[k%3],v);max[k%3]=Math.max(max[k%3],v);}
 for(let k=0;k<idx.length;k++){idx[k]=dv.getUint32(bin+(iv.byteOffset||0)+(i.byteOffset||0)+4*k,true);if(idx[k]>=p.count)throw Error('Invalid triangle');}
 // One stable triangle address space. The five surfaces remain disconnected: no shared
 // vertices, no artificial triangles. Tooth identity is recoverable from triangle ranges.
 const part={id:def.part,name:def.name,category:'Bone',color:[.87,.81,.70],positions:pos,indices:idx,min,max};
 const packed=new Uint8Array(pos.byteLength+idx.byteLength);packed.set(new Uint8Array(pos.buffer));packed.set(new Uint8Array(idx.buffer),pos.byteLength);
 onProgress('Building exact multi-surface contact');
 const world=Marrow.collision([part],null,true),index=triangleIndex([part]);
 base={id,def,parts:[part],canonical:[part],base:world,index,digests:{[def.part]:await sha256(packed.buffer)},assets:{file:s.file,sha256:s.sha256,toothRanges:s.teeth.map(({fdi,start,end})=>({fdi,start,end}))},surface:MarrowSurface,source:SOURCE,unitConversion:{auPerNormalizedReferenceWidth:FOOTPRINT,plantMetresPerAu:1/.085},transform:makeTransform(R,O),triangles:s.triangles,teeth:s.teeth};
 return base;
}
function toothAt(T,p){
 const hit=T.index.locate(T.def.part,p.map(x=>x/T.scale),4e-6);
 return hit?T.teeth.find(t=>hit.tri>=t.start&&hit.tri<t.end)?.fdi??null:null;
}
function forward(n,angle){const d=[Math.cos(angle),0,Math.sin(angle)],a=d.reduce((s,v,k)=>s+v*n[k],0),v=d.map((x,k)=>x-a*n[k]),l=Math.hypot(...v);return l>1e-6?v.map(x=>x/l):null;}
export function namedSpawns(T){
 const found=[],s=FOOTPRINT*T.scale;evidence.spawns=[];
 for(const t of [...T.teeth].sort((a,b)=>[36,37,35,34,33,32,31,41,42,43,44,45,46,47].indexOf(a.fdi)-[36,37,35,34,33,32,31,41,42,43,44,45,46,47].indexOf(b.fdi))){
  const [lo,hi]=t.bounds,candidates=[];
  for(let i=1;i<8;i++)for(let j=1;j<8;j++){
   const x=(lo[0]+(hi[0]-lo[0])*i/8)*s,z=(lo[2]+(hi[2]-lo[2])*j/8)*s;
   const h=T.world.ray([x,2*s,z],[0,-1,0],4*s);
   if(!h||h.normal[1]<.45||h.point[1]<(hi[1]-.45)*s||toothAt(T,h.point)!==t.fdi)continue;
   const p=probe(T.world,h,FOOTPRINT/2,8);
   if(p.support<.94||p.maxTurnDeg>=55||p.clearance<=.03)continue;
   candidates.push({h,p});
  }
  candidates.sort((a,b)=>a.p.maxTurnDeg-b.p.maxTurnDeg);
  let accepted=false;
  for(const {h} of candidates.slice(0,16)){
   for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI]){
    const f=forward(h.normal,a);if(!f)continue;
    const spawn={id:T.def.part,point:h.point,normal:h.normal,forward:f,name:t.name+' / '+t.fdi};
    const check=validateSpawn(T,spawn);evidence.spawns.push({scale:T.scale,fdi:t.fdi,point:h.point,heading:a,...check});
    if(check.ok){found.push({name:spawn.name,spawn});accepted=true;break;}
   }
   if(accepted)break;
  }
 }
 return found;
}
export function trial(T,spawn){
 const r=createRider({world:T.world,surface:T.surface,spawn});const start=r.board().gimbal.slice();let unsupported=0,maxIntrusion=0,last=null,changes=0;const teeth=[];
 for(let k=0;k<240;k++){
  const p=Math.floor(k/60)%2?-.35:.35;r.step([{engaged:true,u:p},{engaged:true,u:-p}],STEP);
  if(!r.regions().every(x=>x.supported))unsupported++;maxIntrusion=Math.max(maxIntrusion,r.intrusion());
  if(k%12===0){const g=r.regions()[0];const fdi=g?.supported?toothAt(T,g.point):null;if(fdi!==null&&fdi!==last){if(last!==null)changes++;last=fdi;teeth.push(fdi);}}
 }
 const end=r.board().gimbal,result={scale:T.scale,spawn:spawn.name,ticks:240,displacement:Math.hypot(...end.map((v,i)=>v-start[i])),unsupported,maxIntrusion,sampledToothChanges:changes,sampledTeeth:teeth,stats:{...r.stats}};
 evidence.trials.push(result);return result;
}
export {at};
