// HOVERBONE CANDIDATE 001 — differential proof that the bare-entry preset changes nothing else.
// The prior resolver is a byte-identical copy of assets/atlas/marrow-profile.js at b4d0473
// (SHA-256 dab3632b41688e4b6fe123f61271d31461f68f02c1dc12680b3fa858fb95ae4e).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const load=source=>{const env={URL};vm.runInNewContext(source,env);return env.BodyMarrowProfile;};
const priorSource=read('./fixtures/marrow-profile-b4d0473.js');
const now=load(read('../assets/atlas/marrow-profile.js')),prior=load(priorSource);

// The accepted TELEKINESIS route exactly as tests/yoke-tether-native.spec.mjs requests it (checkpoint 74fd1b6).
const TELEKINESIS='mode=marrow&instrument=embodiment&feedback=kinetic&torsion=rhythmic&rideRefinement=intention&magneticRelease=impulse&cameraRefinement=lookahead&flightStudy=yoke&yokeAuthority=tether&fluxPresentation=force';
// The same configuration as written in the CONVERGENCE III audit (adds the default tourRegion=cranial).
const AUDIT='mode=marrow&tourRegion=cranial&rideRefinement=intention&instrument=embodiment&torsion=rhythmic&cameraRefinement=lookahead&feedback=kinetic&magneticRelease=impulse&flightStudy=yoke&yokeAuthority=tether&fluxPresentation=force';
const BASES=['https://example.test/atlas/','https://example.test/atlas/?source=axis&axisRegion=2&presenceResume=1&gravityProfile=explorer','https://example.test/atlas/?presence=1&gravity=1&nexus=1&essence=1&expedition=1'];

const viaEntry=(P,base,query)=>{const u=new URL(base);const accepted=P.entry(u,new URLSearchParams(query));return {accepted,href:u.href};};
const viaApply=(P,href)=>{const u=new URL(href);const accepted=P.apply(u.searchParams);return {accepted,href:u.href};};
const isBare=query=>{const p=new URLSearchParams(query);const k=[...p.keys()];return k.length===1&&k[0]==='mode'&&p.get('mode')==='marrow';};

test('fixture is the exact b4d0473 resolver',()=>{
 assert.equal(createHash('sha256').update(priorSource).digest('hex'),'dab3632b41688e4b6fe123f61271d31461f68f02c1dc12680b3fa858fb95ae4e');
});

test('bare ordinary entry resolves byte-identically to the accepted TELEKINESIS route',()=>{
 for(const base of BASES){
  const bare=viaEntry(now,base,'mode=marrow'),accepted=viaEntry(prior,base,TELEKINESIS);
  assert.equal(bare.accepted,true);assert.equal(bare.href,accepted.href);
  assert.equal(viaEntry(now,base,TELEKINESIS).href,accepted.href);
 }
});

test('candidate keeps every accepted parameter through canonical validation',()=>{
 const p=new URL(viaEntry(now,BASES[0],'mode=marrow').href).searchParams;
 for(const [k,v] of Object.entries({mode:'marrow',rideProfile:'convergence',tourRegion:'cranial',instrument:'embodiment',feedback:'kinetic',torsion:'rhythmic',rideRefinement:'intention',magneticRelease:'impulse',cameraRefinement:'lookahead',flightStudy:'yoke',yokeAuthority:'tether',fluxPresentation:'force',vehicle:'vector',thumb:'tangent',elastic:'recoil',cockpitUI:'bare'}))assert.equal(p.get(k),v,k);
 for(const k of ['fluxAudio','continuousFlight','symbiosis'])assert.equal(p.has(k),false,k);
});

test('audit spelling resolves to the same parameter set (order differs only)',()=>{
 const sorted=href=>[...new URL(href).searchParams].map(([k,v])=>k+'='+v).sort().join('&');
 for(const base of BASES)assert.equal(sorted(viaEntry(now,base,'mode=marrow').href),sorted(viaEntry(prior,base,AUDIT).href));
});

test('previous bare default stays reachable byte-identically as mode=marrow&rideProfile=convergence',()=>{
 for(const base of BASES)assert.deepEqual(viaEntry(now,base,'mode=marrow&rideProfile=convergence'),viaEntry(prior,base,'mode=marrow'));
});

test('mode=marrow&tourRegion=cranial keeps the previous bare parameter set (order differs only)',()=>{
 const sorted=href=>[...new URL(href).searchParams].map(([k,v])=>k+'='+v).sort().join('&');
 for(const base of BASES)assert.equal(sorted(viaEntry(now,base,'mode=marrow&tourRegion=cranial').href),sorted(viaEntry(prior,base,'mode=marrow').href));
});

