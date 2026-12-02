/* COMPOUND 002: matched sample-hold reconstruction of the actual recorded input.
 * No independent solver. No live activation. Every source and vehicle digest checked.
 * Render poses are fixed-step presentations, not the original wall-clock frames.
 * Transverse triangle crossings are sampled surface intersections, not solid or swept-volume certification.
 */
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import '../assets/atlas/marrow-ride.js';import '../assets/atlas/marrow-surface.js';import '../assets/atlas/marrow-board.js';import '../assets/atlas/marrow.js';import '../assets/atlas/vhf-source.js';import '../assets/atlas/marrow-cockpit.js';
import {createKinetic} from '../experiments/hairpin/vector/kinetic/kinetic-motion.mjs';
import {createConfigurationOracle} from '../experiments/hairpin/vector/velocity/kinesis-oracle.mjs';
import {createIntersectionAudit,crossing} from '../experiments/hairpin/vector/velocity/flow-intersection.mjs';
const M=globalThis.BodyMarrow,S=globalThis.BodyMarrowSurface,B=globalThis.BodyMarrowBoard,V=globalThis.BodyVHF,C=globalThis.BodyCockpit;
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const SHA='e64ef983520090af7b07b2e3f67e6fc365a615b17d5ba457faf2039f3920fb66',MANIFEST='2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7';
const dir='assets/atlas/vhf/axis/v1',raw=fs.readFileSync(path.join(dir,'manifest.json')),asset=fs.readFileSync('experiments/hairpin/vector/velocity/generated/VECTOR-005-VELOCITY-20000.glb');
if(sha(raw)!==MANIFEST||sha(asset)!==SHA)throw Error('source digest mismatch');const manifest=JSON.parse(raw);
function vehicle(buffer){const bytes=ab(buffer),d=new DataView(bytes),l=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+l))),start=28+l;
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(24+l,true)!==0x004e4942)throw Error('GLB contract');
 function access(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1,read=a.componentType===5126?'getFloat32':a.componentType===5123?'getUint16':a.componentType===5125?'getUint32':'getUint8',w=a.componentType===5123?2:a.componentType===5121?1:4,stride=v.byteStride||n*w,arr=a.componentType===5126?new Float32Array(a.count*n):new Uint32Array(a.count*n);for(let q=0;q<a.count;q++)for(let k=0;k<n;k++)arr[q*n+k]=d[read](start+(v.byteOffset||0)+(a.byteOffset||0)+q*stride+k*w,true);if(!arr.every(Number.isFinite))throw Error('nonfinite accessor '+i);for(let k=0;k<n;k++){let lo=Infinity,hi=-Infinity;for(let q=k;q<arr.length;q+=n){lo=Math.min(lo,arr[q]);hi=Math.max(hi,arr[q]);}if(a.min&&Math.abs(lo-a.min[k])>1e-7||a.max&&Math.abs(hi-a.max[k])>1e-7)throw Error('accessor bounds mismatch '+i+' '+k+' '+lo+' '+hi);}return arr;}
 const out=[];for(const node of j.nodes){if(node.matrix||node.translation||node.rotation||node.scale||node.children)throw Error('Unexpected transform');for(const [k,p] of j.meshes[node.mesh].primitives.entries())out.push({id:node.name+'_'+k,assembly:node.extras.assembly,positions:access(p.attributes.POSITION),indices:access(p.indices)});}for(const p of out){if(p.indices.some(i=>i>=p.positions.length/3))throw Error('invalid index '+p.id);if(p.positions.some(x=>Math.abs(x)>.1))throw Error('unexpected vehicle scale '+p.id);}if(out.length!==5||out.reduce((n,p)=>n+p.indices.length/3,0)!==19986)throw Error('VECTOR geometry');return out;}
const board=vehicle(asset),sub=(a,b)=>a.map((v,k)=>v-b[k]),mul=(a,b)=>a.map(v=>v*b),dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0),len=a=>Math.hypot(...a),angle=(a,b)=>len(a)*len(b)>1e-9?Math.acos(Math.max(-1,Math.min(1,dot(a,b)/(len(a)*len(b))))):null,p95=a=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y);return b.length?b[Math.floor((b.length-1)*.95)]:null;};
const axes={cranial:3,iliac:0,dorsal:1,costal:1,vertebral:1,lumbar:0},cache=new Map();

