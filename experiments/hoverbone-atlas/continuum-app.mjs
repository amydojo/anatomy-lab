import {createSpatialTitles} from './spatial-titles.mjs';
import {createHorizonTitles} from './horizon-titles.mjs';
import {createComposedTitles} from './composed-titles.mjs';
import {createArtDirectedTitles} from './art-directed-titles.mjs';
import {createKineticDirector as createArtDirectedTrailer,noseInput} from './art-directed-trailer.mjs';
import {createKineticDirector as createKineticScoreTrailer} from './kinetic-score-trailer.mjs';
import {createKineticDirector as createTakeTrailer} from './take-gated-trailer.mjs';
import {rehearseTakes} from './take-gate.mjs';
import {gesture as takeInput} from './kinetic-score.mjs';
import {createKineticDirector as createComposedTrailer} from './composed-trailer.mjs';
import {createKineticDirector as createHorizonTrailer} from './horizon-trailer.mjs';
// HOVER BONE / ATLAS — anatomical freestyle and spatial memory.
// RIDER 002 (REINCARNATION 001, imported unchanged) is the sole locomotion authority on every
// territory and scale; AFTERBURN is its body; the anatomy is the architecture.
// Destinations: TERRITORY (anatomy, scale, spawn) · RIDE · IMPRINT (revisit, replay, export).
import { STEP, SCALE, SKIN, HOVER } from '../reincarnation/rider.mjs';
import {createResonantRider,CAPACITY,MIN_CHARGE} from './magnet-resonant-rider.mjs';
import {createRecoil,cancelRecoil,updateRecoil,liftRecoil} from '../caster-overdrive/recoil.mjs';
import * as classicVisual from '../caster-overdrive/resonance.mjs';
import * as regulation002 from './regulation.mjs';
import * as receptivity003 from './receptivity.mjs';
import * as alignment004 from './phase-alignment.mjs';
const requestedArm=(new URLSearchParams(location.search).get('phase')||'C').toUpperCase();
const phaseArm=['A','B','C'].includes(requestedArm)?requestedArm:'C';
const visualChoice=new URLSearchParams(location.search).get('visual');
const regulated=visualChoice!=='classic';
const aligned=visualChoice!=='classic'&&visualChoice!=='regulation'&&visualChoice!=='receptivity';
const regulatedVisual=visualChoice==='regulation'?regulation002:aligned?alignment004:receptivity003;
const {createResonance,resetResonance,advanceResonance,drawResonance}=regulated?regulatedVisual:classicVisual;
import { createRenderer, frameMatrix, COLORWAYS, getColorway, setColorway, BOARD_COLORWAYS, getBoardColorway, setBoardColorway, SIGNATURE_BOARDS, SIGNATURE_NOTES, selectWorldSignature, TRAIL_STYLES, getTrailStyle, setTrailStyle, TRAIL_EXPRESSIONS, getTrailExpression, setTrailExpression } from './eclipse-renderer.mjs';
import { linkEnergy, DEG } from '../caster/plant.mjs';
import { MATERIALS } from '../caster/afterburn.mjs';
import { afterburnPose, advanceSpin, rigFor } from '../hoverbone-afterburn/afterburn-pose.mjs';
import { TERRITORIES as sharedTerritories } from './territory.mjs';
import { TERRITORIES, loadTerritory, at, chooseAsset, namedSpawns, prepareSpawns, trial, evidence, PRESETS, PILOT, THORAX, AXIS, BASIN, PELVIS, GATE, SHOULDER_PARK, FEMUR_GATE, LEG_PARK, CRANIAL_GATE, CRANIAL_PARK, ARM_GATE, ARM_PARK, LEG_GATE, KNEE_PARK, HAND_GATE, HAND_PARK, FOOT_GATE, FOOT_PARK } from './continuum-play-territory.mjs';
import {createRide,shortBone,createMagnet,neighbors} from './continuum-play-territory.mjs';
Object.assign(sharedTerritories,TERRITORIES);
import { survey, validateSpawn, vertexNormals } from './terrain-intel.mjs';
import { createAtlasRecorder, anchorToWorld, SPACING, BREAK } from './continuum-spatial.mjs';
import { createStore } from './continuum-store.mjs';
import { createTrailLayer, fillLayer, ghostPoseAt } from './drawing.mjs';
import { fidelity } from './lines.mjs';
import { createImprint } from './imprint.mjs';
import { createContinuity,project } from './continuity.mjs';
import {createIgnition,ignitionVisual,buttonTarget,automaticRelease} from './face-value.mjs';
import {createDirector,copyCamera,drawInvitation,boundsOf} from './director.mjs';
import {createKineticDirector,createScore} from './kinetic-director.mjs';
import {createKineticDirector as createInvitationDirector} from './invitation-director.mjs';
import {createKineticDirector as createTrailerDirector,DURATION as TRAILER_DURATION} from './trailer-director.mjs';
import {createKineticDirector as createAuthoredTrailer} from './authored-trailer.mjs';
import {createKineticDirector as createFullTrailer,DURATION as FULL_TRAILER_DURATION} from './full-trailer.mjs';
import {createKineticDirector as createThresholdTrailer} from './threshold-trailer.mjs';
const launchParams=new URLSearchParams(location.search);
import {DURATION as CHROMATIC_DURATION,SCORE_OFFSET as CHROMATIC_OFFSET,CHAPTERS as CHROMATIC_CHAPTERS,cue as chromaticCue,intent as chromaticIntent,action as chromaticAction,lens as chromaticLens,chapterTitle as chromaticTitle} from './chromatic-performance.mjs';
import {createFilmOptics} from './chromatic-cinematography.mjs';
import {story as genesisStory} from './genesis.mjs';
import {createContactTrace,createTraceArtwork,studioView,selectTake} from './trace-studio.mjs';
const filmOptics=createFilmOptics(),filmTrace=createContactTrace();let filmShot=null,filmMark=false,filmMarkDecided=false,filmBirthVeil=null,filmHookArt=null,filmArtwork=null,filmHook=false,filmProfile=0;
let chromaticFilm=launchParams.get('film')==='chromatic',filmStarted=false,filmSound=false,filmTime=0,filmChapter=null,filmSwitch=false,filmExit=false,filmClear=0,filmExitAge=0,filmLastAttempt=-10,filmActionChapter='',filmAttemptCount=0;
const filmPrepared=new Map(),filmAdmissions=new Map(),filmTried=new Set(),filmEvidence={chapters:[],magnetRequests:0,magnetLaunches:0,landings:0,boosts:0,issues:[],cuts:[],audioEvents:[]};
const filmTerritory=k=>k==='hand'?HAND_PARK:k==='leg'?LEG_PARK:PILOT;
const installedApp=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const installedDefault=false;
const trailerParam=null;
const fullTrailer=trailerParam==='full';
import {viewLighting,installation,lightingProfile,cinematicGrade} from './overture-lighting.mjs';
const continuityGrade=new URLSearchParams(location.search).get('grade')!=='006';
let canonLighting=false;
let porcelainEnabled=({original:0,porcelain:1,night:2,exposure:3,spectral:4,eclipse:5})[new URLSearchParams(location.search).get('light')]??5;
const filmArrivalLight=porcelainEnabled;
let spectralReveal=new URLSearchParams(location.search).get('composition')==='reveal',revealMix=0;
let presentedLighting=null;
const thresholdTrailer=fullTrailer&&new URLSearchParams(location.search).get('ending')!=='003';
const spatialType=thresholdTrailer&&new URLSearchParams(location.search).get('type')!=='004';
const horizonType=spatialType&&new URLSearchParams(location.search).get('type')!=='005';
const composedType=horizonType&&new URLSearchParams(location.search).get('type')!=='horizon';
const artDirected=composedType&&new URLSearchParams(location.search).get('type')!=='006';
const kineticScore=artDirected&&new URLSearchParams(location.search).get('score')==='kinetic';
const takeSafety=kineticScore&&new URLSearchParams(location.search).get('take')!=='001';
const noseRescue=artDirected&&!kineticScore&&new URLSearchParams(location.search).get('nose')!=='original';
const spatialTitles=artDirected?createArtDirectedTitles():composedType?createComposedTitles():horizonType?createHorizonTitles():createSpatialTitles();
const reviewParam=new URLSearchParams(location.search).get('review');
const reviewAt=composedType&&reviewParam!==null&&Number.isFinite(Number(reviewParam))?Math.max(0,Math.min(95.7,Number(reviewParam))):null;
const trailerMode=trailerParam==='1'||fullTrailer;
const authoredTrailer=trailerMode&&new URLSearchParams(location.search).get('edit')!=='001';
import {chooseDeparture} from './invitation.mjs';
import {prepareDepartures,decideDeparture} from './departure.mjs';
const departureGate=new URLSearchParams(location.search).get('departure')!=='original';
let departureBank=null;
import {createLocalScore} from './local-score.mjs';
const invitationIntro=!['overture','kinetic','off'].includes(new URLSearchParams(location.search).get('intro'));
let demoTrace=[],departureEvidence=null,arrivalChanged=false,fullScenes={},arrivalTrails=null,arrivalAge=0,portalRig=null,portalContinuity=null,portalCam=null,portalActor=null;
const takeBanks={};
const trialYield=()=>new Promise(r=>setTimeout(r,0));
async function prepareTakes(world,candidates,at,arrival=false){return rehearseTakes({candidates,make:s=>createResonantRider({world:world.world,surface:world.surface,spawn:s}),input:takeInput,at,arrival,yieldWork:trialYield,limit:arrival?2:3});}
const kineticIntro=new URLSearchParams(location.search).get('intro')!=='overture';
const score=createScore(),localScore=createLocalScore(chromaticFilm?CHROMATIC_DURATION:fullTrailer?FULL_TRAILER_DURATION:trailerMode?TRAILER_DURATION:34,document.getElementById('scoreAudio'),chromaticFilm||fullTrailer?'./THE_FLOOR_IS_BREATHING_TRAILER_96S.mp3':null,chromaticFilm?CHROMATIC_OFFSET:0);let scoreGate=false,scoreBusy=false;let demoSpin=[0,0],demoDrawing=null,demoLast=[null,null],demoSeg=[0,0];
function clearDemo(adopted=false){if(adopted&&thresholdTrailer){arrivalTrails=demoDrawing;arrivalAge=0;}else if(demoDrawing)demoDrawing.forEach(x=>x.clear());demoDrawing=null;for(const scene of Object.values(fullScenes))scene.layers.forEach(x=>x.clear());fullScenes={};if(fullTrailer&&T)renderer.showBones(T.id+':'+anatomyQuality);score.silence();localScore.silence();}
function clearIntro(){spatialTitles.reset();document.body.classList.remove('overture');$('introCopy').style.opacity='0';$('introVeil').style.opacity='0';$('introPrompt').style.opacity='0';$('introSound').style.display='none';$('trailerTitle').style.opacity='0';directorFrame=null;score.silence();localScore.silence();scoreGate=false;$('scoreGate').hidden=true;}
import {KEY as INITIATION_KEY,shouldInitiate,shortDirector} from './public-initiation.mjs';
const introRequested=false; // Legacy multi-territory trailer stays disabled.
let publicInitiation=false;
const initiationRequested=()=>!chromaticFilm&&shouldInitiate({request:launchParams.get('intro'),seen:store(INITIATION_KEY),reduced:reducedMotion.matches,tour:tourMode});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let director=null,directorFrame=null,introLoading=introRequested&&!reducedMotion;
import { createWedgeWatch } from './wedge.mjs';
import { SHOT_LABEL } from './diagnostics.mjs';
import { metronome, heapMB, METRONOME_EVERY } from './perf.mjs';
import { QUALITIES, RENDER_LIFT_LOCAL, renderingPart } from './anatomy-lod.mjs';



const magnet=createMagnet();
import {createField} from './magnetic-field.mjs';
const field=createField(),fieldEnabled=new URLSearchParams(location.search).get('field')!=='off';
import {createPadInput} from './jump-intent.mjs';
const padInput=createPadInput();let padState={connected:false,nose:0,tail:0,jump:false};
import {createAirborneCamera,TIMING} from './airborne-pursuit.mjs';
import {createAntRuntime,drawAntMarker,CAMERA_CANON} from './ant-runtime.mjs';
import {createQuietCamera} from './quiet-camera.mjs';
const cameraQA=new URLSearchParams(location.search).get('cameraqa')==='1',cameraGuard=createQuietCamera({trace:cameraQA});
import {createTourCapture,validTourScale} from './world-tour.mjs';
import {inventoryFor} from './continuum-play-territory.mjs';
const antRuntime=createAntRuntime(),ant=antRuntime.camera;let antPath=[];
let anticipationTime=0;
const airCamera=createAirborneCamera({enabled:new URLSearchParams(location.search).get('pursuit')!=='off'}),airCamEnabled=new URLSearchParams(location.search).get('aircam')!=='off';
let landingFx=null;
const BUILD = 'HOVER BONE / CONTINUUM 018 / WORLD TOUR';
const tourParams=new URLSearchParams(location.search),tourMode=tourParams.get('tour')==='1';
let tourStorage;try{tourStorage=localStorage;}catch{}
const tour=createTourCapture({enabled:tourMode,storage:tourStorage,device:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio,cameraCanon:CAMERA_CANON}});
let territoryBusy=false,territoryReady=false;
const filmStage=launchParams.get('embodiment')==='1'&&window.parent!==window;
let filmStageActive=!filmStage,filmStageReady=false,filmStageFrames=0,filmStageAge=0,filmStageSize='',filmStageFailed=false,filmStageTried=new Set();
const filmSignal=(type,detail={})=>window.parent.postMessage({type:'hoverbone:embodiment:'+type,...detail},location.origin);
if(filmStage)addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='hoverbone:embodiment:activate'||!filmStageReady||filmStageActive||filmStageFailed)return;filmStageActive=true;acc=0;last=performance.now();padInput.reset();flash('FIND YOUR RHYTHM');filmSignal('active');});

const previousBuild = aligned?'HOVER BONE / RESONANCE 004 / '+phaseArm:visualChoice==='classic'?'HOVER BONE / RESONANCE 001':visualChoice==='regulation'?'HOVER BONE / RESONANCE 002':'HOVER BONE / RESONANCE 003';
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const status = (t) => { $('loadState').textContent = t; };
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if(!chromaticFilm)localStorage.setItem(k, v); } catch { return null; } };
const fmtScale = (s) => `${s < 1 ? s.toFixed(2) : s.toFixed(s % 1 ? 2 : 1)}×`;

// ---------------- thumbs: the accepted CASTER controls, unchanged ----------------
const canvas = $('arena');
for(const type of ['pointerdown','pointermove','pointerup','keydown','keyup'])addEventListener(type,e=>{if(chromaticFilm&&!e.target.closest?.('#scoreGate,#chromaticSkip')){e.stopImmediatePropagation();e.preventDefault();}},{capture:true});
const faceEnabled=new URLSearchParams(location.search).get('face')!=='off';
const ignition=createIgnition();let faceTarget=null,faceVisual=null,faceHalo=null;
let ignitionMode=faceEnabled&&(launchParams.get('ignition')==='manual'||(installedDefault&&!launchParams.has('ignition')))?'manual':'resonance';
const autoRelease=()=>automaticRelease(ignitionMode,resonanceEnabled);
let W = innerWidth, H = innerHeight, screen = 'ride';
const resonanceEnabled=new URLSearchParams(location.search).get('resonance')!=='off';
const recoil=createRecoil(),resonance=createResonance(phaseArm);let releaseSnapshot=null;
function clearResonance(){cancelRecoil(recoil);resetResonance(resonance);releaseSnapshot=null;}
addEventListener('resize', () => { W = innerWidth; H = innerHeight;clearResonance(); });
const thumbs = [0, 1].map(() => ({ id: null, ax: 0, ay: 0, px: 0, y: 0, u: 0, active: false, fade: 0 }));
const keys = {};
const travel = () => clamp(H * 0.15, 56, 120);
let touched = false;
function firstTouch() { if (touched) return; touched = true; setTimeout(() => $('hint').classList.add('gone'), 2200); }
canvas.addEventListener('pointerdown', (e) => {
  if (screen !== 'ride'||territoryBusy||introLoading||scoreGate||launchSelectionActive) return;
  if(antRuntime.pointerDown(e,canvas))return;
  const allowFace=faceAllowed();director?.touch();
  e.preventDefault();
  if(ignition.begin(e,faceTarget,allowFace,performance.now())){try{canvas.setPointerCapture(e.pointerId);}catch{}return;}
  const i = e.clientX >= W / 2 ? 0 : 1, t = thumbs[i];
  if (t.id !== null) return;
  if(recoil.pending)cancelRecoil(recoil);
  t.id = e.pointerId; t.ax = e.clientX; t.ay = e.clientY; t.px=e.clientX; t.y = e.clientY; t.u = 0; t.active = true; t.fade = 1;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  firstTouch();
});
canvas.addEventListener('pointermove', (e) => {
  if(antRuntime.pointerMove(e,W,H))return;
  if(ignition.move(e)){e.preventDefault();return;}
  for (const t of thumbs) { if (t.id !== e.pointerId) continue; e.preventDefault(); t.px=e.clientX; t.y = e.clientY; t.u = clamp((t.ay - t.y) / travel(), -1, 1); }
});
const lift = (e) => {
 if(antRuntime.pointerEnd(e))return;
 if(ignition.finish(e,performance.now(),faceAllowed(),()=>requestLaunch('face-value')))return;
 const t=thumbs.find(t=>t.active&&t.id===e.pointerId);if(!t)return;
 if(e.type==='pointerup'&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){t.px=e.clientX;t.y=e.clientY;}
 const event=autoRelease()?liftRecoil(recoil,thumbs,e.pointerId,e.type,Math.min(W,H),canRelease(),performance.now()):null;
 t.id=null;t.active=false;t.u=0;
 if(event?.type==='pending')recorder.event('recoil-lift-first',{depth:event.depth});
 if(event?.type==='release')requestLaunch('recoil-lift',event);
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, lift);
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.sheet, #launchSelection .ls-scroll')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());
canvas.addEventListener('wheel',e=>{if(ant.state.explore){e.preventDefault();ant.zoomBy(Math.exp(-e.deltaY*.002),e.clientX/W,e.clientY/H);}},{passive:false});
canvas.addEventListener('contextmenu',e=>{if(ant.state.explore)e.preventDefault();});
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input')) return; if(scoreGate||launchSelectionActive)return; keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) { director?.touch(); e.preventDefault(); firstTouch(); } });
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => {magnet.cancel('blur');padInput.reset();interruptRelease('blur'); for (const k in keys) keys[k] = false; for (const t of thumbs) { t.id = null; t.active = false; } });
function readInput() {
  if(chromaticFilm)return filmExit?chromaticIntent(CHROMATIC_DURATION,false,false,false):chromaticIntent(filmTime,!!rider?.airborne,!!rider?.m.overdrive.boost,magnet.state.state==='locking',filmProfile);
  if (screen !== 'ride'||ant.state.explore) return [{ engaged: false, u: 0 }, { engaged: false, u: 0 }];
  const kn = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), kt = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const n = thumbs[0], t = thumbs[1],pn=kn||padState.nose,pt=kt||padState.tail;
  return [{ engaged: n.active || !!pn, u: n.active ? n.u : pn }, { engaged: t.active || !!pt, u: -(t.active ? t.u : pt) }];
}

