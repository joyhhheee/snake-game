"""Drive a complete board via the normal start button, key events and controlled RAF."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/snake-game/"
route = [20*y+x for y in range(19,-1,-1)
         for x in (range(1,20) if y%2 else range(19,0,-1))]
route.extend(range(0,400,20))
i = route.index(189)
route = route[i:]+route[:i]
# First two moves do not grow. Thereafter always spawn directly ahead.
occupied = set(route[:4])
rolls = []
for i, target in enumerate(route[4:], 1):
    occupied.add(route[i+2])
    if i%5==0 and i>=75:
        rolls.append(.99)
    if i==5:
        rolls.extend([0,.2])
    free = sorted(set(range(400))-occupied)
    rolls.extend([(free.index(target)+.5)/len(free),0])

    if i%3==0: rolls.append(.99)  # no hazard on the full-board fixture

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for reduced in [False,True]:
        p = browser.new_page(viewport=dict(width=568,height=320),has_touch=True,
                             reduced_motion="reduce" if reduced else "no-preference")
        p.add_init_script(f"""let rolls={rolls};Math.random=()=>rolls.shift()??0
        window.requestAnimationFrame=f=>window.frame=f
        performance.now=()=>0""")
        p.goto(url)
        p.click("#start")
        p.evaluate("""route=>{
            let now=0,dir=1
            for(let i=1;i<route.length;i++){
              const delta=route[i]-route[i-1]
              if(delta!==dir)dispatchEvent(new KeyboardEvent('keydown',{key:({'1':'d','-1':'a','20':'s','-20':'w'})[delta]}))
              dir=delta
              frame(now+=Math.max(100,180-10*Math.floor(Math.max(0,i-3)/5)))
              const pos=document.querySelector('#position').textContent
              const pt='('+route[i]%20+','+Math.floor(route[i]/20)+')'
              if(!pos.startsWith('蛇头 '+pt))throw Error(i+' '+pos+' expected '+pt)
            }
        }""",route[:8])
        assert "丰收" in p.inner_text("#banner")
        assert (p.locator(".float").count()>0)!=reduced
        assert p.evaluate("""()=>{
            const b=document.querySelector('#banner').getBoundingClientRect()
            const a=document.querySelector('aside').getBoundingClientRect()
            return b.top>=a.top&&b.bottom<=a.bottom&&b.left>document.querySelector('canvas').getBoundingClientRect().right
        }""")
        p.screenshot(path=f"/tmp/banner-{reduced}.png")
        p.evaluate("""route=>{
            let now=1260,dir=1
            for(let i=8;i<route.length;i++){
              const delta=route[i]-route[i-1]
              if(delta!==dir)dispatchEvent(new KeyboardEvent('keydown',{key:({'1':'d','-1':'a','20':'s','-20':'w'})[delta]}))
              dir=delta
              frame(now+=Math.max(100,180-10*Math.floor((i-3)/5)))
              if(!document.querySelector('#end').hidden)break
            }
        }""",route)
        assert '胜利' in p.inner_text('#reason'),p.inner_text('#position')
        assert p.locator(".paper").count()==(0 if reduced else 28)
        print("PASS victory",reduced,p.inner_text("#score"))
        p.close()
