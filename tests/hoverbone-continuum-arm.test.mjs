import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inventory,expandedInventory,UNITY_MANIFEST_SHA,UNITY_ROOT,ARM_IDS,ARM_GATE_IDS,ARM_PARK_IDS,CRANIAL_GATE_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,ARM_GATE,ARM_PARK,CRANIAL_GATE,TERRITORIES,shortBone,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const root=new URL('../assets/atlas/vhf/',import.meta.url);
const axis=JSON.parse(readFileSync(new URL('axis/v1/manifest.json',root),'utf8'));
const bytes=readFileSync(new URL('unity/v1/manifest.json',root)),unity=JSON.parse(bytes);
const hash=b=>createHash('sha256').update(b).digest('hex');
test('recovered manifest and every selected geometry file match pinned content',()=>{
 assert.equal(hash(bytes),UNITY_MANIFEST_SHA);
 const entries=expandedInventory(axis,unity,ARM_GATE_IDS);
 assert.equal(entries.length,67);
 for(const s of entries){
  const file=readFileSync(new URL((s.root===UNITY_ROOT?'unity':'axis')+'/v1/'+s.file,root));
  assert.equal(file.length,s.bytes);assert.equal(hash(file),s.sha256);
 }
 assert.equal(entries.filter(s=>s.root===UNITY_ROOT).length,6);
 assert.equal(entries.reduce((n,s)=>n+s.triangles,0),4815008);
 assert.equal(entries.reduce((n,s)=>n+s.bytes,0),86717992);
 const park=expandedInventory(axis,unity,ARM_PARK_IDS);
 assert.equal(park.length,12);assert.equal(park.reduce((n,s)=>n+s.bytes,0),15569152);
 assert.equal(park.reduce((n,s)=>n+s.triangles,0),864456);
});
test('expanded provider rejects mismatched source, tampered shared entries and incorrect reused routes',()=>{
 const altered=()=>structuredClone(unity);
 let u=altered();u.subject='other';assert.throws(()=>expandedInventory(axis,u,ARM_IDS),/specimen mismatch/);
 u=altered();u.structures.find(s=>s.reused).sha256='0'.repeat(64);assert.throws(()=>expandedInventory(axis,u,ARM_IDS),/Reused source mismatch/);
 u=altered();u.structures.find(s=>ARM_IDS.includes(s.id)).reused=true;assert.throws(()=>expandedInventory(axis,u,ARM_IDS));
 u=altered();u.structures.find(s=>ARM_IDS.includes(s.id)).source_url='https://example.org/mesh';assert.throws(()=>expandedInventory(axis,u,ARM_IDS),/asset origin/);
 assert.throws(()=>expandedInventory(axis,unity,[ARM_IDS[0],ARM_IDS[0]]),/Invalid inventory/);
});
test('arm territories retain legacy identities, entries and camera extent',async()=>{
 assert.deepEqual(inventoryFor(CRANIAL_GATE),CRANIAL_GATE_IDS);
 assert.deepEqual(inventoryFor(ARM_GATE),ARM_GATE_IDS);
 assert.deepEqual(ARM_GATE_IDS.filter(id=>!CRANIAL_GATE_IDS.includes(id)),ARM_IDS);
 assert.equal(await chooseAsset(),ARM_GATE);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 assert.deepEqual(ARM_IDS.map(shortBone),['HUMERUS L','RADIUS L','ULNA L','HUMERUS R','RADIUS R','ULNA R']);
 for(const id of [ARM_GATE,ARM_PARK]){
  const starts=entryBones(id);assert.equal(starts.length,new Set(starts).size);
  assert.ok(starts.every(x=>inventoryFor(id).includes(x)));
  assert.ok(ARM_IDS.every(x=>starts.includes(x)));
  const meshes=expandedInventory(axis,unity,inventoryFor(id)).map(sourceBox);
  for(const scale of [4,8,16])for(const [width,height] of [[390,844],[844,390]]){
   const region=extent({parts:meshes,scale});
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
  }
 }
 const a=inventory(unity,ARM_IDS).map(sourceBox),center=b=>(b.min[0]+b.max[0])/2;
 for(let i=0;i<3;i++)assert.ok(center(a[i])<center(a[i+3]));
});
