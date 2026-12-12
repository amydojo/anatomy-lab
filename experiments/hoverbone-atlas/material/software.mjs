// Depth-buffered native triangles for viewers without WebGL2.
export function software(canvas,vec,colors){
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),{max,min,ceil,floor,sqrt}=Math;
 let rig,materials,bone,norm,image,depth;
 return {
 showBones(){},addBone(b,n){bone=b;norm=n},setAfterburn(r,m){rig=r;materials=m},
 trailPage(){return {write(){}}},
 frame(cam,{width,height},{performers,boneAlpha,boneModel,trails}){
 const ratio=min(1.65,(performers.length?960:1450)/max(width,height)),w=Math.round(width*ratio),h=Math.round(height*ratio);
 if(!image||canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);depth=new Float32Array(w*h)}
 const pixels=image.data,buf=new Uint32Array(pixels.buffer);buf.fill(0xff0e0807);depth.fill(-100);
 const B=cam.marrowBasis,O=cam.target,D=cam.marrowDistance,S=min(w,h)*cam.zoom/3.25;
 function project(x,y,z,v,j){
 x-=O.x;y-=O.y;z-=O.z;
 const d=x*B[6]+y*B[7]+z*B[8],s=S*D/max(.001,D-d);
 v[j]=w/2+s*(x*B[0]+y*B[1]+z*B[2]);v[j+1]=h*.49-s*(x*B[3]+y*B[4]+z*B[5]);v[j+2]=d
 }
 function mesh(p,n,idx,m,r,g,blue,skin){
 const v=new Float32Array(p.length),light=new Float32Array(p.length/3);
 for(let j=0;j<p.length;j+=3){
 let x=p[j],y=p[j+1],z=p[j+2];
 project(x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14],v,j);
 x=n[j];y=n[j+1];z=n[j+2];
 const f=skin?1/m[0]:1/Math.hypot(m[0],m[1],m[2]),a=(x*m[0]+y*m[4]+z*m[8])*f,c=(x*m[1]+y*m[5]+z*m[9])*f,e=(x*m[2]+y*m[6]+z*m[10])*f;
 light[j/3]=skin?boneAlpha*(.14+.62*max(0,-.78*a+.5*c+.32*e)+.26*(1-Math.abs(a*B[6]+c*B[7]+e*B[8]))**2):.37+.8*max(0,-.55*a+.8*c+.2*e)+.6*max(0,a)**6
 }
 for(let j=0;j<(idx?idx.length:p.length/3);j+=3){
 let i=(idx?idx[j]:j)*3,l=idx?idx[j+1]*3:i+3,k=idx?idx[j+2]*3:i+6;
 const x=v[i],y=v[i+1],x1=v[l],y1=v[l+1],x2=v[k],y2=v[k+1];
 if(max(v[i+2],v[l+2],v[k+2])>D-.004)continue;
 let lo=max(0,ceil(min(x,x1,x2))),hi=min(w-1,floor(max(x,x1,x2))),top=max(0,ceil(min(y,y1,y2))),bottom=min(h-1,floor(max(y,y1,y2)));
 if(hi<lo||bottom<top)continue;
 const a=x1-x,b=y1-y,c=x2-x,d=y2-y,det=a*d-b*c;if(det>=0)continue;
 for(let Y=top;Y<=bottom;Y++)for(let X=lo;X<=hi;X++){
 const u=((X-x)*d-(Y-y)*c)/det,t=((Y-y)*a-(X-x)*b)/det,s=1-u-t;
 if(min(s,u,t)<-1e-5)continue;
 const z=s*v[i+2]+u*v[l+2]+t*v[k+2],q=Y*w+X;
 if(z<depth[q]||z>D-.004)continue;depth[q]=z;
 const L=s*light[i/3]+u*light[l/3]+t*light[k/3];
 pixels[4*q]=r*L+6;pixels[4*q+1]=g*L+5;pixels[4*q+2]=blue*L+8
 }
 }
 }
 if(boneAlpha)mesh(bone.positions,norm,bone.indices,boneModel,174,154,143,true);
 ctx.putImageData(image,0,0);
 const v=[];
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++)for(let j of [12,18]){
 let visible=false;
 const bins=boneAlpha?1:12,paths=Array.from({length:bins},()=>new Path2D());
 let px,py;for(let k=0;k<=trails[0].chunk.count/6;k++){const a=vec(k,i,j);project(...a,v,0);if(v[0]<0||v[0]>=w||v[1]<0||v[1]>=h||v[2]>D-.004||(boneAlpha&&depth[Math.round(v[1])*w+Math.round(v[0])]>v[2]+.019)){visible=false;continue}if(visible){
 const lvl=max(0,min(bins-1,floor((v[2]/7+.5)*bins)));
 paths[lvl].moveTo(px,py);paths[lvl].lineTo(v[0],v[1])
 }
 px=v[0];py=v[1];visible=true}
 ctx.strokeStyle='rgb('+colors[i].map(x=>Math.round(255*x)).join(',')+')';
 ctx.lineCap='round';
 for(let l=0;l<bins;l++){
 const bright=boneAlpha?.87:.28+.61*l/(bins-1);
 for(const [size,op] of [[.072,.036],[.036,.11],[.016,.19],[.007,.88]]){ctx.globalAlpha=op*bright;ctx.lineWidth=max(.97,S*size);ctx.stroke(paths[l])}
 }
 }
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 if(performers.length){
 pixels.set(ctx.getImageData(0,0,w,h).data);
 performers.forEach(({pose},i)=>rig.forEach(({parts},j)=>{
 for(const [id,{p,n}] of parts){
 const color=id===3||id===4?colors[i]:materials[id].color;
 mesh(p,n,null,pose.matrices[j],...color.map(x=>255*sqrt(x)),false)
 }
 }));
 ctx.putImageData(image,0,0)
 }
 }}
}
