"""Run against npm run preview (or deployed /3d) with Playwright.
Usage: python scripts/test-ios-startup-browser.py <url> [chromium|webkit]
Emulates device settings; does not measure actual iPhone memory or FPS.
"""
import sys, time, os
from playwright.sync_api import sync_playwright
url=sys.argv[1]
engine=sys.argv[2] if len(sys.argv)>2 else 'chromium'
with sync_playwright() as p:
 browser=(p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']) if engine=='chromium' else p.webkit.launch())
 try:
  for name,ua,viewport,expected_ios in [
   ('iPhone portrait','Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',{'width':390,'height':844},True),
   ('Android landscape','Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Mobile Safari/537.36',{'width':844,'height':390},False)]:
   ctx=browser.new_context(user_agent=ua,viewport=viewport,device_scale_factor=3,is_mobile=True,has_touch=True)
   page=ctx.new_page(); errs=[]; requests=[]; crashes=[]
   page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:requests.append(r.url));page.on('crash',lambda:crashes.append(True))
   start=time.monotonic()
   page.goto(url,wait_until='domcontentloaded',timeout=60000)
   try:
    page.get_by_test_id('mobile-joystick').wait_for(state='visible',timeout=150000)
    assert page.get_by_role('progressbar',name='3D world loading').count()==0
    assert page.get_by_role('button',name='Enter full-screen landscape').count()==0
    assert not page.get_by_text('Interactive graphics unavailable',exact=False).count()
    assert not crashes and not errs,(crashes,errs)
    canvas=page.locator('canvas[aria-label^="Third-person"]').evaluate('(c)=>({width:c.width,height:c.height,antialias:c.getContext("webgl2").getContextAttributes().antialias})')
    assert canvas['antialias']!=expected_ios,canvas
    assert not expected_ios or canvas['width']*canvas['height']<=450000,canvas
    assert any('-ios-' in u and '.glb' in u for u in requests)==expected_ios,requests
    assert any('realistic-man-ios-' in u for u in requests)==expected_ios
    assert any('interior-' in u and '.hdr' in u for u in requests)!=expected_ios
    page.get_by_test_id('auto-run-button').tap();page.wait_for_timeout(1200)
    assert page.get_by_test_id('auto-run-button').get_attribute('aria-pressed')=='true'
    page.get_by_test_id('auto-run-button').tap()
    print(name,'PASS',round(time.monotonic()-start,1),'s',canvas, 'requested iOS GLBs',len([u for u in requests if '-ios-' in u]),flush=True)
    if os.environ.get('STARTUP_SCREENSHOTS'):page.screenshot(path=os.path.join(os.environ['STARTUP_SCREENSHOTS'],'ios-'+engine+'-'+('apple' if expected_ios else 'android')+'.png'),timeout=25000)
   except Exception:
    print(name,'FAILED',page.url,page.locator('body').inner_text(timeout=3000)[:1000],errs,crashes,flush=True)
    raise
   finally: ctx.close()
 finally: browser.close()
