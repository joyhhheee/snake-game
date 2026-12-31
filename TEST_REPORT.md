# 验收记录

## WX3 · Windows 本地复测 · 2026-12-31

Windows，Node 24.22.1、npm 11.19.1。npm ci 首次代理超时，授权重试成功。原 npm run wx:test 21/22，860 币点蜜桃显示「余额 860 币 → 830 币」，预期漏单位。1f916ec 改用整串相等。npm run typecheck 成功、npm test 46/46、npm run wx:test 27/27。六次逐笔扣至 0、重触、重载、差一币、坏档降级、静音减动、满盘通过。260×520、320×568、375×812、430×932、768×1024 模拟触摸衣橱、设置及四页帮助并检查文字中心安全区。字形边缘、实际听感及真机未测。

## M0 初检实测

云端 git rev-parse --show-toplevel 返回 /workspace/nake-game，git status -sb 为 No commits yet on work，git log -1 提示没有提交。git ls-remote 对 origin 和规范 URL 均退出 0 且无输出。node -v 为 v24.22.3，npm -v 为 11.19.1。GitHub 身份核验见 [进度](STATUS.md)。文档一致性、提交和远端复查见本次交付回执。

## 测试矩阵（M5 回归 A–F，B 为模拟，E 工程验证，G 未测）

M0 没有应用、依赖或测试脚本。后续每条记录日期、SHA、设备和浏览器版本、种子、步骤、预期、实际、截图或日志、缺陷及复测状态。桌面 Chrome、Firefox、Safari 覆盖 1366×768，手机 iOS Safari、Android Chrome 真机覆盖横竖屏，另模拟 320×568、390×844 及旋转。无真机时标注未测与原因，模拟结果单列，不计为真机通过。外部试玩未安排时同样标注未测。两者不阻断 M4、M5，最终由用户验收。

|组|操作|预期|
|---|---|---|
|A 基础|首页开始，直行 3 步，方向键和 WASD 转弯，撞墙、自撞、进旧尾，暂停 10 秒后继续，重开刷新|首次 10 分长 4，碰撞各结算一次，进旧尾合法，暂停不动，重开清局而纪录保留|
|B 输入|短滑 17 px、斜滑等轴、多指、取消、反向、快速上左下、十字键、切后台、旋转|无误转，向右时仅缓存上左，单击一步最多一转，后台冻结且显式恢复，盘面和控件无遮挡|
|C 规则|固定随机数命中各权重边界、触发值 0.39 和 0.40、三事件、护身困死和最后空格。重放 PRD 示例，检查窗口及过期前后 1 ms|六效果符合表格，前者触发后者不触发，事件不重叠，困死失败，满盘胜，示例 70 分 4 币，速度下限生效|
|D 存档|验证初始仅有 mint，29 和 30 币买蜜桃、双击；另用 860 币依次解锁六款并逐个装备重载、损坏 JSON、未知版本、禁写、跨标签改档|不足禁购，刚好只扣一次，六款解锁后余额 0，七款均可切换，重载保留 aurora，异常有提示且保留原档，外部改档停写|
|E 体验|键盘开局、暂停、继续和重开，读屏，200% 缩放，测对比度和按钮尺寸。固定首局直行吃苹果，分别在正常、静音、减动、拒绝音频下重放|焦点可见可返回，暂停可听读，控件可达且尺寸与对比度符合 PRD。吃苹果均得 10 分，正常有轻弹和短音，静音或拒绝音频时无声，减动无装饰动画|
|F 构建|按 DESIGN 全流程干净构建，预览子路径直达、刷新并跑桌面及触屏首局|退出码均 0，资源无 404，无未处理异常，记录制品摘要|
|G 发布|D-005 授权先发布，线上验证开局、暂停、结算、购买和重载，再由负责人双端验收|验收意见归档，两端流程通过，版本匹配，异常按回滚方案处理|

## M1 桌面 A 组 · 2026-12-31

总指挥已复核 M0，负责人确认后恢复原提交 `9a9b7e358b103568a3a6e1a4f0cff8f5f5715595`。父提交与远端 main 均为 `240eaadf7f81ec80385aece27ae1da827f2cfd2e`，仅新增 16 个文件。以下复测后只改文档。Linux 云环境 Node 24.22.3、npm 11.19.1，默认缓存不可写，使用 `export npm_config_cache=/tmp/m1npm`。初次 `npm install --package-lock-only` 退出 0。

|命令|退出码|实测|
|---|---|---|
|npm ci|0|干净安装 42 包，esbuild 安装脚本提示见日志，未扩大权限|
|npm run typecheck|0|无类型错误|
|npm test|0|10 通过，0 失败。开局、队列、尾格、自撞、满盘、暂停、撞墙与重开、最高分、两种异常档|
|npm run build|0|生成 HTML、CSS 和 JS|
|npm run preview -- --host 127.0.0.1|130|本机服务启动成功，测试结束主动 SIGINT 停止|
|python tests/desktop.py|0|2 通过，0 失败。无 pageerror 或 HTTP 4xx/5xx|

非公开体验按表运行安装、构建、预览，在同机打开 http://127.0.0.1:4173/snake-game/ 。自动验证另开终端执行最后一行，需 Python Playwright 1.62.0 与 PATH 中的 chromium。实测无头 Chromium 156.0.8078.79，1366×768，真实时间，页面按钮和键盘输入，读取 DOM 断言。

- 随机源恒 0。直行三格到 (12,9)，10 分长 4。↑、A、S 进入旧尾 (11,9)。P 暂停 10 秒坐标和方向不变，P 继续、D 右转撞墙，显示新纪录。回首页再开，暂停后取消重开仍暂停，确认重开清分恢复长 3，刷新回首页保留最高 10 分。
- 首次随机数 0.435，此后 0。相同转向途中再吃一颗，向下自撞，20 分长 5，再来一局归零。两条均符合预期。终局停止与单次写档另由单测检查。
- 草稿期首次浏览器脚本退出 1，0 通过、1 失败，默认轮询错过转向窗口，改逐帧等坐标。第二次退出 1，1 通过、1 失败，恒定 0.435 意外连吃第三颗，改为上述序列。修正后与本次复测均 2/2 通过。复测前 curl 在构建期间探测退出 7，预览就绪后重试退出 0。
- 未做人工试玩、像素比对或浏览器满盘长局，满盘走单测。当前仅有 Chromium 实测，其他桌面浏览器兼容性待验证。触屏模拟、真机和 B–G 为后续阶段，外部试玩未安排。无已知 M1 阻断项，待总指挥复核。

