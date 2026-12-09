// ORBIT: exclusive exploration gesture interpreter; no plant or rider access.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pair=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))});
export function createOrbitGestures(camera){
 const pointers=new Map();
 return {
  down(id,x,y,pan=false){if(pointers.size>=2||pointers.has(id))return false;pointers.set(id,{x,y,pan});return true;},
  move(id,x,y,w,h){
   const old=pointers.get(id);if(!old||!Number.isFinite(x)||!Number.isFinite(y)||w<=0||h<=0)return false;
   if(pointers.size===1){if(old.pan)camera.pan((x-old.x)/w,(y-old.y)/h);else camera.orbit(-(x-old.x)*.007,-(y-old.y)*.007);}
   else {
    const other=[...pointers].find(([key])=>key!==id)[1],a=pair(old,other),b=pair({x,y},other);
    camera.zoomBy(clamp(b.d/a.d,.65,1.55),a.x/w,a.y/h);
    camera.pan((b.x-a.x)/w,(b.y-a.y)/h);
   }
   pointers.set(id,{...old,x,y});return true;
  },
  up(id){return pointers.delete(id);},
  clear(){pointers.clear();},
  get count(){return pointers.size;}
 };
}
