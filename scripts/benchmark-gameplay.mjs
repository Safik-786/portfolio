// Optional production smoke benchmark. Requires Chrome, playwright-core and a Vite build.
// Use the same computer, power settings and viewport profiles for comparisons.
// Touch emulation shares the desktop GPU. This is not a phone or network test.
import {preview} from 'vite'
import {chromium} from 'playwright-core'

async function measure(browser,mobile){
  const viewport=mobile?{width:844,height:390}:{width:1440,height:900}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?3:1})
  const errors=[]
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,1200))})
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  try{
    await page.addInitScript(()=>{
      // Track main canvas clears, excluding offscreen textures and shadow maps.
      const proto=WebGL2RenderingContext.prototype
      const bind=proto.bindFramebuffer,clear=proto.clear,targets=new WeakMap()
      window.drawTimes=[]
      proto.bindFramebuffer=function(target,fb){
        if(target!==this.READ_FRAMEBUFFER)targets.set(this,fb)
        return bind.call(this,target,fb)
      }
      proto.clear=function(mask){
        if(window.recording&&!targets.get(this)&&this.canvas.isConnected&&(mask&this.COLOR_BUFFER_BIT))window.drawTimes.push(performance.now())
        return clear.call(this,mask)
      }
      const stages=[]
      window.loadingStages=stages
      new MutationObserver(()=>{
        const status=document.querySelector('[aria-label^="Explore Odisha loading"]')
        const value=status?.getAttribute('aria-label')
        if(value&&stages.at(-1)?.[0]!==value)stages.push([value,Math.round(performance.now())])
      }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']})
    })
    await page.goto('http://127.0.0.1:5197/3d?perf',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('[data-testid=performance-overlay]')&&
      !document.querySelector('[aria-label^="Explore Odisha loading"]'),null,{timeout:240000})
    const loading=await page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      const ext=gl?.getExtension('WEBGL_debug_renderer_info')
      return {readyMs:performance.now(),gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
        touch:matchMedia('(pointer: coarse)').matches,stages:window.loadingStages}
    })
    for(const key of ['w','s']){
      await page.keyboard.down(key)
      await page.waitForTimeout(1800)
      await page.keyboard.up(key)
    }
    const overlay=page.getByTestId('performance-overlay'),samples=[]
    await page.mouse.move(410,190)
    await page.mouse.down()
    await page.evaluate(()=>{window.recording=true})
    for(let i=0;i<8;i++){
      for(let j=0;j<10;j++){
        await page.mouse.move(410+(i%2?10-j:j)*12,190)
        await page.waitForTimeout(80)
      }
      samples.push(await overlay.textContent())
      if(i===0)await page.evaluate(()=>{window.firstTurnEnd=performance.now()})
    }
    await page.mouse.up()
    const turns=await page.evaluate(()=>{
      window.recording=false
      const times=window.drawTimes
      const stats=values=>{
        const gaps=values.slice(1).map((t,i)=>t-values[i]).sort((a,b)=>a-b)
        if(!gaps.length)throw Error('No gameplay frames measured')
        const ms=n=>Math.round(n*10)/10
        return {frames:values.length,fps:ms(1000*gaps.length/(values.at(-1)-values[0])),p95Ms:ms(gaps[Math.floor(.95*gaps.length)]),maxMs:ms(gaps.at(-1)),over100ms:gaps.filter(x=>x>100).length}
      }
      const end=times.findIndex(t=>t>window.firstTurnEnd)
      return {first:stats(times.slice(0,end+1)),steady:stats(times.slice(end))}
    })
    const fps=samples.map(s=>Number(s.match(/FPS ([\d.]+)/)[1])).sort((a,b)=>a-b)
    console.log(JSON.stringify({viewport,...loading,turns,medianFPS:(fps[3]+fps[4])/2,samples,errors},null,2))
  }finally{await page.close()}
}

const server=await preview({preview:{port:5197,host:'127.0.0.1',strictPort:true}})
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
  for(const mobile of [false,true])await measure(browser,mobile)
}finally{
  await browser?.close()
  server.httpServer.close()
}
