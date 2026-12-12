import {software} from './software.mjs'
import {transport,duration,picked} from './music.mjs'
import {stage} from './stage.mjs'
import {createRenderer} from '../renderer-material.mjs'
import {viewLighting,cinematicGrade} from '../overture-lighting-material.mjs'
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
 const name='work0';
 const info=await (await fetch(name+'.json')).json(),{scale,count,seconds}=info;
 const track=transport({notice:s=>$('#error').textContent=s,end:()=>select(1,true)});
 if(picked()==='original')track.pick('A');
 const mixes=Array.from(document.querySelectorAll('[data-mix]'));
 function label(){
  for(let b of mixes)b.setAttribute('aria-pressed',b.dataset.mix===track.selected);
  $('#listen').href='listen.html?mix='+track.selected
 }
 for(let b of mixes)b.onclick=()=>{track.pick(b.dataset.mix);label()};label();
 const T=await stage(read,scale);T.id='t12';
 const data=new Float32Array(await (await fetch(name+'.bin')).arrayBuffer()),N=seconds*60;
 if(data.length!==N*count*184)throw Error('take length');
 const vec=(k,i,d)=>{let j=(k*count+i)*184+d;return [data[j],data[j+1],data[j+2]]};
 const gl=canvas.getContext("webgl2",{antialias:true,alpha:false,depth:true,powerPreference:"high-performance"});const renderer=gl?createRenderer(canvas):software(canvas,vec,colors);
 renderer.setAfterburn(rigFor(presetParams('rider002')),MATERIALS);
 renderer.showBones('t12');renderer.addBone(T.part,T.normals);
 const boneModel=[scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1];
 const trails=[];if(!gl)trails.push({base:1,chunk:{}});else
 for(let i=0;i<count;i++)for(const j of [12,18])for(const [width,alpha] of [[.038,.116],[.013,.26],[.0065,.96]]){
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
  const t=k*48/N,W=innerWidth,H=innerHeight;
  const performers=Array.from({length:count},(_,i)=>{
   const start=(k*count+i)*184+24;
   return {edition:palette[i],pose:{up:vec(k,i,3),matrices:Array.from({length:10},(_,m)=>data.subarray(start+16*m,start+16*(m+1)))},board:{gimbal:vec(k,i,0),decks:[{pod:vec(k,i,6)},{pod:vec(k,i,9)}]}}
  });
  const L=scale/10,center=[0,-.03*L,0],barNo=t/2;
  const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
  let target=center,yaw=1.18+.33*t,tilt=1.23-.64*cos(t*.39),span=2.54*L,alpha=1;
  let eye,right;
  const orbit=(a,b)=>{right=[cos(a),0,-sin(a)];eye=[sin(a)*sin(b),cos(b),cos(a)*sin(b)]};
  // The cuts share the record's bars. Group shots use the entire T12 envelope.
  const portrait=H>W*1.16;
  const full=portrait?3.42:4.54;
  if(mode){
   const ease=smooth(age/8),axial=portrait?Math.PI:Math.PI/2;
   if(mode===1){orbit((portrait?2.85:2.12)+dragX,.52+dragY);span=full*L}
   else {
    orbit((portrait?axial-.94+1.22*ease:axial+.87-.74*ease)+dragX,1.29-1.14*ease+dragY);
    span=(full+.19-.15*ease)*L;alpha=0
   }
  }else if(t<4||t>=8&&t<12||t>=16&&t<20||t>=26&&t<30||t>=36&&t<40){
   const [hero,local]=t<4?[0,t]:t<12?[1,t-8]:t<20?[4,t-16]:t<30?[3,t-26]:[2,t-36];
   const sample=(l,d)=>vec(max(0,min(N-1,k+l)),hero,d);
   target=sample(0,0);
   const normal=unit([0,1,2].map(j=>[-36,-24,-12,0,12,24,36].reduce((s,l)=>s+sample(l,3)[j],0)));
   const base=t<4?[0,0,1]:t<12?[1,0,0]:t<20?[0,1,0]:[0,0,1];
   const r=unit(cross(normal,base));
   eye=unit(normal.map((v,j)=>v+r[j]*.44*cos(local*.79)));
   right=unit(cross(eye,base));
   span=.19+.13*local+.27*smooth((local-2)/2);
   if(t>=8&&t<12){target=mix(target,vec(k,2,0),.5);span=1.32}
  }else{
   if(t<8){yaw=3.28-.15*(t-4);tilt=.2+.16*(t-4)}
   else if(t<16){yaw=2.04+.23*(t-12);tilt=2.55-.34*(t-12)}
   else if(t<26){yaw=3.15+.18*(t-20);tilt=.21+.16*(t-20)}
   else if(t<36){yaw=1.18+.32*(t-30);tilt=.89+.48*cos(t*.7)}
   else{yaw=(portrait?Math.PI:Math.PI/2)-.63+.13*(t-40);tilt=1.11-.1*(t-40)}
   span=L*(full+.4*cos(t*.44)+.22);orbit(yaw,tilt)
  }
  const cam={marrowBasis:[...right,...cross(eye,right),...eye],target:{x:target[0],y:target[1],z:target[2]},frameSpan:3.25,zoom:3.25/span,marrowDistance:span*(mode?2.25:1.82),anchorX:.5,anchorY:.49};
  const lights=performers.map(p=>viewLighting(T,cam,p.board,1,0));
  const lighting={...lights[0],shadow:mode?Array.from({length:18},()=>[100,100,100,.001]).flat():lights.flatMap(l=>l.shadow),grade:cinematicGrade(t)};
  for(const tr of trails){tr.alpha=tr.base*(mode?1:.78);tr.first=0;tr.chunk.count=k*6}
  renderer.frame(cam,{width:W,height:H,pixelRatio:min(1.5,devicePixelRatio)},{performers:mode?[]:performers,boneModel,boneAlpha:alpha,trails,lighting,background:mode?[.015,.016,.035]:[.04,.035,.05],fog:.21});
  bar.value=k;$('#clock').textContent=mode?'DRAG TO TURN':'REC　'+String(Math.floor(k/60)).padStart(2,'0')+' / '+seconds
 }
 let auto=false,pos=0,playing=false,last=0,dirty=true,mode=0,age=0,dragX=0,dragY=0,pointer;
 const rate=N/duration,tabs=[...document.querySelectorAll('nav button')];
 let audible=true;
 bar.max=N-1;
 function ui(){
 button.textContent=playing?'Ⅱ':pos>=N-1?'↻':'▶';button.ariaLabel=playing?'Pause':'Play';
 $('#audio').textContent=audible?'SOUND ON':'MUTED';
 tabs.forEach((e,i)=>e.classList.toggle('active',i===mode));
 bar.style.visibility=mode?'hidden':'visible';dirty=true
 }
 async function play(){
 if(mode||pos>=N-1){pos=mode=dragX=dragY=age=0}
 $('#start').hidden=true;playing=true;ui();
 if(audible){await track.play(pos/rate);if(!track.active&&playing){playing=false;ui()}}
 }
 function pause(){track.stop();playing=false;ui()}
 function select(i,advance=false){pause();auto=advance;mode=i;age=dragX=dragY=0;pos=i?N-1:0;$('#start').hidden=true;ui();if(!i)play()}
 tabs.forEach((e,i)=>e.onclick=()=>select(i));
 bar.oninput=()=>{pause();pos=+bar.value;$('#start').hidden=true;ui()};
 button.onclick=()=>playing?pause():play();
 $('#audio').onclick=()=>{audible=!audible;if(playing){if(audible)play();else track.stop()}ui()};
 canvas.onpointerdown=e=>{pointer=e;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(pointer&&mode){auto=false;dragX+=(e.clientX-pointer.clientX)*.008;dragY+=(e.clientY-pointer.clientY)*.007;pointer=e;dirty=true}};
 canvas.onlostpointercapture=()=>pointer=null;
 onresize=()=>dirty=true;
 document.onvisibilitychange=()=>{last=0;if(document.hidden)pause()};
 $('#error').textContent='';ui();$('#start').hidden=false;$('#start').onclick=play;
 function frame(now){
 const dt=min(.33,(now-(last||now))/1000);last=now;
 if(!document.hidden){
 if(playing){
 const next=audible?track.tick()*rate:pos+dt*rate;
 if(playing){pos=min(N-1,next);dirty=true;if(pos>=N-1)select(1,true)}
 }else if(mode){
 if(!pointer&&!dragX&&!dragY)age+=dt;
 if(auto&&mode===1&&age>3.7&&!pointer)select(2);
 if(mode===2&&age<8.4&&!pointer&&!dragX&&!dragY)dirty=true
 }
 if(dirty){render(Math.floor(pos));dirty=false}
 }
 requestAnimationFrame(frame)
 }
 if(location.search.includes('revelation'))select(2);else if(location.search.includes('residue'))select(1);
 requestAnimationFrame(frame)
}
run().catch(e=>{$('#error').textContent=e.message;console.error(e)})
