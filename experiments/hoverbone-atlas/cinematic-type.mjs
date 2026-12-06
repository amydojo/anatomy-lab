// SOMATIC / STUDIO adaptation: measured glyphs, authored tracking, cached alpha textures.
export function paintType(canvas,text,{weight=500,tracking=3,size=96}={}){
 canvas.width=2048;canvas.height=256;const x=canvas.getContext('2d');x.clearRect(0,0,2048,256);x.font=weight+' '+size+'px system-ui';x.textBaseline='middle';x.fillStyle='white';
 const chars=Array.from(text),widths=chars.map(c=>x.measureText(c).width),total=widths.reduce((a,b)=>a+b,0)+Math.max(0,chars.length-1)*tracking,k=Math.min(1,1960/Math.max(1,total));x.translate(1024,128);x.scale(k,k);let at=-total/2;chars.forEach((c,i)=>{x.fillText(c,at,0);at+=widths[i]+tracking;});return {width:total*k,height:size*k};
}
export function createTypePlane(gl,sh){
 const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec2 xy;out vec2 uv;uniform vec2 extent,position;uniform float depth;void main(){uv=xy*.5+.5;gl_Position=vec4(xy*extent+position,depth,1.);}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`#version 300 es
 precision mediump float;in vec2 uv;out vec4 color;uniform sampler2D glyphs;uniform float opacity;void main(){float a=texture(glyphs,vec2(uv.x,1.-uv.y)).a*opacity;if(a<.01)discard;color=vec4(vec3(.95,.92,.86)*a,a);}`));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);const tex=gl.createTexture(),c=document.createElement('canvas');let key='';
 const U=Object.fromEntries(['extent','position','depth','opacity','glyphs'].map(n=>[n,gl.getUniformLocation(p,n)]));
 return (type,cam,view)=>{if(!type?.text||type.opacity<=0)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);if(key!==type.text){key=type.text;paintType(c,key,{weight:540,tracking:4,size:112});gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
 gl.useProgram(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao);
 const width=Math.min(.96,view.height/view.width*1.7),height=width*view.width/view.height/8;gl.uniform2f(U.extent,width,height);gl.uniform2f(U.position,0,type.y??-.64);
 // Same perspective depth conversion as the anatomy shader. Foreground at
 // final invitation; an intermediate plane in the recognition composition.
 const d=type.behind?Math.max(.009,cam.marrowDistance):.0041,near=.004,far=20;gl.uniform1f(U.depth,(far+near)/(far-near)-2*far*near/((far-near)*d));
 gl.uniform1f(U.opacity,type.opacity);gl.uniform1i(U.glyphs,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);};
}
