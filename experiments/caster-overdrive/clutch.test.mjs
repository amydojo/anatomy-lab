import test from 'node:test';
import assert from 'node:assert/strict';
import {createClutch,updateClutch,cancelClutch} from './clutch.mjs';
const pair=(x,y,u=0)=>[{active:true,px:x,u},{active:true,px:y,u:-u}];
const tick=(s,x,y,u=0,dt=1/60)=>updateClutch(s,pair(x,y,u),dt,400,true);
test('vertical pumping and common sideways steering never engage',()=>{
 const s=createClutch();tick(s,300,100);
 for(let i=0;i<600;i++){const a=Math.sin(i*.05)*50;assert.equal(tick(s,300+a,100+a,Math.sin(i*.4)),null);}
});
test('unilateral outward motion does not engage',()=>{
 const s=createClutch();tick(s,300,100);
 for(let i=0;i<100;i++)assert.equal(tick(s,300+i,100,.8),null);
});
test('stretch and recoil during pumping, no hold or anchor return',()=>{
 const s=createClutch();tick(s,300,100);
 assert.equal(tick(s,313,88,1).type,'engage');
 tick(s,335,72,-1);const e=tick(s,329,76,1);
 assert.equal(e.type,'release');assert.ok(e.depth>.8&&e.fraction>.8&&e.powerScale>.8);
 assert.equal(tick(s,327,78,.9),null);
});
test('shallow slow recoil allocates less than deep snap',()=>{
 const a=createClutch(),b=createClutch();tick(a,300,100);tick(b,300,100);
 tick(a,312,88);tick(b,340,60);
 const small=tick(a,309,91,.8,.1),large=tick(b,332,68,-.8,.016);
 assert.equal(small.type,'release');assert.equal(large.type,'release');assert.ok(small.fraction<large.fraction&&small.powerScale<large.powerScale);
});
test('disengagement and lost contact cancel rather than fire',()=>{
 const s=createClutch();tick(s,300,100);tick(s,320,80);
 const p=pair(300,100);p[1].active=false;assert.equal(updateClutch(s,p,.016,400,true),null);assert.equal(s.armed,false);
 assert.equal(tick(s,300,100),null);tick(s,320,80);
 assert.equal(updateClutch(s,pair(300,100),.016,400,false),null);assert.equal(s.active,false);
});
