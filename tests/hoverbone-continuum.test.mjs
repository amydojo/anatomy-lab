import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,PILOT_IDS,THORAX_IDS,sourceBox,layout,boxGap,candidateBones,atContinuum} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('real inventory: 9-bone pilot and 37-bone thorax, same source',()=>{
 const pilot=inventory(manifest),full=inventory(manifest,THORAX_IDS);
 assert.equal(pilot.length,9);assert.equal(full.length,37);
 assert.ok(pilot.every(p=>full.includes(p)));
 assert.equal(new Set(PILOT_IDS).size,9);
 assert.throws(()=>inventory(manifest,['missing']));
 assert.throws(()=>inventory(manifest,[PILOT_IDS[0],PILOT_IDS[0]]));
});
test('source bounds: vertebrae ordered superior to inferior; ribs remain bilateral',()=>{
 const parts=inventory(manifest).map(sourceBox),get=id=>parts.find(p=>p.id.endsWith(id)),mid=(p,k)=>(p.min[k]+p.max[k])/2;
 assert.ok(mid(get('vertebra_t4'),1)>mid(get('vertebra_t5'),1));
 assert.ok(mid(get('vertebra_t5'),1)>mid(get('vertebra_t6'),1));
 for(const n of [4,5,6]){
  assert.ok(mid(get('rib_'+n+'_left'),0)<mid(get('vertebra_t'+n),0));
  assert.ok(mid(get('rib_'+n+'_right'),0)>mid(get('vertebra_t'+n),0));
 }
});
test('shared origin preserves source-space distances and IDs',()=>{
 const mk=(id,x)=>({id,positions:new Float32Array([x,0,0,x,1,0,x,0,1]),indices:new Uint32Array([0,1,2]),min:[x,0,0],max:[x,1,1]});
 const original=[mk('one',2),mk('two',5)],{parts,origin}=layout(original);
 assert.deepEqual(origin,[3.5,.5,.5]);assert.equal(parts[1].positions[0]-parts[0].positions[0],3);
 assert.equal(boxGap(parts[0],parts[1]),3);assert.equal(original[0].positions[0],2);
 assert.equal(parts[1].id,'two');assert.throws(()=>layout([original[0],original[0]]));
});
test('candidate search is scale-aware and excludes source, distant and invalid targets',()=>{
 const p=(id,x)=>({id,min:[x,0,0],max:[x+1,1,1]});
 const T={scale:2,parts:[p('a',0),p('b',2),p('c',8)]};
 assert.deepEqual(candidateBones(T,'a',[2,1,1],2),[{id:'b',lowerBound:2}]);
 assert.deepEqual(candidateBones(T,'a',[2,1,1],1.99),[]);
 assert.deepEqual(candidateBones(T,'unknown',[2,1,1],2),[]);
 assert.deepEqual(candidateBones(T,'a',[NaN,1,1],2),[]);
 assert.throws(()=>atContinuum({},0));
});
