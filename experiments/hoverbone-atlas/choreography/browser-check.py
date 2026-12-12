from playwright.sync_api import sync_playwright
import os, sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if os.getenv('SOFTWARE') else [])
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=2)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto(sys.argv[1])
 a.wait_for_function("document.querySelector('#tag')?.textContent.includes('SIX')")
 print(a.evaluate("""async()=>{
 const t=performance.now(),d=[],bar=document.querySelector('input'),start=+bar.value;let last=t;
 do{await new Promise(requestAnimationFrame);let n=performance.now();d.push(n-last);last=n}while(last-t<6000)
 d.sort((a,b)=>a-b);return {fps:d.length*1000/(last-t),median:d[Math.floor(d.length/2)],p95:d[Math.floor(d.length*.95)],samples:bar.value-start}
 }"""))
 a.tap('button')
 a.evaluate("()=>{let x=document.querySelector('input');x.value=x.max;x.dispatchEvent(new Event('input'))}")
 a.wait_for_timeout(300)
 assert a.locator('button').inner_text()=='↻'
 a.tap('button')
 a.wait_for_function("document.querySelector('input').value<500")
 assert a.evaluate('document.querySelector("canvas").getContext("webgl2").getError()')==0
 a.tap('#tag')
 a.wait_for_function("document.querySelector('#tag')?.textContent.includes('DUET') && document.querySelector('input').value>0")
 assert not errors,errors
 print('Replay, scrub, duet and WebGL passed')
