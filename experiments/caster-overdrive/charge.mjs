import {CAPACITY,MIN_CHARGE} from './mechanics.mjs';
export function drawCharge(g,m,thumbs,T,gesture,mode='LEGACY'){
 const r=m.overdrive;if(!r.enabled||!thumbs.every(t=>t.active)||r.stored<1)return;
 const a=thumbs.map(t=>[mode!=='LEGACY'?t.px:t.ax+t.x*T,mode!=='LEGACY'?t.y:t.ay-t.u*T]),dx=a[1][0]-a[0][0],dy=a[1][1]-a[0][1],d=Math.hypot(dx,dy);
 if(d<65)return;
 const x=(a[0][0]+a[1][0])/2,y=(a[0][1]+a[1][1])/2,charge=r.stored/CAPACITY,rad=12+charge*29;
 const ready=r.stored>=MIN_CHARGE,armed=gesture.armed,boost=r.boost,tension=mode!=='LEGACY'?gesture.tension:0;
 g.save();
 const glow=g.createRadialGradient(x,y,0,x,y,rad+(boost?12:0));
 glow.addColorStop(0,'rgba(255,250,255,'+(.15+charge*.6)+')');
 glow.addColorStop(.32,'rgba(135,105,255,'+(.12+charge*.35)+')');
 glow.addColorStop(1,'rgba(74,101,255,0)');
 g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(1+tension*.65,1-tension*.36);g.translate(-x,-y);
 g.fillStyle=glow;g.beginPath();g.arc(x,y,rad+(boost?12:0),0,Math.PI*2);g.fill();g.restore();
 const nx=-dy/d,ny=dx/d;
 for(let i of [-1,1]){
  g.beginPath();g.moveTo(a[0][0]+dx/d*26,a[0][1]+dy/d*26);
  g.quadraticCurveTo(x+nx*i*(4+charge*15)*(1-tension*.85),y+ny*i*(4+charge*15)*(1-tension*.85),a[1][0]-dx/d*26,a[1][1]-dy/d*26);
  g.strokeStyle=armed?'rgba(255,248,222,.85)':'rgba(160,141,255,'+(.08+charge*.22)+')';g.lineWidth=armed?1.7+tension:.8+tension*.7;g.stroke();
 }
 g.beginPath();g.arc(x,y,rad*.72,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);
 g.strokeStyle=armed?'#FFF4DA':ready?'rgba(215,210,255,.85)':'rgba(151,155,255,.6)';g.lineWidth=armed?2.4:1.1;g.stroke();
 g.restore();
}
