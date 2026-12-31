# 小蛇吃吃吃 · 候选复现与发布手册

## 本地复核

在干净 Linux 检出目录使用 Node 24.22.3、npm 11.19.1、Python 3.12 和系统 Chromium（含中文字体）。Python 可使用独立虚拟环境。缺少 Chromium 时在具备浏览器系统库的机器上运行 python -m playwright install chromium。默认 npm 缓存只读时设置 export npm_config_cache=$(mktemp -d)。

```sh
python -m pip install playwright==1.62.0
npm ci
npm audit
npm run typecheck
npm test
npm run build
python tests/package.py
npm run preview -- --host 127.0.0.1 --strictPort
```

等 http://127.0.0.1:4173/snake-game/ 可用，另一终端在项目根目录执行以下命令。开发调试可另用 npm run dev。

```sh
npm run test:e2e
python -m http.server 4180 --bind 127.0.0.1 --directory release
```

第三终端运行以下命令，与[报告](../TEST_REPORT.md)比对。仅本机访问。测试后在服务终端按 Ctrl+C 退出。

```sh
npm run test:e2e -- http://127.0.0.1:4180/Snake-M5.html
sha256sum release/Snake-M5.*
find dist -type f | LC_ALL=C sort | xargs sha256sum | sha256sum
```

release 中的单页可下载尝试直接打开，受限时按 ZIP 内说明走本机 HTTP。生产 dist 需保留 assets 目录及文件名。截图仅供复核。单页、生产预览和线上地址可能不同源，档案不会自动迁移。

## 发布前门槛与回滚

D-005 批准先公开试玩，最终体验验收待确认。旧模板仅供历史参考。以[工作流](../.github/workflows/pages.yml)和[摘要](../TEST_REPORT.md)为准。

1. PR #6 已复核并合并至 9c18ad62a75693019c14e5a06d2108a237aaebf4。每次操作前确认 main 上工作流与评审一致。核对公开仓库 joyhhheee/snake-game（1518844216）、免费标准运行器、Pages 状态及现有权限。若出现收费、新权限、其他站点或保护规则变更，停止报告。
2. 仅在现有权限内将 [Settings → Pages](https://github.com/joyhhheee/snake-game/settings/pages) → Build and deployment → Source 设为 GitHub Actions。[Actions → Approved Pages release](https://github.com/joyhhheee/snake-game/actions/workflows/pages.yml) → Run workflow 选择 main。禁止推送自动发布。构建只读固定 M5 合并点，摘要通过才上传 dist，独立部署作业仅写 Pages 与签发 OIDC。记录运行链接、deploy 作业、环境、主分支与源码 SHA、制品摘要、时间及 Pages 返回地址。
3. 从实际返回的 HTTPS 地址核对 /snake-game/ 和三个文件的响应及解压后字节。在包含 683abb85ddb86c17bd7148ab5da0eae825f604cb 的测试分支核对本地 dist 摘要，PAGE_URL 取部署实际输出（保留尾斜杠）。用隔离浏览器上下文执行 `npm run test:e2e -- --production "$PAGE_URL"`（位置参数仅用于单文件版），保存日志、截图和错误。记录桌面冒烟与完整自动化 G 各自的结果。

### 负责人双端试玩

电脑用方向键或 WASD 转弯，按 P 暂停和继续。手机竖屏盘内滑动、再用方向键，横屏检查布局及旋转暂停，点继续。两端各自吃食、撞墙结算，攒够金币购买并装备皮肤，刷新核对最高分、余额及外观。不同设备独立存档。记录设备、浏览器、操作与异常，分别确认体验。

以部署输出为准检查 /snake-game/ 直达、刷新、JS/CSS 状态及内容、浏览器异常、桌面和手机首局、暂停、结算、购买和重载。记录 URL、时间、提交、摘要和结果。失败立即暂停推广，授权覆盖时使用前一已验收源 SHA 及摘要重新执行相同流程，核对字节后复测。无法复现则停止并报告。首次发布无旧版时另获批准后下线。未上线的工程回退可在新分支检出 M4 合并点对照，已合入的改动用独立 revert PR 撤销，禁止覆盖历史或清除玩家数据。

### 首次部署后的恢复

[本次运行](https://github.com/joyhhheee/snake-game/actions/runs/52889681388) 已成功。跳过设置与触发，在可访问目标的授权环境先确认部署 8975460458 仍为当前版本。以 bba393e91d918ccd82b02a40e793883f77ab8a0b 的测试脚本和 M5 校验一致的 dist 执行第 3 步。首次无旧版，连接失败先排查网络，不重发、不自行下线。

### 线上试玩状态 · 2026-12-31 10:58 CST

总指挥用独立 Chrome 实测[试玩入口](https://joyhhheee.github.io/snake-game/)可访问，桌面冒烟已通过，详见[测试记录](../TEST_REPORT.md)。已请用户按双端清单试玩，最终验收待确认。原云环境的网络限制仍影响完整自动化 G，无需重新部署。
