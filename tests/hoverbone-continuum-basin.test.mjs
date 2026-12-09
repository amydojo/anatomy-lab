import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inventory,AXIS_IDS,BASIN_IDS,PELVIS_IDS,sourceBox} from '../experiments/hoverbone-atlas/continuum-territory.mjs';
import {inventoryFor,entryBones,BASIN,PELVIS,AXIS,TERRITORIES,shortBone} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {extent,fitOverview,overviewClip} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/axis/v1/manifest.json',import.meta.url),'utf8'));
test('BASIN retains AXIS and adds exactly two source hip meshes',()=>{
 const all=inventory(manifest,BASIN_IDS);
 assert.equal(all.length,53);assert.equal(all.reduce((n,s)=>n+s.triangles,0),2637860);
 assert.equal(all.reduce((n,s)=>n+s.bytes,0),47519824);
 assert.deepEqual(inventoryFor(AXIS),AXIS_IDS);assert.deepEqual(inventoryFor(BASIN),BASIN_IDS);
 assert.deepEqual(inventoryFor(PELVIS),PELVIS_IDS);assert.equal(PELVIS_IDS.length,3);
 assert.ok(AXIS_IDS.every(id=>BASIN_IDS.includes(id)));
 assert.notEqual(TERRITORIES[PELVIS].part,TERRITORIES[BASIN].part);
 const starts=entryBones(BASIN);assert.equal(new Set(starts).size,starts.length);
 assert.ok(PELVIS_IDS.every(id=>starts.includes(id)));
 assert.equal(shortBone('bonehub-vhf-hip_left'),'HIP L');assert.equal(shortBone('bonehub-vhf-hip_right'),'HIP R');
});
test('pelvis source placement is bilateral, ANT fits both territory extents',()=>{
 const p=inventory(manifest,PELVIS_IDS).map(sourceBox),center=x=>(x.min[0]+x.max[0])/2;
 assert.ok(center(p[1])<center(p[0])&&center(p[2])>center(p[0]));
 for(const ids of [BASIN_IDS,PELVIS_IDS])for(const scale of [4,8,16]){
  const region=extent({parts:inventory(manifest,ids).map(sourceBox),scale});
  for(const [width,height] of [[390,844],[844,390]]){
   const live={width,height,frameSpan:3.25,target:{x:0,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
   const c=fitOverview(live,region,[0,.6,.8]),clip=overviewClip(c,region);
   for(const q of region.corners){const [x,y,d]=project(c,q,width,height);assert.ok(x>=0&&x<=1&&y>=0&&y<=1&&d>clip.near&&d<clip.far);}
  }
 }
});
