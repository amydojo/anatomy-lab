import test from 'node:test';
import assert from 'node:assert/strict';
import {senseLink,drawField} from './field.mjs';
const make=()=>({p:{linkStiffness:120,maxDeck:35,torqueLimit:64},q:[0,0,0,.4,-.1],v:[0,0,0,2,0],torque:[64,32]});
test('mechanical signals and sign',()=>{const m=make(),s=senseLink(m);assert.equal(s.energy,15);assert.equal(s.power,120);assert.equal(s.saturation[0],1);assert.equal(s.saturation[1],.5);m.v[3]=-2;assert.equal(senseLink(m).power,-120);m.q[3]=m.q[4];assert.equal(senseLink(m).energy,0);});
test('drawing does not mutate plant or touch state',()=>{for(const mode of ['A','B','C'])for(const a of [true,false])for(const b of [true,false])for(const rate of [-2,0,2]){const m=make();m.v[3]=rate;const t=[{active:a,ax:260,ay:300,x:.4,u:.7},{active:b,ax:80,ay:300,x:.4,u:-.7}];const before=JSON.stringify([m,t]);const gradient={addColorStop(){}};const g=new Proxy({createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??((...args)=>{assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)));}),set:(o,k,v)=>(o[k]=v,true)});drawField(g,m,t,80,mode);assert.equal(JSON.stringify([m,t]),before);}});