// ---------------- world state ----------------
const env = () => ({ VHF: globalThis.BodyVHF, Marrow: globalThis.BodyMarrow, MarrowRide: globalThis.BodyMarrowRide, MarrowSurface: globalThis.BodyMarrowSurface,
  fetchBytes: async (path) => { const r = await fetch(path, { credentials: 'same-origin' }); if (!r.ok) throw Error(`${path} · HTTP ${r.status}`); return r.arrayBuffer(); } });
let schoolReport=null;
let qualification = null, renderer, rider, rig, continuity, cutaway = 0, rigCut = false, T = null, wedge = createWedgeWatch(), loadedBones = null, spawns = [], spawn = null, presetName = '';
function faceAllowed(){return faceEnabled&&!!rider&&screen==='ride'&&!director?.active&&!introLoading&&!scoreGate&&!thumbs.some(t=>t.active)&&!recoil.pending&&canRelease();}
function canRelease(){return !ant.state.explore&&magnet.state.state!=='locking'&&!!rider&&!rider.airborne&&screen==='ride'&&resonanceEnabled&&rider.m.overdrive.enabled&&!rider.m.overdrive.boost&&rider.m.overdrive.stored>=MIN_CHARGE&&rider.speed()<8;}
function requestLaunch(source,profile){
 if(!canRelease()||!rider.launch(profile))return false;
 cancelRecoil(recoil);
 const r=rider.m.overdrive;
 releaseSnapshot=profile?.points?{points:profile.points.map(p=>[...p]),depth:profile.depth}:null;
 recorder.event('overdrive-launch',{source,stored:r.stored,allocated:r.remaining,powerScale:r.powerScale,depth:profile?.depth??1,liftGap:profile?.liftGap??null,speed:rider.speed(),count:r.launches,territory:T.id,scale:T.scale});
 return true;
}
function interruptRelease(reason){
 ignition.reset();faceTarget=null;clearResonance();
 if(rider?.m.overdrive.boost){rider.cancelDischarge();recorder.event('overdrive-interrupt',{reason,stored:rider.m.overdrive.stored});}
}
$('chargeBtn').onclick=()=>requestLaunch('tap');
// Transfer is a separate practice reservoir. Normal CASTER and its earned charge remain intact.
let schoolAttempts=0,selectedTarget=null,selectedFrom=null,lockStarted=0;
function beginMagneticFlight(result){
 if(chromaticFilm)filmEvidence.magnetLaunches++;
 antPath=result.path||[];
 if(fieldEnabled)field.begin(result,magnet.preview,performance.now());
 if(false&&airCamEnabled&&cam.target&&cam.marrowBasis)airCamera.begin(result.path,result.duration,cam,T.world,rider.visual().p);
 clearResonance();ignition.reset();faceTarget=null;
 recorder.begin(rider,readInput(),{dt:STEP,cam,camMode:cameraIndex,spin,body});
 recorder.event('transfer-launch',{from:result.from,to:result.to,duration:result.duration,magnetic:true,practice:true});

 for(const d of drawState){d.last=null;d.seg++;}
 schoolAttempts++;selectedTarget=null;tour.event('launch');
 flash('TRANSFER · '+shortBone(result.from)+' → '+shortBone(result.to));
}
function currentTargets(){
 if(!rider||rider.airborne)return [];
 const from=rider.currentBone();
 if(from!==selectedFrom){selectedFrom=from;selectedTarget=null;}
 return neighbors(T,rider);
}
function queueJump(source){
 if(!rider||territoryBusy||screen!=='ride'||ant.state.explore||director?.active||rider.airborne||introLoading||scoreGate||launchSelectionActive)return;
 if(magnet.state.state==='locking'){magnet.cancel();flash('MAGNET RELEASED');return;}
 if(rider.m.overdrive.boost){rider.cancelDischarge();clearResonance();}
 currentTargets();cancelRecoil(recoil);clearResonance();
 lockStarted=performance.now();acc=0;tour.event('request');
 if(magnet.start(T,rider,selectedTarget))flash('MAGNETIC LOCK · HOLDING POSITION');
 else flash(magnet.state.why);
}
const jumpBtn=$('transferBtn');
jumpBtn.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();e.stopPropagation();queueJump('touch');});
jumpBtn.addEventListener('click',e=>{if(e.detail===0)queueJump('accessible-click');});
$('magnetTarget').onclick=()=>{if(!rider||rider.airborne||magnet.state.state==='locking')return;const targets=currentTargets().map(t=>t.id),i=targets.indexOf(selectedTarget);selectedTarget=targets.length&&i<targets.length-1?targets[i+1]:null;};
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.target.closest?.('input,textarea,button,select')&&screen==='ride'){e.preventDefault();queueJump('keyboard');}});
const body = 'AFTERBURN';   // ATLAS rides AFTERBURN; the VECTOR comparison stays in the AFTERBURN preview
const cam = { width: W, height: H, frameSpan: 3.25 };
const camInput = { anchor: 'contact', contactTracking: 'optical', lookahead: true, footprintRest: false, field: false, sync: false, calm: false, fieldManual: false, steering: false, x: 0, y: 0 };
const CAMERAS = [{ label: 'CINEMA', mode: 'STEADY', anchor: 'contact' }, { label: 'CHASE', mode: 'CHASE', anchor: 'contact' }, { label: 'IMMERSIVE', mode: 'IMMERSIVE', anchor: '' }];
let cameraIndex = 0;
function applyCamera() { const c = CAMERAS[cameraIndex]; camInput.anchor = c.anchor; rig.setMode(c.mode); $('camBtn').textContent = 'RIDE · STEADY'; }
const PORTRAIT_LIFT = 0.085;
// ?shot=a | ?shot=b chooses the presentation for a comparison; otherwise the last choice, B by default.
let shotMode = (() => { const q = new URLSearchParams(location.search).get('shot'); if (q && /^[ab]$/i.test(q)) return q.toUpperCase(); const st = store('continuum003.shot'); return st === 'A' ? 'A' : 'B'; })();

const storeReady = createStore();
let archivePending=0,archiveError='',archiveLastSaved=null;
const archiveWrites=new Set();
function persistRide(rec,final=false){
  if(chromaticFilm)return Promise.resolve();
  archivePending++;
  const write=storeReady.then(st=>st.putRide(rec)).then(result=>{
    if(result?.stale)return;
    if(result?.persistent){archiveLastSaved=rec.summary.id;archiveError='';}
    else archiveError=result?.error||'Ride is in session memory only';
  }).catch(e=>{archiveError=e?.message||'Ride save failed';console.error('Archive save',e);}).finally(()=>{
    archivePending=Math.max(0,archivePending-1);
    if(imprint&&screen==='imprint')imprint.refresh();
    archiveWrites.delete(write);
    if(final&&archiveError)flash('RIDE NOT SAVED TO DEVICE · OPEN ARCHIVE');
  });
  archiveWrites.add(write);return write;
}
const recorder = createAtlasRecorder({
  getConfig: () => ({ preset: 'rider002', label: 'RIDER 002', hz: 240, dt: STEP, params: { ...rider.m.p }, body, terrain: T ? `${T.def.name} / ${T.def.feature}` : '', names: { [T.def.part]: T.def.name }, build: BUILD, spawn: { name: spawn ? spawn.name : '' } }),
  getTerritory: () => T,
  onCheckpoint: (rec) => { persistRide(rec); },
  deferCheckpoints: true,
  onEnd: (rec) => { persistRide(rec,true); },
});

// live drawing of this session (both casters, whole session, bounded rendering)
let drawing = null, drawState = [{ last: null, seg: 0 }, { last: null, seg: 0 }], sessionTime = 0;
const ORANGE = [0.98, 0.45, 0.11], ORCHID = [0.95, 0.12, 0.54], IVORY = [0.94, 0.9, 0.84], INK = [0, 0, 0];
function resetDrawing() {
  if(chromaticFilm){filmTrace.reset();filmArtwork?.dispose();filmArtwork=null;filmMark=false;filmMarkDecided=false;}
  if (drawing) drawing.forEach((l) => l.clear());
  const filmWidth=chromaticFilm&&!filmExit?.00135:.0006;
  drawing = [createTrailLayer(renderer, { color: ORANGE, alpha: 0.42, width:filmWidth,lift: trailLift() }), createTrailLayer(renderer, { color: ORCHID, alpha: 0.42,width:filmWidth,lift: trailLift() })];
  drawState = [{ last: null, seg: 0 }, { last: null, seg: 0 }]; sessionTime = 0;
}
function feedDrawing() {
  rider.regions().forEach((g, i) => {
    const s = drawState[i];
    if (!g.supported) { if (s.last) { s.last = null; s.seg++; } return; }
    if (s.last) { const d = Math.hypot(...sub(g.point, s.last)); if (d > BREAK * SPACING) s.seg++; else if (d < SPACING) return; }
    drawing[i].add(g.point, g.normal, sessionTime, s.seg); if(chromaticFilm)filmTrace.add(i,g.point,g.normal,sessionTime,s.seg); s.last = g.point;
  });
}

// ---------------- territory ----------------
const boneModel = (s) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
async function enterTerritory(id, scale, spawnName = null, explicitSpawn = null) {
  if(territoryBusy)throw Error('A territory is already loading');
  territoryBusy=true;
  if(tourMode){tour.begin(id,scale,TERRITORIES[id]?inventoryFor(id).length:null);tour.stage('loading specimen');}
  const veil=$('loader');veil.classList.remove('done');veil.classList.add('veil');
  if(tourMode&&$('tourAbort'))$('tourAbort').hidden=territoryReady;
  try {
    if(!qualification?.territories[id]?.admitted||!Number.isFinite(scale)||scale<4||scale>16)throw Error('Experimental scale outside 4–16');
    status('Loading specimen');
    const candidate=chromaticFilm&&filmPrepared.has(id)&&filmPrepared.get(id).scale===scale?filmPrepared.get(id):at(await loadTerritory(id,{...env(),onProgress:status}),scale);
    status('Validating bone spawns');tour.stage('validating spawns');
    const nextSpawns=await prepareSpawns(candidate,status);
    if(!nextSpawns.length)throw Error('No validated bone spawn at '+fmtScale(scale));
    const ordered=nextSpawns.slice().sort((a,b)=>Number(b.name===spawnName)-Number(a.name===spawnName));
    if(explicitSpawn){const h=candidate.world.ray(add(explicitSpawn.point,mul(explicitSpawn.normal,.006)),mul(explicitSpawn.normal,-1),.025);if(h){const sp={...explicitSpawn,id:h.id,point:h.point,normal:h.normal};if(validateSpawn(candidate,sp).ok)ordered.unshift({name:sp.name||'LINE START',spawn:sp});}}
    let chosen=null;
    status('Testing contact with RIDER 002');tour.stage('first-contact trial');
    for(const s of ordered){
      const check=trial(candidate,s.spawn);
      if(check.maxIntrusion<=0&&check.supported&&Number.isFinite(check.displacement)){chosen=s;break;}
    }
    if(!chosen)throw Error('No candidate passed the first-contact clearance test');
    if(rider){interruptRelease('territory');recorder.end(rider,'scale change');}
    territoryReady=false;T=candidate;spawns=nextSpawns;spawn={...chosen.spawn,name:chosen.name};
    if(loadedBones!==id){renderer.clearBones();loadedBones=id;}
    status('Shading matched specimen');tour.stage('shading specimen');
    await applyAnatomy('FULL');
    store('continuum018.territory',JSON.stringify({id,scale,spawn:chosen.name}));
    reset();if(ghost)rebuildGhost();
    syncWhere();territoryReady=true;veil.classList.add('done');veil.classList.remove('veil');if($('tourAbort'))$('tourAbort').hidden=true;tour.admitted(T.id,T.bones.length,T.triangles);return T;
  }catch(e){
    tour.failed(e);status('Unavailable · '+e.message);console.error(e);
    if(territoryReady&&rider){veil.classList.add('done');veil.classList.remove('veil');}
    else if(tourMode&&$('tourAbort'))$('tourAbort').hidden=false;
    throw e;
  }finally{territoryBusy=false;acc=0;last=performance.now();tour.pause();}
}
function syncWhere() {
  const q = qualification?.territories?.[T.id];
  presetName = q ? (Object.entries(q.presets).find(([, v]) => Math.abs(v - T.scale) < 1e-9)?.[0] || 'CUSTOM') : '';
  $('where2').textContent = `${T.def.name} · ${T.bones.length} BONES · ${fmtScale(T.scale)}`;
  $('terrain').textContent = `${T.def.name} · ${fmtScale(T.scale)}`;
  document.body.classList.toggle('single-tooth',false);
}

function reset() {
  cameraGuard.suspend();
  antRuntime.reset();antPath=[];airCamera.reset();field.reset();magnet.cancel('reset');selectedTarget=null;selectedFrom=null;padInput.reset();landingFx=null;
  if(arrivalTrails){arrivalTrails.forEach(x=>x.clear());arrivalTrails=null;}
  clearResonance();
  rider = createRide(T,spawn,{enabled:resonanceEnabled});
  rig = globalThis.BodyMarrowSurface.rig(rider.visual(), T.world);
  continuity = createContinuity(T.world, { coupled: shotMode === 'B' ? 1 : 0 });
  wedge.reset(); document.body.classList.remove('wedged'); cutaway = 0;
  applyCamera();
  lastRejected = 0; flashUntil = 0; spin = [0, 0]; shade = null;
  resetDrawing();
}

// ---------------- ghost (read-only playback) ----------------
let ghost = null;   // { label, sp, fid, t, playing, articulated, layers }
function setGhost(src, label) {
  const sp = src.spatial;
  if (!sp) { flash('This recording has no spatial record'); return; }
  ghost = { label, sp, src, t: 0, playing: true, articulated: true, layers: null, fid: null };
  rebuildGhost();
  $('ghostbar').classList.add('on');
}
function rebuildGhost() {
  if (!ghost) return;
  if (ghost.layers) ghost.layers.forEach((l) => l.clear());
  ghost.fid = fidelity(ghost.sp.identity, T);
  ghost.layers = [createTrailLayer(renderer, { color: ORANGE, alpha: 0.7, width: 0.0005, lift: trailLift() }), createTrailLayer(renderer, { color: ORCHID, alpha: 0.7, width: 0.0005, lift: trailLift() })];
  if (ghost.fid.remap) ghost.sp.contacts.forEach((c, i) => fillLayer(ghost.layers[i], c, { T, part: T.def.part, remap: !ghost.fid.exact }));
  ghost.duration = ghost.sp.pose.t[ghost.sp.pose.t.length - 1] || 0;
  const tag = ghost.fid.exact ? '<b>EXACT</b>' : ghost.fid.remap ? '<b style="color:var(--orchid)">REMAPPED</b>' : '<b style="color:var(--dim)">ELSEWHERE</b>';
  $('ghostLabel').innerHTML = `GHOST · ${ghost.label}`;
  $('ghostMode').disabled = !ghost.fid.exact;
  $('ghostMode').textContent = ghost.fid.exact && ghost.articulated ? 'BODY' : 'TRAIL';
}
function clearGhost() { if (ghost && ghost.layers) ghost.layers.forEach((l) => l.clear()); ghost = null; $('ghostbar').classList.remove('on'); }
$('ghostPlay').onclick = () => { if (!ghost) return; if (ghost.t >= ghost.duration) ghost.t = 0; ghost.playing = !ghost.playing; };
$('ghostRestart').onclick = () => { if (ghost) { ghost.t = 0; ghost.playing = true; } };
$('ghostScrub').oninput = (e) => { if (ghost) { ghost.t = (e.target.value / 1000) * ghost.duration; ghost.playing = false; } };
$('ghostMode').onclick = () => { if (ghost && ghost.fid.exact) { ghost.articulated = !ghost.articulated; $('ghostMode').textContent = ghost.articulated ? 'BODY' : 'TRAIL'; } };
$('ghostClose').onclick = clearGhost;


