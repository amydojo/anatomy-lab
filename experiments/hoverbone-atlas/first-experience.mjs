// CONVERGENCE 001: user-initiated presentation only, independent of the rider.
export function filmEligible({screen,ready,thumbs=[],keys={},pending,boost}) {
 return screen==='ride' && ready && !thumbs.some(t=>t.active || t.id!=null) && !['ArrowUp','ArrowDown','KeyW','KeyS'].some(k=>keys[k]) && !pending && !boost;
}
export function createFilm({button,panel,video,close,status,source,previewSource,admit,freeze,resume}) {
 let open=false,token=0;
 const preview=new URLSearchParams(location.search).get('film')==='preview';
 const selected=preview?previewSource:source;
 function finish(){
  if(!open)return; open=false;token++;
  video.pause();video.removeAttribute('src');video.load();panel.hidden=true;status.textContent='';resume();button.focus({preventScroll:true});
 }
 function fail(id){if(open&&id===token){status.textContent='FILM UNAVAILABLE · RETURN TO RIDE';close.focus({preventScroll:true});}}
 button.addEventListener('click',()=>{
  if(open||!admit())return;
  open=true;const id=++token;freeze();panel.hidden=false;status.textContent='PHOTOMETRIC 004 / PASSAGE · LOADING';
  video.muted=true;video.playsInline=true;video.src=selected;
  close.focus({preventScroll:true});
  Promise.resolve(video.play()).catch(()=>fail(id));
 });
 close.addEventListener('click',finish);
 video.addEventListener('playing',()=>{if(open)status.textContent='';});
 video.addEventListener('ended',finish);
 video.addEventListener('error',()=>fail(token));
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.preventDefault();finish();}});
 document.addEventListener('visibilitychange',()=>{if(open&&document.visibilityState==='hidden')finish();});
 return {get open(){return open;},finish};
}
