import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../assets/atlas/marrow-profile.js',import.meta.url),'utf8');
const env={URL};vm.runInNewContext(source,env);const {apply,entry}=env.BodyMarrowProfile;
const make=()=>new URL('https://example.test/atlas/?source=axis&axisRegion=2&presenceResume=1&gravityProfile=explorer');
const required={rideProfile:'convergence',worldTour:'1',vehicle:'vector',resolution:'auto',cockpit:'1',touch:'field',fieldSteering:'calm',thumb:'tangent',elastic:'recoil',anchor:'contact',contactTracking:'optical',anchorSteering:'screen',cockpitUI:'bare',steering:'vehicle'};
for(const [region,axis] of Object.entries({cranial:3,iliac:0,costal:1,dorsal:1,vertebral:1,lumbar:0}))test('ordinary entry '+region,()=>{const u=make();assert.equal(entry(u,new URLSearchParams('mode=marrow&tourRegion='+region)),true);for(const [k,v] of Object.entries(required))assert.equal(u.searchParams.get(k),v);assert.equal(u.searchParams.get('axisRegion'),String(axis));assert.equal(u.searchParams.get('tourRegion'),region);assert.equal(u.searchParams.has('presenceResume'),false);const before=u.href;assert.equal(apply(u.searchParams),true);assert.equal(u.href,before);});
test('plain direct atlas and stale flags normalize before mount',()=>{const u=new URL('https://example.test/atlas/?mode=marrow&tourRegion=unknown&flow=kinesis&terrain=adaptive&thumb=riptide&vehicle=bone-acid');assert.equal(apply(u.searchParams),true);assert.equal(u.searchParams.get('tourRegion'),'cranial');for(const [k,v] of Object.entries(required))assert.equal(u.searchParams.get(k),v);for(const k of ['flow','terrain'])assert.equal(u.searchParams.has(k),false);});
test('explicit historical direct atlas is untouched',()=>{const u=new URL('https://example.test/atlas/?mode=marrow&rideProfile=historical&thumb=riptide');const before=u.href;assert.equal(apply(u.searchParams),false);assert.equal(u.href,before);});
test('explicit historical entry retains comparison',()=>{const u=make();entry(u,new URLSearchParams('mode=marrow&rideProfile=historical&vehicle=vector&cockpit=1&thumb=riptide&touch=field'));assert.equal(u.searchParams.get('rideProfile'),'historical');assert.equal(u.searchParams.get('thumb'),'riptide');assert.equal(u.searchParams.get('axisRegion'),'3');assert.equal(u.searchParams.has('worldTour'),false);assert.equal(apply(u.searchParams),false);});
test('non-MARROW entry and direct atlas unchanged',()=>{const u=make(),before=u.href;assert.equal(entry(u,new URLSearchParams('mode=explore')),false);assert.equal(apply(u.searchParams),false);assert.equal(u.href,before);});


test('unqualified expression cannot activate through entry or direct atlas',()=>{for(const mode of ['coupled','rhythmic']){const u=make();entry(u,new URLSearchParams('mode=marrow&rideRefinement=intention&torsion='+mode));assert.equal(u.searchParams.has('torsion'),false);assert.equal(u.searchParams.get('rideRefinement'),'intention');u.searchParams.set('torsion',mode);apply(u.searchParams);assert.equal(u.searchParams.has('torsion'),false);}});
