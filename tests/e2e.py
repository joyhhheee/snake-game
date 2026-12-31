"""Run serially against preview, Pages or a served standalone build."""
import argparse
import re
import subprocess
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
mode = parser.add_mutually_exclusive_group()
mode.add_argument("single_file", nargs="?")
mode.add_argument("--production", metavar="URL")
args = parser.parse_args()
standalone = args.single_file is not None
url = args.production or args.single_file or "http://127.0.0.1:4173/snake-game/"
if args.production is not None and not (
    args.production == "https://joyhhheee.github.io/snake-game/"
    or re.fullmatch(r"http://127[.]0[.]0[.]1:[0-9]+/snake-game/", args.production)
):
    parser.error("Expected the approved HTTPS Pages URL or local preview /snake-game/")
Path("release").mkdir(exist_ok=True)
files = {url: Path("release/Snake-V1.1-RC.html" if standalone else "dist/index.html")}
if not standalone:
    files.update({url + str(f.relative_to("dist")): f for f in Path("dist/assets").glob("*")})

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    print(browser.version, url)
    for name, w, h in [("desktop",1366,768), ("portrait",390,844), ("landscape",844,390)]:
        touch = w < 1000
        p = browser.new_page(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch)
        errors, responses = [], []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        p.on("requestfailed", lambda r: errors.append(r.url))
        p.on("response", lambda r: responses.append(r))
        p.route("**/*", lambda route: route.continue_())  # disable HTTP cache on reload
        p.add_init_script("Math.random=()=>0")
        for visit in [lambda: p.goto(url), p.reload]:
            responses.clear()
            visit()
            expect(p.locator("#start")).to_be_visible()
            assert p.url == url and not errors, errors
            assert {r.url for r in responses} == set(files), responses
            for r in responses:
                assert r.status == 200 and r.body() == files[r.url].read_bytes(), (r.status, r.url)
        if not standalone and name == "desktop":
            p.click("#closet")
            expect(p.locator("#cards img")).to_have_count(7)
            p.screenshot(path="release/wardrobe.png")
            p.keyboard.press("Escape")
        (p.tap if touch else p.click)("#start")
        expect(p.locator("#score")).to_have_text("得分 10 · 长度 4")
        if not standalone:
            p.screenshot(path=f"release/{name}.png")
        expect(p.locator("#reason")).to_have_text("撞墙 · 新纪录")
        assert not errors, errors
        print(name, "OK")
        p.close()
    browser.close()

scripts = ["boost", "mobile", "wardrobe", "experience", "controls", "celebration"]
if not standalone:
    scripts += ["desktop", "rescue", "palette"]
for script in scripts:
    print(script, flush=True)
    subprocess.run([sys.executable, f"tests/{script}.py", url], check=True)
