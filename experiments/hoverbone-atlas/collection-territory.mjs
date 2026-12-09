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
// COLLECTION: one verified parent asset, all subsets derived at runtime.
const spec={file:'full-arch-007.glb',sha256:'d641e8e02009673bcccd1ac06c25d1db8bff6a6a35fa2b3d31f8d54ff4e54753',bytes:5400404,vertices:150008,triangles:299960};
const ordered=[37,36,35,34,33,32,31,41,42,43,44,45,46,47];
export const TERRITORIES={
 full:{id:'full',name:'FULL ARCH',feature:'14 TEETH',part:'arch007-registered-fourteen',blurb:'The complete lower dental arch.'},
 arch:{id:'arch',name:'LEFT DISTRICT',feature:'5 TEETH',part:'collection007-left-five',blurb:'Canine, premolars and molars.'},
 pair:{id:'pair',name:'MOLAR PARK',feature:'2 TEETH',part:'collection007-molar-pair',blurb:'The original transfer playground.'},
 ...Object.fromEntries(ordered.map(fdi=>{const t=full.find(t=>t.fdi===fdi),id='tooth-'+fdi;return [id,{id,name:t.name,feature:'D'+fdi,part:'collection007-'+fdi,blurb:'One isolated tooth. Same source geometry.'}]}))
};
export const PRESETS={MACRO:4,PARK:8,MONUMENT:16};
export const SOURCE={label:'Díaz, Ferro Sanchez & Campo · mandibular teeth · modified STL surfaces',license:'CC BY 4.0',doi:'10.17632/97c3pf8h2h.1'};
const R=[1,0,0,0,1,0,0,0,1],O=[0,0,0];
let parent=null,base=null;
export const evidence={asset:null,storage:null,spawns:[],trials:[]};
const DB='hoverbone-dentition-collection-v1',KEY=spec.sha256;
async function openDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('specimens');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Collection database blocked'));});}
async function cached(){const db=await openDB();try{return await new Promise((resolve,reject)=>{const q=db.transaction('specimens','readonly').objectStore('specimens').get(KEY);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}finally{db.close();}}
async function remember(b){const db=await openDB();try{await new Promise((resolve,reject)=>{const tx=db.transaction('specimens','readwrite');tx.objectStore('specimens').put(b,KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Collection write aborted'));});}finally{db.close();}}
export async function admitBytes(b){
 if(!(b instanceof ArrayBuffer)||b.byteLength!==spec.bytes||await sha256(b)!==spec.sha256)throw Error('Select the verified full-arch-007.glb (5.4 MB).');
 const dv=new DataView(b);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==b.byteLength)throw Error('GLB format');
 const jl=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,jl))),bin=28+jl;
 const p=j.accessors[1],i=j.accessors[0],pv=j.bufferViews[p.bufferView],iv=j.bufferViews[i.bufferView];
 if(p.count!==spec.vertices||i.count!==spec.triangles*3||p.componentType!==5126||i.componentType!==5125)throw Error('Specimen inventory mismatch');
 const pos=new Float32Array(p.count*3),idx=new Uint32Array(i.count);
 for(let k=0;k<pos.length;k++){const v=dv.getFloat32(bin+(pv.byteOffset||0)+(p.byteOffset||0)+4*k,true)*FOOTPRINT;if(!Number.isFinite(v))throw Error('Nonfinite coordinate');pos[k]=v;}
 for(let k=0;k<idx.length;k++){idx[k]=dv.getUint32(bin+(iv.byteOffset||0)+(i.byteOffset||0)+4*k,true);if(idx[k]>=p.count)throw Error('Invalid triangle');}
 parent={pos,idx};base=null;evidence.asset=spec.sha256;return 'full';
}
// Native collection: the exact approved GLB is stored in transport-sized base64
// segments. The source digest is checked by admitBytes before any mesh is used.
export async function bundledBytes(status,fetcher=fetch){
 const count=13,chunk=600000,output=new Uint8Array(spec.bytes);
 let done=0;
 for(let start=0;start<count;start+=4){
  const parts=await Promise.all(Array.from({length:Math.min(4,count-start)},(_,j)=>start+j).map(async i=>{
   const url=new URL('./assets/arch007/part-'+String(i).padStart(2,'0')+'.b64',import.meta.url);
   const q=await fetcher(url);
   if(!q.ok)throw Error('Collection segment '+(i+1)+' unavailable (HTTP '+q.status+')');
   const encoded=(await q.text()).replace(/\s/g,'');
   if(encoded.length!==(i===12?540:chunk)||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Invalid collection segment '+(i+1));
   const raw=atob(encoded),offset=i*450000;
   if(raw.length!==Math.min(450000,spec.bytes-offset))throw Error('Collection segment size mismatch');
   for(let k=0;k<raw.length;k++)output[offset+k]=raw.charCodeAt(k);
   status('LOADING TEETH · '+Math.round(++done/count*100)+'%');
  }));
 }
 return output.buffer;
}
export async function chooseAsset(status){
 status('LOADING COLLECTION');
 try{
  const b=await bundledBytes(status);
  status('VERIFYING ANATOMY');
  await admitBytes(b);evidence.storage='bundled';
  // Cache is optional; never gate a ride on IndexedDB or a persistent-storage grant.
  remember(b).catch(()=>{});return 'full';
 }catch(e){
  console.warn('Bundled collection unavailable',e);
  try{const b=await Promise.race([cached(),new Promise(resolve=>setTimeout(()=>resolve(null),1200))]);if(b){await admitBytes(b);evidence.storage='device';return 'full';}}catch{}
  const loader=document.getElementById('loader'),button=document.createElement('button');
  button.textContent='RETRY DOWNLOAD';button.style.cssText='padding:13px 22px;border:1px solid #9785b8;border-radius:10px;background:#221e31;color:#eee6fa;touch-action:manipulation;font:600 13px system-ui';
  button.onclick=()=>location.reload();loader.append(button);
  throw Error('Collection download failed. Check connection and retry. No import required.');
 }
}
export function geometryFor(id,source=parent){
 if(!source||!TERRITORIES[id])throw Error('Collection unavailable');
 const {pos,idx}=source;
 const selected=id==='full'?full:id==='arch'?all:id==='pair'?all.slice(3):full.filter(t=>'tooth-'+t.fdi===id);
 let positions=pos,indices=idx,teeth=selected;
 if(id!=='full'){
  const remap=new Map(),ps=[],is=[];let cursor=0;
  teeth=selected.map(t=>{
   for(let k=t.start*3;k<t.end*3;k++){
    const old=idx[k];let i=remap.get(old);
    if(i===undefined){i=ps.length/3;remap.set(old,i);ps.push(pos[old*3],pos[old*3+1],pos[old*3+2]);}
    is.push(i);
   }
   const count=t.end-t.start,out={...t,start:cursor,end:cursor+count};cursor+=count;return out;
  });
  positions=new Float32Array(ps);indices=new Uint32Array(is);
 }
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let k=0;k<positions.length;k++){min[k%3]=Math.min(min[k%3],positions[k]);max[k%3]=Math.max(max[k%3],positions[k]);}
 return {positions,indices,teeth,min,max};
}
export async function loadTerritory(id,{Marrow,MarrowSurface,onProgress=()=>{}}){
 if(base?.id===id)return base;
 const def=TERRITORIES[id],{positions:pos,indices:idx,teeth,min,max}=geometryFor(id);
 const part={id:def.part,name:def.name,category:'Bone',color:[.87,.81,.70],positions:pos,indices:idx,min,max};
 const packed=new Uint8Array(pos.byteLength+idx.byteLength);packed.set(new Uint8Array(pos.buffer));packed.set(new Uint8Array(idx.buffer),pos.byteLength);
 onProgress('Building exact specimen contact');
 const world=Marrow.collision([part],null,true),index=triangleIndex([part]);
 base={id,def,parts:[part],canonical:[part],base:world,index,digests:{[def.part]:await sha256(packed.buffer)},assets:{file:spec.file,sha256:spec.sha256,toothRanges:teeth.map(({fdi,start,end})=>({fdi,start,end}))},surface:MarrowSurface,source:SOURCE,unitConversion:{auPerNormalizedReferenceWidth:FOOTPRINT,plantMetresPerAu:1/.085},transform:makeTransform(R,O),triangles:idx.length/3,teeth};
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
