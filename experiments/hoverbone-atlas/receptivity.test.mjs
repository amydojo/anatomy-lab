import test from 'node:test';
import assert from 'node:assert/strict';
import {createResonance,advanceResonance,drawResonance,regulationLabel,resetResonance} from './receptivity.mjs';
const m=()=>({p:{linkStiffness:40,maxDeck:35,mass:33,torqueLimit:101},q:[0,0,0,.2,-.2],v:[2,0,0,1,-1],torque:[20,-20],overdrive:{enabled:true,stored:0,launches:0,boost:false,output:0,delivered:0,remaining:0}});
const fingers=()=>[{active:true,px:300,y:220,u:.4},{active:true,px:100,y:250,u:-.4}];
const tick=(s,p,t,c={},r=null)=>advanceResonance(s,p,t,c,r,1/60);
test('thresholds exact; no premature FULL or READY, no false armed',()=>{const s=createResonance(),p=m(),t=fingers();for(const [j,label] of [[0,'CHARGE'],[399.99,'CHARGE'],[400,'READY / STRETCH'],[799.9,'READY / STRETCH'],[800,'FULL / STRETCH']]){p.overdrive.stored=j;tick(s,p,t);assert.equal(regulationLabel(s,p.overdrive),label);}tick(s,p,t,{armed:true,tension:.3});assert.equal(regulationLabel(s,p.overdrive),'LET GO');p.v[0]=8;tick(s,p,t,{armed:true});assert.equal(s.ready,false);assert.equal(s.armed,false);});
test('release and early catch independent of boost end',()=>{const s=createResonance(),p=m(),t=fingers();p.overdrive.stored=800;tick(s,p,t,{armed:true});const points=t.map(x=>[x.px,x.y]);t.forEach(x=>x.active=false);p.overdrive.launches++;p.overdrive.boost=true;p.overdrive.output=430;tick(s,p,t,{}, {points,depth:1});assert.equal(regulationLabel(s,p.overdrive),'RELEASE');t[0].active=true;tick(s,p,t);assert.equal(s.returning,true);t[1].active=true;tick(s,p,t);assert.equal(s.phase,'catch');assert.equal(regulationLabel(s,p.overdrive),'CAUGHT / FLOW');for(let i=0;i<30;i++)tick(s,p,t);assert.equal(s.returning,false);assert.equal(p.overdrive.boost,true);});
test('end and contact stop invite touch, cancellation does not invent launch',()=>{const s=createResonance(),p=m(),t=fingers();tick(s,p,t);t.forEach(x=>x.active=false);tick(s,p,t);assert.equal(s.returning,false);p.overdrive.launches++;p.overdrive.boost=true;tick(s,p,t);p.overdrive.boost=false;p.overdrive.contactStops=1;tick(s,p,t);assert.equal(regulationLabel(s,p.overdrive),'RECONTACT');t.forEach(x=>x.active=true);tick(s,p,t);assert.equal(s.phase,'catch');resetResonance(s);assert.equal(s.returning,false);});
test('bounded finite rendering; offscreen release and early retouch read-only',()=>{const s=createResonance(),p=m(),t=fingers();const grad={addColorStop(){}};const g=new Proxy({createRadialGradient:()=>grad,createLinearGradient:()=>grad},{get:(o,k)=>o[k]??((...args)=>{assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)));}),set:(o,k,v)=>(o[k]=v,true)});for(let i=0;i<3600;i++){const k=i%600;p.overdrive.stored=k<200?k*4:800;p.q[3]=Math.sin(i*.1);t.forEach(x=>x.active=k<200||k>250);if(k===200){p.overdrive.launches++;p.overdrive.boost=true;p.overdrive.output=430;}if(k===300){p.overdrive.boost=false;p.overdrive.output=0;}const before=JSON.stringify([p,t]);tick(s,p,t,{armed:k===199,tension:.7});assert.equal(JSON.stringify([p,t]),before);const state=JSON.stringify(s);drawResonance(g,s,t,i%2?[200,180]:null,[1,0]);assert.equal(JSON.stringify(s),state);assert.ok(s.flow.pulses.length<=12);}});

test('actual power decline latches invitation; completion independent of time',()=>{
 const s=createResonance(),p=m(),t=fingers();tick(s,p,t);t.forEach(x=>x.active=false);
 p.overdrive.launches++;p.overdrive.boost=true;p.overdrive.output=850;tick(s,p,t);assert.equal(s.receptive,false);
 for(let i=0;i<60;i++)tick(s,p,t);assert.equal(s.receptive,false);
 p.overdrive.output=620;tick(s,p,t);assert.equal(s.receptive,false);
 p.overdrive.output=610;tick(s,p,t);assert.equal(s.receptive,true);assert.equal(regulationLabel(s,p.overdrive),'CATCH');
 p.overdrive.output=800;tick(s,p,t);assert.equal(s.receptive,true);
 for(let i=0;i<600;i++)tick(s,p,t);assert.ok(s.opening>.99);assert.equal(s.returning,true);
 t[0].active=true;tick(s,p,t);assert.equal(s.returning,true);
 t[1].active=true;tick(s,p,t);assert.equal(s.phase,'catch');assert.equal(s.returning,false);
});
test('partial launch completes before visible decline; still invites',()=>{
 const s=createResonance(),p=m(),t=fingers();tick(s,p,t);t.forEach(x=>x.active=false);
 p.overdrive.launches++;p.overdrive.boost=true;p.overdrive.output=300;tick(s,p,t);assert.equal(s.receptive,false);
 p.overdrive.boost=false;tick(s,p,t);assert.equal(s.receptive,true);assert.equal(regulationLabel(s,p.overdrive),'CATCH');
});
