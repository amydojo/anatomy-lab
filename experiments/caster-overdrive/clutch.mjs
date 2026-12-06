// Relative horizontal separation; independent of vertical pumping.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function createClutch(){return {active:false,base:[0,0],peak:0,extension:0,tension:0,armed:false,previous:0,rate:0};}
export function cancelClutch(s){Object.assign(s,createClutch());}
export function updateClutch(s,thumbs,dt,span,eligible){
 const [n,t]=thumbs;
 if(!n.active||!t.active||!Number.isFinite(n.px)||!Number.isFinite(t.px)||!eligible){cancelClutch(s);return null;}
 const scale=Math.max(260,Math.min(600,span)),slack=scale*.045,full=scale*.17;
 if(!s.active){s.active=true;s.base=[n.px,t.px];return null;}
 const delta=(n.px-s.base[0])-(t.px-s.base[1]),ext=Math.max(0,delta);
 const prev=s.previous;s.previous=ext;s.extension=ext;
 s.rate=dt>0?(ext-prev)/Math.max(dt,.004):0;s.tension=clamp(ext/full);
 if(!s.armed){
  // Establish new neutral after grip contraction or common-mode translation.
  if(delta<0){s.base=[n.px,t.px];s.previous=0;s.extension=0;s.tension=0;return null;}
  if(ext<slack*.45&&dt>0){const a=1-Math.exp(-dt/.65);s.base[0]+=(n.px-s.base[0])*a;s.base[1]+=(t.px-s.base[1])*a;}
  // The mean position may drift during normal steering. Both thumbs must
  // contribute outward relative to a recently observed grip to engage.
  const outwardN=n.px-s.base[0],outwardT=s.base[1]-t.px;
  if(ext>=slack&&outwardN>=slack*.14&&outwardT>=slack*.14){s.armed=true;s.peak=ext;return {type:'engage',stretch:clamp(ext/full)};}
  return null;
 }
 s.peak=Math.max(s.peak,ext);
 const recoil=s.peak-ext,threshold=Math.max(4,slack*.32,s.peak*.12);
 if(recoil>=threshold&&s.rate<0){
  const depth=clamp(s.peak/full),snap=clamp(-s.rate/(scale*1.15));
  const e={type:'release',depth,snap,fraction:.18+.82*depth,powerScale:.55+.45*snap,stretch:s.peak};
  cancelClutch(s);return e;
 }
 return null;
}
