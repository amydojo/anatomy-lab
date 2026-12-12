// One time base for framing, contact growth and ten rigid transforms per board.
// While the cast is present only expose contacts up to its exact pose sample.
export function frameAt(t,mode,firstPass,count,number){
 const opening=firstPass===0?8:0,macro=t<opening
 const duration=opening+count*2
 const passes=macro?t/36:opening&&t<10?(480+840*(t-8))/2160:Math.min((t-opening)/2,count)
 const step=Math.min(count-1,Math.floor(passes))
 const s=Math.max(0,Math.min(2159,Math.floor((passes-step)*2160+1e-7)))
 const sample=mode?s:macro?s-s%2:s-s%30
 const first=firstPass*25920,end=first+(step*2160+sample+1)*12
 const poseId=macro?number*72+Math.floor(s/2):(firstPass+step)*72+Math.floor(s/30)
 return {macro,passes,step,sample,first,end,poseOffset:poseId*960,duration}
}
