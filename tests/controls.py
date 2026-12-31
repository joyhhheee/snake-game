"""Check visible control rectangles and purchase audio at the actual entry."""
from playwright.sync_api import sync_playwright, expect
from shutil import which
import sys

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/snake-game/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for w,h in [(320,568),(390,844),(568,320),(844,390),(1366,768)]:
        p = browser.new_page(viewport=dict(width=w,height=h),has_touch=w<1000)
        p.add_init_script("""window.pulses=[]
        const start=OscillatorNode.prototype.start
        OscillatorNode.prototype.start=function(at){pulses.push(at);return start.call(this,at)}""")
        p.goto(url)
        p.evaluate("localStorage.setItem('snake-game:profile',JSON.stringify({v:1,coins:30}))")
        p.reload()
        def check():
            p.evaluate("""()=>{
              const root=document.querySelector('dialog[open]')||document
              const rects=[...root.querySelectorAll('button')].filter(b=>b.offsetWidth).map(b=>b.getBoundingClientRect())
              for(const a of rects){
                if(Math.min(a.width,a.height)<48) throw Error('size '+JSON.stringify(a))
                for(const b of rects)if(a!==b&&Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom)<8)
                  throw Error('gap '+JSON.stringify([a,b]))
              }
            }""")
        check()
        if w==320:
            p.screenshot(path="/tmp/portrait.png")
        for trigger in ["guide","settings","closet"]:
            p.click("#"+trigger)
            check()
            if trigger=="closet":
                assert p.evaluate("new Set([...document.querySelectorAll('#cards img')].map(x=>x.src)).size")==7
                p.once("dialog",lambda d:d.accept())
                p.click("#peach")
                expect(p.locator("dialog form button")).to_be_focused()
                assert p.evaluate("pulses.length===2&&Math.abs(pulses[1]-pulses[0]-.1)<.001")
            p.keyboard.press("Escape")
            expect(p.locator("#"+trigger)).to_be_focused()
        p.click("#start")
        check()
        p.keyboard.press("p")
        check()
        print("PASS",w,h)
        p.close()
