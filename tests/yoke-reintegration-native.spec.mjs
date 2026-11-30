import {test,expect} from '@playwright/test';
test('YOKE trusted touch ownership and exactly one remount per input',async({page,context})=>{
 test.setTimeout(100000);await page.goto('/play/?mode=marrow&instrument=embodiment&feedback=kinetic&torsion=rhythmic&rideRefinement=intention&magneticRelease=impulse&cameraRefinement=lookahead&flightStudy=yoke');await page.bringToFront();
 const read=()=>page.evaluate(()=>window.__MARROW__?.report()||null);
 await expect.poll(async()=>(await read())?.convergence?.vehicle?.verified===true,{timeout:60000}).toBe(true);
 const root=page.locator('.cockpit'),a=root.locator('[data-role=carve]'),b=root.locator('[data-role=flow]');await expect(root).toHaveAttribute('data-flight-study','yoke');await expect(page.locator('#atlas-stage')).toHaveClass(/marrow-touch-isolated/);
 const A=await a.boundingBox(),B=await b.boundingBox(),x=A.x+A.width*.5,y=A.y+A.height*.65,z=B.x+B.width*.5,mid=(x+z)/2,sgn=Math.sign(z-x),p=(x,y,id)=>({x,y,id,radiusX:4,radiusY:4,force:.5});
 const cdp=await context.newCDPSession(page),send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 await send('touchStart',[p(x,y,1),p(z,y,2)]);await expect.poll(async()=>(await read())?.cockpit?.active).toBe(2);
 const ids=(await read()).cockpit.intent.thumbs.map(q=>[q.id,q.role]);
 await send('touchMove',[p(mid+sgn*8,y-12,1),p(mid-sgn*8,y-12,2)]);await expect.poll(async()=>{const r=await read();return r.cockpit.intent.thumbs.every(q=>q.role==='carve'?Math.abs(q.x-(mid+sgn*8))<2:Math.abs(q.x-(mid-sgn*8))<2)}).toBe(true);
 expect((await read()).cockpit.intent.thumbs.map(q=>[q.id,q.role])).toEqual(ids);
 await send('touchMove',[p(mid+sgn*8,y-38,1),p(mid-sgn*8,y-38,2)]);await page.waitForTimeout(150);const elevated=await read();expect(elevated.cockpit.intent.thumbs.map(q=>[q.id,q.role])).toEqual(ids);expect(elevated.cockpit.yoke.liftAuthority).toBe(0);
 await send('touchMove',[p(mid+sgn*8,y-12,1),p(mid-sgn*8,y-12,2)]);await send('touchCancel',[]);await expect.poll(async()=>(await read())?.cockpit?.active).toBe(0);
 const button=root.locator('.kinetic-remount');let before=(await read()).simulation.remounts;
 for(const action of ['tap','Enter','Space','tap']){if(action==='tap')await button.tap();else{await button.focus();await page.keyboard.press(action);}await page.waitForTimeout(250);let now=(await read()).simulation.remounts;console.log(JSON.stringify({action,before,after:now}));expect(now).toBe(before+1);before=now;}
 console.log(JSON.stringify({ids,nativeMoves:elevated.cockpit.delivery.nativeMoves,gate:elevated.cockpit.yoke.mode,final:(await read()).cockpit.active}));
});