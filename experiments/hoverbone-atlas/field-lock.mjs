// Explicit magnetic lock. Candidate search uses actual crown rays and the rider's
// full sampled flight validation. No position changes until one plan is committed.
const ORDER=[37,36,35,34,33,32,31,41,42,43,44,45,46,47];
export function neighbors(T,from){const i=ORDER.indexOf(from);return i<0?[]:T.teeth.filter(t=>Math.abs(ORDER.indexOf(t.fdi)-i)===1);}
export function crownCandidates(T,r,selected){
 const from=r.currentTooth(T),p=r.pose().P,s=.0742*T.scale,targets=neighbors(T,from).filter(t=>!selected||t.fdi===selected);
 const result=[];
 for(const t of targets){
  const [lo,hi]=t.bounds,points=[];
  for(const u of [.5,.32,.68,.16,.84,.05,.95])for(const v of [.5,.32,.68,.16,.84,.05,.95]){
   const x=(lo[0]+(hi[0]-lo[0])*u)*s,z=(lo[2]+(hi[2]-lo[2])*v)*s;
   const h=T.world.ray([x,(hi[1]+.15)*s+.01,z],[0,-1,0],(hi[1]-lo[1]+.6)*s+.02);
   if(!h||h.normal[1]<.35)continue;
   const a=T.index.locate(T.def.part,h.point.map(x=>x/T.scale),4e-6);
   if(!a||a.tri<t.start||a.tri>=t.end)continue;
   const distance=Math.hypot(...h.point.map((v,i)=>v-p[i]));
   points.push({target:t.fdi,point:h.point.slice(),normal:h.normal.slice(),rank:distance+.18*(1-h.normal[1])});
  }
  points.sort((a,b)=>a.rank-b.rank);
  result.push(...points.slice(0,32));
 }
 result.sort((a,b)=>a.rank-b.rank);
 const choices=[];
 for(const lift of [1,1.45,.72,2.0])for(const p of result)choices.push({...p,lift});
 return choices;
}
export function createMagnet(){
 let choices=[],cursor=0,state='idle',from=null,target=null,why='',checked=0;
 return {
  start(T,r,selected=null){
   if(r.airborne)return false;
   from=r.currentTooth(T);target=selected;choices=crownCandidates(T,r,selected);cursor=checked=0;
   state=choices.length?'locking':'unavailable';why=choices.length?'':'NO NEIGHBORING CROWN';
   return state==='locking';
  },
  step(T,r){
   if(state!=='locking')return null;
   if(r.currentTooth(T)!==from){this.cancel('CONTACT CHANGED');return null;}
   // At most one admitted route per rendered frame. The lock holds the original
   // pose, so failed candidates do not move the board or consume practice energy.
   const q=choices[cursor++];checked++;
   if(!q){state='unavailable';why='NO CLEAR MAGNETIC ROUTE';return null;}
   const result=r.magneticTransfer(T,q);
   if(result.ok){state='launched';target=result.to;why='';return result;}
   why=result.reason;
   if(['SETTLE CONTACT','NO SURFACE CONTACT','GROUND DISCHARGE ACTIVE'].includes(why)){state='unavailable';return null;}
   if(cursor>=choices.length){state='unavailable';why='NO CLEAR MAGNETIC ROUTE';}
   return null;
  },
  cancel(reason='CANCELLED'){state='idle';choices=[];cursor=checked=0;why=reason;target=null;from=null;},
  // Rendering-only snapshot; candidate order and solver calls remain identical.
  get preview(){const q=state==='locking'?choices[Math.min(cursor,choices.length-1)]:state==='launched'?choices[cursor-1]:null;return q?{target:q.target,point:q.point.slice(),normal:q.normal.slice()}:null;},
  get state(){return {state,from,target,checked,total:choices.length,why};}
 };
}