test('resolved candidate is stable on atlas reload',()=>{
 for(const base of BASES){const {href}=viaEntry(now,base,'mode=marrow');assert.deepEqual(viaApply(now,href),{accepted:true,href});}
});

test('every documented deep link resolves exactly as before',()=>{
 const links=JSON.parse(read('./fixtures/marrow-deep-links.json'));assert.ok(links.length>=50);let bare=0;
 for(const link of links){
  const u=new URL(link,'https://example.test'),query=u.search.slice(1);
  if(u.pathname.startsWith('/atlas/'))assert.deepEqual(viaApply(now,u.href),viaApply(prior,u.href),link);
  if(isBare(query)){bare++;continue;}
  for(const base of BASES)assert.deepEqual(viaEntry(now,base,query),viaEntry(prior,base,query),link);
 }
 assert.equal(bare,1);
});

test('20000 generated requests resolve exactly as before except the bare entry',()=>{
 let seed=0x5eed2026;const rand=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 const pick=a=>a[Math.floor(rand()*a.length)];
 const pools={rideProfile:['historical','convergence','x'],tourRegion:['cranial','iliac','costal','dorsal','vertebral','lumbar','unknown',''],cameraRefinement:['lookahead','x'],torsion:['coupled','rhythmic','x'],instrument:['precision','linkage','embodiment','x'],magneticRelease:['impulse','x'],feedback:['calibrated','kinetic','x'],flightStudy:['yoke','x'],yokeAuthority:['vector','tether','symbiosis','symbiosis2','x'],fluxPresentation:['plasma','force','resonance','x'],fluxAudio:['1','0'],rideRefinement:['fluidity','intention','x'],cockpit:['1','0'],vehicle:['vector','bone-acid'],resolution:['auto','x'],terrain:['adaptive'],flow:['review','slipstream','kinesis'],kinesisRoute:['diagonal'],worldTour:['1'],steering:['vehicle','camera'],touch:['single','dual','flow','levitation','field'],thumb:['tangent','riptide'],elastic:['recoil'],anchor:['contact'],anchorSteering:['screen'],contactTracking:['optical'],cockpitUI:['bare'],stance:['1'],footprint:['1'],fieldCamera:['1'],fieldLook:['1'],fieldSteering:['calm'],resistance:['1'],liftMapping:['gate','travel','x'],cockpitVersion:['1'],presenceResume:['1'],resonance:['1'],utm_source:['x']};
 const keys=Object.keys(pools);let bare=0,checked=0;
 for(let i=0;i<20000;i++){
  const pairs=[];const r=rand();
  if(r<.9)pairs.push(['mode','marrow']);else if(r<.95)pairs.push(['mode',pick(['explore','','MARROW'])]);
  const n=Math.floor(rand()*(rand()<.3?3:10));for(let j=0;j<n;j++){const k=pick(keys);pairs.push([k,pick(pools[k])]);}
  if(rand()<.05)pairs.push(['mode','marrow']);
  for(let j=pairs.length-1;j>0;j--){const m=Math.floor(rand()*(j+1));[pairs[j],pairs[m]]=[pairs[m],pairs[j]];}
  const query=new URLSearchParams(pairs).toString(),base=BASES[i%BASES.length];
  assert.deepEqual(viaApply(now,base+(base.includes('?')?'&':'?')+query),viaApply(prior,base+(base.includes('?')?'&':'?')+query),query);
  if(isBare(query)){bare++;assert.equal(viaEntry(now,base,query).href,viaEntry(prior,base,TELEKINESIS).href);continue;}
  assert.deepEqual(viaEntry(now,base,query),viaEntry(prior,base,query),query);checked++;
 }
 assert.ok(bare>1000&&checked>15000,`bare ${bare}, checked ${checked}`);
});

test('near-miss bare spellings keep prior behaviour',()=>{
 for(const query of ['mode=marrow&mode=marrow','mode=marrow&utm_source=nexus','mode=MARROW','mode=marrow&tourRegion=','mode=marrow&rideProfile=historical'])
  for(const base of BASES)assert.deepEqual(viaEntry(now,base,query),viaEntry(prior,base,query),query);
});

test('preset is not shared mutable state',()=>{
 const a=viaEntry(now,BASES[0],'mode=marrow').href;viaEntry(now,BASES[0],'mode=marrow&instrument=precision');assert.equal(viaEntry(now,BASES[0],'mode=marrow').href,a);
});
