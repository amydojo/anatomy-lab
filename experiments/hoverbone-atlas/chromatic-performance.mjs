// 010 / CHROMATIC PERFORMANCE — real ride, score-led editorial plan.
export const DURATION=96;
export const CHAPTERS=Object.freeze([
 {at:0,territory:'hand',world:'ink',board:'vermilion',light:1,title:'AFTERBURN',label:'THE INSTRUMENT'},
 {at:10,territory:'hand',world:'celadon',board:'terracotta',light:1,title:'FIND YOUR RHYTHM',label:'HAND PARK'},
 {at:32,territory:'leg',world:'vermilion',board:'ivory',light:1,title:'MAKE A LINE',label:'LEG PARK'},
 {at:56,territory:'rib',world:'lilac',board:'ochre',light:1,title:'BETWEEN WORLDS',label:'RIB PARK'},
 {at:80,territory:'leg',world:'terracotta',board:'celadon',light:1,title:'NOW EXPLORE IT',label:'LEG PARK'}
].map(Object.freeze));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function cue(t){return CHAPTERS.findLast(c=>t>=c.at)||CHAPTERS[0];}
export function intent(t,air,boost,locking){
 if(air||boost||locking||t>=95)return [{engaged:false,u:0},{engaged:false,u:0}];
 const amp=t<3?.42:t<10?.8:t<80?.94:.84*(1-smooth((t-92)/3));
 const p=4*Math.PI*t,b=.13*Math.sin(Math.PI*t/2);
 return [{engaged:true,u:clamp(amp*Math.sin(p)+b,-1,1)},{engaged:true,u:clamp(amp*Math.sin(p+2*Math.PI/3)+b,-1,1)}];
}
export function action(t){
 if((t>=18&&t<29)||(t>=59&&t<73))return 'magnet';
 if((t>=12&&t<16)||(t>=39&&t<53)||(t>=83&&t<92))return 'boost';
 return 'ride';
}
export function lens(t,air,boost,locking){
 if(t>=92)return 14;
 if(air||locking)return 9;
 if(boost)return 13;
 if(t<3)return 35;
 if(t<6)return 25;
 if(t<10)return 12;
 if((t>=10&&t<12)||(t>=32&&t<35)||(t>=56&&t<59)||(t>=80&&t<83))return 7;
 return Math.floor(t/2)%4===0?24:Math.floor(t/2)%4===2?10:16;
}
export function chapterTitle(t){const c=cue(t);return t-c.at<2.4?c.title:'';}