// Preload isolated scene assets before the audio gate. Keep the player on
// the original cranial world; missing secondary scenes fail back to that world.
async function prepareTrailerScenes(){
 const scenes={};
 for(const [id,scale,preferred] of [['femur',1,'ANTERIOR CREST'],['ilium',3,'FOSSA']]){
  try{
   const q=qualification.territories[id];if(!q?.admitted||scale<q.min||scale>q.max)continue;
   status('Preparing trailer · '+id.toUpperCase());
   const world=at(await loadTerritory(id,{...env(),onProgress:status}),scale);
   const candidates=await prepareSpawns(world,status),chosen=candidates.find(x=>x.name===preferred)||candidates[0];
   if(!chosen)continue;
   const actor=createResonantRider({world:world.world,surface:world.surface,spawn:chosen.spawn});
   const key=id+':FULL';if(!renderer.hasBones(key)){renderer.showBones(key);for(const p of world.parts)renderer.addBone(p,vertexNormals(p));}
   const layers=[createTrailLayer(renderer,{color:ORANGE,alpha:.78,width:.0014,lift:.0007}),createTrailLayer(renderer,{color:ORCHID,alpha:.78,width:.0014,lift:.0007})];
   const trace=[],spins=[0,0],previous=[null,null],segments=[0,0];
   if(takeSafety){status('Rehearsing '+id.toUpperCase());takeBanks[id]=await prepareTakes(world,candidates.filter(s=>s!==chosen).concat([chosen]),id==='femur'?48:66);}
   scenes[id]={id,T:world,actor,key,layers,spin:spins,getTrail:()=>trace,onCut:()=>{for(let i=0;i<2;i++){previous[i]=null;segments[i]++;spins[i]=0;}},onStep:(a,dt,k)=>{
    advanceSpin(spins,a.m,dt);if(k%6!==0)return;
    a.regions().forEach((g,i)=>{if(!g.supported){if(previous[i])segments[i]++;previous[i]=null;return;}if(previous[i]){const d=Math.hypot(...sub(g.point,previous[i]));if(d<SPACING)return;if(d>BREAK*SPACING)segments[i]++;}layers[i].add(g.point,g.normal,takeSafety?k/240:a.m.time,segments[i]);if(trace.length<12000)trace.push([...g.point]);previous[i]=g.point;});
   }};
  }catch(e){console.warn('Trailer scene unavailable',id,e);}
  finally{renderer.showBones(T.id+':'+anatomyQuality);}
 }
 return scenes;
}

