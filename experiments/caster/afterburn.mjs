// AFTERBURN — purely visual procedural rig. glTF coordinates: X forward, Y up, Z right.
// All yaw, hinges and caster positions are supplied by the existing planar plant.
const PI=Math.PI, TAU=2*PI;
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export const MATERIALS=[
 ['Petrol','#1C486A',.35,.30],['Obsidian','#292D34',.04,.79],
 ['Titanium','#C7CBD3',.83,.38],['Ignition','#F9731C',.18,.32],
 ['Orchid','#F11F89',.16,.43],['Dark machined alloy','#414955',.65,.43],
 ['Tread','#171C22',.03,.82]
].map(([name,hex,metallic,roughness])=>({name,hex,metallic,roughness,color:[1,3,5].map(i=>lin(parseInt(hex.slice(i,i+2),16)/255))}));
const sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
function mesh(name){return {name,parts:new Map()}}
function tri(m,mat,a,b,c,dir){
 let n=cross(sub(b,a),sub(c,a));if(dot(n,dir)<0){[b,c]=[c,b];n=n.map(x=>-x)}
 const l=Math.hypot(...n);if(l<1e-10)return;n=n.map(x=>x/l);
 if(!m.parts.has(mat))m.parts.set(mat,{p:[],n:[]});const d=m.parts.get(mat);
 for(const v of [a,b,c]){d.p.push(...v);d.n.push(...n)}
}
function quad(m,mat,a,b,c,d,dir){tri(m,mat,a,b,c,dir);tri(m,mat,a,c,d,dir)}
function outline(points,round=.24,steps=3){
 const out=[];for(let i=0;i<points.length;i++){const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length];
 const p=a.map((v,j)=>b[j]+(v-b[j])*round),q=c.map((v,j)=>b[j]+(v-b[j])*round);
 for(let k=0;k<=steps;k++){const t=k/steps;out.push(p.map((v,j)=>(1-t)**2*v+2*t*(1-t)*b[j]+t*t*q[j]))}}return out
}
function contour(m,mat,points,layers,{bottom=true,top=true}={}){
 const cx=points.reduce((s,p)=>s+p[0],0)/points.length,cz=points.reduce((s,p)=>s+p[1],0)/points.length;
 const rings=layers.map(([y,sx,sz])=>points.map(([x,z])=>[cx+(x-cx)*sx,y,cz+(z-cz)*sz]));
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<points.length;i++){const j=(i+1)%points.length,a=rings[k][i],b=rings[k][j],c=rings[k+1][j],d=rings[k+1][i];quad(m,mat,a,b,c,d,[(a[0]+b[0])/2-cx,0,(a[2]+b[2])/2-cz])}
 for(const [on,k,sign] of [[bottom,0,-1],[top,rings.length-1,1]])if(on)for(let i=0;i<points.length;i++)tri(m,mat,[cx,rings[k][i][1],cz],rings[k][i],rings[k][(i+1)%points.length],[0,sign,0]);
 return rings.at(-1)
}
function bridge(m,mat,a,b){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;quad(m,mat,a[i],a[j],b[j],b[i],[0,1,0])}}
function box(m,mat,x0,x1,y0,y1,z0,z1,b=.003){
 const a=outline([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],.12,2);
 contour(m,mat,a,[[y0,.93,.90],[y0+b,1,1],[y1-b,1,1],[y1,.93,.90]])
}
function tube(m,mat,x,y,z,r0,r1,h,n=24,inner=0,start=0,end=TAU,axis='y'){
 const map=(r,a,v)=>axis==='z'?[x+r*Math.cos(a),y+r*Math.sin(a),z+v]:[x+r*Math.cos(a),y+v,z+r*Math.sin(a)];
 const vert=axis==='z'?[0,0,1]:[0,1,0];
 for(let i=0;i<n;i++){const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n,mid=(a+b)/2;
 const d=axis==='z'?[Math.cos(mid),Math.sin(mid),0]:[Math.cos(mid),0,Math.sin(mid)];
 const A=map(r0,a,-h/2),B=map(r0,b,-h/2),C=map(r1,b,h/2),D=map(r1,a,h/2);
 quad(m,mat,A,B,C,D,d);
 const ia=map(inner,a,-h/2),ib=map(inner,b,-h/2),ic=map(inner,b,h/2),id=map(inner,a,h/2);
 quad(m,mat,A,B,ib,ia,vert.map(v=>-v));quad(m,mat,D,C,ic,id,vert);
 if(inner)quad(m,mat,ia,ib,ic,id,d.map(v=>-v));
 if(end-start<TAU-.001&&(i===0||i===n-1)){const t=i===0?a:b,dir=axis==='z'?[-Math.sin(t),Math.cos(t),0]:[-Math.sin(t),0,Math.cos(t)];quad(m,mat,i===0?A:B,i===0?ia:ib,i===0?id:ic,i===0?D:C,dir.map(v=>v*(i===0?-1:1)))}
 }
}
function deck(reach,i){
 const m=mesh(i?'TAIL_DECK':'NOSE_DECK'),L=reach+.10;
 // Preserve the original compact 0.19 m maximum width and hinge-to-tip silhouette.
 const pts=outline([[.032,-.049],[.068,-.080],[L*.70,-.095],[L-.019,-.079],[L,-.042],[L,.042],[L-.019,.079],[L*.70,.095],[.068,.080],[.032,.049]],.24,3);
 const rim=contour(m,0,pts,[[.107,.94,.86],[.114,1,1],[.137,1,1],[.147,.95,.90]],{top:false});
 const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length;
 const ip=pts.map(([x,z])=>[cx+(x-cx)*.75,z*.70]);
 const inset=ip.map(([x,z])=>[x,.144,z]);bridge(m,0,rim,inset);
 const floor=ip.map(([x,z])=>[x,.141,z]);bridge(m,5,inset,floor);
 contour(m,1,ip,[[.138,.97,.97],[.141,.99,.99]]);
 // One restrained inner accent, separate from the grip and no illumination.
 const stripeX=.058;box(m,i?4:3,stripeX-.004,stripeX+.004,.143,.148,-.035,.035,.001);
 box(m,2,0,.055,.117,.130,-.019,.019,.004);
 return m
}
function central(p){
 const m=mesh('GIMBAL_SPINE');
 box(m,2,-p.hinge+.037,p.hinge-.037,.107,.132,-.020,.020,.004);
 for(const side of [-1,1]){
  const outer=side*p.hinge,inner=side*(p.hinge-.037);
  box(m,5,Math.min(inner,outer),Math.max(inner,outer),.112,.130,-.018,.018,.004);
  tube(m,2,side*p.hinge,.127,0,.027,.025,.027,20);
  tube(m,5,side*p.hinge,.142,0,.012,.012,.006,16);
 }
 tube(m,5,0,.128,0,.083,.083,.030,40);
 tube(m,2,0,.150,0,.085,.078,.014,40,.039);
 tube(m,1,0,.144,0,.039,.039,.008,28);
 // Cross-axis gimbal bridge, shorter than the original arch only in thickness.
 box(m,2,-.013,.013,.119,.140,-.129,-.076,.003);
 box(m,2,-.013,.013,.119,.140,.076,.129,.003);
 return m
}
function button(){const m=mesh('IGNITION_BUTTON');tube(m,3,0,0,0,.027,.025,.008,32);return m}
function caster(trail,rake,i){
 const m=mesh(i?'TAIL_CASTER':'NOSE_CASTER');
 tube(m,5,0,.091,0,.036,.031,.030,24);
 tube(m,2,0,.076,0,.052,.052,.012,28,.030);
 // Visible upper bearing: seated above the shell, coaxial with the actual caster pivot.
 tube(m,5,0,.151,0,.035,.035,.008,28);
 tube(m,2,0,.157,0,.016,.016,.009,24);
 // y=0.105 is the fixed bearing interface; steering remains from contacts().
 const lo=-trail-.018,hi=.020;
 for(const s of [-1,1])box(m,2,lo,hi,.049,.063,s*.024-.005,s*.024+.005,.002);
 box(m,5,-.021,.021,.060,.075,-.027,.027,.003);
 return m
}
function segments(i){const m=mesh(i?'TAIL_SEGMENT_RING':'NOSE_SEGMENT_RING');
 for(let j=0;j<8;j++)tube(m,j%2?2:(i?4:3),0,.157,0,.045,.044,.005,4,.036,j*TAU/8+.08,(j+1)*TAU/8-.08);return m}
