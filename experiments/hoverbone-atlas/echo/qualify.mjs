import {writeFileSync,readFileSync} from 'node:fs'
import {load} from './node.mjs'
import {company,STEP} from './company.mjs'
import {indexFor} from './anchors.mjs'
import {afterburnPose} from '../../hoverbone-afterburn/afterburn-pose.mjs'
import {sub} from './conductor.mjs'
const [folder,from,to,stride]=process.argv.slice(2),pool=JSON.parse(readFileSync(folder+'/pool.json')),T=await load(20),locate=indexFor(T)
if(STEP!==1/240)throw Error('step')
const ticks=36*240
function run(id,f){
 const C=company(T,1,{parts:[pool[id]]}),[{r,spin}]=C.cast
 const P=new Float32Array(ticks*3),sample=new Float32Array(ticks/4*20),poses=new Float32Array(ticks/4*163)
 let prev=r.pose().P,dist=0,maxStep=0,maxJump=0,maxContactStep=0,intrusion=0,maxInput=0
 const last=[],tickLast=[]
 for(let k=0;k<ticks;k++){
  const [input]=C.step(),p=r.pose().P,cs=r.regions()
  if(cs.length!==2||cs.some(c=>!c.supported))throw Error('support')
  if(r.stats.rejected||r.stats.held||r.stats.pinned)throw Error('intervention')
  maxInput=Math.max(maxInput,...input.map(c=>Math.abs(c.u)))
  intrusion=Math.max(intrusion,r.intrusion())
  if(![...p,...r.m.q,...r.m.v].every(Number.isFinite)||!(intrusion<=1e-6&&maxInput<=1))throw Error('integrity')
  P.set(p,k*3)
  const delta=Math.hypot(...sub(p,prev));prev=p;dist+=delta;maxStep=Math.max(maxStep,delta)
  if(maxStep>=.01)throw Error('jump')
  for(const [j,c] of cs.entries()){
   if(tickLast[j])maxContactStep=Math.max(maxContactStep,Math.hypot(...sub(c.point,tickLast[j])))
   tickLast[j]=c.point
   if(!(maxContactStep<.01))throw Error('contact step')
  }
  if(k%4!==3)continue
  const i=k>>2
  for(const [j,c] of cs.entries()){
   if(last[j])maxJump=Math.max(maxJump,Math.hypot(...sub(c.point,last[j])))
   last[j]=c.point
   if(!(maxJump<.025))throw Error('discontinuity')
   const a=locate(c.point);if(!a)throw Error('anchor')
   sample.set([...c.point,...c.normal,...a],20*i+10*j)
  }
  const pose=afterburnPose(r,T.world,spin,0)
  poses.set(p,i*163);pose.matrices.forEach((m,j)=>poses.set(m,i*163+3+j*16))
 }
 const audit=r.audit(),closure=Math.abs(audit.closure)/Math.max(1,audit.work)
 if(!(closure<.001&&dist>1&&poses.every(Number.isFinite)&&sample.every(Number.isFinite)))throw Error('audit')
 writeFileSync(f+'.path',P);writeFileSync(f+'.sample',sample);writeFileSync(f+'.pose',poses)
 return {id,maxContactStep,maxInput,maxStep,maxJump,intrusion,dist,closure,ok:true}
}
for(let i=+from;i<+to;i+=+stride){
 const f=folder+'/'+i;let info
 try{info=run(i,f)}catch(e){info={id:i,ok:false,error:e.message}}
 writeFileSync(f+'.json',JSON.stringify(info));console.log(i,info.ok||info.error)
}
