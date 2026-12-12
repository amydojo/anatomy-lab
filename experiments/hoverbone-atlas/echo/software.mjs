// Reference fallback for browsers without hardware GL. Same mesh, contact atlas and rig matrices.
export function software(canvas,T,buffer,rig,materials,colors){
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),{max,min,ceil,floor,sqrt}=Math
 const bone=T.part,norm=T.normals,data=new Float32Array(buffer),bytes=new Int8Array(buffer)
 let image,depth
 return function frame({w,h,B,O,D,S,skin,first,end,cast,tail,moving}){
 if(!image||image.width!==w||image.height!==h){image=ctx.createImageData(w,h);depth=new Float32Array(w*h)}
 const pixels=image.data,buf=new Uint32Array(pixels.buffer);buf.fill(0xff0d0603);depth.fill(-100);
 function project(x,y,z,v,j){
 x-=O[0];y-=O[1];z-=O[2];
 const d=x*B[6]+y*B[7]+z*B[8],s=S*D/max(.001,D-d);
 v[j]=w/2+s*(x*B[0]+y*B[1]+z*B[2]);v[j+1]=h*.49-s*(x*B[3]+y*B[4]+z*B[5]);v[j+2]=d
 }
 const opacity=skin;
 function mesh(p,n,idx,m,r,g,blue,skin){
 const v=new Float32Array(p.length),light=new Float32Array(p.length/3);
 for(let j=0;j<p.length;j+=3){
 let x=p[j],y=p[j+1],z=p[j+2];
 project(x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14],v,j);
 x=n[j];y=n[j+1];z=n[j+2];
 const f=skin?1/m[0]:1/Math.hypot(m[0],m[1],m[2]),a=(x*m[0]+y*m[4]+z*m[8])*f,c=(x*m[1]+y*m[5]+z*m[9])*f,e=(x*m[2]+y*m[6]+z*m[10])*f;
 const nz=a*B[6]+c*B[7]+e*B[8],ny=a*B[3]+c*B[4]+e*B[5],nx=a*B[0]+c*B[1]+e*B[2]
 const rim=(1-Math.max(0,nz))**3,lightDir=max(0,-.51*nx+.76*ny+.38*nz),pin=max(0,-.28*nx+.46*ny+.84*nz)**14
 light[j/3]=skin?opacity*(.092+.64*lightDir+.25*pin+.4*rim)*(.8+.06*v[j+2]):.43+.86*lightDir+.65*rim+.73*pin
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
 if(skin)mesh(bone.positions,norm,bone.indices,[20,0,0,0,0,20,0,0,0,0,20,0,0,0,0,1],188,204,231,true)
 const v=new Float32Array(3)
 const skip=moving&&S<180?3:moving&&S<290?2:1
 for(let i=first;i<end;i++){
  if(skip>1&&i<end-12&&i%(12*skip)>=12){i+=12*(skip-1)-1;continue}
  const j=i*4,l=i*16+12
  project(data[j],data[j+1],data[j+2],v,0)
  let X=Math.round(v[0]),Y=Math.round(v[1]),d=v[2]
  if(X<0||X>=w||Y<0||Y>=h||d>D-.01)continue
  const nx=bytes[l]/127,ny=bytes[l+1]/127,nz=bytes[l+2]/127
  const a=nx*B[0]+ny*B[1]+nz*B[2],b=nx*B[3]+ny*B[4]+nz*B[5],c=nx*B[6]+ny*B[7]+nz*B[8]
  const light=max(0,-.51*a+.76*b+.38*c),rim=(1-max(0,c))**3,t=min(1,.14+.72*light+.36*rim)
  const fresh=tail?max(0,1-(end-i)/tail):0,amber=bytes[l+3]||fresh
  const L=(.23+.74*min(1,max(.03,.5+d*.145))+.36*light+.33*rim)*(c<-.04?.34:1)*(1+fresh*.73)
  const R=(amber?255:41+204*t)*L,G=(amber?132:112+135*t)*L,Z=(amber?65:163+61*t)*L
  const size=min(6,(.4+.0022*S+fresh*1.4)*D/(D-d)),s=floor(size)
  for(let dy=-s;dy<=s;dy++)for(let dx=-s;dx<=s;dx++){
   const q=(Y+dy)*w+X+dx
   if(d+.012<depth[q]||dx*dx+dy*dy>size*size)continue
   if(d<depth[q]-.0001&&depth[q]!==-100&&!skin)continue
   depth[q]=d
   const gain=dx||dy?.74:1
   pixels[q*4]=R*gain;pixels[q*4+1]=G*gain;pixels[q*4+2]=Z*gain
  }
 }
 if(cast)for(let i=0;i<6;i++)rig.forEach(({parts},j)=>{
  const k=(i*10+j)*16
  for(const [id,{p,n}] of parts){
   const color=id===3||id===4?colors[i]:materials[id].color.map(Math.sqrt)
   mesh(p,n,null,cast.subarray(k,k+16),...color.map(x=>255*x),false)
  }
 })
 ctx.putImageData(image,0,0)
 }
}
