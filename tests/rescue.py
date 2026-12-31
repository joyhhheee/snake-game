"""Spawn a heart immediately after the initial apple and hit the right wall."""
import sys
from shutil import which
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    p = browser.new_page(viewport=dict(width=568,height=320),has_touch=True,is_mobile=True)
    p.add_init_script("let seq=[.478,.95];Math.random=()=>seq.shift()??0")
    p.goto(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/snake-game/")
    p.tap("#start")
    expect(p.locator("#effects")).to_contain_text("护身")
    expect(p.locator("#rescue")).to_contain_text("护身已消耗")
    expect(p.locator("#wallet")).to_have_text("4 币")
    expect(p.locator("#score")).to_have_text("得分 55 · 长度 5")
    p.keyboard.press("p")
    p.keyboard.press("ArrowLeft")
    expect(p.locator("#PAUSED")).to_be_visible()
    p.tap('[data-direction="上"]')
    expect(p.locator("#position")).to_contain_text("(19,8) 向上")
    print("PASS rescue")
    browser.close()
