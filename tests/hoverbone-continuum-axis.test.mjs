import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,COLUMN_IDS,AXIS_IDS,THORAX_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {AXIS,THORAX,PILOT,BASIN,GATE,FEMUR_GATE,inventoryFor,entryBones,TERRITORIES,CRANIAL_GATE,chooseAsset} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('AXIS preserves all 51 original source structures, including L6',async()=>{
 const all=inventory(manifest,AXIS_IDS),column=inventory(manifest,COLUMN_IDS);
 assert.equal(all.length,51);assert.equal(column.length,26);
 assert.equal(all.reduce((n,s)=>n+s.triangles,0),2071416);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),37322384);
 assert.deepEqual(inventoryFor(AXIS),AXIS_IDS);
 assert.deepEqual(inventoryFor(THORAX),THORAX_IDS);
 assert.equal(inventoryFor(PILOT).length,9);
 assert.equal(await chooseAsset(),CRANIAL_GATE);
 assert.equal(new Set(Object.values(TERRITORIES).map(t=>t.part)).size,Object.keys(TERRITORIES).length);
 assert.equal(new Set(entryBones(AXIS)).size,entryBones(AXIS).length);
 assert.ok(entryBones(AXIS).every(id=>AXIS_IDS.includes(id)));
 const centers=column.map(s=>(s.min[2]+s.max[2])/2);
 assert.ok(centers.every((v,i)=>i===0||v<centers[i-1]));
});
test('ANT fits actual AXIS bounds and avoids far-plane clipping at every supported preset',()=>{
 const parts=inventory(manifest,AXIS_IDS).map(sourceBox);
 for(const scale of [4,8,16]){
  const region=extent({parts,scale});
  for(const [width,height] of [[390,844],[844,390]]){
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const p of region.corners){const [x,y,d]=project(c,p,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1);assert.ok(d>clip.near&&d<clip.far);}
  }
 }
});
