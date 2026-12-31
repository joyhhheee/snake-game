"""Chromium touch emulation against production preview or standalone HTML."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/snake-game/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    errors = []
    for w, h, scale in [(320, 568, 2), (390, 844, 4)]:
        p = browser.new_context(viewport=dict(width=w, height=h), is_mobile=True,
                             has_touch=True, device_scale_factor=scale).new_page()
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.add_init_script("Math.random = () => 0")
        p.clock.install()
        p.clock.pause_at(p.evaluate("Date.now()+1000"))
        p.goto(url)
        send = p.context.new_cdp_session(p).send

        def layout():
            p.wait_for_timeout(80)
            side = p.evaluate("""() => {
              const c = document.querySelector('canvas'), b = c.getBoundingClientRect()
              const check = (el, ok) => { if (!ok) throw Error(el.outerHTML + JSON.stringify(el.getBoundingClientRect())) }
              check(c, b.width === b.height && c.width === Math.round(b.width*Math.min(3,devicePixelRatio)))
              for (const el of document.querySelectorAll('button,canvas')) {
                const r = el.getBoundingClientRect()
                if (!r.width) continue
                check(el, r.width >= 48 && r.height >= 48 && r.left>=0 && r.top>=0 &&
                  r.bottom<=innerHeight && r.right<=innerWidth &&
                  document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el)
                if (el!==c) check(el, r.top>=b.bottom || r.bottom<=b.top || r.left>=b.right || r.right<=b.left)
              }
              return b.width
            }""")
            print(p.viewport_size, side)

        def step(pos):
            before = p.inner_text("#position")
            for _ in range(14):
                p.clock.run_for(16)
                if p.inner_text("#position") != before:
                    break
            actual = p.inner_text("#position")
            assert pos in actual, actual

        def touch(kind, *coords):
            send("Input.dispatchTouchEvent", dict(type="touch"+kind,
                 touchPoints=[dict(x=x, y=y, id=i) for i, (x,y) in enumerate(coords)]))

        def slide(x, y, cancel=False, multi=False):
            a = (cx, cy)
            touch("Start", a)
            if multi:
                touch("Start", a, (cx+60,cy))
            touch("Move", (cx+x,cy+y))
            touch("Cancel" if cancel else "End")

        layout()
        p.tap("#start")
        layout()
        box = p.locator("canvas").bounding_box()
        cx, cy = [round(box[k]+box["width"]/2) for k in ("x","y")]
        p.evaluate("""document.querySelector("canvas").addEventListener("gotpointercapture",
          e => e.target.releasePointerCapture(e.pointerId), {once:true})""")
        slide(0, -60)
        for delta in [(0,-17), (36,36), (-40,0), (0,-50,True), (0,-50,False,True)]:
            slide(*delta)
        step("(10,9) 向右")
        slide(20,-26)
        p.tap("#左")
        p.tap("#左")
        p.keyboard.press("s")
        step("(10,8) 向上")
        step("(9,8) 向左")
        step("(8,8) 向左")
        p.tap("#下")
        step("(8,9) 向下")
        p.tap("#右")
        step("(9,9) 向右")
        p.tap("#上")
        p.set_viewport_size(dict(width=h,height=w))
        expect(p.locator("#PAUSED")).to_be_visible()
        layout()
        p.tap("#resume")
        layout()
        step("(10,9) 向右")
        # Headless tabs stay visible. Simulate the Page Visibility transition.
        p.evaluate("""() => {
          Object.defineProperty(document,"hidden",{configurable:true,value:true})
          document.dispatchEvent(new Event("visibilitychange"))
          delete document.hidden
          document.dispatchEvent(new Event("visibilitychange"))
        }""")
        expect(p.locator("#PAUSED")).to_be_visible()
        p.clock.run_for(10000)
        assert "(10,9)" in p.inner_text("#position")
        send("Emulation.setPageScaleFactor", {"pageScaleFactor":2})
        assert p.evaluate("visualViewport.scale") == 2
        send("Emulation.setPageScaleFactor", {"pageScaleFactor":1})
        p.tap("#resume")
        p.set_viewport_size(dict(width=w,height=h))
        expect(p.locator("#PAUSED")).to_be_visible()
        layout()
        p.tap("#resume")
        step("(11,9)")
        step("(12,9)")
        assert "得分 10" in p.inner_text("#score")
        p.clock.run_for(1600)
        expect(p.locator("#reason")).to_contain_text("撞墙")
        layout()
        p.tap("#again")
        step("(10,9)")
        p.close()
        print("PASS", w)
    assert not errors, errors
    browser.close()
