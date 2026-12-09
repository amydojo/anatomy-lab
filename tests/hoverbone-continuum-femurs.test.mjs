import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,GATE_IDS,FEMUR_IDS,FEMUR_GATE_IDS,LEG_PARK_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,FEMUR_GATE,LEG_PARK,GATE,TERRITORIES,shortBone,CRANIAL_GATE,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('FEMUR GATE adds both original femurs and preserves earlier inventory identities',async()=>{
 const all=inventory(manifest,FEMUR_GATE_IDS),legs=inventory(manifest,LEG_PARK_IDS);
 assert.equal(all.length,59);assert.equal(legs.length,5);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),3511308);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),63246384);
 assert.equal(legs.reduce((n,s)=>n+s.triangles,0),1259240);
 assert.deepEqual(inventoryFor(FEMUR_GATE),FEMUR_GATE_IDS);
 assert.deepEqual(inventoryFor(GATE),GATE_IDS);
 assert.deepEqual(inventoryFor(LEG_PARK),LEG_PARK_IDS);
 assert.deepEqual(FEMUR_GATE_IDS.filter(id=>!GATE_IDS.includes(id)),FEMUR_IDS);
 assert.equal(await chooseAsset(),CRANIAL_GATE);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [FEMUR_GATE,LEG_PARK]){
  const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);
  assert.ok(starts.every(x=>inventoryFor(id).includes(x)));
  assert.ok(FEMUR_IDS.every(x=>starts.includes(x)));
 }
 assert.equal(shortBone(FEMUR_IDS[0]),'FEMUR L');assert.equal(shortBone(FEMUR_IDS[1]),'FEMUR R');
});
test('source femurs preserve bilateral and inferior placement; ANT fits larger source bounds',()=>{
 const bones=inventory(manifest,FEMUR_IDS).map(sourceBox),hips=inventory(manifest,['bonehub-vhf-hip_left','bonehub-vhf-hip_right']).map(sourceBox);
 const center=p=>(p.min[0]+p.max[0])/2;
 assert.ok(center(bones[0])<center(bones[1]));
 assert.ok(bones.every((p,i)=>p.min[1]<hips[i].min[1]));
 for(const ids of [FEMUR_GATE_IDS,LEG_PARK_IDS])for(const scale of [4,8,16]){
  const region=extent({parts:inventory(manifest,ids).map(sourceBox),scale});
  for(const [width,height] of [[390,844],[844,390]]){
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
  }
 }
});
