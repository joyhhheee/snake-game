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

当前无发布授权。[模板](pages.yml.example)仅存档，未启用、未线上验证。后续须先完成 G 的用户双端试玩签字，取得对目标、源 SHA、工作流变更、公开内容、费用、权限和回滚范围的明确批准。核对仓库 joyhhheee/snake-game、ID 1518844216、Pages 可用性与额度。检查锁文件、审计结果、敏感信息、制品清单，归档已验收 dist、源码 SHA、摘要和上次线上版本。

授权后独立评审模板，将四个 Action 版本占位替换为逐一核验的完整提交 SHA，两处 APPROVED_SOURCE_SHA 使用同一批准提交，APPROVED_TREE_DIGEST 使用上方最后一条的验收值。仅在授权范围内将模板放入 .github/workflows/pages.yml，配置 Pages 来源 GitHub Actions，限制 github-pages 环境到受保护 main 并设置审批。构建仅读 contents，独立部署作业仅 pages 写入和 OIDC 签发，不使用个人令牌。手动选 main 运行，确认制品匹配后批准部署，仅上传 dist 内容。

以部署输出为准检查 /snake-game/ 直达、刷新、JS/CSS 状态及内容、浏览器异常、桌面和手机首局、暂停、结算、购买和重载。记录 URL、时间、提交、摘要和结果。失败立即暂停推广，授权覆盖时使用前一已验收源 SHA 及摘要重新执行相同流程，核对字节后复测。无法复现则停止并报告。首次发布无旧版时另获批准后下线。未上线的工程回退可在新分支检出 M4 合并点对照，已合入的改动用独立 revert PR 撤销，禁止覆盖历史或清除玩家数据。
