import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAntRuntime,CAMERA_CANON} from '../experiments/hoverbone-atlas/ant-runtime.mjs';

const mock=()=>{const calls=[],state={explore:false,manual:false,amount:0,zoom:1};return {calls,state,beginDrag(...a){calls.push(['grab',...a]);return true;},dragTo(...a){calls.push(['drag',...a]);return true;},endDrag(){calls.push(['release']);},pan(...a){calls.push(['pan',...a]);},zoomBy(...a){calls.push(['zoom',...a]);},reset(){calls.push(['reset']);state.explore=false;}};};
const event=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,button:0,prevented:false,preventDefault(){this.prevented=true;}});
test('common runtime exclusively consumes exploration gestures, not ride input',()=>{
 const cam=mock(),r=createAntRuntime(cam),captures=[],canvas={setPointerCapture:id=>captures.push(id)};
 const a=event(1,100,200);assert.equal(r.pointerDown(a,canvas),false);assert.equal(a.prevented,false);
 assert.equal(r.pointerMove(a,390,844),false);assert.equal(r.pointerEnd(a),false);
 cam.state.explore=true;assert.equal(r.pointerDown(a,canvas),true);assert.deepEqual(captures,[1]);
 const b=event(1,120,220);assert.equal(r.pointerMove(b,390,844),true);assert.equal(b.prevented,true);
 assert.ok(cam.calls.some(x=>x[0]==='grab'));assert.ok(cam.calls.some(x=>x[0]==='drag'));
 assert.equal(r.pointerEnd(b),true);r.reset();assert.equal(cam.state.explore,false);
 assert.equal(r.pointerMove(b,390,844),false);
});
test('both hosts share transition eligibility and source entrypoint',()=>{
 const cam=mock(),r=createAntRuntime(cam),opts={riding:true,hasRider:true,directorActive:false};
 assert.equal(r.canExplore(opts),false);cam.state.manual=true;cam.state.amount=.9;assert.equal(r.canExplore(opts),false);
 cam.state.amount=1;assert.equal(r.canExplore(opts),true);assert.equal(r.canExplore({...opts,directorActive:true}),false);
 assert.equal(r.canExplore({...opts,hasRider:false}),false);assert.equal(r.canExplore({...opts,riding:false}),false);
 for(const file of ['continuum-app.mjs','induction-app.mjs']){
  const source=readFileSync(new URL('../experiments/hoverbone-atlas/'+file,import.meta.url),'utf8');
  assert.match(source,/from '\.\/ant-runtime\.mjs'/);
  assert.match(source,/antRuntime\.pointerDown/);assert.match(source,/antRuntime\.pointerMove/);assert.match(source,/antRuntime\.pointerEnd/);
  assert.match(source,/antRuntime\.canExplore/);assert.match(source,/antRuntime\.syncHud/);
  assert.doesNotMatch(source,/from '\.\/orbit-gestures\.mjs'/);
  assert.doesNotMatch(source,/from '\.\/ant-camera\.mjs'/);
 }
 assert.equal(CAMERA_CANON,'direct-orbit-027/canon-001');
});
