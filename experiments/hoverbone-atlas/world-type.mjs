import {paintDisplay} from './display-lettering.mjs';
// Measured glyph textures on real world quads; same perspective and depth as ATLAS.
export function paintSpatialGlyph(c,text,p){
 if(p.display){paintDisplay(c,p);return;}
 c.width=2048;c.height=Math.max(128,Math.round(2048*p.halfH/p.halfW));const x=c.getContext('2d');
 x.font=(p.italic?'italic ':'')+p.weight+' 160px system-ui';x.textAlign='left';x.textBaseline='middle';x.fillStyle='white';
 const chars=Array.from(text),widths=chars.map(ch=>x.measureText(ch).width),gap=p.tracking??3,total=widths.reduce((a,b)=>a+b,0)+Math.max(0,chars.length-1)*gap;
 const k=Math.min((c.width-64)/Math.max(total,1),(c.height-12)/180);x.translate(c.width/2,c.height/2);x.scale(k,k);let at=-total/2;chars.forEach((ch,i)=>{x.fillText(ch,at,0);at+=widths[i]+gap;});
}
export function createWorldType(gl,sh){
 const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;layout(location=0) in vec2 xy;out vec2 uv;
 uniform vec3 origin,right,up,target;uniform vec2 halfSize,viewport,anchor;uniform mat3 basis;uniform float zoom,frameSpan,D;
 void main(){uv=xy*.5+.5;vec3 q=origin+right*xy.x*halfSize.x+up*xy.y*halfSize.y-target;float x=dot(q,basis[0]),y=dot(q,basis[1]),z=dot(q,basis[2]);float depth=D-z,near=.004,far=20.,w=depth/D,s=min(viewport.x/3.25,viewport.y/frameSpan)*zoom;
 gl_Position=vec4(x*s/(viewport.x*.5)+(anchor.x-.5)*2.*w,y*s/(viewport.y*.5)-(anchor.y-.5)*2.*w,((far+near)/(far-near)*depth-2.*far*near/(far-near))/D,w);}`));
 gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;in vec2 uv;out vec4 color;uniform sampler2D glyph;uniform float opacity;uniform vec3 ink;
 void main(){float a=texture(glyph,vec2(uv.x,1.-uv.y)).a*opacity;if(a<.012)discard;color=vec4(ink*a,a);}`));
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
 const U=Object.fromEntries(['origin','right','up','target','halfSize','viewport','anchor','basis','zoom','frameSpan','D','glyph','opacity','ink'].map(n=>[n,gl.getUniformLocation(prog,n)])),textures=new Map();
 return (planes,c,v)=>{
 if(!planes?.length)return;gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);
 gl.uniform3f(U.target,c.target.x,c.target.y,c.target.z);gl.uniform2f(U.viewport,v.width,v.height);gl.uniform2f(U.anchor,c.anchorX,c.anchorY);gl.uniformMatrix3fv(U.basis,false,c.marrowBasis);gl.uniform1f(U.zoom,c.zoom);gl.uniform1f(U.frameSpan,c.frameSpan);gl.uniform1f(U.D,c.marrowDistance);gl.uniform1i(U.glyph,0);
 const B=c.marrowBasis.slice(6,9),sorted=planes.slice().sort((a,b)=>a.origin.reduce((s,x,i)=>s+x*B[i],0)-b.origin.reduce((s,x,i)=>s+x*B[i],0));
 for(const p of sorted){const key=JSON.stringify([p.text,p.weight,p.tracking,p.italic,!!p.display,Math.round(p.halfW/p.halfH*100)]);let tex=textures.get(key);if(!tex){const cv=document.createElement('canvas');paintSpatialGlyph(cv,p.text,p);tex=gl.createTexture();textures.set(key,tex);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform3fv(U.origin,p.origin);gl.uniform3fv(U.right,p.right);gl.uniform3fv(U.up,p.up);gl.uniform2f(U.halfSize,p.halfW,p.halfH);gl.uniform3fv(U.ink,p.ink);gl.uniform1f(U.opacity,p.opacity);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
 };
}
