import {writeFileSync,readFileSync} from 'node:fs';
import {load} from './node.mjs';
import {company} from './company.mjs';
const [file,id,total,folder]=process.argv.slice(2),spec=JSON.parse(readFileSync(file)),worlds={};
for(let i=+id;i<spec.length;i+=+total){
 let p=spec[i],T=worlds[p.scale]??=await load(p.scale),track=[],err='',time=0;
 try{
 const C=company(T,1,{parts:[p]}),r=C.cast[0].r;
 for(let k=0;k<84*240;k++){
 C.step();
 if(r.stats.held||r.stats.pinned||r.stats.rejected||r.intrusion()>1e-6||r.regions().some(c=>!c.supported)){err='contact';break}
 if(k%8===7){const {P,N}=r.pose();track.push(...P,...N)}
 time=(k+1)/240
 }
 }catch(e){err=e.message}
 writeFileSync(folder+'/'+i+'.dat',new Float32Array(track));
 writeFileSync(folder+'/'+i+'.json',JSON.stringify({...p,err,time,i}));
}
