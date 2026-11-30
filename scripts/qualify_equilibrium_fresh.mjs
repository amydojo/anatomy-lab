/* REFLEX held-out input sequence: frozen planner, fresh deterministic solver inputs.
 * No archived future states supplied to policy. Not a physical replay or unseen geometry.
 */
import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const [desktop,prior,audit,roadmap,out='equilibrium-fresh-input']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const show=(ref,p)=>execFileSync('git',['show',ref+':'+p],{encoding:'utf8'});
const historic='1a7bf0db9774c87151e8bc7ebd34f2b3921d5144',frozen='4ed94195a83f6e06defd876b24be4d0914bf1e49';
let source=show(historic,'scripts/qualify_reachability.mjs');source=source.slice(0,source.indexOf("for(const mode of ['baseline','guide','budget'])"));function patch(s,a,b){if(!s.includes(a))throw Error('source drift '+a.slice(0,100));return s.replace(a,b);}
source=patch(source,"const M=globalThis.BodyMarrow,S=globalThis.BodyMarrowSurface,B=globalThis.BodyMarrowBoard,V=globalThis.BodyVHF,C=globalThis.BodyCockpit;","const historic="+JSON.stringify(['assets/atlas/marrow-ride.js','assets/atlas/marrow-surface.js','assets/atlas/marrow-board.js','assets/atlas/marrow.js','assets/atlas/vhf-source.js','assets/atlas/marrow-cockpit.js'].map(p=>show(historic,p)))+";for(const moduleSource of historic)new Function('globalThis',moduleSource)(globalThis);const M=globalThis.BodyMarrow,S=globalThis.BodyMarrowSurface,B=globalThis.BodyMarrowBoard,V=globalThis.BodyVHF,C=globalThis.BodyCockpit;");
source=patch(source,"let phase='approach',streak=0","let dense=[],phase='approach',streak=0");
source=patch(source,"if(r.steps%30===0)poses.push","dense.push({step:r.steps,phase,p:r.p.slice(),n:visual.n.slice(),f:visual.f.slice(),frame:r.f.slice(),contactNormal:(r.contactNormal||r.n).slice(),v:r.v.slice(),aim:(r.syncAim||r.f).slice(),ground:visual.ground??r.ground,glide:visual.glide??r.glide,blocked:r.edgeBlocked,handle:i.mono?.handle||null,inputBasis:i.screenBasis||null,revision:i.mono?.revision??null,push:i.push});if(r.steps%30===0)poses.push");
source=patch(source,"return {mode,hadBlock,escapeSeconds:escape","return {mode,dense,hadBlock,escapeSeconds:escape");
// Prespecified third alternate: mirrored 60-degree approach and positive redirect. No result-informed tuning.
source=patch(source,"c.move(1,40*Math.sin(Math.PI/4),-40*Math.cos(Math.PI/4))","c.move(1,-40*Math.sin(Math.PI/3),-40*Math.cos(Math.PI/3))");
source=patch(source,"c.move(1,40*Math.cos(Math.PI/4),40*Math.sin(Math.PI/4))","c.move(1,40*Math.cos(Math.PI/3),40*Math.sin(Math.PI/3))");
source=patch(source,"const output='reachability-results'","const output="+JSON.stringify(out));
source+="\nconst q=trial('baseline');save('dense-reconstruction.json',{reference:"+JSON.stringify(historic)+",basis,poses:q.poses,dense:q.dense,hadBlock:q.hadBlock,alternateInput:true});\n";
const temp='scripts/.equilibrium-alternate-solver.mjs';try{fs.writeFileSync(temp,source);execFileSync(process.execPath,['--max-old-space-size=6144',temp,desktop],{stdio:'inherit',timeout:180000});}finally{fs.rmSync(temp,{force:true});}
const generated=JSON.parse(fs.readFileSync(out+'/dense-reconstruction.json')),original=JSON.parse(fs.readFileSync(prior+'/dense-reconstruction.json'));let differences=0,maxPosition=0;for(const [i,s] of generated.dense.entries()){const b=original.dense[i];if(!b||s.step!==b.step)throw Error('alternate time identity');const d=Math.hypot(...s.p.map((v,k)=>v-b.p[k]));if(d>1e-7)differences++;maxPosition=Math.max(maxPosition,d);}if(!differences)throw Error('alternate path did not diverge');fs.writeFileSync(out+'/reconstruction-check.json',JSON.stringify({passed:true,kind:'fresh alternate input, verified immutable historical source and asset digest by reconstruction script; NOT archived-pose parity',samples:generated.dense.length,differentPositions:differences,maxPosition},null,2));

// Frozen before generation: verify the exact selected policy bytes at the immutable ablation checkpoint.
const frozenPolicy='ec2a865909f338dce2241dbb69209faefcccbe23',policyPath='assets/atlas/equilibrium-policy.mjs';
if(fs.readFileSync(policyPath,'utf8')!==show(frozenPolicy,policyPath))throw Error('Frozen candidate drift');
const wrapper='scripts/qualify_equilibrium_009.mjs';if(fs.readFileSync(wrapper,'utf8')!==show(frozenPolicy,wrapper))throw Error('Qualification wrapper drift');
execFileSync(process.execPath,[wrapper,out,roadmap,out+'-evaluation','fresh'],{stdio:'inherit',timeout:480000});
