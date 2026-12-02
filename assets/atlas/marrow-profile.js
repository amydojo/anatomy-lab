/* CONVERGENCE 001 — sole canonical experimental URL profile; historical routes remain explicit. */
(function(root){'use strict';
// HOVERBONE CANDIDATE 001: the bare ordinary entry (/play/?mode=marrow and nothing else) resolves exactly as the
// accepted TELEKINESIS route used by tests/yoke-tether-native.spec.mjs (accepted checkpoint 74fd1b6). Any request with
// another parameter resolves exactly as before; mode=marrow&rideProfile=convergence reproduces the previous bare default.
const HOVERBONE_CANDIDATE=Object.freeze([['mode','marrow'],['instrument','embodiment'],['feedback','kinetic'],['torsion','rhythmic'],['rideRefinement','intention'],['magneticRelease','impulse'],['cameraRefinement','lookahead'],['flightStudy','yoke'],['yokeAuthority','tether'],['fluxPresentation','force']]);
function preset(request){const keys=[...request.keys()];return keys.length===1&&keys[0]==='mode'&&request.get('mode')==='marrow'?new request.constructor(HOVERBONE_CANDIDATE):request;}
function canonical(p){
 if(p.get("mode")!=="marrow"||p.get("rideProfile")==="historical")return false;
 const regions={cranial:3,iliac:0,costal:1,dorsal:1,vertebral:1,lumbar:0},r=Object.hasOwn(regions,p.get("tourRegion"))?p.get("tourRegion"):"cranial";
 for(const [k,v] of Object.entries({mode:"marrow",rideProfile:"convergence",worldTour:"1",tourRegion:r,source:"axis",axisMode:"regional",axisRegion:String(regions[r]),expedition:"1",nexus:"1",essence:"1",presence:"1",gravity:"1",vehicle:"vector",resolution:"auto",cockpit:"1",touch:"field",fieldSteering:"calm",thumb:"tangent",elastic:"recoil",anchor:"contact",contactTracking:"optical",anchorSteering:"screen",cockpitUI:"bare",steering:"vehicle"}))p.set(k,v);
 if(r!=='cranial'||!['coupled','rhythmic'].includes(p.get('torsion')))p.delete('torsion');
 if(!['precision','linkage','embodiment'].includes(p.get('instrument'))||r!=='cranial'&&['linkage','embodiment'].includes(p.get('instrument')))p.delete('instrument');
 if(r!=='cranial'||p.get('instrument')!=='embodiment'||!['calibrated','kinetic'].includes(p.get('feedback')))p.delete('feedback');
 if(r!=='cranial'||p.get('instrument')!=='embodiment'||p.get('torsion')!=='rhythmic'||p.get('rideRefinement')!=='intention'||p.get('magneticRelease')!=='impulse')p.delete('magneticRelease');
 if(p.get('flightStudy')!=='yoke'||p.get('feedback')!=='kinetic'||p.get('magneticRelease')!=='impulse')p.delete('flightStudy');
 if(p.get('flightStudy')!=='yoke'||!['vector','tether','symbiosis','symbiosis2'].includes(p.get('yokeAuthority')))p.delete('yokeAuthority');
 if(p.get('flightStudy')!=='yoke'||!['plasma','force','resonance'].includes(p.get('fluxPresentation')))p.delete('fluxPresentation');
 if(p.get('fluxPresentation')!=='resonance'||p.get('fluxAudio')!=='1')p.delete('fluxAudio');
 if(p.get('cameraRefinement')!=='lookahead')p.delete('cameraRefinement');
 for(const k of ["terrain","flow","kinesisRoute","stance","footprint","cockpitVersion","presenceResume","fieldCamera","fieldLook","liftMapping","resistance"])p.delete(k);
 return true;
}
function entry(url,request){
 request=preset(request);
 if(request.get('mode')!=='marrow')return false;
 if(request.get('rideProfile')!=='historical'){
  url.searchParams.set('mode','marrow');
  if(request.has('tourRegion'))url.searchParams.set('tourRegion',request.get('tourRegion'));
  if(request.get('cameraRefinement')==='lookahead')url.searchParams.set('cameraRefinement','lookahead');
  if(['coupled','rhythmic'].includes(request.get('torsion')))url.searchParams.set('torsion',request.get('torsion'));
  if(['precision','linkage','embodiment'].includes(request.get('instrument')))url.searchParams.set('instrument',request.get('instrument'));
  if(request.get('magneticRelease')==='impulse')url.searchParams.set('magneticRelease','impulse');
  if(['calibrated','kinetic'].includes(request.get('feedback')))url.searchParams.set('feedback',request.get('feedback'));
  if(request.get('flightStudy')==='yoke')url.searchParams.set('flightStudy','yoke');
  if(['vector','tether','symbiosis','symbiosis2'].includes(request.get('yokeAuthority')))url.searchParams.set('yokeAuthority',request.get('yokeAuthority'));
  if(['plasma','force','resonance'].includes(request.get('fluxPresentation')))url.searchParams.set('fluxPresentation',request.get('fluxPresentation'));
  if(request.get('fluxAudio')==='1')url.searchParams.set('fluxAudio','1');
  if(['fluidity','intention'].includes(request.get('rideRefinement')))url.searchParams.set('rideRefinement',request.get('rideRefinement'));
  return canonical(url.searchParams);
 }
 // Explicit historical opt-out retains prior comparison allowlist.
 url.searchParams.set('mode','marrow');if(request.get('cockpit')==='1'){url.searchParams.set('cockpit','1');for(const k of ['resistance','fieldCamera','fieldLook','fieldSteering','anchor','anchorSteering','contactTracking','cockpitUI','stance','footprint','thumb','elastic'])if(request.has(k))url.searchParams.set(k,request.get(k));if(['gate','travel'].includes(request.get('liftMapping')))url.searchParams.set('liftMapping',request.get('liftMapping'));if(request.get('cockpitVersion')==='1')url.searchParams.set('cockpitVersion','1');if(['vehicle','camera'].includes(request.get('steering')))url.searchParams.set('steering',request.get('steering'));if(['single','dual','flow','levitation','field'].includes(request.get('touch')))url.searchParams.set('touch',request.get('touch'));}if(request.get('vehicle')==='vector'){url.searchParams.set('vehicle','vector');if(request.get('resolution')==='auto')url.searchParams.set('resolution','auto');if(request.get('terrain')==='adaptive')url.searchParams.set('terrain','adaptive');if(['review','slipstream','kinesis'].includes(request.get('flow')))url.searchParams.set('flow',request.get('flow'));if(request.get('flow')==='kinesis'&&request.get('kinesisRoute')==='diagonal')url.searchParams.set('kinesisRoute','diagonal');}url.searchParams.set('axisRegion','3');if(request.get('worldTour')==='1'){const regions={cranial:3,iliac:0,costal:1,dorsal:1,vertebral:1,lumbar:0},r=Object.hasOwn(regions,request.get('tourRegion'))?request.get('tourRegion'):'cranial';url.searchParams.set('worldTour','1');url.searchParams.set('tourRegion',r);url.searchParams.set('axisRegion',String(regions[r]));url.searchParams.set('cockpit','1');url.searchParams.set('thumb','tangent');url.searchParams.set('anchor','contact');url.searchParams.set('contactTracking','optical');url.searchParams.set('anchorSteering','screen');url.searchParams.set('cockpitUI','bare');url.searchParams.delete('terrain');url.searchParams.delete('flow');}url.searchParams.delete('presenceResume');if(request.get('rideProfile')==='historical')url.searchParams.set('rideProfile','historical');
 return true;
}
root.BodyMarrowProfile=Object.freeze({apply:canonical,entry,id:'convergence'});
if(root.location?.pathname.startsWith('/atlas/')){const u=new URL(root.location.href);if(canonical(u.searchParams)&&u.href!==root.location.href)root.history.replaceState(root.history.state,'',u);}
})(globalThis);
