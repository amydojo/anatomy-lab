// Measure each board's flex from the separation of its two pods.
// Excite a short metallic resonance at each local compression peak.
export function instrument(vec,N,rate){
 let ctx,buffer,src,base,enabled=false;
 function make(){
 const sr=24000,b=ctx.createBuffer(2,Math.ceil((N/rate+2)*sr),sr);
 for(let i=0;i<6;i++){
 const f=[110,165,220,277.18,329.63,415.3][i];
 const raw=Array.from({length:N},(_,k)=>Math.hypot(...vec(k,i,6).map((x,j)=>x-vec(k,i,9)[j])));
 const flex=raw.map((_,k)=>{const a=raw.slice(Math.max(0,k-5),k+6);return a.reduce((s,v)=>s+v,0)/a.length});let last=-20;
 for(let k=2;k<N-2;k++)if(k-last>24&&flex[k]<flex[k-1]&&flex[k]<=flex[k+1]){
 last=k;
 const start=Math.round(k*sr/rate),pan=Math.min(.94,Math.max(.06,.5+vec(k,i,0)[0]*.7));
 for(let j=0;j<sr*1.5;j++){
 const t=j/sr,u=2*Math.PI*f*t;
 const sample=.036*(1-Math.exp(-t*280))*(Math.exp(-4*t)*(Math.sin(u)+.44*Math.sin(2.003*u))+.34*Math.exp(-23*t)*Math.sin(5.02*u)+.54*Math.exp(-106*t)*Math.sin(9.71*u));
 for(let c=0;c<2;c++)b.getChannelData(c)[start+j]+=sample*(c?pan:1-pan)
 }
 }
 }
 return b
 }
 function stop(){if(src)src.stop();src=null}
 return {async toggle(){if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();enabled=!enabled;if(!buffer)buffer=make();return enabled},
 sync(p,playing){if(!enabled||!playing)return stop();if(src&&Math.abs(ctx.currentTime-base-p/rate)<.22)return;stop();src=ctx.createBufferSource();src.buffer=buffer;src.connect(ctx.destination);base=ctx.currentTime-p/rate;src.start(0,p/rate)}}
}
