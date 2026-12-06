// OVERDRIVE 001. Original CASTER step, plus an explicitly accounted regenerative reservoir.
import {createPlant as originalCreate,step as originalStep,resetLedger as originalReset,audit as originalAudit,speed} from '../caster/plant.mjs';
export {contacts,kinetic,elastic,linkEnergy,forwardSpeed,speed,PRESETS,PARAM_SPECS,presetParams,DEG} from '../caster/plant.mjs';
export const CAPACITY=800, EFF=.85, RECOVERY=.65, MIN_CHARGE=400, POWER=430, MAX_ACCEL=16, SPEED_CAP=8;
export function reservoir(){return {enabled:true,stored:0,harvested:0,delivered:0,loss:0,boost:false,launches:0,launchAge:0,output:0,remaining:0,powerScale:1};}
export function createPlant(params){const m=originalCreate(params);m.overdrive=reservoir();return m;}
export function resetLedger(m){originalReset(m);m.overdrive=reservoir();}
export function audit(m){
 const a=originalAudit(m),r=m.overdrive;
 const rolling=a.rolling-r.harvested, dissipated=a.dissipated-r.harvested+r.loss;
 return {...a,rolling,dissipated,closure:a.closure+r.harvested-r.loss-r.stored,
   grossRolling:a.rolling,stored:r.stored,harvested:r.harvested,delivered:r.delivered,conversionLoss:r.loss};
}
export function launch(m,profile={}){
 const r=m.overdrive;
 if(!r.enabled||r.boost||r.stored<MIN_CHARGE||speed(m)>=SPEED_CAP)return false;
 const fraction=Number.isFinite(profile.fraction)?Math.max(.18,Math.min(1,profile.fraction)):1;
 r.remaining=r.stored*fraction;
 r.powerScale=Number.isFinite(profile.powerScale)?Math.max(.55,Math.min(1,profile.powerScale)):1;
 r.boost=true;r.launchAge=0;r.launches++;return true;
}
export function step(m,input,dt){
 const r=m.overdrive,rolling=m.ledger.rolling,work=m.ledger.work;
 originalStep(m,input,dt);
 settleOverdrive(m,input,dt,rolling,work);
}
export function settleOverdrive(m,input,dt,rolling,work){
 const r=m.overdrive;
 r.output=0;
 if(!r.enabled)return;
 if(r.boost){
  const v=speed(m);
  if(v>=SPEED_CAP||r.stored<=1e-8||r.remaining<=1e-8){r.boost=false;return;}
  const power=(POWER+470*Math.exp(-r.launchAge/.18))*r.powerScale;r.launchAge+=dt;
  const next=Math.min(SPEED_CAP,v+MAX_ACCEL*dt,Math.sqrt(v*v+2*Math.min(r.stored*EFF,r.remaining*EFF,power*dt)/m.p.mass));
  const delivered=.5*m.p.mass*(next*next-v*v),spent=delivered/EFF;
  if(v>1e-9){m.v[0]*=next/v;m.v[1]*=next/v;}
  else {m.v[0]=next*Math.cos(m.q[2]);m.v[1]=next*Math.sin(m.q[2]);}
  r.stored=Math.max(0,r.stored-spent);r.remaining=Math.max(0,r.remaining-spent);r.delivered+=delivered;r.loss+=spent-delivered;r.output=delivered/dt;
  if(r.stored<1e-7||r.remaining<1e-7||next>=SPEED_CAP-1e-9)r.boost=false;
 }else if(input.every(i=>i.engaged)&&speed(m)>.6&&m.ledger.work>work){
  // Replace a fraction of existing dissipative rolling work, NOT an extra energy source.
  const h=Math.max(0,Math.min(CAPACITY-r.stored,RECOVERY*Math.max(0,m.ledger.rolling-rolling),m.ledger.rolling-r.harvested));
  r.stored+=h;r.harvested+=h;
 }
}
