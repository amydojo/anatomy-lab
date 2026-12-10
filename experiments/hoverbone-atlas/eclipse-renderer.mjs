import {createTypePlane} from './cinematic-type.mjs';
import {createWorldType} from './world-type.mjs';
// HOVER BONE / ATLAS — WebGL2 presentation.
// AFTERBURN's renderer (REINCARNATION's projection, bone shading, VECTOR and AFTERBURN
// material paths) extended for ATLAS: anatomy drawn through the territory's scale matrix
// (visible, translucent or hidden), persistent trail chunks, an AFTERBURN ghost material
// (mode 5) and pixel capture for artwork. The same camera projection serves the ride and
// the IMPRINT viewer.
// Nothing here writes to the plant or the rider.

// CHROMATIC 003: environment-only swatches; instrument and energy materials remain unchanged.
export const COLORWAYS = Object.freeze([
  {id:'original',name:'ORIGINAL',colors:['#DCC7A8','#0E0F12','#B9A78F']},
  {id:'ceremonial',name:'CEREMONIAL',colors:['#D0C5B2','#615140','#C8877F']},
  {id:'parchment',name:'PARCHMENT',colors:['#D7C0A3','#615140','#D0C5B2']},
  {id:'celadon',name:'CELADON',colors:['#A7B4A7','#7D7767','#BCC3B3']},
  {id:'lilac',name:'LILAC',colors:['#C4AFB0','#7D7767','#D0C5B2']},
  {id:'terracotta',name:'TERRACOTTA',colors:['#CB9371','#615140','#D19A8D']},
  {id:'vermilion',name:'VERMILION',colors:['#B14C35','#0F0B06','#DC402C']},
  {id:'sage',name:'SAGE',colors:['#BBB38F','#7D7767','#BCC3B3']},
  {id:'ink',name:'INK',colors:['#7D7767','#0F0B06','#9F8C75']}
].map(p=>Object.freeze({...p,colors:Object.freeze(p.colors)})));
let colorway=COLORWAYS[0];
try { const q=new URLSearchParams(globalThis.location?.search??'').get('chroma'); colorway=COLORWAYS.find(p=>p.id===q)||COLORWAYS.find(p=>p.id===localStorage.getItem('hoverbone.chromatic003'))||COLORWAYS[0]; } catch {}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export const getColorway=()=>colorway.id;
export function setColorway(id,persist=true){const p=COLORWAYS.find(p=>p.id===id);if(!p)return false;colorway=p;try{if(persist)localStorage.setItem('hoverbone.chromatic003',id)}catch{}return true;}
// CHROMATIC 004 / board editions. Separate state and storage from the world palette.
// Ordered by the named AFTERBURN material roles, never geometry indices.
const boardRoles=['Petrol','Obsidian','Titanium','Ignition','Orchid','Dark machined alloy','Tread'];
export const BOARD_COLORWAYS=Object.freeze([
  ['afterburn','AFTERBURN',['#1C486A','#292D34','#C7CBD3','#F9731C','#F11F89','#414955','#171C22']],
  ['ceremonial','CEREMONIAL',['#A7B4A7','#0F0B06','#C8AB87','#DC402C','#C8877F','#615140','#0F0B06']],
  ['celadon','CELADON',['#A7B4A7','#615140','#D0C5B2','#DC402C','#BCC3B3','#7D7767','#0F0B06']],
  ['lilac','LILAC',['#C4AFB0','#0F0B06','#D0C5B2','#DC402C','#E191A1','#7D7767','#0F0B06']],
  ['vermilion','VERMILION',['#DC402C','#0F0B06','#D5A35D','#D7C0A3','#B14C35','#615140','#0F0B06']],
  ['ivory','IVORY',['#D0C5B2','#615140','#D7C0A3','#DC402C','#A7B4A7','#9F8C75','#0F0B06']],
  ['terracotta','TERRACOTTA',['#CB9371','#0F0B06','#C8AB87','#DC402C','#D19A8D','#615140','#0F0B06']],
  ['ink','INK',['#0F0B06','#615140','#7D7767','#DC402C','#C78C42','#0F0B06','#0F0B06']],
  ['ochre','OCHRE',['#C78C42','#0F0B06','#D7C0A3','#DC402C','#BBB38F','#615140','#0F0B06']],
  ['sage','SAGE',['#BBB38F','#615140','#BCC3B3','#DC402C','#D7C0A3','#7D7767','#0F0B06']]
].map(([id,name,colors])=>Object.freeze({id,name,colors:Object.freeze(colors)})));
const boardLinear=hex=>rgb(hex).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
const boardMaps=Object.fromEntries(BOARD_COLORWAYS.map(p=>[p.id,Object.fromEntries(boardRoles.map((role,i)=>[role,boardLinear(p.colors[i])]))]));
let boardEdition=BOARD_COLORWAYS[0];
try{const q=new URLSearchParams(globalThis.location?.search??'').get('board');boardEdition=BOARD_COLORWAYS.find(p=>p.id===q)||BOARD_COLORWAYS.find(p=>p.id===localStorage.getItem('hoverbone.board004'))||BOARD_COLORWAYS[0];}catch{}
export const getBoardColorway=()=>boardEdition.id;
export function setBoardColorway(id,persist=true){const p=BOARD_COLORWAYS.find(p=>p.id===id);if(!p)return false;boardEdition=p;try{if(persist)localStorage.setItem('hoverbone.board004',id)}catch{}return true;}
export function boardMaterialColor(material){return boardEdition.id==='afterburn'?material.color:(boardMaps[boardEdition.id][material.name]||material.color);}
// The signature pairing is independent of the optional board override.
// Curated as compositions, not matching paint chips: field, structure, counterpoint, accent.
// All previous board finishes are preserved byte-for-byte.
export const SIGNATURE_BOARDS=Object.freeze({original:'afterburn',ceremonial:'ceremonial',parchment:'ink',celadon:'terracotta',lilac:'ochre',terracotta:'celadon',vermilion:'ivory',sage:'lilac',ink:'vermilion'});
export const SIGNATURE_NOTES=Object.freeze({
 original:'Petrol and ignition against warm bone.',
 ceremonial:'Ivory architecture, celadon enamel, vermilion seal.',
 parchment:'Warm paper and black lacquer, with small gold details.',
 celadon:'Cool mineral planes, warm terracotta enamel.',
 lilac:'Powdered mauve against antique ochre and dark metal.',
 terracotta:'Warm clay and coral, balanced by cool celadon.',
 vermilion:'Oxide-red terrain, ivory enamel and restrained red hardware.',
 sage:'Muted olive mineral field, lilac enamel and ink structure.',
 ink:'Quiet charcoal mineral field, vermilion lacquer and gold.'
});
export function selectWorldSignature(id){if(!SIGNATURE_BOARDS[id]||!setColorway(id))return false;return setBoardColorway(SIGNATURE_BOARDS[id]);}
// TRAIL STYLE 001: presentation only; all presets retain original dual pigments.
export const TRAIL_STYLES=Object.freeze([
 {id:'classic',name:'CLASSIC',note:'Original persistent ribbon',mode:0,width:1,taper:0,alpha:1,life:0},
 {id:'glass',name:'GLASS',note:'Translucent, edge-lit, polished ribbon',mode:1,width:1.7,taper:.7,alpha:.75,life:0},
 {id:'dither',name:'DITHER',note:'Spatially stippled pigment',mode:2,width:2.0,taper:.45,alpha:1.4,life:0},
 {id:'ink',name:'INK',note:'Dense pigment, soft edges, tapered tip',mode:3,width:1.35,taper:1.2,alpha:1.7,life:0},
 {id:'ghost',name:'GHOST',note:'Pale, luminous, gradually fading',mode:4,width:1.9,taper:.8,alpha:.8,life:12}
].map(Object.freeze));
let trailEdition=TRAIL_STYLES[0];
try{const q=new URLSearchParams(globalThis.location?.search??'').get('trail');trailEdition=TRAIL_STYLES.find(p=>p.id===q)||TRAIL_STYLES.find(p=>p.id===localStorage.getItem('hoverbone.trail001'))||TRAIL_STYLES[0];}catch{}
export const getTrailStyle=()=>trailEdition.id;
export function setTrailStyle(id){const p=TRAIL_STYLES.find(p=>p.id===id);if(!p)return false;trailEdition=p;try{localStorage.setItem('hoverbone.trail001',id)}catch{}return true;}

