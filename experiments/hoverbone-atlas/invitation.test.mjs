import test from 'node:test';
import assert from 'node:assert/strict';
import {fitReveal,chooseDeparture} from './invitation.mjs';
const T={scale:1,faceSign:1,parts:[{min:[-1,-1,-1],max:[1,1,1],positions:[-1,-1,0,1,1,0,-1,1,0,1,-1,0]}],world:{ray:()=>null}};
const live={width:1200,height:800,frameSpan:3.25,anchorX:.5,anchorY:.5,target:{x:0,y:0,z:0},marrowDistance:1,zoom:1,marrowBasis:[1,0,0,0,1,0,0,0,1]};
test('front-facing frame scales for portrait and landscape',()=>{for(const [width,height] of [[390,844],[1200,800],[844,390]]){const a=fitReveal(T,{...live,width,height},[[.2,0,.9]]);assert.ok(a.camera.zoom>0);assert.ok(a.camera.marrowBasis[8]>0);assert.equal(a.seen,1);assert.equal(a.frontSeen,1);}});
test('departure only uses supported trace-free validated corridor',()=>{const t={...T,world:{ray:(p,d)=>({id:'bone',point:[p[0],0,p[2]],normal:[0,1,0]})}},spawns=[{name:'FRONTAL',spawn:{id:'bone',point:[0,0,0],normal:[0,1,0],forward:[0,0,1]}}];const a=chooseDeparture(t,spawns,[[3,0,0]],()=>({ok:true}));assert.ok(a);assert.equal(a.probedPoints,7);assert.ok(a.clearance>=.075);assert.equal(chooseDeparture(t,spawns,[],()=>({ok:false})),null);assert.equal(chooseDeparture(T,spawns,[],()=>({ok:true})),null);});