// ---------------- boot ----------------
let imprint = null;
async function boot() {
  try {
    renderer = createRenderer(canvas, { profileGpu: new URLSearchParams(location.search).get('perf') === 'gpu' });
    renderer.setPorcelain(porcelainEnabled);
    renderer.setAfterburn(rigFor((await import('../caster/plant.mjs')).presetParams('rider002')), MATERIALS);
    if(introLoading)document.body.classList.add('cinematic-load');
    status('Loading territories');
    const requested=new URLSearchParams(location.search).get('territory');const selected=requested==='pilot'?PILOT:requested==='thorax'?THORAX:requested==='axis'?AXIS:requested==='pelvis'?PELVIS:requested==='basin'?BASIN:requested==='shoulder-park'?SHOULDER_PARK:requested==='shoulder-gate'?GATE:requested==='leg-park'?LEG_PARK:requested==='femur-gate'?FEMUR_GATE:requested==='cranial-park'?CRANIAL_PARK:requested==='cranial-gate'?CRANIAL_GATE:requested==='arm-park'?ARM_PARK:requested==='arm-gate'?ARM_GATE:requested==='knee-park'?KNEE_PARK:requested==='leg-gate'?LEG_GATE:requested==='hand-gate'?HAND_GATE:requested==='hand-park'?HAND_PARK:requested==='foot-gate'?FOOT_GATE:requested==='foot-park'?FOOT_PARK:await chooseAsset(status);

    qualification={territories:Object.fromEntries(Object.keys(TERRITORIES).map(id=>[id,{admitted:true,min:4,max:16,default:'PARK',presets:PRESETS,measured:[],spawns:[],source:'BoneHub VHF · CC BY 4.0 · source-space experimental layout; registration unverified'}]))};
    const saved = (() => { try { return new URLSearchParams(location.search).has('territory')?null:JSON.parse(store('continuum018.territory') || 'null'); } catch { return null; } })();
    const ok = saved && qualification.territories[saved.id]?.admitted && saved.scale >= qualification.territories[saved.id].min && saved.scale <= qualification.territories[saved.id].max;
    if(introLoading){
      await enterTerritory('cranium',3,'VERTEX');
      cam.width=W;cam.height=H;const shot=rider.visual();rig.step(shot,camInput,1/60,null,cam);continuity.apply(cam,null,shot,1/60,[rider.board().gimbal]);if(H>W)cam.anchorY-=PORTRAIT_LIFT;
      if(kineticIntro){
        const demoSpawn=invitationIntro?(spawns.find(s=>s.name==='FRONTAL')?.spawn||spawn):spawn;
        const actor=createResonantRider({world:T.world,surface:T.surface,spawn:demoSpawn});
        demoTrace=[];departureEvidence=null;
        demoSpin=[0,0];demoLast=[null,null];demoSeg=[0,0];
        demoDrawing=[createTrailLayer(renderer,{color:ORANGE,alpha:.78,width:.0014,lift:trailLift()}),createTrailLayer(renderer,{color:ORCHID,alpha:.78,width:.0014,lift:trailLift()})];
        if(takeSafety){const loader=$('loader');loader.classList.remove('done');loader.classList.add('veil');status('Rehearsing cranial takes');takeBanks.cranium=await prepareTakes(T,spawns.filter(s=>s.spawn!==demoSpawn).concat(spawns.filter(s=>s.spawn===demoSpawn)),4);if(reviewAt===null||reviewAt>=88){status('Qualifying arrival takes');takeBanks.arrival=await prepareTakes(T,spawns.filter(s=>s.name==='VERTEX'||s.name==='PARIETAL').concat(spawns.filter(s=>s.name!=='VERTEX'&&s.name!=='PARIETAL')),84,true);}}
        if(noseRescue&&(reviewAt===null||reviewAt>=39.5)){status('Rehearsing cranial continuation');takeBanks.nose=await rehearseTakes({candidates:spawns.filter(s=>['VERTEX','PARIETAL','FRONTAL'].includes(s.name)),make:s=>createResonantRider({world:T.world,surface:T.surface,spawn:s}),input:noseInput,at:40,limit:3,yieldWork:trialYield});}
        if(fullTrailer&&(reviewAt===null||reviewAt>=44))fullScenes=await prepareTrailerScenes();
        if(departureGate&&artDirected&&!kineticScore&&(reviewAt===null||reviewAt>=88)){status('Preparing arrival');departureBank=prepareDepartures(T,spawns,s=>createResonantRider({world:T.world,surface:T.surface,spawn:s},{enabled:resonanceEnabled}),validateSpawn);}
        director=(takeSafety?createTakeTrailer:kineticScore?createKineticScoreTrailer:artDirected?createArtDirectedTrailer:composedType?createComposedTrailer:horizonType?createHorizonTrailer:thresholdTrailer?createThresholdTrailer:fullTrailer?createFullTrailer:authoredTrailer?createAuthoredTrailer:trailerMode?createTrailerDirector:invitationIntro?createInvitationDirector:createKineticDirector)({T,actor,scenes:fullScenes,ride:copyCamera(cam),onDispose:clearDemo,getTrail:()=>demoTrace,spatialType,takeBanks,noseRescue,noseBank:takeBanks.nose?.takes||[],getFallbackActor:()=>rider,
          onTake:(scene,t,take)=>{if(scene.id==='cranium'){demoLast=[null,null];demoSeg=demoSeg.map(x=>x+1);demoSpin=[0,0];portalRig=null;portalActor=null;}else scene.onCut?.();},
          getLiveCamera:(a,dt,live)=>{
            if(!portalRig||(takeSafety&&portalActor!==a)){portalActor=a;portalRig=globalThis.BodyMarrowSurface.rig(a.visual(),T.world);portalRig.setMode(CAMERAS[cameraIndex].mode);portalContinuity=createContinuity(T.world,{coupled:shotMode==='B'?1:0});portalCam=copyCamera(live);}
            portalCam.width=W;portalCam.height=H;const shot=a.visual(),cut=portalRig.step(shot,{...camInput,steering:false},Math.max(dt,1/240),null,portalCam);
            portalContinuity.apply(portalCam,cut,shot,Math.max(dt,1/240),[a.board().gimbal,...a.board().decks.map(d=>d.pod)]);
            if(H>W)portalCam.anchorY-=PORTRAIT_LIFT;return copyCamera(portalCam);
          },
          onAdopt:(a,close,route,evidence)=>{
            if(departureGate&&departureBank&&artDirected&&!kineticScore){
              const decision=decideDeparture(a,s=>createResonantRider({world:T.world,surface:T.surface,spawn:s},{enabled:resonanceEnabled}),departureBank,route);
              if(decision.kind==='qualified-spawn'){
                spawn={...decision.chosen.spawn};reset();syncWhere();acc=0;const shot=rider.visual();rig.step(shot,camInput,1/60,null,cam);continuity.apply(cam,null,shot,1/60,[rider.board().gimbal]);if(H>W)cam.anchorY-=PORTRAIT_LIFT;arrivalChanged=true;
                departureEvidence={...evidence,adopted:false,fallback:true,kind:decision.kind,name:decision.chosen.name,test:decision.test,qualification:decision.chosen.results,camera:copyCamera(cam)};return departureEvidence;
              }
              if(decision.kind==='unavailable'){departureEvidence={...evidence,adopted:false,fallback:true,kind:'unavailable',test:decision.test,camera:copyCamera(cam)};arrivalChanged=true;return departureEvidence;}
              evidence={...evidence,kind:decision.kind,qualification:decision.test};
            }
            // Same mechanical actor, same support, same articulation and velocity.
            rider=a;rig=portalRig;continuity=portalContinuity;spin=demoSpin.slice();acc=0;clearResonance();wedge.reset();shade=null;flashUntil=0;lastRejected=rider.stats.rejected;
            resetDrawing();Object.assign(cam,copyCamera(close));arrivalChanged=true;
            departureEvidence={...evidence,route,adopted:true,pose:rider.pose()};return departureEvidence;
          },onArrival:()=>{
          const chosen=chooseDeparture(T,spawns,demoTrace,validateSpawn);departureEvidence=chosen?{name:chosen.spawn.name,target:chosen.target,clearance:chosen.clearance,probedPoints:chosen.probedPoints}:null;
          if(!chosen)return null;
          spawn={...chosen.spawn};reset();syncWhere();acc=0;
          const shot=rider.visual();rig.step(shot,camInput,1/60,null,cam);continuity.apply(cam,null,shot,1/60,[rider.board().gimbal]);if(H>W)cam.anchorY-=PORTRAIT_LIFT;
          arrivalChanged=true;return {camera:copyCamera(cam),route:departureEvidence};
        },onStep:(a,dt,k)=>{
          advanceSpin(demoSpin,a.m,dt);if(k%6!==0)return;
          a.regions().forEach((g,i)=>{if(!g.supported){if(demoLast[i])demoSeg[i]++;demoLast[i]=null;return;}if(demoLast[i]){const d=Math.hypot(...sub(g.point,demoLast[i]));if(d<SPACING)return;if(d>BREAK*SPACING)demoSeg[i]++;}demoDrawing[i].add(g.point,g.normal,takeSafety?k/240:a.m.time,demoSeg[i]);if(invitationIntro&&demoTrace.length<12000)demoTrace.push([...g.point]);demoLast[i]=g.point;});
        }});
        if(reviewAt!==null){scoreGate=false;$('scoreGate').hidden=true;}else if(invitationIntro){if(trailerMode){$('scoreStatus').textContent=fullTrailer?'Choose a soundtrack for the 96-second trailer.':'Choose a soundtrack for the 48-second trailer.';$('scoreStart').textContent='PLAY TRAILER';$('scoreSilent').textContent='WATCH SILENTLY';$('scoreGate').querySelector('small').textContent=fullTrailer?'MAPO DOFU™ INDUSTRIES / ATLAS REVEAL':'MAPO DOFU™ INDUSTRIES / TRAILER';}scoreGate=true;$('scoreGate').hidden=false;localScore.restore().then(()=>{if(localScore.ready&&scoreGate&&!scoreBusy){$('scoreStatus').textContent=localScore.hosted?'Original soundtrack ready.':localScore.name+' · saved on this device';$('scoreAudio').hidden=localScore.hosted;$('scoreStart').disabled=false;if(localScore.hosted)$('scoreFile').hidden=true;}});}else $('introSound').style.display='block';
      }else director=createDirector({T,pose:rider.pose(),ride:copyCamera(cam)});
      document.body.classList.add('overture','director-enabled');
      document.body.classList.add('experience');
      introLoading=false;
    }else {const id=chromaticFilm?HAND_PARK:ok?saved.id:selected;const order=[id,...(id===FOOT_GATE?[FOOT_PARK,HAND_PARK,LEG_GATE,KNEE_PARK,ARM_GATE,ARM_PARK,CRANIAL_GATE,CRANIAL_PARK,FEMUR_GATE,LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===FOOT_PARK?[KNEE_PARK,LEG_PARK,PELVIS,PILOT]:id===HAND_GATE?[HAND_PARK,LEG_GATE,KNEE_PARK,ARM_GATE,ARM_PARK,CRANIAL_GATE,CRANIAL_PARK,FEMUR_GATE,LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===HAND_PARK?[ARM_PARK,SHOULDER_PARK,THORAX,PILOT]:id===LEG_GATE?[KNEE_PARK,ARM_GATE,ARM_PARK,CRANIAL_GATE,CRANIAL_PARK,FEMUR_GATE,LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===KNEE_PARK?[LEG_PARK,PELVIS,PILOT]:id===ARM_GATE?[ARM_PARK,CRANIAL_GATE,CRANIAL_PARK,FEMUR_GATE,LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===ARM_PARK?[SHOULDER_PARK,THORAX,PILOT]:id===CRANIAL_GATE?[CRANIAL_PARK,FEMUR_GATE,LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===CRANIAL_PARK?[AXIS,THORAX,PILOT]:id===FEMUR_GATE?[LEG_PARK,GATE,SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===LEG_PARK?[PELVIS,PILOT]:id===GATE?[SHOULDER_PARK,BASIN,AXIS,THORAX,PILOT]:id===SHOULDER_PARK?[THORAX,PILOT]:id===BASIN?[PELVIS,AXIS,THORAX,PILOT]:id===AXIS?[THORAX,PILOT]:id===THORAX?[PILOT]:id===PELVIS?[PILOT]:[])];let failure=null;for(const next of order){try{await enterTerritory(next,next===id?(tourMode?validTourScale(tourParams.get('scale')):ok?saved.scale:8):8,next===id&&ok?saved.spawn:null);failure=null;break;}catch(e){failure=e;evidence.fullFallback=e.message;console.warn('Territory unavailable',next,e);}}if(failure)throw failure;}
    $('loader').classList.remove('done');$('loader').classList.add('veil');
    status('DISTRICT · QUALIFYING ENTRY ROUTE');
    // Standard entry contact is already validated; no repeated flight school scan.
    schoolReport=null;flash(evidence.fullFallback?'EXPANSION UNAVAILABLE · '+T.def.name+' '+T.bones.length+' LOADED':T.bones.length+' BONES · '+T.def.feature);
    $('loader').classList.remove('veil');
    imprint = createImprint({ app, renderer, storeReady });
    buildTerritorySheet();
    $('loader').classList.add('done');
    document.body.classList.remove('cinematic-load');
    last=performance.now();
    // The first visit starts only after the actual ride's spawn has passed admission.
    if(chromaticFilm)await prepareChromaticFilm();
    if(initiationRequested())try{
      cam.width=W;cam.height=H;const shot=rider.visual();rig.step(shot,camInput,1/60,null,cam);continuity.apply(cam,null,shot,1/60,[rider.board().gimbal]);if(H>W)cam.anchorY-=PORTRAIT_LIFT;
      const actor=createRide(T,spawn,{enabled:resonanceEnabled});
      demoSpin=[0,0];demoLast=[null,null];demoSeg=[0,0];demoTrace=[];
      demoDrawing=[createTrailLayer(renderer,{color:ORANGE,alpha:.78,width:.0014,lift:trailLift()}),createTrailLayer(renderer,{color:ORCHID,alpha:.78,width:.0014,lift:trailLift()})];
      const performer=createInvitationDirector({T,actor,ride:copyCamera(cam),onDispose:clearDemo,getTrail:()=>demoTrace,onStep:(a,dt,k)=>{
        advanceSpin(demoSpin,a.m,dt);if(k%6!==0)return;
        a.regions().forEach((g,i)=>{if(!g.supported){if(demoLast[i])demoSeg[i]++;demoLast[i]=null;return;}if(demoLast[i]){const d=Math.hypot(...sub(g.point,demoLast[i]));if(d<SPACING)return;if(d>BREAK*SPACING)demoSeg[i]++;}demoDrawing[i].add(g.point,g.normal,k/240,demoSeg[i]);demoLast[i]=g.point;});
      }});
      publicInitiation=true;
      director=shortDirector(performer,{finish:()=>{store(INITIATION_KEY,'1');publicInitiation=false;clearIntro();$('initiationSkip').hidden=true;acc=0;last=performance.now();}});
      document.body.classList.add('overture');$('initiationSkip').hidden=false;last=performance.now();
    }catch(e){console.warn('Initiation unavailable; entering ride',e);publicInitiation=false;director=null;clearDemo();clearIntro();$('initiationSkip').hidden=true;}
    requestAnimationFrame(frame);
  } catch (e) { document.body.classList.remove('cinematic-load'); status('Unavailable · ' + e.message); console.error(e);if(filmStage&&!filmStageActive){filmStageFailed=true;filmSignal('failed',{reason:'entry unavailable'});} }
}

// Film performer uses the same fixed-step rider, actual magnetic planner and earned overdrive.
// All source worlds are admitted before playback; only one renderer is used.
function paintFilmChapter(c){
 setColorway(c.world,false);setBoardColorway(c.board,false);porcelainEnabled=c.light;renderer.setPorcelain(c.light);syncChroma();syncBoard();syncLight();
 filmChapter=c;filmEvidence.chapters.push({at:c.at,territory:T.id,world:c.world,board:c.board,light:c.light,spawn:spawn.name});
}
async function prepareChromaticFilm(){
 document.body.classList.add('overture','chromatic-film');
 const veil=$('loader');veil.classList.remove('done');veil.classList.add('veil');
 status('Preparing the performance');
 filmPrepared.set(T.id,T);
 filmAdmissions.set(T.id,{starts:spawns,chosen:{name:spawn.name,spawn:{...spawn}}});
 const initialKey=T.id+':FULL';
 for(const id of [...new Set(CHROMATIC_CHAPTERS.map(c=>filmTerritory(c.territory)))]){
  if(filmPrepared.has(id))continue;
  try{status('Preparing '+TERRITORIES[id].name);const candidate=at(await loadTerritory(id,{...env(),onProgress:status}),8);const starts=await prepareSpawns(candidate,status);const chosen=starts.find(x=>{const q=trial(candidate,x.spawn);return q.supported&&q.maxIntrusion<=0;});
 if(!chosen){filmEvidence.issues.push('No admitted start: '+id);continue;}
 const key=id+':FULL';
 status('Preparing film geometry · '+TERRITORIES[id].name);
 try{renderer.showBones(key);for(const p of candidate.parts){renderer.addBone(p,vertexNormals(p));await new Promise(resolve=>setTimeout(resolve,0));}
 if(renderer.contextLost||!renderer.hasBones(key))throw Error('GPU admission failed');
 filmPrepared.set(id,candidate);filmAdmissions.set(id,{starts,chosen});
 }finally{renderer.showBones(initialKey);}}
  catch(e){filmEvidence.issues.push(id+': '+e.message);}
 }
 renderer.showBones(initialKey);
 if(renderer.contextLost)throw Error('Film graphics memory unavailable. Reload or enter directly.');
 // Candidate strokes are real physical takes, not authored curves. Choose only a
 // supported, nonpenetrating rehearsal and retain the same spawn/profile for playback.
 try{
  const take=await selectTake(T,spawns,createRide,STEP,chromaticIntent,(i,n)=>status('Rehearsing stroke '+i+' / '+n));
  if(take){spawn={...take.option.spawn,name:take.option.name};filmProfile=take.profile;reset();filmHookArt=createTraceArtwork(renderer,take.trace);filmEvidence.rehearsal={spawn:spawn.name,profile:take.profile,support:take.ratio,points:take.points,score:take.score,hook:!!filmHookArt};}
  else filmEvidence.issues.push('No qualified opening take; use live opening');
 }catch(e){filmEvidence.issues.push('Rehearsal fallback: '+e.message);}
 paintFilmChapter(CHROMATIC_CHAPTERS[0]);
 const overlay=document.createElement('div');overlay.id='chromaticCaption';overlay.setAttribute('aria-hidden','true');overlay.innerHTML='<small></small><strong></strong><span></span>';document.body.append(overlay);
 filmBirthVeil=document.createElement('div');filmBirthVeil.id='genesisBirthVeil';filmBirthVeil.setAttribute('aria-hidden','true');document.body.append(filmBirthVeil);
 const skip=document.createElement('button');skip.id='chromaticSkip';skip.textContent='SKIP FILM';skip.onclick=()=>{filmStarted=true;scoreGate=false;$('scoreGate').hidden=true;beginFilmExit();};document.body.append(skip);
 veil.classList.add('done');veil.classList.remove('veil');
 scoreGate=true;$('scoreGate').hidden=false;$('scoreGate').querySelector('h1').textContent='HOVER BONE';$('scoreGate').querySelector('small').textContent='MAPO DOFU™ INDUSTRIES / TRACE · 60';$('scoreStatus').textContent='Preparing original score…';$('scoreStart').textContent='PLAY FILM';$('scoreSilent').textContent='WATCH SILENTLY';$('scoreFile').hidden=true;$('scoreAlternate').hidden=true;
 await localScore.restore();const audio=$('scoreAudio');for(const event of ['waiting','stalled','pause','playing','error','ended'])audio.addEventListener(event,()=>{if(chromaticFilm&&filmStarted)filmEvidence.audioEvents.push({event,time:audio.currentTime,readyState:audio.readyState});});$('scoreStart').disabled=!localScore.ready;$('scoreStatus').textContent=localScore.ready?'THE FLOOR IS BREATHING · V046':'Original score unavailable';if(!localScore.ready){$('scoreFile').hidden=false;$('scoreAlternate').hidden=false;}
}
function cutFilmChapter(c){
 const started=performance.now(),id=filmTerritory(c.territory),key=id+':FULL',next=filmPrepared.get(id),admission=filmAdmissions.get(id);
 // All geometry and contacts are qualified before the score begins. No media operation,
 // await, loader, geometry upload or territory clearing occurs on an editorial cut.
 if(id!==T.id){
  if(!next||!admission||!renderer.hasBones(key)||renderer.contextLost){filmEvidence.issues.push('Retained previous park: '+id);paintFilmChapter(c);return;}
  const previous={T,spawns,spawn,loadedBones,rider,rig,continuity,drawing,drawState,sessionTime,spin,shade};
  try{
   interruptRelease('film cut');recorder.end(rider,'film cut');
   T=next;spawns=admission.starts;spawn={...admission.chosen.spawn,name:admission.chosen.name};loadedBones=id;
   renderer.showBones(key);anatomyQuality='FULL';anatomyNote='';reset();syncWhere();syncAnatomyChip();
  }catch(e){
   filmEvidence.issues.push('Cut recovery: '+e.message);
   T=previous.T;spawns=previous.spawns;spawn=previous.spawn;loadedBones=previous.loadedBones;rider=previous.rider;rig=previous.rig;continuity=previous.continuity;spin=previous.spin;shade=null;
   renderer.showBones(T.id+':FULL');cameraGuard.suspend();resetDrawing();syncWhere();
  }
 }
 paintFilmChapter(c);acc=0;filmEvidence.cuts.push({at:c.at,territory:T.id,ms:performance.now()-started});
}
function beginFilmExit(){
 if(filmExit)return;filmMark=false;filmHook=false;filmHookArt?.dispose();filmHookArt=null;filmBirthVeil?.remove();filmExit=true;filmTime=CHROMATIC_DURATION;filmExitAge=0;filmClear=0;localScore.silence();magnet.cancel('film exit');acc=0;
}
function updateChromaticFilm(real,now){
 if(!filmStarted||filmSwitch)return false;
 if(filmExit)return true;
 const audio=$('scoreAudio');
 if(filmSound){if(audio.ended)filmTime=CHROMATIC_DURATION;else if(!audio.paused)filmTime=Math.max(filmTime,audio.currentTime-CHROMATIC_OFFSET);else return false;}
 else filmTime+=real;
 if(filmTime>=CHROMATIC_DURATION){beginFilmExit();return true;}
 const c=chromaticCue(filmTime);if(c!==filmChapter)cutFilmChapter(c);
 const action=chromaticAction(filmTime),key=c.at+':'+action;
 if(key!==filmActionChapter){filmActionChapter=key;filmAttemptCount=0;filmLastAttempt=-10;}
 if(action==='magnet'&&!rider.airborne&&magnet.state.state!=='locking'&&filmAttemptCount<3&&filmTime-filmLastAttempt>2.7&&currentTargets().length){filmLastAttempt=filmTime;filmAttemptCount++;filmEvidence.magnetRequests++;queueJump('film');}
 if(action==='boost'&&filmAttemptCount<1&&canRelease()){if(requestLaunch('film-actual-charge')){filmAttemptCount++;filmEvidence.boosts++;}}
 const narrative=genesisStory(filmTime);
 filmHook=narrative.hook&&!!filmHookArt;
 if(!narrative.hook&&filmHookArt){filmHookArt.dispose();filmHookArt=null;}
 // No cut to sculpture during flight, release or lock. Actual accumulated ride
 // coordinates become the artwork. Failed qualification stays with the rider.
 if(narrative.mark&&!filmMarkDecided&&!rider.airborne&&!rider.m.overdrive.boost&&magnet.state.state!=='locking'){
   if(filmTrace.region()){filmMarkDecided=true;try{filmArtwork=createTraceArtwork(renderer,filmTrace);filmMark=!!filmArtwork;}catch(e){filmEvidence.issues.push('Artwork fallback: '+e.message);}}
   if(filmMarkDecided)filmEvidence.imprint={admitted:filmMark,points:filmTrace.points,segments:filmTrace.segments,territory:T.id,at:filmTime};
 }
 if(!narrative.mark){filmMark=false;if(filmArtwork){filmArtwork.dispose();filmArtwork=null;}}
 const cap=$('chromaticCaption');cap.children[0].textContent=filmMark?narrative.imprintLabel:'';
 cap.children[1].textContent=narrative.mark&&!filmMark?'':narrative.title;cap.children[2].textContent='';
 cap.style.opacity=String(narrative.opacity);
 if(filmBirthVeil)filmBirthVeil.style.opacity=String(narrative.darkness);
 return true;
}
function qualifyChromaticExit(real){
 filmExitAge+=real;
 const g=cameraGuard.last,valid=!rider.airborne&&rider.regions().every(x=>x.supported)&&rider.intrusion()<=0;
 filmClear=valid&&g&&!g.blocked&&!g.sweepBlocked&&g.framed&&g.turn<.035?filmClear+1:0;
 if(filmClear>=10){recorder.end(rider,'film performance');resetDrawing();clearResonance();padInput.reset();for(const k in keys)keys[k]=false;for(const t of thumbs){t.id=null;t.active=false;t.u=0;}filmPrepared.clear();filmAdmissions.clear();renderer.releaseBonesExcept(T.id+':FULL');porcelainEnabled=filmArrivalLight;renderer.setPorcelain(filmArrivalLight);syncLight();chromaticFilm=false;document.body.classList.remove('overture','chromatic-film');$('chromaticCaption')?.remove();$('chromaticSkip')?.remove();filmBirthVeil?.remove();filmHookArt?.dispose();filmHookArt=null;filmMark=false;filmHook=false;$('introSound').style.display='none';acc=0;flash('FIND YOUR RHYTHM');return;}
 if(filmExitAge>1.8&&!rider.airborne){
  filmTried.add(spawn.id+':'+spawn.point.join(','));
  const alt=spawns.find(s=>{const k=s.spawn.id+':'+s.spawn.point.join(',');if(filmTried.has(k))return false;filmTried.add(k);const q=trial(T,s.spawn);return q.supported&&q.maxIntrusion<=0;});
  if(alt){recorder.end(rider,'film arrival retry');spawn={...alt.spawn,name:alt.name};reset();filmExitAge=0;filmClear=0;}
  else{filmEvidence.issues.push('No fully clear film arrival');location.replace('./continuum.html?territory=leg-park&intro=off&selection=off');}
 }
 if(filmExitAge>10)location.replace('./continuum.html?territory=leg-park&intro=off&selection=off');
}
Object.defineProperty(filmEvidence,'cinematography',{get:()=>filmOptics.counts});
window.__chromaticPerformance=filmEvidence;

// ---------------- loop ----------------
let metroAt = 0, trailItemsMs = 0, trailDrawCount = 0;
const perfLog = new URLSearchParams(location.search).has('perf') ? [] : null;   // ?perf: per-frame timings on window.__atlas.perfLog (automation)
// ---------------- anatomy rendering quality ----------------
// Perceptual anatomy only: the renderer draws the chosen rendering derivative while collision, contact,
// anchors, recordings, IMPRINT and sculpture exports keep the authoritative mesh (T.parts). IMPRINT
// always draws FULL. ?anatomy=full|200k|100k|40k chooses for a comparison; otherwise the last choice.
const ANATOMY_DEFAULT = '100K';   // lightest derivative that preserves the anatomy (README: SUSTAINED PERFORMANCE)
let anatomyPick = (() => { const q = (new URLSearchParams(location.search).get('anatomy') || '').toUpperCase(); if (QUALITIES.includes(q)) return q; const st = store('continuum003.anatomy'); return QUALITIES.includes(st) ? st : ANATOMY_DEFAULT; })();
let anatomyQuality = 'FULL', anatomyNote = '';           // what is actually drawn on the ride (after any fallback)
const fetchBytes = (url) => fetch(url).then((r) => { if (!r.ok) throw Error(`${url}: HTTP ${r.status}`); return r.arrayBuffer(); }).then((b) => new Uint8Array(b));
const trailLift = () => 0.0007 + (RENDER_LIFT_LOCAL[anatomyQuality] || 0) * (T ? T.scale : 1);
const ringLift = () => 0.0008 + (RENDER_LIFT_LOCAL[anatomyQuality] || 0) * (T ? T.scale : 1);
const shadeLift = () => 0.0003 + (RENDER_LIFT_LOCAL[anatomyQuality] || 0) * (T ? T.scale : 1);   // contact shade (laid on the authoritative surface)
function showFullAnatomy() {
  const key = `${T.id}:FULL`;
  if (!renderer.hasBones(key)) { renderer.showBones(key); for (const p of T.parts) renderer.addBone(p, vertexNormals(p)); }
  renderer.showBones(key);
}
async function applyAnatomy(q) {
  let r = { quality: 'FULL', reason: null };
  if (q !== 'FULL') {
    const key = `${T.id}:${q}`;
    if (renderer.hasBones(key)) r = { quality: q, reason: null };
    else { r = await renderingPart(T, q, fetchBytes); if (r.quality === q) { renderer.showBones(key); renderer.addBone(r.part, r.normals); } }
  }
  shade = null;   // re-lay the contact shade at this quality's lift
  anatomyQuality = r.quality; anatomyNote = q !== r.quality ? `${q} unavailable: ${r.reason}` : '';
  if (screen !== 'imprint') { if (anatomyQuality === 'FULL') showFullAnatomy(); else renderer.showBones(`${T.id}:${anatomyQuality}`); }
  if (drawing) drawing.forEach((l) => l.setLift(trailLift()));
  if (ghost && ghost.layers) ghost.layers.forEach((l) => l.setLift(trailLift()));
  syncAnatomyChip();
  return anatomyQuality;
}
function syncAnatomyChip() {
  const b = $('anatomyBtn'); if (!b) return;
  const only = T && T.id !== 'cranium';
  b.innerHTML = `ANATOMY <b>${only ? 'FULL' : anatomyQuality}</b>${only ? ' · ONLY' : ''}`;
  b.title = anatomyNote || (only ? 'Rendering derivatives exist for the cranium only' : `${renderer.boneTriangles.toLocaleString()} triangles drawn · contact, collision and recording use the full 829,568-triangle mesh`);
}
let last = performance.now(), acc = 0, lastRejected = 0, flashUntil = 0, physMs = 0, spin = [0, 0], shade = null;
// Warm the actual production rider and final camera without running player input or recording a ride.
function stageEmbodiment(now,real){
 if(filmStageFailed)return;
 const size=W+'x'+H;
 if(size!==filmStageSize){filmStageSize=size;filmStageFrames=0;filmStageAge=0;if(filmStageReady)filmSignal('invalidated');filmStageReady=false;cameraGuard.suspend();}
 if(filmStageReady)return;
 filmStageAge+=real;cam.width=W;cam.height=H;
 const shot=rider.visual(),bd=rider.board(),marks=[bd.gimbal,...bd.decks.map(d=>d.pod)];
 Object.assign(cam,cameraGuard.frame(cam,{world:T.world,p:shot.p,n:shot.n,f:shot.f,marks,dt:Math.max(real,1/240),meta:{territory:T.id,scale:T.scale,airborne:false}}));
 const baseline=copyCamera(cam);
 const g=cameraGuard.last;
 const contact=!rider.airborne&&rider.regions().every(x=>x.supported)&&rider.intrusion()<=0;
 const clear=contact&&g&&!g.blocked&&!g.sweepBlocked&&g.framed&&g.visible===g.marks&&g.turn<.035&&!g.held;
 filmStageFrames=clear?filmStageFrames+1:0;
 draw(now);hud(now);Object.assign(cam,baseline);
 if(filmStageFrames>=10){filmStageReady=true;filmSignal('ready',{territory:T.id,spawn:spawn.name,frames:filmStageFrames});return;}
 if(filmStageAge>1.8){
  filmStageTried.add(spawn.id+':'+spawn.point.join(','));
  const alternate=spawns.find(s=>{const k=s.spawn.id+':'+s.spawn.point.join(',');if(filmStageTried.has(k))return false;filmStageTried.add(k);const q=trial(T,s.spawn);return q.supported&&q.maxIntrusion<=0;});
  if(alternate){spawn={...alternate.spawn,name:alternate.name};reset();filmStageFrames=0;filmStageAge=0;}
  else{filmStageFailed=true;filmSignal('failed',{reason:'no clear camera and contact candidate'});}
 }
}
if(filmStage)canvas.addEventListener('webglcontextlost',()=>{if(!filmStageActive){filmStageReady=false;filmStageFailed=true;filmSignal('failed',{reason:'context lost'});}});
function frame(now) {
  // rAF timestamps can predate performance.now() taken after a long task (territory loads):
  // a negative frame delta is clamped to zero so the fixed-step accumulator never stalls.
  const realMs = Math.max(0, now - last), real = Math.min(0.05, realMs / 1000);
  last = now;
  if(territoryBusy||!territoryReady){acc=0;tour.pause();requestAnimationFrame(frame);return;}
  if(filmStage&&!filmStageActive){acc=0;try{stageEmbodiment(now,real);}catch(e){filmStageFailed=true;filmSignal('failed',{reason:'camera preparation failed'});}requestAnimationFrame(frame);return;}
  // Do not run the rig, solver, or director with dt=0 while waiting for audio.
  if(launchSelectionActive){if(launchSelectionDirty||launchSelectionSize!==W+'x'+H){launchSelectionDirty=false;launchSelectionSize=W+'x'+H;cam.width=W;cam.height=H;try{draw(now);}catch(e){console.warn('Selection preview unavailable',e);}}requestAnimationFrame(frame);return;}
  if(scoreGate){requestAnimationFrame(frame);return;}
  if(chromaticFilm&&(document.hidden||!updateChromaticFilm(real,now))){acc=0;requestAnimationFrame(frame);return;}
  if (screen === 'imprint') { tour.pause();imprint.frame(real); requestAnimationFrame(frame); return; }
  if(director&&!director.active&&document.body.classList.contains('overture'))clearIntro();
  let watching=director&&(director.mode==='overture'||director.mode==='invitation'||(publicInitiation&&director.active));
  if(screen==='ride'&&!watching&&!ant.state.explore&&magnet.state.state!=='locking'&&!filmMark&&!filmHook)acc+=real;
  else acc=0;
  if(arrivalTrails&&!watching){arrivalAge+=real;if(arrivalAge>=12){arrivalTrails.forEach(x=>x.clear());arrivalTrails=null;}}
  try{padState=padInput.read(navigator.getGamepads?.()||[]);}catch{padState={connected:false,nose:0,tail:0,jump:false};}
  if(publicInitiation&&(Math.abs(padState.nose)>.15||Math.abs(padState.tail)>.15||padState.jump)){director?.touch();watching=false;}
  if(padState.jump&&!chromaticFilm)queueJump('R1');
  if(magnet.state.state==='locking')acc=0;
  const inp = readInput();
  if(autoRelease()&&screen==='ride'&&!ant.state.explore){
    const e=updateRecoil(recoil,thumbs,Math.min(W,H),canRelease(),now);
    if(e?.type==='engage')recorder.event('recoil-engage',{depth:e.depth,stored:rider.m.overdrive.stored});
  }
  const t0 = performance.now();
  let n = 0, trailFeed = 0;
  const view = { dt: STEP, cam, camMode: cameraIndex, spin, body };
  while (acc >= STEP && n < 24) {
    const before = { held: rider.stats.held, pinned: rider.stats.pinned, rejected: rider.stats.rejected };
    const od=rider.m.overdrive,wasBoost=od.boost,stops=od.contactStops||0;
    const wasAir=rider.airborne;
    const stepInput=chromaticFilm&&!filmExit&&filmTime<12?chromaticIntent(4+sessionTime,!!rider.airborne,!!od.boost,magnet.state.state==='locking',filmProfile):inp;
    rider.step(stepInput, STEP);
    if(wasAir&&!rider.airborne){if(chromaticFilm&&rider.regions().every(g=>g.supported))filmEvidence.landings++;const z=rider.transferState;airCamera.land();landingFx={at:now,regions:rider.regions().filter(g=>g.supported).map(g=>({point:g.point.slice(),normal:g.normal.slice()})),speed:rider.speed()};if(fieldEnabled)field.land(landingFx.regions,now);magnet.cancel('landed');selectedTarget=null;selectedFrom=null;recorder.event('transfer-land',{from:z.from,to:z.to,supported:rider.regions().every(g=>g.supported)});tour.event('land',rider.regions().every(g=>g.supported));flash('RECAPTURE · '+shortBone(z.to));}
    if(wasBoost&&!od.boost)recorder.event('overdrive-end',{stored:od.stored,delivered:od.delivered,speed:rider.speed(),reason:(od.contactStops||0)>stops?'contact':'complete'});
    advanceSpin(spin, rider.m, STEP);
    recorder.tick(rider, stepInput, view, before);
    sessionTime += STEP; { const f0 = performance.now(); feedDrawing(); trailFeed += performance.now() - f0; }
    acc -= STEP; n++;
  }
  if(screen==='ride'&&!watching&&!ant.state.explore&&magnet.state.state==='locking'){
    if(now-lockStarted>9000){magnet.cancel('SEARCH LIMIT · MOVE A LITTLE');flash('MOVE A LITTLE · TRY AGAIN');}
    else {const result=magnet.step(T,rider);if(result?.ok)beginMagneticFlight(result);else if(magnet.state.state==='unavailable')flash(magnet.state.why+' · MOVE A LITTLE');}
  }
  const capped = n >= 24;
  if (capped) acc = 0;
  const cost = performance.now() - t0;
  physMs = physMs * 0.9 + cost * 0.1;
  if (!rider.m.v.every(Number.isFinite)) { tour.event('respawn');recorder.end(rider, 'reset'); reset(); }
  if (ghost && ghost.playing && screen === 'ride'&&!ant.state.explore) { ghost.t = Math.min(ghost.duration, ghost.t + real); if (ghost.t >= ghost.duration) ghost.playing = false; $('ghostScrub').value = String(Math.round((ghost.t / Math.max(ghost.duration, 1e-9)) * 1000)); $('ghostPlay').textContent = ghost.playing ? '❚❚' : '▶'; }
  const c0 = performance.now();
  cam.width = W; cam.height = H;
  camInput.steering = inp[0].engaged || inp[1].engaged;
  const shot = rider.visual();
  const quietRide=screen==='ride'&&!director?.active;
  const bd = rider.board();
  const cut = quietRide?null:rig.step(shot,camInput,real,null,cam);
  const swing = quietRide?null:continuity.apply(cam,cut,shot,real,[bd.gimbal,...bd.decks.map(d=>d.pod)]);
  // Sightline treatment while bone covers the board. A (HOLE, as 33096b8): opens in 80 ms, closes over
  // 250 ms. B (GHOST): a softer veil, opens in 120 ms, closes over 350 ms.
  const [open, close] = shotMode === 'B' ? [0.12, 0.35] : [0.08, 0.25];
  cutaway = !quietRide&&continuity.blocked ? Math.min(1, cutaway + real / open) : Math.max(0, cutaway - real / close);
  rigCut = !!(cut && cut.safetyCut);
  if (swing && swing.started) recorder.event('camera-swing', { deg: +(swing.started * 180 / Math.PI).toFixed(1), mode: CAMERAS[cameraIndex].label });
  if (screen === 'ride'&&!ant.state.explore) {   // read-only: notices a wedged board from the rider's own counters
    const w = wedge.update(rider.stats, shot.p, inp[0].engaged || inp[1].engaged, real);
    if (w && w.wedged) { tour.event('wedge');document.body.classList.add('wedged'); recorder.event('wedged', { after: +w.after.toFixed(2), territory: T.id, scale: T.scale }); }
    if (w && w.cleared) document.body.classList.remove('wedged');
  }
  if (!quietRide&&H > W) cam.anchorY -= ghost ? 0.035 : PORTRAIT_LIFT;   // the ghost bar takes the upper band in portrait
  const camMs = performance.now() - c0;
  if(!watching&&!ant.state.explore)recorder.frame(realMs, cost, n, capped);
  if(resonanceEnabled&&screen==='ride'&&!ant.state.explore)advanceResonance(resonance,rider.m,thumbs,recoil,releaseSnapshot,real);
  // Keep the original rig and continuity camera private; DIRECTOR supplies a
  // presentation camera only. Restore before diagnostics and next rig update.
  const liveCam=director?.active?copyCamera(cam):null;
  if(director?.active){
    const wasInitiation=publicInitiation;
    directorFrame=director.frame(real,cam,reviewAt!==null?Math.min(reviewAt,director.elapsed+.16):authoredTrailer?localScore.clock:null);Object.assign(cam,directorFrame.camera);
    $('introCopy').textContent=directorFrame.copy;$('introCopy').style.opacity=String(thresholdTrailer?0:directorFrame.opacity??0);
    $('introVeil').style.opacity=String(directorFrame.veil||0);
    $('introPrompt').style.opacity=directorFrame.invite?'1':'0';
    $('trailerTitle').style.opacity=String(spatialType&&!horizonType?0:directorFrame.titleOpacity||0);
    if(horizonType){const u=Math.max(0,Math.min(1,(director.elapsed-78)/2));$('trailerTitle').classList.add('horizon-identity');if(artDirected)$('trailerTitle').classList.add('art-identity');$('trailerTitle').style.setProperty('--identity-scale',String(1.12-.22*u));}
    if(wasInitiation||reviewAt!==null){$('introSound').style.display='none';}else if(invitationIntro){localScore.frame(directorFrame,director.elapsed);if(directorFrame.mode==='overture'){const a=localScore.diagnostics;$('introSound').textContent=localScore.playing?(a.state==='waiting'||a.state==='stalled'?'BUFFERING':'SOUND ON · '+Math.floor(a.time)+'s'):'SOUND';}}else score.frame(directorFrame);
    if(!director.active)clearIntro();
  }
  // The steady ride camera is the sole automatic view authority. ANT is an
  // explicitly selected overview composed on top of the same steady baseline.
  if(quietRide){
    const marks=[bd.gimbal,...bd.decks.map(d=>d.pod)];
    Object.assign(cam,cameraGuard.frame(cam,{world:T.world,p:shot.p,n:shot.n,f:shot.f,marks,dt:real,meta:{territory:T.id,scale:T.scale,bone:shot.id??null,airborne:!!rider.airborne,phase:rider.airborne?'flight':'track',speed:rider.speed(),mechanicalHeldTicks:rider.stats.held,rejected:rider.stats.rejected,support:rider.regions().filter(x=>x.supported).length,frameMs:realMs,physicsMs:cost,contact:cameraQA?rider.contactLiberation:null}}));
  }else cameraGuard.suspend();
  const baselineCam=copyCamera(cam);
  if(quietRide&&!chromaticFilm)Object.assign(cam,ant.frame(cam,T,bd.gimbal,real,{airborne:rider.airborne,path:antPath}));
  filmShot=null;
  if(chromaticFilm&&!filmExit){
    try{filmShot=filmHook?studioView(baselineCam,T,filmHookArt,filmTime,true):filmMark?studioView(baselineCam,T,filmArtwork,filmTime,false):null;
     if(!filmShot)filmShot=filmOptics.frame(baselineCam,T,rider,filmTime,{locking:magnet.state.state==='locking',path:antPath});
     const q=filmShot.camera;if(![q.zoom,q.marrowDistance,q.target.x,q.target.y,q.target.z,...q.marrowBasis].every(Number.isFinite)||q.zoom<=0||q.marrowDistance<=0)throw Error('Invalid film optics');
     Object.assign(cam,q);
    }catch(e){filmShot=null;Object.assign(cam,baselineCam);if(filmEvidence.issues.length<40)filmEvidence.issues.push('Optics fallback: '+e.message);}
  }
  if(chromaticFilm&&filmExit)qualifyChromaticExit(real);
  const d0 = performance.now();
  if(chromaticFilm){try{draw(now);}catch(e){filmShot=null;Object.assign(cam,baselineCam);if(filmEvidence.issues.length<40)filmEvidence.issues.push('Draw fallback: '+e.message);try{draw(now);}catch(err){if(filmEvidence.issues.length<40)filmEvidence.issues.push('Frame recovery: '+err.message);requestAnimationFrame(frame);return;}}}else draw(now);
  const drawMs = performance.now() - d0;
  if(liveCam&&!arrivalChanged)Object.assign(cam,liveCam);
  arrivalChanged=false;
  const h0 = performance.now(); hud(now); const hudMs = performance.now() - h0;
  if(tourMode)tour.frame({ms:realMs,mode:screen==='ride'&&!watching?(ant.state.amount>.5?'ant':'ride'):'other',visible:document.visibilityState==='visible',driven:inp.some(v=>v.engaged),drawMs,physicsMs:cost});
  // Sustained-performance probes: the CPU metronome every few seconds (device speed, independent of the app).
  let metro = NaN;
  if (now - metroAt > METRONOME_EVERY * 1000) { metroAt = now; metro = metronome(); }
  if (screen === 'ride'&&!watching&&!ant.state.explore) recorder.camera({ frameMs: realMs, shot: shotMode, camMode: cameraIndex, cam, last: continuity.last, rigCut, cutaway, W, H,
    points: [bd.gimbal, ...bd.decks.flatMap((d) => [d.hinge, d.pod])],   // diagnostics: what was presented, as presented
    resonance:aligned&&resonanceEnabled?{arm:phaseArm,phase:resonance.phase,receptive:resonance.receptive,returning:resonance.returning,connected:resonance.connected,opening:resonance.opening,catchAge:resonance.catchAge,releaseAge:resonance.release?.age,mask:(thumbs[0].active?1:0)|(thumbs[1].active?2:0),launches:rider.m.overdrive.launches,boost:rider.m.overdrive.boost,output:rider.m.overdrive.output,remaining:rider.m.overdrive.remaining,stored:rider.m.overdrive.stored,delivered:rider.m.overdrive.delivered,contactStops:rider.m.overdrive.contactStops||0,speed:rider.speed(),forward:rider.forwardSpeed(),label:$('chargeBtn').textContent}:null,
    perf: { physMs: cost - trailFeed, trailFeedMs: trailFeed, steps: n, camMs, trailItemsMs, drawMs: drawMs - trailItemsMs, hudMs,
      anatomyGpuMs: renderer.profile ? renderer.profile.anatomyMs : NaN, restGpuMs: renderer.profile ? renderer.profile.restMs : NaN,
      metronomeMs: metro, heapMB: heapMB(), trailPoints: drawing[0].points + drawing[1].points, trailDraws: trailDrawCount, boneTris: renderer.boneTriangles, quality: anatomyQuality } });
  if (perfLog && screen === 'ride' && perfLog.length < 200000) perfLog.push([now, realMs, cost - trailFeed, trailFeed, camMs, trailItemsMs, drawMs - trailItemsMs, hudMs, renderer.profile ? renderer.profile.anatomyMs : NaN, renderer.profile ? renderer.profile.restMs : NaN, metro, heapMB(), drawing[0].points + drawing[1].points, trailDrawCount, renderer.boneTriangles, rider.stats.ridden]);
  if(!liveCam)Object.assign(cam,baselineCam);
  // A due checkpoint runs after this frame, never inside a physics step (spatial.mjs).
  if (recorder.checkpointDue) setTimeout(() => { if (!rider) return; const k0 = performance.now(); if (recorder.flushCheckpoint(rider)) recorder.event('checkpoint', { ms: +(performance.now() - k0).toFixed(1) }); }, 0);
  requestAnimationFrame(frame);
}

// ---------------- vehicle and overlays ----------------
const ROOT_Z = 0.0016, POD_CENTER = { front: [0, -0.0043, 0.020], rear: [0, -0.0043, -0.021] };
const rotate = (v, n, a) => add(add(mul(v, Math.cos(a)), mul(cross(n, v), Math.sin(a))), mul(n, dot(n, v) * (1 - Math.cos(a))));
function vehicleModels(b) {
  const models = {}, k = SKIN, Y = b.normal, Z = b.heading, X = cross(Y, Z);
  models.joint = frameMatrix(mul(X, k), mul(Y, k), mul(Z, k), b.gimbal);
  b.decks.forEach((d, i) => {
    const front = i === 0, Zd = front ? d.axis : mul(d.axis, -1), Yd = d.normal, Xd = cross(Yd, Zd), off = [0, 0, front ? -ROOT_Z : ROOT_Z];
    models[front ? 'front' : 'rear'] = frameMatrix(mul(Xd, k), mul(Yd, k), mul(Zd, k), d.hinge, off);
    const c = POD_CENTER[front ? 'front' : 'rear'], Wc = add(add(d.hinge, mul(Yd, c[1] * k)), mul(Zd, (c[2] + off[2]) * k));
    models[front ? 'front_pod' : 'rear_pod'] = frameMatrix(mul(rotate(Xd, Yd, d.steer), k), mul(Yd, k), mul(rotate(Zd, Yd, d.steer), k), Wc, [-c[0], -c[1], -c[2]]);
  });
  return models;
}
function ring(out, nrm, c, n, r0, r1, seg = 28) {
  const t = unit(Math.abs(n[0]) < 0.8 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), bt = cross(n, t);
  const at = (r, a) => add(c, add(mul(t, r * Math.cos(a)), mul(bt, r * Math.sin(a))));
  for (let k = 0; k < seg; k++) { const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2, q = [at(r0, a0), at(r1, a0), at(r1, a1), at(r0, a1)]; for (const p of [q[0], q[1], q[2], q[0], q[2], q[3]]) { out.push(...p); nrm.push(...n); } }
}
const SHADE_RINGS = [[0, 0.45, 0.2], [0.45, 0.7, 0.14], [0.7, 0.88, 0.08], [0.88, 1, 0.035]], SHADE_SEG = 20;
function contactShade(b) {
  const G = sub(b.gimbal, mul(b.normal, HOVER));
  if (shade && dot(sub(G, shade.at), sub(G, shade.at)) < 1e-8 && dot(b.heading, shade.h) > 0.9999) return shade.tris;
  const X = b.heading, Z = cross(X, b.normal), ax = (0.2 + 0.12 + 0.07) * SCALE, az = 0.11 * SCALE;
  const laid = (s, a) => { const p = add(G, add(mul(X, ax * s * Math.cos(a)), mul(Z, az * s * Math.sin(a)))); const hit = T.world.ray(add(p, mul(b.normal, 0.012)), mul(b.normal, -1), 0.05); return hit ? { p: add(hit.point, mul(hit.normal, shadeLift())), n: hit.normal } : null; };
  const tris = SHADE_RINGS.map(([s0, s1, alpha]) => {
    const P = [], Nn = [];
    for (let k = 0; k < SHADE_SEG; k++) { const a0 = (k / SHADE_SEG) * Math.PI * 2, a1 = ((k + 1) / SHADE_SEG) * Math.PI * 2, q = [laid(s0, a0), laid(s1, a0), laid(s1, a1), laid(s0, a1)]; if (q.some((v) => !v)) continue; for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { P.push(...v.p); Nn.push(...v.n); } }
    return { P, Nn, alpha };
  });
  shade = { at: G, h: X, tris };
  return tris;
}
function draw(now) {
  const actor=directorFrame?.actor||rider,performing=actor!==rider,scene=performing&&fullTrailer?directorFrame.scene:null,renderT=scene?.T||T,poseSpin=performing?(scene?.spin||demoSpin):spin;
  if(fullTrailer)renderer.showBones(scene?.key||T.id+':'+anatomyQuality);
  const b = actor.board(), regions = actor.regions(), afterburn = body === 'AFTERBURN';
  const gp = [], gn = [], runs = [];
  const run = (color, alpha, fn) => { const first = gp.length / 3; fn(); runs.push({ color, alpha, first, count: gp.length / 3 - first }); };
  if(!performing&&!actor.airborne)for (const s of contactShade(b)) run(INK, s.alpha, () => { gp.push(...s.P); gn.push(...s.Nn); });
  if(!actor.airborne)regions.forEach((r, i) => {
    const col = i ? ORCHID : ORANGE, c = add(r.point, mul(r.normal, scene?.key?.endsWith(':FULL')?.0008:ringLift()));
    run(col, (r.supported ? 0.9 : 0.25) * (afterburn ? 0.75 : 1), () => ring(gp, gn, c, r.normal, 0.0024 * SKIN, 0.0042 * SKIN));
    run(col, (r.supported ? 0.22 : 0.08) * (afterburn ? 0.6 : 1), () => ring(gp, gn, c, r.normal, 0, 0.0024 * SKIN));
  });
  // Recapture bloom is grounded at the actual receiving contact samples; no fictional aerial ribbon.
  if(!performing&&landingFx){const age=(now-landingFx.at)/1000;
    if(age>=.62)landingFx=null;
    else{const t=clamp(age/.62,0,1),a=(1-t)*(1-t);
      for(const [i,g] of landingFx.regions.entries())run(i?ORCHID:ORANGE,.72*a,()=>ring(gp,gn,add(g.point,mul(g.normal,ringLift())),g.normal,.003+.024*t,.006+.027*t));
    }
  }
  if(fieldEnabled&&!performing&&screen==='ride'&&!director?.active)field.draw({now,board:b,cam,locking:magnet.state.state==='locking',preview:magnet.preview,airborne:actor.airborne,gp,gn,run,ring});
  const blockedFlash = now < flashUntil ? (flashUntil - now) / 260 : 0;
  if (blockedFlash > 0 && rider.blocked()?.at) run(ORCHID, 0.8 * blockedFlash, () => ring(gp, gn, rider.blocked().at, rider.pose().N, 0.001, 0.0035 + 0.006 * (1 - blockedFlash)));
  renderer.setGlow(new Float32Array(gp), new Float32Array(gn));
  const metalP = [], metalN = [];
  renderer.setMetal(new Float32Array(metalP), new Float32Array(metalN));
  const tension = clamp(linkEnergy(actor.m) / 14, 0, 1);
  const i0 = performance.now();
  const layers=performing?(scene?.layers||demoDrawing):drawing;
  const markView=filmShot?.kind==='imprint';
  const trails = markView?filmShot.items:layers?[...layers[0].items(Infinity,chromaticFilm?.82:undefined,performing?Infinity:sessionTime), ...layers[1].items(Infinity,chromaticFilm?.82:undefined,performing?Infinity:sessionTime)]:[];
  if(!markView&&!performing&&arrivalTrails){const alpha=.78*Math.max(0,1-arrivalAge/12);trails.push(...arrivalTrails[0].items(Infinity,alpha),...arrivalTrails[1].items(Infinity,alpha));}
  trailItemsMs = performance.now() - i0; trailDrawCount = trails.length;
  let ghostPose = null;
  if (!markView && ghost && ghost.fid.remap) {
    trails.push(...ghost.layers[0].items(ghost.t, 0.7), ...ghost.layers[1].items(ghost.t, 0.7));
    if (ghost.fid.exact && ghost.articulated) ghostPose = ghostPoseAt(ghost.sp, ghost.t, rider.m.p);
  }
  presentedLighting=lightingProfile({enabled:canonLighting,screen,performing,mode:directorFrame?.mode,fullTrailer,threshold:directorFrame?.threshold||0});
  const embodiedPose=afterburn?afterburnPose(actor,actor.airborne?null:renderT.world,poseSpin,tension):null;
  const hero=performing?directorFrame?.hero:null;
  faceVisual=faceEnabled&&screen==='ride'&&(hero||(!performing&&!director?.active))?ignitionVisual(actor.m.overdrive,CAPACITY,MIN_CHARGE,hero==='press'||ignition.pending,now-ignition.age,performing?director.elapsed*1000:now,actor.speed()<8):null;
  if(faceVisual&&embodiedPose){const m=embodiedPose.matrices[1],n=embodiedPose.frames[1].Y;for(let i=0;i<3;i++)m[12+i]-=n[i]*.006*SCALE*faceVisual.press;}
  faceHalo=faceVisual&&faceVisual.halo>0&&embodiedPose?buttonTarget(cam,embodiedPose,W,H,SCALE,project,renderT.world):null;
  faceTarget=faceAllowed()&&embodiedPose?(faceHalo||buttonTarget(cam,embodiedPose,W,H,SCALE,project,renderT.world)):null;
  renderer.frame(cam, { width: W, height: H }, {
    clipRange:filmShot?.clip??(!performing&&screen==='ride'?ant.clip(cam,b.gimbal):null),
    ...(filmShot?.kind==='ant'?{fog:.15}:!performing&&screen==='ride'&&ant.state.active?{fog:1-.85*ant.state.amount}:{}),
    models: markView||afterburn ? null : vehicleModels(b), afterburnPose: markView?null:embodiedPose, ignition:markView?null:faceVisual,
    ghostPose:markView?null:ghostPose, tension, glowColorRuns: markView?[]:runs, trails, trailStyle:markView||chromaticFilm||performing?'classic':getTrailStyle(), trailExpression:markView||chromaticFilm||performing?'original':getTrailExpression(), boneModel: boneModel(renderT.scale),
    lighting:presentedLighting?{...viewLighting(renderT,cam,b,presentedLighting.mix,presentedLighting.ride),grade:performing&&directorFrame?.mode==='overture'?cinematicGrade(director?.elapsed,presentedLighting.ride,continuityGrade):[0,0,0,0]}:null,
    typography:thresholdTrailer&&!spatialType&&directorFrame?.copy?{text:directorFrame.copy,opacity:directorFrame.opacity??1,y:directorFrame.invite?-.62:-.60,behind:directorFrame.copy.startsWith("You've")}:null,
    worldTypography:spatialType&&directorFrame?.mode==='overture'?spatialTitles.frame(director.elapsed,cam,renderT.world,{arrivalCamera:directorFrame.arrivalCamera}):null,
    boneAlpha:markView?filmShot.boneAlpha:1,
    ...(markView?{fog:0,background:[.018,.017,.016],studioBackground:true}:{}),
    cut: markView||filmShot?.kind==='ant'||filmShot?.kind==='hero'?null:performing?(directorFrame.cut?{point:actor.visual().p,strength:.9,style:'ghost'}:null):cameraGuard.last?(cameraGuard.ghost>0&&ant.state.amount<.05?{point:b.gimbal,strength:cameraGuard.ghost,style:'ghost',radius:.095}:null):(cutaway > 0||airCamera.state.blocked) && (!directorFrame||directorFrame.invite||directorFrame.mode==='handoff') ? { point: rider.visual().p, strength: Math.max(cutaway,airCamera.state.blocked?.85:0), style: shotMode === 'B'||airCamera.state.blocked ? 'ghost' : 'hole' } : null,
    ...(performing?{background:[.026+.029*(directorFrame.threshold||0),.031+.029*(directorFrame.threshold||0),.039+.031*(directorFrame.threshold||0)],fog:directorFrame.threshold||0}:directorFrame&&!directorFrame.invite?{background:[.026,.031,.039],fog:.65}:{}),
  });
  drawThumbs(); drawScope();
}

// ---------------- HUD (CASTER's thumb rails and phase dial) ----------------
const overlay = $('overlay'), og = overlay.getContext('2d'), scope = $('scope'), sg = scope.getContext('2d');
const phaseTrail = [];
function drawThumbs() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (overlay.width !== Math.round(W * dpr)) { overlay.width = Math.round(W * dpr); overlay.height = Math.round(H * dpr); }
  og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, W, H);
  if (screen !== 'ride') return;
  if(filmShot?.kind==='imprint')return;
  if(filmShot?.kind==='ant'){drawAntMarker(og,filmShot.marker);return;}
  if(ant.state.active){const b=rider.board();drawAntMarker(og,ant.marker(cam,b.gimbal,b.heading));}
  if(ant.state.explore)return;
  if(faceHalo&&faceVisual){const {x,y,radius}=faceHalo,r=Math.max(14,Math.min(90,radius*2.9));const g=og.createRadialGradient(x,y,Math.max(1,radius*.35),x,y,r);g.addColorStop(0,'rgba(255,172,75,'+faceVisual.halo+')');g.addColorStop(1,'rgba(255,96,12,0)');og.fillStyle=g;og.fillRect(x-r,y-r,2*r,2*r);}
  if(directorFrame?.invite&&!thumbs.some(t=>t.active)){drawInvitation(og,W,H,thumbs);return;}
  if(directorFrame?.actor){
    const a=directorFrame.actor,od=a.m.overdrive;
    if(od.boost&&od.output>0){const p=project(cam,a.board().gimbal,W,H),v=project(cam,add(a.board().gimbal,mul(a.worldVelocity(),.1)),W,H);if(p[2]>.004&&p[0]>0&&p[0]<1&&p[1]>0&&p[1]<1){const x=p[0]*W,y=p[1]*H,dx=(v[0]-p[0])*W,dy=(v[1]-p[1])*H,L=Math.hypot(dx,dy)||1,power=clamp(od.output/900,0,1),l=18+75*power;const tx=x-dx/L*l,ty=y-dy/L*l,g=og.createLinearGradient(tx,ty,x,y);g.addColorStop(0,'rgba(159,130,255,0)');g.addColorStop(1,'rgba(255,237,208,.88)');og.beginPath();og.moveTo(tx,ty);og.lineTo(x,y);og.lineWidth=1+3*power;og.strokeStyle=g;og.stroke();}}
    return;
  }
  if(resonanceEnabled){
    if(ant.state.amount>.8)return;
    const p=rider.board().gimbal,v=rider.worldVelocity(),a=project(cam,p,W,H),b=project(cam,add(p,mul(v,.1)),W,H);
    const valid=a.every(Number.isFinite)&&b.every(Number.isFinite)&&a[2]>1e-6&&a[0]>=0&&a[0]<=1&&a[1]>=0&&a[1]<=1;
    if(regulated||valid||!resonance.release)drawResonance(og,resonance,thumbs,valid?[a[0]*W,a[1]*H]:regulated?null:[W/2,H/2],valid?[(b[0]-a[0])*W,(b[1]-a[1])*H]:[0,0],[W,H]);
    return;
  }
  const Tt = travel();
  for (let i = 0; i < 2; i++) {
    const t = thumbs[i];
    if (!t.active) { t.fade = Math.max(0, t.fade - 0.06); if (t.fade <= 0) continue; }
    og.globalAlpha = t.fade; og.strokeStyle = 'rgba(239,231,215,0.3)'; og.lineWidth = 1;
    og.beginPath(); og.moveTo(t.ax, t.ay - Tt); og.lineTo(t.ax, t.ay + Tt); og.stroke();
    og.beginPath(); og.moveTo(t.ax - 8, t.ay); og.lineTo(t.ax + 8, t.ay); og.stroke();
    const ky = t.ay - t.u * Tt;
    og.beginPath(); og.arc(t.ax, ky, 19, 0, Math.PI * 2); og.fillStyle = i ? 'rgba(241,31,137,0.18)' : 'rgba(249,115,28,0.18)'; og.fill();
    og.strokeStyle = i ? '#F11F89' : '#F9731C'; og.lineWidth = 1.5; og.stroke();
    og.font = '500 8.5px ui-monospace,Menlo,monospace'; og.fillStyle = 'rgba(239,231,215,0.8)'; og.textAlign = 'center'; og.shadowColor = 'rgba(8,9,10,0.85)'; og.shadowBlur = 5;
    og.fillText(i ? 'TAIL' : 'NOSE', t.ax, t.ay - Tt - 10); og.shadowBlur = 0; og.globalAlpha = 1;
  }
}
function drawScope() {
  const maxA = rider.m.p.maxDeck * DEG;
  phaseTrail.push([clamp(rider.m.q[3] / maxA, -1.4, 1.4), clamp(-rider.m.q[4] / maxA, -1.4, 1.4)]);
  if (phaseTrail.length > 100) phaseTrail.shift();
  const s = 160, c = s / 2, r = 54;
  sg.clearRect(0, 0, s, s);
  sg.beginPath(); sg.arc(c, c, r + 18, 0, Math.PI * 2); sg.fillStyle = 'rgba(20,18,16,0.82)'; sg.fill(); sg.strokeStyle = 'rgba(239,231,215,0.16)'; sg.lineWidth = 2; sg.stroke();
  sg.beginPath(); sg.moveTo(c - r, c); sg.lineTo(c + r, c); sg.moveTo(c, c - r); sg.lineTo(c, c + r); sg.strokeStyle = 'rgba(239,231,215,0.12)'; sg.stroke();
  for (let k = 1; k < phaseTrail.length; k++) {
    const a = phaseTrail[k - 1], b = phaseTrail[k], t = k / phaseTrail.length;
    sg.beginPath(); sg.moveTo(c + a[0] * r, c - a[1] * r); sg.lineTo(c + b[0] * r, c - b[1] * r);
    sg.strokeStyle = `rgba(${Math.round(241 + 8 * t)},${Math.round(31 + 84 * t)},${Math.round(137 - 109 * t)},${(t * 0.95).toFixed(3)})`; sg.lineWidth = 3.2; sg.lineCap = 'round'; sg.stroke();
  }
  sg.font = '600 13px ui-monospace,Menlo,monospace'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.fillStyle = 'rgba(249,115,28,0.85)'; sg.fillText('N', c + r + 9, c); sg.fillStyle = 'rgba(241,31,137,0.9)'; sg.fillText('T', c, c - r - 9);
}
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let hudAt = 0, flashText = '', flashTextUntil = 0;
function flash(text) { flashText = text; flashTextUntil = performance.now() + 3200; }
function hud(now) {
  if (rider.stats.rejected > lastRejected) { flashUntil = now + 260; lastRejected = rider.stats.rejected; }
  if (now - hudAt < 100) return;
  hudAt = now;
  $('tSpeed').innerHTML = `${(aligned?rider.speed():rider.forwardSpeed()).toFixed(2)}<em>m/s</em>`;
  const ridden = rider.stats.ridden;
  $('tDist').innerHTML = `${ridden < 100 ? ridden.toFixed(1) : ridden.toFixed(0)}<em>m</em>`;
  const le = linkEnergy(rider.m);
  const od=rider.m.overdrive;
  $('chargeBtn').textContent=!resonanceEnabled?'LINK':ignitionMode==='manual'?(od.boost?'DISCHARGE':canRelease()?'IGNITION READY':'STORE'):regulated?regulatedVisual.regulationLabel(resonance,od):od.boost?'RELEASE':recoil.pending?'LIFT BOTH':recoil.armed?'LET GO':od.stored>=MIN_CHARGE?'READY':'CHARGE';
  $('chargeBtn').dataset.phase=ignitionMode==='manual'?(canRelease()?'full':od.boost?'glide':''):regulated&&resonanceEnabled?resonance.phase:'';
  $('chargeBtn').disabled=!canRelease();
  const tb=$('transferBtn'),ms=magnet.state,pending=ms.state==='locking',targets=currentTargets();
  tb.dataset.state=rider.airborne?'air':pending?'queued':targets.length?'ready':'idle';tb.disabled=!!rider.airborne||ant.state.explore;tb.setAttribute('aria-pressed',String(pending));
  $('jumpStatus').textContent=rider.airborne?'AIRBORNE':pending?'LOCKING · TAP TO CANCEL':ms.state==='unavailable'?'MOVE A LITTLE · RETRY':'TAP TO TRANSFER';
  $('magnetTarget').textContent=rider.airborne?shortBone(rider.transferState.to):selectedTarget?'TO '+shortBone(selectedTarget):targets.length?'AUTO · '+targets.length+' NEARBY':'NO CONTACT';$('magnetTarget').disabled=ant.state.explore||pending||rider.airborne||!targets.length;
  $('tLink').innerHTML = `${resonanceEnabled?Math.round(od.stored):le.toFixed(1)}<em>J</em>`; $('tLinkBar').style.width = `${clamp(resonanceEnabled?od.stored/CAPACITY:le/14,0,1)*100}%`;
  $('contact').classList.toggle('on', now < flashUntil + 400);
  syncAnt();
  const cur = recorder.current, rec = $('rec');
  rec.classList.toggle('on', !!cur || now < flashTextUntil);
  rec.textContent = now < flashTextUntil ? flashText : cur ? `● REC ${clock(cur.time)}` : '';
  $('perf').textContent = `RIDER 002 · 240 HZ · ${fmtScale(T.scale)} · ${physMs.toFixed(1)} MS${drawing[0].stride > 1 ? ' · TRAIL LOD ' + drawing[0].stride : ''}`;
}

// ---------------- destinations ----------------
let workspaceFadeTimer=0;
function go(next) {
  if (territoryBusy||next === screen || imprint?.restoring) return;
  setExplore(false);ant.setHeld(false);magnet.cancel('navigation');selectedTarget=null;selectedFrom=null;
  if(next==='imprint'||screen==='imprint'){document.body.classList.remove('workspace-shift');requestAnimationFrame(()=>{document.body.classList.add('workspace-shift');clearTimeout(workspaceFadeTimer);workspaceFadeTimer=setTimeout(()=>document.body.classList.remove('workspace-shift'),260);});}
  if(director?.active){director.close?.();director=null;clearDemo();clearIntro();}
  if (screen === 'ride' && next !== 'ride') { interruptRelease('navigation'); for (const t of thumbs) { t.id = null; t.active = false; } }
  if (next === 'imprint') { recorder.end(rider, 'imprint'); document.body.classList.add('imprint'); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, overlay.width, overlay.height); showFullAnatomy(); imprint.open(); }
  else { document.body.classList.remove('imprint'); if (screen === 'imprint') { imprint.close(); renderer.showBones(`${T.id}:${anatomyQuality}`); } }
  $('territory').classList.toggle('open', next === 'territory');
  screen = next;
  document.body.classList.toggle('interface-panel',next!=='ride');
  if(next==='territory'){syncChroma();syncBoard();syncTrail();syncExpression();}
  $('navRide').style.display = next === 'ride' ? 'none' : '';
  $('navTerritory').classList.toggle('on', next === 'territory'); if(next!=='imprint'){$('navImprint').classList.remove('on');$('navStudio').classList.remove('on');}
  last = performance.now(); acc = 0;
}
$('initiationSkip').onclick=()=>{if(publicInitiation)director?.touch();};
addEventListener('keydown',e=>{if(e.code==='Escape'&&publicInitiation)director?.touch();});
function startCinema(){if(chromaticFilm){filmStarted=true;filmSound=localScore.playing;filmTime=0;}scoreGate=false;$('scoreGate').hidden=true;last=performance.now();$('introSound').style.display='block';$('introSound').textContent=localScore.playing?'SOUND ON':'SOUND';}
$('scoreFile').onchange=e=>{const f=e.target.files?.[0];if(!f)return;try{localScore.select(f);$('scoreStatus').textContent=localScore.name+' · ready to preview';$('scoreAudio').hidden=false;$('scoreStart').disabled=false;localScore.save();}catch(e){$('scoreStatus').textContent=e.message;}};
$('scoreStart').onclick=async()=>{if(scoreBusy)return;scoreBusy=true;$('scoreStatus').textContent='Starting audio…';$('scoreStart').disabled=true;let timer;try{const started=await Promise.race([localScore.start(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Audio did not start within 8 seconds')),8000);})]);if(started&&scoreGate)startCinema();}catch(e){localScore.silence();if(scoreGate)$('scoreStatus').textContent=(e.message||'Playback unavailable')+' · Try again or enter silently.';}finally{clearTimeout(timer);scoreBusy=false;$('scoreStart').disabled=!localScore.ready;}};
$('scoreSilent').onclick=()=>{localScore.silence();startCinema();};
$('introSound').onclick=async()=>{try{const on=invitationIntro?await localScore.toggle(director?.elapsed||0):await score.toggle();$('introSound').textContent=on?'SOUND ON':'SOUND';}catch{$('introSound').textContent='SOUND UNAVAILABLE';}};
$('experienceMenu').onclick=()=>document.body.classList.toggle('experience');
$('navTerritory').onclick = () => go(screen === 'territory' ? 'ride' : 'territory');
$('navImprint').onclick = () => { if(screen!=='imprint')go('imprint');if(screen==='imprint')imprint.setWorkspace('archive'); };
$('navStudio').onclick = () => { if(screen!=='imprint')go('imprint');if(screen==='imprint')imprint.setWorkspace('studio'); };
$('navRide').onclick = () => go('ride');
$('territoryClose').onclick = () => go('ride');
function syncLight(){const b=$('lightBtn');b.textContent=['LIGHT · ORIGINAL','LIGHT · PORCELAIN','LIGHT · NIGHT CIRCUIT','LIGHT · EXPOSURE','LIGHT · SPECTRAL','LIGHT · SPECTRAL ECLIPSE'][porcelainEnabled];b.classList.toggle('on',porcelainEnabled===5);b.setAttribute('aria-pressed',String(porcelainEnabled===5));}
$('lightBtn').onclick=()=>{porcelainEnabled=(porcelainEnabled+1)%6;renderer?.setPorcelain(porcelainEnabled);syncLight();};syncLight();
// Palette choice is live presentation only; no ride reset or lighting change.
const chromaPanel=document.createElement('section');
chromaPanel.setAttribute('aria-label','World colorway');
chromaPanel.innerHTML='<p class="note">Each world includes a signature board.</p>';
const chromaGrid=document.createElement('div');
chromaGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 18px';
const chromaButtons=COLORWAYS.map(p=>{
  const b=document.createElement('button');b.type='button';
  b.style.cssText='border-radius:9px;padding:10px;display:flex;flex-direction:column;gap:8px;align-items:stretch;text-align:left;min-height:56px;touch-action:manipulation';
  const swatches=document.createElement('span');swatches.style.cssText='display:flex;gap:2px;height:16px;overflow:hidden;border-radius:3px';
  for(const hex of p.colors){const chip=document.createElement('span');chip.style.cssText='flex:1;background:'+hex;swatches.append(chip);}
  const name=document.createElement('span');name.textContent=p.name;b.append(swatches,name);
  b.onclick=()=>{if(selectWorldSignature(p.id)){syncChroma();syncBoard();}};
  chromaGrid.append(b);return [p,b];
});
function syncChroma(){for(const [p,b] of chromaButtons){const active=getColorway()===p.id;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));}}
chromaPanel.append(chromaGrid);$('lightBtn').closest('.toggles').after(chromaPanel);syncChroma();
const boardPanel=document.createElement('section');
boardPanel.setAttribute('aria-label','Board colorway');
boardPanel.innerHTML='';
const boardGrid=document.createElement('div');
boardGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 18px';
const boardButtons=BOARD_COLORWAYS.map(p=>{
 const b=document.createElement('button');b.type='button';
 b.style.cssText='border-radius:9px;padding:10px;display:flex;flex-direction:column;gap:8px;align-items:stretch;text-align:left;min-height:56px;touch-action:manipulation';
 const swatches=document.createElement('span');swatches.style.cssText='display:flex;gap:2px;height:18px;overflow:hidden;border-radius:3px';
 for(const [i,hex] of p.colors.entries()){const chip=document.createElement('span');chip.style.cssText='flex:'+(i===0?4:i===1?2:1)+';background:'+hex;swatches.append(chip);}
 const name=document.createElement('span');name.textContent=p.name;b.append(swatches,name);
 b.onclick=()=>{if(setBoardColorway(p.id))syncBoard();};
 boardGrid.append(b);return [p,b];
});
function syncBoard(){for(const [p,b] of boardButtons){const active=getBoardColorway()===p.id;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));}}
boardPanel.append(boardGrid);chromaPanel.before(boardPanel);syncBoard();
const trailPanel=document.createElement('section');
trailPanel.setAttribute('aria-label','Trail material');
trailPanel.innerHTML='<h3>Material</h3>';
const trailGrid=document.createElement('div');
trailGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 18px';
const trailButtons=TRAIL_STYLES.map(p=>{const b=document.createElement('button');b.type='button';b.style.cssText='border-radius:9px;padding:10px;text-align:left;min-height:48px;touch-action:manipulation';b.textContent=p.name;b.title=p.note;b.onclick=()=>{setTrailStyle(p.id);syncTrail();};trailGrid.append(b);return[p,b];});
function syncTrail(){for(const [p,b] of trailButtons){const active=getTrailStyle()===p.id;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));}}
trailPanel.append(trailGrid);chromaPanel.after(trailPanel);syncTrail();
const expressionPanel=document.createElement('section');
expressionPanel.setAttribute('aria-label','Trail expression');
expressionPanel.innerHTML='<h3>Expression</h3>';
const expressionGrid=document.createElement('div');
expressionGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0 18px';
const expressionButtons=TRAIL_EXPRESSIONS.map(p=>{const b=document.createElement('button');b.type='button';b.style.cssText='border-radius:9px;padding:10px;text-align:left;min-height:48px;touch-action:manipulation';b.textContent=p.name;b.title=p.note;b.onclick=()=>{setTrailExpression(p.id);syncExpression();};expressionGrid.append(b);return[p,b];});
function syncExpression(){for(const [p,b] of expressionButtons){const active=getTrailExpression()===p.id;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));}}
expressionPanel.append(expressionGrid);trailPanel.after(expressionPanel);syncExpression();
// Consolidate existing controls by intent; move original nodes rather than clone handlers.
{
 const sheet=$('territory'),header=sheet.querySelector('header');
 sheet.classList.add('workspace');
 const tabs=document.createElement('div');tabs.className='workspace-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Ride setup');
 const pages={};
 const heading=(id)=>Array.from(sheet.children).find(el=>el.tagName==='H3'&&el.textContent.trim().startsWith(id));
 const release=heading('RELEASE'),releaseRow=release.nextElementSibling,releaseNote=releaseRow.nextElementSibling;
 const lighting=heading('LIGHTING'),lightingRow=lighting.nextElementSibling,lightingNote=Array.from(sheet.children).find(el=>el.classList.contains('note')&&el.textContent.startsWith('Canon: cinematic lighting'));
 const scale=heading('SCALE'),spawn=heading('SPAWN');
 const add=(id,label,nodes)=>{const pane=document.createElement('section');pane.className='workspace-page';pane.id='setup-'+id;pane.setAttribute('role','tabpanel');pane.append(...nodes.filter(Boolean));sheet.append(pane);const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('role','tab');button.setAttribute('aria-controls',pane.id);button.onclick=()=>show(id);tabs.append(button);pages[id]={pane,button};};
 const show=id=>{for(const [key,{pane,button}] of Object.entries(pages)){pane.hidden=key!==id;button.setAttribute('aria-selected',String(key===id));}header.querySelector('h2').textContent=({territory:'Anatomy',world:'World',board:'Board',trail:'Trail',settings:'Ride settings'})[id];sheet.scrollTop=0;};
 const camRow=document.createElement('div');camRow.className='toggles';const cameraHeading=document.createElement('h3');cameraHeading.textContent='CAMERA & ANATOMY';const cameraButton=$('camBtn');cameraButton.classList.remove('ridehud');const compose=document.createElement('button');const syncCompose=()=>{compose.textContent=spectralReveal?'FRAME · REVEAL':'FRAME · TRACK';compose.setAttribute('aria-pressed',String(spectralReveal));};compose.onclick=()=>{spectralReveal=!spectralReveal;syncCompose();};syncCompose();const antAuto=document.createElement('button');antAuto.id='antAuto';antAuto.onclick=()=>{ant.setAuto(!ant.state.auto);store('continuum004.antAuto',ant.state.auto?'1':'0');syncAnt();};camRow.append(cameraButton,$('shotBtn'),$('anatomyBtn'),compose,antAuto);
 const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Anatomy details';details.append(summary,$('scaleInfo'),$('sourceNote'));
 add('territory','Anatomy',[$('cards'),$('toothSelect').previousElementSibling,$('toothSelect'),scale,$('presets'),$('scaleSlider').parentElement,spawn,$('spawns'),$('territoryGo').parentElement,details]);
 $('territoryGo').classList.add('workspace-primary');
 add('world','World',[chromaPanel]);
 add('board','Board',[boardPanel]);
 add('trail','Trail',[trailPanel,expressionPanel]);
 add('settings','Settings',[release,releaseRow,releaseNote,lighting,lightingRow,lightingNote,cameraHeading,camRow]);
 header.append(tabs);show('territory');
}

