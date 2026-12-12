import {software} from './software.mjs'
import {instrument} from './music.mjs'
import {stage} from './stage.mjs'
import {createRenderer} from '../renderer-ballet.mjs'
import {viewLighting,cinematicGrade} from '../overture-lighting-ballet.mjs'
import {MATERIALS} from '../../caster/afterburn.mjs'
import {presetParams} from '../../caster/plant.mjs'
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs'
const $=x=>document.querySelector(x),canvas=$('canvas'),button=$('#play'),bar=$('input');
const {sin,cos,max,min,hypot}=Math;
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],unit=v=>v.map(x=>x/(hypot(...v)||1)),delta=(a,b)=>a.map((x,i)=>x-b[i]);
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
const palette=['afterburn','vermilion','sage','ink','ochre','lilac'],colors=[[1,.51,.23],[1,.87,.55],[.33,.84,1],[.65,.94,1],[1,.32,.39],[1,.65,.64]];
async function run(){
 const read=async f=>{let r=await fetch('../../../'+f);if(!r.ok)throw Error(f);return r.arrayBuffer()};
 const name='work', view=await (await fetch('view.json')).json();
 const info=await (await fetch(name+'.json')).json(),{scale,count,seconds}=info;
 const T=await stage(read,scale);T.id='t12';
 const data=new Float32Array(await (await fetch(name+'.bin')).arrayBuffer()),N=seconds*60;
 if(data.length!==N*count*184)throw Error('take length');
 const vec=(k,i,d)=>Array.from(data.subarray((k*count+i)*184+d,(k*count+i)*184+d+3));
 const renderer=canvas.getContext("webgl2",{antialias:true,alpha:false,depth:true,powerPreference:"high-performance"})?createRenderer(canvas):software(canvas,vec,colors);
 renderer.setAfterburn(rigFor(presetParams('rider002')),MATERIALS);
 renderer.showBones('t12');renderer.addBone(T.part,T.normals);
 const boneModel=[scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1];
 const trails=[];
 for(let i=0;i<count;i++)for(const j of [12,18])for(const [width,alpha] of [[.006,.10],[.0012,.83]]){
  const p=[],norm=[],off=[],times=[],speed=[];let prev;
  for(let k=0;k<N;k++){
   const point=vec(k,i,j),normal=vec(k,i,j+3),tangent=delta(vec(min(k+1,N-1),i,j),vec(max(k-1,0),i,j));
   const side=unit(cross(normal,tangent)),edge=[-1,1].map(sign=>point.map((x,h)=>x+.0011*normal[h]+sign*width*side[h]));
   if(prev&&hypot(...delta(point,vec(k-1,i,j)))<.025)for(const v of [prev[0],prev[1],edge[1],prev[0],edge[1],edge[0]]){const u=v===prev[0]||v===prev[1]?k-1:k,sg=v===prev[0]||v===edge[0]?-1:1;
   p.push(...v);norm.push(...normal);off.push(...side.map(x=>x*width*sg),sg);times.push(u/60);speed.push(hypot(...tangent)*30)}
   prev=edge
  }
  if(p.length!==18*(N-1))throw Error("Discontinuous take requires a new segment");
  const chunk=renderer.trailPage(p.length/3);
  chunk.write(0,...[p,norm,off,times,speed].map(v=>new Float32Array(v)));chunk.styled=false;
  trails.push({base:alpha,chunk,color:colors[i],alpha,material:width>.004?'ghost':'glass',expression:'original'})
 }
 function render(k){
  const t=k/60,W=innerWidth,H=innerHeight;
  const performers=Array.from({length:count},(_,i)=>{
   const start=(k*count+i)*184+24;
   return {edition:palette[i],pose:{up:vec(k,i,3),matrices:Array.from({length:10},(_,m)=>data.subarray(start+16*m,start+16*(m+1)))},board:{gimbal:vec(k,i,0),decks:[{pod:vec(k,i,6)},{pod:vec(k,i,9)}]}}
  });
  const ramp=(a,b)=>smooth((t-a)/(b-a)),duo=ramp(5.5,7)*(1-ramp(8.1,9.6)),close=1-ramp(.65,3.3)+ramp(11,12.7)*(1-ramp(13.55,15.5));
  const hero=t<5?0:3,focus=vec(k,hero,0);
  const roll=W<H?Math.PI/2:0;
  const angle=.42+t*.34,turn=ramp(15,19);
  const wide=ramp(2.2,3.8)*(1-ramp(3.95,5.65));
  let target=info.origin.map((x,j)=>x+(focus[j]-x)*close+duo*((vec(k,2,0)[j]+vec(k,3,0)[j])/2-x)+(j===2?.8*wide:0));
  let yaw=angle*(1-turn)+turn*(2*Math.PI+roll+.32),tilt=.62+.31*cos(.86*t)+.18*close;
  let span=(1.67-.31*turn)*(1-duo-close)+.57*duo+(.19+.042*cos(t*2))*close+1.72*wide;
  let alpha=1;
  if(mode){
   const reveal=mode===2?smooth(age/3.8):0;
   target=info.origin;
   yaw=roll+.32+dragX;tilt=.87+dragY;
   span=1.48-.24*reveal+(W>H?.22:.0);
   if(mode===2){yaw=roll+.32*(1-reveal)+dragX;tilt=1.3*(1-reveal)+dragY;alpha=0}
   else alpha=.32;
  }
  let right=[cos(yaw),0,-sin(yaw)],eye=[sin(yaw)*sin(tilt),cos(tilt),cos(yaw)*sin(tilt)];
  if(mode===2){
   const a=view.tilt;
   const rx=([x,y,z])=>[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)];
   right=rx(right);eye=rx(eye)
  }
  const cam={marrowBasis:[...right,...cross(eye,right),...eye],target:{x:target[0],y:target[1],z:target[2]},frameSpan:3.25,zoom:3.25/span,marrowDistance:span*(mode?3:1.45),anchorX:.5,anchorY:.49};
  const lights=performers.map(p=>viewLighting(T,cam,p.board,1,0));
  const lighting={...lights[0],shadow:mode?Array.from({length:18},()=>[100,100,100,.001]).flat():lights.flatMap(l=>l.shadow),grade:cinematicGrade(t)};
  for(const tr of trails){tr.alpha=tr.base*(mode?1:.78);tr.first=0;tr.chunk.count=k*6}
  renderer.frame(cam,{width:W,height:H,pixelRatio:min(1.5,devicePixelRatio)},{performers:mode?[]:performers,boneModel,boneAlpha:alpha,trails,lighting,background:mode?[.015,.016,.035]:[.04,.035,.05],fog:.21});
  bar.value=k;$('#clock').textContent=mode?'DRAG TO TURN':'REC　'+String(Math.floor(t)).padStart(2,'0')+' / '+seconds
 }
 let auto=false,pos=0,playing=true,last=0,dirty=true,mode=0,age=0,dragX=0,dragY=0,pointer;
 const rate=38,music=instrument(vec,N,rate),tabs=[...document.querySelectorAll('nav button')];
 bar.max=N-1;
 function ui(){
 button.textContent=playing?'Ⅱ':pos>=N-1?'↻':'▷';button.ariaLabel=playing?'Pause':'Play';
 tabs.forEach((e,i)=>e.classList.toggle('active',i===mode));
 bar.style.visibility=mode?'hidden':'visible';dirty=true;
 music.sync(pos,playing&&!document.hidden)
 }
 function select(i,advance=false){auto=advance;mode=i;age=dragX=dragY=0;pos=i?N-1:0;playing=!i;ui()}
 tabs.forEach((e,i)=>e.onclick=()=>select(i));
 bar.oninput=()=>{pos=+bar.value;playing=false;ui()};
 button.onclick=()=>{if(mode||pos>=N-1)return select(0);playing=!playing;ui()};
 $('#audio').onclick=async()=>{try{$('#audio').textContent=await music.toggle()?'SOUND −':'SOUND ＋';ui()}catch{$('#audio').textContent='NO AUDIO'}};
 canvas.onpointerdown=e=>{pointer=e;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(pointer&&mode){dragX+=(e.clientX-pointer.clientX)*.008;dragY+=(e.clientY-pointer.clientY)*.007;pointer=e;dirty=true}};
 canvas.onlostpointercapture=()=>pointer=null;
 onresize=()=>dirty=true;
 document.onvisibilitychange=()=>{last=0;ui()};
 $('#error').textContent='';
 function frame(now){
 const dt=min(.33,(now-(last||now))/1000);last=now;
 if(!document.hidden){
 if(playing){pos=min(N-1,pos+dt*rate);dirty=true;music.sync(pos,true);if(pos===N-1)select(1,true)}
 else if(mode){age+=dt;if(auto&&mode===1&&age>3&&!pointer&&!dragX&&!dragY)select(2);if(mode===2&&age<4)dirty=true}
 if(dirty){render(Math.floor(pos));dirty=false}
 }
 requestAnimationFrame(frame)
 }
 if(location.search.includes('revelation'))select(2);
 requestAnimationFrame(frame)
}
run().catch(e=>{$('#error').textContent=e.message;console.error(e)})