// TRAIL 002 / EXPRESSION: independent geometry/temporal treatment, not recorded motion.
export const TRAIL_EXPRESSIONS=Object.freeze([
 {id:'original',name:'ORIGINAL',mode:0,note:'Unmodified ribbon morphology'},
 {id:'gesture',name:'GESTURE',mode:1,note:'Contact velocity becomes stroke pressure'},
 {id:'filament',name:'FILAMENT',mode:2,note:'Five fine strands of each contact path'},
 {id:'echo',name:'ECHO',mode:3,note:'Delayed, elevated impressions of the same path'}
].map(Object.freeze));
let trailExpression=TRAIL_EXPRESSIONS[0];
try{const q=new URLSearchParams(globalThis.location?.search??'').get('expression');trailExpression=TRAIL_EXPRESSIONS.find(p=>p.id===q)||TRAIL_EXPRESSIONS.find(p=>p.id===localStorage.getItem('hoverbone.expression002'))||TRAIL_EXPRESSIONS[0];}catch{}
export const getTrailExpression=()=>trailExpression.id;
export function setTrailExpression(id){const p=TRAIL_EXPRESSIONS.find(p=>p.id===id);if(!p)return false;trailExpression=p;try{localStorage.setItem('hoverbone.expression002',id)}catch{}return true;}

