// 014 — 60-second opening film. Native-speed score coda, no mechanical changes.
export const DURATION=60;
export const SCORE_SOURCE_DURATION=96.026;
export const SCORE_OFFSET=SCORE_SOURCE_DURATION-DURATION;
export const CHAPTERS=Object.freeze([
 {at:0,territory:'hand',world:'ink',board:'vermilion',light:1,title:'',label:'BIRTH'},
 {at:8,territory:'hand',world:'celadon',board:'vermilion',light:1,title:'',label:'DISCOVERY'},
 {at:17,territory:'hand',world:'lilac',board:'ochre',light:1,title:'',label:'PERFORMANCE'},
 {at:45,territory:'leg',world:'terracotta',board:'celadon',light:1,title:'',label:'EMBODIMENT'}
].map(Object.freeze));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function cue(t){return CHAPTERS.findLast(c=>t>=c.at)||CHAPTERS[0];}
export function intent(t,air,boost,locking){
 if(air||boost||locking||t>=59)return [{engaged:false,u:0},{engaged:false,u:0}];
 const amp=t<2?.28:t<8?.28+.62*smooth((t-2)/6):t<17?.83:t<36?.96:t<45?.7:.88*(1-smooth((t-56)/3));
 const p=4*Math.PI*t,b=.13*Math.sin(Math.PI*t/2);
 return [{engaged:true,u:clamp(amp*Math.sin(p)+b,-1,1)},{engaged:true,u:clamp(amp*Math.sin(p+2*Math.PI/3)+b,-1,1)}];
}
export function action(t){
 if((t>=17&&t<27)||(t>=29&&t<35)||(t>=47&&t<52))return 'magnet';
 if((t>=12&&t<16)||(t>=27&&t<29)||(t>=52&&t<57))return 'boost';
 return 'ride';
}
export function lens(t,air,boost,locking){return t>=57?14:air||locking?9:boost?13:14;}
export function chapterTitle(){return '';}
