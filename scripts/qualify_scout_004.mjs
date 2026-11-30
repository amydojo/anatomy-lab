/* SCOUT exact cranial-only study. Run with the recovered artifacts, full checkout. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import '../assets/atlas/marrow-ride.js';
import '../assets/atlas/marrow.js';
import '../assets/atlas/vhf-source.js';
import {distanceOracle,scout} from '../experiments/gyroscope/scout-optical-atlas.mjs';
const [desktopPath,routePath,out='scout-results']=process.argv.slice(2);
if(!desktopPath||!routePath)throw Error('Provide desktop and recovery evidence files');
fs.mkdirSync(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),root='assets/atlas/vhf/axis/v1/',raw=fs.readFileSync(root+'manifest.json');
if(sha(raw)!=='2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7')throw Error('manifest identity');
const V=globalThis.BodyVHF,M=globalThis.BodyMarrow,manifest=JSON.parse(raw),structures=manifest.structures.filter(s=>V.axisIncludes(s,3)),parts=[];
for(const s of structures){const b=fs.readFileSync(root+s.file);if(b.length!==s.bytes||sha(b)!==s.sha256)throw Error('asset identity '+s.id);const p=V.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),{structures:[{...s,tissue:'Bone'}]},true,true)[0];if(p.id!==s.id||p.indices.length!==s.triangles*3||p.positions.length!==s.vertices*3)throw Error('decoded identity '+s.id);parts.push(p);}
const input=JSON.parse(fs.readFileSync(desktopPath,'utf8')),cranial=input.filter(x=>x.phase==='ride'&&x.id==='cranial');
if(cranial.length!==1)throw Error('cranial trace missing');
const route=JSON.parse(fs.readFileSync(routePath,'utf8')).trials.find(x=>x.mode==='baseline');
const stateRows=cranial[0].trace.frames.map(q=>({t:q.t/1000,p:q.p,n:q.n,f:q.f,group:'desktop'}));
const routeRows=route.poses.map(q=>({t:q.step/120,p:q.p,n:q.pose.r.slice(3,6),f:q.pose.r.slice(6,9),group:'reconstructed'}));
const states=[...stateRows,...routeRows],train=states.filter((_,i)=>i%2===0),hold=states.filter((_,i)=>i%2===1);
const started=performance.now(),oracle=distanceOracle(parts),distanceBuildMs=performance.now()-started,world=M.collision(parts,null,true),report={manifest:sha(raw),geometry:structures.map((s,i)=>({id:s.id,sha256:s.sha256,triangles:s.triangles,min:parts[i].min,max:parts[i].max})),transform:'[(240-x)*.005,(z-1000)*.005,(y-235)*.005]',sources:{desktop:sha(fs.readFileSync(desktopPath)),route:sha(fs.readFileSync(routePath))},coverage:{desktop:stateRows.length,reconstructed:routeRows.length,train:train.length,hold:hold.length},distanceBuildMs,limits:'Unsigned distance to triangle surfaces, not solid membership. Sparse sampled target states, analytic witness visibility, straight segment certificates only. No camera runtime activation or mobile timing inference.',preprocessing:[],comparisons:[]};
const save=()=>fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));save();let atlas;
for(const adaptive of [false,true]){const s=scout(world,oracle),start=performance.now(),tiles=s.build(train,{adaptive});const serialized=JSON.stringify({schema:'scout-optical-atlas-1',manifest:report.manifest,geometry:report.geometry,transform:report.transform,radius:.004,cell:.035,tiles});report.preprocessing.push({adaptive,ms:performance.now()-start,tiles:tiles.length,nodes:tiles.reduce((n,x)=>n+x.nodes.length,0),edges:tiles.reduce((n,x)=>n+x.edges.length,0),bytes:Buffer.byteLength(serialized),...s.stats()});fs.writeFileSync(out+'/'+(adaptive?'adaptive':'uniform')+'.json',serialized);if(adaptive)atlas=tiles;save();}
for(const mode of ['A','B','C']){const s=scout(world,oracle),start=performance.now(),results=[];let eye=null,prior=null;for(const st of hold){if(!prior||prior.group!==st.group||st.t-prior.t>.251||st.t<=prior.t)eye=null;const before=performance.now(),g=s.select(st,eye,atlas,mode);results.push({t:st.t,group:st.group,ms:performance.now()-before,reset:eye===null,result:g});if(g)eye=g.eye;else eye=null;prior=st;}report.comparisons.push({mode,ms:performance.now()-start,selected:results.filter(x=>x.result).length,results,...s.stats()});save();}
// Reuse original exact replay without touching its source. Scope its desktop input to cranial.
fs.writeFileSync(out+'/cranial-evidence.json',JSON.stringify(cranial));const replay=execFileSync(process.execPath,['--max-old-space-size=6144','scripts/replay_gyroscope_003_anatomy.mjs',out+'/cranial-evidence.json',routePath],{encoding:'utf8',maxBuffer:64*1024*1024,timeout:180000});fs.writeFileSync(out+'/gyroscope-003-exact-replay.json',replay);report.replayExecuted=true;save();
