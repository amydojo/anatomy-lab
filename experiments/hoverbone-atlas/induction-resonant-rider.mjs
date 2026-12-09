// Original anatomical rider remains sole position and contact authority.
import {createRider,STEP} from '../reincarnation/induction-rider.mjs';
import {reservoir,launch,settleOverdrive,CAPACITY,MIN_CHARGE} from '../caster-overdrive/mechanics.mjs';
export {CAPACITY,MIN_CHARGE};
export function createResonantRider(options,{enabled=true}={}){
 const r=createRider(options),m=r.m,baseStep=r.step.bind(r),baseAudit=r.audit.bind(r);
 m.overdrive=reservoir();m.overdrive.enabled=enabled;
 const od=m.overdrive;
 r.launch=profile=>launch(m,profile);
 r.cancelDischarge=()=>{od.boost=false;od.output=0;};
 r.step=(input,dt=STEP)=>{
  const rolling=m.ledger.rolling,work=m.ledger.work,rejected=r.stats.rejected,held=r.stats.held,pinned=r.stats.pinned;
  const wasAir=r.airborne;
  baseStep(input,dt);
  if(wasAir||r.airborne||!od.enabled)return;
  // Clean admitted steps only. The next original step admits added velocity.
  if(r.stats.rejected!==rejected||r.stats.held!==held||r.stats.pinned!==pinned||!r.regions().every(c=>c.supported)){
   if(od.boost){od.contactStops=(od.contactStops||0)+1;r.cancelDischarge();}
   return;
  }
  settleOverdrive(m,input,dt,rolling,work);
 };
 r.audit=()=>{const a=baseAudit();return {...a,rolling:a.rolling-od.harvested,dissipated:a.dissipated-od.harvested+od.loss,
 closure:a.closure+od.harvested-od.loss-od.stored,grossRolling:a.rolling,stored:od.stored,harvested:od.harvested,delivered:od.delivered,conversionLoss:od.loss};};
 return r;
}
