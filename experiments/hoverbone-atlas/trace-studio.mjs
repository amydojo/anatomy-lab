// TRACE 016 — film-only optical sculpture of genuine contact samples.
// Separate from live trail buffers and archive. Never bridge separate contact strips.
import {fitOverview,overviewClip,extent} from './ant-camera.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-9?mul(a,1/len(a)):f.slice(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function createContactTrace(){
 let channels=[[],[]],distance=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],segments=0;
 return {add(i,p,n,t,seg){if(!channels[i]||!finite(p)||!finite(n)||!Number.isFinite(t))return;
   const a=channels[i],prev=a.at(-1);if(prev?.seg===seg){const d=len(sub(p,prev.p));if(d<.0004)return;distance+=d;segments++;}
   a.push({p:p.slice(),n:n.slice(),t,seg});for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}
 },reset(){channels=[[],[]];distance=segments=0;lo.fill(Infinity);hi.fill(-Infinity);},
 get channels(){return channels;},get points(){return channels[0].length+channels[1].length;},get distance(){return distance;},get segments(){return segments;},
 region(){if(segments<4||distance<.003)return null;const center=lo.map((v,i)=>(v+hi[i])*.5),radius=Math.max(.025,len(sub(hi,lo))*.5),corners=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])corners.push([x,y,z]);return {center,radius,corners};}};
}
// Six-sided optical tube: the cross-section stays legible even edge-on.
// Source contact coordinates and discontinuities are unchanged.
export function tubeGeometry(samples,radius,sides=6){
 const capacity=Math.max(0,samples.length-1)*sides*18,P=new Float32Array(capacity),N=new Float32Array(capacity),ends=[],times=[];let offset=0;
 let prev=null;
 for(const b of samples){
  const a=prev;prev=b;if(!a||a.seg!==b.seg)continue;
  const delta=sub(b.p,a.p),d=len(delta);if(d<1e-7)continue;
  const f=unit(delta),axis=Math.abs(f[1])<.85?[0,1,0]:[1,0,0],x=unit(cross(f,axis)),y=unit(cross(f,x));
  const ring=(p,k)=>{const q=2*Math.PI*k/sides,n=add(mul(x,Math.cos(q)),mul(y,Math.sin(q)));return [add(p,mul(n,radius)),n];};
  for(let k=0;k<sides;k++){const q=[ring(a.p,k),ring(a.p,k+1),ring(b.p,k+1),ring(b.p,k)];for(const j of [0,1,2,0,2,3]){P.set(q[j][0],offset);N.set(q[j][1],offset);offset+=3;}}
  times.push(b.t);ends.push(offset/3);
 }
 return {P:P.subarray(0,offset),N:N.subarray(0,offset),times,ends};
}
const countAt=(times,ends,t)=>{let lo=0,hi=times.length;while(lo<hi){const m=(lo+hi)>>1;if(times[m]<=t)lo=m+1;else hi=m;}return lo?ends[lo-1]:0;};
export function createTraceArtwork(renderer,trace){
 const region=trace.region();if(!region)return null;
 const radius=clamp(region.radius*.012,.0011,.032),chunks=[];
 const colors=[[1,.45,.14],[1,.23,.70]];
 try{for(let i=0;i<2;i++){const source=trace.channels[i];for(const [scale,alpha,color] of [[1.8,.075,colors[i]],[1,.98,colors[i].map(c=>.18+.82*c)]]){
   const g=tubeGeometry(source,radius*scale);if(!g.ends.length)continue;
   const gpu=renderer.trailChunk(g.P,g.N);chunks.push({gpu,times:g.times,ends:g.ends,alpha,color,i});
 }}}catch(e){chunks.forEach(c=>c.gpu.dispose());throw e;}
 if(!chunks.length)return null;
 const end=Math.max(...chunks.map(c=>c.times.at(-1))),start=Math.min(...chunks.map(c=>c.times[0]));
 return {region,points:trace.points,segments:trace.segments,start,end,
 items(fraction=1,mode='both'){const time=start+(end-start)*clamp(fraction,0,1);return chunks.flatMap(c=>{const count=countAt(c.times,c.ends,time);return count?[{chunk:{vao:c.gpu.vao,count},alpha:c.alpha*(mode==='nose'&&c.i===1?.10:mode==='tail'&&c.i===0?.10:1),color:c.color}]:[];});},dispose(){chunks.forEach(c=>c.gpu.dispose());}};
}
export function studioView(live,T,art,t,hook=false){
 if(!art)return null;const u=hook?clamp(t/4,0,1):clamp((t-30)/19,0,1),a=hook?.3+.65*u:.3+2.0*smooth(u),rise=.42+.15*Math.sin(Math.PI*u);
 const back=[Math.cos(a)*Math.cos(rise),Math.sin(rise),Math.sin(a)*Math.cos(rise)],camera=fitOverview({...live,zoom:100},art.region,back);
 const alpha=hook?.10+.12*smooth(u):u<.18?.38-.24*smooth(u/.18):u<.45?.14:u<.70?.14+.16*smooth((u-.45)/.25):.30;
 const fraction=hook?1:u<.30?1:u<.48?1-.42*smooth((u-.30)/.18):u<.68?.58+.42*smooth((u-.48)/.20):1;
 const mode=!hook&&u>=.72&&u<.84?'nose':'both';
 return {camera,clip:overviewClip(camera,extent(T)||art.region,art.region.corners),kind:'imprint',boneAlpha:alpha,items:art.items(fraction,mode),hook,marker:null};
}
// Rehearse actual dynamics on a bounded candidate bank before playback. No synthetic curves.
export async function selectTake(T,starts,createRide,dt,intent,progress=()=>{}){
 let best=null;const options=starts.slice(0,3);
 for(let i=0;i<options.length;i++){
  progress(i+1,options.length);const option=options[i],actor=createRide(T,option.spawn),trace=createContactTrace(),state=[{last:null,seg:0},{last:null,seg:0}];let safe=true,supported=0,ticks=0;
  const profile=i%2;
  for(let k=0;k<Math.ceil(3.2/dt);k++){
   actor.step(intent(4+k*dt,false,false,false,profile),dt);
   if(k%6===0){ticks++;const regions=actor.regions();if(regions.every(r=>r.supported))supported++;
    if(!Number.isFinite(actor.intrusion())||actor.intrusion()>1e-7){safe=false;break;}
    regions.forEach((r,j)=>{const s=state[j];if(!r.supported){if(s.last){s.seg++;s.last=null;}return;}if(s.last&&len(sub(r.point,s.last))>.04)s.seg++;trace.add(j,r.point,r.normal,k*dt,s.seg);s.last=r.point.slice();});
   }
   if(k%120===119)await new Promise(resolve=>setTimeout(resolve,0));
  }
  const region=trace.region(),ratio=supported/Math.max(1,ticks);
  if(!safe||ratio<.90||!region)continue;
  const score=trace.distance+region.radius*2;
  if(!best||score>best.score)best={option,trace,profile,score,ratio,points:trace.points};
 }
 return best;
}
