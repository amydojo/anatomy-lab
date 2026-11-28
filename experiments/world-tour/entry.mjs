/* WORLD TOUR 001 / ATLAS. Experimental entry-only module; no locomotion changes.
 * Pinned COCKPIT ef64e2f; source manifest BoneHub 53bd624.
 * Spawn tests sample an approximate static board footprint, NOT a swept-volume
 * or full route certificate. Reject missing source, bad support and obstruction.
 * MYOFLOW intentionally unavailable: separate STRATA provider/space.
 * Four synthetic adapter checks passed in isolated JS execution (not native CI).
 */
function makeWorldTour(){
 const regions=Object.freeze([
  {id:"cranial",label:"CRANIAL VAULT",axis:3,match:/skull_cranial_maxilla$/i},
  {id:"iliac",label:"ILIAC BASIN",axis:0,match:/hip_(left|right)$/i},
  {id:"costal",label:"COSTAL CIRCUIT",axis:1,match:/rib_\d+_(left|right)$/i},
  {id:"dorsal",label:"DORSAL",axis:1,match:/scapula_(left|right)$/i},
  {id:"vertebral",label:"VERTEBRAL ALLEY",axis:1,match:/vertebra_t\d+$/i},
  {id:"lumbar",label:"LUMBAR ALLEY",axis:0,match:/vertebra_l\d+$/i},
  {id:"myoflow",label:"MYOFLOW",axis:null,match:null}
 ]);
 const get=id=>regions.find(r=>r.id===id)||null;
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>len(a)>1e-9?mul(a,1/len(a)):null,plane=(a,n)=>sub(a,mul(n,dot(a,n)));
 function candidates(parts,id){
  const r=get(id);if(!r?.match)return [];
  return parts.filter(p=>p.category==="Bone"&&p.indices?.length&&p.positions?.length&&r.match.test(p.id)).sort((a,b)=>b.indices.length-a.indices.length||a.id.localeCompare(b.id));
 }
 function probe(world,h,f,{halfLength=.024,halfWidth=.006}={}){
  const n=unit(h.normal),forward=n&&unit(plane(f,n));if(!forward)return null;
  const right=unit(cross(forward,n));if(!right)return null;
  let maxGap=0,minNormal=1;
  for(const [x,z] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
   const target=add(h.point,add(mul(forward,x*halfLength),mul(right,z*halfWidth)));
   const hit=world.ray(add(target,mul(n,.018)),mul(n,-1),.036);
   if(!hit||hit.id!==h.id)return null;
   const gap=len(sub(hit.point,target)),alignment=dot(hit.normal,n);
   if(gap>.012||alignment<.55)return null;
   maxGap=Math.max(maxGap,gap);minNormal=Math.min(minNormal,alignment);
   if(world.ray(add(hit.point,mul(n,.001)),n,.035))return null;
  }
  return {forward,maxGap,minNormal,halfLength,halfWidth};
 }
 function spawn(parts,world,id,options={}){
  const pool=candidates(parts,id),stats={region:id,candidates:pool.length,trianglesSampled:0,contacts:0,footprintPasses:0};
  if(!pool.length)return {hit:null,stats,reason:"No matching resident exact bone geometry"};
  const limit=Math.min(64,Math.max(1,options.samplesPerPart||32)),maxParts=Math.min(8,Math.max(1,options.maxParts||4));let best=null;
  for(const p of pool.slice(0,maxParts)){
   const count=Math.floor(p.indices.length/3),samples=Math.min(count,limit);
   for(let i=0;i<samples;i++){
    const j=Math.min(count-1,Math.floor((i+.5)*count/samples))*3;
    const v=k=>Array.from(p.positions.subarray(p.indices[j+k]*3,p.indices[j+k]*3+3));
    const a=v(0),b=v(1),c=v(2),n=unit(cross(sub(b,a),sub(c,a)));stats.trianglesSampled++;
    if(!n)continue;
    const center=mul(add(add(a,b),c),1/3),h=world.ray(add(center,mul(n,.018)),mul(n,-1),.036);
    if(!h||h.id!==p.id||len(sub(h.point,center))>.003||dot(h.normal,n)<.8)continue;stats.contacts++;
    const edges=[sub(b,a),sub(c,b),sub(a,c)].sort((x,y)=>len(y)-len(x)),f=unit(plane(edges[0],h.normal));if(!f)continue;
    for(const dir of [f,cross(f,h.normal)]){
     const q=probe(world,h,dir,options);if(!q)continue;stats.footprintPasses++;
     const score=q.minNormal-q.maxGap*30;
     if(!best||score>best.score)best={hit:{...h,forward:q.forward},footprint:q,score};
     if(score>.96)return {...best,stats,reason:null};
    }
   }
  }
  return best?{...best,stats,reason:null}:{hit:null,stats,reason:"No sampled exact contact passed footprint/clearance; do not fall back to another bone"};
 }
 return Object.freeze({regions,get,candidates,probe,spawn});
}
const api=makeWorldTour();
export const {regions,get,candidates,probe,spawn}=api;
export default api;
