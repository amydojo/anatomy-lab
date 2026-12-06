// DIRECTOR / TEMP SCORE. Local-only user-supplied recording, no remote upload.
export const DURATION=34;
export function trackGain(t,duration=DURATION){return Math.max(0,Math.min(1,(duration-t)/.85));}
export function trackCorrection(t,current){const e=t-current;return Math.abs(e)>.35?{seek:t,rate:1}:{seek:null,rate:Math.max(.97,Math.min(1.03,1+e*.1))};}
const DB='hoverbone-local-score',STORE='tracks',KEY='floor-is-breathing-v046';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function cached(file){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction(STORE,file?'readwrite':'readonly'),s=tx.objectStore(STORE),r=file?s.put(file,KEY):s.get(KEY);tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{d.close();}}
export function createLocalScore(){
 const audio=new Audio();audio.preload='auto';audio.loop=false;let url=null,file=null,started=false,muted=false;
 const set=f=>{audio.pause();if(url)URL.revokeObjectURL(url);file=f;url=URL.createObjectURL(f);audio.src=url;audio.load();};
 return {
  get ready(){return !!file;},get name(){return file?.name||'Local soundtrack';},get playing(){return started&&!audio.paused;},
  async restore(){try{const f=await cached();if(f instanceof Blob&&!file)set(f);return !!file;}catch{return false;}},
  async select(f){if(!f||(!f.type.startsWith('audio/')&&!/\.(wav|mp3|m4a|aac|ogg|flac)$/i.test(f.name)))throw Error('Choose an audio file.');set(f);try{await cached(f);return true;}catch{return false;}},
  async start(){if(!file)throw Error('Select the song first.');audio.currentTime=0;audio.volume=1;audio.playbackRate=1;muted=false;await audio.play();started=true;},
  async toggle(t){if(!file)return false;if(started&&!audio.paused){muted=true;audio.pause();return false;}audio.currentTime=Math.max(0,Math.min(t,audio.duration||DURATION));audio.volume=trackGain(t);audio.playbackRate=1;await audio.play();started=true;muted=false;return true;},
  frame(f,t){if(!started||muted||audio.paused)return;if(!f||f.mode!=='overture'){this.silence();return;}audio.volume=trackGain(t);const c=trackCorrection(t,audio.currentTime);if(c.seek!==null&&Number.isFinite(audio.duration)&&c.seek<audio.duration)audio.currentTime=c.seek;audio.playbackRate=c.rate;},
  silence(){audio.pause();started=false;audio.playbackRate=1;},
 };
}