### 复测日志与制品 SHA-256

```text
npm ci

added 42 packages in 3s
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
exit 0
npm run typecheck

> typecheck
> tsc --noEmit

exit 0
npm test

> test
> vitest run


 RUN  v4.1.12 /workspace/nake-game


 Test Files  1 passed (1)
      Tests  10 passed (10)
   Start at  01:53:49
   Duration  525ms (transform 185ms, setup 0ms, import 221ms, tests 19ms, environment 0ms)

exit 0
npm run build

> build
> tsc --noEmit && vite build

vite v7.3.8 building client environment for production...
transforming...
✓ 9 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                 1.59 kB │ gzip: 0.83 kB
dist/assets/index-Dkg_1EU2.css  0.72 kB │ gzip: 0.42 kB
dist/assets/index-sGeZiefP.js   5.77 kB │ gzip: 2.87 kB
✓ built in 423ms
exit 0
b5e7ca7654a39d9c0c047f36532990f99dcfdac65ebd218aa4387da3c3a72735  dist/index.html
8585308f7bb764deed4784b4910d214d70c21dcabc446cfd5042c44a5e9750c9  dist/assets/index-Dkg_1EU2.css
e93310d4f977418a09d4084b6f494ba19c10bd118d37c13e5f11f75edb0613b0  dist/assets/index-sGeZiefP.js
156.0.8078.79
PASS tail, pause 10s, resume, wall, home, restart and reload
PASS self collision and replay
```

## M2 双端 · 2026-12-31 · 总指挥工程验收通过，PR #2 已合并

M1 PR #1 已合并，起点与远端 main 均为 35e458c95e8c6112a30c9dd1fcf448a98616ae6e。实测代码 0cffd78a3b61517a9c264c9b4dfef6127d451ed5，之后仅更新文档。Linux、Node 24.22.3、npm 11.19.1、Python Playwright 1.62.0、无头 Chromium 156.0.8078.79。

|命令|退出码|结果|
|---|---|---|
|npm ci --cache /tmp/m2npm|0|42 包，同 M1 的 esbuild 脚本提示|
|npm run typecheck|0|无类型错误|
|npm test|0|12/12，含滑动阈值及比例边界|
|npm run build|0|Vite 7.3.8，生成 HTML、JS、CSS|
|python tests/desktop.py|0|A 2/2|
|python tests/mobile.py|0|B 2/2|
|unzip -t Snake-M2-dist.zip|0|dist 三文件完整|

以 npm run preview -- --host 127.0.0.1 提供 /snake-game/。无 pageerror 或测试捕获的 HTTP 错误。

- A 沿用 M1 两组种子及 1366×768 真实时间步骤，实际通过首苹果、进旧尾、键盘暂停 10 秒、继续、撞墙、重开、刷新保纪录、自撞与再来一局。
- B 随机恒 0，模拟时钟逐帧读 DOM。CDP 触屏丢捕获、17 px、等轴、反向、取消、双指后仍到 (10,9) 向右。滑动 (20,-26)、双点左、键盘 S 后依次 (10,8)、(9,8)、(8,8)，再点下、右回 (9,9)。点上后旋转暂停，继续仍右行。模拟隐藏和恢复，10 秒不动。CDP 页面比例放大至 2 再复原，转回竖屏暂停，继续吃苹果得 10 分、撞墙、再来一局成功。
- 首页、运行、暂停和结算检查按钮 ≥48×48、中心命中、在视口内且与棋盘不相交。320×568 DPR 2 运行棋盘 283.75 px，568×320 为 300 px。390×844 DPR 4 及反转均 370 px，背板按上限 3 绘制。详见下方日志。
- 调试中固定时长可能遗漏动画帧，改为逐帧等坐标。320 竖屏暂停时继续按钮宽 46.02 px 导致退出 1，补最小宽度后复测通过。无头冻结命令未触发暂停，切标签仍可见，相关试跑退出 1，环境无 xvfb-run。最终 B 通过模拟 document.hidden 和 visibilitychange 检查处理逻辑。未验证真实系统后台、物理旋转、双指缩放、刘海屏安全区、iOS Safari、Android 真机及其他浏览器。Codex 后续有设备时复测，无已知阻断缺陷。
- 单文件预览内联同一构建的 JS/CSS。file:// 两脚本均退出 1（ERR_BLOCKED_BY_ADMINISTRATOR），未验证双击。仅放单文件于本机 HTTP 4180，桌面脚本只替换入口，移动脚本传入 URL，各退出 0，另通过 2+2 流程。服务只收到 HTML 请求。ZIP 按 /snake-game/ 挂载使用。

### 生产预览日志及交付文件 SHA-256

```text
156.0.8078.79
PASS tail, pause 10s, resume, wall, home, restart and reload
PASS self collision and replay
{'width': 320, 'height': 568} 300
{'width': 320, 'height': 568} 283.75
{'width': 568, 'height': 320} 300
{'width': 568, 'height': 320} 300
{'width': 320, 'height': 568} 300
{'width': 320, 'height': 568} 300
PASS 320
{'width': 390, 'height': 844} 370
{'width': 390, 'height': 844} 370
{'width': 844, 'height': 390} 370
{'width': 844, 'height': 390} 370
{'width': 390, 'height': 844} 370
{'width': 390, 'height': 844} 370
PASS 390
14fdafe0750b12a6298997214aa951e6e54a707df9d8931159151027cac06247  Snake-M2-dist.zip
c6c5fb10d9e6d0b8436dd072112f20da67805aa7fc638961ff5c75aec30d89ca  Snake-M2.html
 ```

## M3 · 2026-12-31 · 总指挥工程验收通过，PR #3 已合并

基线 e27cf2601da510a0f7f5854a6e2a6e997375247d，实测代码 01b822a7314ddccc5ba586d9f7886a80312f8673。Linux 云端，Node 24.22.3、npm 11.19.1、Python Playwright 1.62.0、无头 Chromium 156.0.8078.79。入口 http://127.0.0.1:4173/snake-game/ 。

