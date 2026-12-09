import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expandedInventory,UNITY_ROOT,UNITY_MANIFEST_SHA,HAND_IDS,HAND_GATE_IDS,HAND_PARK_IDS,HAND_ENTRY_IDS,LEG_GATE_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,HAND_GATE,HAND_PARK,LEG_GATE,TERRITORIES,shortBone,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const root=new URL('../assets/atlas/vhf/',import.meta.url),axis=JSON.parse(readFileSync(new URL('axis/v1/manifest.json',root),'utf8')),bytes=readFileSync(new URL('unity/v1/manifest.json',root)),unity=JSON.parse(bytes);
const hash=b=>createHash('sha256').update(b).digest('hex');
test('all recovered hand meshes and wrist context retain exact source bytes',()=>{
 assert.equal(hash(bytes),UNITY_MANIFEST_SHA);
 assert.deepEqual([...HAND_IDS].sort(),unity.structures.filter(s=>s.region.startsWith('HAND_')).map(s=>s.id).sort());
 const all=expandedInventory(axis,unity,HAND_GATE_IDS),park=expandedInventory(axis,unity,HAND_PARK_IDS);
 assert.equal(all.length,109);assert.equal(all.filter(s=>s.root===UNITY_ROOT).length,48);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),5585296);assert.equal(all.reduce((n,s)=>n+s.bytes,0),100614564);
 assert.equal(park.length,40);assert.equal(park.reduce((n,s)=>n+s.triangles,0),459972);assert.equal(park.reduce((n,s)=>n+s.bytes,0),8309380);
 for(const s of park){const b=readFileSync(new URL((s.root===UNITY_ROOT?'unity':'axis')+'/v1/'+s.file,root));assert.equal(b.length,s.bytes);assert.equal(hash(b),s.sha256);}
});
test('bounded entry candidates and archive namespaces remain valid',async()=>{
 assert.deepEqual(inventoryFor(LEG_GATE),LEG_GATE_IDS);assert.deepEqual(inventoryFor(HAND_GATE),HAND_GATE_IDS);assert.deepEqual(inventoryFor(HAND_PARK),HAND_PARK_IDS);
 assert.deepEqual(HAND_GATE_IDS.filter(id=>!LEG_GATE_IDS.includes(id)),HAND_IDS);assert.equal(await chooseAsset(),HAND_PARK);
 assert.equal(HAND_ENTRY_IDS.length,18);assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [HAND_GATE,HAND_PARK]){const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);assert.ok(starts.every(x=>inventoryFor(id).includes(x)));assert.ok(HAND_ENTRY_IDS.every(x=>starts.includes(x)));}
 assert.equal(shortBone('bonehub-vhf-phalange_hand_3_left'),'DIGIT 3 L');assert.equal(shortBone('bonehub-vhf-metacarpal_5_right'),'METACARPAL 5 R');
});
test('shared ANT frames both territory extents',()=>{
 for(const ids of [HAND_GATE_IDS,HAND_PARK_IDS])for(const scale of [4,8,16])for(const [width,height] of [[390,844],[844,390]]){
  const region=extent({parts:expandedInventory(axis,unity,ids).map(sourceBox),scale});
  const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
  const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
  for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
 }
});