function regionParts(axis){if(cache.has(axis))return cache.get(axis);const parts=manifest.structures.filter(s=>V.axisIncludes(s,axis)).flatMap(s=>{const bytes=fs.readFileSync(path.join(dir,s.file));if(bytes.length!==s.bytes||sha(bytes)!==s.sha256)throw Error('asset '+s.file);return V.parse(ab(bytes),{structures:[{...s,tissue:'Bone'}]},true,true);});cache.set(axis,parts);return parts;}
const neutral={stick:[0,0],push:0,brake:0,boost:0,assist:false,propulsion:{lift:0,descent:0}};
function input(f){const q=f.intent,t=q.tangent||{},steering=q.steering;return {...neutral,push:q.push,brake:q.brake,assist:q.lift>.15,propulsion:{lift:q.lift,descent:q.descent},screenBasis:q.inputBasis||undefined,mono:steering?{steer:steering.steer||0,reference:steering.reference,flow:true,levitation:true,sync:true,calm:true,screen:true,tangent:true,recoil:true,turn:q.turn||0,revision:q.revision??0,handle:q.handle,strength:t.strength||0,withdraw:!!t.withdraw,attempt:t.attempt||0}:null};}

/* Independent spatial grid broad phase; same exact crossing predicate and EPS as historical reference. */
const EPS=1e-8,CELL=.004,MAX_CELLS=256;
const bounds=t=>({lo:[0,1,2].map(k=>Math.min(...t.map(v=>v[k]))),hi:[0,1,2].map(k=>Math.max(...t.map(v=>v[k])))});
const overlap=(a,b)=>a.lo.every((v,k)=>v<=b.hi[k]+EPS&&a.hi[k]>=b.lo[k]-EPS);
const tri=(v,ix,i)=>[0,1,2].map(j=>Array.from(v.slice(ix[3*i+j]*3,ix[3*i+j]*3+3)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normal=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));
function cells(box){const lo=box.lo.map(v=>Math.floor((v-EPS)/CELL)),hi=box.hi.map(v=>Math.floor((v+EPS)/CELL));if(lo.some((x,k)=>!Number.isFinite(x)||!Number.isFinite(hi[k])))throw Error('nonfinite bounds');const count=lo.reduce((a,x,k)=>a*(hi[k]-x+1),1);if(count>MAX_CELLS)return null;const out=[];for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)out.push(x+','+y+','+z);return out;}
function transformed(part,pose){const q=B.transform(part.id,pose),r=q.r,t=q.t,v=new Float64Array(part.positions.length);for(let i=0;i<v.length;i+=3)for(let k=0;k<3;k++)v[i+k]=t[k]+r[k]*part.positions[i]+r[k+3]*part.positions[i+1]+r[k+6]*part.positions[i+2];return v;}
function crop(parts,pose){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const b of board){const v=transformed(b,pose);for(let i=0;i<v.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[i+k]);hi[k]=Math.max(hi[k],v[i+k]);}}if(!lo.every(Number.isFinite)||!hi.every(Number.isFinite))throw Error('invalid vehicle pose AABB');const box={lo,hi};return parts.flatMap(p=>{if(!overlap(box,{lo:p.min,hi:p.max}))return [];const ids=[];for(let i=0;i<p.indices.length/3;i++){const ix=p.indices,a=ix[i*3]*3,b=ix[i*3+1]*3,c=ix[i*3+2]*3,v=p.positions;let ok=true;for(let k=0;k<3;k++)if(Math.min(v[a+k],v[b+k],v[c+k])>hi[k]+EPS||Math.max(v[a+k],v[b+k],v[c+k])<lo[k]-EPS){ok=false;break;}if(ok)ids.push(ix[i*3],ix[i*3+1],ix[i*3+2]);}return ids.length?[{...p,indices:Uint32Array.from(ids)}]:[];});}
function gridAudit(anatomy,parts,pose){const t0=performance.now(),items=[],grid=new Map(),wide=[];for(let i=0;i<anatomy.indices.length/3;i++){const t=tri(anatomy.positions,anatomy.indices,i),box=bounds(t),q={t,box,n:normal(t)},cs=cells(box);items.push(q);if(cs===null)wide.push(i);else for(const key of cs){let list=grid.get(key);if(!list)grid.set(key,list=[]);list.push(i);}}let pairs=0,segmentLength=0,maxSegment=0,nearCoplanar=0,boundaryCandidates=0,vehicleTriangles=0,candidates=0;const assemblies={};
for(const part of parts){const v=transformed(part,pose),group={pairs:0,segmentLength:0,vehicleTriangles:0};for(let i=0;i<part.indices.length/3;i++){const a=tri(v,part.indices,i),box=bounds(a),cs=cells(box),ids=cs===null?items.keys():new Set([...wide,...cs.flatMap(k=>grid.get(k)||[])]),na=normal(a);let touched=false;for(const j of ids){const b=items[j];if(!overlap(box,b.box))continue;candidates++;const q=crossing(a,b.t,na,b.n);if(q.kind==='near-coplanar')nearCoplanar++;if(q.kind==='boundary-candidate')boundaryCandidates++;if(q.length>0){pairs++;group.pairs++;segmentLength+=q.length;group.segmentLength+=q.length;maxSegment=Math.max(maxSegment,q.length);touched=true;}}if(touched){vehicleTriangles++;group.vehicleTriangles++;}}assemblies[part.id]=group;}return {pairs,segmentLength,maxSegment,nearCoplanar,boundaryCandidates,vehicleTriangles,candidates,assemblies,ms:performance.now()-t0};}
function compare(g,r){for(const k of ['pairs','nearCoplanar','boundaryCandidates','vehicleTriangles','candidates'])if(g[k]!==r[k])throw Error('reference mismatch '+k+' '+g[k]+' '+r[k]);for(const k of ['segmentLength','maxSegment'])if(Math.abs(g[k]-r[k])>1e-9*Math.max(1,Math.abs(r[k])))throw Error('reference length mismatch '+k);for(const id of Object.keys(r.assemblies)){const a=g.assemblies[id],b=r.assemblies[id];if(a.pairs!==b.pairs||a.vehicleTriangles!==b.vehicleTriangles||Math.abs(a.segmentLength-b.segmentLength)>1e-9*Math.max(1,b.segmentLength))throw Error('assembly mismatch '+id);}return true;}