function wheel(i){const m=mesh(i?'TAIL_WHEEL':'NOSE_WHEEL');
 tube(m,6,0,0,0,.035,.035,.026,24,0,0,TAU,'z');
 for(const s of [-1,1]){
  tube(m,5,0,0,s*.015,.026,.027,.004,24,0,0,TAU,'z');
  tube(m,2,0,0,s*.018,.012,.012,.004,20,0,0,TAU,'z');
 }
 // subtle machined direction marker rotates with existing contact travel
 box(m,2,-.003,.003,.014,.022,-.018,-.017,.0004);
 return m
}
export function buildRig(p){
 return [central(p),button(),deck(p.reach,0),caster(p.trail,p.rake,0),segments(0),wheel(0),deck(p.reach,1),caster(p.trail,p.rake,1),segments(1),wheel(1)]
}
const quat=(axis,a)=>axis==='y'?[0,Math.sin(a/2),0,Math.cos(a/2)]:[0,0,Math.sin(a/2),Math.cos(a/2)];
// Exact local hierarchy. Ground contact remains the actual plant contact point.
export function poses(p,q,cs,spin=[0,0],tension=0,center=false){
 const out=[{parent:-1,t:center?[0,0,0]:[q[0],0,-q[1]],r:quat('y',center?0:q[2])},
 {parent:0,t:[0,.148-.002*Math.max(0,Math.min(1,tension)),0],r:quat('y',0)}];
 for(let i=0;i<2;i++){
  const n=out.length,side=i?-1:1,deckYaw=q[3+i]+(i?PI:0);
  out.push({parent:0,t:[side*p.hinge,0,0],r:quat('y',deckYaw)},
   {parent:n,t:[p.reach,0,0],r:quat('y',cs[i].alpha-cs[i].beta-(i?PI:0))},
   {parent:n+1,t:[0,0,0],r:quat('y',spin[i]*.35)},
   {parent:n+1,t:[-p.trail,.035,0],r:quat('z',-spin[i])});
 }return out
}
function matrix(t,q){const [x,y,z,w]=q;return [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,...t,1]}
function mul(a,b){const m=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)m[j*4+i]+=a[k*4+i]*b[j*4+k];return m}
export function worldMatrices(ps){const out=[];for(const n of ps){const m=matrix(n.t,n.r);out.push(n.parent<0?new Float32Array(m):mul(out[n.parent],m))}return out}
export function stats(rig){return {assemblies:rig.length,triangles:rig.reduce((s,m)=>s+[...m.parts.values()].reduce((n,a)=>n+a.p.length/9,0),0),drawCalls:rig.length,glbPrimitives:rig.reduce((s,m)=>s+m.parts.size,0)}}
export function exportGLB(rig,ps,p){
 const json={asset:{version:'2.0',generator:'MAPO DOFU / AFTERBURN'},scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],materials:MATERIALS.map(m=>({name:m.name,pbrMetallicRoughness:{baseColorFactor:[...m.color,1],metallicFactor:m.metallic,roughnessFactor:m.roughness}})),buffers:[{byteLength:0}],bufferViews:[],accessors:[],extras:{mechanics:'CASTER RIDER 002; planar yaw rig; meters; actual hinges and caster contacts; visual only',parameters:{...p}}};
 const chunks=[];let off=0;
 function acc(values,position){const a=new Float32Array(values),idx=json.bufferViews.length;json.bufferViews.push({buffer:0,byteOffset:off,byteLength:a.byteLength,target:34962});chunks.push(new Uint8Array(a.buffer));off+=a.byteLength;const ac={bufferView:idx,componentType:5126,count:a.length/3,type:'VEC3'};if(position){ac.min=[Infinity,Infinity,Infinity];ac.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){const j=i%3;ac.min[j]=Math.min(ac.min[j],a[i]);ac.max[j]=Math.max(ac.max[j],a[i])}}json.accessors.push(ac);return json.accessors.length-1}
 for(let i=0;i<rig.length;i++){const m=rig[i],s=ps[i],node={name:m.name,mesh:i,translation:s.t,rotation:s.r};const kids=ps.map((x,j)=>x.parent===i?j:-1).filter(j=>j>=0);if(kids.length)node.children=kids;json.nodes.push(node);json.meshes.push({name:m.name,primitives:[...m.parts].map(([mat,d])=>({attributes:{POSITION:acc(d.p,true),NORMAL:acc(d.n,false)},material:mat,mode:4}))})}
 json.buffers[0].byteLength=off;const enc=new TextEncoder().encode(JSON.stringify(json)),jlen=(enc.length+3)&~3,total=12+8+jlen+8+off,buf=new Uint8Array(total),dv=new DataView(buf.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jlen,true);dv.setUint32(16,0x4e4f534a,true);buf.fill(32,20,20+jlen);buf.set(enc,20);dv.setUint32(20+jlen,off,true);dv.setUint32(24+jlen,0x004e4942,true);let cursor=28+jlen;for(const c of chunks){buf.set(c,cursor);cursor+=c.length}return buf
}
const VS=`#version 300 es
precision highp float;
in vec3 pos;in vec3 normal;in vec3 color;in vec2 material;
uniform mat4 model;uniform vec4 cam;uniform vec3 view;
out vec3 N;out vec3 C;out vec2 M;
void main(){vec3 p=(model*vec4(pos,1.)).xyz;vec2 d=vec2(p.x-cam.x,-p.z-cam.y);vec2 xy=vec2(cam.z*d.x+cam.w*d.y,-cam.w*d.x+cam.z*d.y);
vec3 n=mat3(model)*normal;N=vec3(cam.z*n.x-cam.w*n.z,n.y,-cam.w*n.x-cam.z*n.z);C=color;M=material;
vec2 screen=xy+vec2(.23,.31)*p.y;gl_Position=vec4(screen.x*view.x,screen.y*view.y+view.z,-p.y*4.,1.);}`;
const FS=`#version 300 es
precision highp float;
in vec3 N;in vec3 C;in vec2 M;out vec4 outColor;
const float PI=3.14159265;
vec3 light(vec3 n,vec3 v,vec3 l,vec3 radiance){vec3 h=normalize(v+l);float nl=max(dot(n,l),0.),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);float a=max(.04,M.y*M.y),a2=a*a;float d=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));float k=pow(M.y+1.,2.)/8.;float g=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);vec3 f0=mix(vec3(.04),C,M.x);vec3 f=f0+(1.-f0)*pow(1.-vh,5.);return ((1.-f)*(1.-M.x)*C/PI+d*g*f/(4.*nv*max(nl,.001)))*radiance*nl;}
void main(){vec3 n=normalize(N),v=normalize(vec3(-.23,1.,-.31));vec3 c=C*(.24+.12*max(n.y,0.))+mix(vec3(.025),C*.38,M.x)*(.5+.5*max(n.y,0.));c+=light(n,v,normalize(vec3(-.5,.83,.43)),vec3(3.1,3.0,2.8));c+=light(n,v,normalize(vec3(.65,.48,-.55)),vec3(.8,1.05,1.35));c=c/(1.+c*.45);outColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}`;
export function createRenderer(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)throw Error('WebGL 2 unavailable');
 function shader(type,s){const a=gl.createShader(type);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const attrs=['pos','normal','color','material'].map(n=>gl.getAttribLocation(program,n)),u=['model','cam','view'].map(n=>gl.getUniformLocation(program,n));let key='',rig=[],gpu=[];
 function rebuild(p){const k=[p.hinge,p.reach,p.trail,p.rake].join('/');if(k===key)return;key=k;for(const a of gpu){gl.deleteVertexArray(a.vao);gl.deleteBuffer(a.buf)}rig=buildRig(p);gpu=rig.map(m=>{const arr=[];for(const [mat,d] of m.parts){const a=MATERIALS[mat];for(let j=0;j<d.p.length;j+=3)arr.push(...d.p.slice(j,j+3),...d.n.slice(j,j+3),...a.color,a.metallic,a.roughness)}const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);let offset=0;for(let i=0;i<4;i++){const n=i===3?2:3;gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],n,gl.FLOAT,false,44,offset);offset+=n*4}return {vao,buf,count:arr.length/11}})}
 return {render(g,p,q,cs,spin,tension,cam,W,H,S,dpr){if(gl.isContextLost())return false;rebuild(p);
 // Tight offscreen viewport: never allocate a full-screen second framebuffer.
 const half=Math.ceil((p.hinge+p.reach+p.trail+.25)*S),size=2*half,px=Math.ceil(size*dpr);
 if(canvas.width!==px||canvas.height!==px){canvas.width=canvas.height=px}
 gl.viewport(0,0,px,px);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);
 const ca=Math.cos(cam.h),sa=Math.sin(cam.h);gl.uniform3f(u[2],S/half,S/half,0);
 // Center world transforms to avoid loss of precision on long rides.
 const mats=worldMatrices(poses(p,[0,0,q[2],q[3],q[4]],cs,spin,tension));gl.uniform4f(u[1],0,0,ca,sa);
 for(let i=0;i<gpu.length;i++){gl.uniformMatrix4fv(u[0],false,mats[i]);gl.bindVertexArray(gpu[i].vao);gl.drawArrays(gl.TRIANGLES,0,gpu[i].count)}
 const dx=q[0]-cam.x,dy=q[1]-cam.y,cx=W/2+S*(ca*dx+sa*dy),cy=H*(W<H?.45:.5)-S*(-sa*dx+ca*dy);
 g.save();g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(canvas,cx-half,cy-half,size,size);g.restore();return true
 },getStats(){return stats(rig)}}
}
