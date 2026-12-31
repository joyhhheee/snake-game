"""Package exactly one Vite JS and CSS bundle. Fail closed on layout changes."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo

out = Path("release")
out.mkdir(exist_ok=True)
dist = Path("dist")
js, = dist.glob("assets/*.js")
css, = dist.glob("assets/*.css")
index = dist / "index.html"
assert {p for p in dist.rglob("*") if p.is_file()} == {index, js, css}
html = index.read_text()
for asset, original, tag in [
    (js, f'<script type="module" crossorigin src="/snake-game/assets/{js.name}"></script>', 'script type="module"'),
    (css, f'<link rel="stylesheet" crossorigin href="/snake-game/assets/{css.name}">', 'style'),
]:
    end = f'</{tag.split()[0]}>'
    assert html.count(original) == 1 and end not in asset.read_text().lower()
    html = html.replace(original, f'<{tag}>{asset.read_text()}{end}')
assert "/snake-game/assets/" not in html
single = out / "Snake-V1.1-RC.html"
single.write_bytes(html.encode())
assert all(a.read_bytes() in single.read_bytes() for a in [js, css])
files = {str(p): p.read_bytes() for p in [index, js, css]}
files[single.name] = single.read_bytes()
files["README.txt"] = """小蛇吃吃吃 · V1.1-RC
用浏览器打开 Snake-V1.1-RC.html。若受限，在解压目录执行 python -m http.server 8080 --bind 127.0.0.1
访问 http://127.0.0.1:8080/Snake-V1.1-RC.html 。生产版需将 dist 内容挂载在 /snake-game/。
方向键或 WASD 转向，P 暂停，空格或点加速切换，躲开炸弹。手机在棋盘滑动或使用方向键。存档依赖同源浏览器存储，避免多标签同时玩。
""".encode()
archive = out / "Snake-V1.1-RC.zip"
with ZipFile(archive, "w") as z:
    for name, data in files.items():
        z.writestr(ZipInfo(name), data)
with ZipFile(archive) as z:
    assert z.testzip() is None and z.namelist() == list(files)
    for name, data in files.items():
        assert z.read(name) == data
        print(sha256(data).hexdigest(), name)
print(sha256(archive.read_bytes()).hexdigest(), archive.name)
