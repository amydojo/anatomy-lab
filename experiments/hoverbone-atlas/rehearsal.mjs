// Trailer-only performance monitor. No modifications to the plant.
const clamp=x=>Math.max(-1,Math.min(1,x));
export function createRehearsal(){let start=null,stall=0,attempt=0,episodes=[],active=null,recovered=0;
 return {get stalled(){return stall>=.75},get report(){return {episodes:episodes.map(e=>({...e})),recovered,stall,attempt}},input(t,a,base){
 if(!base.some(i=>i.engaged)||a.m.overdrive.boost||t>=88){start=null;stall=0;attempt=0;if(active){active.end=t;active.reason='phrase-end';active=null;}return base;}
 if(!start)start={t,d:a.stats.ridden,rejected:a.stats.rejected,held:a.stats.held};
 if(t-start.t>=.5){const moved=a.stats.ridden-start.d,blocked=a.stats.rejected>start.rejected||a.stats.held>start.held;
 if(moved<.09&&a.speed()<.25&&blocked){stall+=t-start.t;if(stall>=.75&&!active){active={start:t-stall,detected:t,attempts:0};episodes.push(active);}}
 else{if(active){active.end=t;active.reason='motion-restored';active=null;recovered++;}stall=0;attempt=0;}
 start={t,d:a.stats.ridden,rejected:a.stats.rejected,held:a.stats.held};}
 if(stall<.75)return base;
 const n=Math.floor((stall-.75)/.75),sign=n%2? -1:1,phase=4*Math.PI*t;
 if(n+1!==attempt){attempt=n+1;if(active)active.attempts++;}
 // Alternate real actuator phrases on the existing beat. Never teleport or inject energy.
 const variant=n%4;
 if(variant===0||variant===1)return [{engaged:true,u:clamp(.7*Math.sin(phase)+.25*sign)},{engaged:true,u:clamp(.86*Math.sin(phase+2*Math.PI/3)+.25*sign)}];
 if(variant===2)return [{engaged:true,u:.8*Math.sin(phase)},{engaged:true,u:-.8*Math.sin(phase)}];
 return [{engaged:true,u:.55*Math.sin(phase+Math.PI/2)},{engaged:true,u:.92*Math.sin(phase-2*Math.PI/3)}];
 }};
}
