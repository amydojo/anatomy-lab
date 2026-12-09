// ACCESSIBILITY 020: one explicit intent, bounded lifetime, edge-triggered inputs.
export const WINDOW_MS=2600;
export function createJumpIntent(){
 let until=0,source='',reason='idle';
 return {
  request(now,via){if(until>now){until=0;reason='cancelled';return false;}until=now+WINDOW_MS;source=via;reason='queued';return true;},
  active(now){if(until&&now>=until){until=0;reason='expired';}return until>now;},
  clear(why='idle'){until=0;reason=why;},
  get state(){return {until,source,reason};}
 };
}
export function createPadInput(){
 let index=null,held=false;
 const axis=(v)=>{const n=Number.isFinite(v)?v:0;return Math.abs(n)<.16?0:Math.sign(n)*Math.min(1,(Math.abs(n)-.16)/.84);};
 return {
  read(pads){
   const p=Array.from(pads||[]).find(p=>p?.connected&&p.mapping==='standard');
   if(!p){index=null;held=false;return {connected:false,nose:0,tail:0,jump:false};}
   const down=!!p.buttons?.[5]?.pressed;
   if(index!==p.index){index=p.index;held=down;return {connected:true,nose:-axis(p.axes?.[3]),tail:-axis(p.axes?.[1]),jump:false};}
   const jump=down&&!held;held=down;
   return {connected:true,nose:-axis(p.axes?.[3]),tail:-axis(p.axes?.[1]),jump};
  },
  reset(){index=null;held=false;}
 };
}
