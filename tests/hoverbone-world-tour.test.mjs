import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TOUR_STOPS,TOUR_KEY,createTourCapture,readTour,writeTour,summarizeFrames,validTourScale} from '../experiments/hoverbone-atlas/world-tour.mjs';
import {inventoryFor,entryBones} from '../experiments/hoverbone-atlas/continuum-play-territory.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('all nine tour destinations match actual territory inventory, including all 143 source labels',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../assets/atlas/vhf/unity/v1/manifest.json',import.meta.url),'utf8'));
 assert.equal(TOUR_STOPS.length,9);
 for(const s of TOUR_STOPS){const id=s.slug==='thorax'?'continuum-thorax-full':'continuum-'+s.slug;const ids=inventoryFor(id),entries=entryBones(id);assert.equal(ids.length,s.count);assert.equal(new Set(entries).size,entries.length);assert.ok(entries.every(e=>ids.includes(e)));}
 assert.deepEqual([...inventoryFor('continuum-foot-gate')].sort(),manifest.structures.map(s=>s.id).sort());
 assert.deepEqual([null,'4','8','16','99'].map(validTourScale),[8,4,8,16,8]);
});
test('loading, failed entry, mismatch and successful fallback remain separate durable records',()=>{
 let now=0;const storage=memory(),c=createTourCapture({storage,enabled:true,clock:()=>now,stamp:()=>String(now)});
 c.begin('full',8,143);now=50;c.stage('validating spawns');assert.equal(readTour(storage).runs[0].stage,'validating spawns');
 now=100;c.failed(Error('no start'));c.begin('park',8,38);now=200;c.admitted('park',38,100);c.close();
 const report=readTour(storage);assert.deepEqual(report.runs.map(r=>r.state),['failed','entered']);assert.equal(report.runs[0].error,'no start');assert.equal(report.runs[1].entryMs,100);
 c.begin('full',8,143);c.admitted('full',38,100);c.close();assert.equal(readTour(storage).runs.at(-1).state,'mismatch');
 c.begin('full',8,143);c.close('left during load');assert.equal(readTour(storage).runs.at(-1).state,'interrupted');
});
test('ride and ANT observations distinguish foreground intervals, driven time and transfer outcomes',()=>{
 let now=0;const storage=memory(),c=createTourCapture({storage,enabled:true,clock:()=>now,stamp:()=>String(now)});
 c.begin('park',8,38);now=100;c.admitted('park',38,100);
 c.frame({ms:17,mode:'ride'});for(let i=0;i<100;i++){now+=16;c.frame({ms:16,mode:'ride',driven:true,drawMs:2,physicsMs:3});}
 c.frame({ms:4000,mode:'ride',visible:false});c.frame({ms:60000,mode:'ride'});c.frame({ms:200,mode:'ride'});
 c.pause();c.frame({ms:10000,mode:'ant'});c.frame({ms:20,mode:'ant'});
 c.event('request');c.event('request');c.event('launch');c.event('land',true);c.event('wedge');c.event('respawn');c.event('context-lost');c.event('archive',{pending:0,error:'',lastSaved:'test'});c.close();
 const run=readTour(storage).runs[0];assert.equal(run.ride.frames,101);assert.equal(run.ride.over100,1);assert.equal(run.ant.frames,1);
 assert.equal(summarizeFrames(run.ride).drivenSeconds,1.6);assert.equal(summarizeFrames(run.ride).p95UpperMs,16.8);
 assert.deepEqual(run.transfer,{requested:2,launches:1,landed:1,supported:1});assert.equal(run.wedges,1);assert.equal(run.respawns,1);assert.equal(run.contextLosses,1);assert.equal(run.archive.lastSaved,'test');
});
test('disabled capture makes no writes; reports bounded and notes preserved',()=>{
 let now=0;const storage=memory();const off=createTourCapture({storage,enabled:false});off.begin('park',8,38);off.close();assert.equal(storage.getItem(TOUR_KEY),null);
 writeTour(storage,{version:1,runs:[],notes:'keep'});
 const c=createTourCapture({storage,enabled:true,clock:()=>now,stamp:()=>String(now)});
 for(let i=0;i<40;i++){now++;c.begin('park',8,38);c.admitted('park',38,10);c.close();}
 const report=readTour(storage);assert.equal(report.runs.length,32);assert.equal(report.notes,'keep');assert.equal(report.runs.at(-1).state,'entered');
 assert.equal(writeTour({setItem(){throw Error('quota');}},report),false);assert.deepEqual(readTour({getItem(){throw Error('denied');}}),{version:1,runs:[],notes:''});
});
