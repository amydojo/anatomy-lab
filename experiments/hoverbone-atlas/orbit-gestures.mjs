// ORBIT / direct manipulation. Re-grab on pointer-count transitions.
const pair=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))});
export function createOrbitGestures(camera){
 const pointers=new Map();let dragging=false;
 const stop=()=>{camera.endDrag();dragging=false;};
 return {
  down(id,x,y,pan=false){if(pointers.size>=2||pointers.has(id)||![x,y].every(Number.isFinite))return false;stop();pointers.set(id,{x,y,pan});return true;},
  move(id,x,y,w,h){
   const old=pointers.get(id);if(!old||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return false;
   if(pointers.size===1){
    if(old.pan)camera.pan((x-old.x)/w,(y-old.y)/h);
    else{if(!dragging)dragging=camera.beginDrag(old.x,old.y,w,h);if(dragging&&!camera.dragTo(x,y,w,h)){stop();}}
   }else{
    const other=[...pointers].find(([key])=>key!==id)[1],a=pair(old,other),b=pair({x,y},other);
    camera.zoomBy(b.d/a.d,a.x/w,a.y/h);
    camera.pan((b.x-a.x)/w,(b.y-a.y)/h);
   }
   pointers.set(id,{...old,x,y});return true;
  },
  up(id){if(!pointers.delete(id))return false;stop();return true;},
  clear(){pointers.clear();stop();},
  get count(){return pointers.size;}
 };
}
