"""Optional actual Chromium audit. Start Vite locally before this script.
Requires Python Playwright + Chromium. No frame-rate/device-speed claim;
this checks actual CSS geometry and submitted WebGL draws/triangles."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("BBS_AUDIT_URL", "http://127.0.0.1:5189").rstrip("/")
out = os.getenv("BBS_AUDIT_OUTPUT_DIR")
if out:
    Path(out).mkdir(parents=True, exist_ok=True)
sizes = [(1440, 900, False), (915, 412, True), (667, 375, True), (390, 844, True)]
states = ["ticket", "driver", "platform", "guide", "scanner", "hub", "bus", "lift", "fleet", "metroRide", "busRide", "metroLift"]
with sync_playwright() as p:
    options = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-zygote"]}
    if os.getenv("CHROMIUM_EXECUTABLE"):
        options["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
    browser = p.chromium.launch(**options)
    page = browser.new_page(viewport={"width": 915, "height": 412})
    page.goto(base + "/scripts/bbs-station-hud-audit.html", wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("window.ready===true", timeout=60000)
    touch_count = 0
    for w, h, mobile in sizes:
        page.set_viewport_size({"width": w, "height": h})
        for state in states:
            page.evaluate("([s,m])=>window.auditHud(s,m)", [state, mobile])
            result = page.evaluate("""() => {
              const rect=o=>o?.getBoundingClientRect(),j=rect(document.querySelector('[data-testid=mobile-joystick]')),run=rect(document.querySelector('[data-testid=mobile-run-controls]')),map=rect(document.querySelector('.driving-minimap'));
              const overlap=(a,b)=>b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
              const buttons=[...document.querySelectorAll('#hud button,#hud select')].filter(o=>!o.closest('.driving-minimap')).map(o=>({text:o.textContent,aria:o.getAttribute('aria-label'),w:rect(o).width,h:rect(o).height,joystick:!!overlap(rect(o),j),run:!!overlap(rect(o),run),outside:rect(o).left<0||rect(o).right>innerWidth||rect(o).top<0||rect(o).bottom>innerHeight}));
              const cue=rect(document.querySelector('#hud .regional-status-pill'));return {buttons,cueMapOverlap:!!(cue&&overlap(cue,map))}
            }""")
            assert not result["cueMapOverlap"], (w,h,state,"map/status collision")
            for button in result["buttons"]:
                assert not any(button[k] for k in ("joystick","run","outside")), (w,h,state,button)
                if mobile:
                    assert button["w"] >= 43.9 and button["h"] >= 43.9, (w,h,state,button)
                    touch_count += 1
            if out and (w,h,state) in [(915,412,"ticket"),(667,375,"fleet"),(390,844,"guide"),(915,412,"bus"),(1440,900,"driver")]:
                page.screenshot(path=str(Path(out)/f"bbs-hud-{w}-{state}.png"))
        # Real React bindings: actual events dispatch the correct action.
        for state, label, key in [("ticket","Return ticket","buyRailReturnTicket"),("scanner","Scan ticket to enter","intercityTerminalScan"),("scanner","Walk to city","guideRailExit"),("driver","Go to station exit","guideRailExit"),("driver","Call platform 3 lift","railLiftAction"),("bus","Go to bus bay","guideCityBay"),("fleet","Drive Audi R8","boardFleet")]:
            page.evaluate("([s,m])=>window.auditHud(s,m)",[state,mobile])
            page.get_by_role("button",name=label,exact=True).click()
            assert page.evaluate("window.lastAction.key")==key,(w,h,state,key)
    print(f"PASS actual desktop/mobile CSS: {len(sizes)*len(states)} states, {touch_count} mobile targets >=44px, no map/joystick/viewport overlap; 28 actual click bindings.")
    page.goto(base + "/scripts/bbs-station-render-audit.html", wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("window.ready===true", timeout=60000)
    measurements = {}
    for w,h in [(1440,900),(915,412)]:
        page.set_viewport_size({"width":w,"height":h})
        for view in ["exterior","hall","platform","far"]:
            result=page.evaluate("([v,w,h])=>window.auditRender(v,w,h)",[view,w,h])
            if view=="far":
                assert result["calls"]==0 and result["triangles"]==0, result
            else:
                assert 0<result["calls"]<=464 and 0<result["triangles"]<=182147, result
            measurements[f"{w}x{h}-{view}"]=result
            if out and view!="far":
                page.screenshot(path=str(Path(out)/f"bbs-render-{w}-{view}.png"))
        restored=page.evaluate("([w,h])=>window.auditRender('platform',w,h)",[w,h])
        original=measurements[f"{w}x{h}-platform"]
        assert restored==original, ("return to retained station changed draw/resources",original,restored)
    for view in ["exterior","platform"]:
        comparison=page.evaluate("v=>window.auditGlassCompare(v)",view)
        assert comparison["optimized"]["calls"]<comparison["baseline"]["calls"],comparison
        assert comparison["meanAbsoluteChannelDelta"]<1.5 and comparison["changedPixelsPercent"]<3.0,comparison
        print("Transparent glazing "+view+" "+json.dumps(comparison,sort_keys=True))
    print(json.dumps(measurements,sort_keys=True))
    print("PASS real WebGL submitted draw/triangle counts with active coach boards, no train meshes; far yard renders zero draws. Physical device FPS not measured.")
    browser.close()
