// WORLD TOUR 018 — opt-in, device-local observational qualification.
export const TOUR_KEY='hoverbone.world-tour.018';
export const TOUR_STOPS=[
 {slug:'cranial-park',name:'Cranial Park',detail:'Skull, jaw & upper cervical junction',count:5},
 {slug:'thorax',name:'Thorax',detail:'Rib cage and vertebral crossings',count:37},
 {slug:'shoulder-park',name:'Shoulder Park',detail:'Scapulae, clavicles and thoracic context',count:24},
 {slug:'arm-park',name:'Arm Park',detail:'Shoulder to forearm',count:12},
 {slug:'hand-park',name:'Hand Park',detail:'Wrists, palms and digits',count:40},
 {slug:'pelvis',name:'Pelvis',detail:'Sacrum and both hip bones',count:3},
 {slug:'knee-park',name:'Knee Park',detail:'Femurs, patellas and lower legs',count:8},
 {slug:'foot-park',name:'Foot Park',detail:'Ankles, arches and toes',count:38},
 {slug:'foot-gate',name:'Complete world',detail:'All recovered source structures · 109.4 MB',count:143,heavy:true}
];
const BINS=[8.4,16.8,25,33.4,50,100,250,1000,Infinity];
const fresh=()=>({frames:0,ms:0,max:0,over50:0,over100:0,drivenFrames:0,drivenMs:0,drawMs:0,physicsMs:0,bins:BINS.map(()=>0)});
export const validTourScale=v=>[4,8,16].includes(Number(v))?Number(v):8;
export function readTour(storage){
 try{const raw=JSON.parse(storage?.getItem(TOUR_KEY)||'null');if(raw?.version===1&&Array.isArray(raw.runs))return raw;}catch{}
 return {version:1,runs:[],notes:''};
}
export function writeTour(storage,report){try{storage?.setItem(TOUR_KEY,JSON.stringify(report));return !!storage;}catch{return false;}}
export function summarizeFrames(s){
 if(!s?.frames)return {frames:0,seconds:0,fps:null,p95UpperMs:null,over50:0,over100:0,drivenSeconds:0};
 let n=0,p95=null;for(let i=0;i<BINS.length;i++){n+=s.bins[i];if(n>=Math.ceil(.95*s.frames)){p95=Number.isFinite(BINS[i])?BINS[i]:null;break;}}
 return {frames:s.frames,seconds:s.ms/1000,fps:s.frames*1000/s.ms,p95UpperMs:p95,over50:s.over50,over100:s.over100,maxMs:s.max,drivenSeconds:s.drivenMs/1000,meanDrawMs:s.drawMs/s.frames,meanPhysicsMs:s.physicsMs/s.frames};
}
export function createTourCapture({storage,enabled=false,clock=()=>performance.now(),stamp=()=>new Date().toISOString(),device={}}={}){
 let active=null,skip=true,dirty=false,lastFlush=0,serial=0;
 function flush(){if(!enabled||!dirty)return true;const report=readTour(storage);report.runs=report.runs.filter(r=>r.id!==active?.id);if(active)report.runs.push(active);report.runs=report.runs.slice(-32);const ok=writeTour(storage,report);if(ok)dirty=false;lastFlush=clock();return ok;}
 function changed(){dirty=true;}
 function close(reason='left'){if(!active)return;if(active.state==='loading')active.state='interrupted';active.end=reason;active.endedAt=stamp();changed();flush();active=null;skip=true;}
 function begin(territory,scale,expected){if(!enabled)return;close('next territory');active={id:stamp()+'-'+(++serial)+'-'+Math.random().toString(36).slice(2,8),territory,scale,expected,device,startedAt:stamp(),state:'loading',stage:'loading',entryMs:null,actual:null,error:null,ride:fresh(),ant:fresh(),transfer:{requested:0,launches:0,landed:0,supported:0},wedges:0,respawns:0,contextLosses:0,archive:null};active.startClock=clock();skip=true;changed();flush();}
 function stage(value){if(active){active.stage=value;changed();flush();}}
 function admitted(actual,count,triangles){if(!active)return;active.state=actual===active.territory&&count===active.expected?'entered':'mismatch';active.actual=actual;active.count=count;active.triangles=triangles;active.entryMs=Math.max(0,clock()-active.startClock);active.stage='entry complete';skip=true;changed();flush();}
 function failed(err){if(!active)return;active.state='failed';active.error=String(err?.message||err).slice(0,500);active.entryMs=Math.max(0,clock()-active.startClock);changed();flush();}
 function pause(){skip=true;flush();}
 function frame({ms,mode,visible=true,driven=false,drawMs=0,physicsMs=0}){
  if(!active||active.state!=='entered')return;
  if(!visible||(mode!=='ride'&&mode!=='ant')){skip=true;return;}
  if(skip){skip=false;return;}
  if(!Number.isFinite(ms)||ms<=0)return;
  const s=active[mode];s.frames++;s.ms+=ms;s.max=Math.max(s.max,ms);s.over50+=Number(ms>50);s.over100+=Number(ms>100);s.bins[BINS.findIndex(b=>ms<=b)]++;
  if(driven&&mode==='ride'){s.drivenFrames++;s.drivenMs+=ms;}
  s.drawMs+=Number.isFinite(drawMs)?Math.max(0,drawMs):0;s.physicsMs+=Number.isFinite(physicsMs)?Math.max(0,physicsMs):0;changed();
  if(clock()-lastFlush>=5000)flush();
 }
 function event(kind,value){if(!active||active.state!=='entered')return;
  if(kind==='request')active.transfer.requested++;
  else if(kind==='launch')active.transfer.launches++;
  else if(kind==='land'){active.transfer.landed++;if(value===true)active.transfer.supported++;}
  else if(kind==='wedge')active.wedges++;
  else if(kind==='respawn')active.respawns++;
  else if(kind==='context-lost')active.contextLosses++;
  else if(kind==='archive')active.archive=value;
  else return;
  changed();if(kind==='context-lost'||kind==='archive')flush();
 }
 return {begin,stage,admitted,failed,frame,pause,event,close,flush,get current(){return active;},get enabled(){return enabled;}};
}