|命令|退出码|实测|
|---|---|---|
|npm ci --cache /tmp/m3npm|0|42 包，保留 esbuild 脚本警告，无权限变更|
|npm run typecheck|0|无类型错误|
|npm test|0|25/25，原 12 项与新增 13 项|
|npm run build|0|Vite 7.3.8，生成 HTML、CSS、JS|
|npm run preview -- --host 127.0.0.1|运行中|生产子路径页面、重载及资源可用|
|python tests/desktop.py|0|A 2/2，1366×768，含真实暂停 10 秒|
|python tests/mobile.py|0|B 2/2，320×568 与 390×844 往返旋转、模拟隐藏、缩放|
|python tests/rescue.py|0|1/1，568×320，.478、.95 后恒 0，苹果后金桃心，55 分 4 币，撞墙暂停，P 和左键无效，点上到 (19,8)|
|python tests/wardrobe.py|0|D 7/7，四种视口及三种异常|
|python -m http.server 4180 --bind 127.0.0.1 --directory /workspace/scratch/m3|运行中|独立 HTML 内联生产 CSS 和 JS|
|python tests/mobile.py http://127.0.0.1:4180/Snake-M3.html|0|2/2|
|python tests/wardrobe.py http://127.0.0.1:4180/Snake-M3.html|0|7/7|
|unzip -t Snake-M3-dist.zip|0|3/3 完整，snake-game/ 下与生产预览同源文件|

A/B 随机序列不变。A 第二条 0.435 后恒 0，第二颗仍在 (12,8)，两苹果基础分 20 加连击 5，精确断言改为 25 分长 5，追加连击及本局 2 币检查。原单次保存断言增加金币参数。B 恒 0，保留原断言。布局检测按钮可点击且不盖盘面，320 竖屏运行初始盘宽 283.75，390 为 370，横屏分别 300、370 CSS px。

C 固定序列命中 0/.35/.55/.70/.82/.92 至各档上界前，六档分币、PRD 0/4/8 秒为 70 分 4 币、连击封顶、4/6 秒及各定时效果截止 ±1 ms、刷新与并存通过。.39 触发，.40 不触发，0、1/3、2/3 分别触发三事件，校验首次补生、跳过掷骰、不追换和到期重掷。护身、旧尾、困死、暂停冻结、速度下限、满盘不抽取通过。

D 在上述四个横竖屏视口从首页点衣橱，未见横向溢出，纵向滚动可点击极光与返回。29 币差 1 禁购，30 币取消不扣，双击只扣一次。860 币购买逐次重载余额 830/770/670/520/300/0，七款免费切换，极光开局苹果入账 1。另页改档暂停禁继续，原值保留。损坏 JSON、未知版本及拒写保留原值、常显提示且内存加币。单测另验拒读、白名单去重、严格字段回退、饱和和写前冲突。

初次 npm ci 默认缓存不可写退出 254，改临时缓存通过。衣橱脚本首次退出 1，单页上下文无法开第二标签，改显式创建上下文。后续两入口各 6/7 后退出 1，Playwright 直接执行注入函数，改为包裹赋值后两入口复测通过。python tests/mobile.py file:///workspace/scratch/m3/Snake-M3.html 退出 1，ERR_BLOCKED_BY_ADMINISTRATOR，直开未验证。无真机、系统后台、Firefox、Safari 或外部试玩证据，满盘仅单测。未公开部署。

SHA-256

- Snake-M3.html fa28346e2f0dff12c0000e3da02b6c834ae8e643de3344c490797e74a05cf6c6
- Snake-M3-dist.zip 5659c7a147618b001538c94c02c8187ad709063df4bfa142791c68de0ba2663e

## M4 · 2026-12-31 · 已通过，PR #4 已合并

代码和测试 679cdbc6e33114ed292ded2e4e4ebb6997bb407e，基线 2187e3c。Linux，Node 24.22.3，npm 11.19.1，Python Playwright 调系统 Chromium 156.0.8078.79。无新增项目依赖。默认 npm ci 因缓存目录 mkdir ENOENT 失败，npm ci --cache /tmp/m4cache 退出 0，安装 42 包，保留 esbuild 安装脚本警告，未扩大权限。npm run typecheck、npm test、npm run build 均退出 0。3 文件 25 项单测全部通过，含 C 组规则和档案。Vite 7.3.8 转换 13 模块，HTML 3.59 kB、CSS 5.98 kB、JS 17.72 kB。

生产入口使用 npm run preview -- --host 127.0.0.1，脚本默认打开 /snake-game/。单页将 dist 的 CSS、JS 内联至 HTML，保留模块执行顺序，以 Python HTTP 服务从回环地址加载，脚本末尾传完整单页地址。ZIP 内只有 Snake-M4.html，解压逐字节相同。以下为校验值。

```
3742935092d7cc4403ea43bdd5a90c03d1d3ca645b4a855a45ab512553e7cf33  Snake-M4.html
a41a2cc0b741efeaf9102b627e0038cea55b28713707b652c5cde0873baad760  Snake-M4.zip
```

### 复现和修复

- 预览服务未就绪时回归连接被拒，等入口返回 200 再跑。并行负载下桌面一次未在 3 秒内到达 (11,8)，第二标签加载过慢时直行先撞墙，另有重建期间重载衣橱被未初始化的画布挡住。分离构建和串行回归，第二标签在开局前准备，仍由另一标签在首次进食后写档，保留原暂停、禁继续及余额断言。
- 早期满盘脚本漏算首次进食后的尾格及事件跳过期，修正输入序列。检查 568×320 截图发现独立连击标签会盖住棋盘，改为 HUD 连击文本轻浮。桌面和 320 竖屏首页、玩法图例、横屏事件截图已目视检查。
- 快速 Esc 关闭玩法、Tab、Enter 打开设置，单页首次出现返回焦点断言失败。去掉延迟 close 回调，打开前显式聚焦触发按钮，由原生模态框归还焦点。增加设置面板可见断言。
- file 协议直开返回 ERR_BLOCKED_BY_ADMINISTRATOR，未验证。未测实体 iOS/Android、Safari、Firefox、真实后台、实体键盘及读屏器、实际扬声器听感和人工试玩。无人安排新手试玩，未招募。模拟缩放和 DOM 状态检查不能替代浏览器原生菜单放大及真实读屏。没有部署。

