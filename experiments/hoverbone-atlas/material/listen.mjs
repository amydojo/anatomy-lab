import {transport,choices} from './music.mjs'
const $=s=>document.querySelector(s),stems=new URLSearchParams(location.search).has('stems');
let loop=false,solo='',muted=new Set(),scrub=false;
const p=transport({stems,notice:s=>$('#notice').textContent=s,end:()=>{if(loop)p.play(0)}});
const rows=[['A','Minimal electro-funk'],['B','Dub broken beat'],['C','Mechanical funk'],['003','Original mix']];
const parts={riders:'Rider bells',keys:'Staggered keys',lead:'Answering lead',pins:'Metal ticks',drums:'Kick & snare',hats:'Hats',bass:'Bass',lift:'Noise sweep'};
function update(){
 $('#watch').href='index.html?mix='+(p.selected==='original'?'A':p.selected)
 if(stems){
 p.gains(Object.fromEntries(Object.keys(parts).map(k=>[k,solo?+(k===solo):+!muted.has(k)])));
 for(let b of document.querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',b.dataset.action==='solo'?solo===b.dataset.key:muted.has(b.dataset.key))
 }else for(let b of document.querySelectorAll('.row')){
 let on=p.selected===b.dataset.mix;b.setAttribute('aria-pressed',on);b.lastChild.textContent=on?'●':'○'
 }
}
if(stems){
 $('h1').textContent='Inside WRAP';
 $('#desc').textContent='Original 003, bars 9–12. Solo one layer or mute it in the band. The four bars repeat at the original stem balance, before mastering.';
 $('#alt').href='listen.html';$('#alt').textContent='← MIX COMPARISON';$('#extra').textContent='RESET';
 $('#tip').textContent='Try muting Rider bells, then Staggered keys. Reset restores all eight layers.';
 for(const [key,label] of Object.entries(parts)){
 let el=document.createElement('div');el.className='channel';el.innerHTML='<span>'+label+'</span>';
 for(const action of ['solo','mute']){
 const b=document.createElement('button');b.dataset.key=key;b.dataset.action=action;b.textContent=action.toUpperCase();b.setAttribute('aria-label',action+' '+label);
 b.onclick=()=>{if(action==='solo'){solo=solo===key?'':key}else{solo='';muted.has(key)?muted.delete(key):muted.add(key)}update();if(!p.active)p.play()};el.append(b)
 }
 $('#mixes').append(el)
 }
}else rows.forEach(([code,title],i)=>{
 const b=document.createElement('button');b.className='row';b.dataset.mix=choices[i];b.innerHTML='<i>'+code+'</i><span>'+title+'</span><b></b>';
 b.onclick=()=>{p.pick(choices[i]);if(!p.active)p.play();update()};$('#mixes').append(b)
})
$('#extra').onclick=()=>{if(stems){muted.clear();solo='';update()}else{loop=!loop;$('#extra').textContent=loop?'LOOP ON':'LOOP OFF'}};
const seek=$('#seek');seek.max=p.length;
seek.oninput=()=>scrub=true;seek.onchange=()=>{scrub=false;p.seek(+seek.value)};
$('#play').onclick=()=>p.active?p.stop():p.play();
function frame(){
 const t=p.tick();if(!scrub)seek.value=t;$('#stamp').textContent=String(Math.floor(+seek.value)).padStart(2,'0')+' / '+Math.round(p.length);
 $('#play').textContent=p.active?'PAUSE':'PLAY';requestAnimationFrame(frame)
}
update();frame()
