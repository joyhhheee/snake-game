"""Controlled frames with real keyboard and touch activations."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright, expect

free = [i for i in range(1,400) if i not in range(189,195)
        and abs(i%20-14)+abs(i//20-9)>=4]
roll = (free.index(198)+.5)/len(free)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for w,h in [(1366,768),(320,568),(568,320),(844,390)]:
        touch = w<1000
        p = browser.new_page(viewport=dict(width=w,height=h),has_touch=touch,is_mobile=touch,
                             reduced_motion="reduce")
        p.add_init_script(f"""let draws=[.478,.99,.48,0,0,0,0,{roll}];
            Math.random=()=>draws.shift()??0;
            window.requestAnimationFrame=f=>window.tick=f;
            window.now=0;performance.now=()=>now""")
        p.goto(sys.argv[1])
        click = p.tap if touch else p.click
        click('#start')
        if touch:
            click('#boost')
        else:
            p.keyboard.down('Space')
            p.keyboard.down('Space')
            p.keyboard.up('Space')
        expect(p.locator('#boost')).to_have_attribute('aria-pressed','true')
        p.evaluate("tick(now+=120)")
        assert '(10,9)' in p.inner_text('#position')
        p.evaluate("window.dispatchEvent(new Event('blur'))")
        expect(p.locator('#PAUSED')).to_be_visible()
        click('#resume')
        expect(p.locator('#boost')).to_have_attribute('aria-pressed','false')
        p.evaluate("for(let i=0;i<3;i++)tick(now+=180)")
        assert '闪电加速 3秒' in p.inner_text('#effects'),p.inner_text('#position')
        p.evaluate("tick(now+=120)")
        assert '避开炸弹 5秒' in p.inner_text('#effects'),p.inner_text('#position')
        assert '(18,9)' in p.inner_text('#position')
        assert p.evaluate("""['#boost','#pause','#effects'].every(id=>{
          const r=document.querySelector(id).getBoundingClientRect(),a=document.querySelector('aside').getBoundingClientRect()
          return r.top>=a.top&&r.bottom<=a.bottom
        })""")
        click('#pause')
        p.evaluate("tick(now+=9000)")
        assert '避开炸弹 5秒' in p.inner_text('#effects')
        click('#resume')
        p.evaluate("for(let i=0;i<4;i++)tick(now+=120)")
        assert '尾巴 −2 格' in p.inner_text('#effects')
        assert p.inner_text('#score')=='得分 55 · 长度 4'
        assert p.inner_text('#wallet')=='4 币'
        p.close()
        print('PASS boost + bomb',w,h)