### 末轮串行验证

单页五个脚本全部退出 0，共 21 个场景。生产预览另跑桌面、护身和配色。场景按脚本各自计数，两个入口重复的用例不作为新增覆盖。

|命令|检查内容与单页实测|
|---|---|
|python tests/mobile.py|2/2。320×568、390×844 往返横屏，滑动、四方向键、旋转暂停、模拟隐藏、页面比例 2、重开和棋盘命中断言。320 竖屏开局边长 247.375，390 竖屏 370 CSS px|
|python tests/wardrobe.py|7/7。四视口余额、确认与取消、全套 860 币、装备、跨标签停写，另测损坏、未知版本及拒写|
|python tests/experience.py|5/5。固定随机 0，正常、静音、系统减动再手动切换并刷新、拒绝创建 AudioContext、CSS zoom 200%。首颗均 10 分长度 4，键盘开局、暂停、继续、终局重来和弹窗返回焦点通过。正常及缩放各 2 次振荡器启动、减动 2 次且无弹动，静音及拒绝音频 0 次。检查暂停 live 文本|
|python tests/controls.py|5/5。四手机视口及 1366×768，首页、玩法、设置、衣橱、运行、暂停可见按钮至少 48×48、间隔至少 8 CSS px，七款预览不同，购买双脉冲相隔 100 ms|
|python tests/celebration.py|2/2。固定行列路线，控制 RAF、空位和事件随机序列，经开始按钮及方向输入触发丰收，横屏横幅在侧栏内。满盘均得 11860 分，长度 400。正常有连击浮字与 28 片纸花，减动无浮字及纸花|

生产入口上述五个脚本同样全部退出 0（21/21）。python tests/desktop.py 退出 0（2/2，随机 0 与 0.435，含尾格、10 秒暂停、撞墙、自撞、重开和重载），python tests/rescue.py 退出 0（1/1，随机 .478、.95 后恒 0，55 分 4 币护身选上）。合计 24/24 浏览器场景。python tests/palette.py 退出 0，按 WCAG 相对亮度计算 9 组指定色值，文字样本最低 6.49:1，焦点样本 5.28:1，图形描边 10.12:1。此项仅覆盖列出的配色。

## M5 · 2026-12-31 · 代码 bde140b8922b81041874b304caf79c266b3b2043

M4 由总指挥复核通过，PR #4 合并点 a31d9b17e099a679c0a97b3d520b765299b227b9。初检本地 work 干净，origin main 同点。m5-release 未改 src、入口或锁文件。按[手册](docs/RELEASE.md)执行，Linux Debian 13，Node 24.22.3、npm 11.19.1、Python 3.12.14、Playwright 1.62.0、系统 Chromium 156.0.8078.79 无头模式。

### 安装与复测

默认缓存创建失败 ENOENT，改用可写临时 npm_config_cache 后 npm ci 成功。在代码提交的 git archive 干净目录再次 npm ci 安装 42 包，typecheck、Vitest 3 文件 25/25、build 均成功。Vite 7.3.8。重建 dist 递归 diff 及 ZIP cmp 一致。npm audit 报告 0 项漏洞，npm install-scripts ls 提醒 esbuild 0.28.2 postinstall 尚无 allowScripts 配置，未修改权限。gitleaks 未安装，检查跟踪文件名及源码、测试、依赖清单、dist 和单页中的常见私钥、GitHub/AWS 令牌与密码赋值模式，未发现匹配。此项非完整历史或供应链审计。

F 初版直接将 list.append 注册到 Playwright 报 AttributeError，改用 lambda。随后生产 CSS 的状态与字节联合断言失败，日志没有区分两者。增加路由禁缓存并打印失败状态，保留原断言，重跑成功。未调整产品资源或放宽校验。

### 回归范围

- A–E 沿用上节 M4 脚本、种子及断言。生产 mobile 2、wardrobe 7、experience 5、controls 5、celebration 2、desktop 2、rescue 1，24/24。指定配色 9/9，最低文字 6.49、焦点 5.28、描边 10.12。C 的概率、时间边界、旧尾、护身、奖励和存储异常主要由纯逻辑单测覆盖，浏览器满盘两次均 11860 分、长度 400。B 覆盖 320×568、390×844 及旋转，隐藏与缩放为模拟。D 覆盖七款切换、双扣保护及跨标签停写。E 验证焦点、DOM 播报、按钮几何和 Web Audio 调用。
- HTTP 单页复测 mobile 2、wardrobe 7、experience 5、controls 5、celebration 2，21/21。最终版 npm run test:e2e 两入口均退出 0。
- F 在 1366×768 桌面、390×844 和 844×390 触屏模拟从 /snake-game/ 直达并刷新，三组均返回 200，实际响应集合仅入口与子目录 JS、CSS，每次逐字节匹配。HTTP 单页只请求自身。固定随机 0，点击或触摸开局，均吃到首颗得 10 分长 4、撞墙新纪录。F 监听的请求失败、控制台 error 和 pageerror 均为零。各入口新增 3 组，不计入 M4 场景数。
- 目检生产截图 desktop.png、portrait.png、landscape.png、wardrobe.png，桌面侧栏、竖屏下置键、横屏右置键和七款衣橱均可见，棋盘未被遮挡。844×390 暂停焦点框紧邻连击秒数，保留为真机复核项。
- Playwright 启动 Firefox 1538、WebKit 2336 均提示对应构建可执行文件不存在，PATH 无 Firefox，未安装额外浏览器。构建号不代表实测版本。WebKit 引擎测试也不能替代 Safari。file:// 直开被 ERR_BLOCKED_BY_ADMINISTRATOR 拦截。未验证品牌 Chrome、Safari、iOS/Android 真机、系统后台、原生菜单缩放、真实读屏、听感和外部试玩。G 与实际 Pages 未运行。

### 候选 SHA-256

打包脚本从同一 dist 替换两个资源标签，核对内联源字节，校验 ZIP 成员清单、CRC 和逐项内容。树摘要为手册命令生成的清单摘要。

