import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync,rmSync,lstatSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const OUT='public-release-dist',ATLAS='experiments/hoverbone-atlas/',VHF='assets/atlas/vhf/';
const sha=(b)=>createHash('sha256').update(b).digest('hex');
const fail=m=>{throw Error(m);};
const copied=new Set();
const safe=p=>typeof p==='string'&&!path.isAbsolute(p)&&!p.split('/').includes('..')&&!p.includes('\\')&&!p.startsWith('.');
function copy(src,dest=src){
 if(!safe(src)||!safe(dest)||!existsSync(src)||!lstatSync(src).isFile()||lstatSync(src).isSymbolicLink())fail('Invalid release file '+src);
 mkdirSync(path.join(OUT,path.dirname(dest)),{recursive:true});copyFileSync(src,path.join(OUT,dest));copied.add(dest);
}
function moduleClosure(file){
 if(copied.has(file))return;
 if(!/^experiments\/(hoverbone-atlas|caster|caster-overdrive|reincarnation|hoverbone-afterburn|caster-intent|hairpin)\/[a-z0-9_-]+\.mjs$/i.test(file)||/\.test\.mjs$/.test(file))fail('Unapproved module '+file);
 copy(file);
 const code=readFileSync(file,'utf8');
 const deps=new Set([...code.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/g),...code.matchAll(/\bimport\s*\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)].map(m=>m[1]));
 for(const dep of deps)moduleClosure(path.posix.normalize(path.posix.join(path.posix.dirname(file),dep)));
}
if(process.env.VERCEL_GIT_COMMIT_REF&&process.env.VERCEL_GIT_COMMIT_REF!=='release/hoverbone-public-origin-022'&&!(process.env.VERCEL_ENV==='preview'&&['experiment/hoverbone-public-first-contact-002','experiment/hoverbone-public-initiation-003','experiment/hoverbone-public-screening-004','experiment/hoverbone-camera-hardening-005','experiment/hoverbone-camera-clearance-006','experiment/hoverbone-contact-liberation-007','experiment/hoverbone-seamless-embodiment-008','experiment/hoverbone-incarnation-009','experiment/hoverbone-chromatic-performance-010','experiment/hoverbone-chromatic-cinematography-011','experiment/hoverbone-film-continuity-012','experiment/hoverbone-genesis-013','experiment/hoverbone-tension-release-014','experiment/hoverbone-spectral-restoration-015','experiment/hoverbone-trace-016'].includes(process.env.VERCEL_GIT_COMMIT_REF)))fail('Public origin is restricted to its release branch or authorized FIRST CONTACT preview');
rmSync(OUT,{recursive:true,force:true});mkdirSync(OUT);
copy('public-origin/index.html','index.html');
copy('public-origin/first-contact.mjs','first-contact.mjs');
for(const name of ['public-film.html','qualification.json','continuum.html','world-tour.html','icon.svg','icon-180.png','icon-192.png','icon-512.png'])copy(ATLAS+name);
for(const name of ['public-film-app.mjs','continuum-app.mjs','world-tour-page.mjs'])moduleClosure(ATLAS+name);
for(const name of ['vhf-source.js','marrow-ride.js','marrow-surface.js','marrow.js'])copy('assets/atlas/'+name);
const axisBytes=readFileSync(VHF+'axis/v1/manifest.json'),unityBytes=readFileSync(VHF+'unity/v1/manifest.json');
if(sha(unityBytes)!=='e8c22674b3f29c3db3671632cb4ba0ccfcf7168a319dc9f77fb3c3773f09273f')fail('Unity manifest hash mismatch');
const axis=JSON.parse(axisBytes),unity=JSON.parse(unityBytes),map=new Map(axis.structures.map(x=>[x.id,x]));
if(axis.structures.length!==61||unity.structures.length!==143||new Set(unity.structures.map(x=>x.id)).size!==143||unity.source!==axis.source||unity.revision!==axis.revision||unity.subject!=='02_Female'||unity.license!=='CC BY 4.0'||unity.structures.filter(x=>x.reused).length!==61)fail('Specimen contract');
for(const n of ['axis/v1/manifest.json','unity/v1/manifest.json'])copy(VHF+n);
let bytes=0,triangles=0;
for(const s of unity.structures){
 const a=map.get(s.id);
 if(s.reused!==!!a||a&&['file','sha256','bytes','triangles','min','max','source_sha256'].some(k=>JSON.stringify(a[k])!==JSON.stringify(s[k])))fail('Source mismatch '+s.id);
 if(!/^[-a-z0-9_]+\.glb$/.test(s.file))fail('Invalid mesh path');
 const src=VHF+(s.reused?'axis':'unity')+'/v1/'+s.file,b=readFileSync(src);
 if(b.length!==s.bytes||sha(b)!==s.sha256)fail('Mesh integrity '+s.id);
 copy(src);bytes+=b.length;triangles+=s.triangles;
}
if(bytes!==109371976||triangles!==6070400)fail('Inventory totals');
// The original film separately uses the Denver left-bone source, not a fused playable anatomy.
const filmRoot=VHF+'world/',filmManifest=filmRoot+'lower-body-manifest.json',filmMesh=filmRoot+'vhf-left-bone.glb';
const fm=readFileSync(filmManifest),fb=readFileSync(filmMesh);
if(sha(fm)!=='b4403e606faac7fca9525692f51a4d83db8d6a44622ab78a3b2bd07bf3e545c0'||fb.length!==8245308||sha(fb)!=='9899825389e52d26d7b7938ad4c8691cb66aad156f304f10e2231b9ee8b2c565')fail('Film source integrity');
copy(filmManifest);copy(filmMesh);
// User confirmed public distribution rights. Admit only the exact supplied 96-second master.
const filmScore=ATLAS+'THE_FLOOR_IS_BREATHING_TRAILER_96S.mp3';
if(sha(readFileSync(filmScore))!=='146c1e318b8e9f3ffc9d1100c2f2b48bebd4a82c751affa21e7cff712318207b')fail('Film soundtrack integrity');
copy(filmScore);
const manifest={name:'HOVER BONE',short_name:'HOVER BONE',id:'/',start_url:'/',scope:'/',display:'standalone',background_color:'#141310',theme_color:'#141310',icons:[192,512].map(n=>({src:'/'+ATLAS+'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))};
writeFileSync(OUT+'/manifest.webmanifest',JSON.stringify(manifest));copied.add('manifest.webmanifest');
const report={release:'PUBLIC ORIGIN / TRACE 016',sourceCommit:process.env.VERCEL_GIT_COMMIT_SHA||null,sourceStructures:143,sourceBytes:bytes,triangles,files:[...copied].sort(),filmSourceBytes:8245308,filmSoundtrackIncluded:true,soundtrackIncluded:true};
if(report.files.some(p=>(p!==filmScore&&/\.(mp3|wav|m4a|ogg|aac|mp4)$/i.test(p))||p.includes('/evidence/')||p.startsWith('docs/')||p.startsWith('tests/')))fail('Unapproved output');
writeFileSync(OUT+'/release.json',JSON.stringify(report,null,2));
console.log('PUBLIC ORIGIN verified:',copied.size,'allowlisted files,',bytes,'geometry bytes, 143 source structures. Exact V046 film soundtrack included; no other media or lab documents.');
