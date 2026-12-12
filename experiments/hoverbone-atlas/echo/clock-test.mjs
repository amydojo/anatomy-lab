import {frameAt} from './timeline.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {groups,cuts}=JSON.parse(readFileSync('receipt.json')),n=groups.length
const bin=new Float32Array(readFileSync('cast.bin').buffer)
const record=new Float32Array(readFileSync('trace.bin').buffer)
const dir=process.argv[2]
for(const {chapters} of Object.values(cuts)){
 const [first]=chapters,c=chapters.length,d=c*2+(first===0?8:0)
 let previous=0
 for(let tick=0;tick<=d*120;tick++){
  const {step,sample,end,poseOffset,duration,macro}=frameAt(tick/120,0,first,c,n)
  assert.equal(duration,d)
  assert(end>=previous&&end<=record.length/4&&poseOffset+960<=bin.length)
  assert.equal((end-12)/12,(first+step)*2160+sample)
  assert.equal(macro?poseOffset/960-n*72:poseOffset/960-(first+step)*72,macro?sample/2:sample/30)
  previous=end
 }
 const last=frameAt(d,2,first,c,n)
 assert.equal(last.end-last.first,c*25920)
}
if(dir)for(const [g,group] of groups.entries())for(const [i,id] of group.entries()){
 const p=new Float32Array(readFileSync(dir+'/'+id+'.pose').buffer)
 const c=new Float32Array(readFileSync(dir+'/'+id+'.sample').buffer)
 for(let j=0;j<2160;j++){
  if(!(j%30))assert.deepEqual(bin.subarray(((g*72+j/30)*6+i)*160,((g*72+j/30)*6+i+1)*160),p.subarray(j*163+3,(j+1)*163))
  if(!g&&j<480&&!(j%2))assert.deepEqual(bin.subarray(((n*72+j/2)*6+i)*160,((n*72+j/2)*6+i+1)*160),p.subarray(j*163+3,(j+1)*163))
  for(let k=0;k<2;k++)for(let r=0;r<3;r++)assert.equal(record[(((g*2160+j)*6+i)*2+k)*4+r],c[j*20+k*10+r])
 }
}
console.log('Playback checks passed',dir?'including pose and contact parity':'')
