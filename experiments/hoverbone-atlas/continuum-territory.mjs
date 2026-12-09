// CONTINUUM 001 — source-space thoracic pilot. Never individually recenter bones.
import {AXIS_MANIFEST_SHA,sha256,makeTransform,scaledWorld,triangleIndex,SOURCES} from './territory.mjs';
import {survey,validateSpawn} from './terrain-intel.mjs';
const ROOT='/assets/atlas/vhf/axis/v1/';
export const UNITY_ROOT='/assets/atlas/vhf/unity/v1/';
export const UNITY_MANIFEST_SHA='e8c22674b3f29c3db3671632cb4ba0ccfcf7168a319dc9f77fb3c3773f09273f';
const P='bonehub-vhf-';
export const PILOT_IDS=[4,5,6].flatMap(n=>[P+'vertebra_t'+n,P+'rib_'+n+'_left',P+'rib_'+n+'_right']);
export const THORAX_IDS=[...Array.from({length:12},(_,i)=>P+'vertebra_t'+(i+1)),...['left','right'].flatMap(side=>Array.from({length:12},(_,i)=>P+'rib_'+(i+1)+'_'+side)),P+'sternum'];
// Preserve the actual specimen's sixth lumbar-labelled mesh. No relabelling or
// invented segmentation: the manifest has not been anatomically re-qualified.
export const COLUMN_IDS=[...Array.from({length:7},(_,i)=>P+'vertebra_c'+(i+1)),...Array.from({length:12},(_,i)=>P+'vertebra_t'+(i+1)),...Array.from({length:6},(_,i)=>P+'vertebra_l'+(i+1)),P+'sacrum'];
export const AXIS_IDS=[...THORAX_IDS,...COLUMN_IDS.filter(id=>!THORAX_IDS.includes(id))];
export const BASIN_IDS=[...AXIS_IDS,P+'hip_left',P+'hip_right'];
export const PELVIS_IDS=[P+'sacrum',P+'hip_left',P+'hip_right'];
export const SHOULDER_IDS=[P+'clavicle_left',P+'clavicle_right',P+'scapula_left',P+'scapula_right'];
export const GATE_IDS=[...BASIN_IDS,...SHOULDER_IDS];
export const FEMUR_IDS=[P+'femur_left',P+'femur_right'];
export const FEMUR_GATE_IDS=[...GATE_IDS,...FEMUR_IDS];
export const LEG_PARK_IDS=[...PELVIS_IDS,...FEMUR_IDS];
// Cranial/maxilla is one source mesh, not a collection of independently registered cranial bones.
export const CRANIAL_IDS=[P+'skull_cranial_maxilla',P+'skull_mandible'];
export const CRANIAL_GATE_IDS=[...FEMUR_GATE_IDS,...CRANIAL_IDS];
export const CRANIAL_PARK_IDS=[...CRANIAL_IDS,...[1,2,3].map(n=>P+'vertebra_c'+n)];
export const ARM_IDS=['left','right'].flatMap(side=>['humerus','radius','ulna'].map(n=>P+n+'_'+side));
export const ARM_GATE_IDS=[...CRANIAL_GATE_IDS,...ARM_IDS];
// Shoulder girdle, sternum, T1 and bilateral arms; lightweight joint-context park.
export const ARM_PARK_IDS=[...ARM_IDS,...SHOULDER_IDS,P+'sternum',P+'vertebra_t1'];
export const LOWER_LEG_IDS=['left','right'].flatMap(side=>['tibia','fibula','patella'].map(n=>P+n+'_'+side));
export const LEG_GATE_IDS=[...ARM_GATE_IDS,...LOWER_LEG_IDS];
// Preserve both femurs for knee context without loading the pelvis or upper world.
export const KNEE_PARK_IDS=[...FEMUR_IDS,...LOWER_LEG_IDS];
// The source groups phalanges by digit: 18 source meshes per hand, not 27 separate bones.
const HAND_NAMES=['capitate','hamate','lunate','pisiform','scaphoid','trapezium','trapezoid','triquetrum',...Array.from({length:5},(_,i)=>'metacarpal_'+(i+1)),...Array.from({length:5},(_,i)=>'phalange_hand_'+(i+1))];
export const HAND_IDS=['left','right'].flatMap(side=>HAND_NAMES.map(n=>P+n+'_'+side));
export const HAND_GATE_IDS=[...LEG_GATE_IDS,...HAND_IDS];
export const HAND_PARK_IDS=[...HAND_IDS,...ARM_IDS.filter(id=>/radius_|ulna_/.test(id))];
// Bound initial spawn surveying; every loaded structure remains a transfer candidate.
export const HAND_ENTRY_IDS=['left','right'].flatMap(side=>['radius','ulna','scaphoid','capitate','hamate','metacarpal_1','metacarpal_3','metacarpal_5','phalange_hand_3'].map(n=>P+n+'_'+side));
// Foot phalanges are grouped by digit in the original specimen inventory.
const FOOT_NAMES=['calcaneus','talus','navicular','cuboid','medial_cuneiform','intermediate_cuneiform','lateral_cuneiform',...Array.from({length:5},(_,i)=>'metatarsal_'+(i+1)),...Array.from({length:5},(_,i)=>'phalange_foot_'+(i+1))];
export const FOOT_IDS=['left','right'].flatMap(side=>FOOT_NAMES.map(n=>P+n+'_'+side));
export const FOOT_GATE_IDS=[...HAND_GATE_IDS,...FOOT_IDS];
export const FOOT_PARK_IDS=[...FOOT_IDS,...LOWER_LEG_IDS.filter(id=>/tibia_|fibula_/.test(id))];
// Representative ankle, heel, arch and digit entry points; full contact inventory retained.
export const FOOT_ENTRY_IDS=['left','right'].flatMap(side=>['tibia','fibula','talus','calcaneus','navicular','cuboid','metatarsal_1','metatarsal_3','metatarsal_5','phalange_foot_3'].map(n=>P+n+'_'+side));
// Upper rib and spinal context preserves real spatial relationships to the girdle.
export const SHOULDER_PARK_IDS=[...SHOULDER_IDS,P+'sternum',P+'vertebra_c7',...[1,2,3,4,5,6].flatMap(n=>[P+'vertebra_t'+n,P+'rib_'+n+'_left',P+'rib_'+n+'_right'])];
const I=[1,0,0,0,1,0,0,0,1];
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=v=>{const l=Math.hypot(...v);return l>1e-8?v.map(x=>x/l):null;};
export function inventory(manifest,ids=PILOT_IDS){
 if(!['body-live-axis-source-1','body-live-unity-source-1'].includes(manifest.schema)||!Array.isArray(manifest.structures))throw Error('Unexpected source manifest');
 if(!ids.length||new Set(ids).size!==ids.length)throw Error('Invalid inventory');
 return ids.map(id=>{
  const matches=manifest.structures.filter(s=>s.id===id),s=matches[0];
  if(matches.length!==1||!finite3(s.min)||!finite3(s.max)||s.min.some((x,i)=>x>s.max[i])||!Number.isInteger(s.triangles)||s.triangles<1||!Number.isInteger(s.bytes)||s.bytes<1||!/^([a-f0-9]{64})$/.test(s.sha256)||!/^[-a-z0-9_]+\.glb$/.test(s.file))throw Error('Invalid source entry '+id);
  return s;
 });
}
// Source admission: keep AXIS provenance exactly intact for legacy territories.
export function expandedInventory(axis,unity,ids){
 if(axis.schema!=='body-live-axis-source-1'||unity.schema!=='body-live-unity-source-1'||unity.source!==axis.source||unity.revision!==axis.revision||unity.subject!=='02_Female'||unity.license!==axis.license||unity.registration!=='Denver fusion blocked')throw Error('Expanded specimen mismatch');
 const original=inventory(axis,axis.structures.map(s=>s.id)),all=inventory(unity,unity.structures.map(s=>s.id)),map=new Map(original.map(s=>[s.id,s]));
 if(original.length!==61||all.length!==143||all.filter(s=>s.reused===true).length!==61)throw Error('Expanded inventory counts');
 for(const s of all){
  const a=map.get(s.id);
  if(a){if(s.reused!==true||['file','sha256','source_sha256','bytes','triangles','min','max'].some(k=>JSON.stringify(a[k])!==JSON.stringify(s[k])))throw Error('Reused source mismatch '+s.id);}
  else if(s.reused!==false||typeof s.source_url!=='string'||!s.source_url.includes('/CT/Mesh/02_Female/'))throw Error('Expanded asset origin '+s.id);
 }
 if(original.some(s=>!all.some(x=>x.id===s.id)))throw Error('Missing AXIS entry');
 return inventory(unity,ids).map(s=>({...s,root:s.reused?ROOT:UNITY_ROOT}));
}
// Same source decoder conversion as BodyVHF.parse(..., true, true).
export function sourceBox(s){return {id:s.id,min:[(240-s.max[0])*.005,(s.min[2]-1000)*.005,(s.min[1]-235)*.005],max:[(240-s.min[0])*.005,(s.max[2]-1000)*.005,(s.max[1]-235)*.005]};}
export function bounds(parts){return {min:[0,1,2].map(i=>Math.min(...parts.map(p=>p.min[i]))),max:[0,1,2].map(i=>Math.max(...parts.map(p=>p.max[i])))};}
export function boxGap(a,b){return Math.hypot(...a.min.map((v,i)=>Math.max(0,v-b.max[i],b.min[i]-a.max[i])));}
export function candidateBones(T,from,point,reach){
 if(!finite3(point)||!Number.isFinite(reach)||reach<=0||!T.parts.some(p=>p.id===from))return [];
 const q={min:point,max:point};
 return T.parts.filter(p=>p.id!==from).map(p=>({id:p.id,lowerBound:boxGap(q,{min:p.min.map(v=>v*T.scale),max:p.max.map(v=>v*T.scale)})})).filter(x=>x.lowerBound<=reach).sort((a,b)=>a.lowerBound-b.lowerBound||a.id.localeCompare(b.id));
}
// One origin for the entire specimen. Part IDs remain source IDs.
export function layout(parts){
 if(!parts.length||new Set(parts.map(p=>p.id)).size!==parts.length)throw Error('Invalid decoded inventory');
 const b=bounds(parts),origin=b.min.map((v,i)=>(v+b.max[i])/2);
 const local=parts.map(p=>{
  const positions=new Float32Array(p.positions.length);
  for(let k=0;k<positions.length;k++)positions[k]=p.positions[k]-origin[k%3];
  return {...p,positions,min:sub(p.min,origin),max:sub(p.max,origin)};
 });
 return {origin,parts:local};
}
async function digestPart(p){
 const v=new Uint8Array(p.positions.buffer,p.positions.byteOffset,p.positions.byteLength),i=new Uint8Array(p.indices.buffer,p.indices.byteOffset,p.indices.byteLength),all=new Uint8Array(v.length+i.length);all.set(v);all.set(i,v.length);return sha256(all.buffer);
}
// Build surface-anchor grids only when a bone actually receives a recorded contact.
export function lazyTriangleIndex(parts,build=triangleIndex){
 const byId=new Map(parts.map(p=>[p.id,p])),cache=new Map();
 const get=id=>{const p=byId.get(id);if(!p)return null;if(!cache.has(id))cache.set(id,build([p]));return cache.get(id);};
 return {locate(id,q,tol){return get(id)?.locate(id,q,tol)??null;},point(id,tri,bary){const p=byId.get(id);if(!p||!Number.isInteger(tri)||tri<0||tri>=p.indices.length/3)throw Error('Unknown triangle');return [0,1,2].map(k=>bary.reduce((n,w,i)=>n+w*p.positions[p.indices[tri*3+i]*3+k],0));},get indexedBones(){return cache.size;}};
}
export async function loadContinuum({VHF,Marrow,MarrowSurface,fetchBytes,onProgress=()=>{}},{ids=PILOT_IDS,id='continuum-thorax-pilot'}={}){
 const bytes=await fetchBytes(ROOT+'manifest.json');
 if(await sha256(bytes)!==AXIS_MANIFEST_SHA)throw Error('Source manifest integrity');
 const manifest=JSON.parse(new TextDecoder().decode(bytes)),legacy=ids.every(id=>manifest.structures.some(s=>s.id===id)),canonical=[];
 let entries,unity=null;
 if(legacy)entries=inventory(manifest,ids);
 else{
  const expanded=await fetchBytes(UNITY_ROOT+'manifest.json');
  if(await sha256(expanded)!==UNITY_MANIFEST_SHA)throw Error('Expanded source manifest integrity');
  unity=JSON.parse(new TextDecoder().decode(expanded));entries=expandedInventory(manifest,unity,ids);
 }
 for(const [i,s] of entries.entries()){
  onProgress('Verifying bone '+(i+1)+' / '+entries.length);
  const data=await fetchBytes((s.root||ROOT)+s.file);
  if(data.byteLength!==s.bytes||await sha256(data)!==s.sha256)throw Error('Bone integrity '+s.id);
  const decoded=VHF.parse(data,{structures:[{...s,tissue:'Bone'}]},true,true);
  if(decoded.length!==1||decoded[0].id!==s.id||decoded[0].indices.length!==s.triangles*3)throw Error('Bone inventory '+s.id);
  const box=sourceBox(s),p=decoded[0];
  if([0,1,2].some(k=>Math.abs(p.min[k]-box.min[k])>1e-5||Math.abs(p.max[k]-box.max[k])>1e-5))throw Error('Decoded bounds mismatch '+s.id);
  canonical.push(p);
  await new Promise(r=>setTimeout(r,0));
 }
 const {origin,parts}=layout(canonical),digests={};
 for(const p of canonical)digests[p.id]=await digestPart(p);
 onProgress('Building multi-bone exact contact');
 const base=Marrow.collision(parts,null,true);
 const index=lazyTriangleIndex(parts);
 return {id,parts,canonical,base,index,digests,surface:MarrowSurface,source:SOURCES.bonehub,transform:makeTransform(I,origin),triangles:entries.reduce((n,s)=>n+s.triangles,0),assets:legacy?{manifestSha256:AXIS_MANIFEST_SHA,registration:manifest.registration,entries:entries.map(s=>({id:s.id,file:s.file,sha256:s.sha256}))}:{manifestSha256:UNITY_MANIFEST_SHA,axisManifestSha256:AXIS_MANIFEST_SHA,registration:unity.registration,entries:entries.map(s=>({id:s.id,file:s.file,sha256:s.sha256,root:s.root}))},registration:'same-source layout; anatomical registration not independently qualified'};
}
export function atContinuum(t,scale){
 if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid scale');
 return {...t,scale,world:scaledWorld(t.base,scale),transform:makeTransform(t.transform.R,t.transform.o,scale),identity:{territory:t.id,parts:t.parts.map(p=>({id:p.id,digest:t.digests[p.id]})),scale,R:t.transform.R,o:t.transform.o,assets:t.assets,source:t.source.label,license:t.source.license,doi:t.source.doi}};
}
// Validates starts against ALL surrounding bones, not merely the selected bone.
export function qualifyStarts(T,{samples=160,maxPerBone=1,boneIds=null}={}){
 const result=[];
 for(const p of T.parts){
  if(boneIds&&!boneIds.includes(p.id))continue;
  const sv=survey({...T,def:{part:p.id}},samples);
  let found=0;
  for(const h of sv.samples.filter(x=>x.rideable).sort((a,b)=>b.support-a.support||a.maxTurnDeg-b.maxTurnDeg)){
   for(const ref of [[0,0,1],[1,0,0],[0,1,0]]){
    const forward=unit(sub(ref,h.normal.map(v=>v*dot(ref,h.normal))));if(!forward)continue;
    const spawn={id:p.id,point:h.point,normal:h.normal,forward,name:p.name};
    const check=validateSpawn(T,spawn);
    if(check.ok){result.push({bone:p.id,spawn,check});found++;break;}
   }
   if(found>=maxPerBone)break;
  }
 }
 return result;
}
// Broad-phase candidates are NOT admitted routes. The airborne solver must
// independently validate swept whole-board clearance, contact, and landing.