```
6e5bd0e3e6a50761e2388f72a224ee6bc5b3526290cc15549b6f11e525ddcaf4 dist/index.html
45a2b955c2e55137e1b721d6028742ea3293f6dc221bbd0d7b48f239831758bd dist/assets/index-CpbZS668.js
6a00788baaec53ddfd4a70cdb7b546fa804ca721cdc827485772734f7ec97f45 dist/assets/index-Z5I8I3cV.css
2817b8d41da8ed767f71c5ebc20ba983ac30a5a5529edd072f962376c2983c24 Snake-M5.html
7d5ce6b11b2aa4cb1d2a1a47438e48c5557b1e41850b751571923bc74f0e7992 README.txt
604e7d797b371502bd144505e11edf07da38ce1522499c1950e1f2ad2403e644 Snake-M5.zip
cd96e4b3456e71828a092a1b1687b05db9564f384958b6e57e413c31e9dbe0fc dist tree
```

## M6 · 2026-12-31 · 发布前检查

- origin 与 GitHub API 核对 joyhhheee/snake-game，公开仓库 1518844216，默认 main 与本地起点均为 37ffa154b0f08d9b2b62ac75ef5a7fce2a0fd5a7。与 M5 合并点仅 STATUS.md 不同。无 gh-pages 分支。仓库返回 admin、push 为 true，has_pages 为 false。GET /repos/joyhhheee/snake-game/pages 返回 404 Not Found，actions/workflows 数量 0，actions/permissions 返回 403 Resource not accessible by integration。后者是设置读取限制，不能据此判断部署写权限。
- git archive 1349a5f9bf571f78f8c84a8dba94458c94d4ebe6 解包至空目录。Node 24.22.3、npm 11.19.1 执行 npm ci（esbuild 安装脚本提示）、npm audit（0 漏洞）、npm run typecheck、npm test（3 文件 25/25）、npm run build 全部成功。上列三个 dist 文件 SHA-256 逐项相同，树摘要 cd96e4b3456e71828a092a1b1687b05db9564f384958b6e57e413c31e9dbe0fc。
- 从 actions 官方仓库 releases/latest、commits/{tag}、对应 action.yml 核对[工作流](.github/workflows/pages.yml)中四个版本与完整 SHA、运行入口和制品路径。复合上传步骤内部固定 actions/upload-artifact v7.0.1，提交 043fb46d1a93c77aae656e7c1c64a875d1fc6a0a，与官方标签一致。远端工作流 blob 083df9abe60b77d81d9a90e5304eb3dfcaa56c8a 与本地一致。
- 等待评审，未运行 Actions 或配置 Pages，无部署 URL、运行链接、线上截图或 G 结果。未重跑线上 A–F，真机、Safari、读屏、听感及最终用户验收未测。

## M6 · PR #6 合并后 · 2026-12-31

main 9c18ad62a75693019c14e5a06d2108a237aaebf4 的工作流与 3a69458 无差异，GitHub 标记 active。D-005 仅覆盖该公开仓库的免费静态试玩与既定最小权限。gh api -X POST repos/joyhhheee/snake-game/pages -f build_type=workflow 返回 HTTP 403 Resource not accessible by integration。复查 has_pages=false，工作流运行数 0。创建失败，未触发依赖 Pages 的部署，手动触发权限未知。未扩权。无线上 URL、截图或 G 结果，仍待最终体验验收。

原测试将任意参数判作单文件，desktop 和 rescue 固定访问 4173。改用显式 --production 并向子脚本转发 URL。将 M5 原样 dist 挂载在本机非默认端口，执行 npm run test:e2e -- --production http://127.0.0.1:4199/snake-game/，Chromium 156.0.8078.79 退出 0。桌面、模拟竖屏和横屏直达与刷新均收到三个 200 且字节一致，无页面错误。mobile、wardrobe、experience、controls、celebration、desktop、rescue、palette 全部通过。随后收紧本机端口匹配，单独复核参数解析，默认、单页、本机生产与目标 HTTPS 模式分别选择 3、1、3、3 个文件，非目标域名拒绝。未以本机结果替代线上测试。

## M6 · 2026-12-31 10:54:09 CST · GitHub 部署成功，线上 G 受阻

