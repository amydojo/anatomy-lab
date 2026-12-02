import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
const SHA='e64ef983520090af7b07b2e3f67e6fc365a615b17d5ba457faf2039f3920fb66';
const MANIFEST='2fdd5646e81e66ab16458091fdc9d8a45ffbbc1465f5f2bb0056f07cedc953d7';
const destinations=[['cranial',3,/skull_cranial_maxilla$/i],['iliac',0,/hip_(left|right)$/i],['dorsal',1,/scapula_(left|right)$/i],['costal',1,/rib_\d+_(left|right)$/i],['vertebral',1,/vertebra_t\d+$/i],['lumbar',0,/vertebra_l\d+$/i]];
test('CONVERGENCE actual component identities, regional lifecycle and reload',async({page},info)=>{
 test.setTimeout(600000);const evidence=[];const read=()=>page.evaluate(()=>window.__MARROW__?.report()||null);
 const report=async(id,axis,match)=>{
  await expect.poll(async()=>{const r=await read();return r?.active&&r?.worldTour?.region===id&&!r.worldTour.busy&&r.convergence?.vehicle?.verified===true;},{timeout:90000}).toBe(true);
  const r=await read();evidence.push({phase:'entry',id,report:r});expect(r.convergence.sourceManifest).toBe(MANIFEST);expect(r.convergence.sourceRegion).toBe(axis);
  expect(r.simulation.id).toMatch(match);if(id!=='cranial')expect(r.worldTour.probe.hit.id).toMatch(match);
  expect(r.vector.sha256).toBe(SHA);expect(r.vector.active).toBe(true);expect(r.vector.storage.digest).toBe('verified');
  expect(r.renderer.vehicleAsset).toBe('vector');expect(r.renderer.vehicleTriangles).toBe(19986);expect(r.renderer.marrowVehicleDrawCalls).toBe(5);
  expect(r.vector.adaptive).toBe(true);expect(r.terrain.mode).toBe('legacy');expect(r.cockpit.profile).toBe('tangent');
  expect(r.camera.anchor.profile).toBe('contact');expect(r.camera.anchor.tracking).toBe('optical');
  const cockpit=page.locator('.cockpit[data-thumb=tangent][data-recoil=true][data-calm=true][data-field=true]');await expect(cockpit).toBeVisible();
  expect(r.cockpit.active).toBe(0);return r;
 };
 try{
  await page.goto('/play/?mode=marrow&rideProfile=convergence');await page.bringToFront();
  let prior=null;
  for(const [id,axis,match] of destinations){
   if(prior)await page.getByRole('combobox',{name:'WORLD TOUR region'}).selectOption(id);
   const initial=await report(id,axis,match);if(prior){expect(initial.lifecycle.entries).toBeGreaterThan(prior.lifecycle.entries);expect(initial.lifecycle.exits).toBeGreaterThan(prior.lifecycle.exits);}
   const root=page.locator('.cockpit[data-thumb=tangent]'),a=root.locator('[data-role=carve]'),b=root.locator('[data-role=flow]');const aa=await a.boundingBox(),bb=await b.boundingBox();
   const x=aa.x+aa.width*.5,y=aa.y+aa.height*.65,u=bb.x+bb.width*.5,v=bb.y+bb.height*.65;
   const send=(el,type,id,x,y)=>el.dispatchEvent('pointer'+type,{pointerId:id,pointerType:'touch',button:0,buttons:type==='up'||type==='cancel'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true});
   await send(a,'down',1,x,y);await send(b,'down',2,u,v);await send(b,'move',2,u,v-30);await expect.poll(async()=>(await read()).cockpit.intent.push).toBeGreaterThan(.5);
   await send(a,'move',1,x+25,y-15);await expect.poll(async()=>(await read()).cockpit.intent.mono?.recoil).toBe(true);
   await expect.poll(async()=>{const r=await read();return Math.hypot(...r.simulation.p.map((n,i)=>n-initial.simulation.p[i]));},{timeout:15000}).toBeGreaterThan(.002);
   await send(b,'up',2,u,v-30);await send(a,'cancel',1,x,y);await expect.poll(async()=>(await read()).cockpit.active).toBe(0);
   prior=await read();evidence.push({phase:'ride',id,report:prior,trace:await page.evaluate(()=>window.__MARROW__.exportAnchor())});await page.screenshot({path:info.outputPath(id+'.png')});
  }
  await page.reload();await page.bringToFront();await report('lumbar',0,destinations.at(-1)[2]);
 }finally{evidence.push({phase:'final',report:await read()});writeFileSync(info.outputPath('convergence-evidence.json'),JSON.stringify(evidence,null,2));}
});

test('ordinary non-MARROW and explicit historical routes remain separate',async({page})=>{
 await page.goto('/play/');
 await expect(page).toHaveURL(/\/atlas\//);
 expect(new URL(page.url()).searchParams.get('mode')).not.toBe('marrow');
 expect(new URL(page.url()).searchParams.has('rideProfile')).toBe(false);
 await page.goto('/play/?mode=marrow&rideProfile=historical&cockpit=1&thumb=riptide&touch=field');
 await expect(page).toHaveURL(/\/atlas\//);
 const p=new URL(page.url()).searchParams;
 expect(p.get('rideProfile')).toBe('historical');expect(p.get('thumb')).toBe('riptide');expect(p.has('worldTour')).toBe(false);
});
