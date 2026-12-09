import test from 'node:test';
import assert from 'node:assert/strict';
import {compositeOf} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
import {triangleIndex} from '../experiments/hoverbone-atlas/territory.mjs';
const part=(id,x)=>({id,positions:new Float32Array([x,0,0,x+.001,0,0,x,0,.001]),indices:new Uint32Array([0,1,2]),min:[x,0,0],max:[x+.001,0,.001]});
test('composite namespace preserves unique part triangles, coordinates and offsets',()=>{
 const a=part('a',0),b=part('b',1),source=triangleIndex([a,b]),{mesh,namespace,ranges}=compositeOf([a,b],source);
 assert.deepEqual(Array.from(mesh.indices),[0,1,2,3,4,5]);assert.equal(ranges[1].start,1);
 const q=[1.0002,0,.0002],hit=namespace.locate(mesh.id,q);
 assert.equal(hit.bone,'b');assert.equal(hit.tri,1);
 const point=namespace.point(mesh.id,hit.tri,hit.bary);
 assert.ok(Math.hypot(...point.map((v,i)=>v-q[i]))<1e-6);
 assert.equal(namespace.locate(mesh.id,[.5,0,0]),null);
 assert.equal(namespace.locate('b',q).tri,0);
 assert.throws(()=>namespace.point(mesh.id,2,[1,0,0]));
});