// A presentation-only launch gate. No physics, director clock or score progression while choosing.
let launchSelectionActive=false,launchSelectionDirty=false,launchSelectionSize='';
function openLaunchSelection(){
 if(launchParams.get('selection')==='off'||launchParams.has('review')||launchParams.has('perf'))return;
 const scoreWasOpen=scoreGate;
 $('scoreGate').hidden=true;launchSelectionActive=true;launchSelectionDirty=true;
 const style=document.createElement('style');
 style.textContent=`
 body.launch-selecting{touch-action:auto}
 #launchSelection{position:fixed;inset:0 0 auto;height:100%;height:100dvh;box-sizing:border-box;z-index:40;display:flex;flex-direction:column;justify-content:space-between;touch-action:pan-y;pointer-events:auto;color:#ede5d7;background:linear-gradient(180deg,rgba(12,13,14,.87),transparent 34%,transparent 55%,rgba(12,13,14,.92));}
  #launchSelection .ls-head{flex:0 0 auto;padding:calc(env(safe-area-inset-top) + 19px) max(22px,env(safe-area-inset-left)) 0;text-shadow:0 2px 14px #0f0b06}
 #launchSelection .ls-kicker{font:500 10px var(--mono);letter-spacing:.16em;opacity:.78}
 #launchSelection h1{font:500 clamp(28px,7vw,56px)/1 var(--sans);letter-spacing:-.055em;margin:9px 0}
 #launchSelection .ls-sub{font:400 12px/1.4 var(--sans);opacity:.82;margin:0}
 #launchSelection .ls-panel{width:min(680px,100%);box-sizing:border-box;align-self:center;background:rgba(18,17,16,.94);border:1px solid #ffffff24;border-bottom:0;border-radius:20px 20px 0 0;padding:0;max-height:68%;min-height:0;flex:0 1 auto;display:flex;flex-direction:column;overflow:hidden;touch-action:pan-y;backdrop-filter:blur(16px)}
 #launchSelection .ls-scroll{min-height:0;flex:1 1 auto;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:15px 18px 8px}
 #launchSelection .ls-footer{flex:0 0 auto;padding:10px 18px calc(env(safe-area-inset-bottom) + 12px);border-top:1px solid #ffffff24;background:#181613;}
 #launchSelection .ls-footer button{min-height:44px;touch-action:manipulation}
 @media (max-height:550px) and (orientation:portrait){#launchSelection .ls-panel{max-height:78%}#launchSelection .ls-head{padding-top:12px}#launchSelection .ls-sub{display:none}}
 #launchSelection .ls-label{display:flex;justify-content:space-between;align-items:center;font:500 10px var(--mono);letter-spacing:.12em;margin:0 0 9px;color:#c8beaf}
 #launchSelection .ls-worlds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #launchSelection button.ls-world{border-radius:8px;padding:8px;display:grid;gap:6px;text-align:left;font-size:9px;letter-spacing:.045em;min-width:0;touch-action:manipulation}
 #launchSelection .ls-swatches{height:20px;display:flex;overflow:hidden;border-radius:3px;gap:1px}
 #launchSelection .ls-swatches span{flex:1}
 #launchSelection .ls-world .ls-pair{display:block;font:400 8px/1.3 var(--mono);letter-spacing:0;opacity:.76;white-space:normal}
 #launchSelection .ls-world .ls-swatches span:first-child{flex:3}
 #launchSelection .ls-world .ls-swatches .ls-boardchip{flex:2;border-left:2px solid #181613}
 #launchSelection .ls-match{font-size:9px;padding:10px 8px;letter-spacing:.02em}
 #launchSelection button[aria-pressed=true]{outline:1px solid #e9dfcf;border-color:#e9dfcf;background:#ffffff16}
 #launchSelection .ls-board{display:flex;align-items:center;gap:9px;margin:12px 0 8px}
 #launchSelection select{min-width:0;flex:1;border-radius:8px;border:1px solid #ffffff28;background:#25231f;color:#f1e8da;padding:10px;font:500 11px var(--mono)}
 #launchSelection .ls-status{font:400 10px/1.4 var(--mono);color:#c8beaf;margin:7px 0 12px}
 #launchSelection .ls-enter{width:100%;border-radius:8px;background:#e9dfcf;color:#171513;font:600 12px var(--mono);padding:13px}
 /* COMPOSITION: restrained editorial atelier, fixed entry action, generous color samples. */
 #launchSelection .ls-head{padding-top:calc(env(safe-area-inset-top) + 22px)}
 #launchSelection .ls-kicker{font:500 9px var(--mono);letter-spacing:.11em}
 #launchSelection h1{font:500 clamp(30px,7vw,56px)/1.04 var(--sans);letter-spacing:-.06em;margin:8px 0 12px}
 #launchSelection .ls-panel{background:#1C1A17;border-color:#D0C5B229;backdrop-filter:none;border-radius:20px 20px 0 0}
 #launchSelection .ls-scroll{padding:16px 18px 4px}
 #launchSelection .ls-label{font:600 11px/1.2 var(--sans);letter-spacing:.015em}
 #launchSelection .ls-worlds{gap:7px}
 #launchSelection button.ls-world{background:#24211D;border:1px solid #D0C5B229;border-radius:8px;min-height:64px;padding:9px 7px;gap:5px;font:550 10px/1.25 var(--sans);letter-spacing:0;backdrop-filter:none}
 #launchSelection button.ls-world[aria-pressed=true]{outline:none;border-color:#D0C5B2;background:#373128}
 #launchSelection .ls-swatches{height:24px;gap:0;border-radius:3px}
 #launchSelection .ls-world .ls-pair{font:400 9px/1.2 var(--sans);color:#C5BAA9;opacity:1}
 #launchSelection .ls-board{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:8px;margin:0;padding:10px 0;border-bottom:1px solid #D0C5B219}
 #launchSelection .ls-board select{min-height:44px;min-width:0;width:100%;font:500 13px var(--sans);padding:8px;grid-column:2}
 #launchSelection .ls-board .ls-trail,#launchSelection .ls-board .ls-expression{grid-column:2/-1}
 #launchSelection .ls-match{min-height:44px;border-radius:8px;font:500 10px var(--sans);background:transparent;padding:8px;color:#D0C5B2}
 #launchSelection .ls-status:empty{display:none}
 #launchSelection .ls-footer{background:#1C1A17;border-color:#D0C5B229;padding-top:12px}
 #launchSelection .ls-enter{min-height:48px;background:#D0C5B2;font:650 13px var(--sans);letter-spacing:.035em;backdrop-filter:none}
 @media(max-width:360px){#launchSelection .ls-scroll{padding-inline:12px}#launchSelection .ls-footer{padding-inline:12px}#launchSelection .ls-board{grid-template-columns:65px minmax(0,1fr) auto}}
 @media (orientation:landscape){#launchSelection .ls-panel{height:100%;max-height:100%;width:min(440px,48%);align-self:flex-end;border-radius:16px 0 0 16px;border-bottom:1px solid #D0C5B229}#launchSelection .ls-head{max-width:48%;position:absolute;top:0;left:0}#launchSelection{justify-content:flex-end}#launchSelection .ls-scroll{padding-top:calc(env(safe-area-inset-top) + 12px)}}
 `;
 document.head.append(style);
 const gate=document.createElement('div');gate.id='launchSelection';gate.setAttribute('role','dialog');gate.setAttribute('aria-modal','true');gate.setAttribute('aria-label','Choose your world and board');
 gate.innerHTML='<header class="ls-head"><div class="ls-kicker">MAPO DOFU™ INDUSTRIES / HOVER BONE</div><h1 id="ls-title">Choose your world.</h1></header><section class="ls-panel"><div class="ls-scroll"><div class="ls-label"><span>World</span><span id="ls-worldname" hidden></span></div><div class="ls-worlds"></div><div class="ls-board"><div class="ls-label" style="margin:0;flex:none">Board</div><select aria-label="Board edition"></select><button type="button" class="ls-match">SIGNATURE</button></div><div class="ls-board"><div class="ls-label" style="margin:0;flex:none">Material</div><select aria-label="Trail material" class="ls-trail"></select></div><div class="ls-board"><div class="ls-label" style="margin:0;flex:none">Expression</div><select aria-label="Trail expression" class="ls-expression"></select></div><div class="ls-status" aria-live="polite"></div></div><footer class="ls-footer"><button type="button" class="ls-enter">ENTER ↗</button></footer></section>';
 const worldGrid=gate.querySelector('.ls-worlds'),boardSelect=gate.querySelector('select'),trailSelect=gate.querySelector('.ls-trail'),expressionSelect=gate.querySelector('.ls-expression');
 const worldButtons=COLORWAYS.map(p=>{const b=document.createElement('button');b.type='button';b.className='ls-world';const chips=document.createElement('span');chips.className='ls-swatches';for(const color of p.colors){const chip=document.createElement('span');chip.style.background=color;chips.append(chip);}const paired=BOARD_COLORWAYS.find(x=>x.id===SIGNATURE_BOARDS[p.id]);for(const [i,color] of [paired.colors[0],paired.colors[3]].entries()){const chip=document.createElement('span');chip.style.background=color;if(i===0)chip.className='ls-boardchip';chips.append(chip);}const name=document.createElement('span');name.textContent=p.name;const pair=document.createElement('span');pair.className='ls-pair';pair.textContent='+ '+paired.name;b.append(chips,name,pair);b.title=SIGNATURE_NOTES[p.id];b.onclick=()=>{selectWorldSignature(p.id);sync();};worldGrid.append(b);return [p,b];});
 for(const p of BOARD_COLORWAYS){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;boardSelect.append(option);}
 for(const p of TRAIL_STYLES){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;trailSelect.append(option);}
 trailSelect.onchange=()=>{setTrailStyle(trailSelect.value);sync();};
 for(const p of TRAIL_EXPRESSIONS){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;expressionSelect.append(option);}
 expressionSelect.onchange=()=>{setTrailExpression(expressionSelect.value);sync();};
 function sync(){trailSelect.value=getTrailStyle();syncTrail();expressionSelect.value=getTrailExpression();syncExpression();const world=getColorway(),board=getBoardColorway(),matched=SIGNATURE_BOARDS[world]===board;for(const [p,b] of worldButtons)b.setAttribute('aria-pressed',String(p.id===world));boardSelect.value=board;gate.querySelector('#ls-worldname').textContent=COLORWAYS.find(p=>p.id===world).name;gate.querySelector('.ls-status').textContent=matched?'':'Custom pairing';syncChroma();syncBoard();launchSelectionDirty=true;}
 boardSelect.onchange=()=>{setBoardColorway(boardSelect.value);sync();};
 gate.querySelector('.ls-match').onclick=()=>{setBoardColorway(SIGNATURE_BOARDS[getColorway()]);sync();};
 gate.querySelector('.ls-enter').onclick=()=>{launchSelectionActive=false;document.body.classList.remove('launch-selecting');gate.remove();style.remove();$('scoreGate').hidden=!scoreWasOpen;last=performance.now();acc=0;};
 // Explicit deep-link board overrides remain valid. Otherwise a new selected world gets its signature board.
 if(launchParams.has('chroma')&&!launchParams.has('board'))setBoardColorway(SIGNATURE_BOARDS[getColorway()]);
 document.body.classList.add('launch-selecting');document.body.append(gate);sync();
}

