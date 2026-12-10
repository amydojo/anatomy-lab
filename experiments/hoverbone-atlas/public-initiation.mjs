// INITIATION 003 — short, silent, opt-in via the public entrance. No gameplay state adoption.
export const KEY='hoverbone.public.initiation.003';
export const DURATION=8;
export function shouldInitiate({request,seen,reduced,tour}){return !tour&&!reduced&&(request==='replay'||(request==='first'&&seen!=='1'));}
export function shortDirector(performer,{finish=()=>{}}={}){
 let ended=false;
 const done=()=>{if(!ended){ended=true;finish();}};
 const close=()=>{if(ended)return;try{performer.close();}finally{done();}};
 return {get active(){return !ended&&performer.active;},get mode(){return ended?'ride':performer.mode;},get elapsed(){return performer.elapsed;},get qualification(){return performer.qualification;},
 touch:close,close,
 frame(dt,live){
  try{
   if(ended)return {camera:live,mode:'ride',copy:'',veil:0,invite:false};
   if(performer.mode==='overture'&&performer.elapsed>=DURATION)performer.touch();
   const f=performer.frame(dt,live);
   if(!performer.active){done();return {camera:live,mode:'ride',copy:'',veil:0,invite:false};}
   const t=performer.elapsed,opacity=t<.65?0:Math.min(1,(t-.65)/.5,(DURATION-t)/.6);
   return {...f,copy:performer.mode==='overture'&&t>=.65&&t<3.1?'Two thumbs. One instrument.':performer.mode==='overture'&&t>=4.4&&t<DURATION?'Find your rhythm.':'',opacity:Math.max(0,opacity),veil:performer.mode==='overture'?Math.max(f.veil||0,Math.min(1,Math.max(0,(t-7.65)/.35))):f.veil};
  }catch(e){console.warn('Initiation ended safely',e);close();return {camera:live,mode:'ride',copy:'',veil:0,invite:false};}
 }};
}
