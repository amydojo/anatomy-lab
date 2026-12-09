import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,BASIN_IDS,GATE_IDS,SHOULDER_IDS,SHOULDER_PARK_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,GATE,SHOULDER_PARK,BASIN,FEMUR_GATE,TERRITORIES,shortBone,CRANIAL_GATE,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('GATE adds exactly four shoulder meshes without changing BASIN inventory',async()=>{
 const all=inventory(manifest,GATE_IDS),park=inventory(manifest,SHOULDER_PARK_IDS);
 assert.equal(all.length,57);assert.equal(park.length,24);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),3009956);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),54220548);
 assert.deepEqual(inventoryFor(GATE),GATE_IDS);
 assert.deepEqual(inventoryFor(BASIN),BASIN_IDS);
 assert.deepEqual(inventoryFor(SHOULDER_PARK),SHOULDER_PARK_IDS);
 assert.deepEqual(GATE_IDS.filter(id=>!BASIN_IDS.includes(id)),SHOULDER_IDS);
 assert.ok(SHOULDER_PARK_IDS.every(id=>GATE_IDS.includes(id)));
 assert.equal(await chooseAsset(),CRANIAL_GATE);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [GATE,SHOULDER_PARK]){
  const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);
  assert.ok(starts.every(x=>inventoryFor(id).includes(x)));
  assert.ok(SHOULDER_IDS.every(x=>starts.includes(x)));
 }
 assert.equal(shortBone(SHOULDER_IDS[0]),'CLAVICLE L');assert.equal(shortBone(SHOULDER_IDS[1]),'CLAVICLE R');
 assert.equal(shortBone(SHOULDER_IDS[2]),'SCAPULA L');assert.equal(shortBone(SHOULDER_IDS[3]),'SCAPULA R');
});
test('source shoulder girdles are bilateral; ANT fits expanded source bounds',()=>{
 const bones=inventory(manifest,SHOULDER_IDS).map(sourceBox),center=p=>(p.min[0]+p.max[0])/2;
 assert.ok(center(bones[0])<center(bones[1]));assert.ok(center(bones[2])<center(bones[3]));
 for(const ids of [GATE_IDS,SHOULDER_PARK_IDS])for(const scale of [4,8,16]){
  const region=extent({parts:inventory(manifest,ids).map(sourceBox),scale});
  for(const [width,height] of [[390,844],[844,390]]){
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
  }
 }
});
