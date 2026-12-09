import test from 'node:test';
import assert from 'node:assert/strict';
import {createAntCamera,screenGrab} from '../experiments/hoverbone-atlas/ant-camera.mjs';
import {createOrbitGestures} from '../experiments/hoverbone-atlas/orbit-gestures.mjs';
import {project} from '../experiments/hoverbone-atlas/continuity.mjs';
const T={scale:8,parts:[{min:[-.6,-.3,-.2],max:[.6,.3,.2]}],world:{ray:()=>null}};
const live={width:390,height:844,frameSpan:3.25,target:{x:1,y:0,z:0},marrowBasis:[1,0,0,0,1,0,0,0,1],marrowDistance:.5,zoom:15,anchorX:.5,anchorY:.5};
const p=[1,0,0],make=()=>{const a=createAntCamera();a.toggle();for(let i=0;i<60;i++)a.frame(live,T,p,1/60);a.setExplore(true);return a;};
test('camera edits persist when returning to ride without changing live camera',()=>{
 const a=make(),snapshot=structuredClone(live),base=a.frame(live,T,p,.016);
 a.orbit(.7,.3);a.zoomBy(2);a.pan(.1,-.1);
 const edited=a.frame(live,T,p,.016);
 assert.notDeepEqual(edited.marrowBasis,base.marrowBasis);
 assert.equal(a.state.zoom,2);assert.ok(Math.abs(a.state.offset[0]-.1)<1e-8);assert.ok(Math.abs(a.state.offset[1]+.07)<1e-8);
 a.setExplore(false);
 assert.deepEqual(a.frame(live,T,p,.016),edited);
 a.orbit(1,1);a.zoomBy(2);a.pan(1,1);
 assert.deepEqual(a.frame(live,T,p,.016),edited);
 assert.deepEqual(live,snapshot);
});
test('find and fit recover rider and whole anatomy at extreme zoom',()=>{
 const a=make();a.zoomBy(50);a.pan(4,-3);a.frame(live,T,p,.016);
 assert.equal(a.state.zoom,12);assert.ok(a.find(p));
 const c=a.frame(live,T,p,.016),q=project(c,p,390,844);
 assert.ok(Math.abs(q[0]-.5)<1e-8);assert.ok(Math.abs(q[1]-.53)<1e-8);
 a.fit();a.frame(live,T,p,.016);
 assert.equal(a.state.zoom,1);assert.deepEqual(a.state.offset,[0,0]);
});
test('gesture interpreter separates orbit from pinch/pan and clears canceled pointers',()=>{
 const calls=[],a={beginDrag:(...x)=>{calls.push(['begin',...x]);return true;},dragTo:(...x)=>{calls.push(['orbit',...x]);return true;},endDrag:()=>calls.push(['end']),zoomBy:(...x)=>calls.push(['zoom',...x]),pan:(...x)=>calls.push(['pan',...x])},g=createOrbitGestures(a);
 assert.ok(g.down(1,100,100));g.move(1,120,110,390,844);
 assert.equal(calls.at(-1)[0],'orbit');assert.ok(g.down(2,200,110));assert.equal(g.down(3,300,100),false);
 g.move(2,240,130,390,844);assert.deepEqual(calls.slice(-2).map(x=>x[0]),['zoom','pan']);assert.ok(calls.at(-2)[1]>1);
 g.up(2);g.move(1,130,120,390,844);assert.equal(calls.at(-1)[0],'orbit');g.clear();assert.equal(g.count,0);assert.equal(g.move(1,200,200,390,844),false);
});

test('grabbed point follows the finger and orbit does not refit the lens',()=>{
 const a=make(),before=a.frame(live,T,p,.016);
 const x=174,y=420,point=screenGrab(before,x/390,y/844,T.world,6);
 assert.ok(a.beginDrag(x,y,390,844));
 assert.equal(a.state.grabbed,true);
 for(const [xx,yy] of [[194,440],[232,480],[211,449],[156,398]]){
  assert.ok(a.dragTo(xx,yy,390,844));
  const c=a.frame(live,T,p,.016),q=project(c,point,390,844);
  assert.ok(Math.abs(q[0]*390-xx)<.001);
  assert.ok(Math.abs(q[1]*844-yy)<.001);
  assert.ok(Math.abs(c.zoom-before.zoom)<1e-9);
  assert.ok(Math.abs(c.marrowDistance-before.marrowDistance)<1e-9);
 }
 a.endDrag();assert.equal(a.state.grabbed,false);assert.equal(a.state.lensLocked,true);
 a.setExplore(false);const c=a.frame(live,T,p,.016);assert.ok(Math.abs(c.zoom-before.zoom)<1e-9);
});
test('two-finger transition releases stale grab and remaining finger re-grabs at its last position',()=>{
 const a=make(),g=createOrbitGestures(a);a.frame(live,T,p,.016);
 g.down(1,160,400);g.move(1,174,409,390,844);assert.equal(a.state.grabbed,true);
 g.down(2,230,430);assert.equal(a.state.grabbed,false);
 g.move(2,270,440,390,844);g.up(2);assert.equal(a.state.grabbed,false);
 g.move(1,185,418,390,844);assert.equal(a.state.grabbed,true);
 g.clear();assert.equal(a.state.grabbed,false);assert.equal(g.count,0);
});
