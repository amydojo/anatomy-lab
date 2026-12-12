// Generate siblings of the native modules. Never edit their inputs.
import {readFileSync,writeFileSync} from 'node:fs'
function extend(file,changes){
 let s=readFileSync(new URL('../'+file+'.mjs',import.meta.url),'utf8');
 for(const [a,b] of changes){
  if(!s.includes(a))throw Error('incompatible upstream '+a);
  s=s.replace(a,b)
 }
 writeFileSync(new URL('../'+file+'-wrap.mjs',import.meta.url),s)
}
extend('renderer',[
 ['models, afterburnPose = null','models, performers=[], afterburnPose = null'],
 ['if (afterburnPose && afterburn.length) {','for(const {pose:afterburnPose,edition} of performers){'],
 ['boardMaterialColor(mt)','(boardMaps[edition]||{})[mt.name]||mt.color'],
 ['uShadowBody[3]','uShadowBody[18]'],['for(int k=0;k<3;k++)','for(int k=0;k<18;k++)'],
 ['gl.drawArrays(gl.TRIANGLES,0,t.chunk.count)','gl.drawArrays(gl.TRIANGLES,t.first||0,t.chunk.count)']
]);
extend('overture-lighting',[['const measured={',`const measured={
 t12:[[-.48,.93,-.78],[.7,-.94,-.96],[.03,.04,-2.22],[0,.13,.27]].map((p,i)=>({p,q:[[ -.24,.59,-.73],[.23,-.57,-.85],[0,.03,-1.61],[0,.05,-.27]][i],r:[.77,.87,.89,.92][i],power:[1.85,1.5,1.26,2.1][i],scale:10})),`]])
