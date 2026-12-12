// Generate siblings of the native modules. Never edit their inputs.
import {readFileSync,writeFileSync} from 'node:fs'
function extend(file,changes){
 let s=readFileSync(new URL('../'+file+'.mjs',import.meta.url),'utf8');
 for(const [a,b] of changes){
  if(!s.includes(a))throw Error('incompatible upstream '+a);
  s=s.replace(a,b)
 }
 writeFileSync(new URL('../'+file+'-material.mjs',import.meta.url),s)
}
extend('renderer',[
 ['outColor = vec4(uColor * uAlpha, uAlpha);','float depthTint = mix(.49,1.,smoothstep(-3.2,2.5,vView.z)); outColor = vec4(uColor * uAlpha * depthTint, uAlpha);'],
 ['models, afterburnPose = null','models, performers=[], afterburnPose = null'],
 ['if (afterburnPose && afterburn.length) {','for(const {pose:afterburnPose,edition} of performers){'],
 ['boardMaterialColor(mt)','(boardMaps[edition]||{})[mt.name]||mt.color'],
 ['uShadowBody[3]','uShadowBody[18]'],['for(int k=0;k<3;k++)','for(int k=0;k<18;k++)'],
 ['gl.drawArrays(gl.TRIANGLES,0,t.chunk.count)','gl.drawArrays(gl.TRIANGLES,t.first||0,t.chunk.count)']
]);
extend('overture-lighting',[['const measured={',`const measured={
 t12:[[-.48,.93,-.78],[.7,-.94,-.96],[.03,.04,-2.22],[0,1.49,1.65]].map((p,i)=>({p,q:[[ -.24,.59,-.73],[.23,-.57,-.85],[0,.03,-1.61],[0,.02,.96]][i],r:[1.18,1.21,1.17,1.42][i],power:[1.62,1.52,1.47,2.24][i],scale:10})),`]])
