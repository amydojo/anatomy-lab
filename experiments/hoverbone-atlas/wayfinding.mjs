// WAYFINDING 001 — public routes and shared input ownership. No mechanical or camera policy.
export const ROUTES=Object.freeze({home:'/',ride:'/ride/',world:'/world/',skeleton:'/world/skeleton/',dental:'/world/dental/',film:'/film/',archive:'/archive/',studio:'/studio/'});
export const ATLAS='/experiments/hoverbone-atlas/';
export const LAST_WORLD='hoverbone.wayfinding.last-world';
export const runtimeURL=(world,view='ride')=>ATLAS+(world==='dental'?'induction.html?':'continuum.html?')+'intro=off&selection=off'+(view==='ride'?'':'&view='+encodeURIComponent(view));
export function rememberWorld(world,storage){try{storage.setItem(LAST_WORLD,world);}catch{}}
export function getLastWorld(storage){try{return storage.getItem(LAST_WORLD)==='dental'?'dental':'skeleton';}catch{return 'skeleton';}}
export function initialView(search){const v=new URLSearchParams(search).get('view');return v==='archive'||v==='studio'?v:null;}
export function createWayfinding({canvas,territory,archive,nav,document:doc}){
 const captured=new Set();let owner='ride',padBlocked=false;
 canvas.addEventListener('gotpointercapture',e=>captured.add(e.pointerId));
 canvas.addEventListener('lostpointercapture',e=>captured.delete(e.pointerId));
 function release(){for(const id of [...captured]){try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}}captured.clear();}
 function apply(next){
  if(!['ride','territory','imprint'].includes(next))throw Error('Unknown interface owner');
  if(owner!==next){release();padBlocked=true;}owner=next;
  territory.inert=next!=='territory';archive.inert=next!=='imprint';
  territory.setAttribute('aria-hidden',String(next!=='territory'));archive.setAttribute('aria-hidden',String(next!=='imprint'));
  canvas.style.pointerEvents=next==='territory'?'none':'';
  doc.body.dataset.inputOwner=next;
 }
 function pad(state){
  if(owner!=='ride')return {...state,nose:0,tail:0,jump:false};
  if(padBlocked){if(!state.nose&&!state.tail&&!state.jump)padBlocked=false;return {...state,nose:0,tail:0,jump:false};}
  return state;
 }
 apply('ride');return {apply,release,pad,get owner(){return owner;}};
}
export function mountWayfinding({territory,onLeave,world}){
 const doc=territory.ownerDocument,header=territory.querySelector('header'),bar=doc.createElement('nav');
 bar.className='wayfinding-links';bar.setAttribute('aria-label','HOVER BONE navigation');
 const links=[['Home',ROUTES.home],['All parks',ROUTES.world],[world==='dental'?'Skeleton':'Dental District',world==='dental'?ROUTES.skeleton:ROUTES.dental]];
 for(const [name,href] of links){const a=doc.createElement('a');a.href=href;a.textContent=name;a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();onLeave(href);});bar.append(a);}
 header.append(bar);
}
export function decorateSelection({cards,button,status,id,name,scale}){for(const c of cards.children){const active=c.dataset.id===id;c.classList.toggle('on',active);c.setAttribute('aria-pressed',String(active));}button.textContent='RIDE · '+name;status.textContent=name+' selected · '+scale;}
export function addRecovery(loader,onLeave){const a=loader.ownerDocument.createElement('a');a.className='wayfinding-recovery';a.href=ROUTES.world;a.textContent='RETURN TO WORLD';a.addEventListener('click',e=>{e.preventDefault();onLeave(ROUTES.world);});loader.append(a);return a;}
