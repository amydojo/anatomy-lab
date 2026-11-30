// Usage: node scripts/analyze_yoke.mjs labels.json
// labels: [{file:"physical.json",label:"carve|pump|reposition|obstruction|yoke",startMs:0,endMs:1000}].
// Timestamps are relative to first retained frame. No thresholds fitted or implied.
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import '../assets/atlas/marrow-cockpit.js';
const annotations=JSON.parse(readFileSync(process.argv[2],'utf8'));if(!Array.isArray(annotations)||!annotations.length)throw Error('nonempty annotations required');
const allowed=new Set(['carve','pump','reposition','obstruction','yoke']),groups={},episodes=[];
const metrics=['distance','convergence','upFromClosest','sharedUpVelocity','radialVelocity','angularVelocity','sampleIntervalMs'];
const stats=a=>{a=a.filter(Number.isFinite).sort((a,b)=>a-b);const q=p=>a.length?a[Math.floor((a.length-1)*p)]:null;return {n:a.length,min:q(0),p05:q(.05),median:q(.5),p95:q(.95),max:q(1)};};
const cache=new Map();
for(const row of annotations){if(!allowed.has(row.label)||!Number.isFinite(row.startMs)||!Number.isFinite(row.endMs)||row.endMs<=row.startMs)throw Error('invalid annotation');
 if(!cache.has(row.file)){const raw=readFileSync(row.file),data=JSON.parse(raw),frames=data.frames;if(!Array.isArray(frames)||!frames.length)throw Error('expected physical anchor frames');const y=globalThis.BodyCockpit.createYokeObserver(),origin=frames[0].t;let prior=null;const features=frames.map(f=>{if(!Number.isFinite(f.t)||prior!==null&&f.t<prior)throw Error('nonmonotonic or missing time');prior=f.t;const q=y.read(f.touch||f.intent?.thumbs,f.t);return {t:f.t-origin,q,ground:f.ground,blocked:f.blocked,glide:f.glide};});cache.set(row.file,{sha:createHash('sha256').update(raw).digest('hex'),features});}
 const {sha,features}=cache.get(row.file),selected=features.filter(f=>f.t>=row.startMs&&f.t<=row.endMs),values=selected.map(f=>f.q).filter(Boolean);if(!selected.length)throw Error('annotation outside retained window');const summary=Object.fromEntries(metrics.map(k=>[k,stats(values.map(v=>v[k]))]));episodes.push({...row,sha,samples:selected.length,paired:values.length,summary});(groups[row.label]??=[]).push(...values);
}
const summary=Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,Object.fromEntries(metrics.map(m=>[m,stats(v.map(q=>q[m]))]))]));
console.log(JSON.stringify({status:'descriptive only; no detector or geometry acceptance',episodes,summary,missingLabels:[...allowed].filter(k=>!groups[k]?.length),limitations:'User-labeled intervals; frame samples correlated; retain gaps and separate recording-level holdouts before fitting any thresholds. Historical traces may lack viewport dimensions. No inference of hardware intent from simulation state.'},null,2));
