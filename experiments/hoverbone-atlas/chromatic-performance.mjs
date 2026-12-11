// 014 — 60-second opening film. Native-speed score coda, no mechanical changes.
export const DURATION=60;
export const SCORE_SOURCE_DURATION=96.026;
export const SCORE_OFFSET=SCORE_SOURCE_DURATION-DURATION;
export const CHAPTERS=Object.freeze([
 {at:0,territory:'hand',world:'ink',board:'vermilion',light:4,title:'',label:'TRACE'},
 {at:4,territory:'hand',world:'celadon',board:'vermilion',light:4,title:'',label:'INSTRUMENT'},
 {at:12,territory:'hand',world:'lilac',board:'vermilion',light:4,title:'',label:'PERFORMANCE'},
 {at:49,territory:'hand',world:'lilac',board:'vermilion',light:4,title:'',label:'YOUR TURN'}
].map(Object.freeze));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function cue(t){return CHAPTERS.findLast(c=>t>=c.at)||CHAPTERS[0];}
export function intent(t,air,boost,locking,profile=0){
 if(air||boost||locking||t>=59)return [{engaged:false,u:0},{engaged:false,u:0}];
 const a=t<4?.22:t<8?.52+.30*smooth((t-4)/4):t<12?.82:t<20?.93:t<24?.76:t<28?.97:t<30?.68:t<49?.35:.82*(1-smooth((t-56)/3));
 const freq=profile===1?1.65:2.0,p=2*Math.PI*freq*(t-4);
 const bias=(profile===1?-.18:.14)*Math.sin((t-4)*.71),phase=profile===1?1.85:2*Math.PI/3;
 return [{engaged:true,u:clamp(a*Math.sin(p)+bias,-1,1)},{engaged:true,u:clamp(a*Math.sin(p+phase)+bias,-1,1)}];
}
export function action(t){
 if((t>=13&&t<19)||(t>=23&&t<27)||(t>=50&&t<53))return 'magnet';
 if((t>=10&&t<12)||(t>=19&&t<23)||(t>=53&&t<56))return 'boost';
 return 'ride';
}
export function lens(t,air,boost,locking){return t>=57?14:air||locking?9:boost?13:14;}
export function chapterTitle(){return '';}