function syncIgnition(){const b=$('ignitionModeBtn');b.textContent=ignitionMode==='manual'?'RELEASE · IGNITION':'RELEASE · RESONANCE';b.setAttribute('aria-pressed',String(ignitionMode==='manual'));b.classList.toggle('on',ignitionMode==='manual');b.disabled=!faceEnabled;}
$('ignitionModeBtn').onclick=()=>{ignitionMode=ignitionMode==='manual'?'resonance':'manual';cancelRecoil(recoil);resetResonance(resonance);ignition.reset();syncIgnition();};syncIgnition();
// Camera presentation A/B: A = rotation-bounded orientation + HOLE (33096b8) · B = coupled shot + GHOST.
function applyShot() {
  $('shotBtn').innerHTML = `OCCLUSION · ${shotMode === 'B' ? 'GHOST' : 'CUTAWAY'}`;
  $('shotBtn').setAttribute('aria-pressed', shotMode === 'B' ? 'true' : 'false');
  if (continuity) continuity.configure({ coupled: shotMode === 'B' ? 1 : 0 });
}
$('anatomyBtn').onclick = async () => {
  if (!T || T.id !== 'cranium') { flash('FULL ANATOMY ONLY'); return; }
  anatomyPick = QUALITIES[(QUALITIES.indexOf(anatomyQuality) + 1) % QUALITIES.length]; store('continuum003.anatomy', anatomyPick);
  const q = await applyAnatomy(anatomyPick);
  recorder.event('anatomy', { quality: q, picked: anatomyPick, triangles: renderer.boneTriangles });
  flash(anatomyNote ? anatomyNote.toUpperCase() : `ANATOMY · ${q}`);
};
$('shotBtn').onclick = () => { shotMode = shotMode === 'B' ? 'A' : 'B'; store('continuum003.shot', shotMode); applyShot(); recorder.event('shot', { shot: shotMode, label: SHOT_LABEL[shotMode] }); flash(`SHOT ${SHOT_LABEL[shotMode]}`); };
applyShot();
// A short tap latches ANT; holding peeks without changing the latch.
const antButton=$('antBtn');let antTimer=null,antPress=null,antPeek=false;
function syncAnt(){antRuntime.syncHud($,document.body,screen==='ride');}
function setExplore(v){if(v&&!antRuntime.canExplore({riding:screen==='ride',hasRider:!!rider,directorActive:!!director?.active}))return;const before=ant.state.explore;if(before===!!v)return;antRuntime.clear();acc=0;last=performance.now();for(const k in keys)keys[k]=false;for(const t of thumbs){t.id=null;t.active=false;t.u=0;t.fade=0;}ignition.reset();clearResonance();if(v&&magnet.state.state==='locking')magnet.cancel('explore');ant.setExplore(v);syncAnt();if(rider)recorder.event('orbit-mode',{explore:!!v});}
function toggleAnt(){if(screen!=='ride'||!rider)return;if(ant.state.explore)setExplore(false);ant.toggle();syncAnt();recorder.event('ant-view',{enabled:ant.state.manual});}
$('orbitMode').onclick=()=>setExplore(!ant.state.explore);
$('orbitFind').onclick=()=>{if(rider)ant.find(rider.board().gimbal);};
$('orbitFit').onclick=()=>ant.fit();
$('orbitIn').onclick=()=>ant.zoomBy(1.3);
$('orbitOut').onclick=()=>ant.zoomBy(1/1.3);
function stopAntPress(cancel=false){if(antTimer!==null)clearTimeout(antTimer);antTimer=null;const tap=antPress!==null&&!antPeek&&!cancel;antPress=null;antPeek=false;ant.setHeld(false);if(tap)toggleAnt();syncAnt();}
ant.setAuto(store('continuum004.antAuto')==='1');
antButton.addEventListener('pointerdown',e=>{if(e.button!==0||antPress!==null||screen!=='ride'||!rider)return;e.preventDefault();antPress=e.pointerId;antPeek=false;try{antButton.setPointerCapture(e.pointerId);}catch{}antTimer=setTimeout(()=>{if(antPress!==null){antPeek=true;ant.setHeld(true);syncAnt();}},180);});
antButton.addEventListener('pointerup',e=>{if(e.pointerId===antPress)stopAntPress();});
for(const type of ['pointercancel','lostpointercapture'])antButton.addEventListener(type,e=>{if(e.pointerId===antPress)stopAntPress(true);});
antButton.addEventListener('click',e=>{if(e.detail===0)toggleAnt();});
addEventListener('blur',()=>{stopAntPress(true);antRuntime.clear();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAntPress(true);antRuntime.clear();}});
addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.target.closest?.('input,textarea,button,select')){e.preventDefault();toggleAnt();}});
syncAnt();
$('camBtn').textContent='RIDE · STEADY';$('camBtn').disabled=true;$('camBtn').onclick=null;
$('resetBtn').onclick = () => { if(territoryBusy||!rider)return;tour.event('respawn');recorder.end(rider,'reset'); reset(); };
document.addEventListener('visibilitychange', () => { tour.pause();last = performance.now(); acc = 0; if (document.visibilityState === 'hidden' && rider) {if(chromaticFilm&&filmSound&&!filmExit){$('scoreAudio').pause();const b=$('chromaticSkip');if(b){b.textContent='RESUME FILM';b.onclick=()=>{$('scoreAudio').play().then(()=>{b.textContent='SKIP FILM';b.onclick=beginFilmExit;}).catch(()=>{});};}return;}if(publicInitiation)director?.touch();magnet.cancel('hidden');padInput.reset();score.silence();localScore.silence();if(invitationIntro)$('introSound').textContent='SOUND';interruptRelease('hidden');for(const t of thumbs){t.id=null;t.active=false;t.u=0;}recorder.checkpoint(rider);} });
addEventListener('pagehide', () => { if (rider) {interruptRelease('pagehide');recorder.checkpoint(rider);}if(tourMode){tour.event('archive',{pending:archivePending,error:archiveError,lastSaved:archiveLastSaved});tour.close('pagehide');} });
if(tourMode){
 canvas.addEventListener('webglcontextlost',()=>tour.event('context-lost'));
 const tourBack=$('tourBack'),tourAbort=$('tourAbort');let exitAnyway=false;
 const snapshotArchive=()=>({pending:archivePending,error:archiveError,lastSaved:archiveLastSaved});
 const leave=()=>{tour.event('archive',snapshotArchive());tour.close('returned to tour');location.href='./world-tour.html';};
 if(tourBack){tourBack.hidden=false;document.body.classList.add('world-tour');
  tourBack.onclick=async()=>{
   if(territoryBusy)return;
   if(exitAnyway){leave();return;}
   territoryBusy=true;tourBack.disabled=true;tourBack.textContent='SAVING…';tour.pause();
   try{
    if(rider){interruptRelease('tour return');if(recorder.active)recorder.end(rider,'world tour');}
    const writes=[...archiveWrites];let timer;
    try{await Promise.race([Promise.allSettled(writes),new Promise(resolve=>{timer=setTimeout(resolve,4000);})]);}finally{clearTimeout(timer);}
    tour.event('archive',snapshotArchive());
    if(archivePending||archiveError){exitAnyway=true;tourBack.textContent='LEAVE ANYWAY';flash('SAVE NOT CONFIRMED · OPEN ARCHIVE OR LEAVE ANYWAY');}
    else{leave();return;}
   }catch(e){exitAnyway=true;tourBack.textContent='LEAVE ANYWAY';flash('SAVE NOT CONFIRMED · '+(e.message||'UNAVAILABLE'));}
   finally{territoryBusy=false;tourBack.disabled=false;last=performance.now();acc=0;}
  };
 }
 if(tourAbort){tourAbort.hidden=false;tourAbort.onclick=()=>{if(!territoryReady){tour.close('returned during load');location.href='./world-tour.html';}};}
 addEventListener('pageshow',e=>{if(e.persisted&&!tour.current)location.reload();});
}

