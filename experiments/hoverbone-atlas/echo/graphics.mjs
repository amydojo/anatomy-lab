// Contact-only reconstruction. There is no bone draw call when skin is zero.
import {software} from './software.mjs'
import {MATERIALS} from '../../caster/afterburn.mjs'
import {presetParams} from '../../caster/plant.mjs'
import {rigFor} from '../../hoverbone-afterburn/afterburn-pose.mjs'
const colors=[[1,.16,.05],[.26,.7,1],[.18,.96,.65],[1,.74,.28],[1,.11,.4],[.55,.46,1]]
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in float recess;
uniform mat4 model;
uniform mat3 basis;
uniform vec3 center;
uniform vec2 viewport;
uniform float scale, distanceToEye, skin, endId, nearCount;
uniform vec3 paint;
uniform int kind;
out vec3 rgb;
out float fresh;
void main(){
 vec3 pos=kind==1?p:(model*vec4(p,1.)).xyz;
 vec3 v=basis*(pos-center);
 vec3 N=normalize(basis*(kind==1?n:mat3(model)*n));
 float d=distanceToEye-v.z;
 float lift=kind==1?.009:0.;
 gl_Position=vec4(2.*v.xy*scale*distanceToEye/viewport,.998*d-.012-.002*(v.z+lift),d);
 float facing=clamp(N.z,0.,1.),rim=pow(1.-facing,3.);
 float light=max(0.,dot(N,vec3(-.51,.76,.38)));
 float pin=pow(max(0.,dot(N,normalize(vec3(-.33,.55,1.)))),14.);
 float worldDepth=clamp(.5+v.z*.145,.03,1.);
 fresh=0.;
 if(kind==0){
  vec3 key=vec3(.64,.65,.72)*light+vec3(.22,.23,.21)*pin;
  vec3 edge=vec3(.24,.56,.8)*rim+vec3(.38,.16,.1)*max(0.,dot(N,vec3(.92,-.16,-.32)));
  rgb=(vec3(.056,.08,.119)+key+edge)*(.58+.48*worldDepth)*skin;
 } else if(kind==1){
  float age=endId-float(gl_VertexID);
  fresh=nearCount>0.?max(0.,1.-age/nearCount):0.;
  float spectral=clamp(.14+.72*light+.36*rim+.18*pin,0.,1.);
  vec3 col=mix(vec3(.16,.44,.64),vec3(.96,.97,.88),spectral);
  col=mix(col,vec3(1.,.51,.24),recess);
  col=mix(col,vec3(1.25,.67,.32),fresh);
  rgb=col*(.23+.74*worldDepth+.36*light+.33*rim)*(.34+.66*step(-.04,N.z))*(1.+fresh*.73);
  gl_PointSize=clamp((.77+.0044*scale+fresh*2.8)*distanceToEye/d,1.15,13.);
 } else {
  rgb=paint*(.47+light*.84+rim*.68)+vec3(.65,.77,.94)*pin*.71;
 }
}`
const fragment=`#version 300 es
precision highp float;
in vec3 rgb;
in float fresh;
uniform highp int kind;
out vec4 color;
void main(){
 if(kind==1){
  float q=length(gl_PointCoord-.5);
  if(q>.50)discard;
  color=vec4(rgb*(1.-.45*smoothstep(.24,.51,q)),1.);
 }else color=vec4(rgb,1.);
}`
export function graphics(canvas,T,buffer,forceCPU){
 const rig=rigFor(presetParams('rider002')),G=forceCPU?null:canvas.getContext('webgl2',{alpha:false,antialias:true})
 if(!G)return software(canvas,T,buffer,rig,MATERIALS,colors)
 const program=G.createProgram()
 for(const [target,src] of [[G.VERTEX_SHADER,vertex],[G.FRAGMENT_SHADER,fragment]]){
  const s=G.createShader(target);G.shaderSource(s,src);G.compileShader(s)
  if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s))
  G.attachShader(program,s)
 }
 G.linkProgram(program)
 if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program))
 G.useProgram(program)
 const u=Object.fromEntries('model basis center viewport scale distanceToEye skin endId nearCount paint kind'.split(' ').map(k=>[k,G.getUniformLocation(program,k)]))
 function bind(target,data){G.bindBuffer(target,G.createBuffer());G.bufferData(target,data,G.STATIC_DRAW)}
 function attr(i,data){bind(G.ARRAY_BUFFER,new Float32Array(data));G.enableVertexAttribArray(i);G.vertexAttribPointer(i,3,G.FLOAT,false,0,0)}
 function mesh(p,n,index){
  const va=G.createVertexArray();G.bindVertexArray(va);attr(0,p);attr(1,n)
  if(index)bind(G.ELEMENT_ARRAY_BUFFER,new Uint32Array(index))
  return ()=>{G.bindVertexArray(va);if(index)G.drawElements(G.TRIANGLES,index.length,G.UNSIGNED_INT,0);else G.drawArrays(G.TRIANGLES,0,p.length/3)}
 }
 const bone=mesh(T.part.positions,T.normals,T.part.indices)
 const vehicle=rig.map(({parts})=>Array.from(parts,([id,{p,n}])=>({id,draw:mesh(p,n)})))
 const trail=G.createVertexArray();G.bindVertexArray(trail);bind(G.ARRAY_BUFFER,buffer)
 for(let i=0;i<3;i++)G.enableVertexAttribArray(i)
 G.vertexAttribPointer(0,3,G.FLOAT,false,16,0);G.vertexAttribPointer(1,3,G.BYTE,true,16,12);G.vertexAttribPointer(2,1,G.UNSIGNED_BYTE,false,16,15)
 G.clearColor(.013,.024,.05,1);G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL)
 return function frame({w,h,B,O,D,S,skin,first,end,cast,tail}){
  G.viewport(0,0,w,h);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
  G.uniformMatrix3fv(u.basis,false,[B[0],B[3],B[6],B[1],B[4],B[7],B[2],B[5],B[8]])
  G.uniform3fv(u.center,O);G.uniform2f(u.viewport,w,h);G.uniform1f(u.scale,S);G.uniform1f(u.distanceToEye,D)
  G.uniform1f(u.skin,skin);G.uniform1f(u.endId,end);G.uniform1f(u.nearCount,tail)
  if(skin>0){
   G.uniform1i(u.kind,0);G.uniformMatrix4fv(u.model,false,[20,0,0,0,0,20,0,0,0,0,20,0,0,0,0,1]);bone()
  }
  G.uniform1i(u.kind,1);G.bindVertexArray(trail);G.drawArrays(G.POINTS,first,end-first)
  if(!cast)return
  G.uniform1i(u.kind,2)
  for(let i=0;i<6;i++)vehicle.forEach((parts,j)=>{
   const k=(i*10+j)*16
   G.uniformMatrix4fv(u.model,false,cast.subarray(k,k+16))
   for(const {id,draw} of parts){
    G.uniform3fv(u.paint,id===3||id===4?colors[i]:MATERIALS[id].color.map(x=>Math.sqrt(x)));draw()
   }
  })
 }
}
