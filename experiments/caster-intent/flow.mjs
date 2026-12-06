// CASTER / RESONANCE FLOW — a bounded, read-only display observer.
const clamp01=x=>Math.max(0,Math.min(1,x));
const blend=(a,b,dt,tau)=>a+(b-a)*(1-Math.exp(-dt/tau));
export function flowSignals(m){
  const k=m.p.linkStiffness, b=m.q[3]-m.q[4];
  const ref=Math.max(1e-9,.5*k*(m.p.maxDeck*Math.PI/180)**2);
  const spring=[k*b*m.v[3],-k*b*m.v[4]];
  const actuator=m.torque.map((t,i)=>t*m.v[3+i]);
  const saturation=m.torque.map(t=>clamp01(Math.abs(t)/Math.max(1e-9,m.p.torqueLimit)));
  const energy=.5*k*b*b;
  return {energy,ref,level:clamp01(Math.sqrt(energy/ref)),spring,actuator,saturation,power:spring[0]+spring[1],translation:.5*m.p.mass*(m.v[0]**2+m.v[1]**2)};
}
export const MAX_PULSES=12;
export function createFlow(){
  return {level:0,power:0,port:[0,0],act:[0,0],sat:[0,0],cool:[0,0],sign:[0,0],pulses:[],release:0,drive:0,previous:null};
}
export function advanceFlow(f,m,dt,connected){
  if(!connected){Object.assign(f,createFlow());return;}
  dt=Math.max(0,Math.min(.1,dt));if(!dt)return;
  const s=flowSignals(m), scale=s.ref*5;
  f.level=blend(f.level,s.level,dt,.055);
  f.power=blend(f.power,Math.max(-1,Math.min(1,s.power/scale)),dt,.045);
  const prev=f.previous;
  const motion=prev&&prev.mass===m.p.mass?clamp01((s.translation-prev.energy)/dt/Math.max(1,scale)):0;
  f.previous={energy:s.translation,mass:m.p.mass};
  f.drive=blend(f.drive,motion,dt,.09);
  f.release=Math.max(f.release*Math.exp(-dt/.17),clamp01(-f.power));
  for(const p of f.pulses)p.age+=dt;
  f.pulses=f.pulses.filter(p=>p.age<p.life);
  for(let i=0;i<2;i++){
    f.port[i]=blend(f.port[i],Math.max(-1,Math.min(1,s.spring[i]/scale)),dt,.035);
    f.act[i]=blend(f.act[i],Math.max(-1,Math.min(1,s.actuator[i]/scale)),dt,.05);
    f.sat[i]=blend(f.sat[i],s.saturation[i],dt,.04);
    f.cool[i]=Math.max(0,f.cool[i]-dt);
    const p=f.port[i],sg=Math.abs(p)>.075?Math.sign(p):0;
    if(sg && (!f.cool[i] || sg!==f.sign[i])){
      if(f.pulses.length>=MAX_PULSES)f.pulses.shift();
      f.pulses.push({side:i,dir:sg,age:0,life:.22+.12*(1-Math.abs(p)),strength:Math.abs(p)});
      f.cool[i]=.11;
    }
    f.sign[i]=sg;
  }
}
function point(a,c,b,t){const u=1-t;return [u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]];}
function trace(g,a,c,b){g.beginPath();g.moveTo(...a);g.quadraticCurveTo(...c,...b);}
export function drawFlow(g,f,m,thumbs,T,mode){
  if(!thumbs.some(t=>t.active))return;
  const pts=thumbs.map(t=>[t.ax+(mode==='A'?0:t.x*T),t.ay-t.u*T]);
  g.save();
  g.lineCap='round';
  if(thumbs.every(t=>t.active)){
    const [a,b]=pts,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
    if(d>65){
      const ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
      const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
      const sag=Math.min(17,d*.065)*(1-f.level);
      const mid=[mx+nx*sag,my+ny*sag];
      const arms=pts.map((p,i)=>{
        const sign=i===0?1:-1;
        const end=[p[0]+sign*ux*25,p[1]+sign*uy*25];
        return {end,c:[(end[0]+mid[0])/2+nx*sag*.32,(end[1]+mid[1])/2+ny*sag*.32]};
      });
      const color=f.power<-.045?'255,230,191':f.power>.045?'170,115,255':'120,150,255';
      for(let i=0;i<2;i++){
        const {end,c}=arms[i], finger=i===0?'249,115,28':'241,31,137';
        // Broad dim halo then a hairline core: no blur filter or opaque overlay.
        trace(g,end,c,mid);g.lineWidth=3.5+3*f.level;g.strokeStyle='rgba(125,85,255,'+(.055+.10*f.level)+')';g.stroke();
        trace(g,end,c,mid);g.lineWidth=.8+1.1*f.level;g.strokeStyle='rgba('+color+','+(.18+.48*f.level)+')';g.stroke();
        // Warm endpoint is positive actuator work, violet is actuator absorbing work.
        const act=f.act[i];if(Math.abs(act)>.035){
          const q=point(end,c,mid,.21);
          trace(g,end,point(end,c,mid,.105),q);
          g.lineWidth=1.1+Math.abs(act);g.strokeStyle='rgba('+(act>0?finger:'137,154,255')+','+(.22+.54*Math.abs(act))+')';g.stroke();
        }
      }
      for(const p of f.pulses){
        const arm=arms[p.side],u=clamp01(p.age/p.life),t=p.dir>0?u:1-u;
        const pos=point(arm.end,arm.c,mid,t);
        const prev=point(arm.end,arm.c,mid,clamp01(t-p.dir*.12));
        const alpha=Math.sin(Math.PI*u)*(.25+.6*p.strength);
        const rgb=p.dir>0?'203,181,255':'255,238,205';
        g.beginPath();g.moveTo(...prev);g.lineTo(...pos);g.strokeStyle='rgba('+rgb+','+alpha+')';g.lineWidth=1.5+2*p.strength;g.stroke();
        g.fillStyle='rgba(255,248,255,'+alpha+')';g.beginPath();g.arc(...pos,1+1.8*p.strength,0,Math.PI*2);g.fill();
      }
      const radius=5+17*f.level+9*f.release;
      const glow=g.createRadialGradient(...mid,0,...mid,radius);
      glow.addColorStop(0,'rgba(238,224,255,'+(.14+.54*f.level+.15*f.release)+')');
      glow.addColorStop(.32,'rgba(127,104,255,'+(.10+.32*f.level)+')');
      glow.addColorStop(1,'rgba(86,110,255,0)');
      g.fillStyle=glow;g.beginPath();g.arc(...mid,radius,0,Math.PI*2);g.fill();
      g.fillStyle='rgba(255,247,240,'+(.18+.48*f.level+.26*f.drive)+')';g.beginPath();g.arc(...mid,1.7+3*f.level,0,Math.PI*2);g.fill();
      if(f.release>.04){g.strokeStyle='rgba(255,230,190,'+(.36*f.release)+')';g.lineWidth=1;g.beginPath();g.arc(...mid,5+13*f.level+10*f.release,0,Math.PI*2);g.stroke();}
    }
  }
  // A single finger gets true instantaneous torque-limit feedback even without the thread.
  const sat=flowSignals(m).saturation;
  for(let i=0;i<2;i++){
    if(!thumbs[i].active||sat[i]<.75)continue;
    const [x,y]=pts[i];g.strokeStyle='rgba(239,231,215,'+(.18+.65*clamp01((sat[i]-.75)/.25))+')';g.lineWidth=1.6;
    for(let j=0;j<3;j++){const a=-Math.PI/2+(j-1)*.38;g.beginPath();g.arc(x,y,31,a-.11,a+.11);g.stroke();}
  }
  g.restore();
}