// ---------------- TERRITORY sheet ----------------
let pick = { id: FOOT_PARK, scale: 8, spawn: null };
const toSlider = (q, s) => Math.round((Math.log(s / q.min) / Math.log(q.max / q.min)) * 1000);
const fromSlider = (q, v) => { const s = q.min * Math.pow(q.max / q.min, v / 1000); return Math.round(s * 20) / 20; };
function buildTerritorySheet() {
  pick = { id: T.id, scale: T.scale, spawn: spawn.name };
  const cards = $('cards'); cards.innerHTML = '';
  for (const [id, def] of Object.entries(TERRITORIES)) {
    if(!qualification.territories[id]||id.startsWith('tooth-'))continue;
    const q = qualification.territories[id], b = document.createElement('button');
    b.className = 'card'; b.dataset.id = id; b.disabled = !q?.admitted;
    b.innerHTML = `<b>${def.name} <i>/ ${def.feature}</i></b><span>${def.blurb}</span><span>${q?.admitted ? `${fmtScale(q.min)} – ${fmtScale(q.max)}` : 'Unavailable'}</span>`;
    b.onclick = () => { pick.id = id; pick.scale = q.presets[q.default]; pick.spawn = null; syncTerritorySheet(); };
    cards.append(b);
  }
  const select=$('toothSelect');select.hidden=true;select.previousElementSibling.hidden=true;select.replaceChildren(new Option('Choose bone',''));for(const [id,def] of Object.entries(TERRITORIES))if(id.startsWith('tooth-'))select.add(new Option(def.feature+' · '+def.name,id));select.onchange=()=>{if(!select.value)return;pick.id=select.value;pick.scale=PRESETS.PARK;pick.spawn=null;syncTerritorySheet();};
  $('scaleSlider').oninput = (e) => { const q = qualification.territories[pick.id]; pick.scale = fromSlider(q, +e.target.value); syncTerritorySheet(false); };
  $('territoryGo').onclick = async () => { if(territoryBusy)return;$('territoryStatus').textContent = ''; try { await enterTerritory(pick.id, pick.scale, pick.spawn); pick={id:T.id,scale:T.scale,spawn:spawn.name};go('ride'); syncTerritorySheet(); } catch (e) { $('territoryStatus').textContent = e.message; } };
  syncTerritorySheet();
}
function syncTerritorySheet(moveSlider = true) {
  const q = qualification.territories[pick.id], def = TERRITORIES[pick.id];
  for (const c of $('cards').children) c.classList.toggle('on', c.dataset.id === pick.id);
  $('toothSelect').value=pick.id.startsWith('tooth-')?pick.id:'';
  const pr = $('presets'); pr.innerHTML = '';
  for (const [name, s] of Object.entries(q.presets)) { const b = document.createElement('button'); b.textContent = `${name} ${fmtScale(s)}`; b.classList.toggle('on', Math.abs(s - pick.scale) < 1e-9); b.onclick = () => { pick.scale = s; syncTerritorySheet(); }; pr.append(b); }
  $('scaleMin').textContent = fmtScale(q.min); $('scaleMax').textContent = fmtScale(q.max); $('scaleValue').textContent = fmtScale(pick.scale);
  if (moveSlider) $('scaleSlider').value = String(toSlider(q, pick.scale));
  const m = q.measured.find((x) => Math.abs(x.scale - pick.scale) < 1e-9);
  $('scaleNote').textContent = '';
  $('scaleInfo').textContent = m ? `Measured here: ${m.meanSpeed.toFixed(2)} m/s mean, ${(m.support * 100).toFixed(1)}% support, ${m.rejectionsPerSecond.toFixed(1)} rejections/s, ${(m.contactImmobileFraction * 100).toFixed(1)}% contact-immobile. The instrument never changes; the anatomy does.` : `Experimental scale. Starting positions and a short contact trial are checked on entry. No sustained ride qualification yet.`;
  const sp = $('spawns'); sp.innerHTML = '';
  const names = pick.id === T.id && Math.abs(pick.scale - T.scale) < 1e-9 ? spawns.map((s) => s.name) : q.spawns;
  for (const n of names) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', n === (pick.spawn || names[0])); b.onclick = () => { pick.spawn = n; syncTerritorySheet(false); }; sp.append(b); }
  $('sourceNote').textContent = `${def.name}: ${qualification.territories[pick.id].source}. Spawns are re-validated at the chosen scale on arrival.`;
}

