import {frameAt} from './timeline.mjs'
import {stage} from './stage.mjs'
import {graphics} from './graphics.mjs'
import {director} from './camera.mjs'
const $=x=>document.querySelector(x),canvas=$('#stage'),control=$('#play'),slider=$('input'),chooser=$('select'),msg=$('#notice'),hint=$('#hint'),bloom=$('#bloom'),blur=bloom.getContext('2d')
const query=new URLSearchParams(location.search)
const {floor,min,max,hypot}=Math,clamp=(x,a,b)=>min(b,max(a,x)),pad=n=>String(floor(n)).padStart(2,'0')
const audio=new Audio('room.mp3');audio.preload='none';audio.loop=false
let sound=false,t=0,age=0,playing=true,mode=query.has('revelation')?2:query.has('residue')?1:0
let dx=0,dy=0,zoom=1,dirty=true,dragged=false,elapsed=0,duration=72
const about=$('dialog')
$('#about').onclick=()=>about.showModal()
$('#close').onclick=()=>about.close()
about.onclick=e=>{if(e.target===about)about.close()}
let timer
function flash(s){
 hint.textContent=s;hint.style.opacity=1;clearTimeout(timer)
 timer=setTimeout(()=>hint.style.opacity=0,3300)
}
function refreshAudio(){
 $('#sound').classList.toggle('on',sound);$('#sound span').textContent=sound?'Sound on':'Sound off'
 $('#sound').setAttribute('aria-label',sound?'Turn sound off':'Turn sound on')
 $('#mute').style.display=sound?'none':''
 if(!sound||!playing){audio.pause();return}
 if(!mode)audio.currentTime=t
 else if(audio.ended)audio.currentTime=0
 audio.play().catch(e=>{if(e.name==='AbortError')return;sound=false;refreshAudio();flash('Tap sound to retry')})
}
$('#sound').onclick=()=>{sound=!sound;refreshAudio()}
function mark(){
 control.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="'+(playing?'M3 2h3v12H3zM10 2h3v12h-3z':'M3 1l11 7-11 7z')+'"/></svg>';control.setAttribute('aria-label',playing?'Pause':'Play')
 dirty=true
}
function toggle(){playing=!playing;if(playing&&mode)dragged=false;mark();refreshAudio()}
control.onclick=toggle
const events=new Map()
function span(){const [a,b]=events.values();return b?hypot(a[0]-b[0],a[1]-b[1]):1}
function magnify(x){zoom=clamp(zoom*x,.55,7);dirty=dragged=true}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);events.set(e.pointerId,[e.clientX,e.clientY]);hint.style.opacity=0}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{events.delete(e.pointerId);dirty=true}
canvas.onpointermove=e=>{
 let p=events.get(e.pointerId);if(!p)return
 const prev=span()
 events.set(e.pointerId,[e.clientX,e.clientY])
 if(events.size===2){magnify(span()/max(prev,1));return}
 const speed=4.4/min(innerWidth,innerHeight)/Math.sqrt(zoom)
 dx-=(e.clientX-p[0])*speed;dy-=(e.clientY-p[1])*speed;dirty=dragged=true
}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-.001*e.deltaY))}
canvas.ondblclick=reset
function reset(){dx=dy=0;zoom=1;dragged=false;dirty=true}
window.onresize=()=>dirty=true
document.onvisibilitychange=()=>{if(document.hidden&&playing)toggle()}
window.onkeydown=e=>{
 if(e.key===' '&&document.activeElement===document.body){e.preventDefault();toggle()}
 if(e.key==='Escape')reset()
}
async function load(file){
 const response=await fetch(file)
 if(!response.ok)throw Error('Unable to load '+file)
 return response.arrayBuffer()
}
async function run(){
 const receipt=await (await fetch('receipt.json')).json()
 const [T,buffer,poses]=await Promise.all([stage(f=>load('../../../'+f),20),load('trace.bin'),load('cast.bin')])
 const trace=new Float32Array(buffer),cast=new Float32Array(poses),number=receipt.groups.length
 if(buffer.byteLength!==number*2160*12*16||cast.length!==(number*72+240)*960)throw Error('Incomplete recording')
 const draw=graphics(canvas,T,buffer,query.has('cpu'))
 const gpu=!!canvas.getContext('webgl2')
 const nav=[...document.querySelectorAll('nav button')]
 let last,firstPass,count,opening,series
 const fresh=()=>{last=performance.now();dirty=true}
 function screen(m,restart=false){
  reset();mode=m;age=0;elapsed=0
  if(!mode){hint.style.opacity=0;if(restart||t>=duration)t=0}
  else{t=duration;flash('Drag to orbit  ·  Pinch or scroll to zoom')}
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  slider.setAttribute('aria-label',mode?'Inspect contact history':'Performance timeline')
  playing=true;mark();refreshAudio();fresh()
 }
 for(const b of nav)b.onclick=()=>screen(+b.dataset.mode,true)
 audio.onended=()=>{if(!mode)screen(2);else if(playing&&sound){audio.currentTime=0;refreshAudio()}}
 function select(){
  series=receipt.cuts[chooser.value];firstPass=series.chapters[0];count=series.chapters.length
  opening=firstPass===0?8:0
  duration=count*2+opening;slider.max=duration
  screen(mode,true)
 }
 if(Object.hasOwn(receipt.cuts,query.get('cut')))chooser.value=query.get('cut')
 chooser.onchange=select
 slider.oninput=()=>{
  t=+slider.value
  if(!mode&&playing)toggle()
  dirty=true
  if(!mode&&t<8)reset()
 }
 select()
 if(query.get('at')!==null){t=clamp(+query.get('at')||0,0,duration);toggle()}
 msg.hidden=true
 let previous=0
 function animate(now){
  const dt=max(0,(now-last)/1000);last=now
  if(playing){
   if(!mode){
    t=sound&&!audio.paused&&audio.readyState>=2?audio.currentTime:t+dt
    if(t>=duration-.002)screen(2)
   }else if(!dragged)age+=dt
   elapsed+=dt
  }
  if(!dirty&&(!playing||(mode&&dragged&&(mode===1||elapsed>3.9))||now-previous<1000/(gpu?48:25)-1)){requestAnimationFrame(animate);return}
  previous=now;dirty=false
  const ratio=min(devicePixelRatio||1.5,gpu?2.4:1.55,(gpu?1880:1080)/max(innerWidth,innerHeight))
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;bloom.width=max(1,w>>2);bloom.height=max(1,h>>2)}
  const {macro,passes,step,sample,first,end,poseOffset}=frameAt(t,mode,firstPass,count,number)
  const config=director({trace,firstPass,count,passes,w,h,mode,t,age,dx,dy,zoom,elapsed})
  draw({...config,w,h,first,end,moving:playing&&(!mode||!dragged)||events.size>0,cast:mode?null:cast.subarray(poseOffset,poseOffset+960),tail:mode?0:min(12*(sample+1),macro?280:1950)})
  blur.drawImage(canvas,0,0,bloom.width,bloom.height)
  const dip=mode||macro||step===0?0:max(0,1-sample/86)
  canvas.style.opacity=1-.31*dip
  bloom.style.opacity=mode?.49:macro?.12:.25
  slider.value=t;slider.style.setProperty('--p',100*t/duration+'%')
  $('#clock').textContent=pad(t/60)+':'+pad(t%60)+' / '+pad(duration/60)+':'+pad(duration%60)
  $('#counter').textContent=mode?(end-first).toLocaleString('en-US')+' contacts':(macro?'Riding speed': 'Time-lapse')+'  ·  '+pad(step+1)+' / '+pad(count)
  requestAnimationFrame(animate)
 }
 requestAnimationFrame(animate)
}
run().catch(e=>{msg.hidden=false;msg.textContent=e.message;console.error(e)})
