"""Run against Vite preview or the inlined build."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright, expect

url = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4173/snake-game/"
key = "snake-game:profile"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    errors = []
    for w,h in [(320,568),(390,844),(568,320),(844,390)]:
        p=browser.new_context(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True).new_page()
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(url)
        def seed(coins):
            p.evaluate("n=>localStorage.setItem('snake-game:profile',JSON.stringify({v:1,coins:n}))",coins)
            p.reload()
            p.tap("#closet")
        def data():
            return p.evaluate("JSON.parse(localStorage.getItem('snake-game:profile'))")
        p.tap("#closet")
        expect(p.locator("#cards button:disabled")).to_have_count(7)
        expect(p.locator("#mint")).to_contain_text("已装备")
        seed(29)
        expect(p.locator("#peach")).to_be_disabled()
        expect(p.locator("#peach")).to_contain_text("差 1 币")
        seed(30)
        p.once("dialog",lambda d:d.dismiss())
        p.tap("#peach")
        assert data()["coins"]==30
        p.on("dialog",lambda d:d.accept())
        p.dblclick("#peach")
        assert data()["coins"]==0 and data()["owned"]==["mint","peach"]
        seed(860)
        ids=["mint","peach","lemon","berry","cow","night","aurora"]
        for name,balance in zip(ids[1:],[830,770,670,520,300,0]):
            p.tap("#"+name)
            assert data()["coins"]==balance
            p.reload()
            assert data()["equipped"]==name
            p.tap("#closet")
            expect(p.locator("#"+name)).to_contain_text("已装备")
            expect(p.locator("#balance")).to_contain_text(f"{balance} 币")
            assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth")
        for name in ids:
            p.tap("#"+name)
            assert data()["equipped"]==name and data()["coins"]==0
        p.tap("dialog form button")
        expect(p.locator("#closet")).to_contain_text("极光")
        # Prepare the other tab before the short straight run to the wall.
        other=p.context.new_page()
        other.goto(url)
        p.bring_to_front()
        p.tap("#start")
        expect(p.locator("#wallet")).to_have_text("1 币")
        assert data()["coins"]==1
        other.evaluate("localStorage.setItem('snake-game:profile','{}')")
        expect(p.locator("#notice")).to_contain_text("请刷新")
        expect(p.locator("#PAUSED")).to_be_visible()
        expect(p.locator("#resume")).to_be_disabled()
        assert data()=={}
        p.context.close()
        print("PASS",w,h)
    for raw in ["{",'{"v":9}',None]:
        p=browser.new_page()
        p.goto(url)
        if raw:
            p.evaluate("s=>localStorage.setItem('snake-game:profile',s)",raw)
            p.reload()
        else:
            p.evaluate("()=>{Storage.prototype.setItem=()=>{throw Error()}}")
        p.click("#start")
        expect(p.locator("#wallet")).to_have_text("1 币")
        expect(p.locator("#notice")).to_contain_text("仅本次有效")
        assert p.evaluate("localStorage.getItem('snake-game:profile')")==raw
        p.close()
        print("PASS fallback",raw)
    assert not errors,errors
    browser.close()
