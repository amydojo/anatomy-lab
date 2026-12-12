export function instrument(name,rate){
 const audio=new Audio(name+'.mp3');audio.preload='auto';
 let enabled=false;
 return {async toggle(pos){enabled=!enabled;if(!enabled)audio.pause();else{audio.currentTime=pos/rate;try{await audio.play()}catch(e){enabled=false;throw e}}return enabled},
 sync(p,playing){if(!enabled)return;if(!playing){audio.pause();if(p<rate*53.3)audio.currentTime=p/rate;return}if(Math.abs(audio.currentTime-p/rate)>.45)audio.currentTime=p/rate;if(audio.paused)audio.play().catch(()=>enabled=false)},
 clock(){return enabled&&!audio.paused?audio.currentTime*rate:null}}
}
