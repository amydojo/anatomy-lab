// CAMERA CANON 001 — common ANT/ORBIT integration boundary for every territory.
// Ride-specific pause, input release, recording and flight remain in the host.
import {createAntCamera,drawAntMarker} from './ant-camera.mjs';
import {createOrbitGestures} from './orbit-gestures.mjs';
export {drawAntMarker};
export const CAMERA_CANON='direct-orbit-027/canon-001';
export function createAntRuntime(camera=createAntCamera()){
 const gestures=createOrbitGestures(camera);
 return {
  camera,
  canExplore({riding,hasRider,directorActive}){
   const s=camera.state;return !!(riding&&hasRider&&!directorActive&&s.manual&&s.amount>=.999);
  },
  pointerDown(e,canvas){
   if(!camera.state.explore)return false;
   e.preventDefault();
   if(gestures.down(e.pointerId,e.clientX,e.clientY,e.shiftKey||e.button===1||e.button===2)){
    try{canvas.setPointerCapture(e.pointerId);}catch{}
   }
   return true;
  },
  pointerMove(e,w,h){
   if(!camera.state.explore)return false;
   if(gestures.move(e.pointerId,e.clientX,e.clientY,w,h))e.preventDefault();
   return true;
  },
  pointerEnd(e){const consumed=gestures.up(e.pointerId);return camera.state.explore||consumed;},
  clear(){gestures.clear();},
  reset(){gestures.clear();camera.reset();},
  syncHud(get,body,riding){
   const s=camera.state,button=get('antBtn'),dock=get('orbitDock'),mode=get('orbitMode');
   dock.hidden=!s.manual||!riding;
   body.classList.toggle('orbit-explore',s.explore&&riding);
   mode.textContent=s.explore?'RESUME RIDE':'EXPLORE';
   mode.disabled=!s.explore&&s.amount<.999;
   mode.setAttribute('aria-pressed',String(s.explore));
   get('orbitTools').hidden=!s.explore;
   get('orbitZoom').textContent=s.zoom.toFixed(1)+'×';
   button.setAttribute('aria-pressed',String(s.manual));
   button.classList.toggle('on',s.manual||s.held||(s.auto&&s.flight));
   const auto=get('antAuto');if(auto){auto.textContent='ANT FLIGHT · '+(s.auto?'ON':'OFF');auto.setAttribute('aria-pressed',String(s.auto));}
  }
 };
}
