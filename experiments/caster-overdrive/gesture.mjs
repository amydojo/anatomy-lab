// Outward spread, hold, then return inward while BOTH fingers remain engaged.
export function createGesture(){return {hold:0,armed:false,age:0,latched:false};}
export function cancelGesture(g){Object.assign(g,createGesture());}
export function updateGesture(g,thumbs,dt,eligible){
 const [nose,tail]=thumbs;
 if(!eligible||!nose.active||!tail.active){cancelGesture(g);return '';}
 const quiet=Math.abs(nose.u)<.35&&Math.abs(tail.u)<.35;
 const spread=nose.x>.65&&tail.x<-.65&&quiet;
 const neutral=Math.abs(nose.x)<.18&&Math.abs(tail.x)<.18&&quiet;
 if(g.latched){if(!spread&&neutral)g.latched=false;return '';}
 if(g.armed){
  if(spread){g.age=0;return '';}
  g.age+=dt;
  if(!quiet||g.age>.9){cancelGesture(g);return 'cancel';}
  if(neutral){cancelGesture(g);g.latched=true;return 'fire';}
  return '';
 }
 g.hold=spread?g.hold+dt:0;
 if(g.hold>=.18){g.armed=true;g.age=0;return 'armed';}
 return '';
}