const VERT = `#version 300 es
precision highp float;
in vec3 aPosition; in vec3 aNormal; in vec2 aUV;
in vec4 aTrailOffset; in float aTrailTime; in float aTrailSpeed;
uniform highp vec4 uTrailShape;
uniform highp vec4 uTrailExpression;
out highp vec3 vTrailWorld; out highp vec2 vTrailData; out highp float vTrailTime;
uniform vec2 uViewport; uniform float uAnchorX, uAnchorY, uZoom, uFrameSpan, uDistance;
uniform vec2 uClipRange;
uniform mat3 uBasis; uniform vec3 uTarget; uniform mat4 uModel;
out vec3 vViewNormal; out highp vec3 vView; out highp vec2 vUV;
out highp vec3 vPorcelainLocal; out highp vec3 vPorcelainNormal;
out highp vec3 vCircuitWorld;
void main(){
  vec3 pos=aPosition;
  float age=max(0.,uTrailShape.z-aTrailTime);
  if(uTrailShape.x>0.){
    float taper=uTrailShape.y>0.?mix(.18,1.,smoothstep(0.,uTrailShape.y,age)):1.;
    float shape=1.;
    if(uTrailExpression.x==1.)shape=mix(.42,2.65,smoothstep(.035,.45,aTrailSpeed));
    if(uTrailExpression.x==2.)shape=3.2;
    pos+=aTrailOffset.xyz*(uTrailShape.x*taper*shape-1.);
    pos+=aNormal*uTrailExpression.y;
  }
  vTrailWorld=pos;vTrailData=vec2(aTrailOffset.w,age);vTrailTime=aTrailTime;
  vec4 wp = uModel * vec4(pos, 1.);
  vec3 n = normalize(mat3(uModel) * aNormal);
  vPorcelainLocal=aPosition/.0742; vPorcelainNormal=n; vCircuitWorld=wp.xyz;
  vec3 p = wp.xyz - uTarget;
  float x = dot(p, uBasis[0]), y = dot(p, uBasis[1]), z2 = dot(p, uBasis[2]);
  float scale = min(uViewport.x / 3.25, uViewport.y / uFrameSpan) * uZoom;
  float D = uDistance, depth = D - z2, near = uClipRange.x, far = uClipRange.y;
  float w = depth / D;
  float clipZ = ((far + near) / (far - near) * depth - 2. * far * near / (far - near)) / D;
  gl_Position = vec4(x * scale / (uViewport.x * .5) + (uAnchorX - .5) * 2. * w, y * scale / (uViewport.y * .5) - (uAnchorY - .5) * 2. * w, clipZ, w);
  vViewNormal = vec3(dot(n, uBasis[0]), dot(n, uBasis[1]), dot(n, uBasis[2]));
  vView = vec3(x, y, z2); vUV = aUV;
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec3 vViewNormal; in highp vec3 vView; in highp vec2 vUV;
in highp vec3 vPorcelainLocal; in highp vec3 vPorcelainNormal;
in highp vec3 vCircuitWorld; uniform highp float uCircuitScale;
uniform highp mat3 uBasis; uniform float uPorcelain;
uniform int uMode; uniform vec3 uColor; uniform float uAlpha; uniform highp float uDistance;
uniform sampler2D uBase, uORM, uNormalMap, uEmission;
uniform vec3 uBaseFactor, uEmissionFactor; uniform vec4 uFactors; uniform vec3 uUp; uniform float uFog;
uniform highp vec4 uCut;   // sightline treatment: xyz = board point in view space, w = strength 0..1
uniform float uLightMix,uRideLight; uniform vec4 uCinemaGrade; uniform float uIgnition; uniform highp vec4 uLampPos[4],uLampTarget[4]; uniform highp vec4 uShadowBody[3]; uniform vec3 uFixedKey;
uniform float uChroma; uniform vec3 uPigment,uAtmosphere,uAccent;
in highp vec3 vTrailWorld; in highp vec2 vTrailData; in highp float vTrailTime;
uniform highp vec4 uTrailExpression;
uniform vec4 uTrailLook;
uniform float uCutRadius;
uniform int uCutPass;      // 0 off · 1 HOLE (hard cutaway) · 2 GHOST opaque pass · 3 GHOST translucent pass
out vec4 outColor;
const float PI = 3.14159265;
// AFTERBURN's Cook-Torrance term (experiments/caster/afterburn.mjs), unchanged.
vec3 afterburnLight(vec3 n, vec3 v, vec3 l, vec3 radiance, vec3 C, float metal, float rough){
  vec3 h = normalize(v + l); float nl = max(dot(n, l), 0.), nv = max(dot(n, v), .001), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.);
  float a = max(.04, rough * rough), a2 = a * a; float d = a2 / (PI * pow(nh * nh * (a2 - 1.) + 1., 2.));
  float k = pow(rough + 1., 2.) / 8.; float g = nv / (nv * (1. - k) + k) * nl / (nl * (1. - k) + k);
  vec3 f0 = mix(vec3(.04), C, metal); vec3 f = f0 + (1. - f0) * pow(1. - vh, 5.);
  return ((1. - f) * (1. - metal) * C / PI + d * g * f / (4. * nv * max(nl, .001))) * radiance * nl;
}
// World-locked pools expressed in view coordinates; no per-frame lamp motion.
float pool(int i, highp vec3 p, out vec3 L){
 highp float r=uLampPos[i].w;
 highp float radial=distance(p,uLampTarget[i].xyz);
 if(radial>=r*1.35){L=vec3(0.,1.,0.);return 0.;}
 highp vec3 d=uLampPos[i].xyz-p;
 highp float D=length(d);
 L=vec3(d/max(D,1e-5));
 highp vec3 axis=normalize(uLampTarget[i].xyz-uLampPos[i].xyz);
 float cone=smoothstep(.50,.92,dot(axis,-L));
 float region=1.-smoothstep(r*.42,r*1.35,radial);
 return cone*region*uLampTarget[i].w/(1.+.65*D*D/(r*r));
}
// Soft projected body proxy: not a mesh shadow map. Occlusion only between light and receiver.
float bodyShadow(int i,highp vec3 p){
 highp vec3 d=uLampPos[i].xyz-p;highp float dd=max(dot(d,d),1e-8);float shade=1.;
 for(int k=0;k<3;k++){highp vec3 q=uShadowBody[k].xyz-p;highp float t=dot(q,d)/dd;
 if(t>.001&&t<.999){highp float miss=length(q-d*t);float r=uShadowBody[k].w*mix(1.,.77,uCinemaGrade.w);shade=min(shade,mix(mix(.20,.44,uCinemaGrade.w),1.,smoothstep(r*.55,r*mix(1.45,1.24,uCinemaGrade.w),miss)));}}
 return shade;
}
// Fixed anatomical-space strip lights. A line-light approximation, not ray tracing.
vec3 porcelainStrip(highp vec3 p, vec3 N, vec3 V, highp vec3 a, highp vec3 b, vec3 tint, float intensity){
  highp vec3 ab=b-a;
  highp vec3 q=a+ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.0001),0.,1.);
  highp vec3 delta=q-p;
  highp float dist=length(delta);
  vec3 L=vec3(delta/max(dist,.001));
  float nl=max(dot(N,L),0.);
  vec3 H=normalize(L+V);
  float nv=max(dot(N,V),0.);
  float fresnel=.045+.18*pow(1.-nv,5.);
  float fall=1./(1.+.57*dist*dist);
  float silk=pow(max(dot(N,H),0.),22.)*fresnel*5.5;
  return tint*intensity*fall*(vec3(.91,.83,.70)*nl*.68+vec3(silk)*smoothstep(0.,.2,nl));
}
vec3 porcelainSurface(highp vec3 p, vec3 N, vec3 V){
  float up=max(N.y,0.), grazing=pow(1.-max(dot(N,V),0.),3.);
  // Bounded opposing fill keeps fissures legible, even in a dark passage.
  vec3 ivory=vec3(.91,.85,.75);
  vec3 c=ivory*(.22+.16*up+.06*max(-N.z,0.));
  c+=porcelainStrip(p,N,V,vec3(1.35,2.0,-2.65),vec3(1.35,2.0,.30),vec3(1.,.91,.79),3.2);
  c+=porcelainStrip(p,N,V,vec3(-.75,1.9,3.1),vec3(-3.2,1.9,3.1),vec3(1.,.94,.84),3.4);
  c+=porcelainStrip(p,N,V,vec3(-4.55,2.15,.75),vec3(-4.55,2.15,-2.5),vec3(.88,.94,1.),3.1);
  c+=porcelainStrip(p,N,V,vec3(-1.65,1.4,-2.4),vec3(-1.65,1.4,-.7),vec3(.91,.96,1.),1.35);
  // Warm grazing-light approximation; no claim of physical subsurface scattering.
  c+=vec3(.10,.064,.034)*grazing*(.45+.55*up);
  c=c/(vec3(1.)+.48*c);
  return pow(clamp(c,0.,1.),vec3(.86));
}
// NIGHT CIRCUIT / 009. All coordinates are in the registered arch frame,
// independent of camera and board motion. No reflected geometry, no floor.
void circuitStation(int i,out highp vec3 center,out highp vec3 lamp,out vec3 tint,out float power){
 if(i==0){center=vec3(.40,.55,-1.42);lamp=vec3(1.28,1.15,-1.82);tint=vec3(.88,.96,1.);power=3.2;}
 else if(i==1){center=vec3(-.22,.42,.54);lamp=vec3(.78,.92,.88);tint=vec3(1.,.91,.76);power=3.0;}
 else if(i==2){center=vec3(-1.66,.26,1.92);lamp=vec3(-1.42,.91,2.96);tint=vec3(.90,.96,1.);power=3.4;}
 else if(i==3){center=vec3(-3.15,.44,.65);lamp=vec3(-4.05,1.05,1.03);tint=vec3(1.,.92,.79);power=3.0;}
 else{center=vec3(-3.70,.60,-1.45);lamp=vec3(-4.72,1.18,-1.80);tint=vec3(.86,.94,1.);power=3.4;}
}
float circuitPool(int i,highp vec3 p,out vec3 L,out vec3 tint){
 highp vec3 center,lamp;float power;circuitStation(i,center,lamp,tint,power);
 highp float radius=length((p-center).xz);
 highp vec3 d=lamp-p;highp float dist=length(d);
 L=vec3(d/max(dist,.001));
 float zone=1.-smoothstep(.30,1.02,radius);
 float vertical=1.-smoothstep(.85,2.05,abs(p.y-center.y));
 return power*zone*vertical/(1.+.32*dist*dist);
}
vec3 circuitSurface(highp vec3 p,vec3 N,vec3 V){
 float up=max(N.y,0.),nv=clamp(dot(N,V),0.,1.);
 vec3 ivory=vec3(.92,.89,.81);
 // Low, cool navigational fill. Root planes retain silhouette without flattening cusps.
 vec3 c=ivory*(.075+.125*up)+vec3(.024,.031,.046)*(1.-up);
 for(int i=0;i<5;i++){
   vec3 L,tint;float w=circuitPool(i,p,L,tint);
   if(w>.001){
     float nl=max(dot(N,L),0.);
     vec3 H=normalize(L+V+vec3(.00001));
     float f=.046+.18*pow(1.-nv,5.);
     float nh=max(dot(N,H),0.);
     float sheen=(.55*pow(nh,16.)+1.5*pow(nh,64.))*f;
     c+=tint*w*(ivory*nl*.48+vec3(sheen)*smoothstep(0.,.16,nl));
   }
 }
 c+=vec3(.045,.035,.025)*pow(1.-nv,3.)*(.4+.6*up);
 return pow(clamp(c/(vec3(.68)+c),0.,1.),vec3(.78));
}
vec3 circuitBoard(highp vec3 p,vec3 N,vec3 V,vec3 C,float metal,float rough,float up){
 vec3 c=C*(.13+.09*up)+vec3(.015,.019,.026);
 for(int i=0;i<5;i++){
   vec3 L,tint;float w=circuitPool(i,p,L,tint);
   if(w>.001)c+=afterburnLight(N,V,L,tint*w*2.3,C,metal,clamp(rough,.22,.9));
 }
 return c;
}
// EXPOSURE 010: continuous photographic exposure plus world-fixed track accents.
// The viewing-space fill is deliberately broad and never switches off between stations.
// Separate display-referred ivory base and linear highlight energy; no floor or mirror.
vec3 exposureSurface(highp vec3 p,vec3 N,vec3 V,vec3 viewN,vec3 viewV){
 vec3 K=normalize(vec3(-.52,.62,.58)),F=normalize(vec3(.68,.18,.70));
 float key=max(dot(viewN,K),0.),fill=max(dot(viewN,F),0.);
 float nv=clamp(dot(N,V),0.,1.);
 vec3 ivory=vec3(.94,.905,.83);
 // Preserve warm-white material identity on visible surfaces even with zero station energy.
 vec3 base=ivory*(.48+.34*key+.14*fill);
 vec3 highlights=vec3(1.,.985,.95)*(.19*pow(max(dot(viewN,normalize(K+viewV)),0.),24.)+.075*pow(max(dot(viewN,normalize(F+viewV)),0.),10.));
 vec3 track=vec3(0.);
 for(int i=0;i<5;i++){
  vec3 L,tint;float w=circuitPool(i,p,L,tint);
  if(w>.001){
   float nl=max(dot(N,L),0.);
   vec3 H=normalize(L+V+vec3(.00001));
   float nh=max(dot(N,H),0.);
   float f=.045+.16*pow(1.-nv,5.);
   track+=tint*w*(ivory*nl*.32+vec3(f*(.62*pow(nh,18.)+2.2*pow(nh,60.)))*smoothstep(0.,.15,nl));
  }
 }
 highlights+=track+vec3(.055,.048,.037)*pow(1.-nv,3.);
 // Soft highlight shoulder: reserve display headroom rather than crush the base.
 return clamp(base+(vec3(1.)-base)*(vec3(1.)-exp(-highlights*1.9)),0.,1.);
}
// SPECTRAL 012: direct port of the approved OPTICS 011 offline optical equations.
// Stationary directional softboxes in registered anatomical space. No mirrored geometry.
vec3 spectralEnergy(vec3 N,vec3 V,vec3 base,bool board){
 float nv=clamp(dot(N,V),0.,1.),up=max(N.y,0.),fres=pow(1.-nv,3.);
 vec3 blue=vec3(.28,.63,1.),gold=vec3(1.,.67,.34);
 vec3 L1=normalize(vec3(.77,.32,-.54)),L2=normalize(vec3(-.54,.52,.66));
 float nl=max(dot(N,L1),0.),nr=max(dot(N,L2),0.);
 vec3 a=base*(.18+.10*up+.65*nl)+base*nr*blue*.34;
 vec3 opal=mix(vec3(.27,.12,.48),vec3(.06,.24,.42),nv);
 a+=opal*(.30+.70*fres)*nr;
 float sp1=pow(max(dot(N,normalize(V+L1+vec3(.00001))),0.),21.);
 float sp2=pow(max(dot(N,normalize(V+L2+vec3(.00001))),0.),11.55);
 a+=sp1*gold+.65*sp2*blue+fres*blue*(board?.22:.12);
 vec3 refl=2.*nv*N-V;
 vec3 d1=normalize(vec3(.40,.82,-.41)),d2=normalize(vec3(-.62,.45,.64));
 float g1=(dot(refl,d1)-.80)/.085,g2=(dot(refl,d2)-.69)/.12;
 float band1=exp(-g1*g1)*max(refl.y,0.),band2=exp(-g2*g2)*max(refl.y,0.);
 a+=band1*vec3(.78,.87,1.25)*.78+band2*vec3(.95,.43,.78)*.48;
 if(board)a+=base*.20;
 return max(a,0.);
}
vec3 spectralDisplay(vec3 a){return pow(clamp(vec3(1.)-exp(-a*1.65),0.,1.),vec3(.82));}
// 013: retain SPECTRAL interference bands, but use ECLIPSE-inspired directional contrast.
vec3 eclipseGrade(vec3 N,vec3 V,vec3 base,bool board){
 vec3 a=spectralEnergy(N,V,base,board);
 vec3 oldKey=normalize(vec3(.77,.32,-.54)),newKey=normalize(vec3(.86,.26,-.44));
 float oldL=max(dot(N,oldKey),0.),newL=max(dot(N,newKey),0.);
 // Replace the broad diffuse key, not the entire optical material.
 a+=base*((board?.10:.23)*newL-.65*oldL+.65*newL-(board?0.:.035));
 vec3 H=normalize(newKey+V+vec3(.00001));
 a+=vec3(1.,.98,.95)*pow(max(dot(N,H),0.),48.)*.32;
 vec3 color=spectralDisplay(max(a,base*(board?.22:.14)));
 float y=dot(color,vec3(.2126,.7152,.0722));
 // Pivoted contrast: bounded shadow toe, increasingly neutral bright reflections.
 float low=pow(clamp(y/.5,0.,1.),1.22)*.5;
 float hi=.5+.5*(1.-pow(clamp((1.-y)/.5,0.,1.),1.28));
 float target=y<.5?low:hi;
 target=mix(y,target,board?.45:.72);
 color*=target/max(y,.001);
 color=mix(color,vec3(target),smoothstep(.65,.95,target)*(board?.16:.30));
 return clamp(color,0.,1.);
}
void main(){
  if (uMode == 0) {  // anatomy · atlas cinema shading, bone material
    float lip = 0., veil = 0.;
    if (uCutPass > 0 && uCut.w > 0.) {
      highp vec3 S = uCut.xyz, E = vec3(0., 0., uDistance), d = E - S;
      highp float L = max(length(d), 1e-5), t = clamp(dot(vView - S, d) / (L * L), 0., 1.);
      highp float along = t * L, q = distance(vView, S + d * t);
      if (uCutPass == 1) {
        // HOLE: bone inside a hard capsule from the board to the eye is not drawn.
        highp float r = mix(.034, .014, t) * uCut.w;
        if (along > .006 && q < r) discard;
        lip = (along > .006 && q < r * 1.1) ? 1. : 0.;
      } else {
        // GHOST: bone in a soft capsule from the board to the eye turns translucent; the anatomy
        // stays legible and the board shows through. Pass 2 keeps the rest opaque, pass 3 veils.
        highp float r = mix(max(.05,uCutRadius), max(.03,uCutRadius*.75), t);
        veil = uCut.w * (1. - smoothstep(r * .45, r, q)) * smoothstep(.004, .016, along);
        if (uCutPass == 2 && veil > .002) discard;
        if (uCutPass == 3 && veil <= .002) discard;
      }
    }
    vec3 n = normalize(vViewNormal); if (n.z < 0.) n = -n;
    float key = max(0., dot(n, vec3(-.48, .64, .60))), fill = max(0., dot(n, vec3(.75, .12, .65))), rim = 1. - abs(n.z);
    vec3 base = mix(uColor, vec3(.86, .80, .68), .28);
    if(uChroma>.5) base=mix(uPigment,uAccent,.12);
    float shade = .22 + .78 * key + .12 * fill, edge = rim * rim * .17;
    vec3 color = base * shade + vec3(.90, .85, .76) * (edge + .025 * key * key * key);
    if(uLightMix>0.){
      vec3 nn=normalize(vViewNormal);
      vec3 lit=base*(mix(.135,.37,uRideLight)+mix(.23,.32,uRideLight)*max(dot(nn,uFixedKey),0.)+.13*uRideLight*max(dot(nn,-uFixedKey),0.));
      for(int i=0;i<4;i++){vec3 L;float w=pool(i,vView,L);if(w>.005){float nd=max(dot(nn,L),0.);float occlusion=uRideLight>=.999?1.:mix(bodyShadow(i,vView),1.,uRideLight);lit+=base*vec3(1.,.91,.76)*w*nd*occlusion*mix(.61,.40,uRideLight);}}
      // Broad fixed opposing bounce restores anatomical planes; restrained silhouette relief.
      lit+=base*(uCinemaGrade.x+uCinemaGrade.y*max(dot(nn,-uFixedKey),0.))+vec3(.80,.75,.66)*uCinemaGrade.x*.18*rim*rim;
      lit=lit/(1.+lit*.36);
      color=mix(color,lit,uLightMix);
    }
    // ENAMEL: broad studio illumination, dielectric highlights and a warm grazing-light proxy.
    // This isolated renderer does not change collision, camera, board materials or cutaway logic.
    vec3 V = normalize(vec3(-vView.xy, uDistance - vView.z));
    vec3 K = normalize(vec3(-.48,.64,.60)), F = normalize(vec3(.75,.12,.65));
    vec3 E = vec3(.93,.89,.79);
    float ndk=max(dot(n,K),0.), ndf=max(dot(n,F),0.);
    float grazing=pow(1.-clamp(dot(n,V),0.,1.),3.);
    vec3 enamel = E*(.36+.47*ndk+.17*ndf) + vec3(.99,.94,.84)*.08*grazing;
    enamel += vec3(1.,.98,.92)*(.24*pow(max(dot(n,normalize(K+V)),0.),34.)+.09*pow(max(dot(n,normalize(F+V)),0.),14.));
    color=enamel;
    if(uPorcelain>.5){ vec3 pv=normalize(uBasis*V), pn=normalize(vPorcelainNormal); if(dot(pn,pv)<0.)pn=-pn; highp vec3 cp=vCircuitWorld/max(uCircuitScale,.00001); vec3 vn=normalize(vViewNormal);if(dot(vn,V)<0.)vn=-vn; color=uPorcelain>4.5?eclipseGrade(normalize(vPorcelainNormal),pv,vec3(.63,.65,.72),false):uPorcelain>3.5?spectralDisplay(spectralEnergy(normalize(vPorcelainNormal),pv,vec3(.63,.65,.72),false)):uPorcelain>2.5?exposureSurface(cp,pn,pv,vn,V):uPorcelain>1.5?circuitSurface(cp,pn,pv):porcelainSurface(vPorcelainLocal,pn,pv); }
    float fog = smoothstep(.9, 3.2, uDistance - vView.z) * uFog;
    color = mix(color, vec3(.97, .91, .80), lip * .28);
    // GHOST veil: glass-like, as the replay GHOST: faces turned to the eye clear to ~14%, contours
    // (grazing angles) stay lit and nearly opaque, so the anatomy keeps its shape around the board.
    float a = uAlpha;
    if (uCutPass == 3) { a *= mix(1., uCutRadius>.05 ? .055+.15*rim*rim : .14+.7*rim*rim, veil); color = mix(color, vec3(.94, .89, .80) * (.62 + .38 * rim), veil * .45); }
    // Color-only remap after the original illumination; retain the original shading structure.
    if(uChroma>.5){
      float Y=dot(color,vec3(.2126,.7152,.0722));
      vec3 chroma=mix(uPigment,uAccent,smoothstep(.20,.75,Y)*.28);
      color=mix(color,chroma*(Y/max(dot(chroma,vec3(.2126,.7152,.0722)),.001)),.65);
    }
    outColor = vec4(mix(clamp(color, 0., 1.), (uPorcelain>.5?uAtmosphere:(uChroma>.5?uAtmosphere:vec3(.055, .06, .07))), fog * (uPorcelain>3.5?.10:uPorcelain>2.5?.22:.55)) * a, a);
    return;
  }
  if (uMode == 5) {  // AFTERBURN ghost: fresnel glass, premultiplied
    vec3 N = normalize(vViewNormal); vec3 V = normalize(vec3(-vView.xy, uDistance - vView.z)); if (dot(N, V) < 0.) N = -N;
    float rim = pow(1. - max(dot(N, V), 0.), 2.2);
    vec3 c = mix(uColor * .55, vec3(.98, .93, .86), rim);
    float a = uAlpha * (.28 + .72 * rim);
    outColor = vec4(c * a, a);
    return;
  }
  if (uMode == 1) {  // VECTOR · accepted VELOCITY material path
    vec3 N = normalize(vViewNormal); vec3 V = normalize(vec3(-vView.xy, uDistance - vView.z)); if (dot(N, V) < 0.) N = -N;
    vec3 base = texture(uBase, vUV).rgb * uBaseFactor;
    vec3 emitted = texture(uEmission, vUV).rgb * uEmissionFactor * uFactors.z;
    vec3 L = normalize(vec3(-.55, .72, .56)), K = normalize(vec3(.78, -.25, .56));
    vec3 orm = texture(uORM, vUV).rgb; float rough = clamp(orm.g * uFactors.x, .23, 1.), metal = clamp(orm.b * uFactors.y, 0., 1.);
    highp vec3 dp1 = dFdx(vView), dp2 = dFdy(vView); highp vec2 du1 = dFdx(vUV), du2 = dFdy(vUV);
    highp float det = du1.x * du2.y - du1.y * du2.x;
    if (abs(det) > 1e-12) {
      highp vec3 t0 = (dp1 * du2.y - dp2 * du1.y) / det, b0 = (dp2 * du1.x - dp1 * du2.x) / det;
      highp vec3 tv = t0 - N * dot(N, t0);
      if (length(tv) > 1e-8 && length(b0) > 1e-8) {
        highp vec3 T = normalize(tv), B = normalize(cross(N, T)) * sign(dot(cross(N, T), b0));
        vec3 nm = texture(uNormalMap, vUV).rgb * 2. - 1.; nm.xy *= uFactors.w * .65; nm.z = max(.2, nm.z);
        N = normalize(T * nm.x + B * nm.y + N * nm.z);
      }
    }
    float nv = max(dot(N, V), 0.), key = max(dot(N, L), 0.), fill = max(dot(N, K), 0.);
    vec3 H = normalize(V + L), H2 = normalize(V + K); float power = mix(80., 4., rough * rough);
    vec3 f0 = mix(vec3(.04), base, metal), F = f0 + (1. - f0) * pow(1. - nv, 5.);
    vec3 rgb = base * (1. - metal * .72) * (.32 + .54 * key + .24 * fill) + F * (.32 + .34 * max(N.y, 0.) + .34 * pow(max(dot(N, H), 0.), power) + .18 * pow(max(dot(N, H2), 0.), power * .48)) + emitted;
    outColor = vec4(pow(clamp(rgb, 0., 1.), vec3(1. / 2.2)), 1.);
    return;
  }
  if (uMode == 2) {  // linkage metal (black titanium, tension glow)
    vec3 n = normalize(vViewNormal); if (n.z < 0.) n = -n;
    float key = max(0., dot(n, normalize(vec3(-.55, .72, .56))));
    outColor = vec4(uColor * (.35 + .65 * key) + vec3(.12) * pow(1. - n.z, 3.), 1.);
    return;
  }
  if (uMode == 4) {  // AFTERBURN · accepted material set, AFTERBURN's lighting model
    vec3 N = normalize(vViewNormal); vec3 V = normalize(vec3(-vView.xy, uDistance - vView.z)); if (dot(N, V) < 0.) N = -N;
    float rough = uFactors.x, metal = uFactors.y, up = max(dot(N, uUp), 0.);
    vec3 c = uColor * (.24 + .12 * up) + mix(vec3(.025), uColor * .38, metal) * (.5 + .5 * up);
    c += afterburnLight(N, V, normalize(vec3(-.55, .72, .56)), vec3(3.1, 3.0, 2.8), uColor, metal, rough);
    c += afterburnLight(N, V, normalize(vec3(.78, -.25, .56)), vec3(.8, 1.05, 1.35), uColor, metal, rough);
    if(uLightMix>0.){
      vec3 lit=uColor*(mix(.055,.20,uRideLight)+mix(.06,.10,uRideLight)*up)+mix(vec3(.015),uColor*mix(.20,.35,uRideLight),metal)*(.3+.7*up);
      lit+=afterburnLight(N,V,normalize(uFixedKey),vec3(.68,.73,.86),uColor,metal,rough);
      for(int i=0;i<4;i++){vec3 L;float w=pool(i,vView,L);if(w>.005)lit+=afterburnLight(N,V,L,vec3(2.6,2.3,1.9)*w*mix(1.,.76,uRideLight),uColor,metal,rough);}
      // Fixed opposing studio reflection; material parameters remain unchanged.
      lit+=uCinemaGrade.z*(uColor*.32+mix(vec3(.06),uColor*.65,metal)*(.35+.65*up));
      if(uCinemaGrade.z>0.)lit+=afterburnLight(N,V,normalize(-uFixedKey),vec3(.72,.80,.94)*uCinemaGrade.z*3.,uColor,metal,rough);
      c=mix(c,lit,uLightMix);
    }
    if(uPorcelain>3.5){vec3 wn=normalize(uBasis*N),wv=normalize(uBasis*V);vec3 optical=spectralEnergy(wn,wv,pow(max(uColor,0.),vec3(1./2.2)),true); vec3 display=uPorcelain>4.5?eclipseGrade(wn,wv,pow(max(uColor,0.),vec3(1./2.2)),true):spectralDisplay(optical); c=mix(c,pow(display,vec3(2.2)),.65);}
    else if(uPorcelain>1.5){ vec3 wn=normalize(uBasis*N),wv=normalize(uBasis*V); vec3 track=circuitBoard(vCircuitWorld/max(uCircuitScale,.00001),wn,wv,uColor,metal,rough,up); c=uPorcelain>2.5?c*.92+track*.85:track+c*.34; }
    c+=vec3(1.,.31,.045)*uIgnition;
    c = c / (1. + c * (uPorcelain>3.5?.16:.45));
    outColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.);
    return;
  }
  if(uMode==6){
    float edge=abs(vTrailData.x), a=clamp(uAlpha*uTrailLook.y,0.,1.);
    vec3 c=uColor;float kind=uTrailLook.x;
    if(kind<.5){ /* original pigment */ }
    else if(kind<1.5){
      // Glass-inspired optical finish, not scene refraction.
      float rim=smoothstep(.48,.98,edge);
      vec3 N=normalize(vViewNormal),V=normalize(vec3(-vView.xy,uDistance-vView.z));
      float fres=pow(1.-abs(dot(N,V)),2.);
      c=mix(uColor,vec3(1.,.94,.87),.55*rim+.15*fres);
      a*=.27+.73*max(rim,fres*.55);
    }else if(kind<2.5){
      // World-space stipple: stays attached to the line when the camera moves.
      highp vec3 cell=floor(vTrailWorld*2600.);
      highp float rnd=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
      if(rnd>.62-.26*edge)discard;
      a*=.85;
    }else if(kind<3.5){
      c=mix(uColor,uColor*.22,.55+.18*edge);
      a*=1.-smoothstep(.7,1.,edge)*.82;
    }else{
      c=mix(uColor,vec3(.94,.92,1.),.65);
      a*=(1.-smoothstep(.25,1.,edge))*.72;
    }
    if(uTrailExpression.x==2.){
      // Five continuous, subtly undulating, antialiased strands within the original ribbon envelope.
      highp float strand=(vTrailData.x+1.)*2.5+.10*sin(vTrailTime*6.);
      highp float gap=abs(fract(strand)-.5);
      highp float aa=clamp(fwidth(strand),.015,.22);
      a*=1.-smoothstep(.13-aa*.5,.13+aa*.5,gap);
      c=mix(c,vec3(1.,.91,.80),.12);
    }
    if(uTrailExpression.x==3.&&uTrailExpression.z>0.){
      // Age gate prevents an echo from anticipating its actual recorded source.
      a*=smoothstep(uTrailExpression.z,uTrailExpression.z+.18,vTrailData.y);
      c=mix(c,vec3(.95,.90,.83),.22);
    }
    if(uTrailLook.z>0.)a*=1.-smoothstep(uTrailLook.z*.15,uTrailLook.z,max(0.,vTrailData.y-uTrailExpression.z));
    outColor=vec4(clamp(c,0.,1.)*a,a);return;
  }
  outColor = vec4(uColor * uAlpha, uAlpha);  // 3: unlit overlay (premultiplied)
}`;

