/* Offline-only YOKE directional authority research. No runtime files modified.
 * Usage: VECTOR_DIRECT=1 YOKE_VARIANT=entry-left node scripts/qualify_yoke_vector.mjs seed.json
 * Set VECTOR_DIRECT=0 for current controller baseline. Exact harness and geometry checks retained.
 */
import fs from 'node:fs';import {fileURLToPath} from 'node:url';
const dir=new URL('./',import.meta.url),base=new URL('qualify_impulse_002.mjs',dir),tmp=new URL('.vector-study-'+process.pid+'.mjs',dir);
let s=fs.readFileSync(base,'utf8');
function replace(a,b){if(s.split(a).length!==2)throw Error('qualification anchor changed: '+a);s=s.replace(a,b);}
replace("import '../assets/atlas/marrow-surface.js';","");
const source=fs.readFileSync(new URL('../assets/atlas/marrow-surface.js',dir),'utf8');
const a='let goal=mul(desired,wantedSpeed);if(lift)goal=add(goal,mul(flightUp,.23*liftAuthority));';
const b=`let goal=mul(desired,wantedSpeed);
   // Research-only direct lateral suspension. No live caller supplies this tag.
   if(i.yokeVectorStudy&&i.yokeGrip&&i.yokeLift&&lift&&Array.isArray(i.mono?.handle)&&i.screenBasis?.length===9){const R=plane(i.screenBasis.slice(0,3),flightUp),signed=clamp(i.mono.handle[0]||0,-1,1);if(len(R)>.25){const axis=unit(R);goal=mul(axis,signed*.045);desired=Math.abs(signed)>.001?mul(axis,Math.sign(signed)):s.f;}}
   if(lift)goal=add(goal,mul(flightUp,.23*liftAuthority));`;
if(source.split(a).length!==2)throw Error('solver anchor changed');
replace('const M=globalThis.BodyMarrow,','new Function('+JSON.stringify(source.replace(a,b))+')();\nconst M=globalThis.BodyMarrow,');
replace("const out=reintegration?'yoke-runtime-'+variant","const out=reintegration?'yoke-vector-'+(process.env.VECTOR_DIRECT==='1'?'direct-':'')+variant");
replace("if(sim.s.steps%12===0)trace.push({","if(phase!=='approach')trace.push({basis:i.screenBasis,handle:i.mono?.handle,steer:i.mono?.steer,velocity:sim.s.v.slice(),normal:sim.s.n.slice(),steering:sim.report().monoSteering,");
replace("const dx=variant==='left'?-20:variant.startsWith('entry')?0:20;","const dx=variant.includes('left')?-20:variant.includes('neutral')?0:20;");
replace("c.move(1,60+dx,-60);c.move(2,100+dx,-60);","const y=variant.includes('low')?-40:variant.includes('mid')?-48:-60;c.move(1,60+dx,y);c.move(2,100+dx,y);");
replace("run(variant==='entry-short'?20:variant==='long'?116:56);","run(variant.includes('short')?20:56);");
replace("if(mode==='yoke-paired')c.move(2,variant==='left'?80:variant.startsWith('entry')?100:120,-61);","if(mode==='yoke-paired')c.move(2,variant.includes('left')?80:variant.includes('neutral')?100:120,-61);");
replace('sim.advance(1/120,i);',"if(process.env.VECTOR_DIRECT==='1')i.yokeVectorStudy=true;sim.advance(1/120,i);");
process.argv.push('--yoke-study','--reintegration');
fs.writeFileSync(tmp,s);try{await import(tmp.href);}finally{fs.rmSync(tmp,{force:true});}
