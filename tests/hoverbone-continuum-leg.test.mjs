import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expandedInventory,UNITY_MANIFEST_SHA,UNITY_ROOT,LOWER_LEG_IDS,LEG_GATE_IDS,KNEE_PARK_IDS,ARM_GATE_IDS,FEMUR_IDS,LEG_PARK_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,LEG_GATE,KNEE_PARK,ARM_GATE,LEG_PARK,TERRITORIES,shortBone,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const root=new URL('../assets/atlas/vhf/',import.meta.url),axis=JSON.parse(readFileSync(new URL('axis/v1/manifest.json',root),'utf8')),bytes=readFileSync(new URL('unity/v1/manifest.json',root)),unity=JSON.parse(bytes);
const hash=b=>createHash('sha256').update(b).digest('hex');
test('leg gate and knee park use exact recovered source files',()=>{
 assert.equal(hash(bytes),UNITY_MANIFEST_SHA);
 const all=expandedInventory(axis,unity,LEG_GATE_IDS),park=expandedInventory(axis,unity,KNEE_PARK_IDS);
 assert.equal(all.length,73);assert.equal(all.filter(s=>s.root===UNITY_ROOT).length,12);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),5306228);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),95564436);
 assert.equal(park.length,8);assert.equal(park.reduce((n,s)=>n+s.triangles,0),992572);assert.equal(park.reduce((n,s)=>n+s.bytes,0),17872280);
 for(const s of park){const b=readFileSync(new URL((s.root===UNITY_ROOT?'unity':'axis')+'/v1/'+s.file,root));assert.equal(b.length,s.bytes);assert.equal(hash(b),s.sha256);}
});
test('new territory namespaces preserve old archives and candidate identities',async()=>{
 assert.deepEqual(inventoryFor(ARM_GATE),ARM_GATE_IDS);assert.deepEqual(inventoryFor(LEG_PARK),LEG_PARK_IDS);
 assert.deepEqual(inventoryFor(LEG_GATE),LEG_GATE_IDS);assert.deepEqual(inventoryFor(KNEE_PARK),KNEE_PARK_IDS);
 assert.deepEqual(LEG_GATE_IDS.filter(id=>!ARM_GATE_IDS.includes(id)),LOWER_LEG_IDS);
 assert.deepEqual(KNEE_PARK_IDS,[...FEMUR_IDS,...LOWER_LEG_IDS]);assert.equal(await chooseAsset(),LEG_GATE);
 assert.deepEqual(LOWER_LEG_IDS.map(shortBone),['TIBIA L','FIBULA L','PATELLA L','TIBIA R','FIBULA R','PATELLA R']);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 for(const id of [LEG_GATE,KNEE_PARK]){const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);assert.ok(starts.every(x=>inventoryFor(id).includes(x)));assert.ok(LOWER_LEG_IDS.every(x=>starts.includes(x)));}
});
test('ANT framing and clipping cover the extended source extent',()=>{
 for(const ids of [LEG_GATE_IDS,KNEE_PARK_IDS])for(const scale of [4,8,16])for(const [width,height] of [[390,844],[844,390]]){
  const region=extent({parts:expandedInventory(axis,unity,ids).map(sourceBox),scale});
  const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
  const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
  for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
 }
});
