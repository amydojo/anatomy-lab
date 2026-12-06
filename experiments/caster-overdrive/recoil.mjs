// RECOIL: a loaded clutch released by two actual pointerup events.
// No force inferred from finger lift velocity. Pull depth determines allocation and envelope.
const clamp=x=>Math.max(0,Math.min(1,x));
export const LIFT_WINDOW=180;
export function createRecoil(){return {active:false,base:[0,0],ids:[],extension:0,tension:0,armed:false,pending:null};}
export function cancelRecoil(s){Object.assign(s,createRecoil());}
const valid=ts=>ts.every(t=>t.active&&t.id!=null&&Number.isFinite(t.px)&&Number.isFinite(t.y));
const dims=span=>{const scale=Math.max(260,Math.min(600,span));return [scale*.045,scale*.17];};
export function updateRecoil(s,ts,span,eligible,now){
 if(!eligible){cancelRecoil(s);return null;}
 if(s.pending){if(now-s.pending.time>LIFT_WINDOW)cancelRecoil(s);return null;}
 if(!valid(ts)){cancelRecoil(s);return null;}
 const [n,t]=ts,[slack,full]=dims(span);
 if(!s.active||s.ids[0]!==n.id||s.ids[1]!==t.id){cancelRecoil(s);s.active=true;s.base=[n.px,t.px];s.ids=[n.id,t.id];return null;}
 const delta=(n.px-s.base[0])-(t.px-s.base[1]);
 if(delta<0){s.base=[n.px,t.px];s.armed=false;}
 s.extension=Math.max(0,delta);s.tension=clamp(s.extension/full);
 if(s.armed&&s.extension<slack*.75)s.armed=false;
 if(!s.armed&&s.extension>=slack&&n.px-s.base[0]>=slack*.14&&s.base[1]-t.px>=slack*.14){s.armed=true;return {type:'engage',depth:s.tension};}
 return null;
}
export function liftRecoil(s,ts,id,type,span,eligible,now){
 // Ignore the normal lostpointercapture following an already-processed pointerup.
 if(!ts.some(t=>t.active&&t.id===id))return null;
 if(type!=='pointerup'||!eligible){cancelRecoil(s);return null;}
 if(s.pending){
  const p=s.pending,other=ts.find(t=>t.active&&t.id===id);
  const otherIndex=p.ids.indexOf(id);
  const ext=otherIndex===0?other.px-p.base[0]-(p.points[1][0]-p.base[1]):p.points[0][0]-p.base[0]-(other.px-p.base[1]);
  const ok=id===p.other&&now-p.time>=0&&now-p.time<=LIFT_WINDOW&&ext>=dims(span)[0]*.75;
  cancelRecoil(s);
  return ok?{type:'release',...p.profile,points:p.points,liftGap:now-p.time}:null;
 }
 // Sample the final pointer position, including a movement between animation frames.
 updateRecoil(s,ts,span,eligible,now);
 if(!s.armed){cancelRecoil(s);return null;}
 const depth=s.tension,points=ts.map(t=>[t.px,t.y]);
 s.pending={time:now,other:ts.find(t=>t.id!==id).id,ids:[...s.ids],base:[...s.base],points,profile:{depth,snap:null,fraction:.18+.82*depth,powerScale:.55+.45*depth}};
 return {type:'pending',depth};
}
