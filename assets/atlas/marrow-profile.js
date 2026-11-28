/* CONVERGENCE 001 — sole canonical experimental URL profile; historical routes remain explicit. */
(function(root){'use strict';
function canonical(p){
 if(p.get("mode")!=="marrow"||p.get("rideProfile")==="historical"||!(p.get("worldTour")==="1"||p.get("rideProfile")==="convergence"))return false;
 const regions={cranial:3,iliac:0,costal:1,dorsal:1,vertebral:1,lumbar:0},r=Object.hasOwn(regions,p.get("tourRegion"))?p.get("tourRegion"):"cranial";
 for(const [k,v] of Object.entries({mode:"marrow",rideProfile:"convergence",worldTour:"1",tourRegion:r,source:"axis",axisMode:"regional",axisRegion:String(regions[r]),expedition:"1",nexus:"1",essence:"1",presence:"1",gravity:"1",vehicle:"vector",resolution:"auto",cockpit:"1",touch:"field",fieldSteering:"calm",thumb:"tangent",elastic:"recoil",anchor:"contact",contactTracking:"optical",anchorSteering:"screen",cockpitUI:"bare",steering:"vehicle"}))p.set(k,v);
 for(const k of ["terrain","flow","kinesisRoute","stance","footprint","cockpitVersion","presenceResume","fieldCamera","fieldLook","liftMapping","resistance"])p.delete(k);
 return true;
}
root.BodyMarrowProfile=Object.freeze({apply:canonical,id:'convergence'});
if(root.location?.pathname.startsWith('/atlas/')){const u=new URL(root.location.href);if(canonical(u.searchParams)&&u.href!==root.location.href)root.history.replaceState(root.history.state,'',u);}
})(globalThis);
