// Neighbor-only assist, no teleportation. Probe one candidate per scheduled scan.
import {SCALE,HOVER} from '../reincarnation/rider.mjs';
const ORDER=[37,36,35,34,33,32,31,41,42,43,44,45,46,47];
const unit=a=>{const l=Math.hypot(a[0],a[2]);return l>1e-9?[a[0]/l,0,a[2]/l]:null;};
const rot=(d,t)=>[d[0]*Math.cos(t)-d[2]*Math.sin(t),0,d[0]*Math.sin(t)+d[2]*Math.cos(t)];
const dot=(a,b)=>a[0]*b[0]+a[2]*b[2];
export function optionsFor(T,r,from){
 const p=r.pose().P,s=.0742*T.scale,idx=ORDER.indexOf(from);
 if(idx<0)return [];
 const v=r.worldVelocity(),speed=Math.hypot(v[0],v[2])/SCALE,heading=unit(speed>.8?v:r.forward())||[0,0,1];
 const targets=T.teeth.filter(t=>Math.abs(ORDER.indexOf(t.fdi)-idx)===1).map(t=>{
  const [lo,hi]=t.bounds,c=[(lo[0]+hi[0])*s/2,hi[1]*s,(lo[2]+hi[2])*s/2],d=unit([c[0]-p[0],0,c[2]-p[2]]);
  return {t,c,d,dist:Math.hypot(c[0]-p[0],c[2]-p[2]),alignment:d?dot(d,heading):-1};
 }).filter(t=>t.d&&(speed<=.8||t.alignment>=.5)).sort((a,b)=>b.alignment-a.alignment||a.dist-b.dist);
 const out=[];
 for(const offset of [0,-.24,.24,-.48,.48]){
 for(const q of targets){
  const d=rot(q.d,offset);
  if(speed>.8&&dot(d,heading)<.5)continue;
  // Rank by approximate same-height ballistic range; actual geometry has final say.
  const mass=r.m.p.mass;
  const predicted=e=>{const en=.85*e,up=Math.sqrt(2*en*.30/mass),h=Math.sqrt(speed*speed+2*en*.70/mass);return SCALE*h*2*up/4;};
  const energies=[100,175,250,350,450,550,650].filter(e=>e<=r.m.overdrive.stored).sort((a,b)=>Math.abs(predicted(a)-q.dist)-Math.abs(predicted(b)-q.dist));
  for(const e of energies.slice(0,3))out.push({direction:d,energy:e,target:q.t.fdi});
 }
 }
 return out;
}
export function createRouteScanner(){
 let from=null,choice=null,cursor=0,last=null,failed=0;
 return {
  reset(){from=choice=last=null;cursor=failed=0;},
  scan(T,r){
   if(r.airborne||r.m.overdrive.boost){choice=null;return null;}
   const tooth=r.currentTooth(T),p=r.pose().P,v=r.worldVelocity();
   if(!tooth){this.reset();return null;}
   if(from!==tooth){this.reset();from=tooth;}
   const options=optionsFor(T,r,tooth);
   if(!options.length){choice=null;return null;}
   if(choice){const check=r.probeTransfer(T,choice);if(check.ok){last=check;return check;}choice=null;}
   const opt=options[cursor++%options.length],q=r.probeTransfer(T,opt);
   if(q.ok){choice=opt;last=q;return q;}
   failed++;last=null;return null;
  },
  launch(T,r){
   const tooth=r.currentTooth(T);
   const options=optionsFor(T,r,tooth),candidates=[...(choice&&from===tooth?[choice]:[]),...options.slice(0,3)];
   for(const opt of candidates){const q=r.launchTransfer(T,opt);if(q.ok){this.reset();return q;}}
   this.reset();return {ok:false,reason:'NO CLEAR ROUTE · KEEP RIDING'};
  },
  get state(){return {from,choice,last,failed,cursor};}
 };
}