// ---------------- API for IMPRINT ----------------
const app = {
  get T() { return T; }, get rider() { return rider; }, get W() { return W; }, get H() { return H; },
  enterTerritory, go, setGhost, clearGhost, flash, boneModel, storeReady,
  get archiveStatus(){return {pending:archivePending,error:archiveError,lastSaved:archiveLastSaved};},
  rideFromLine(line) {
    // Spawn at the line's starting configuration (validated), at the line's own scale.
    const st = line.start.pose, sp = { id: TERRITORIES[line.territory]?.part, point: [st.gx, st.gy, st.gz], normal: [st.nx, st.ny, st.nz], forward: [st.hx, st.hy, st.hz], name: 'LINE START' };
    return enterTerritory(line.territory, line.scale, null, sp);
  },
};
window.__dentitionEvidence=evidence;
window.__atlas = {get cameraHardening(){return cameraGuard.report();},get cameraHardeningFrame(){return cameraGuard.last;},get worldTour(){return tour.current;},get cameraCanon(){return CAMERA_CANON;},get ant(){return ant.state;},get airborneCamera(){return airCamera.state;},get field(){return field.state;},get collection(){return {storage:evidence.storage,asset:evidence.asset,territory:T?.id,teeth:T?.bones?.map(t=>t.id)};},get district(){return {attempts:schoolAttempts,entry:schoolReport,magnet:magnet.state,selectedTarget,magneticTransfers:rider?.m.overdrive.magneticTransfers||0,pad:padState};},get transfer(){return rider?.transferState;},get porcelain(){return porcelainEnabled===1;},get nightCircuit(){return porcelainEnabled===2;},get lightingMode(){return ['original','porcelain','night','exposure','spectral','eclipse'][porcelainEnabled];}, get faceValue(){return {enabled:faceEnabled,mode:ignitionMode,target:faceTarget,visual:faceVisual,pending:ignition.pending,eligible:faceAllowed()};}, get photometric(){const t=directorFrame?.scene?.T||T;return {enabled:canonLighting,active:!!presentedLighting,profile:presentedLighting,territory:t?.id,scale:t?.scale,stations:[],shot:directorFrame?.shot,elapsed:director?.elapsed};}, get typography(){return spatialTitles.diagnostics;}, get audio(){return localScore.diagnostics;}, get phaseAlignment(){return aligned?{arm:phaseArm,phase:resonance.phase,receptive:resonance.receptive,returning:resonance.returning,connected:resonance.connected}:null;}, get invitation(){return departureEvidence;}, get director(){return director;}, get loop() { return { acc, last, physMs, screen }; }, get rider() { return rider; }, get T() { return T; }, get screen() { return screen; }, get ghost() { return ghost; }, get drawing() { return drawing; }, recorder, storeReady, thumbs, readInput, app, get imprint() { return imprint; }, get continuity() { return continuity; }, get cam() { return cam; }, get wedge() { return wedge; }, perfLog, get anatomy() { return { quality: anatomyQuality, picked: anatomyPick, note: anatomyNote, triangles: renderer.boneTriangles }; } };
function contactReport(){
 const report=cameraGuard.report(),contact=rider?.contactLiberation??null;
 // Resolve source identity only on explicit export; never build triangle grids during riding.
 // A nearest-point lookup is evidence, not a claim that an ambiguous edge has one triangle.
 const last=contact?.last,idx=T?.physical?.index;
 if(last?.at&&last.obstacle&&idx){try{const h=idx.locate(last.obstacle,last.at.map(v=>v/T.scale),4e-6);if(h)contact.last={...last,sourceTriangle:h.tri,triangleMatch:'nearest surface at exported hit'};}catch(e){contact.last={...last,triangleMatch:'unavailable'};}}
 return {...report,schema:'hoverbone.quiet-camera.008',contact};
}
if(cameraQA){const b=document.getElementById('cameraQAExport');b.hidden=false;b.onclick=()=>{const blob=new Blob([JSON.stringify(contactReport(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hoverbone-quiet-008-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);};}
boot();
