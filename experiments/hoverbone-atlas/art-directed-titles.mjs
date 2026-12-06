// Art-directed recognition; preserve COMPOSITION invitation geometry.
import {unproject} from './spatial-titles.mjs';
import {createComposedTitles,bounds} from './composed-titles.mjs';
import {inkWidth} from './display-lettering.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const scale=c=>Math.min(c.width/3.25,c.height/c.frameSpan)*c.zoom;
const WHITE=[.965,.973,1],PINK=[.945,.122,.537];
function line(c,text,left,top,width,d,opacity,ink){
 const h=width*c.width/c.height*77/inkWidth(text),B=c.marrowBasis,halfW=width*c.width*d/(2*c.marrowDistance*scale(c)),halfH=h*c.height*d/(2*c.marrowDistance*scale(c));
 return {text,origin:unproject(c,left+width/2,top+h/2,d),right:B.slice(0,3),up:B.slice(3,6),halfW,halfH,opacity,ink,weight:700,tracking:-1,display:true};
}
export function createArtDirectedTitles(){const prior=createComposedTitles();let current=[];
 return {reset(){prior.reset();current=[];},frame(t,c,w,opts={}){
  if(t>=94.15){current=[];return prior.frame(t,c,w,opts).map(p=>({...p,ink:WHITE}));}
  if(t<10||t>=16){current=[];return [];}
  const portrait=c.width<c.height,D=c.marrowDistance,fg=Math.max(.012,D*.24),bg=Math.max(.012,D*.94),x=portrait?.06:.07,panels=[];
  if(t<13.15){
   const a=ease((t-10)/.35)*(1-ease((t-12.85)/.30)),rise=ease((t-10.25)/.95);
   panels.push(line(c,"YOU’VE LIVED",x,portrait?.075:.18,portrait?.51:.29,fg,a,WHITE));
   panels.push(line(c,"HERE",x,portrait?.145+.12*(1-rise):.30+.09*(1-rise),portrait?.90:.43,bg,a,PINK));
  }else{
   const a=ease((t-13.15)/.30)*(1-ease((t-15.7)/.30));
   panels.push(line(c,"YOUR ENTIRE",x,portrait?.065:.21,portrait?.81:.43,fg,a,WHITE));
   panels.push(line(c,"LIFE",x,portrait?.145:.37,portrait?.43:.25,fg,a,WHITE));
  }
  current=panels.map(p=>({text:p.text,bounds:bounds(c,p)}));
  return panels.filter(p=>p.opacity>.005);
 },get diagnostics(){return {recognition:current,invitation:prior.diagnostics};}};
}
