# 验收记录

## M0 初检实测

云端 git rev-parse --show-toplevel 返回 /workspace/nake-game，git status -sb 为 No commits yet on work，git log -1 提示没有提交。git ls-remote 对 origin 和规范 URL 均退出 0 且无输出。node -v 为 v24.22.3，npm -v 为 11.19.1。GitHub 身份核验见 [进度](STATUS.md)。文档一致性、提交和远端复查见本次交付回执。

## 测试矩阵（M1 执行 A，其余待测）

M0 没有应用、依赖或测试脚本。后续每条记录日期、SHA、设备和浏览器版本、种子、步骤、预期、实际、截图或日志、缺陷及复测状态。桌面 Chrome、Firefox、Safari 覆盖 1366×768，手机 iOS Safari、Android Chrome 真机覆盖横竖屏，另模拟 320×568、390×844 及旋转。无真机时标注未测与原因，模拟结果单列，不计为真机通过。外部试玩未安排时同样标注未测。两者不阻断 M4、M5，最终由用户验收。

|组|操作|预期|
|---|---|---|
|A 基础|首页开始，直行 3 步，方向键和 WASD 转弯，撞墙、自撞、进旧尾，暂停 10 秒后继续，重开刷新|首次 10 分长 4，碰撞各结算一次，进旧尾合法，暂停不动，重开清局而纪录保留|
|B 输入|短滑 17 px、斜滑等轴、多指、取消、反向、快速上左下、十字键、切后台、旋转|无误转，向右时仅缓存上左，单击一步最多一转，后台冻结且显式恢复，盘面和控件无遮挡|
|C 规则|固定随机数命中各权重边界、触发值 0.39 和 0.40、三事件、护身困死和最后空格。重放 PRD 示例，检查窗口及过期前后 1 ms|六效果符合表格，前者触发后者不触发，事件不重叠，困死失败，满盘胜，示例 70 分 4 币，速度下限生效|
|D 存档|验证初始仅有 mint，29 和 30 币买蜜桃、双击；另用 860 币依次解锁六款并逐个装备重载、损坏 JSON、未知版本、禁写、跨标签改档|不足禁购，刚好只扣一次，六款解锁后余额 0，七款均可切换，重载保留 aurora，异常有提示且保留原档，外部改档停写|
|E 体验|键盘开局、暂停、继续和重开，读屏，200% 缩放，测对比度和按钮尺寸。固定首局直行吃苹果，分别在正常、静音、减动、拒绝音频下重放|焦点可见可返回，暂停可听读，控件可达且尺寸与对比度符合 PRD。吃苹果均得 10 分，正常有轻弹和短音，静音或拒绝音频时无声，减动无装饰动画|
|F 构建|按 DESIGN 全流程干净构建，预览子路径直达、刷新并跑桌面及触屏首局|退出码均 0，资源无 404，无未处理异常，记录制品摘要|
|G 发布|负责人先在候选版完成开局、暂停、结算、购买和重载，获批发布后线上复测|验收意见归档，两端流程通过，版本匹配，异常按回滚方案处理|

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
