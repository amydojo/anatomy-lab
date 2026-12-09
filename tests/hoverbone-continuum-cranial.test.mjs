import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,FEMUR_GATE_IDS,CRANIAL_IDS,CRANIAL_GATE_IDS,CRANIAL_PARK_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,CRANIAL_GATE,CRANIAL_PARK,FEMUR_GATE,TERRITORIES,shortBone,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('CRANIAL GATE completes exactly the pinned source inventory; older identities persist',async()=>{
 const all=inventory(manifest,CRANIAL_GATE_IDS),park=inventory(manifest,CRANIAL_PARK_IDS);
 assert.equal(all.length,61);assert.equal(park.length,5);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),4416584);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),79541880);
 assert.equal(park.reduce((n,s)=>n+s.triangles,0),986128);
 assert.equal(park.reduce((n,s)=>n+s.bytes,0),17752860);
 assert.deepEqual([...CRANIAL_GATE_IDS].sort(),manifest.structures.map(s=>s.id).sort());
 assert.deepEqual(inventoryFor(FEMUR_GATE),FEMUR_GATE_IDS);
 assert.deepEqual(CRANIAL_GATE_IDS.filter(id=>!FEMUR_GATE_IDS.includes(id)),CRANIAL_IDS);
 assert.deepEqual(inventoryFor(CRANIAL_PARK),CRANIAL_PARK_IDS);
 assert.equal(await chooseAsset(),CRANIAL_GATE);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [CRANIAL_GATE,CRANIAL_PARK]){
  const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);
  assert.ok(starts.every(x=>inventoryFor(id).includes(x)));
  assert.ok(CRANIAL_IDS.every(x=>starts.includes(x)));
 }
 assert.equal(shortBone(CRANIAL_IDS[0]),'CRANIUM');assert.equal(shortBone(CRANIAL_IDS[1]),'MANDIBLE');
});
test('shared source-space placement and ANT full extent include skull and jaw',()=>{
 const [skull,jaw,c1,c2]=inventory(manifest,CRANIAL_PARK_IDS).map(sourceBox);
 assert.ok(skull.max[1]>jaw.max[1]&&skull.max[1]>c1.max[1]);
 assert.ok(c1.max[1]>c2.max[1]);
 for(const ids of [CRANIAL_GATE_IDS,CRANIAL_PARK_IDS])for(const scale of [4,8,16]){
  const region=extent({parts:inventory(manifest,ids).map(sourceBox),scale});
  for(const [width,height] of [[390,844],[844,390]]){
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
  }
 }
});
