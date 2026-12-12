// Generate siblings of the native modules. Never edit their inputs.
import {readFileSync,writeFileSync} from 'node:fs'
function extend(file,changes){
 let s=readFileSync(new URL('../'+file+'.mjs',import.meta.url),'utf8');
 for(const [a,b] of changes){
  if(!s.includes(a))throw Error('incompatible upstream '+a);
  s=s.replace(a,b)
 }
 writeFileSync(new URL('../'+file+'-ballet.mjs',import.meta.url),s)
}
extend('renderer',[
 ['models, afterburnPose = null','models, performers=[], afterburnPose = null'],
 ['if (afterburnPose && afterburn.length) {','for(const {pose:afterburnPose,edition} of performers){'],
 ['boardMaterialColor(mt)','(boardMaps[edition]||{})[mt.name]||mt.color'],
 ['uShadowBody[3]','uShadowBody[18]'],['for(int k=0;k<3;k++)','for(int k=0;k<18;k++)'],
 ['gl.drawArrays(gl.TRIANGLES,0,t.chunk.count)','gl.drawArrays(gl.TRIANGLES,t.first||0,t.chunk.count)']
]);
extend('overture-lighting',[['const measured={',`const measured={
 t12:[[-.52,.81,-.68],[.54,.79,-1.02],[.03,1.1,-1.24],[0,1.1,.66]].map((p,i)=>({p,q:[[ -.24,.59,-.73],[.23,.57,-.85],[0,.58,-1.07],[0,.58,.39]][i],r:[.32,.31,.36,1.3][i],power:[1.85,1.5,1.26,2.1][i],scale:10})),`]])
