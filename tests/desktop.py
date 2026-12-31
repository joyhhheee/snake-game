"""Run against a local production preview with Python Playwright and Chromium."""
from playwright.sync_api import sync_playwright, expect
import sys
from shutil import which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    print(browser.version)
    errors = []
    for seed in (0, 0.435):
        page = browser.new_page(viewport={"width": 1366, "height": 768})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.add_init_script(f"let draws = [{seed}]; Math.random = () => draws.shift() ?? 0")
        page.goto(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/snake-game/")
        click = lambda name: page.get_by_role("button", name=name, exact=True).click()
        press = page.keyboard.press
        position = page.locator("#position")
        def reach(text):
            page.wait_for_function("t => document.querySelector('#position').textContent.includes(t)", arg=text, timeout=3000)
        click("开始游戏")
        reach("(12,9) 向右")
        expect(page.locator("#score")).to_have_text("得分 10 · 长度 4")
        press("ArrowUp")
        press("a")
        reach("(11,8) 向左")
        press("s")
        if seed:
            expect(page.locator("#reason")).to_have_text("撞到自己 · 新纪录")
            expect(page.locator("#score")).to_have_text("得分 25 · 长度 5")
            expect(page.locator("#round")).to_have_text("本局 +2 币")
            expect(page.locator("#effects")).to_contain_text("连击 2 +5")
            click("再来一局")
            expect(page.locator("#score")).to_have_text("得分 0 · 长度 3")
            print("PASS self collision and replay")
        else:
            reach("(11,9) 向下")
            press("p")
            expect(page.locator("#PAUSED")).to_be_visible()
            frozen = position.inner_text()
            page.wait_for_timeout(10000)
            expect(position).to_have_text(frozen)
            press("p")
            press("d")
            reach("(12,9) 向右")
            expect(page.locator("#reason")).to_have_text("撞墙 · 新纪录")
            click("返回首页")
            click("开始游戏")
            click("暂停")
            page.once("dialog", lambda dialog: dialog.dismiss())
            click("重新开始")
            expect(page.locator("#PAUSED")).to_be_visible()
            page.once("dialog", lambda dialog: dialog.accept())
            click("重新开始")
            expect(page.locator("#score")).to_have_text("得分 0 · 长度 3")
            page.reload()
            expect(page.locator("#HOME")).to_be_visible()
            expect(page.locator("#best")).to_have_text("10")
            print("PASS tail, pause 10s, resume, wall, home, restart and reload")
        page.close()
    assert not errors, errors
    browser.close()
