// FIELD 022 — transient world-space light, depth-tested with anatomy.
// No persistent ink, no physical state writes, no camera or shader overrides.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>len(a)>1e-8?mul(a,1/len(a)):f.slice();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const VIOLET=[.60,.45,.94],ICE=[.75,.84,1],CORE=[.92,.91,1];
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const clonePoint=q=>q&&finite(q.point)&&finite(q.normal)?{target:q.target,point:q.point.slice(),normal:unit(q.normal)}:null;
export function remainingPath(path,p){
 if(path.length<2)return [p];
 let best=Infinity,index=0;
 for(let i=0;i<path.length-1;i++){
  const a=path[i],d=sub(path[i+1],a),u=clamp(dot(sub(p,a),d)/Math.max(1e-12,dot(d,d))),dist=len(sub(p,add(a,mul(d,u))));
  if(dist<best){best=dist;index=i;}
 }
 return [p.slice(),...path.slice(index+1)];
}
function resample(path,count=22){
 const distances=[0];for(let i=1;i<path.length;i++)distances.push(distances[i-1]+len(sub(path[i],path[i-1])));
 const total=distances.at(-1);if(total<1e-7)return [];
 let j=0;return Array.from({length:count+1},(_,i)=>{const d=total*i/count;while(j<path.length-2&&distances[j+1]<d)j++;return mix(path[j],path[j+1],clamp((d-distances[j])/Math.max(1e-9,distances[j+1]-distances[j])));});
}
function ribbon(gp,gn,points,view,width,offset,phase){
 const vertices=[];
 for(let i=0;i<points.length;i++){
  const u=i/(points.length-1),t=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)])),side=unit(cross(t,view),unit(cross(t,[0,1,0]),[1,0,0])),other=unit(cross(t,side));
  const taper=Math.pow(Math.sin(Math.PI*u),.8);
  const wave=offset*taper*Math.cos(u*Math.PI*2-phase),p=add(points[i],add(mul(side,wave),mul(other,offset*taper*.45*Math.sin(u*Math.PI*2-phase))));
  const w=width*(.28+.72*taper);vertices.push([add(p,mul(side,-w)),add(p,mul(side,w))]);
 }
 for(let i=1;i<vertices.length;i++){const a=vertices[i-1],b=vertices[i];for(const p of [a[0],a[1],b[1],a[0],b[1],b[0]]){gp.push(...p);gn.push(...view);}}
}
export function createField(){
 let flight=null,lock=null,landing=null,lastMode='idle',vertices=0;
 return {
  begin(result,preview,now){flight={path:(result.path||[]).filter(finite).map(p=>p.slice()),target:clonePoint(preview),at:now};lock=null;landing=null;},
  land(regions,now){landing={at:now,regions:regions.filter(g=>finite(g.point)&&finite(g.normal)).map(g=>({point:g.point.slice(),normal:unit(g.normal)}))};flight=lock=null;},
  reset(){flight=lock=landing=null;lastMode='idle';vertices=0;},
  draw({now,board,cam,locking,preview,airborne,gp,gn,run,ring}){
   const start=gp.length/3,view=unit(cam.marrowBasis?.slice(6,9)||[0,0,1]),p=board.gimbal;
   if(!finite(p))return;
   let target=null,path=null,alpha=0,mode='idle';
   if(locking){
    const q=clonePoint(preview);
    // Hold a provisional beacon briefly instead of flickering through candidates.
    // The final beacon always uses the actual admitted point, never this hint.
    if(q&&(!lock||now-lock.at>=180))lock={q,at:now,started:lock?.started??now};
    if(lock){target=lock.q;const end=add(target.point,mul(target.normal,.012)),d=len(sub(end,p)),mid=add(mix(p,end,.5),[0,Math.min(.07,d*.16),0]);path=[p,mid,end];alpha=.11*ease((now-lock.started)/90);mode='lock';}
   }else lock=null;
   if(airborne&&flight&&flight.path.length>1){
    target=flight.target;path=remainingPath(flight.path,p);
    const distance=len(sub(path.at(-1),p));alpha=.46*ease((now-flight.at+45)/170)*(.28+.72*ease(distance/.09));mode='flight';
   }else if(!airborne)flight=null;
   if(target&&alpha>0){
    const c=add(target.point,mul(target.normal,.0024)),s=.82+.18*Math.sin(now*.006);
    run(VIOLET,alpha*.53,()=>ring(gp,gn,c,target.normal,.014*s,.016*s,32));
    run(ICE,alpha*.75,()=>ring(gp,gn,c,target.normal,.0055,.0072,24));
    run(CORE,alpha*.55,()=>ring(gp,gn,c,target.normal,0,.0028,16));
   }
   if(path&&alpha>0){
    const points=resample(path,22);
    if(points.length>1){
     const phase=now*.0036;
     run(VIOLET,alpha*.23,()=>ribbon(gp,gn,points,view,.0036,.009,phase));
     run(ICE,alpha*.48,()=>ribbon(gp,gn,points,view,.0010,.009,phase));
     run(VIOLET,alpha*.32,()=>ribbon(gp,gn,points,view,.00085,-.009,phase));
     run(CORE,alpha*.40,()=>ribbon(gp,gn,points,view,.00055,0,0));
    }
   }
   if(landing){
    const t=(now-landing.at)/620;
    if(t>=1||t<0)landing=null;
    else{mode='absorption';const a=(1-t)*(1-t);
     for(const g of landing.regions){
      const c=add(g.point,mul(g.normal,.0028)),r=.026*(1-ease(t))+.003;
      run(VIOLET,.34*a,()=>ring(gp,gn,c,g.normal,r,r+.0022,28));
      run(ICE,.54*a,()=>ring(gp,gn,c,g.normal,.0025,.0044,24));
     }
    }
   }
   lastMode=mode;vertices=gp.length/3-start;
  },
  get state(){return {mode:lastMode,vertices,target:flight?.target?.target??lock?.q?.target??null};}
 };
}