const out='expression-results';fs.mkdirSync(out,{recursive:true});const save=(n,x)=>{const f=path.join(out,n);fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,2));fs.renameSync(f+'.tmp',f);};
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),entry=data.find(x=>x.phase==='entry'&&x.id==='cranial'),ride=data.find(x=>x.phase==='ride'&&x.id==='cranial'),f=ride.trace.frames,first=f.findIndex(x=>x.intent.push>.1),seed={...f[first-1],id:entry.report.simulation.id},parts=regionParts(3);
const unit=v=>mul(v,1/Math.max(1e-12,len(v))),add=(a,b)=>a.map((v,k)=>v+b[k]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),quant=(a,q)=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y);return b.length?b[Math.floor((b.length-1)*q)]:null;};
const report={assetSHA:SHA,manifestSHA:MANIFEST,sourceArtifact:15284043751,checkpoint:'96b482a14727585d6073b490ebfc7a56b581acdd',limitations:'Same original 30s reference prelude, branches at 8s and 18s. Fixed-step controller sampling with fixed screen basis; latency is simulation response, not physical touchscreen latency. RHYTHM reference and propulsion-only ablation retain reference controller constants; continuous flight candidate is offline. Synthetic cadence, not measured operator cadence. Sampled reference intersections do not establish swept clearance.',trials:[]};save('motion.json',report);
for(const start of [960,2160])for(const mode of ['baseline','coupled','rhythmic','propulsion-only','continuity']){
 const world=M.collision(parts,null,true),hit=world.ray(seed.p,mul(seed.contactNormal,-1),.03);if(!hit||hit.id!==seed.id)throw Error('seed mismatch');const up=unit(hit.normal),forward=unit(sub(seed.f,mul(up,dot(seed.f,up)))),right=unit(cross(forward,up)),basis=[...right,...forward,...up],sim=S.create(world,{...hit,forward}),kin=createKinetic(B);let c=C.createTangent({recoil:true}),pose=null;
 function preTick(){let i=C.merge(neutral,c.read(sim.s));if(i.mono){i.mono={...i.mono,screen:true};i.screenBasis=basis;}sim.advance(1/120,i);const v=sim.visual();pose=kin.update(v,M.boardMatrix(v),1/120,{hover:.00035});}
 const preRun=n=>{for(let j=0;j<n;j++)preTick();},move=(angle,power)=>{c.move(1,40*Math.sin(angle),-40*Math.cos(angle));c.move(2,0,-power);};
 c.down(1,'carve',0,0);c.down(2,'flow',0,0);move(Math.PI/4,41);preRun(603);move(3*Math.PI/4,41);preRun(357);
 if(start===2160){move(Math.PI/2,29);preRun(480);move(Math.PI/2,-41);preRun(240);c.up(2);c.up(1);c.down(3,'rise',0,0);preRun(60);c.up(3);c.down(1,'carve',0,0);c.move(1,40,0);preRun(420);c.up(1);}
 // New grip at identical state. Keep the existing solver and geometry, not an alternate movement domain.
 c=C.createTangent({recoil:true,expression:['propulsion-only','continuity'].includes(mode)?'rhythmic':mode,continuousFlight:mode==='continuity'});c.down(11,'carve',0,0);c.down(12,'flow',100,0);
 const initial=sim.report(),startPose=pose,phases=[],samples=[],trace=[];let priorV=initial.v.slice(),priorA=null,priorCurv=null,priorRate=null;
 const schedule=[['cruise',120],['gentle',180],['deep',180],['countersteer',180],['alternating',360],['brake',180],['release',120]];
 schedule.splice(5,0,['opposed-rhythm',360]);if(mode==='continuity')schedule.splice(6,0,['lift-arm',60],['lift',72],['air-turn',120],['landing',360],['post-landing',240]);
 let clock=0;
 for(const [name,count] of schedule){const begin=sim.s.p.slice(),row={name,steps:count,blocked:0,ground:0,path:0,queries:0,errors:[],curvature:[],curvatureDelta:[],jerk:[],ms:[],tension:[],gain:[],actualRates:[],latencySteps:null,pushMismatch:0,bonus:[],coordinated:0,unexpectedFlight:0,landings:0};let baseHeading=sim.s.f.slice(),sign0=0;
 for(let j=0;j<count;j++,clock++){const t=j/120;let x=40,y=0,bx=0,by=-29;
 if(name==='gentle'){x=35;y=-8*Math.sin(2*Math.PI*t/1.5);bx=-10*Math.sin(2*Math.PI*t/1.5);}
 if(name==='deep'){x=27;y=-27*Math.sin(Math.PI*t/1.5);bx=-30*Math.sin(Math.PI*t/1.5);}
 if(name==='countersteer'){x=30;y=28*Math.sin(2*Math.PI*t/1.5);bx=28*Math.sin(2*Math.PI*t/1.5);}
 if(name==='alternating'){x=30;y=25*Math.sin(2*Math.PI*t/.9);bx=-28*Math.sin(2*Math.PI*t/.9);}
 if(name==='opposed-rhythm'){x=32*Math.sin(2*Math.PI*t/.9);y=-14;bx=-x;}
 if(name==='lift-arm'){x=0;y=-40;by=-45;}if(name==='lift'){x=0;y=-40;by=-70;}if(name==='air-turn'){x=30;y=-20;by=-70;}if(name==='landing'){x=30;y=-20;by=-20;}if(name==='post-landing'){x=25;y=-30;by=-26;}
 if(name==='brake')by=32;
 if(name==='release'){if(j===0){c.up(11);c.up(12);}}
 else{c.move(11,x,y);c.move(12,100+bx,by);}
 const raw=c.read(sim.s),i=C.merge(neutral,raw);if(i.mono){i.mono={...i.mono,screen:true};if(mode==='propulsion-only')delete i.mono.torsion;i.screenBasis=basis;}
 const p=sim.s.p.slice(),v=sim.s.v.slice(),n=sim.s.n.slice(),flights=sim.s.explicitFlights,landings=sim.s.landings,before=world.stats().calls,now=performance.now();sim.advance(1/120,i);const ms=performance.now()-now,r=sim.report(),delta=sub(r.p,p),vel=mul(delta,120),a=mul(sub(vel,priorV),120);
 if(priorA)row.jerk.push(len(sub(a,priorA))*120);priorA=a;priorV=vel;
 const d=len(delta),angleError=r.syncAim&&d>1e-6?angle(delta,r.syncAim):null;if(angleError!==null&&raw.push>.05)row.errors.push(angleError);
 const curv=len(v)>.01&&len(r.v)>.01&&d>1e-6?angle(v,r.v)/d:null;if(curv!==null&&Number.isFinite(curv)){row.curvature.push(curv);if(priorCurv!==null)row.curvatureDelta.push(Math.abs(curv-priorCurv));priorCurv=curv;}
 const rate=r.monoSteering?.actualRate||0;if(Number.isFinite(rate))row.actualRates.push(rate);
 if(row.latencySteps===null&&raw.push>.05&&angle(baseHeading,r.f)>.02)row.latencySteps=j+1;
 row.blocked+=Number(r.edgeBlocked);row.ground+=Number(r.ground);row.path+=d;row.queries+=world.stats().calls-before;row.ms.push(ms);row.tension.push(raw.tangent?.expression?.tension||0);row.unexpectedFlight+=r.explicitFlights-flights;row.landings+=r.landings-landings;row.bonus.push(raw.tangent?.expression?.bonus||0);row.coordinated+=Number(!!raw.tangent?.expression?.coordinated);
 // Direct propulsion expectation for unobstructed flow. Actual blocked-grip cap is part of preserved RECOIL.
 if(raw.tangent?.expression)row.pushMismatch=Math.max(row.pushMismatch,Math.abs(raw.push-raw.tangent.expression.basePower));
 const visual=sim.visual();pose=kin.update(visual,M.boardMatrix(visual),1/120,{hover:.00035});
 if(j===count-1||j===Math.floor(count/2))samples.push({phase:name,step:r.steps,pose,p:r.p});
 if(j%12===0)trace.push({phase:name,step:r.steps,p:r.p,v:r.v,aim:r.syncAim||null,blocked:r.edgeBlocked,throttle:raw.push,brake:raw.brake,tension:raw.tangent?.expression?.tension||0,requestedRate:r.monoSteering?.requestedRate??null,actualRate:rate});
 }
 phases.push({name,steps:count,blocked:row.blocked,ground:row.ground,path:row.path,net:len(sub(sim.s.p,begin)),queries:row.queries,directionErrorP95:quant(row.errors,.95),curvatureP95:quant(row.curvature,.95),curvatureDeltaP95:quant(row.curvatureDelta,.95),jerkP95:quant(row.jerk,.95),peakMs:Math.max(...row.ms),tensionMax:Math.max(...row.tension.map(Math.abs)),latencySteps:row.latencySteps,pushMismatch:row.pushMismatch,bonusMax:Math.max(...row.bonus),bonusIntegral:row.bonus.reduce((a,b)=>a+b,0)/120,coordinatedSteps:row.coordinated,flightDelta:row.unexpectedFlight,landings:row.landings,endSpeed:len(sim.s.v),active:c.report().active});
 }
 const q={start,mode,initial:{p:initial.p,n:initial.contactNormal,v:initial.v,id:initial.id},phases,samples,trace,finalSpeed:len(sim.s.v),flightDelta:sim.s.explicitFlights-initial.explicitFlights};report.trials.push(q);save('motion.json',report);console.log('EXPRESSION',start,mode,JSON.stringify(phases));
}
report.complete=true;save('motion.json',report);
const geo={limitations:'Full protected vehicle, conservative cropped source and independent exact crossing reference, sampled only. New paths not accepted without continuous qualification.',samples:[]};save('geometry.json',geo);
for(const t of report.trials){for(const row of t.samples.filter(x=>['gentle','deep','countersteer','alternating','opposed-rhythm','lift','air-turn','landing','post-landing'].includes(x.phase)).filter((x,j)=>j%2===1)){const rows=crop(parts,row.pose).map(p=>{const r=createIntersectionAudit(p,board,B).measure(row.pose),g=gridAudit(p,board,row.pose);compare(g,r);return {id:p.id,pairs:r.pairs,candidates:r.candidates,nearCoplanar:r.nearCoplanar,boundaryCandidates:r.boundaryCandidates};});geo.samples.push({start:t.start,mode:t.mode,phase:row.phase,step:row.step,rows,totalPairs:rows.reduce((a,x)=>a+x.pairs,0)});save('geometry.json',geo);}}geo.complete=true;save('geometry.json',geo);
