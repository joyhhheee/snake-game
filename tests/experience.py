"""M4 production / standalone browser checks. No speaker or AT assumptions."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/snake-game/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    errors = []
    for mode in ("normal", "mute", "reduce", "denied", "zoom"):
        p = browser.new_page(viewport=dict(width=1366,height=768),
            reduced_motion="reduce" if mode=="reduce" else "no-preference")
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.add_init_script("""Math.random=()=>0
        window.tones=[];window.pops=0
        const start=OscillatorNode.prototype.start, animate=Element.prototype.animate
        OscillatorNode.prototype.start=function(...args){tones.push(this.frequency.value);return start.apply(this,args)}
        Element.prototype.animate=function(...args){pops++;return animate.apply(this,args)}
        """)
        if mode=="denied":
            p.add_init_script("window.AudioContext=class{constructor(){throw Error('blocked')}}")
        def load():
            p.goto(url)
            if mode=="zoom":
                p.evaluate("document.documentElement.style.zoom=2")
        load()
        press=p.keyboard.press
        def focused(selector):
            expect(p.locator(selector)).to_be_focused()
        focused("#start")
        press("Tab")
        press("Tab")
        focused("#guide")
        press("Enter")
        expect(p.locator("#legend img")).to_have_count(6)
        focused("dialog form button")
        if mode=="normal":
            p.screenshot(path="/tmp/legend.png")
        press("Escape")
        focused("#guide")
        press("Tab")
        press("Enter")
        expect(p.locator("#options")).to_be_visible()
        expect(p.locator("#reduceMotion")).to_have_attribute("aria-pressed",str(mode=="reduce").lower())
        if mode in ("mute","reduce"):
            option="#muted" if mode=="mute" else "#reduceMotion"
            if mode=="reduce":
                p.click(option)
            p.click(option)
            load()
            p.click("#settings")
            expect(p.locator(option)).to_have_attribute("aria-pressed","true")
        press("Escape")
        focused("#settings")
        p.locator("#start").focus()
        if mode=="normal":
            p.screenshot(path="/tmp/home.png")
        press("Enter")
        focused("#pause")
        expect(p.locator("#score")).to_have_text("得分 10 · 长度 4")
        press("p")
        focused("#resume")
        expect(p.locator("#live")).to_have_text("已暂停")
        assert p.evaluate("pops")==int(mode!="reduce")
        assert p.evaluate("tones.length")==int(mode not in ("mute","denied"))
        assert p.evaluate("""[...document.querySelectorAll('button')].every(b=>!b.offsetWidth ||
           b.offsetWidth>=48 && b.offsetHeight>=48)""")
        press("Enter")
        focused("#pause")
        expect(p.locator("#reason")).to_contain_text("撞墙")
        focused("#again")
        assert p.evaluate("tones.length")==2*int(mode not in ("mute","denied"))
        press("Enter")
        expect(p.locator("#score")).to_have_text("得分 0 · 长度 3")
        print("PASS",mode)
        p.close()
    assert not errors,errors
