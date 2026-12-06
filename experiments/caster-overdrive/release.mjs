// A bounded visual afterlife, synchronized to actual delivered output.
export function createRelease(points,depth,charge,now){return {points:points.map(p=>[...p]),depth,charge,now};}
export function drawRelease(g,r,now,target,output){
 if(!r)return false;
 const age=(now-r.now)/1000;if(age<0||age>.48)return false;
 const [a,b]=r.points,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
 const collapse=Math.min(1,age/.17),ease=1-(1-collapse)**3;
 const travel=Math.max(0,Math.min(1,(age-.12)/.28)),q=travel*travel*(3-2*travel);
 const x=m[0]+(target[0]-m[0])*q,y=m[1]+(target[1]-m[1])*q;
 const alpha=(1-age/.48)*(.25+.75*Math.min(1,Math.max(0,output)/430));
 g.save();g.lineCap='round';
 for(const p of [a,b]){
  g.beginPath();g.moveTo(p[0]+(m[0]-p[0])*ease,p[1]+(m[1]-p[1])*ease);g.lineTo(x,y);
  g.strokeStyle='rgba(218,202,255,'+alpha*(1-collapse)+')';g.lineWidth=1+2*r.depth;g.stroke();
 }
 const rad=4+(12+25*r.charge)*Math.max(0,1-collapse)+9*Math.sin(Math.PI*travel);
 const glow=g.createRadialGradient(x,y,0,x,y,rad);
 glow.addColorStop(0,'rgba(255,251,245,'+alpha+')');glow.addColorStop(.3,'rgba(168,145,255,'+alpha*.7+')');glow.addColorStop(1,'rgba(100,80,255,0)');
 g.fillStyle=glow;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
 g.restore();return true;
}