用户完成 Pages 设置并手动触发 [run 52889681388](https://github.com/joyhhheee/snake-game/actions/runs/52889681388)。workflow_dispatch 的 main 为 bba393e91d918ccd82b02a40e793883f77ab8a0b，固定游戏源为 1349a5f9bf571f78f8c84a8dba94458c94d4ebe6。

- [build](https://github.com/joyhhheee/snake-game/actions/runs/52889681388/job/163738393792) 成功，25 项通过。02:53:49 UTC 日志显示 dist.sha256: OK，打包清单仅 index.html、assets/index-CpbZS668.js、assets/index-Z5I8I3cV.css。本地三个 SHA-256 复算与 M5 表一致，树摘要 cd96e4b3456e71828a092a1b1687b05db9564f384958b6e57e413c31e9dbe0fc 与构建门槛相同。
- github-pages 制品 18298143772，GitHub API 报告 ZIP SHA-256 为 98d1868be2bb52bb31bfd2f715fdd963064bbbd14d5e5c8c4b6cfede148307e6。归档转入工作区遇 403，未独立解包。
- [deploy](https://github.com/joyhhheee/snake-game/actions/runs/52889681388/job/163738498785) 成功。github-pages 部署 8975460458 状态 success，时间 02:54:09 UTC。Pages API 和部署状态均返回 https://joyhhheee.github.io/snake-game/ 。
- Chromium 156.0.8078.79，执行 npm run test:e2e -- --production https://joyhhheee.github.io/snake-game/ 两次，首个 Page.goto 均报 net::ERR_TUNNEL_CONNECTION_FAILED。curl 对首页和两个资源也未建立 HTTPS，CONNECT 隧道返回 403，未收到源站响应。不能据此判断站点故障。线上字节、刷新、页面异常、键盘、滑动、暂停、结算、购买重载均未验证，无线上截图。真机、Safari 与负责人最终体验待确认。未重发。

## M6 · 2026-12-31 10:57–10:58 CST · 独立线上桌面冒烟通过

总指挥在 Dot 授权云浏览器 Chrome（未读取具体版本）实际打开 [GitHub Pages](https://joyhhheee.github.io/snake-game/)，标题“小蛇吃吃吃”，页面显示正常。以下为操作及 DOM 观察结果。

1. 开始后暂停，蛇头位于 (10,9)。继续后在 (12,9) 吃到固定首苹果，得分 10、长度 4、最高 10、余额 1 币。直行撞墙显示“撞墙 · 新纪录”，本局 +1 币。
2. 重载回首页，最高 10、余额 1 币。衣橱显示默认薄荷芽和六款可解锁外观。蜜桃售价 30 币，提示差 29 币，购买按钮禁用。
3. 关闭衣橱后新局得分归零。继续后按 ArrowUp，蛇头到 (11,8) 且向上，按 P 暂停。再次重载仍保留最高 10 和 1 币。
4. 页面引用的 index-CpbZS668.js 和 index-Z5I8I3cV.css 文件名与 M5 一致。日志仅见 chrome-extension:// 来源的元数据错误，未观察到游戏自身控制台错误。

原 Codex 环境 CONNECT 403 的记录仍有效。此次未核对线上资源逐字节哈希，未验证成功购买、触屏模拟、真机或实体听感。完整自动化 G 和用户最终验收仍待完成。

## 2026-12-31 · V1.1 RC · 4e637718ca2f17d50e2a44bdd5b51080ab9240cd

原分支恢复后重新执行 npm ci --cache /tmp/npm（默认缓存不可写）、npm run typecheck、npm test、npm run build 和 python tests/package.py。Node 24.22.3，npm 11.19.1，Vitest 4 文件 36/36，编译和 ZIP 回读通过。含加速比与下限、恢复、组合、炸弹扣分下限、计时、护身、事件、钱包与最后一格。

- HTML SHA256 `fb420a797b0e417e8ad70f7efef3b759e5e4165ac5669d96f7ecf199f21aad92`
- ZIP SHA256 `59590b482636c2151be89efd78def0242b0380249c5427317ea3303972cfcf91`

中断前单页 controls.py 在 568×320 购买桃色皮肤时双音间隔断言失败。原实现分别读取 audio.currentTime，存在两次读取间时钟推进的可能。改为共享起点，保留 100 ms 间隔与原 1 ms 容差。首次生产预览默认监听地址不可达，显式绑定 127.0.0.1。恢复后旧 4180 端口返回空响应，改用 4181 服务 release。

浏览器复测使用 Chromium 156.0.8078.79，运行 python tests/e2e.py 及 python tests/e2e.py http://127.0.0.1:4181/Snake-V1.1-RC.html。生产入口为本机 /snake-game/。两端核对首载与重载字节，使用真实按钮及键盘操作，主动技能场景用固定抽样和受控帧时钟。

生产入口 9 个子脚本通过（28 条 PASS，另有配色断言），单页 4181 独立运行 6 个子脚本通过（25 条 PASS）。各另有桌面、竖屏、横屏 3 组入口 OK。原串联命令生产回归成功后继续访问旧 4180，因 ERR_EMPTY_RESPONSE 退出 1，单页以 4181 完整重测退出 0 为准。

- 两版四布局均验证切换、失焦、闪电回满、炸弹出现和暂停冻结，命中后 55 分、长度 4、4 币。桌面重复 Space 和手机模拟点按通过。
- 五布局控件尺寸与间距、购买音效原断言通过。覆盖旋转、多点触控、静音、减动、音频拒绝、缩放、七皮购买、跨标签及异常存储。两版普通与减动通关均为 11860 分、400 格。生产另测桌面碰撞、尾格、暂停重开、护身和配色。
- 未测真机、非 Chromium 浏览器、实体听感、真实读屏、直接 file 协议、公开站新版及用户最终验收。模拟抽样未覆盖所有随机局面。

## 2026-12-31 · PR #10 合并后复建与发布审批依据

在独立干净工作树核对 HEAD 为 `a435d9a7920ba6977134178bacd64013f1f7af43`，与候选提交 7acf38e 文件树无差异。Node 24.22.3、npm 11.19.1 与 pages.yml 一致。npm ci、npm run typecheck、npm test（4 文件 36/36）、npm run build、dist 特殊文件排除和 python tests/package.py 均通过。HTML 与 ZIP 的 SHA-256 分别匹配上节记录，cmp 与先前本地交付件逐字节相同，无需替换。

按仓库根目录相对路径执行以下命令。保留路径、双空格及行尾换行。

```sh
find dist -type f | LC_ALL=C sort | xargs sha256sum > "$RUNNER_TEMP/dist.sha256"
sha256sum "$RUNNER_TEMP/dist.sha256"
```

V1.1 清单及其 SHA-256（审批用树摘要）如下。

```text
5fbcd8d4048f1cc6a334c79dd462c9cf836c742a512f7858b85e18128e2ac730  dist/assets/index-Bah5dK7n.css
2e258aeb2380fa827053ef99c9575f95ba19dad02a119b43ef630a464bc2aebb  dist/assets/index-FM2vsxH1.js
97212aee24af820c8d4f6d47ce4d9eb41df7060831061d466fff3766d2b8b297  dist/index.html
```

`067fc620ec29f2a3edba79310b77df12e9f2d86da367c3187e286c7b21208253`

### 仅供审批，未执行发布

1. 待用户 L3 明确授权将上述 V1.1 源和摘要发布至 https://joyhhheee.github.io/snake-game/ 后，独立 PR 仅更新 pages.yml 的 checkout ref、HEAD 断言和清单摘要。保留全部 Action 固定版本、禁用凭据持久化、仓库名与 ID 校验、main 限制、手动触发及并发保护。默认权限为空，构建仅 contents: read，部署仅 pages: write 和 id-token: write，使用现有 github-pages 环境。只上传 dist，保留一天。校验失败即停止。
2. 获批变更合并后从 main 手动运行，记录 run 与实际部署结果。核对线上三文件字节、刷新、首苹果、加速、暂停及存档。未确认成功前不宣布上线。
3. 回滚须在明确授权范围内。若新版本发布后异常，独立 PR 恢复三处固定值到下述 V1.0 源与摘要，复核合并后从 main 手动运行，核对旧清单及基础操作。无需重置 main 或清理存档。

当前工作流仍固定 V1.0 源 `1349a5f9bf571f78f8c84a8dba94458c94d4ebe6` 和树摘要 `cd96e4b3456e71828a092a1b1687b05db9564f384958b6e57e413c31e9dbe0fc`。独立检出旧源运行 npm ci、npm run build，同法重算清单，sha256sum -c 通过。

```text
45a2b955c2e55137e1b721d6028742ea3293f6dc221bbd0d7b48f239831758bd  dist/assets/index-CpbZS668.js
6a00788baaec53ddfd4a70cdb7b546fa804ca721cdc827485772734f7ec97f45  dist/assets/index-Z5I8I3cV.css
6e5bd0e3e6a50761e2388f72a224ee6bc5b3526290cc15549b6f11e525ddcaf4  dist/index.html
```

本轮仅本地复建，未重跑上节浏览器套件，未执行 GitHub Actions、线上验证或真实回滚。真机与用户最终体验待确认。

## D-008 · 2026-12-31 发布前只读检查

GitHub API 返回公开仓库 1518844216，默认分支 main，has_pages 为 true。Pages public 为 true，build_type 为 workflow，地址与 D-008 一致，status 字段为 null。工作流 475146082 active。仓库仅一条运行 52889681388，completed / success，唯一部署 8975460458 最新状态 success，未发现排队或运行中的发布。该快照不代表新版上线。

对比 main，工作流仅三行固定值替换。复用合并点复建目录按原算法重算清单摘要，与 D-008 一致。本轮未执行 Actions、线上冒烟或回滚。

## V1.1 · 2026-12-31 14:43:41 CST · D-008 发布

核对公开仓库 1518844216、main e5b26407beb75aceaeeed3471c78d10d212afc0e 与 PR #12 文件树一致。Pages 为公开 workflow 模式，工作流 475146082 active。触发前仅旧版成功运行 52889681388，未见同版或在途发布。手动 dispatch main 一次。

- [运行 52917928479](https://github.com/joyhhheee/snake-game/actions/runs/52917928479) completed / success。[构建 163830873436](https://github.com/joyhhheee/snake-game/actions/runs/52917928479/job/163830873436) 固定源码 a435d9a7920ba6977134178bacd64013f1f7af43。CLI 日志下载重定向受限，经 GitHub 连接器读取真实构建日志，36/36 通过，树摘要 067fc620ec29f2a3edba79310b77df12e9f2d86da367c3187e286c7b21208253 校验 dist.sha256: OK。
- [发布 163830978290](https://github.com/joyhhheee/snake-game/actions/runs/52917928479/job/163830978290) success。GitHub 部署 8978807704 success，旧部署 8975460458 inactive。
- [公开入口](https://joyhhheee.github.io/snake-game/) 在当前环境 curl CONNECT 403，复查仍为 403。python tests/e2e.py --production 在首次导航 ERR_TUNNEL_CONNECTION_FAILED。未能核对线上三文件字节、转向、加速、暂停、存档。此前本地回归见上文。无游戏故障证据，未回滚或重复触发。

## V1.1 · 2026-12-31 14:46–14:47 CST · 线上桌面冒烟

总指挥在授权的 Dot 云浏览器 Chrome（版本未取得）独立访问[公开入口](https://joyhhheee.github.io/snake-game/)。以下为现场观察，线上 G 仅部分覆盖。

1. 首页保留 V1.0 存档，最高 10 分、1 币、薄荷芽。页面引用 index-FM2vsxH1.js 和 index-Bah5dK7n.css，与 V1.1 清单文件名一致，未逐字节核对线上三文件。
2. 开局加速 100%、长度 3，蛇头 (9,9) 向右。点击加速后显示“加速中 92%”，按钮为 pressed。首苹果后蛇头 (12,9)，得分 10、长度 4、钱包 2 币。点击暂停成功。
3. 继续后按 Space 激活加速，显示 96% 且按钮为 pressed。按 P 暂停成功。刷新回首页，最高分 10、钱包 2 币。
4. 玩法说明显示闪电果 20 分、2 币，回满能量并自动加速 3 秒。炸弹 5 秒消失，缩尾最多 2 格，最短时扣最多 10 分。仅核对文字，本次未触发两种道具。
5. 返回首页开新局，按 ArrowUp 后蛇头 (10,8) 向上，按 P 暂停成功，随后重载。日志仅观察到 chrome-extension:// 元数据错误，未观察到游戏来源错误。

本次未验证线上购买成功、手机触屏模拟、真机、实际听感或读屏。原 Codex 环境隧道 403 记录仍有效，不能据此认定站点故障。本次归档未重测。

## WX0 · 2026-12-31 · 本地模拟

Node 24.22.3、npm 11.19.1。npm ci 安装 43 包，npm run typecheck 通过，npm test 原 4 文件 36/36。npm run wx:test 执行 wx:build 及 Node VM 入口冒烟，4/4 通过。读取输出项目配置定位 game.js，检查清单与 WAV 头；模拟 DPR 4 封顶 3、安全区与菜单、取消、滑动、尺寸变化；触摸开局加速三步 360 ms 后 88% 能量、10 分 1 币、发出音频调用，后台暂停和恢复、重读存档；坏档保留、撞墙与重开。JS 19279、JSON 36、WAV 2604 字节，合计 21919 字节，未经过微信打包。

PATH 与常用安装位置未找到微信开发者工具或 CLI，仓库无已跟踪微信项目配置，AppID 未知，未读取凭据。未验证微信导入、模拟器、预览、设备和发布。官方资料及文档站 403 见 docs/WX0.md。无 Web 回归或部署。

## WX1 · 2026-12-31 · 原生触摸流程本地验证

代码 f42b740582a46bbaa10cbea0ed91ad4b4182c710。沿用 WX0 已安装的锁定依赖，新检出先 npm ci。Node 24.22.3、npm 11.19.1，在仓库根目录执行以下命令。

```sh
npm run typecheck
npm test
npm run wx:test
```

- 类型检查通过。Vitest 5 文件 42/42，含原有 36 项。新增暂停冻结、重开保留最高分与五组布局（260×500、320×568、375×812、430×932、768×1024），检查安全区、菜单下缘、按钮尺寸至少 48×48 逻辑像素、间距至少 8、护身方向可容纳。
- wx:test 先执行小游戏 TS 编译及打包，再由 Node VM 读取输出配置并运行 game.js，模拟 wx、时钟及抽样，9/9。覆盖缩放、缺省安全区、尺寸变化、过小窗口、触摸取消、多指、拖离返回、点击边界、后台冻结和手动恢复、加速、首苹果、进食音效调用、读档、坏档保留、暂停重开与回首页确认。固定金桃心路径触墙得 4 币，禁止向左，点上继续。固定苹果路径通过滑动填满 400 格，11860 分、397 币，可重开。输出 JS 27715 字节，含配置和音效合计 30355 字节。
- 另在本地 Node 的 @napi-rs/canvas 模拟屏幕画布，加载生成入口观察 375×812 首页、对局、暂停。初次模拟默认字体缺失中文字形，加入 Noto Sans CJK SC 字体候选并在模拟环境注册已安装字体，复查可读。未将字体或模拟渲染库打入游戏。
- 本阶段使用简化食物标记和基础状态文字，分品种图形与完整反馈归 WX2。未运行微信开发者工具、微信模拟器或真机，未核实实际字体、音频解码、手势手感和设备性能。AppID 未知。未改 Pages 或部署。

## WX2 · 2026-12-31 · 玩法反馈

代码 4e4df5b8689cdbfbf282f351e04c10acf4648b45。沿用 WX1 锁定依赖，干净检出先 npm ci。根目录 npm run typecheck 通过；npm test 6 文件 46/46；npm run wx:test 重新编译并由 Node VM 加载 game.js，15/15。game 目录 JS 34298 字节、JSON 36 字节，含三份 WAV 共 46626 字节。

- 原逻辑回归覆盖七种食物半开区间和奖励、组合效果、三格时扣分下限与满盘。新增炸弹 35% 临界值、三格命中只扣现有 6 分且无奖励、购买音效端口的静音与错误回收。三格命中为构造局面的规则测试。购买业务界面留给 WX3。
- 生成入口固定时钟与抽样：西瓜、葡萄、闪电果、金桃心后出现丰收。此时 225 分、10 币、长度 8，五连击、护身、闪电、减速、双倍及炸弹同时显示。手动暂停 10 秒、后台及回前台各 8 秒，手动继续时提示和计时一致。樱桃后 275 分、12 币，命中炸弹缩到 7 格，旧奖励消失，护身和收益不变。另验花雨、幸运星、满盘 400 格。普通和减动各跑一次组合，静音与减动四种组合验证进食和失败播放调用、静态及呼吸效果。三种 PCM 文件已验头、长度及差异。
- 初次文本检查把 260×520、菜单下缘 80、安全区下缘 496 当作可玩，实测只余 172 的棋盘，低于原 180 门槛，未产生对局文本。保留门槛和禁用输入，修正竖屏提示为“请扩大游戏窗口”，单独验证受限窗口。按钮按可用区中央触发。260×540、320×568、375×812、430×932、768×1024 组合状态的文字限定宽度与位置通过检查。小屏保留滑动和两枚操作按钮，避免方向键挤占棋盘和三行提示。
- 用本地 @napi-rs/canvas 和已安装中文字体模拟 wx 画布，观察 320×568 和 375×812 首页、效果叠加、命中后画面。首轮观察到奖励和警告同色且上一颗奖励延续至命中，现已分栏分色并清除旧提示。导出 375×812 三联图供内部复核。截图与测试来自模拟，未使用微信工具或真机。实际字体、音效解码与听感、帧率、微信打包及设备兼容性未测。

## WX3 · 迁移前 WIP，未通过验收

首次 wx:build 出现 layout.ts 联合类型多余分隔符，已修正。随后 npm run wx:test 构建通过，原入口 15/15。新增 7 项后使用同一构建运行 node --test wechat/entry.smoke.mjs，22 项中 21 通过、1 失败。逐款解锁测试首笔确认页预期“余额 860 → 830 币”，实际“余额 860 币 → 830 币”，断言中断，未验证该测试后续全部步骤。未修改该失败用例。Node Canvas 临时模拟查看 260×520 和 375×812，未做完整布局验收。未重跑本阶段根类型检查或 Vitest，未实测微信工具和真机。

## Windows 交接复核 · 2026-12-31

- 实查云端 WX3 任务已完成安全停止；远端 `origin/wx/closet` 指向 `e19d1cdca28ef731a1e487f55b850f4944be6b0c`，本地已检出相同提交、工作树无改动。此为 Git 检查点核验，不是功能测试。
- Windows PowerShell 可执行，Codex CLI 0.180.0；在正常授权的 Windows PowerShell 环境实测 `codex-ext --version` 成功。通过外部 Provider 发起一次只读 STATUS 验证，返回 HTTP 502 Bad Gateway / Upstream service temporarily unavailable，未完成读取模型响应、未修改游戏代码。未确认余额。未改变模型、账户、密钥或安全设置。
- 功能结果沿用上节真实云端 WIP 测试：构建通过，生成入口 21/22，购买余额文字断言失败；WX3 未重新执行全量 Vitest、根类型检查和完整布局验收。微信开发者工具/真机/实际音效均待验证。不能以调用验证或 Git 同步作为功能验收。

## WX4 · 2026-12-31 · Windows 官方 Codex 本地交付候选

本地固定源 `021513bca3bffe22866bf7cb6995df85035c48ee`。原本地官方会话报告 npm ci、类型检查、46/46 Vitest、27/27 Node VM 入口回归、独立复建、ZIP 解包逐文件哈希均通过；完整证据参见 WX3 本地复测节与 [WX4 复建说明](docs/WX4.md)。总指挥实查 ZIP `snake-wechat-021513b.zip`，23,870 字节，SHA256 `565044ff711606e545b00052300b2842c264a6a8d1d8068d3d2e5386ee5f5829`。六文件：project.config.json（112 字节）、game/game.json（37）、game/game.js（44329）、game/bite.wav（2604）、game/buy.wav（3244）、game/loss.wav（6444）。读取包内 project.config 确认 compileType=game、miniprogramRoot=game/，无 AppID。未重复运行测试或逐文件重新构建，不将包清单检查等同完整复建。

本地会话报告实际微信开发者工具已成功导入并加载首页；用户初步试玩未报告问题，但未完整记录工具版本、设备或交互矩阵。总指挥仅核对本地会话结果与制品，并未独立操作开发者工具，实际真机 iOS/Android、音效解码和听感、触屏与生命周期完整回归、性能及正式发布仍待验证。已遵循用户在本地会话要求暂停电脑交互测试、节省额度的方向；未上传、提审、公开发布或开启开发者工具服务端口。