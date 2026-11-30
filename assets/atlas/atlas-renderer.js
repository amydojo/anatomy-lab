/* BODY / LIVE V6.3 — ONE WebGL scene for Atlas, Hip and Knee.
 * Stable world/camera coordinates, evidence-scoped visual detail. */
(function(){'use strict';
const COLORS={head:[.89,.78,.66],thorax:[.83,.69,.55],spine:[.72,.60,.49],upper:[.76,.63,.53],lower:[.90,.78,.66]};
const HIP_COLORS={maximus:[.68,.39,.36],medius:[.82,.54,.47],minimus:[.78,.52,.46],piriformis:[.91,.59,.48],obturator:[.73,.49,.43],gemellusSuperior:[.78,.56,.47],gemellusInferior:[.78,.53,.46],quadratus:[.72,.48,.42]};
const HIP_HIDDEN={hipBone:'right-hip-bone',femur:'right-femur',sacrum:'sacrum'};
const KNEE_HIDDEN={femur:'right-femur',tibia:'right-tibia',fibula:'right-fibula',patella:'right-patella'};
const SHOULDER_HIDDEN={clavicle:'right-clavicle',scapula:'right-scapula',humerus:'right-humerus'};
const SHOULDER_COLORS={supraspinatus:[.85,.52,.40],infraspinatus:[.73,.40,.34],subscapularis:[.86,.57,.43],teresMinor:[.91,.63,.48],teresMajor:[.69,.39,.32],coracobrachialis:[.78,.51,.43],deltoidClavicular:[.81,.45,.38],deltoidAcromial:[.78,.41,.36],deltoidSpinal:[.72,.38,.35],bicepsLong:[.73,.49,.41],bicepsShort:[.73,.49,.41],pectoralisClavicular:[.80,.47,.38]};
const EXTENDED_MUSCLE_COLORS={skull:[.82,.53,.44],neck:[.77,.43,.38],thorax:[.79,.47,.37],elbow:[.84,.44,.36],wrist:[.86,.45,.34],ankle:[.85,.43,.37]};
const KNEE_COLORS={popliteus:[.80,.47,.39],vastusMedialis:[.87,.58,.48],vastusLateralis:[.74,.40,.36],vastusIntermedius:[.82,.53,.43],bicepsShort:[.67,.42,.37]};
const KNEE_MUSCLE_LAYERS={
 0:{popliteus:.74,vastusMedialis:.85,vastusLateralis:.85,vastusIntermedius:.60,bicepsShort:.80},
 1:{vastusMedialis:.54,vastusLateralis:.50,vastusIntermedius:.43},
 2:{popliteus:.90,bicepsShort:.84},
 3:{}
};
const SHOULDER_LAYERS={
 0:{teresMajor:.88,coracobrachialis:.75,deltoidClavicular:.9,deltoidAcromial:.9,deltoidSpinal:.9,pectoralisClavicular:.6,bicepsLong:.7,bicepsShort:.7},
 1:{supraspinatus:.88,infraspinatus:.90,subscapularis:.85,teresMinor:.95,teresMajor:.24},
 2:{supraspinatus:.88,infraspinatus:.9,subscapularis:.9,teresMinor:.96}
};
const DEPTH_HIP={
  0:{maximus:.79,medius:.24},
  1:{medius:.88,minimus:.48},
  2:{minimus:.16,piriformis:.90,obturator:.86,gemellusSuperior:.88,gemellusInferior:.88,quadratus:.86},
  3:{}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function create(canvas,onContextLost=()=>{}){
 let gl=null,program=null,buffers=[],overviewBones=[],overviewMuscles=[],overviewData=null,expansionData=null,expansionBones=[],expansionMuscles=[],expansionConnective=[],expansionDetail=new Map(),connectiveDetail=new Map(),connectiveState={enabled:false,visible:{bones:true,muscles:false,ligament:true,tendon:true,fibrocartilage:true},isolated:null},facialData=null,facialOverview=null,facialDetail=[],osteologyData=null,osteologyOverview=[],osteologyDetail=new Map(),osteologyFocus=null,overviewSystem='combined',status='loading',model=null;
 let connectiveFilter=null,connectiveIsolated=null,connectiveGhost=false,connectiveLandmarks=null;
 const normalizeTissue=key=>({ligaments:'ligament',tendons:'tendon',ligament:'ligament',tendon:'tendon',fibrocartilage:'fibrocartilage',bones:'bones',muscles:'muscles'})[key]||key;
 function allowed(item){
  if(!connectiveFilter)return true;
  if(item.connective)return connectiveFilter[normalizeTissue(item.connectiveKind)]!==false;
  if(item.id.startsWith('v9-connective-'))return ['ligament','tendon','fibrocartilage'].some(k=>connectiveFilter[k]!==false);
  return connectiveFilter[item.tissue?'muscles':'bones']!==false;
 }
 function setConnectiveFilter(filter,ids,ghost,landmarks){
  connectiveFilter=filter?Object.fromEntries(Object.entries(filter).map(([k,v])=>[normalizeTissue(k),!!v])):null;
  connectiveIsolated=Array.isArray(ids)&&ids.length?new Set(ids):null;
  connectiveGhost=!!ghost;
  connectiveLandmarks=Array.isArray(landmarks)?new Set(landmarks):null;
  if(connectiveState.enabled&&connectiveFilter)connectiveState.visible={...connectiveState.visible,...connectiveFilter};
  return true;
 }
 function getStructureBounds(region,id){
  const p=[...(connectiveDetail.get(region)||[]),...(detail.get(region)||[]),...(expansionDetail.get(region)||[]),...(osteologyDetail.get(region)||[])].find(x=>x.id===id);
  if(!p?.verts?.length)return null;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of p.verts)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}
  return {center:{x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2},radius:Math.max(.08,Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2),
   // Source-derived world-coordinate AABB for conservative screen-space framing.
   // Existing radius/center consumers retain their exact semantics.
   min:[...lo],max:[...hi]};
 }
 let registry=window.BodyAtlasRegistry.create();
 let frameStats={drawCalls:0,submittedTriangles:0};let vhfMeshes=[],vhfGeneration=0,vhfCacheFrame=0,vhfEvictions=0,vhfUploads=0,vhfUploadMs=0; const vhfFailed=new Set();let vhfStage=null,vhfUploadGate=false,vhfChunkCount=0,vhfMaxChunkMs=0,vhfFirstDrawMs=null;const VHF_CHUNK_BYTES=1024*1024;
 // VELOCITY: upload exact worker-packed data in bounded chunks; publish only complete meshes.
 function clearVhfStage(){if(vhfStage){disposeMesh(vhfStage.mesh);vhfStage=null;}vhfUploadGate=false;}
 function uploadVhfChunk(p){
  const start=performance.now();
  if(!vhfStage){const flat=p.packed,indices=p.indices,buffer=gl.createBuffer(),indexBuffer=gl.createBuffer();if(!buffer||!indexBuffer){if(buffer)gl.deleteBuffer(buffer);if(indexBuffer)gl.deleteBuffer(indexBuffer);throw Error('Source allocation failed: '+p.id);}
   const mesh={id:p.id,lodLevel:p.lodLevel||'exact',name:p.name,group:'vhf',color:p.color,tissue:false,category:p.category,buffer,indexBuffer,indexType:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bufferBytes:flat.byteLength+indices.byteLength,count:indices.length,min:p.min,max:p.max,lastUse:performance.now()};
   vhfStage={mesh,part:p,arrays:[new Uint8Array(flat.buffer,flat.byteOffset,flat.byteLength),new Uint8Array(indices.buffer,indices.byteOffset,indices.byteLength)],lane:0,offset:0};
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,flat.byteLength,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,gl.STATIC_DRAW);if(gl.getError()!==gl.NO_ERROR)throw Error('Source GPU allocation error: '+p.id);
  }
  const q=vhfStage;if(q.part!==p)throw Error('Unexpected upload stage');const array=q.arrays[q.lane],target=q.lane?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
  gl.bindBuffer(target,q.lane?q.mesh.indexBuffer:q.mesh.buffer);const end=Math.min(array.length,q.offset+VHF_CHUNK_BYTES);gl.bufferSubData(target,q.offset,array.subarray(q.offset,end));if(gl.getError()!==gl.NO_ERROR)throw Error('Source GPU upload error: '+p.id);q.offset=end;
  if(q.offset===array.length){q.lane++;q.offset=0;}const elapsed=performance.now()-start;vhfUploadMs+=elapsed;vhfChunkCount++;vhfMaxChunkMs=Math.max(vhfMaxChunkMs,elapsed);
  if(q.lane<2)return null;const mesh=q.mesh;vhfStage=null;delete p.packed;return mesh;
 }
 function sourceMesh(p){const m=makeBuffer(p,p.id,'vhf',p.color,p.category==='Muscle');m.category=p.category;m.lodLevel=p.lodLevel||'exact';if(p.category==='Ligament'||p.category==='Cartilage'){m.connective=true;m.connectiveKind=p.category.toLowerCase();}m.lastUse=performance.now();return m;}
 async function loadVHF(parts,atomic=false){const generation=++vhfGeneration;clearVhfStage();vhfFailed.clear();vhfEvictions=vhfUploads=vhfUploadMs=vhfChunkCount=vhfMaxChunkMs=0;vhfFirstDrawMs=null;if(!atomic){for(const m of vhfMeshes)disposeMesh(m);vhfMeshes=[];}const staged=[];try{for(const p of parts){await new Promise(resolve=>requestAnimationFrame(resolve));if(generation!==vhfGeneration||status!=='ready'||gl.isContextLost())throw Error('Source upload interrupted');const started=performance.now(),m=sourceMesh(p);vhfUploadMs+=performance.now()-started;vhfUploads++;staged.push(m);}if(atomic)for(const m of vhfMeshes)disposeMesh(m);vhfMeshes=staged;return true;}catch(e){if(generation===vhfGeneration&&!gl.isContextLost())for(const m of staged)disposeMesh(m);throw e;}}

 const detail=new Map(),detailData=new Map();let shoulderPivot=[-1.1,1.9,0],shoulderGraph=null;let destroyed=false,rebuilding=false,recoveryScheduled=false;let uniformCache=new Map();const boundsCache=new Map();
 function disposeMesh(item){gl.deleteBuffer(item.buffer);if(item.indexBuffer)gl.deleteBuffer(item.indexBuffer);if(item.vectorUV)gl.deleteBuffer(item.vectorUV);}
 let marrowMesh=null,marrowVectorParts=null,marrowVectorTextures=[],marrowAssetError='',vectorTextureBytes=0;
 function clearMarrowMesh(){if(gl){if(marrowMesh)for(const m of marrowMesh)disposeMesh(m);for(const t of marrowVectorTextures)gl.deleteTexture(t);}marrowMesh=null;marrowVectorParts=null;marrowVectorTextures=[];vectorTextureBytes=0;}
 function ensureMarrowMesh(board){const api=window.BodyVectorRide,parts=board.vehicle?.vector&&api?.active?api.parts:null;if(marrowMesh&&parts===marrowVectorParts)return;clearMarrowMesh();if(parts){try{
  marrowMesh=[];marrowVectorParts=parts;const images=parts[0].velocity.images;for(let i=0;i<images.length;i++){const im=images[i],t=gl.createTexture();if(!t)throw Error('VECTOR texture allocation');marrowVectorTextures.push(t);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,i===0||i===3?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(i===0){const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(2,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}gl.generateMipmap(gl.TEXTURE_2D);let w=im.width,h=im.height;for(;;){vectorTextureBytes+=w*h*4;if(w===1&&h===1)break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}}
  for(const p of parts){const packed=window.BodyVHF.packVertices(p.positions,p.indices);for(let k=0;k<p.normals.length/3;k++)packed.set(p.normals.subarray(k*3,k*3+3),k*7+3);const m=makeBuffer({...p,packed},p.id,'marrow',p.color);marrowMesh.push(m);m.vector=p.velocity;m.assembly=p.assembly;m.vectorUV=gl.createBuffer();if(!m.vectorUV)throw Error('VECTOR UV allocation');gl.bindBuffer(gl.ARRAY_BUFFER,m.vectorUV);gl.bufferData(gl.ARRAY_BUFFER,p.uv,gl.STATIC_DRAW);}
  if(gl.getError()!==gl.NO_ERROR)throw Error('VECTOR GPU upload error');marrowAssetError='';return;
 }catch(e){marrowAssetError=e.message;api.fail(e.message);clearMarrowMesh();}}
 marrowMesh=window.BodyMarrowBoard.geometry(board.vehicle?.skin).map(p=>makeBuffer(p,p.id,'marrow',p.color));}
 const marrowDisplay=new Map();function clearMarrowDisplay(){if(gl)for(const q of marrowDisplay.values())gl.deleteBuffer(q.mesh.indexBuffer);marrowDisplay.clear();}
 function cleanup(){clearMarrowDisplay();clearMarrowMesh();clearVhfStage();vhfGeneration++;if(vhfCacheFrame)cancelAnimationFrame(vhfCacheFrame);vhfCacheFrame=0;if(gl){for(const m of vhfMeshes)disposeMesh(m);}vhfMeshes=[];if(gl){for(const item of [...buffers,...overviewBones,...overviewMuscles,...expansionBones,...expansionMuscles,...expansionConnective,...[...connectiveDetail.values()].flat(),...(facialOverview?[facialOverview]:[]),...facialDetail,...osteologyOverview,...[...expansionDetail.values()].flat(),...[...osteologyDetail.values()].flat(),...[...detail.values()].flat()])disposeMesh(item);if(program)gl.deleteProgram(program);}buffers=[];overviewBones=[];overviewMuscles=[];expansionBones=[];expansionMuscles=[];expansionConnective=[];connectiveDetail.clear();facialOverview=null;facialDetail=[];osteologyOverview=[];osteologyDetail.clear();expansionDetail.clear();detail.clear();program=null;uniformCache.clear();boundsCache.clear();}
 function compile(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
 function setup(){
  gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl){status='fallback';return false;}
  const vert=[
   '#version 300 es','precision highp float;','in vec3 aPosition;','in vec3 aNormal;','in float aSkinWeight;','in vec2 aVectorUV;','out highp vec2 vVectorUV;',
   'uniform vec2 uViewport;','uniform float uAnchorX;','uniform float uAnchorY;','uniform float uYaw;','uniform float uPitch;','uniform float uFrameSpan;','uniform float uZoom;','uniform float uMarrowDistance;','uniform float uMarrowLocal;','uniform mat3 uMarrowBasis;','uniform vec3 uTarget;','uniform float uMotion;','uniform float uFlex;','uniform vec3 uPivot;','uniform mat3 uPlayRotation;','uniform vec3 uPlayTranslation;','uniform float uMotionAxis;','uniform float uSoftSkin;','uniform float uJointGraph;','uniform mat4 uOriginPose;','uniform mat4 uInsertionPose;','out vec3 vNormal;','out vec3 vViewNormal;','out highp vec3 vVehicleLocal;','out highp vec3 vVehicleView;',
   'void main(){','vec3 bone=aPosition;','vec3 n=aNormal;','float influence=uMotion>.5?1.:(uSoftSkin>.5?aSkinWeight:0.);','if(uJointGraph>.5){vec4 pt=vec4(aPosition,1.);bone=mix((uOriginPose*pt).xyz,(uInsertionPose*pt).xyz,aSkinWeight);n=normalize(mix(mat3(uOriginPose)*n,mat3(uInsertionPose)*n,aSkinWeight));}else if(influence>.00001){vec3 d=bone-uPivot;float ca=cos(uFlex*influence),sa=sin(uFlex*influence);bone=uPivot+(uMotionAxis>.5?vec3(d.x*ca-d.y*sa,d.x*sa+d.y*ca,d.z):vec3(d.x,d.y*ca-d.z*sa,d.y*sa+d.z*ca));n=uMotionAxis>.5?vec3(n.x*ca-n.y*sa,n.x*sa+n.y*ca,n.z):vec3(n.x,n.y*ca-n.z*sa,n.y*sa+n.z*ca);}','bone=uPlayRotation*bone+uPlayTranslation; n=uPlayRotation*n;','vec3 p=bone-uTarget;','float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);',
   'float x=p.x*cy+p.z*sy;','float z=p.z*cy-p.x*sy;','float y=p.y*cp-z*sp;','float z2=p.y*sp+z*cp;','if(uMarrowLocal>.5){x=dot(p,uMarrowBasis[0]);y=dot(p,uMarrowBasis[1]);z2=dot(p,uMarrowBasis[2]);}',
   'float scale=min(uViewport.x/3.25,uViewport.y/uFrameSpan)*uZoom;',
   'float w=max(.10,(7.4-z2)/7.4);',
   'if(uMarrowDistance>0.0){float D=uMarrowDistance; float depth=D-z2; float near=.004; float far=20.0; w=depth/D; float clipZ=((far+near)/(far-near)*depth-2.0*far*near/(far-near))/D; gl_Position=vec4(x*scale/(uViewport.x*.5)+(uAnchorX-.5)*2.0*w,y*scale/(uViewport.y*.5)-(uAnchorY-.5)*2.0*w,clipZ,w);}else{gl_Position=vec4(x*scale/(uViewport.x*.5)+(uAnchorX-.5)*2.0*w,(y-.04)*scale/(uViewport.y*.5)-(uAnchorY-.5)*2.0*w,-z2/15.0,w);}',
   'vVectorUV=aVectorUV; vNormal=n; vVehicleLocal=aPosition; vVehicleView=vec3(x,y,z2);','float nz=n.z*cy-n.x*sy; vViewNormal=uMarrowLocal>.5?vec3(dot(n,uMarrowBasis[0]),dot(n,uMarrowBasis[1]),dot(n,uMarrowBasis[2])):vec3(n.x*cy+n.z*sy,n.y*cp-nz*sp,n.y*sp+nz*cp);','}'
  ].join('\n');
  const frag=['#version 300 es','precision mediump float;','in vec3 vNormal;','uniform vec3 uColor;','uniform float uDim;','uniform float uAlpha;','uniform float uVisual;','uniform float uMaterial;','uniform float uVehicle;','uniform vec4 uVehicleMaterial;','uniform float uVehicleDetail;','uniform float uVehicleEnergy;','uniform float uVehicleGrind;','uniform highp float uMarrowDistance;','in highp vec3 vVehicleLocal;','in highp vec3 vVehicleView;','in vec3 vViewNormal;','in highp vec2 vVectorUV;','uniform float uTerrainReveal;','uniform float uGhostPass;','uniform highp vec4 uRevealWindow;','uniform highp vec3 uRevealSupport,uRevealEnd;','uniform highp float uRevealDepth;','uniform highp float uRevealReserve;','uniform highp vec2 uRevealBacking;','uniform float uVectorMode;','uniform sampler2D uVectorBase,uVectorORM,uVectorNormal,uVectorEmission;','uniform vec3 uVectorBaseFactor,uVectorEmissionFactor;','uniform vec4 uVectorFactors;','out vec4 outColor;',
    'void main(){','float light=.60+.40*abs(dot(normalize(vNormal),normalize(vec3(.42,.70,.65))));',
    // Dedicated vehicle branch precedes the unchanged anatomy shader.
    'if(uVehicle>.5){',
    'vec3 N=normalize(vViewNormal); vec3 V=normalize(vec3(-vVehicleView.xy,uMarrowDistance-vVehicleView.z)); if(dot(N,V)<0.)N=-N;',
    'if(uVectorMode>.5){vec3 base=texture(uVectorBase,vVectorUV).rgb*uVectorBaseFactor;vec3 emitted=texture(uVectorEmission,vVectorUV).rgb*uVectorEmissionFactor*uVectorFactors.z;vec3 L=normalize(vec3(-.55,.72,.56)),K=normalize(vec3(.78,-.25,.56));if(uVectorMode>1.5){float shade=.38+.47*max(dot(N,L),0.)+.22*max(dot(N,K),0.);vec3 rgb=base*shade+vec3(.14)*pow(1.-max(dot(N,V),0.),3.)+emitted;outColor=vec4(pow(clamp(rgb,0.,1.),vec3(1./2.2)),uAlpha);return;}vec3 orm=texture(uVectorORM,vVectorUV).rgb;float rough=clamp(orm.g*uVectorFactors.x,.23,1.),metal=clamp(orm.b*uVectorFactors.y,0.,1.);highp vec3 dp1=dFdx(vVehicleView),dp2=dFdy(vVehicleView);highp vec2 du1=dFdx(vVectorUV),du2=dFdy(vVectorUV);highp float det=du1.x*du2.y-du1.y*du2.x;if(abs(det)>1e-12){highp vec3 t0=(dp1*du2.y-dp2*du1.y)/det,b0=(dp2*du1.x-dp1*du2.x)/det;highp vec3 tv=t0-N*dot(N,t0);if(length(tv)>1e-8&&length(b0)>1e-8){highp vec3 T=normalize(tv),B=normalize(cross(N,T))*sign(dot(cross(N,T),b0));vec3 nm=texture(uVectorNormal,vVectorUV).rgb*2.-1.;nm.xy*=uVectorFactors.w*.65;nm.z=max(.2,nm.z);N=normalize(T*nm.x+B*nm.y+N*nm.z);}}float nv=max(dot(N,V),0.),key=max(dot(N,L),0.),fill=max(dot(N,K),0.);vec3 H=normalize(V+L),H2=normalize(V+K);float power=mix(80.,4.,rough*rough);vec3 f0=mix(vec3(.04),base,metal),F=f0+(1.-f0)*pow(1.-nv,5.);vec3 rgb=base*(1.-metal*.72)*(.32+.54*key+.24*fill)+F*(.32+.34*max(N.y,0.)+.34*pow(max(dot(N,H),0.),power)+.18*pow(max(dot(N,H2),0.),power*.48))+emitted;outColor=vec4(pow(clamp(rgb,0.,1.),vec3(1./2.2)),uAlpha);return;}',
 'float rough=uVehicleMaterial.x, spec=uVehicleMaterial.y, metal=uVehicleMaterial.z, emission=uVehicleMaterial.w;',
    'vec3 base=pow(max(uColor,vec3(.001)),vec3(2.2)); vec3 P=vVehicleLocal*1000.;',
    'float detail=uVehicleDetail; float aa=max(length(fwidth(P)),.001);',
    'if(detail>1.5&&detail<2.5){vec2 g=P.xz*1.75; float tread=(.5+.5*cos(g.x*6.283))* (.5+.5*cos(g.y*6.283)); base*=1.-.22*tread*(1.-smoothstep(.12,.8,aa)); rough=min(1.,rough+.05*tread);}',
    'if(detail>2.5&&detail<3.5){float brush=.5+.5*sin(P.z*21.); base*=1.-.09*brush*(1.-smoothstep(.07,.5,aa)); float wear=smoothstep(3.7,5.,-P.y); base=mix(base,base*.63,wear*.26); emission+=uVehicleGrind*wear*.07;}',
    'if(detail>.5&&detail<1.5){float satin=.5+.5*sin(P.z*3.2+sin(P.x*1.8)); rough+=.035*satin*(1.-smoothstep(.08,.65,aa));}',
    'if(detail>3.5){float radius=length(vec2(P.x,abs(P.z)-22.)); float core=1.-smoothstep(3.0,4.6,radius); base*=mix(.45,1.,core); emission*=.45+core*1.3; emission+=.12*uVehicleEnergy;}',
    'vec3 L=normalize(vec3(-.55,.72,.56)), R=normalize(vec3(.78,-.25,.56)), H=normalize(L+V), H2=normalize(R+V); float nv=max(.001,dot(N,V));',
    'float power=mix(110.,4.,rough*rough); vec3 f0=mix(vec3(.035+.055*spec),base,metal); vec3 F=f0+(1.-f0)*pow(1.-nv,5.);',
    'float key=max(0.,dot(N,L)), fill=max(0.,dot(N,R)); float shine=pow(max(0.,dot(N,H)),power)*spec; float strip=pow(max(0.,dot(N,H2)),power*.48)*spec;',
    'vec3 diffuse=base*(1.-metal*.78)*(.22+.72*key+.26*fill); vec3 reflection=F*(.28+.35*max(N.y,0.)+.48*shine+.27*strip);',
    'float rim=pow(1.-nv,2.); vec3 color=diffuse+reflection+vec3(.19,.22,.30)*rim*(.10+spec*.13)+base*emission*uVehicleEnergy;',
    'outColor=vec4(pow(clamp(color*uDim,0.,1.),vec3(1./2.2)),uAlpha);return;}',
    // Screen-door transparency keeps normal depth testing for surviving fragments; no depth-write leakage from discarded foreground.
    'float ghostAlpha=uAlpha; if(uTerrainReveal>.001){highp vec2 uv=gl_FragCoord.xy/uRevealBacking;highp float radial=length((uv-uRevealWindow.xy)/uRevealWindow.zw);highp vec3 d=uRevealEnd-uRevealSupport;highp float t=clamp(dot(vVehicleView-uRevealSupport,d)/max(dot(d,d),.0000001),0.,1.);highp float reserve=length(vVehicleView-uRevealSupport-t*d);highp float depth=uMarrowDistance-vVehicleView.z;highp float fade=uTerrainReveal*(1.-smoothstep(.55,1.,radial))*smoothstep(.035,.065,uRevealDepth-depth)*smoothstep(max(.075,uRevealReserve),max(.075,uRevealReserve)+.030,reserve)*.80;if(uGhostPass>.5){highp float rim=pow(1.-abs(normalize(vViewNormal).z),2.0);highp float opacity=1.-fade*(1.-.38*rim);if(uGhostPass<1.5){if(fade>.001)discard;}else{if(fade<=.001)discard;ghostAlpha=opacity*uAlpha;}}else{ivec2 k=ivec2(mod(floor(gl_FragCoord.xy),4.));int i=k.x+4*k.y;const float pattern[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);if((pattern[i]+.5)/16.<fade)discard;}}else if(uGhostPass>1.5)discard;',
    'if(uVisual<.5){outColor=vec4(uColor*light*uDim,ghostAlpha);return;}',
    'vec3 n=normalize(vViewNormal); if(n.z<0.)n=-n;',
    'float key=max(0.,dot(n,vec3(-.48,.64,.60))); float fill=max(0.,dot(n,vec3(.75,.12,.65))); float rim=1.-abs(n.z);',
    'float ambient=uVisual<1.5?.55:uVisual<2.5?.34:.22; float strength=uVisual<1.5?.40:uVisual<2.5?.65:.78;',
    'vec3 base=uColor; float sheen=.025; if(uMaterial<.5){base=mix(base,vec3(.86,.80,.68),.28);sheen=.025;}else if(uMaterial<1.5){base=mix(base,vec3(.64,.26,.22),.35);sheen=.018;}else if(uMaterial<2.5){base=mix(base,vec3(.83,.75,.59),.42);sheen=.055;}else if(uMaterial<3.5){base=mix(base,vec3(.57,.68,.68),.35);sheen=.045;}',
    'float shade=ambient+strength*key+.12*fill; float edge=rim*rim*(uVisual<1.5?.035:uVisual<2.5?.09:.17);',
    'vec3 color=base*shade+vec3(.90,.85,.76)*(edge+sheen*key*key*key);',
    'outColor=vec4(clamp(color*uDim,0.,1.),ghostAlpha);','}'].join('\n');
  const vs=compile(gl.VERTEX_SHADER,vert),fs=compile(gl.FRAGMENT_SHADER,frag);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  uniformCache=new Map();
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  return true;
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status='recovering';program=null;uniformCache.clear();onContextLost('WebGL context temporarily lost; restoring anatomy');});
 canvas.addEventListener('webglcontextrestored',()=>{try{
  if(destroyed)return;
  status='loading';gl=canvas.getContext('webgl2');
  if(model){if(!load(model))throw Error('Source scene did not recover');}
  else if(!setup())throw Error('WebGL context could not be restored');
  window.dispatchEvent(new CustomEvent('body:webgl-restored'));
 }catch(e){status='fallback';onContextLost(e.message);}});
 try{setup();}catch(e){status='fallback';onContextLost(e.message);}
 function makeBuffer(part,id,group,color,tissue=false){
  if(part.positions&&part.indices){const flat=part.packed||window.BodyVHF.packVertices(part.positions,part.indices),indices=part.indices,buffer=gl.createBuffer(),indexBuffer=gl.createBuffer();if(!buffer||!indexBuffer){if(buffer)gl.deleteBuffer(buffer);if(indexBuffer)gl.deleteBuffer(indexBuffer);throw Error('Source allocation failed: '+id);}gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,flat,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);return {id,name:part.name,group,color,tissue,buffer,indexBuffer,indexType:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bufferBytes:flat.byteLength+indices.byteLength,count:indices.length,min:part.min,max:part.max,vehicleMaterial:part.material};}

  if(!Array.isArray(part.vertices)||!Array.isArray(part.faces)||part.vertices.length<50||part.faces.length<50)throw Error('Incomplete sourced mesh: '+id);
  const vs=part.vertices,normal=new Float32Array(vs.length*3);
  for(const tri of part.faces){
   if(tri.length!==3||tri.some(i=>!Number.isInteger(i)||i<0||i>=vs.length))throw Error('Invalid sourced triangle: '+id);
   const [ia,ib,ic]=tri,a=vs[ia],b=vs[ib],c=vs[ic];
   if([a,b,c].some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('Nonfinite coordinate: '+id);
   const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   // Area-weighted shared-vertex normals: render polish only; original source
   // positions/topology and anatomical correspondence are never modified.
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   for(const index of tri)for(let j=0;j<3;j++)normal[index*3+j]+=n[j];
  }
  for(let i=0;i<vs.length;i++){
   const off=i*3,l=Math.hypot(normal[off],normal[off+1],normal[off+2])||1;
   for(let j=0;j<3;j++)normal[off+j]/=l;
  }
  const weights=part.skinWeights||null;
  if(weights&&(weights.length!==vs.length||weights.some(w=>!Number.isFinite(w)||w<0||w>1)))throw Error('Invalid anatomical skin weights: '+id);
  const flat=new Float32Array(vs.length*7);
  for(let i=0;i<vs.length;i++){
   flat.set(vs[i],i*7);flat.set(normal.subarray(i*3,i*3+3),i*7+3);flat[i*7+6]=weights?weights[i]:0;
  }
  const indices=vs.length<=65536?new Uint16Array(part.faces.length*3):new Uint32Array(part.faces.length*3);
  for(let i=0;i<part.faces.length;i++)indices.set(part.faces[i],i*3);
  const buffer=gl.createBuffer(),indexBuffer=gl.createBuffer();
  if(!buffer||!indexBuffer){if(buffer)gl.deleteBuffer(buffer);if(indexBuffer)gl.deleteBuffer(indexBuffer);throw Error('Geometry allocation failed: '+id);}
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,flat,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  return {id,name:part.name||id,fma:part.fma||null,group,color,tissue,buffer,indexBuffer,indexType:indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bufferBytes:flat.byteLength+indices.byteLength,verts:part.vertices,faces:part.faces,skinWeights:weights,rig:part.rig||null,count:indices.length};
 }
 function load(asset){
  if(asset.schema!=='body-live/atlas-skeleton-v1')throw Error('Unexpected skeleton schema');
  model=asset;if(destroyed||!gl||gl.isContextLost?.())return false;
  cleanup();if(!setup())return false;
  buffers=asset.parts.map(part=>makeBuffer(part,part.id,part.group,COLORS[part.group]||COLORS.spine));
  registry=window.BodyAtlasRegistry.create();registry.base(asset);
  status='ready';
  if(overviewData)loadOverview(overviewData);
  if(expansionData)loadExpansion(expansionData);
  if(facialData)loadFacial(facialData);
  if(osteologyData)loadOsteology(osteologyData);
  for(const [region,d] of detailData)loadDetail(region,d);
  if(detail.has('knee')&&connectiveState.enabled)loadConnectiveIllustrations('knee');
  return true;
 }
 function loadOverview(asset){
  if(asset?.schema!=='body-live/overview-v8-v1'||!model||asset.source_commit!==model.source_commit)
   throw Error('Invalid V8 overview anatomical frame');
  if(!gl||status!=='ready')return false;
  const newlyAdded=[],bones=[],muscles=[];
  try{
   for(const [id,part] of Object.entries(asset.bones)){
    const mesh=makeBuffer(part,id,part.group,COLORS[part.group]||COLORS.spine,false);
    bones.push(mesh);newlyAdded.push(mesh);
   }
   for(const [id,part] of Object.entries(asset.muscles)){
    const mesh=makeBuffer(part,id,part.group,EXTENDED_MUSCLE_COLORS[part.region]||[.8,.49,.4],true);
    muscles.push(mesh);newlyAdded.push(mesh);
   }
  }catch(err){for(const mesh of newlyAdded)disposeMesh(mesh);throw err;}
  for(const old of [...overviewBones,...overviewMuscles])disposeMesh(old);
  overviewBones=bones;overviewMuscles=muscles;overviewData=asset;
  registry.overview(asset);boundsCache.delete('__body__');
  return true;
 }
 function combineV9(parts,name,group,kind){
  const vertices=[],faces=[];
  for(const p of parts){const offset=vertices.length;vertices.push(...p.vertices);
   for(const face of p.faces)faces.push(face.map(i=>i+offset));
  }
  return {vertices,faces,name,system:kind};
 }
 function loadExpansion(asset){
  if(!model||!overviewData||asset?.schema!=='body-live/v9-source-expansion-v1'||asset.source_commit!==model.source_commit)
   throw Error('Unverified V9 source coordinate frame');
  if(!gl||status!=='ready')return false;
  const parts={bones:[],muscles:[],connective:[]},created=[];
  try{
   for(const kind of ['bones','muscles','connective']){
    const groups=new Map();
    for(const p of Object.values(asset[kind])){
     const group=kind==='muscles'?p.subgroup||'other':p.group||'spine';
     if(!groups.has(group))groups.set(group,[]);
     groups.get(group).push(p);
    }
    for(const [group,items] of groups){
     const name='v9-'+kind+'-'+group;
     const merged=combineV9(items,name,group,kind);
     const color=kind==='bones'?COLORS[group]||COLORS.spine:kind==='muscles'?[.79,.46,.38]:[.91,.73,.49];
     const gpu=makeBuffer(merged,name,group,color,kind!=='bones');
     parts[kind].push(gpu);created.push(gpu);
    }
   }
  }catch(e){for(const p of created)disposeMesh(p);throw e;}
  for(const old of [...expansionBones,...expansionMuscles,...expansionConnective])disposeMesh(old);
  expansionBones=parts.bones;expansionMuscles=parts.muscles;expansionConnective=parts.connective;
  const additions=new Map();
  for(const region of ['skull','wrist','ankle']){
   const matches=Object.entries(asset.bones).filter(([id,p])=>
    region==='skull'?p.subgroup==='face':
    region==='wrist'?p.subgroup==='hand'&&id.includes('right'):
     p.subgroup==='foot'&&id.includes('right'));
   additions.set(region,matches.map(([id,p])=>{
    const mesh=makeBuffer(p,id,p.group,COLORS[p.group]||COLORS.upper,false);
    if(region==='wrist')mesh.motionAnchor='right-first-metacarpal-bone';
    if(region==='ankle')mesh.motionAnchor='right-first-metatarsal-bone';
    return mesh;
   }));
  }
  for(const m of expansionDetail.values())for(const p of m)disposeMesh(p);
  expansionDetail=additions;
  expansionData=asset;registry.expansion(asset);
  return true;
 }
 function loadFacial(asset){
  if(!model||!expansionData||asset?.schema!=='body-live/v10-facial-source-v1'||
     asset.base_source_commit!==model.source_commit)
    throw Error('V10 facial muscles cannot register to the source skull');
  if(!gl||status!=='ready')return false;
  const entries=Object.entries(asset.parts||{}),parts=entries.map(([,p])=>p);
  if(entries.length!==47)throw Error('V10 incomplete facial muscle set');
  let overview=null,details=[];
  try{
   const merged=combineV9(parts,'v10-facial-overview','head','muscle');
   overview=makeBuffer(merged,'v10-facial-overview','head',[.88,.51,.42],true);
   for(const [id,p] of entries){
    const mesh=makeBuffer(p,id,'head',[.88,.54,.45],true);
    mesh.sourceVersion='BodyParts3D 3.0';
    mesh.license='CC BY-SA 2.1 Japan';
    details.push(mesh);
   }
  }catch(e){for(const x of [...(overview?[overview]:[]),...details])disposeMesh(x);throw e;}
  for(const old of [...(facialOverview?[facialOverview]:[]),...facialDetail])disposeMesh(old);
  facialData=asset;facialOverview=overview;facialDetail=details;
  registry.facial(asset);
  return true;
 }
 function loadOsteology(asset){
  if(!model||!expansionData||asset?.schema!=='body-live/v11-registered-osteology-v1'||
     asset.base_source_commit!==model.source_commit||asset.license!=='CC BY-SA 4.0')
    throw Error('Unverified V11 coccyx / auditory bone frame');
  if(!gl||status!=='ready')return false;
  const built=[];
  try{
   for(const [id,part] of Object.entries(asset.bones||{})){
    const mesh=makeBuffer(part,id,part.group,COLORS[part.group]||COLORS.head,false);
    mesh.sourceOsteology=true;
    mesh.license='CC BY-SA 4.0';
    built.push(mesh);
   }
   if(built.length!==7)throw Error('Missing the seven source bone references');
  }catch(err){for(const m of built)disposeMesh(m);throw err;}
  for(const m of osteologyOverview)disposeMesh(m);
  osteologyOverview=built;
  osteologyDetail=new Map([
    ['skull',built.filter(m=>m.id!=='z-v11-coccyx')],
    ['hip',built.filter(m=>m.id==='z-v11-coccyx')]
  ]);
  osteologyData=asset;
  registry.osteology(asset);
  return true;
 }
 function setOsteologyFocus(name){
  if(name!==null&&!['left-ear','right-ear','coccyx'].includes(name))return false;
  osteologyFocus=name;return true;
 }
 function setOverviewSystem(system){
  if(!['bones','muscles','combined','connective'].includes(system))return false;
  overviewSystem=system;return true;
 }
 function loadDetail(region,asset){
  if(!['hip','knee','shoulder'].includes(region)&&!window.BodyExtendedRegions?.has(region)||!model||(asset.source_commit!==model.source_commit&&asset.upstream_commit!==model.source_commit))throw Error('Detail reference does not match pinned Atlas release');
  const hip=region==='hip',shoulder=region==='shoulder',knee=region==='knee',extended=window.BodyExtendedRegions?.has(region);
  const allowed=extended?Object.fromEntries(Object.keys(asset.parts||{}).map(id=>[id,id])):shoulder?SHOULDER_HIDDEN:hip?HIP_HIDDEN:KNEE_HIDDEN;
  if(hip&&(asset.schema!=='body-live/hip-sourced-v1'||asset.license!=='CC BY 4.0'))throw Error('Invalid hip source license/schema');
  if(knee&&(asset.schema!=='body-live/sourced-knee-geometry-v1'||asset.license!=='CC BY 4.0'))throw Error('Invalid knee source license/schema');
  if(shoulder&&(asset.schema!=='body-live/shoulder-sourced-v1'||asset.license!=='CC BY 4.0'))throw Error('Invalid licensed shoulder source');
  const origin=shoulder||extended?[0,.9,0]:hip?[-.057,.895,-.045]:[-.09092915,.4491462,-.01654605];
  const factor=shoulder||extended?5:hip?10:7.5;
  const transform=shoulder||extended?asset.source_frame:hip?asset.shared_transform:asset.aligned_shared_transform;
  if(!transform)throw Error('Missing detail source transform');
  const actualOrigin=transform.origin_metres;
  const actualFactor=transform.scale||transform.scale_to_scene;
  if(!Array.isArray(actualOrigin)||actualOrigin.some((n,i)=>Math.abs(n-origin[i])>1e-6)||Math.abs(actualFactor-factor)>1e-6)throw Error('Detail model frame not matched to Atlas');
  if(!gl||status!=='ready')return false;
  const next=[];
  const entries=extended?[...Object.entries(asset.parts),...Object.entries(asset.muscle_parts||{})]:
   hip||shoulder?Object.entries(asset.parts):
    [...Object.entries(asset.bone_meshes),...Object.entries(asset.muscle_meshes||{})];
  const toWorld=part=>part.vertices.map(p=>p.map((v,i)=>(v/factor+origin[i]-[0,.9,0][i])*5));
  const worldParts=hip||shoulder||extended?Object.fromEntries(Object.entries(asset.parts).map(([id,p])=>[id,{vertices:toWorld(p)}])):
   knee?Object.fromEntries(entries.map(([id,p])=>[id,{vertices:toWorld(p)}])):null;
  if(knee&&Object.keys(asset.muscle_meshes||{}).length!==5)throw Error('Sourced knee muscles unavailable');
  try{
   for(const [id,part] of entries){
    const tissue=(hip||shoulder)&&!Object.hasOwn(allowed,id)||knee&&Object.hasOwn(asset.muscle_meshes||{},id)||extended&&Object.hasOwn(asset.muscle_parts||{},id);
    if(!tissue&&!Object.hasOwn(allowed,id))continue;
    const converted={vertices:toWorld(part),faces:part.faces,name:part.name,fma:part.fma};
    const color=tissue?(extended?EXTENDED_MUSCLE_COLORS[region]:shoulder?SHOULDER_COLORS[id]:hip?HIP_COLORS[id]:KNEE_COLORS[id]):(extended?COLORS[window.BodyExtendedRegions.config[region].group]:(shoulder?COLORS.upper:COLORS.lower));
    if(!color)throw Error('Unidentified tissue geometry: '+id);
    if((hip||knee)&&tissue){
      if(!window.BodyLowerLimbRig)throw Error('Lower limb rig unavailable');
      const rig=window.BodyLowerLimbRig.createSkin(region,id,converted.vertices,worldParts);
      converted.skinWeights=rig.weights;converted.rig=rig;
    }
    if(extended&&tissue){
     const rig=window.BodyRegionMotion.skin(region,id,converted.vertices,worldParts)||window.BodyExtendedRegions.createSkin(region,id,converted.vertices,worldParts);
     if(rig){converted.skinWeights=rig.weights;converted.rig=rig;}
    }
    if(shoulder&&tissue){
      if(!window.BodyShoulderRig)throw Error('Shoulder attachment engine unavailable');
      const rig=window.BodyShoulderRig.createSkin(id,converted.vertices,asset.parts);
      converted.skinWeights=rig.weights;converted.rig=rig;
    }
    next.push(makeBuffer(converted,id,tissue?'tissue':extended?window.BodyExtendedRegions.config[region].group:'lower',color,tissue));
   }
   if(next.filter(p=>!p.tissue).length!==(extended?Object.keys(asset.parts).length:hip||shoulder?3:4))throw Error('Incomplete detailed bone registration');
  }catch(error){for(const p of next)disposeMesh(p);throw error;}
  for(const old of detail.get(region)||[])disposeMesh(old);
  if(shoulder){
    if(!window.BodyShoulderKinematics)throw Error('Shoulder kinematic graph missing');
    shoulderGraph=window.BodyShoulderKinematics.create(asset.parts);
    const vs=next.find(p=>p.id==='humerus')?.verts||[];
    if(vs.length<50)throw Error('Sourced humeral pivot unavailable');
    const high=Math.max(...vs.map(p=>p[1])),proximal=vs.filter(p=>p[1]>=high-.26);
    shoulderPivot=[0,1,2].map(i=>proximal.reduce((n,p)=>n+p[i],0)/proximal.length);
  }
  // Keep at most three full-resolution labs resident on mobile. Source JSON
  // remains checksum-validated in the loader cache; evicted GPU buffers and
  // scene resources are destroyed before a different lab is allocated.
  detail.delete(region);detailData.delete(region);
  detail.set(region,next);detailData.set(region,asset);boundsCache.delete(region);
  while(detail.size>3){
   const expired=detail.keys().next().value;
   const meshes=detail.get(expired)||[];
   for(const part of meshes)disposeMesh(part);
   detail.delete(expired);detailData.delete(expired);
  }
  if(extended)registry.detail(region,asset);
  return true;
 }
 function loadConnectiveIllustrations(region){
  if(region!=='knee'||!detail.has('knee'))return false;
  if(connectiveDetail.has('knee'))return true;
  const bones=Object.fromEntries(detail.get('knee').filter(p=>!p.tissue).map(p=>[p.id,{vertices:p.verts,faces:p.faces}]));
  const generated=window.BodyConnectiveMode?.buildKnee(bones);
  if(!generated||Object.keys(generated).length!==8)throw Error('V14 knee illustrative coverage is incomplete');
  const result=[];
  const palette={tendon:[.78,.66,.50],ligament:[.79,.69,.51],fibrocartilage:[.59,.66,.67]};
  try{for(const [id,part] of Object.entries(generated)){
    const mesh=makeBuffer(part,id,'connective',palette[part.system],true);
    mesh.connective=true;mesh.connectiveKind=part.system;mesh.illustrative=true;
    result.push(mesh);
  }}catch(e){for(const m of result)disposeMesh(m);throw e;}
  connectiveDetail.set(region,result);return true;
 }
 function setConnectiveState(next){
  const options=next?.visible||{};
  const keys=['bones','muscles','tendon','ligament','fibrocartilage'];
  const visible=Object.fromEntries(keys.map(k=>[k,options[k]!==false]));
  connectiveState={enabled:next?.enabled===true,visible,isolated:typeof next?.isolated==='string'?next.isolated:null};
  return true;
 }
 let visualMode=0;
 function setVisualMode(mode){visualMode=({legacy:0,atlas:1,specimen:2,cinema:3})[mode]??0;}
 let opticalDensity=null,limitContext=null,limits=null;
 function setOpticalDensity(value){opticalDensity=Number.isFinite(value)?value:null;}
 function resize(marrow=false,inspect=false,sharp=false,renderScale=1){
  const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),native=window.devicePixelRatio||1;
  let dpr=Math.min(native,2),width=Math.ceil(w*dpr),height=Math.ceil(h*dpr);
  if(opticalDensity!==null&&gl&&status==='ready'&&window.BodyOptical){
   if(limitContext!==gl||!limits){const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS),size=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);limits=[Math.min(viewport[0],size),Math.min(viewport[1],size)];limitContext=gl;}
   const dims=window.BodyOptical.dimensions(w,h,native,opticalDensity,limits[0],limits[1]);({width,height}=dims);dpr=dims.scale;
  }
  if(marrow){const cap=Math.min(inspect?Math.min(native,2):sharp?Math.min(native,1.5):1,Math.sqrt((inspect?2800000:sharp?1500000:450000)/(w*h)))*(inspect?1:clamp(renderScale,.5,1));width=Math.max(1,Math.ceil(w*cap));height=Math.max(1,Math.ceil(h*cap));dpr=cap;}
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  return {width:w,height:h,dpr};
 }
 function render(camera,selected,mode='clean',layer=0,reveal=0,flex=0,highlight=null,secondary=0,transitionFrom=null,tissueFocus=false,sourceView=null){
  if(destroyed)return {width:canvas.clientWidth,height:canvas.clientHeight,dpr:1};
  const board=sourceView?.marrowBoard,inspection=board?.inspection;const size=resize(!!board,!!inspection,board?.sharp,board?.renderScale??1);if(inspection)camera=window.BodyMarrowBoard.inspectionCamera(board,{...camera,width:size.width,height:size.height},inspection);
  if(!gl||status!=='ready'||gl.isContextLost?.())return size;
  // Resizing can invalidate a GPU context; never query locations from a stale program.
  if(!program||!gl.isProgram(program)){
   status='recovering';
   if(!recoveryScheduled&&!rebuilding){
    recoveryScheduled=true;
    requestAnimationFrame(()=>{
     recoveryScheduled=false;
     if(!destroyed&&!gl.isContextLost?.()&&status==='recovering'){
      if(restore())window.dispatchEvent(new CustomEvent('body:webgl-restored'));
     }
    });
   }
   return size;
  }
  let drawCalls=0,submittedTriangles=0;const identityRotation=[1,0,0,0,1,0,0,0,1],identityTranslation=[0,0,0];
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);
  const uni=name=>{if(!uniformCache.has(name))uniformCache.set(name,gl.getUniformLocation(program,name));return uniformCache.get(name);};
  const sightline=!inspection&&board?.terrainSightline?.strength>0?board.terrainSightline:null,context=sightline?.mode==='context',ghost=context||sightline?.mode==='ghost',ghostDraws=[];let ghostPass=ghost?1:0,ghostTriangles=0,ghostCpuMs=0,ghostDepthCpuMs=0,ghostBlendCpuMs=0,ghostCulledChunks=0;gl.uniform1f(uni('uGhostPass'),ghostPass);gl.uniform1f(uni('uTerrainReveal'),0);if(sightline){gl.uniform4fv(uni('uRevealWindow'),sightline.window);gl.uniform3fv(uni('uRevealSupport'),sightline.support);gl.uniform3fv(uni('uRevealEnd'),sightline.end);gl.uniform1f(uni('uRevealDepth'),sightline.boardDepth);gl.uniform1f(uni('uRevealReserve'),context?sightline.reserve||.075:.075);gl.uniform2f(uni('uRevealBacking'),canvas.width,canvas.height);}gl.uniform1f(uni('uVisual'),visualMode);
  gl.uniform2f(uni('uViewport'),size.width,size.height);
  gl.uniform1f(uni('uAnchorX'),Number.isFinite(camera.anchorX)?camera.anchorX:.5);
  gl.uniform1f(uni('uAnchorY'),Number.isFinite(camera.anchorY)?camera.anchorY:.5);
  gl.uniform1f(uni('uYaw'),camera.yaw);gl.uniform1f(uni('uPitch'),camera.pitch);
  gl.uniform1f(uni('uZoom'),camera.zoom);gl.uniform1f(uni('uFrameSpan'),camera.frameSpan);gl.uniform1f(uni('uMarrowDistance'),Number.isFinite(camera.marrowDistance)?camera.marrowDistance:0);gl.uniform1f(uni('uMarrowLocal'),camera.marrowBasis?1:0);gl.uniformMatrix3fv(uni('uMarrowBasis'),false,camera.marrowBasis||[1,0,0,0,1,0,0,0,1]);
  gl.uniform3f(uni('uTarget'),camera.target.x,camera.target.y,camera.target.z);
  const locP=gl.getAttribLocation(program,'aPosition'),locN=gl.getAttribLocation(program,'aNormal'),locW=gl.getAttribLocation(program,'aSkinWeight'),locUV=gl.getAttribLocation(program,'aVectorUV');let vectorDraw=false;gl.uniform1f(uni('uVectorMode'),0);if(locUV>=0){gl.disableVertexAttribArray(locUV);gl.vertexAttrib2f(locUV,0,0);}
  const M=window.BodyRegionMotion;
  const shoulderPose=selected==='shoulder'&&shoulderGraph?M.poseLegacy('shoulder',shoulderGraph.pose(flex),secondary):null;
  const lowerPose=(selected==='hip'||selected==='knee')&&detail.has(selected)?M.poseLegacy(selected,window.BodyLowerLimbRig.pose(selected,flex),secondary):null;
  const extendedPose=window.BodyExtendedRegions?.has(selected)&&detailData.has(selected)
   ?M.poseExtended(selected,detailData.get(selected),flex,secondary):null;
  const jointPose=shoulderPose||lowerPose||extendedPose;
  // Conservative perspective AABB projection: an uncertain/near-plane box is retained.
  function contextChunk(q){if(!context||!q.min||!q.max||!camera.marrowBasis)return true;const R=camera.marrowBasis.slice(0,3),U=camera.marrowBasis.slice(3,6),B=camera.marrowBasis.slice(6,9),D=camera.marrowDistance,scale=Math.min(size.width/3.25,size.height/camera.frameSpan)*camera.zoom*D,T=camera.target,W=sightline.window;let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity;for(const x of [q.min[0],q.max[0]])for(const y of [q.min[1],q.max[1]])for(const z of [q.min[2],q.max[2]]){const a=x-T.x,b=y-T.y,c=z-T.z,depth=D-(a*B[0]+b*B[1]+c*B[2]);if(!Number.isFinite(depth)||depth<=.00401)return true;const u=(camera.anchorX??.5)+(a*R[0]+b*R[1]+c*R[2])*scale/(depth*size.width),v=1-(camera.anchorY??.5)+(a*U[0]+b*U[1]+c*U[2])*scale/(depth*size.height);xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v);zmin=Math.min(zmin,depth);}const e=.002;return !(xmax<W[0]-W[2]-e||xmin>W[0]+W[2]+e||ymax<W[1]-W[3]-e||ymin>W[1]+W[3]+e||zmin>sightline.boardDepth-.035+e);}
  const draw=(item,dim=1,alpha=1,unposed=false,ranges=null)=>{
  if(!sourceView&&!allowed(item))return;
  if(!sourceView&&connectiveIsolated&&!connectiveIsolated.has(item.id)){
   if(!connectiveGhost)return;
   // Existing real meshes remain subordinate, with nearby landmarks readable.
   // These are presentation weights, NOT a geometry-registration assertion.
   const landmark=connectiveLandmarks?.has(item.id);
   alpha*=landmark?(item.connective?.50:.55):(item.connective?.045:.045);
   dim*=landmark?.82:.40;
  }
   const moving=(selected==='hip'&&item.id==='femur')||(selected==='knee'&&['tibia','fibula','patella'].includes(item.id))||(selected==='shoulder'&&item.id==='humerus');
   const pivot=selected==='hip'?[-.057*5,(.895-.9)*5,-.045*5]:selected==='shoulder'?shoulderPivot:[-.09092915*5,(.4491462+.08/7.5-.9)*5,-.01654605*5];
   if(jointPose&&!unposed){
    const kin=shoulderPose?window.BodyShoulderKinematics:extendedPose?window.BodyExtendedRegions:window.BodyLowerLimbRig;
    const root=item.rig?.fixedId||item.motionAnchor||item.id;
    const origin=jointPose.matrices[root]||kin.identity();
    const insert=item.rig?(jointPose.matrices[item.rig.targetId||'humerus']||kin.identity()):origin;
    gl.uniform1f(uni('uJointGraph'),1);
    gl.uniformMatrix4fv(uni('uOriginPose'),false,origin);
    gl.uniformMatrix4fv(uni('uInsertionPose'),false,insert);
   }else gl.uniform1f(uni('uJointGraph'),0);
   gl.uniform1f(uni('uMotion'),unposed?0:moving?1:0);gl.uniform1f(uni('uSoftSkin'),item.skinWeights?1:0);gl.uniform1f(uni('uMotionAxis'),selected==='shoulder'?1:0);
   gl.uniform1f(uni('uFlex'),(selected==='shoulder'?-1:1)*Number(flex)*Math.PI/180);
   gl.uniform3fv(uni('uPivot'),pivot);
   const play=item.id.startsWith('__marrow_')?window.BodyMarrowBoard.transform(item.id,sourceView.marrowBoard):sourceView?.playground?.transform(item.id);gl.uniformMatrix3fv(uni('uPlayRotation'),false,play?.r||identityRotation);gl.uniform3fv(uni('uPlayTranslation'),play?.t||identityTranslation);
   const vm=item.vehicleMaterial,vs=sourceView?.marrowBoard?.vehicle;gl.uniform1f(uni('uVehicle'),vm?1:0);if(vm){gl.uniform4fv(uni('uVehicleMaterial'),vm.slice(0,4));gl.uniform1f(uni('uVehicleDetail'),vm[4]);gl.uniform1f(uni('uVehicleEnergy'),.75+(vs?.energy||0)*.55+(vs?.deploy||0)*.35+(vs?.capture||0)*.3);gl.uniform1f(uni('uVehicleGrind'),vs?.grindLevel||0);}const kind=item.connectiveKind;gl.uniform1f(uni('uMaterial'),item.id===highlight?4:kind==='fibrocartilage'||kind==='cartilage'?3:kind==='tendon'||kind==='ligament'?2:item.connective||item.group==='connective'?4:item.tissue?1:0);
   const reveal=!!sightline&&item.group==='vhf'&&item.category==='Bone'&&sightline.diagnostics?.ids?.includes(item.id);if(sightline)gl.uniform1f(uni('uTerrainReveal'),reveal?sightline.strength:0);if(ghost&&ghostPass===1&&reveal){const selectedRanges=context&&ranges?ranges.filter(contextChunk):ranges;if(ranges&&selectedRanges)ghostCulledChunks+=ranges.length-selectedRanges.length;if(!selectedRanges||selectedRanges.length)ghostDraws.push({item,dim,alpha,unposed,ranges:selectedRanges});}gl.uniform3fv(uni('uColor'),item.id===highlight?[1,.81,.48]:item.color);gl.uniform1f(uni('uDim'),dim);gl.uniform1f(uni('uAlpha'),alpha);
   gl.bindBuffer(gl.ARRAY_BUFFER,item.buffer);
   gl.enableVertexAttribArray(locP);gl.vertexAttribPointer(locP,3,gl.FLOAT,false,28,0);
   gl.enableVertexAttribArray(locN);gl.vertexAttribPointer(locN,3,gl.FLOAT,false,28,12);
   gl.enableVertexAttribArray(locW);gl.vertexAttribPointer(locW,1,gl.FLOAT,false,28,24);
   if(item.vector){const m=item.vector,quality=vs?.quality==='performance'?2:1;gl.uniform1f(uni('uVectorMode'),quality);gl.uniform3fv(uni('uVectorBaseFactor'),m.base);gl.uniform3fv(uni('uVectorEmissionFactor'),m.em);const strength=vs?.kinetic&&(item.assembly==='front_pod'||item.assembly==='rear_pod')?m.strength*vs[item.assembly==='front_pod'?'frontEmission':'rearEmission']/.55:m.strength;gl.uniform4f(uni('uVectorFactors'),m.rough,m.metal,strength,m.normalScale);if(!vectorDraw){for(let i=0;i<4;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,marrowVectorTextures[i]);gl.uniform1i(uni(['uVectorBase','uVectorORM','uVectorNormal','uVectorEmission'][i]),i);}gl.enableVertexAttribArray(locUV);}gl.bindBuffer(gl.ARRAY_BUFFER,item.vectorUV);gl.vertexAttribPointer(locUV,2,gl.FLOAT,false,0,0);vectorDraw=true;}else if(vectorDraw){gl.uniform1f(uni('uVectorMode'),0);gl.disableVertexAttribArray(locUV);gl.vertexAttrib2f(locUV,0,0);vectorDraw=false;}
   if(item.indexBuffer){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.indexBuffer);if(ranges){for(const q of ranges){gl.drawElements(gl.TRIANGLES,q.count,item.indexType,q.offset);drawCalls++;submittedTriangles+=q.count/3;}return;}gl.drawElements(gl.TRIANGLES,item.count,item.indexType,0);}else gl.drawArrays(gl.TRIANGLES,0,item.count);drawCalls++;submittedTriangles+=item.count/3;
  };
  if(inspection){ensureMarrowMesh(board);gl.depthMask(true);for(const m of marrowMesh)draw(m,window.BodyMarrowBoard.intensity(m.id,board),1,true);frameStats={drawCalls,submittedTriangles,marrowInspection:true,marrowVehicleDrawCalls:marrowMesh.length,marrowVehicleTriangles:submittedTriangles,vehicleAsset:marrowVectorParts?'vector':'bone-acid',vehicleMaterialQuality:board.vehicle?.quality||'original',vectorTextureBytes,marrowAssetError,backingWidth:canvas.width,backingHeight:canvas.height};return size;}
  if(sourceView){
   gl.depthMask(true);
   const V=window.BodyVHF,now=performance.now(),cam={...camera,width:size.width,height:size.height},bounded=!!sourceView.bounded,parts=sourceView.parts,axial=!!sourceView.stream,legacy=parts.sourceInfo?.processing==='legacy';
   let eligibleStructures=0,culledStructures=0,culledTriangles=0,eligibleTriangles=0,pending=0;
   const wanted=new Set(),drawn=new Set(),resident=new Map(vhfMeshes.map(m=>[m.id,m])),desired=new Map();
   const level=p=>p.lodLevel||'exact',key=p=>p.id+':'+level(p);
   for(const p of parts){if(!V.visible(p,sourceView))continue;eligibleStructures++;eligibleTriangles+=p.indices.length/3;
    if(!V.inView(sourceView.playground?.bounds(p)||p,cam)){culledStructures++;culledTriangles+=p.indices.length/3;continue;}wanted.add(p.id);}
   if(sourceView.selected)wanted.add(sourceView.selected);
   for(const p of parts)if(wanted.has(p.id))desired.set(p.id,axial&&!legacy?V.chooseLod(p,cam,sourceView.selected,resident.get(p.id)?.lodLevel):p);
   if(bounded){
    const plan=V.evictionPlan(vhfMeshes.map(m=>({id:m.id,bytes:m.bufferBytes,lastUse:m.lastUse})),wanted,now,32*1024*1024);
    if(plan.evict.length){const evicted=new Set(plan.evict);vhfMeshes=vhfMeshes.filter(m=>{if(!evicted.has(m.id))return true;disposeMesh(m);resident.delete(m.id);vhfEvictions++;return false;});}
    // Do not abandon a base mesh for an upgrade; publish the replacement atomically.
    if(vhfStage&&desired.get(vhfStage.part.id)!==vhfStage.part)clearVhfStage();
    const queue=[...desired.values()].filter(p=>resident.get(p.id)?.lodLevel!==level(p)&&!vhfFailed.has(key(p)));
    queue.sort((a,b)=>Number(resident.has(a.id))-Number(resident.has(b.id))||Number(b.id===sourceView.selected)-Number(a.id===sourceView.selected));
    if(vhfStage){const p=vhfStage.part,i=queue.indexOf(p);if(i>=0){queue.splice(i,1);queue.unshift(p);}}
    let uploads=0;
    for(const p of queue){
     const chunked=axial&&!legacy;
     if(uploads>=1||(chunked&&vhfUploadGate)){pending++;continue;}
     try{
      let m;
      if(chunked){vhfUploadGate=true;uploads++;if(!p.packed&&!vhfStage)p.packed=V.packVertices(p.positions,p.indices);m=uploadVhfChunk(p);if(!m){pending++;continue;}}
      else{const t=performance.now();m=sourceMesh(p);vhfUploadMs+=performance.now()-t;uploads++;}
      const old=resident.get(p.id);if(old){vhfMeshes=vhfMeshes.filter(x=>x!==old);disposeMesh(old);}
      vhfUploads++;vhfMeshes.push(m);resident.set(p.id,m);
     }catch(e){clearVhfStage();vhfFailed.add(key(p));console.warn('BODY / LIVE GPU residency:',key(p),e.message);}
    }
    // Re-arm even after the final chunk: subsequent streamed assets must never inherit a closed gate.
    if((pending||vhfUploadGate)&&!vhfCacheFrame){const generation=vhfGeneration;vhfCacheFrame=requestAnimationFrame(()=>{vhfCacheFrame=0;vhfUploadGate=false;if(generation===vhfGeneration&&!document.hidden)window.dispatchEvent(new Event('body:vhf-residency-frame'));});}
   }
   if(sourceView.marrowBoard&&window.BodyMarrowRide){
    // Exact index partitions share the resident original vertex/normal buffer.
    // No simplification, topology change, or source-face deletion.
    for(const p of parts){if(!wanted.has(p.id))continue;const original=resident.get(p.id);if(!original)continue;let q=marrowDisplay.get(p.id);
     if(q&&q.original!==original){gl.deleteBuffer(q.mesh.indexBuffer);marrowDisplay.delete(p.id);q=null;}
     if(!q&&original.lodLevel==='exact'&&original.count===p.indices.length&&p.indices.length/3>18000){let indexBuffer=null;try{const exact=window.BodyMarrowRide.exactChunks(p,.10),packed=new p.indices.constructor(p.indices.length),chunks=[];let start=0;for(const c of exact){packed.set(c.indices,start);chunks.push({count:c.indices.length,offset:start*packed.BYTES_PER_ELEMENT,min:c.min,max:c.max,bufferBytes:c.indices.byteLength});start+=c.indices.length;}if(start!==p.indices.length)throw Error('MARROW exact coverage');indexBuffer=gl.createBuffer();if(!indexBuffer)throw Error('MARROW index allocation');gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed,gl.STATIC_DRAW);q={original,chunks,mesh:{...original,indexBuffer,indexType:packed.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}};marrowDisplay.set(p.id,q);}catch(e){if(indexBuffer)gl.deleteBuffer(indexBuffer);console.warn('MARROW exact partition fallback',e.message);q=null;}}
     if(q){const visible=q.chunks.filter(m=>V.inView(m,cam));if(visible.length)draw(q.mesh,1,1,true,visible);}else draw(original,1,1,true);drawn.add(p.id);
    }
   }else{if(marrowDisplay.size)clearMarrowDisplay();for(const m of vhfMeshes){if(!wanted.has(m.id)||!V.visible(m,sourceView)||!V.inView(sourceView.playground?.bounds(m)||m,cam))continue;m.lastUse=now;draw(m,1,1,true);drawn.add(m.id);}}

   if(sourceView.marrowBoard){
    ensureMarrowMesh(sourceView.marrowBoard);
    for(const m of marrowMesh)draw(m,window.BodyMarrowBoard.intensity(m.id,sourceView.marrowBoard),1,true);
   }else if(marrowMesh){clearMarrowMesh();}
   // Monolayer: opaque anatomy + VECTOR first, nearest eligible foreground depth second,
   // then blend precisely that layer over the opaque scene. Never blend all skull layers.
   if(ghost&&ghostDraws.length){const started=performance.now(),before=submittedTriangles;try{
    ghostPass=2;gl.uniform1f(uni('uGhostPass'),2);if(context){const w=sightline.window,x=Math.max(0,Math.floor((w[0]-w[2])*canvas.width)-1),y=Math.max(0,Math.floor((w[1]-w[3])*canvas.height)-1),r=Math.min(canvas.width,Math.ceil((w[0]+w[2])*canvas.width)+1),t=Math.min(canvas.height,Math.ceil((w[1]+w[3])*canvas.height)+1);gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,Math.max(0,r-x),Math.max(0,t-y));}const depthStart=performance.now();gl.colorMask(false,false,false,false);gl.depthMask(true);gl.disable(gl.BLEND);
    for(const q of ghostDraws)draw(q.item,q.dim,q.alpha,q.unposed,q.ranges);
    ghostDepthCpuMs=performance.now()-depthStart;const blendStart=performance.now();gl.colorMask(true,true,true,true);gl.depthMask(false);gl.depthFunc(gl.EQUAL);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const q of ghostDraws)draw(q.item,q.dim,q.alpha,q.unposed,q.ranges);ghostBlendCpuMs=performance.now()-blendStart;
   }finally{if(context)gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(uni('uGhostPass'),0);gl.uniform1f(uni('uTerrainReveal'),0);}ghostTriangles=submittedTriangles-before;ghostCpuMs=performance.now()-started;}
   sourceView.renderedIds=bounded||sourceView.playground?drawn:null;
   if(drawn.size&&vhfFirstDrawMs===null)vhfFirstDrawMs=performance.now()-(parts.sourceInfo?.streamStartedAt??now);
   const bytes=vhfMeshes.reduce((n,m)=>n+m.bufferBytes,0);
   const lodCounts={overview:0,regional:0,exact:0};for(const m of vhfMeshes)lodCounts[m.lodLevel||'exact']++;
   frameStats={drawCalls,submittedTriangles,terrainSightline:sightline?{strength:sightline.strength,window:sightline.window,protectedRadius:context?sightline.reserve:.075,depthThreshold:.035,method:ghost?'nearest-layer smooth anatomical alpha':'depth-gated screen-door transparency',ghostTriangles,ghostCpuMs,ghostDepthCpuMs,ghostBlendCpuMs,ghostCulledChunks,...sightline.diagnostics}:null,backingWidth:canvas.width,backingHeight:canvas.height,vehicleAsset:marrowVectorParts?'vector':'bone-acid',vehicleMaterialQuality:board?.vehicle?.quality||'original',vectorTextureBytes,marrowAssetError,marrowVehicleDrawCalls:marrowMesh?.length||0,marrowVehicleTriangles:marrowMesh?.reduce((n,m)=>n+m.count/3,0)||0,marrowDisplayTriangles:[...marrowDisplay.values()].reduce((n,q)=>n+q.chunks.reduce((a,m)=>a+m.count/3,0),0),marrowDisplayBytes:[...marrowDisplay.values()].reduce((n,q)=>n+q.chunks.reduce((a,m)=>a+m.bufferBytes,0),0),drawnSourceIds:[...drawn],residentSourceIds:vhfMeshes.map(m=>m.id),...(axial?{firstDrawMs:vhfFirstDrawMs,uploadChunks:vhfChunkCount,maxUploadChunkCpuMs:vhfMaxChunkMs,stagedGpuBufferBytes:vhfStage?.mesh.bufferBytes||0,preparedCpuBytes:parts.reduce((n,p)=>n+(p.packed?.byteLength||0)+(p.lods||[]).reduce((a,l)=>a+(l.packed?.byteLength||0),0),0),lodCounts,gpuFailedIds:[...vhfFailed]}:{}),eligibleStructures,eligibleTriangles,culledStructures,culledTriangles,residentStructures:vhfMeshes.length,residentTriangles:vhfMeshes.reduce((n,m)=>n+m.count/3,0),estimatedSourceGpuBufferBytes:bytes,residency:bounded?{targetBytes:32*1024*1024,overTarget:bytes>32*1024*1024,pending,failed:vhfFailed.size,evictions:vhfEvictions,uploads:vhfUploads,uploadCpuMs:vhfUploadMs}:null};
   return size;
  }
  const region=detail.has(selected)?selected:null;
  const from=transitionFrom&&transitionFrom!==region&&detail.has(transitionFrom)?transitionFrom:null;
  const r=clamp(Number(reveal)||0,0,1);
  const replaced=region?new Set(window.BodyExtendedRegions?.has(region)?detail.get(region).map(m=>m.id):Object.values(region==='shoulder'?SHOULDER_HIDDEN:region==='hip'?HIP_HIDDEN:KNEE_HIDDEN)):new Set();
  const showFocus=region&&r>.001;
  // Context is only an orientation cue; do not paint an entire second knee
  // over the selected right knee or occlude its sourced surfaces.
  for(const item of buffers){
   let opacity=1;
   if(region){
    if(from)opacity=0;
    else if(replaced.has(item.id))opacity=1-r;
    else if((region==='hip'&&item.id==='left-hip-bone')||(region==='shoulder'&&item.id==='left-scapula'))opacity=1-r*.90;
    else opacity=1-r;
   }else if(selected){
    const group=['hip','knee','nerve'].includes(selected)?'lower':selected==='shoulder'?'upper':null;
    opacity=1;const dim=item.group===group?1:1-.7*r;
    if(mode==='evidence')draw(item,item.group==='lower'?.95:.37,1);
    else draw(item,dim,1);
    continue;
   }
   if(opacity<.015)continue;
   if(!region&&(overviewSystem==='muscles'||overviewSystem==='connective'))opacity*=.08;
   gl.depthMask(opacity>.98);
   draw(item,1,opacity);
  }
  gl.depthMask(true);
  // V8 home LOD and full-resolution labs use the same atlas coordinates.
  // The 34 new bones/73 muscles crossfade rather than abruptly unmount.
  if(overviewData){
   const ctxOpacity=from?0:region?1-r:1;
   const boneOpacity=(overviewSystem==='muscles'||overviewSystem==='connective')?.08:1;
   for(const part of overviewBones){
    const a=ctxOpacity*boneOpacity;if(a<.015)continue;
    gl.depthMask(a>.98);draw(part,1,a);
   }
   gl.depthMask(false);
   const muscleOpacity=(overviewSystem==='bones'||overviewSystem==='connective')?0:overviewSystem==='combined'?.42:.88;
   for(const part of overviewMuscles){
    const a=ctxOpacity*muscleOpacity;
    if(a>.015)draw(part,1,a);
   }
   gl.depthMask(true);
  }
  if(expansionData){
   const ctx=from?0:region?1-r:1;
   const boneAlpha=(overviewSystem==='muscles'||overviewSystem==='connective')?.08:1;
   for(const m of expansionBones){const a=ctx*boneAlpha;if(a>.02){gl.depthMask(a>.98);draw(m,1,a);}}
   gl.depthMask(false);
   const muscleAlpha=overviewSystem==='muscles'?.82:overviewSystem==='combined'?.30:0;
   for(const m of expansionMuscles){const a=ctx*muscleAlpha;if(a>.02)draw(m,1,a);}
   const connectiveAlpha=overviewSystem==='connective'?.93:0;
   for(const m of expansionConnective){const a=ctx*connectiveAlpha;if(a>.02)draw(m,1,a);}
   gl.depthMask(true);
  }
  if(facialOverview){
   const ctx=from?0:region?1-r:1;
   const alpha=ctx*(overviewSystem==='muscles'?.86:overviewSystem==='combined'?.38:0);
   if(alpha>.015){gl.depthMask(false);draw(facialOverview,1,alpha,true);gl.depthMask(true);}
  }
  if(osteologyData){
   const ctx=from?0:region?1-r:1;
   const alpha=ctx*((overviewSystem==='muscles'||overviewSystem==='connective')?.10:1);
   for(const mesh of osteologyOverview){
    if(alpha>.015){gl.depthMask(alpha>.98);draw(mesh,1,alpha);}
   }
   gl.depthMask(true);
  }
  // Mobile-only direct transfer: the departing source lab fades as the new
  // source lab appears in the SAME camera space, with no full-body detour.
  if(from&&r<.999){
   const fade=1-r;
   const outgoing=detail.get(from)||[];
   gl.depthMask(false);
   for(const mesh of outgoing){
    const alpha=fade*(mesh.tissue?.42:1);
    if(alpha>.015)draw(mesh,1,alpha,true);
   }
   gl.depthMask(true);
  }
  if(showFocus){
   const meshes=detail.get(region);
   const bones=meshes.filter(p=>!p.tissue);
   // Meaningful knee depth states: isolate actual sourced components. Menisci
   // and ligaments are NOT silently fabricated just because a slider moved.
   const chosen=region==='knee'?(layer===1?new Set(['femur']):layer===2?new Set(['tibia','fibula']):layer===3?new Set(['patella']):null):null;
   for(const bone of [...bones,...(expansionDetail.get(region)||[]),...(osteologyDetail.get(region)||[])]){
    let a=tissueFocus?r*.15:r;
     if(region==='knee'&&connectiveState.enabled)a*=connectiveState.visible.bones?.27:0;
    if(region==='knee'&&chosen&&!chosen.has(bone.id))a*=.12;
    if(osteologyFocus&&((region==='skull'&&osteologyFocus.endsWith('-ear'))||(region==='hip'&&osteologyFocus==='coccyx'))){
     if(bone.sourceOsteology){
      const wanted=osteologyFocus==='coccyx'?bone.id==='z-v11-coccyx':bone.id.startsWith('z-v11-'+osteologyFocus.slice(0,osteologyFocus.indexOf('-')));
      a*=wanted?1:.025;
     }else if(region==='skull'&&bone.id===(osteologyFocus.startsWith('left')?'left-temporal-bone':'right-temporal-bone'))a*=.08;
     else a*=.015;
    }
    if(!bone.sourceOsteology&&window.BodyExtendedRegions?.has(region)&&(layer===4||!window.BodyExtendedRegions.layers(region,bone.id,layer)))a*=layer===4?.14:.10;
    if(a<.02)continue;
    gl.depthMask(a>.98);
    draw(bone,(highlight&&highlight!==bone.id)?0.52:1,a);
   }
   gl.depthMask(true);
   // Source BodyParts3D 3.0 facial muscles remain reference-static.
   if(region==='skull'&&facialDetail.length){
    const alpha=osteologyFocus&&osteologyFocus.endsWith('-ear')?0:r*(layer===4?.91:layer===0?.085:.12);
    if(alpha>.015){
     gl.depthMask(false);
     for(const mesh of facialDetail)draw(mesh,highlight&&highlight!==mesh.id?.55:1,alpha,true);
     gl.depthMask(true);
    }
   }
   if((region==='hip'||region==='shoulder'||region==='knee')&&r>0&&layer<3 || window.BodyExtendedRegions?.has(region)&&r>0&&(layer===0||layer===4)){
    const levels=window.BodyExtendedRegions?.has(region)?null:(region==='shoulder'?SHOULDER_LAYERS:region==='knee'?KNEE_MUSCLE_LAYERS:DEPTH_HIP)[clamp(Number(layer)||0,0,3)]||{};
    gl.depthMask(false);
    for(const mesh of meshes.filter(p=>p.tissue)){
     const a=(tissueFocus?.94:levels?levels[mesh.id]||0:layer===4?.93:region==='skull'?.09:.46)*r*(region==='knee'&&connectiveState.enabled?(connectiveState.visible.muscles?.35:0):1);
     if(a>.002)draw(mesh,(highlight&&highlight!==mesh.id)?0.48:1,a);
    }
    gl.depthMask(true);
   }
   if(region==='knee'&&connectiveState.enabled){
    gl.depthMask(false);
    for(const mesh of connectiveDetail.get('knee')||[]){
     if(!connectiveState.visible[mesh.connectiveKind])continue;
     const isolated=connectiveState.isolated;
     const a=(isolated&&isolated!==mesh.id?.065:.92)*r;
     if(a>.01)draw(mesh,highlight&&highlight!==mesh.id?.58:1,a,true);
    }
    gl.depthMask(true);
   }
  }
  frameStats={drawCalls,submittedTriangles};return size;
 }
 function touchDetail(region){
  if(!detail.has(region))return false;
  const meshes=detail.get(region),data=detailData.get(region);
  detail.delete(region);detailData.delete(region);
  detail.set(region,meshes);detailData.set(region,data);
  return true;
 }
 // 2-D picking maths shared by the exact pick and the touch tolerance search (CSS pixels).
 function triContains(a,b,c,x,y){
  const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
  if(Math.abs(den)<1e-8)return false;
  const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den;
  const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den;
  return u>=-.0001&&v>=-.0001&&u+v<=1.0001;
 }
 function nearestOnSegment(ax,ay,bx,by,x,y){
  const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
  const t=l<1e-12?0:Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l));
  const px=ax+dx*t,py=ay+dy*t;
  return {x:px,y:py,d:Math.hypot(x-px,y-py)};
 }
 // Interpolated depth (larger z = closer to the viewer, as in the exact pick) at a point on/near a triangle.
 function triDepth(a,b,c,x,y){
  const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
  if(Math.abs(den)<1e-8)return (a.z+b.z+c.z)/3;
  const u=Math.max(0,Math.min(1,((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den));
  const v=Math.max(0,Math.min(1-u,((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den));
  return u*a.z+v*b.z+(1-u-v)*c.z;
 }
 // Every mesh that exact picking considers (layer, filter, isolation and visibility rules), already projected.
 function pickSet(camera,region,layer,flex,secondary){
  if(!detail.has(region))return null;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return null;
  const core=window.BodySpatialCore;if(!core)return null;
  const pieces=[...(region==='knee'&&connectiveState.enabled?(connectiveDetail.get('knee')||[]).filter(p=>connectiveState.visible[p.connectiveKind]&&(!connectiveState.isolated||connectiveState.isolated===p.id)):[]),...detail.get(region),...(expansionDetail.get(region)||[]),...(osteologyDetail.get(region)||[]),...(region==='skull'?facialDetail:[])],pivot=region==='hip'?[-.057*5,(.895-.9)*5,-.045*5]:region==='shoulder'?shoulderPivot:[-.09092915*5,(.4491462+.08/7.5-.9)*5,-.01654605*5];
  const moveIds=region==='hip'?new Set(['femur']):region==='shoulder'?new Set(['humerus']):new Set(['tibia','fibula','patella']);
  const chosen=region==='knee'?(layer===1?new Set(['femur']):layer===2?new Set(['tibia','fibula']):layer===3?new Set(['patella']):null):null;
  const hipLayers=(region==='shoulder'?SHOULDER_LAYERS:region==='knee'?KNEE_MUSCLE_LAYERS:DEPTH_HIP)[clamp(Number(layer)||0,0,3)]||{};
  const angle=Number(flex)*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle);
  const M=window.BodyRegionMotion;
  const shoulderPose=region==='shoulder'&&shoulderGraph?M.poseLegacy('shoulder',shoulderGraph.pose(flex),secondary):null;
  const lowerPose=(region==='hip'||region==='knee')?M.poseLegacy(region,window.BodyLowerLimbRig.pose(region,flex),secondary):null;
  const extendedPose=window.BodyExtendedRegions?.has(region)&&detailData.has(region)
   ?M.poseExtended(region,detailData.get(region),flex,secondary):null;
  const jointPose=shoulderPose||lowerPose||extendedPose;
  const projection={...camera,width,height};
  const out=[];
  for(const mesh of pieces){
   if(!allowed(mesh)||(connectiveIsolated&&!connectiveIsolated.has(mesh.id)))continue;
   if(mesh.connective){if(!connectiveState.enabled||!connectiveState.visible[mesh.connectiveKind])continue;}
   else if(mesh.tissue){
    if(extendedPose){if(layer!==0&&layer!==4)continue;}
    else if(!['hip','shoulder','knee'].includes(region)||layer>=3||!(hipLayers[mesh.id]>.15))continue;
   }else if(chosen&&!chosen.has(mesh.id))continue;
   else if(!mesh.sourceOsteology&&extendedPose&&(layer===4||!window.BodyExtendedRegions.layers(region,mesh.id,layer)))continue;
   const mapped=mesh.verts.map((v,index)=>{
    let p={x:v[0],y:v[1],z:v[2]};
    if(jointPose){
      const kin=shoulderPose?window.BodyShoulderKinematics:extendedPose?window.BodyExtendedRegions:window.BodyLowerLimbRig;
      const root=jointPose.matrices[mesh.rig?.fixedId||mesh.motionAnchor||mesh.id]||kin.identity();
      const insert=mesh.rig?jointPose.matrices[mesh.rig.targetId||'humerus']||kin.identity():root;
      // Rig deformation returns XYZ arrays; the shared projector requires
      // named coordinates. Passing the array directly produced NaNs and made
      // ALL knee/hip/shoulder structure taps silently miss across browsers.
      const moved=kin.deformPoint(v,root,insert,mesh.skinWeights?.[index]||0);
      return core.project({x:moved[0],y:moved[1],z:moved[2]},projection);
    }
    if(moveIds.has(mesh.id)&&Math.abs(angle)>.0001){
     const dy=p.y-pivot[1],dz=p.z-pivot[2];
     p=region==='shoulder'?{x:pivot[0]+(p.x-pivot[0])*ca+dy*sa,y:pivot[1]-(p.x-pivot[0])*sa+dy*ca,z:p.z}:{x:p.x,y:pivot[1]+dy*ca-dz*sa,z:pivot[2]+dy*sa+dz*ca};
    }
    return core.project(p,projection);
   });
   out.push({mesh,mapped});
  }
  return out;
 }
 function hitTest(camera,region,layer,flex,x,y,secondary=0){
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const set=pickSet(camera,region,layer,flex,secondary);if(!set)return null;
  let nearest=null,front=-Infinity;
  const within=(a,b,c)=>triContains(a,b,c,x,y);
  for(const {mesh,mapped} of set){
   for(const face of mesh.faces){
    const a=mapped[face[0]],b=mapped[face[1]],c=mapped[face[2]];
    if(!a||!b||!c||!within(a,b,c))continue;
    const d=(a.z+b.z+c.z)/3;
    if(d>front){front=d;nearest={id:mesh.id,name:mesh.name,fma:mesh.fma,tissue:mesh.tissue,region};}
   }
  }
  return nearest;
 }
 // Touch tolerance search. Read-only: reports every pickable structure whose PROJECTED geometry lies within
 // `radius` CSS px of the point, with its CSS-pixel distance, the depth at its nearest visible point and the
 // structure (if any) that hides that point. Distances are screen-space, never 3-D. The caller decides policy.
 function touchCandidates(camera,region,layer,flex,x,y,secondary=0,radius=24){
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const set=pickSet(camera,region,layer,flex,secondary);if(!set)return null;
  const R=Math.max(0,Number(radius)||0),found=[];
  for(const {mesh,mapped} of set){
   let best=null;
   for(const face of mesh.faces){
    const a=mapped[face[0]],b=mapped[face[1]],c=mapped[face[2]];
    if(!a||!b||!c)continue;
    if(x<Math.min(a.x,b.x,c.x)-R||x>Math.max(a.x,b.x,c.x)+R||y<Math.min(a.y,b.y,c.y)-R||y>Math.max(a.y,b.y,c.y)+R)continue;
    let d,qx=x,qy=y;
    if(triContains(a,b,c,x,y))d=0;
    else{
     const e=[nearestOnSegment(a.x,a.y,b.x,b.y,x,y),nearestOnSegment(b.x,b.y,c.x,c.y,x,y),nearestOnSegment(c.x,c.y,a.x,a.y,x,y)].sort((m,n)=>m.d-n.d)[0];
     d=e.d;qx=e.x;qy=e.y;
    }
    if(d>R)continue;
    if(!best||d<best.d-1e-9)best={d,qx,qy,a,b,c};
   }
   if(!best)continue;
   // Occlusion: is the nearest point of this structure hidden by a nearer surface of another structure?
   const depth=triDepth(best.a,best.b,best.c,best.qx,best.qy);
   let occludedBy=null,top=depth+.002;
   for(const other of set){
    if(other.mesh===mesh||(other.mesh.id===mesh.id))continue;
    for(const face of other.mesh.faces){
     const a=other.mapped[face[0]],b=other.mapped[face[1]],c=other.mapped[face[2]];
     if(!a||!b||!c||!triContains(a,b,c,best.qx,best.qy))continue;
     const z=triDepth(a,b,c,best.qx,best.qy);
     if(z>top){top=z;occludedBy=other.mesh.id;}
    }
   }
   // On-screen footprint of the whole structure (CSS px). Used to decide whether it is a small touch target.
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(const p of mapped){if(!p)continue;if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}
   found.push({id:mesh.id,name:mesh.name,fma:mesh.fma,tissue:mesh.tissue,region,connective:!!mesh.connective,
    distance:best.d,depth,occludedBy,nearest:{x:best.qx,y:best.qy},footprint:{x:x0,y:y0,w:Math.max(0,x1-x0),h:Math.max(0,y1-y0)}});
  }
  return found.sort((m,n)=>m.distance-n.distance||n.depth-m.depth);
 }
 function shoulderDiagnostics(flex=0){
  if(!shoulderGraph||!detail.has('shoulder'))return null;
  const pose=shoulderGraph.pose(flex),kin=window.BodyShoulderKinematics;
  const attachments={};
  for(const mesh of detail.get('shoulder')){
   if(!mesh.rig)continue;
   attachments[mesh.id]={
    origin:kin.transform(pose.matrices[mesh.rig.fixedId],mesh.rig.origin),
    insertion:kin.transform(pose.matrices.humerus,mesh.rig.insertion),
    inferred:true
   };
  }
  return {markers:pose.markers,rest:pose.rest,degrees:pose.degrees,
   elevation:pose.elevation,attachments,validated:false};
 }
 function getStructure(region,id){
  if(typeof id!=='string'||id.length>150)return null;
  const parts=[...(detail.get(region)||[]),...(connectiveDetail.get(region)||[]),...(expansionDetail.get(region)||[]),...(osteologyDetail.get(region)||[])];
  const part=parts.find(p=>p.id===id);
  return part?{id:part.id,name:part.name,fma:part.fma,tissue:part.tissue,region,illustrative:part.illustrative===true,connectiveKind:part.connectiveKind||null}:null;
 }
 function viewBounds(region){
  const key=detail.has(region)?region:'__body__';
  if(boundsCache.has(key))return boundsCache.get(key);
  const items=key==='__body__'?[...buffers,...overviewBones,...expansionBones,...osteologyOverview]:detail.get(region);
  if(!items?.length)return null;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const part of items){
   for(const p of part.verts||[]){
    for(let i=0;i<3;i++){if(p[i]<lo[i])lo[i]=p[i];if(p[i]>hi[i])hi[i]=p[i];}
   }
  }
  if(lo.some(v=>!Number.isFinite(v))||hi.some(v=>!Number.isFinite(v)))return null;
  const center={x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2};
  const radius=Math.max(.2,Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2);
  const bounds={center,radius,min:lo,max:hi};boundsCache.set(key,bounds);return bounds;
 }
 function restore(){
  if(destroyed||rebuilding||!model||gl?.isContextLost?.())return false;
  rebuilding=true;
  try{
   status='loading';
   return load(model);
  }catch(err){
   status='fallback';onContextLost('Unable to restore the verified anatomy scene: '+err.message);
   return false;
  }finally{rebuilding=false;}
 }
 function dispose(){destroyed=true;status='disposed';cleanup();model=null;overviewData=null;expansionData=null;facialData=null;osteologyData=null;shoulderGraph=null;detailData.clear();}
 return Object.freeze({load,loadOverview,loadExpansion,loadFacial,loadOsteology,setOsteologyFocus,setOverviewSystem,getOverviewSystem:()=>overviewSystem,registry:()=>registry,loadDetail,loadConnectiveIllustrations,setConnectiveState,touchDetail,hasDetail:region=>detail.has(region),render,loadVHF,retryVHF:()=>{vhfFailed.clear();},setVisualMode,setOpticalDensity,frameStats:()=>({...frameStats}),hitTest,touchCandidates,shoulderDiagnostics,resize,getStatus:()=>status,getViewBounds:viewBounds,getStructure,getStructureBounds,setConnectiveFilter,restore,dispose,stats:()=>({connectiveGhosted:connectiveGhost,connectiveContextLandmarks:[...(connectiveLandmarks||[])],connectiveIsolatedIds:[...(connectiveIsolated||[])],connectiveMeshes:[...connectiveDetail.values()].reduce((n,p)=>n+p.length,0),connectiveEnabled:connectiveState.enabled,partCount:buffers.length,overviewBones:overviewBones.length,overviewMuscles:overviewMuscles.length,expansionBones:expansionData?Object.keys(expansionData.bones).length:0,expansionMuscles:expansionData?Object.keys(expansionData.muscles).length:0,expansionConnective:expansionData?Object.keys(expansionData.connective).length:0,facialMuscles:facialData?Object.keys(facialData.parts).length:0,facialDetailMeshes:facialDetail.length,osteologyBones:osteologyData?Object.keys(osteologyData.bones).length:0,osteologyFocus,overviewSystem,registry:registry.stats(),triangles:[...buffers,...overviewBones,...overviewMuscles].reduce((n,b)=>n+b.count/3,0),webgl:status==='ready',detailRegions:[...detail.keys()],detailMeshes:[...detail.values()].reduce((n,items)=>n+items.length,0),riggedShoulderMuscles:(detail.get('shoulder')||[]).filter(p=>p.skinWeights).length,riggedHipMuscles:(detail.get('hip')||[]).filter(p=>p.skinWeights).length,riggedKneeMuscles:(detail.get('knee')||[]).filter(p=>p.skinWeights).length,coordinatedShoulder:!!shoulderGraph,expandedRegions:[...detail.keys()].filter(id=>window.BodyExtendedRegions?.has(id)),expandedMeshes:[...detail.entries()].filter(([id])=>window.BodyExtendedRegions?.has(id)).reduce((n,[,meshes])=>n+meshes.filter(x=>!x.tissue).length,0),expandedMuscles:[...detail.entries()].filter(([id])=>window.BodyExtendedRegions?.has(id)).reduce((n,[,meshes])=>n+meshes.filter(x=>x.tissue).length,0)})});
}
window.BodyAtlasRenderer=Object.freeze({create});
})();