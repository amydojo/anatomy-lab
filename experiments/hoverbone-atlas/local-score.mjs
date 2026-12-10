// DIRECTOR / TEMP SCORE. Local-only user-supplied recording, no remote upload.
export const DURATION=34;
export function trackGain(t,duration=DURATION){return Math.max(0,Math.min(1,(duration-t)/.85));}
export function trackCorrection(t,current){const e=t-current;return Math.abs(e)>.35?{seek:t,rate:1}:{seek:null,rate:Math.max(.97,Math.min(1.03,1+e*.1))};}
const DB='hoverbone-local-score',STORE='tracks',KEY='floor-is-breathing-v046';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function cached(file,key=KEY){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction(STORE,file?'readwrite':'readonly'),s=tx.objectStore(STORE),r=file?s.put(file,key):s.get(key);tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{d.close();}}
export function createLocalScore(duration=DURATION,element=null,defaultPath=null,startOffset=0){
 const cacheKey=duration===DURATION?KEY:KEY+'-'+duration;
 const audio=element||new Audio();audio.preload='auto';audio.loop=false;audio.muted=false;audio.defaultMuted=false;audio.volume=1;let url=null,file=null,hosted=false,started=false,muted=false,attempt=0,mediaState='empty',lastError='';
 for(const event of ['loadedmetadata','playing','waiting','stalled','pause','ended','error'])audio.addEventListener(event,()=>{mediaState=event;if(event==='error')lastError=audio.error?.message||'Media error '+(audio.error?.code||'unknown');});
 const set=f=>{attempt++;started=false;mediaState='loading';lastError='';audio.pause();if(url)URL.revokeObjectURL(url);hosted=false;file=f;url=URL.createObjectURL(f);audio.src=url;audio.load();};
 return {
  get ready(){return !!file||hosted;},get name(){return hosted?'THE FLOOR IS BREATHING · V046':file?.name||'Local soundtrack';},get hosted(){return hosted;},get playing(){return started&&!audio.paused&&!audio.ended&&!audio.error;},
  // An ended 48s edit still supplies its final time until the director closes.
  get clock(){return started&&!muted&&!audio.error&&(!audio.paused||audio.ended)?Math.max(0,Math.min(duration,(audio.currentTime||0)-startOffset)):null;},
  get diagnostics(){return {state:mediaState,time:audio.currentTime||0,duration:audio.duration,paused:audio.paused,muted:audio.muted,volume:audio.volume,rate:audio.playbackRate,readyState:audio.readyState,error:lastError};},
  async restore(){if(defaultPath&&!file){try{const response=await fetch(defaultPath,{method:'HEAD',cache:'no-cache'});if(response.ok&&String(response.headers.get('content-type')).startsWith('audio/')&&!file){hosted=true;audio.src=defaultPath;audio.load();return true;}}catch{}}try{const f=await cached(undefined,cacheKey);if(f instanceof Blob&&!file&&!hosted)set(f);return this.ready;}catch{return this.ready;}},
  select(f){if(!f||!f.size||(!String(f.type||'').startsWith('audio/')&&!/\.(wav|mp3|m4a|aac|ogg|flac)$/i.test(f.name)))throw Error('Choose a nonempty audio file.');set(f);return file;},
  save(){if(file)cached(file,cacheKey).catch(()=>{});},
  async start(){if(!this.ready)throw Error('Select the song first.');const id=++attempt;try{audio.currentTime=startOffset;}catch{}audio.muted=false;audio.defaultMuted=false;audio.volume=1;audio.playbackRate=1;muted=false;await audio.play();if(id!==attempt){audio.pause();return false;}if(Number.isFinite(audio.duration)&&audio.duration<startOffset+duration-.5){audio.pause();throw Error('Soundtrack is too short for this edit; select the full track or '+duration+'-second cut.');}started=true;return true;},
  async toggle(t){if(!this.ready)return false;if(started&&!audio.paused){muted=true;audio.pause();return false;}try{audio.currentTime=Math.max(0,Math.min(t+startOffset,audio.duration||duration+startOffset));}catch{}audio.muted=false;audio.volume=1;audio.playbackRate=1;const id=++attempt;await audio.play();if(id!==attempt){audio.pause();return false;}started=true;muted=false;return true;},
  frame(f,t){if(!started||muted||audio.paused)return;if(!f||f.mode!=='overture'){this.silence();return;}
   // Audio runs at native speed. Never seek, alter volume or assign playbackRate from rAF.
   // The supplied edit already contains its end fade. Rendering drift is observed, not forced onto media.
  },
  silence(){attempt++;audio.pause();started=false;audio.playbackRate=1;},
 };
}
