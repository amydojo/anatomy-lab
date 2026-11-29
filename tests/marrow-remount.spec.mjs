import {test,expect} from '@playwright/test';import {writeFileSync} from 'node:fs';
const distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
test('deliberate regional remount from TANGENT with held controls, cancel and new movement',async({page},info)=>{
 test.setTimeout(360000);const evidence=[],read=()=>page.evaluate(()=>window.__MARROW__?.report()||null);
 const ready=async region=>{await expect.poll(async()=>{const r=await read();return r?.active&&r?.worldTour?.region===region&&!r.worldTour.busy&&r.convergence?.vehicle?.verified===true;},{timeout:120000}).toBe(true);await expect.poll(async()=>(await read()).camera?.basis?.length).toBe(9);return read();};
 const root=page.locator('.cockpit[data-thumb=tangent]'),a=root.locator('[data-role=carve]'),b=root.locator('[data-role=flow]'),menu=page.locator('.flow-menu'),open=menu.locator('[data-remount=open]'),apply=menu.locator('[data-remount=apply]'),cancel=menu.locator('[data-remount=cancel]');
 const send=(el,type,id,x,y)=>el.dispatchEvent('pointer'+type,{pointerId:id,pointerType:'touch',button:0,buttons:type==='up'||type==='cancel'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true});
 async function grip(id){const aa=await a.boundingBox(),bb=await b.boundingBox(),x=aa.x+aa.width*.5,y=aa.y+aa.height*.65,u=bb.x+bb.width*.5,v=bb.y+bb.height*.65;await send(a,'down',id,x,y);await send(b,'down',id+1,u,v);await send(a,'move',id,x+20,y-15);await send(b,'move',id+1,u,v-32);await expect.poll(async()=>(await read()).cockpit.intent.push).toBeGreaterThan(.5);return {id,x,y,u,v};}
 async function release(g){await send(a,'up',g.id,g.x,g.y);await send(b,'up',g.id+1,g.u,g.v);await expect.poll(async()=>(await read()).cockpit.active).toBe(0);}
 try{await page.goto('/play/?mode=marrow&rideRefinement=intention');await page.bringToFront();
 for(const [region,axis] of [['cranial',3],['iliac',0]]){
  if(region!=='cranial')await page.getByRole('combobox',{name:'WORLD TOUR region'}).selectOption(region);
  const initial=await ready(region);expect(initial.convergence.refinement).toBe('intention');expect(initial.convergence.sourceRegion).toBe(axis);expect(initial.camera.anchor.tracking).toBe('optical');await expect(open).toBeHidden();
  const g=await grip(10);await expect.poll(async()=>distance((await read()).simulation.p,initial.simulation.p),{timeout:25000}).toBeGreaterThan(.003);expect((await read()).simulation.remounts).toBe(initial.simulation.remounts);
  await menu.locator(':scope > summary').click();await expect(open).toBeVisible();await expect.poll(async()=>(await read()).cockpit.active).toBe(0);
  await open.click();await expect(apply).toBeVisible();await cancel.click();await expect(apply).toBeHidden();expect((await read()).simulation.remounts).toBe(initial.simulation.remounts);
  await open.click();await page.screenshot({path:info.outputPath(region+'-confirm.png')});await apply.click();await expect(menu).not.toHaveAttribute('open','');await expect.poll(async()=>(await read()).simulation.remounts).toBe(initial.simulation.remounts+1);
  // Stale moves without new pointerdown cannot reacquire either channel.
  await send(a,'move',g.id,g.x+38,g.y-25);await send(b,'move',g.id+1,g.u,g.v-45);
  await expect.poll(async()=>{const r=await read();return r.cockpit.active===0&&r.simulation.speed<1e-8&&r.camera?.basis?.length===9;},{timeout:15000}).toBe(true);
  const reset=await read();expect(reset.remount.kind).toBe('explicit-entry-reset');expect(reset.remount.region).toBe(region);expect(reset.remount.axis).toBe(axis);expect(reset.remount.support.id).toBe(initial.simulation.id);expect(reset.remount.support.error).toBeLessThanOrEqual(.001);expect(reset.remount.support.normalAlignment).toBeGreaterThanOrEqual(.98);expect(distance(reset.simulation.p,initial.simulation.p)).toBeLessThan(.0001);expect(reset.simulation.ground).toBe(true);expect(reset.remount.rideDistanceDelta).toBe(0);expect(reset.remount.flightDelta).toBe(0);expect(reset.cockpit.intent.push||0).toBe(0);expect(reset.camera.basis.every(Number.isFinite)).toBe(true);expect(reset.camera.anchor.tracking).toBe('optical');expect(reset.camera.trackingError).toBeLessThan(.05);expect(reset.camera.mode).toBe(initial.camera.mode);
  await release(g);await page.screenshot({path:info.outputPath(region+'-reset.png')});const g2=await grip(20);await expect.poll(async()=>distance((await read()).simulation.p,reset.simulation.p),{timeout:25000}).toBeGreaterThan(.003);await release(g2);const ridden=await read();expect(ridden.simulation.remounts).toBe(reset.simulation.remounts);expect(ridden.convergence.vehicle.verified).toBe(true);evidence.push({region,initial,reset,ridden});
 }
 }finally{writeFileSync(info.outputPath('remount-evidence.json'),JSON.stringify({evidence,final:await read()},null,2));}
});
