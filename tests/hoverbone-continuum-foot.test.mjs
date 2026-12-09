import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expandedInventory,UNITY_ROOT,UNITY_MANIFEST_SHA,FOOT_IDS,FOOT_GATE_IDS,FOOT_PARK_IDS,FOOT_ENTRY_IDS,HAND_GATE_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,FOOT_GATE,FOOT_PARK,HAND_GATE,TERRITORIES,shortBone,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const root=new URL('../assets/atlas/vhf/',import.meta.url),axis=JSON.parse(readFileSync(new URL('axis/v1/manifest.json',root),'utf8')),bytes=readFileSync(new URL('unity/v1/manifest.json',root)),unity=JSON.parse(bytes);
const hash=b=>createHash('sha256').update(b).digest('hex');
test('FOOT GATE completes every source label exactly once and checks exact mesh bytes',()=>{
 assert.equal(hash(bytes),UNITY_MANIFEST_SHA);
 assert.deepEqual([...FOOT_IDS].sort(),unity.structures.filter(s=>s.region.startsWith('FOOT_')).map(s=>s.id).sort());
 assert.deepEqual([...FOOT_GATE_IDS].sort(),unity.structures.map(s=>s.id).sort());
 const all=expandedInventory(axis,unity,FOOT_GATE_IDS),park=expandedInventory(axis,unity,FOOT_PARK_IDS);
 assert.equal(all.length,143);assert.equal(all.filter(s=>s.root===UNITY_ROOT).length,82);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),6070400);assert.equal(all.reduce((n,s)=>n+s.bytes,0),109371976);
 assert.equal(park.length,38);assert.equal(park.reduce((n,s)=>n+s.triangles,0),935996);assert.equal(park.reduce((n,s)=>n+s.bytes,0),16876460);
 for(const s of all){const b=readFileSync(new URL((s.root===UNITY_ROOT?'unity':'axis')+'/v1/'+s.file,root));assert.equal(b.length,s.bytes);assert.equal(hash(b),s.sha256);}
});
test('bounded foot entries, labels and previous archive identities remain valid',async()=>{
 assert.deepEqual(inventoryFor(HAND_GATE),HAND_GATE_IDS);assert.deepEqual(inventoryFor(FOOT_GATE),FOOT_GATE_IDS);assert.deepEqual(inventoryFor(FOOT_PARK),FOOT_PARK_IDS);
 assert.deepEqual(FOOT_GATE_IDS.filter(id=>!HAND_GATE_IDS.includes(id)),FOOT_IDS);assert.equal(await chooseAsset(),FOOT_PARK);
 assert.equal(FOOT_ENTRY_IDS.length,20);assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [FOOT_GATE,FOOT_PARK]){const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);assert.ok(starts.every(x=>inventoryFor(id).includes(x)));assert.ok(FOOT_ENTRY_IDS.every(x=>starts.includes(x)));}
 assert.equal(shortBone('bonehub-vhf-phalange_foot_3_left'),'TOE 3 L');assert.equal(shortBone('bonehub-vhf-metatarsal_5_right'),'METATARSAL 5 R');assert.equal(shortBone('bonehub-vhf-medial_cuneiform_left'),'MEDIAL CUNEIFORM L');
});
test('shared ANT frames the complete recovered world and foot park',()=>{
 for(const ids of [FOOT_GATE_IDS,FOOT_PARK_IDS])for(const scale of [4,8,16])for(const [width,height] of [[390,844],[844,390]]){
  const region=extent({parts:expandedInventory(axis,unity,ids).map(sourceBox),scale});
  const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
  const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
  for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
 }
});
