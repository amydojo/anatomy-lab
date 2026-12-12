import {stage} from './stage.mjs'
import {createRenderer} from '../renderer-company.mjs'
import {viewLighting,cinematicGrade} from '../overture-lighting-company.mjs'
import {MATERIALS} from '../../caster/afterburn.mjs'
import {presetParams} from '../../caster/plant.mjs'
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs'
const $=x=>document.querySelector(x),canvas=$('canvas'),button=$('button'),bar=$('input');
const {sin,cos,max,min,hypot}=Math;
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],unit=v=>v.map(x=>x/(hypot(...v)||1)),delta=(a,b)=>a.map((x,i)=>x-b[i]);
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
const palette=['afterburn','vermilion','sage','ink','ochre','lilac'],colors=[[.18,.91,1],[1,.32,.12],[.46,1,.64],[.68,.45,1],[1,.72,.14],[1,.28,.69]];
async function run(){
 const read=async f=>{let r=await fetch('../../../'+f);if(!r.ok)throw Error(f);return r.arrayBuffer()};
 const name=location.search.includes('duet')?'duet':'first';
 const info=await (await fetch(name+'.json')).json(),{scale,count,seconds}=info;
 const T=await stage(read,scale);T.id='t12';
 const data=new Float32Array(await (await fetch(name+'.bin')).arrayBuffer()),N=seconds*60;
 if(data.length!==N*count*184)throw Error('take length');
 const renderer=createRenderer(canvas);
 renderer.setAfterburn(rigFor(presetParams('rider002')),MATERIALS);
 renderer.showBones('t12');renderer.addBone(T.part,T.normals);
 const boneModel=[scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1];
 const vec=(k,i,d)=>Array.from(data.subarray((k*count+i)*184+d,(k*count+i)*184+d+3));
 const trails=[];
 for(let i=0;i<count;i++)for(const j of [12,18])for(const [width,alpha] of [[.0058,.36],[.0014,.97]]){
  const p=[],norm=[],off=[],times=[],speed=[];let prev;
  for(let k=0;k<N;k++){
   const point=vec(k,i,j),normal=vec(k,i,j+3),tangent=delta(vec(min(k+1,N-1),i,j),vec(max(k-1,0),i,j));
   const side=unit(cross(normal,tangent)),edge=[-1,1].map(sign=>point.map((x,h)=>x+.0011*normal[h]+sign*width*side[h]));
   if(prev)for(const v of [prev[0],prev[1],edge[1],prev[0],edge[1],edge[0]]){const u=v===prev[0]||v===prev[1]?k-1:k,sg=v===prev[0]||v===edge[0]?-1:1;
   p.push(...v);norm.push(...normal);off.push(...side.map(x=>x*width*sg),sg);times.push(u/60);speed.push(hypot(...tangent)*30)}
   prev=edge
  }
  const chunk=renderer.trailPage(p.length/3);
  chunk.write(0,...[p,norm,off,times,speed].map(v=>new Float32Array(v)));chunk.styled=true;
  trails.push({chunk,color:colors[i],alpha,material:width>.004?'ghost':'glass',expression:'original'})
 }
 function render(k){
  const t=k/60,W=innerWidth,H=innerHeight;
  const performers=Array.from({length:count},(_,i)=>{
   const start=(k*count+i)*184+24;
   return {edition:palette[i],pose:{up:vec(k,i,3),matrices:Array.from({length:10},(_,m)=>data.subarray(start+16*m,start+16*(m+1)))},board:{gimbal:vec(k,i,0),decks:[{pod:vec(k,i,6)},{pod:vec(k,i,9)}]}}
  });
  const middle=[0,1,2].map(j=>performers.reduce((s,p)=>s+p.board.gimbal[j],0)/count);
  const phrase=(a,b)=>smooth((t-a)/(b-a));
  const wide=phrase(1.5,4.4)*(1-phrase(4.5,6.8));
  const solo=1-phrase(1.4,3.1)+phrase(10,11.8)*(1-phrase(12.6,14.6));
  const hero=t<8?0:1;
  const centre=middle.map((v,j)=>.23*v+.77*info.origin[j]);
  const target=centre.map((x,j)=>x+(vec(k,hero,0)[j]-x)*solo+(j===2?-x*wide:0));
  const ang=.41*t-.84,tilt=.57+.36*cos(t*.64)+.34*solo;
  const right=[cos(ang),0,-sin(ang)],eye=[sin(ang)*sin(tilt),cos(tilt),cos(ang)*sin(tilt)];
  const span=(.9+.055*cos(t*.9))*(1-solo)+.202*solo+wide*2.55;
  const cam={marrowBasis:[...right,...cross(eye,right),...eye],target:{x:target[0],y:target[1],z:target[2]},frameSpan:3.25,zoom:3.25/span,marrowDistance:span*1.2,anchorX:.5,anchorY:.49};
  const lights=performers.map(p=>viewLighting(T,cam,p.board,1,0));
  const lighting={...lights[0],shadow:lights.flatMap(l=>l.shadow),grade:cinematicGrade(t)};
  for(const tr of trails){tr.styleClock=t;tr.first=0;tr.chunk.count=k*6}
  renderer.frame(cam,{width:W,height:H,pixelRatio:min(1.5,devicePixelRatio)},{performers,boneModel,trails,lighting,background:[.04,.035,.05],fog:.42});
  bar.value=k;$('#clock').textContent=String(Math.floor(t)).padStart(2,'0')+' / '+seconds
 }
 let pos=0,playing=true,last=0,dirty=true;
 bar.max=N-1;
 function ui(){button.textContent=playing?'Ⅱ':pos>=N-1?'↻':'▷';button.ariaLabel=playing?'Pause':'Play'}
 bar.oninput=()=>{pos=+bar.value;playing=false;dirty=true;ui()};
 button.onclick=()=>{if(pos>=N-1)pos=0;playing=!playing;ui()};
 onresize=()=>dirty=true;
 $('#error').textContent='';$('#tag').textContent=count===6?'SIX ⇄':'DUET ⇄';$('#tag').href=location.pathname+(name==='duet'?'':'?duet');
 function frame(now){if(playing&&!document.hidden){pos=min(N-1,pos+min(100,now-(last||now))*.044);dirty=true;if(pos===N-1){playing=false;ui()}}last=now;if(dirty){render(Math.floor(pos));dirty=false}requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
run().catch(e=>{$('#error').textContent=e.message;console.error(e)})
