import assert from 'node:assert/strict';
import {simulate,createPlant,step,energy} from './physics.mjs';
const still=simulate({passive:true});assert.equal(still.distance,0);assert.equal(still.work,0);assert.equal(still.energy,0);
const iso=simulate({ratio:1,phase:0}),anis=simulate({ratio:5,phase:0});assert.ok(anis.distance>iso.distance*8, 'anisotropic pad should materially alter displacement');assert.ok(anis.distance>.5, 'rider action must produce translation');
const quarter=simulate({phase:Math.PI/2});assert.ok(Math.abs(anis.distance-quarter.distance)>.1, 'phase matters');
const h120=simulate({dt:1/120}),h240=simulate({dt:1/240});const rel=Math.abs(h120.distance-h240.distance)/h240.distance;assert.ok(rel<.15,'integration rates converge within 15%');
for(const r of [h120,h240])assert.ok(Math.abs(r.work-r.loss-r.energy)<.01*r.work, 'energy budget within 1% under explicit integration');
const ride=createPlant();for(let i=0;i<240;i++)step(ride,[Math.sin(i/20),-Math.sin(i/20)],1/240);const before={x:ride.s.x,vx:ride.s.vx,elastic:.5*ride.p.stiffness*(ride.s.theta[0]-ride.s.theta[1])**2};for(let i=0;i<1440;i++)step(ride,[0,0],1/240);const after=energy(ride);assert.ok(after<.001,'release should relax to near rest');assert.ok(Math.abs(ride.s.x-before.x)>0,'momentum must evolve after release');
console.log(JSON.stringify({status:'PASS',passive:still,anisotropic:anis,isotropic:iso,phase90:quarter,integration120:h120,integration240:h240,relativeDisplacementDifference:rel,release:{before,afterX:ride.s.x,afterEnergy:after}},null,2));