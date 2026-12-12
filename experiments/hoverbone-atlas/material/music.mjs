export const duration=96*60/108;
export const choices=['A','B','C','original'];
export const picked=()=>choices.find(a=>a===new URLSearchParams(location.search).get('mix'))||'A';
// All tracks use a single sample clock. Only the foreground mix is needed to start.
export function transport({stems=false,notice=()=>{},end=()=>{}}={}){
 const cache=new Map(),voices=new Map();
 let ctx,output,start,head=0,playing=false,selected=picked(),version=0,desired={},busy=false;
 const length=stems?duration/6:duration;
 const time=()=>playing?Math.min(length,Math.max(0,ctx.currentTime-start)):head;
 function init(){
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)();
 output=ctx.createGain();output.connect(ctx.destination);
 if(stems)output.gain.value=.64;
 }
 return ctx.resume()
 }
 function load(key){
 if(!cache.has(key))cache.set(key,fetch(stems?'solo-'+key+'.wav':key+'.mp3').then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(e=>{cache.delete(key);throw e}));
 return cache.get(key)
 }
 function stop(){
 ++version;head=time();playing=false;busy=false;
 for(const {source,gain} of voices.values()){
 gain.gain.setTargetAtTime(0,ctx.currentTime,.003);source.stop(ctx.currentTime+.025)
 }
 voices.clear();notice('')
 }
 function adjust(){
 for(const [key,v] of voices)v.gain.gain.setTargetAtTime(stems?(desired[key]||0):+(selected===key),ctx.currentTime,.009)
 }
 function add(key,buf){
 if(voices.has(key)||!playing)return;
 let source=ctx.createBufferSource(),gain=ctx.createGain();
 gain.gain.value=0;source.buffer=buf;source.connect(gain);gain.connect(output);
 source.loop=stems;source.loopEnd=length;
 const when=Math.max(start,ctx.currentTime+.008);
 source.start(when,Math.min(buf.duration-.001,Math.max(0,when-start)));
 voices.set(key,{source,gain});adjust()
 }
 async function play(at=head){
 stop();const gen=version;busy=true;notice('Loading audio…');
 head=at>=length-.02?0:at;
 try{
 await init();
 const ids=stems?Object.keys(desired):[selected],buffers=await Promise.all(ids.map(load));
 if(gen!==version)return;
 start=ctx.currentTime+.045-head;playing=true;busy=false;notice('');
 ids.forEach((k,i)=>add(k,buffers[i]));
 if(!stems)for(const k of choices.filter(k=>k!==selected&&k!=='original'))load(k).then(b=>{if(gen===version)add(k,b)}).catch(()=>{});
 }catch(e){if(gen===version){stop();notice('Tap play to retry audio')}}
 }
 async function pick(key){
 selected=key;
 if(!playing){if(busy)play(head);return}
 const gen=version;
 if(!voices.has(key)){
 notice('Loading '+key+'…');
 try{const b=await load(key);if(gen!==version||key!==selected)return;add(key,b)}
 catch{notice('Track unavailable');return}
 }
 adjust();notice('')
 }
 function gains(levels){desired=levels;adjust()}
 function seek(at){if(playing||busy)return play(at);head=at}
 function tick(){
 if(playing&&stems&&ctx.currentTime>=start+length)start+=length;
 if(playing&&!stems&&time()>=length){stop();head=length;end()}
 return time()
 }
 return {pick,play,stop,tick,gains,seek,time,length,get active(){return playing||busy},get waiting(){return busy},get selected(){return selected}}
}