const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function createRenderer(canvas, { profileGpu = false } = {}) {
  let porcelainEnabled=5;
  let profile = null;   // { anatomyMs, restMs } when profileGpu: synchronised (gl.finish) timings, diagnostics only
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
  if (!gl) throw Error('WebGL2 unavailable');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  let cinematicType=null,worldType=null,worldTypeFailed=false;
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, 'aPosition'); gl.bindAttribLocation(prog, 1, 'aNormal'); gl.bindAttribLocation(prog, 2, 'aUV');
  gl.bindAttribLocation(prog,3,'aTrailOffset');gl.bindAttribLocation(prog,4,'aTrailTime');gl.bindAttribLocation(prog,5,'aTrailSpeed');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  const U = {};
  for (const n of ['uCircuitScale', 'uPorcelain', 'uViewport', 'uAnchorX', 'uAnchorY', 'uZoom', 'uFrameSpan', 'uDistance', 'uClipRange', 'uBasis', 'uTarget', 'uModel', 'uMode', 'uColor', 'uAlpha', 'uBase', 'uORM', 'uNormalMap', 'uEmission', 'uBaseFactor', 'uEmissionFactor', 'uFactors', 'uUp', 'uFog', 'uChroma', 'uPigment', 'uAtmosphere', 'uAccent', 'uCut', 'uCutRadius', 'uCutPass', 'uLightMix','uRideLight','uCinemaGrade','uIgnition','uLampPos[0]','uLampTarget[0]','uShadowBody[0]','uFixedKey','uTrailShape','uTrailLook','uTrailExpression']) U[n] = gl.getUniformLocation(prog, n);

  function mesh(positions, normals, indices, uv = null) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b; };
    const buffers=[buf(positions, 0, 3),buf(normals, 1, 3)];
    if (uv) buffers.push(buf(uv, 2, 2)); else { gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const idx = indices instanceof Uint32Array || indices instanceof Uint16Array ? indices : new Uint32Array(indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length, type: idx instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, dispose(){gl.deleteVertexArray(vao);for(const b of [...buffers,ib])gl.deleteBuffer(b);} };
  }

  // Dynamic triangle soup (positions + normals), rebuilt per frame.
  function dynamic() {
    const vao = gl.createVertexArray(), pb = gl.createBuffer(), nb = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0);
    gl.bindVertexArray(null);
    return { vao, pb, nb, count: 0, set(p, n) { gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, p, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, n, gl.DYNAMIC_DRAW); this.count = p.length / 3; } };
  }

  function texture(img) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  const boneSets = new Map(); let bones = [], boneKey = 'default'; boneSets.set(boneKey, bones);
  const vector = {}, glow = dynamic(), metal = dynamic(), afterburn = [];
  // Static triangle soup (positions + normals) for persistent trail chunks.
  function staticSoup(p, n) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bufs = [];
    for (const [data, loc] of [[p, 0], [n, 1]]) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); }
    gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); gl.bindVertexArray(null);
    return { vao, count: p.length / 3, dispose() { gl.deleteVertexArray(vao); bufs.forEach((b) => gl.deleteBuffer(b)); } };
  }
  // Trail pages: preallocated position/normal buffers that ribbon geometry is appended into
  // (bufferSubData), so a whole trail draws in a few calls and nothing is created or deleted per frame.
  function trailPage(capacity) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bufs = [];
    for (const [loc,size] of [[0,3],[1,3],[3,4],[4,1],[5,1]]) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, capacity * size*4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); }
    gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    return {
      vao, capacity,
      write(offset,P,N,O,T,S) { for(const [i,data,size] of [[0,P,3],[1,N,3],[2,O,4],[3,T,1],[4,S,1]]){if(!data)continue;gl.bindBuffer(gl.ARRAY_BUFFER,bufs[i]);gl.bufferSubData(gl.ARRAY_BUFFER,offset*size*4,data);}gl.bindBuffer(gl.ARRAY_BUFFER,null); },
      dispose() { gl.deleteVertexArray(vao); bufs.forEach((b) => gl.deleteBuffer(b)); },
    };
  }
  let vectorTextures = null;

  // AFTERBURN assemblies: one buffer each, one draw per material run.
  function soup(parts) {
    const P = [], Nn = [], runs = [];
    for (const [mat, d] of parts) { runs.push({ mat, first: P.length / 3, count: d.p.length / 3 }); P.push(...d.p); Nn.push(...d.n); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    for (const [data, loc] of [[P, 0], [Nn, 1]]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); }
    gl.disableVertexAttribArray(2); gl.vertexAttrib2f(2, 0, 0); gl.bindVertexArray(null);
    return { vao, runs };
  }

  return {
    gl,
    get profile() { return profile; },
    get boneTriangles() { return bones.reduce((n, b) => n + b.m.count / 3, 0); },
    addBone(part, normals) { bones.push({ id: part.id, color: part.color || [.85, .78, .66], m: mesh(part.positions, normals, part.indices) }); },
    // Bone sets: several renderings of the anatomy can stay resident (e.g. FULL for IMPRINT and a
    // derivative for riding); showBones switches which one is drawn, addBone fills the shown set.
    get boneSet() { return boneKey; },
    hasBones(key) { return boneSets.has(key) && boneSets.get(key).length > 0; },
    showBones(key) { if (!boneSets.has(key)) boneSets.set(key, []); boneKey = key; bones = boneSets.get(key); },
    clearBones() { for (const set of boneSets.values()) for (const b of set) b.m.dispose(); boneSets.clear(); boneKey = 'default'; bones = []; boneSets.set(boneKey, bones); },
    releaseBonesExcept(key){for(const [k,set] of boneSets){if(k===key)continue;for(const b of set)b.m.dispose();boneSets.delete(k);}if(boneKey!==key){bones=boneSets.get(key)||[];boneKey=key;boneSets.set(key,bones);}},
    get contextLost(){return gl.isContextLost();},
    trailChunk(p, n) { return staticSoup(p, n); },
    trailPage(capacity) { return trailPage(capacity); },
    // Read back the frame just drawn (call right after frame()).
    capture() { const W = canvas.width, H = canvas.height, px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return { width: W, height: H, pixels: px }; },
    setVector(parts) {
      for (const p of parts) vector[p.assembly] = { part: p, m: mesh(p.positions, p.normals, p.indices, p.uv), material: p.velocity };
      const first = parts[0].velocity;
      vectorTextures = first.images.map(texture);   // [base, ORM, normal, emission]
    },
    setPorcelain(mode){porcelainEnabled=Number.isInteger(mode)&&mode>=0&&mode<=5?mode:0;},
    setAfterburn(rig, materials) { afterburn.length = 0; for (const m of rig) afterburn.push({ name: m.name, ...soup(m.parts) }); this.materials = materials; },
    setGlow(p, n) { glow.set(p, n); },
    setMetal(p, n) { metal.set(p, n); },
    frame(cam, view, { models, afterburnPose = null, ghostPose = null, ghostAlpha = 0.55, tension = 0, glowColorRuns = [], trails = [], boneModel = IDENT, boneAlpha = 1, background = [.055, .06, .07], fog = 1, cut = null, typography = null, worldTypography = null, lighting = null, ignition = null, trailStyle = getTrailStyle(), trailExpression = getTrailExpression(), studioBackground = false, clipRange = null } = {}) {
      const dpr = view.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(view.width * dpr), H = Math.round(view.height * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      const colored=colorway.id!=='original';
      const pigment=rgb(colorway.colors[0]), atmosphere=rgb(colorway.colors[1]), accent=rgb(colorway.colors[2]);
      // Keep the existing intro/threshold background modulation, tint only the environment.
      const ambient=porcelainEnabled===5&&!studioBackground?[.007,.008,.014]:porcelainEnabled===4&&!studioBackground?[.010,.012,.028]:porcelainEnabled>=2&&!studioBackground?[.009,.012,.018]:porcelainEnabled&&!studioBackground&&!colored?[.028,.021,.017]:colored&&!studioBackground?atmosphere.map(v=>v*.46*(background[1]/.06)):background;
      gl.clearColor(ambient[0],ambient[1],ambient[2],1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.useProgram(prog);
      gl.uniform1f(U.uPorcelain,porcelainEnabled); gl.uniform1f(U.uCircuitScale,.0742*Math.max(Math.abs(boneModel[0]),.0001));
      gl.uniform1f(U.uFog, fog);
      gl.uniform1f(U.uChroma,colored?1:0);gl.uniform3fv(U.uPigment,pigment);gl.uniform3fv(U.uAtmosphere,ambient);gl.uniform3fv(U.uAccent,accent);
      gl.uniform1f(U.uLightMix,lighting?.mix||0);gl.uniform1f(U.uRideLight,lighting?.ride||0);gl.uniform4fv(U.uCinemaGrade,lighting?.grade||[0,0,0,0]);
      if(lighting){gl.uniform4fv(U['uLampPos[0]'],lighting.pos);gl.uniform4fv(U['uLampTarget[0]'],lighting.target);gl.uniform4fv(U['uShadowBody[0]'],lighting.shadow);gl.uniform3fv(U.uFixedKey,lighting.key);}
      gl.uniform2f(U.uViewport, view.width, view.height);
      gl.uniform1f(U.uAnchorX, cam.anchorX); gl.uniform1f(U.uAnchorY, cam.anchorY);
      gl.uniform1f(U.uZoom, cam.zoom); gl.uniform1f(U.uFrameSpan, cam.frameSpan); gl.uniform1f(U.uDistance, cam.marrowDistance);
      const near=Number.isFinite(clipRange?.near)?Math.max(.004,clipRange.near):.004,far=Number.isFinite(clipRange?.far)?Math.max(20,near+.01,clipRange.far):20;
      gl.uniform2f(U.uClipRange,near,far);
      gl.uniformMatrix3fv(U.uBasis, false, cam.marrowBasis);
      gl.uniform3f(U.uTarget, cam.target.x, cam.target.y, cam.target.z);
      if (cut && cut.strength > 0) {
        const B = cam.marrowBasis, q = [cut.point[0] - cam.target.x, cut.point[1] - cam.target.y, cut.point[2] - cam.target.z];
        gl.uniform4f(U.uCut, q[0] * B[0] + q[1] * B[1] + q[2] * B[2], q[0] * B[3] + q[1] * B[4] + q[2] * B[5], q[0] * B[6] + q[1] * B[7] + q[2] * B[8], Math.min(1, cut.strength));
      } else gl.uniform4f(U.uCut, 0, 0, 0, 0);
      gl.uniform1f(U.uCutRadius,Math.max(0,Number(cut?.radius)||0));
      const ghostCut = !!(cut && cut.strength > 0 && cut.style === 'ghost');
      gl.uniform1i(U.uCutPass, cut && cut.strength > 0 ? (ghostCut ? 2 : 1) : 0);
      // anatomy (opaque), through the territory's scale matrix
      const drawBones = () => { gl.uniformMatrix4fv(U.uModel, false, boneModel); gl.uniform1i(U.uMode, 0); gl.uniform1f(U.uAlpha, boneAlpha); for (const b of bones) { gl.uniform3fv(U.uColor, b.color); gl.bindVertexArray(b.m.vao); gl.drawElements(gl.TRIANGLES, b.m.count, b.m.type, 0); } };
      let tA = 0;
      if (profileGpu) { gl.finish(); tA = performance.now(); }
      if (boneAlpha >= 1) drawBones();
      if (profileGpu) { gl.finish(); profile = { anatomyMs: performance.now() - tA, restMs: 0, t: performance.now() }; }
      // linkage metal
      if (metal.count) {
        gl.uniformMatrix4fv(U.uModel, false, IDENT); gl.uniform1i(U.uMode, 2);
        gl.uniform3f(U.uColor, .055 + .9 * tension, .063 + .36 * tension, .08 + .02 * tension);
        gl.bindVertexArray(metal.vao); gl.drawArrays(gl.TRIANGLES, 0, metal.count);
      }
      // VECTOR
      if (vectorTextures && models) {
        gl.uniform1i(U.uMode, 1);
        ['uBase', 'uORM', 'uNormalMap', 'uEmission'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, vectorTextures[i]); gl.uniform1i(U[n], i); });
        for (const [assembly, model] of Object.entries(models)) {
          const v = vector[assembly]; if (!v) continue;
          const mt = v.material;
          gl.uniform3fv(U.uBaseFactor, mt.base); gl.uniform3fv(U.uEmissionFactor, mt.em);
          gl.uniform4f(U.uFactors, mt.rough, mt.metal, mt.strength, mt.normalScale);
          gl.uniformMatrix4fv(U.uModel, false, model);
          gl.bindVertexArray(v.m.vao); gl.drawElements(gl.TRIANGLES, v.m.count, v.m.type, 0);
        }
      }
      // AFTERBURN
      if (afterburnPose && afterburn.length) {
        const B = cam.marrowBasis, n = afterburnPose.up;
        gl.uniform1i(U.uMode, 4);
        gl.uniform3f(U.uUp, n[0] * B[0] + n[1] * B[1] + n[2] * B[2], n[0] * B[3] + n[1] * B[4] + n[2] * B[5], n[0] * B[6] + n[1] * B[7] + n[2] * B[8]);
        afterburn.forEach((a, i) => {
          gl.uniform1f(U.uIgnition,a.name==='IGNITION_BUTTON'?(ignition?.emission||0):a.name==='GIMBAL_SPINE'?(ignition?.spill||0):0);
          gl.uniformMatrix4fv(U.uModel, false, afterburnPose.matrices[i]);
          gl.bindVertexArray(a.vao);
          for (const r of a.runs) { const mt = this.materials[r.mat]; gl.uniform3fv(U.uColor, boardMaterialColor(mt)); gl.uniform4f(U.uFactors, mt.roughness, mt.metallic, 0, 0); gl.drawArrays(gl.TRIANGLES, r.first, r.count); }
        });
      }
      // magnetic contact regions, tracks, caster trails, contact shade (premultiplied alpha, colour per run)
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniformMatrix4fv(U.uModel, false, IDENT); gl.uniform1i(U.uMode, 3);
      if (glow.count) {
        gl.bindVertexArray(glow.vao);
        for (const run of glowColorRuns) { gl.uniform3fv(U.uColor, run.color); gl.uniform1f(U.uAlpha, run.alpha); gl.drawArrays(gl.TRIANGLES, run.first, run.count); }
      }
      // persistent ride drawings (static chunks)
      for (const t of trails) {
        const preset=TRAIL_STYLES.find(p=>p.id===(t.material??trailStyle))||TRAIL_STYLES[0];
        const expression=TRAIL_EXPRESSIONS.find(p=>p.id===(t.expression??trailExpression))||TRAIL_EXPRESSIONS[0];
        if (!t.chunk || !t.chunk.count) continue;
        const e=t.chunk.styled?expression.mode:0;
        const styled=(preset.mode>0||e>0)&&t.chunk.styled;
        gl.uniform1i(U.uMode,styled?6:3);
        gl.uniform4f(U.uTrailShape,styled?preset.width:0,styled?preset.taper:0,t.styleClock||0,0);
        if(styled)gl.uniform4f(U.uTrailLook,preset.mode,preset.alpha,preset.life,0);
        gl.uniform3fv(U.uColor,t.color);gl.bindVertexArray(t.chunk.vao);
        const passes=e===3?[[.007,1.35,.19],[.003,.55,.38],[0,0,1]]:[[0,0,1]];
        for(const [lift,delay,opacity] of passes){
          gl.uniform4f(U.uTrailExpression,e,lift,delay,0);
          gl.uniform1f(U.uAlpha,t.alpha*opacity);
          gl.drawArrays(gl.TRIANGLES,0,t.chunk.count);
        }
      }
      gl.uniform4f(U.uTrailShape,0,0,0,0);gl.uniform4f(U.uTrailExpression,0,0,0,0);gl.uniform1i(U.uMode,3);
      // AFTERBURN ghost (read-only playback)
      if (ghostPose && afterburn.length) {
        gl.uniform1i(U.uMode, 5); gl.uniform3f(U.uColor, .98, .45, .11); gl.uniform1f(U.uAlpha, ghostAlpha);
        afterburn.forEach((a, i) => { gl.uniformMatrix4fv(U.uModel, false, ghostPose.matrices[i]); gl.bindVertexArray(a.vao); for (const r of a.runs) gl.drawArrays(gl.TRIANGLES, r.first, r.count); });
      }
      // GHOST sightline: the veiled bone, translucent over the board (no depth writes)
      if (ghostCut && boneAlpha >= 1) { gl.uniform1i(U.uCutPass, 3); drawBones(); }
      gl.uniform1i(U.uCutPass, 0);
      // translucent anatomy over everything else (IMPRINT inspection)
      if (boneAlpha > 0 && boneAlpha < 1) drawBones();
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      if(worldTypography?.length&&!worldTypeFailed){try{if(!worldType)worldType=createWorldType(gl,sh);worldType(worldTypography,cam,view);}catch(e){worldTypeFailed=true;gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);console.warn('Spatial typography unavailable',e);}}
      if(typography?.text){try{if(!cinematicType)cinematicType=createTypePlane(gl,sh);cinematicType(typography,cam,view);}catch(e){console.warn('Cinematic type unavailable',e);}}
      if (profileGpu && profile) { gl.finish(); profile.restMs = performance.now() - profile.t; }
    },
  };
}

// Column-major 4×4 from an orthonormal frame (X, Y, Z columns) and origin, with a local offset.
export function frameMatrix(X, Y, Z, origin, localOffset = [0, 0, 0]) {
  const o = [0, 1, 2].map((k) => origin[k] + X[k] * localOffset[0] + Y[k] * localOffset[1] + Z[k] * localOffset[2]);
  return new Float32Array([X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, o[0], o[1], o[2], 1]);
}
