// CASTER / RESONANCE FIELD. Read-only mechanical sensory substitution.
const clamp01 = x => Math.max(0,Math.min(1,x));
export function senseLink(m) {
  const k = m.p.linkStiffness, bend = m.q[3]-m.q[4], rate = m.v[3]-m.v[4];
  const energy = .5*k*bend*bend;
  // Relative to one max-deck angle of linkage deflection; visual scale only.
  const reference = Math.max(1e-9,.5*k*(m.p.maxDeck*Math.PI/180)**2);
  const power = k*bend*rate; // derivative of conservative spring energy; not propulsion power
  const level = clamp01(Math.sqrt(energy/reference));
  const flow = clamp01(Math.abs(power)/Math.max(1e-9,reference*5));
  const saturation = m.torque.map(t => clamp01(Math.abs(t)/Math.max(1e-9,m.p.torqueLimit)));
  return {energy,power,level,flow,saturation};
}
export function drawField(g,m,thumbs,T,mode) {
  const active = thumbs.map(t=>t.active);
  if(!active[0]&&!active[1])return;
  const s=senseLink(m);
  const points=thumbs.map(t=>[t.ax+(mode==='A'?0:t.x*T),t.ay-t.u*T]);
  g.save();
  if(active.every(Boolean)&&s.level>.025){
    const [a,b]=points, dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.hypot(dx,dy);
    if(dist>60){
      const ux=dx/dist,uy=dy/dist,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
      const radius=5+18*s.level;
      const loading=s.power>0, releasing=s.power<0;
      const chroma=loading?'241,31,137':releasing?'255,226,172':'249,115,28';
      const opacity=.18+.5*s.level;
      const bow=(loading?1:releasing?-1:0)*Math.min(12,dist*.045)*s.flow;
      // Thin filaments; no screen-spanning opaque membrane.
      for(let i=0;i<2;i++){
        const sign=i===0?1:-1, p=points[i], ex=p[0]+sign*ux*25,ey=p[1]+sign*uy*25;
        g.beginPath();g.moveTo(ex,ey);g.quadraticCurveTo((ex+mx)/2-uy*bow,(ey+my)/2+ux*bow,mx,my);
        g.strokeStyle='rgba('+chroma+','+(.08+.20*s.level)+')';g.lineWidth=.7+1.2*s.level;g.stroke();
      }
      const glow=g.createRadialGradient(mx,my,0,mx,my,radius);
      glow.addColorStop(0,'rgba('+chroma+','+opacity+')');glow.addColorStop(.45,'rgba('+chroma+','+(.22*s.level)+')');glow.addColorStop(1,'rgba('+chroma+',0)');
      g.fillStyle=glow;g.beginPath();g.arc(mx,my,radius,0,Math.PI*2);g.fill();
      g.fillStyle='rgba('+chroma+','+(.35+.55*s.flow)+')';g.beginPath();g.arc(mx,my,2+3*s.level,0,Math.PI*2);g.fill();
    }
  }
  // Torque limit feedback: white segmented crown outside each finger ring.
  for(let i=0;i<2;i++){
    if(!active[i]||s.saturation[i]<.75)continue;
    const [x,y]=points[i],alpha=.18+.65*clamp01((s.saturation[i]-.75)/.25);
    g.strokeStyle='rgba(239,231,215,'+alpha+')';g.lineWidth=1.6;g.lineCap='round';
    for(let j=0;j<3;j++){const a=-Math.PI/2+(j-1)*.38;g.beginPath();g.arc(x,y,31,a-.11,a+.11);g.stroke();}
  }
  g.restore();
}
