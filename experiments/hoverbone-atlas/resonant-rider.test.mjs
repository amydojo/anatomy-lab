import test from 'node:test';
import assert from 'node:assert/strict';
import {createResonantRider,CAPACITY} from './resonant-rider.mjs';
import {createRider,STEP} from '../reincarnation/rider.mjs';
import {createPlant,step,launch,presetParams} from '../caster-overdrive/mechanics.mjs';
import {syntheticArena} from '../reincarnation/node-legacy.mjs';
const input=(i,p=.9)=>[{engaged:true,u:.85*Math.sin(i*STEP*2*Math.PI/p)},{engaged:true,u:.85*Math.sin(i*STEP*2*Math.PI/p+.3)}];
const idle=[{engaged:false,u:0},{engaged:false,u:0}];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
test('OFF identical to original rider on slab and wall',()=>{
 for(const wallZ of [null,.12]){const a=createResonantRider(syntheticArena({wallZ}),{enabled:false}),b=createRider(syntheticArena({wallZ}));for(let i=0;i<2400;i++){const u=input(i);a.step(u);b.step(u);assert.ok(same([a.m.q,a.m.v,a.m.ledger,a.stats,a.pose()],[b.m.q,b.m.v,b.m.ledger,b.stats,b.pose()]));}assert.equal(a.m.overdrive.stored,0);}
});
test('slab matches planar full and partial release',()=>{
 for(const fraction of [1,.55]){const a=createResonantRider(syntheticArena()),b=createPlant(presetParams('rider002'));let i=0;for(;i<60/STEP&&a.m.overdrive.stored<CAPACITY-1e-8;i++){const u=input(i);a.step(u);step(b,u,STEP);}
 assert.ok(a.m.overdrive.stored>CAPACITY-.01,'full '+a.m.overdrive.stored);assert.ok(Math.abs(a.m.overdrive.stored-b.overdrive.stored)<1e-6,'charge difference '+(a.m.overdrive.stored-b.overdrive.stored));
 assert.ok(a.launch({fraction}));assert.ok(launch(b,{fraction}));let error=0;
 for(let j=0;j<1200;j++){a.step(idle);step(b,idle,STEP);error=Math.max(error,...a.m.v.map((v,k)=>Math.abs(v-b.v[k])));}
 assert.ok(error<1e-7,'velocity '+error);assert.ok(Math.abs(a.m.overdrive.delivered-b.overdrive.delivered)<1e-6);assert.ok(Math.abs(a.audit().closure)<.1,'closure '+a.audit().closure);assert.equal(a.stats.rejected,0);
 }
});
test('wall stops discharge and retains reserve',()=>{
 const a=createResonantRider(syntheticArena({wallZ:.12}));const r=a.m.overdrive;
 r.stored=CAPACITY;r.harvested=CAPACITY;a.m.ledger.rolling=CAPACITY;a.m.ledger.work=CAPACITY;
 assert.ok(a.launch());let worst=-Infinity;
 for(let i=0;i<1200;i++){a.step(idle);worst=Math.max(worst,a.intrusion());if(r.contactStops)break;}
 assert.ok(r.contactStops>0,'wall stop');assert.equal(r.boost,false);assert.ok(r.stored>0);assert.ok(worst<=1e-6,'intrusion '+worst);assert.ok(a.stats.impact>0);assert.ok(Math.abs(r.harvested-r.stored-r.delivered-r.loss)<1e-6);assert.ok(Math.abs(a.audit().closure)<.1,'closure '+a.audit().closure);
});
