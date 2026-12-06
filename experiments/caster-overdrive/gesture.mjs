// Outward spread, hold, then return inward while BOTH fingers remain engaged.
export function createGesture(){return {hold:0,armed:false,age:0,latched:false};}
export function cancelGesture(g){Object.assign(g,createGesture());}
export function updateGesture(g,thumbs,dt,eligible){
 const [nose,tail]=thumbs;
 if(!eligible||!nose.active||!tail.active){cancelGesture(g);return '';}
 const quiet=Math.abs(nose.u)<.65&&Math.abs(tail.u)<.65;
 const spread=nose.x>.45&&tail.x<-.45&&quiet;
 const neutral=Math.abs(nose.x)<.30&&Math.abs(tail.x)<.30;
 if(g.latched){if(!spread&&neutral)g.latched=false;return '';}
 if(g.armed){
  if(spread){g.age=0;return '';}
  g.age+=dt;
  if(g.age>1.3){cancelGesture(g);return 'cancel';}
  if(neutral){cancelGesture(g);g.latched=true;return 'fire';}
  return '';
 }
 g.hold=spread?g.hold+dt:0;
 if(g.hold>=.10){g.armed=true;g.age=0;return 'armed';}
 return '';
}
