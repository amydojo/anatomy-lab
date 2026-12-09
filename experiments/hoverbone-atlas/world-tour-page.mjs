import {TOUR_KEY,TOUR_STOPS,validTourScale,readTour,writeTour,summarizeFrames} from './world-tour.mjs';
const $=id=>document.getElementById(id);
let storage,scale=8;
try{storage=localStorage;const probe=TOUR_KEY+'.probe';storage.setItem(probe,'1');storage.removeItem(probe);}catch{storage=null;}
$('storageWarning').hidden=!!storage;
const key=s=>s==='thorax'?'continuum-thorax-full':'continuum-'+s;
const stopById=id=>TOUR_STOPS.find(s=>key(s.slug)===id);
const title=id=>stopById(id)?.name||String(id||'Unknown territory').replace(/^continuum-/,'').replaceAll('-',' ');
const el=(tag,className,value)=>{const n=document.createElement(tag);if(className)n.className=className;if(value!==undefined)n.textContent=String(value);return n;};
const fixed=(v,d=1)=>Number.isFinite(v)?v.toFixed(d):'—';
function renderStops(report){
 const root=$('stops');root.replaceChildren();
 for(const [i,s] of TOUR_STOPS.entries()){
  const r=el('article','stop'+(s.heavy?' heavy':''));
  r.append(el('span','num',String(i+1).padStart(2,'0')));
  const info=el('div');info.append(el('h3','',s.name),el('p','',s.detail));
  const prior=report.runs.filter(x=>x.territory===key(s.slug)&&x.scale===scale);
  const latest=prior.at(-1);
  info.append(el('div','meta',s.count+' STRUCTURES · '+(latest?latest.state==='entered'?'ENTRY OBSERVED':latest.state==='loading'?'NO FINAL RESULT':latest.state.toUpperCase():'NOT OBSERVED')+' AT '+scale+'×'));
  const a=el('a','action',s.heavy?'Enter world':'Ride');a.href='./continuum.html?territory='+encodeURIComponent(s.slug)+'&tour=1&scale='+scale;a.setAttribute('aria-label','Ride '+s.name+' at '+scale+'×');r.append(info,a);root.append(r);
 }
}
function metric(label,value){const m=el('div','metric');m.append(el('b','',value),el('small','',label));return m;}
function runCard(run){
 const r=el('article','run'),head=el('div','run-head'),state=el('span','run-state',run.state==='entered'?'ENTRY OBSERVED':run.state==='loading'?'NO FINAL RESULT':String(run.state).toUpperCase());
 state.dataset.kind=run.state;head.append(el('h3','',title(run.territory)+' · '+run.scale+'×'),state);r.append(head);
 const date=new Date(run.startedAt),stamp=Number.isFinite(date.getTime())?date.toLocaleString():'Unknown date';
 r.append(el('div','run-meta',stamp+(run.actual?' · '+title(run.actual):'')));
 if(run.state==='entered'||run.state==='mismatch'){
  const ride=summarizeFrames(run.ride),ant=summarizeFrames(run.ant),metrics=el('div','metrics');
  metrics.append(metric('ENTRY TIME',Number.isFinite(run.entryMs)?fixed(run.entryMs/1000)+' s':'—'),metric('RIDE AVG FPS',fixed(ride.fps)),metric('ANT AVG FPS',fixed(ant.fps)));
  r.append(metrics);
  const p95=s=>s.frames?(s.p95UpperMs===null?'>1000 ms':'≤'+s.p95UpperMs+' ms'):'—';
  r.append(el('p','evidence','Ride: '+fixed(ride.seconds)+' s observed · '+fixed(ride.drivenSeconds)+' s driven · p95 frame interval '+p95(ride)+' · '+ride.over100+' intervals >100 ms.'));
  r.append(el('p','evidence','ANT: '+fixed(ant.seconds)+' s observed · p95 frame interval '+p95(ant)+' · '+ant.over100+' intervals >100 ms.'));
  const t=run.transfer||{};r.append(el('p','evidence','Transfers: '+(t.requested||0)+' requested / '+(t.launches||0)+' launched / '+(t.landed||0)+' landed / '+(t.supported||0)+' supported. Wedge events: '+(run.wedges||0)+'. Respawns: '+(run.respawns||0)+'. GL context losses: '+(run.contextLosses||0)+'.'));
  const a=run.archive;r.append(el('p','evidence',a?'Archive at exit: '+(a.pending||0)+' pending'+(a.error?' · '+a.error:'')+(a.lastSaved?' · previous saved ride '+a.lastSaved:'')+'.':'Archive exit evidence not captured.'));
 }else r.append(el('p','evidence',(run.error||'No completed entry recorded.')+' · Last stage: '+(run.stage||'unknown')+'.'));
 if(run.endedAt)r.append(el('p','evidence','Capture ended: '+(run.end||'unknown')+'.'));
 return r;
}
function refresh({notes=false}={}){
 const report=readTour(storage);renderStops(report);$('runCount').textContent=report.runs.length+' entries';const root=$('runs');root.replaceChildren();
 if(!report.runs.length)root.append(el('div','empty','No observations yet. Select a territory to begin.'));
 else for(const r of report.runs.slice().reverse())root.append(runCard(r));
 if(notes)$('notes').value=typeof report.notes==='string'?report.notes:'';
}
$('scales').addEventListener('click',e=>{const b=e.target.closest('[data-scale]');if(!b)return;scale=validTourScale(b.dataset.scale);for(const node of $('scales').querySelectorAll('button'))node.setAttribute('aria-pressed',String(Number(node.dataset.scale)===scale));refresh();});
$('saveNotes').onclick=()=>{const report=readTour(storage);report.notes=$('notes').value;$('noteState').textContent=writeTour(storage,report)?'Notes saved on this device.':'Could not persist notes; export evidence to keep them.';};
$('export').onclick=()=>{const report=readTour(storage);report.notes=$('notes').value;const data={...report,exportedAt:new Date().toISOString(),build:'WORLD TOUR 018',method:'Foreground observed frame intervals; independent entry and transfer events; no certification.'};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='hoverbone-world-tour-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
addEventListener('pageshow',()=>refresh({notes:true}));
refresh({notes:true});
