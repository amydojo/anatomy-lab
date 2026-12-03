import assert from 'node:assert/strict';
import {buildRig,poses,worldMatrices,stats,exportGLB} from './afterburn.mjs';
import {presetParams,createPlant,contacts,step,linkEnergy} from './plant.mjs';
const p=presetParams('rider002'),m=createPlant(p),rig=buildRig(p);
function bounds(r){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const d of r.parts.values())for(let j=0;j<d.p.length;j++){const k=j%3;lo[k]=Math.min(lo[k],d.p[j]);hi[k]=Math.max(hi[k],d.p[j]);}return {lo,hi}}
const local=rig.map(bounds);
function worldBounds(b,t){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const x of [b.lo[0],b.hi[0]])for(const y of [b.lo[1],b.hi[1]])for(const z of [b.lo[2],b.hi[2]])for(let i=0;i<3;i++){const v=t[i]*x+t[i+4]*y+t[i+8]*z+t[i+12];lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v)}return {lo,hi}}
const gap=(a,b)=>Math.max(...a.lo.map((x,i)=>Math.max(x-b.hi[i],b.lo[i]-a.hi[i])));
let min=Infinity,maxError=0,count=0,spineGap=Infinity;
for(let f=-55;f<=55;f++)for(let r=-55;r<=55;r++){
 m.q=[0,0,0,f*Math.PI/180,r*Math.PI/180];const cs=contacts(m),ms=worldMatrices(poses(p,m.q,cs,[.31,-1.6],.5)),bb=local.map((b,i)=>worldBounds(b,ms[i]));
 for(let i=0;i<2;i++){
  const n=2+i*4,side=i?-1:1;
  for(const [ix,target] of [[n,cs[i].hinge],[n+1,cs[i].pivot],[n+3,cs[i].point]])maxError=Math.max(maxError,Math.hypot(ms[ix][12]-target[0],-ms[ix][14]-target[1]));
  // Shell (not mating hinge neck) must stay beyond the fixed inner spine end.
  const shell=rig[n].parts.get(0).p,t=ms[n];for(let j=0;j<shell.length;j+=3){
   const x=t[0]*shell[j]+t[4]*shell[j+1]+t[8]*shell[j+2]+t[12];
   spineGap=Math.min(spineGap,side*x-(p.hinge-.037));
  }
 }
 // Conservative AABB separation of every opposite-side assembly, not just endpoints.
 for(let i=2;i<=5;i++)for(let j=6;j<=9;j++)min=Math.min(min,gap(bb[i],bb[j]));count++;
}
assert(maxError<1e-6,'rig/plant transform mismatch');assert(min>0,'opposed assembly overlap');assert(spineGap>0,'shell reaches fixed inner spine');
// Test actual unmodified plant through rapidly alternating actuation at 240 Hz.
// Start from the last grid pose, deliberately stressing compliant stops.
let peak=0;for(let i=0;i<14400;i++){const t=i/240;step(m,[Math.sin(t*13),Math.sin(t*13+2.1)].map(u=>({engaged:true,u})),1/240);peak=Math.max(peak,Math.abs(m.q[3])*180/Math.PI,Math.abs(m.q[4])*180/Math.PI)}
assert(peak<=55,'stress pose exceeds qualified sampled range');
const before=JSON.stringify(m),cs=contacts(m),ps=poses(p,m.q,cs,[0,0],linkEnergy(m)/14,true),buf=exportGLB(rig,ps,p),dv=new DataView(buf.buffer);
assert(JSON.stringify(m)===before,'visual mutation');
assert(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===buf.length,'GLB header');
const n=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(buf.slice(20,20+n)));
assert(j.nodes.length===10&&j.meshes.length===10&&j.materials.length===7,'GLB structure');
assert(j.nodes[0].children.length===3&&j.nodes[2].children[0]===3&&j.nodes[6].children[0]===7,'articulated hierarchy');
assert(dv.getUint32(20+n,true)===j.buffers[0].byteLength&&dv.getUint32(24+n,true)===0x004e4942,'BIN chunk');
for(const a of j.accessors){const b=j.bufferViews[a.bufferView];assert(b.byteOffset+b.byteLength<=j.buffers[0].byteLength&&a.count*12===b.byteLength,'accessor bounds')}
const st=stats(rig);assert(st.triangles<10000&&st.drawCalls<=10,'geometry budget');
console.log(JSON.stringify({count,rangeDeg:55,oppositeAssemblyAabbMinM:min,innerSpineShellGapM:spineGap,poseErrorM:maxError,stressPeakDeg:peak,glbBytes:buf.length,...st},null,2));
