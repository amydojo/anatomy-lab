// THRESHOLD 002: independent scratch riders, never move the actual actor to inspect it.
const STEP=1/240,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const healthy=a=>{try{return a.regions().length>=2&&a.regions().every(c=>c.supported)&&a.intrusion()<=.00001;}catch{return false;}};
export function testDeparture(a,{ticks=360,phase=0}={}){
 const start=a.board().gimbal.slice(),s={...a.stats};let supported=0;
 for(let i=0;i<ticks;i++){const p=4*Math.PI*i*STEP+phase,g=.86*Math.min(1,(i+1)/48);a.step([{engaged:true,u:g*Math.sin(p)},{engaged:true,u:g*Math.sin(p+2*Math.PI/3)}],STEP);if(a.regions().length>=2&&a.regions().every(x=>x.supported))supported++;}
 const net=dist(a.board().gimbal,start),travel=a.stats.ridden-s.ridden,blocked=(a.stats.held-s.held+a.stats.pinned-s.pinned)/ticks;
 return {net,travel,blocked,support:supported/ticks,speed:a.speed(),intrusion:a.intrusion(),ok:net>=.022&&travel>=.30&&blocked<=.12&&supported/ticks>=.95&&a.speed()>=.45&&healthy(a)};
}
export function cloneDeparture(a,make){const p=a.pose(),r=make({id:p.id,q:p.P,normal:p.N,forward:p.E1,point:p.P});r.m.q=[...a.m.q];r.m.v=[...a.m.v];r.m.time=a.m.time;r.m.torque=[...a.m.torque];r.m.ledger={...a.m.ledger};Object.assign(r.m.overdrive,a.m.overdrive);return r;}
export function prepareDepartures(T,spawns,make,validate){const passed=[],report=[];for(const item of spawns){const s=item.spawn;if(!validate(T,s).ok)continue;try{const results=[0,Math.PI/2].map(phase=>testDeparture(make(s),{phase}));const ok=results.every(r=>r.ok);report.push({name:item.name,ok,results});if(ok)passed.push({name:item.name,spawn:s,results});}catch(e){report.push({name:item.name,ok:false,error:String(e)});}}return {passed,report};}
export function decideDeparture(a,make,bank,route){let test=null;try{if(route&&healthy(a)&&!a.m.overdrive.boost){const results=[0,Math.PI/2].map(phase=>testDeparture(cloneDeparture(a,make),{phase}));test={ok:results.every(x=>x.ok),results};}}catch(e){test={ok:false,error:String(e)};}if(test?.ok)return {kind:'continuity',test};const ranked=[...bank.passed].sort((x,y)=>dist(x.spawn.point,a.pose().P)-dist(y.spawn.point,a.pose().P));return ranked.length?{kind:'qualified-spawn',chosen:ranked[0],test}:{kind:'unavailable',test};}
