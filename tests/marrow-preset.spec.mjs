import {test,expect} from '@playwright/test';
// HOVERBONE CANDIDATE 001: the bare ordinary entry must land on exactly the accepted TELEKINESIS route.
const TELEKINESIS='/play/?mode=marrow&instrument=embodiment&feedback=kinetic&torsion=rhythmic&rideRefinement=intention&magneticRelease=impulse&cameraRefinement=lookahead&flightStudy=yoke&yokeAuthority=tether&fluxPresentation=force';
const read=page=>page.evaluate(()=>window.__MARROW__?.report()||null);
async function land(page,route){
 await page.goto(route);await page.bringToFront();await expect(page).toHaveURL(/\/atlas\//);
 await expect.poll(async()=>(await read(page))?.convergence?.vehicle?.verified===true,{timeout:60000}).toBe(true);
 const root=page.locator('.cockpit');
 await expect(root).toHaveAttribute('data-flight-study','yoke');await expect(root).toHaveAttribute('data-yoke-presentation','force');
 await expect(page.locator('.cockpit[data-thumb=tangent][data-recoil=true][data-calm=true][data-field=true]')).toBeVisible();
 return page.url();
}
test('bare ordinary entry lands on the accepted TELEKINESIS route',async({page})=>{
 test.setTimeout(150000);
 const accepted=await land(page,TELEKINESIS),bare=await land(page,'/play/?mode=marrow');
 expect(bare).toBe(accepted);
 const r=await read(page);expect(r.simulation.id).toMatch(/skull_cranial_maxilla$/i);expect(r.cockpit.active).toBe(0);
});
test('explicit baseline and historical spellings keep their prior routes',async({page})=>{
 await page.goto('/play/?mode=marrow&rideProfile=convergence');await expect(page).toHaveURL(/\/atlas\//);
 const p=new URL(page.url()).searchParams;
 for(const k of ['instrument','torsion','feedback','magneticRelease','flightStudy','yokeAuthority','fluxPresentation','cameraRefinement','rideRefinement'])expect(p.has(k)).toBe(false);
 expect(p.get('rideProfile')).toBe('convergence');expect(p.get('tourRegion')).toBe('cranial');
 await page.goto('/play/?mode=marrow&rideProfile=historical&cockpit=1&thumb=riptide&touch=field');await expect(page).toHaveURL(/\/atlas\//);
 const h=new URL(page.url()).searchParams;expect(h.get('rideProfile')).toBe('historical');expect(h.get('thumb')).toBe('riptide');expect(h.has('flightStudy')).toBe(false);
});
