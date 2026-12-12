import {software} from './software.mjs'
import {instrument} from './music.mjs'
import {stage} from './stage.mjs'
import {createRenderer} from '../renderer-wrap.mjs'
import {viewLighting,cinematicGrade} from '../overture-lighting-wrap.mjs'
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
 const id=Number(new URLSearchParams(location.search).get('take'))||0,name='work'+id;
 $('#take').textContent=['I','II','III'][id]+'  ⇄';$('#take').onclick=()=>location.search='?take='+((id+1)%3);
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
 for(let i=0;i<count;i++)for(const j of [12,18])for(const [width,alpha] of [[.022,.16],[.005,.98]]){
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
  const L=scale/10,center=[0,0,-.9*L],barNo=t/2;
  const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
  let target=center,yaw=1.18+.33*t,tilt=1.23-.64*cos(t*.39),span=2.54*L,alpha=1;
  let eye,right;
  const orbit=(a,b)=>{right=[cos(a),0,-sin(a)];eye=[sin(a)*sin(b),cos(b),cos(a)*sin(b)]};
  if(mode){
   const u=smooth(age/6);
   if(mode===1){orbit(2.14+dragX,1.04+dragY);span=3.12*L}
   else {orbit(info.yaw+1.16*u+dragX+.16*sin(min(age,12)*.38),1.5-.58*u+dragY+.19*sin(min(age,12)*.53));span=(2.56-.10*u)*L;alpha=0}
  }else if(t<6||t>=14&&t<20||t>=26&&t<32||t>=38&&t<42){
   const hero=t<6?0:t<20?0:t<32?3:4,local=t-(t<6?0:t<20?14:t<32?26:38);
   target=vec(k,hero,0);
   const normal=unit([0,1,2].map(j=>[-24,-12,0,12,24].reduce((s,l)=>s+vec(max(0,min(N-1,k+l)),hero,3)[j],0)));
   eye=unit(normal.map((v,j)=>v+(j===0?.44*cos(local*.78):0)));
   right=unit(cross(eye,[0,-eye[2],eye[1]]));
   span=.167+.055*local+.22*smooth((local-2)/3)
  }else{
   if(t<14){span=L*(4.45-1.95*smooth((t-6)/6));target=mix([0,0,0],center,smooth((t-6)/6));yaw=.45+(t-6)*.23}
   if(t>=20&&t<26){yaw=-1.43+.16*(t-20);tilt=2.35-.2*(t-20)}
   if(t>=32&&t<38){yaw=2.48-.23*(t-32);tilt=1.97+.56*sin(t*.68)}
   if(t>=42){yaw=1.85-.14*(t-42);tilt=1.58-.52*smooth((t-42)/6)}
   orbit(yaw,tilt)
  }
  const cam={marrowBasis:[...right,...cross(eye,right),...eye],target:{x:target[0],y:target[1],z:target[2]},frameSpan:3.25,zoom:3.25/span,marrowDistance:span*(mode?2.8:1.65),anchorX:.5,anchorY:.49};
  const lights=performers.map(p=>viewLighting(T,cam,p.board,1,0));
  const lighting={...lights[0],shadow:mode?Array.from({length:18},()=>[100,100,100,.001]).flat():lights.flatMap(l=>l.shadow),grade:cinematicGrade(t)};
  for(const tr of trails){tr.alpha=tr.base*(mode?1:.78);tr.first=0;tr.chunk.count=k*6}
  renderer.frame(cam,{width:W,height:H,pixelRatio:min(1.5,devicePixelRatio)},{performers:mode?[]:performers,boneModel,boneAlpha:alpha,trails,lighting,background:mode?[.015,.016,.035]:[.04,.035,.05],fog:.21});
  bar.value=k;$('#clock').textContent=mode?'DRAG TO TURN':'REC　'+String(Math.floor(k/60)).padStart(2,'0')+' / '+seconds
 }
 let auto=false,pos=0,playing=false,last=0,dirty=true,mode=0,age=0,dragX=0,dragY=0,pointer;
 const rate=N*108/5760,music=instrument(name,rate),tabs=[...document.querySelectorAll('nav button')];
 bar.max=N-1;
 function ui(){$("#start").hidden=true;
 button.textContent=playing?'Ⅱ':pos>=N-1?'↻':'▷';button.ariaLabel=playing?'Pause':'Play';
 tabs.forEach((e,i)=>e.classList.toggle('active',i===mode));
 bar.style.visibility=mode?'hidden':'visible';dirty=true;
 music.sync(pos,playing&&!document.hidden)
 }
 function select(i,advance=false){auto=advance;mode=i;age=dragX=dragY=0;pos=i?N-1:0;playing=!i;ui()}
 tabs.forEach((e,i)=>e.onclick=()=>select(i));
 bar.oninput=()=>{pos=+bar.value;playing=false;ui()};
 button.onclick=()=>{if(mode||pos>=N-1)return select(0);playing=!playing;ui()};
 $('#audio').onclick=async()=>{try{$('#audio').textContent=await music.toggle(pos)?'SOUND −':'SOUND ＋';ui()}catch{$('#audio').textContent='NO AUDIO'}};
 canvas.onpointerdown=e=>{pointer=e;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(pointer&&mode){dragX+=(e.clientX-pointer.clientX)*.008;dragY+=(e.clientY-pointer.clientY)*.007;pointer=e;dirty=true}};
 canvas.onlostpointercapture=()=>pointer=null;
 onresize=()=>dirty=true;
 document.onvisibilitychange=()=>{last=0;ui()};
 $('#error').textContent='';ui();$('#start').hidden=false;
 $('#start').onclick=()=>{select(0);$('#audio').click()};

 function frame(now){
 const dt=min(.33,(now-(last||now))/1000);last=now;
 if(!document.hidden){
 if(playing){pos=min(N-1,music.clock()??(pos+dt*rate));dirty=true;music.sync(pos,true);if(pos===N-1)select(1,true)}
 else if(mode){age+=dt;if(auto&&mode===1&&age>3&&!pointer&&!dragX&&!dragY)select(2);if(mode===2&&age<12.5&&!pointer&&!dragX&&!dragY)dirty=true}
 if(dirty){render(Math.floor(pos));dirty=false}
 }
 requestAnimationFrame(frame)
 }
 if(location.search.includes('revelation'))select(2);else if(location.search.includes('residue'))select(1);
 requestAnimationFrame(frame)
}
run().catch(e=>{$('#error').textContent=e.message;console.error(e)})
