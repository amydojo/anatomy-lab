// TAKE GATE 001. Editorial selection only. No state mutation or artificial movement.
const STEP=1/240,idle=[{engaged:false,u:0},{engaged:false,u:0}];
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const snap=a=>({p:a.board().gimbal.slice(),d:a.stats.ridden,held:a.stats.held,pinned:a.stats.pinned,rejected:a.stats.rejected,steps:a.stats.steps});
export function healthyPose(a){try{const c=a.regions();return c.length>=2&&c.every(x=>x.supported)&&Number.isFinite(a.intrusion())&&a.intrusion()<=.00001;}catch{return false;}}
export function createTakeGate(){let prev=null,lastGood=-Infinity,unresolved=false,low=0,active=false,coast=null;
 return {get stalled(){return unresolved},get lastGood(){return lastGood},get report(){return {lastGood,unresolved,low}},reset(t,a){prev={...snap(a),t};lastGood=t;unresolved=false;low=0;active=false;coast=null;},
 observe(t,a,driven){if(!driven){if(active||!coast)coast=snap(a);active=false;prev=null;return;}coast=null;active=true;
 if(!prev){prev={...snap(a),t};return;}if(t-prev.t<.75)return;
 const s=snap(a),moved=dist(s.p,prev.p),travel=s.d-prev.d,blocked=(s.held-prev.held+s.pinned-prev.pinned)/Math.max(1,s.steps-prev.steps);
 // Net displacement rejects rocking in place even if chart distance increases.
 if(moved>=.014&&travel>=.18&&blocked<.35){lastGood=t;low=0;unresolved=false;}else{low+=t-prev.t;if(low>=1.5)unresolved=true;}
 prev={...s,t};},
 arrivalOK(a,t=88){const s=snap(a),bad=coast&&(s.held-coast.held+s.pinned-coast.pinned)>24;return !unresolved&&lastGood>=t-2.5&&!bad&&healthyPose(a);}
 };
}
export async function rehearseTakes({candidates,make,input,at,arrival=false,yieldWork=async()=>{},limit=3}){
 const good=[],report=[];for(const item of candidates.slice(0,limit)){
 try{const a=make(item.spawn),start=snap(a),n=300;for(let i=0;i<n;i++){a.step(input(at+i*STEP,false),STEP);if((i+1)%60===0)await yieldWork();}
 const end=snap(a),net=dist(start.p,end.p),travel=end.d-start.d,blocked=(end.held-start.held+end.pinned-start.pinned)/n;
 let ok=net>=.022&&travel>=.30&&blocked<=.12&&a.speed()>=.45&&healthyPose(a);
 if(ok&&arrival){for(let i=0;i<480;i++){a.step(idle,STEP);if((i+1)%60===0)await yieldWork();}const rest=snap(a);ok=healthyPose(a)&&rest.held===end.held&&rest.pinned===end.pinned&&Number.isFinite(a.speed())&&a.speed()<=3.5;}
 const result={name:item.name,net,travel,blocked,ok,arrival,endSpeed:a.speed(),intrusion:a.intrusion()};report.push(result);
 if(ok)good.push({actor:a,name:item.name,score:net+.02*travel-.3*blocked,evidence:result});
 }catch(e){report.push({name:item.name,ok:false,error:String(e.message||e)});}
 }
 good.sort((a,b)=>b.score-a.score);return {takes:good,report};
}
