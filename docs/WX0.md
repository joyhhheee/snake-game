# 小蛇吃吃吃 · V3.0 微信小游戏迁移检查点

## 本地复现

在仓库根目录使用 Node 24.22.3、npm 11.19.1。

```sh
npm ci
npm run typecheck
npm test
npm run wx:test
```

单独构建用 npm run wx:build。导入目录是 release/wechat，项目配置指向其 game/，运行入口为 game/game.js。使用微信开发者工具的小游戏项目导入功能。若工具要求 AppID，在本机通过工具选择已获授权的小游戏身份，仅配置忽略目录下的副本。勿提交标识、密钥或个人配置。构建保留已存在的输出项目配置，若模板变更需比对本地副本。未确认无 AppID 导入、游客或测试账号支持，不能据此承诺可预览。无需微信身份即可执行上述本地命令。

在支持环境中应看到分数、棋盘及底部开始按钮。点击开始，直行三步得 10 分、1 币，滑动转向，右下切换加速，左下暂停。切后台再回前台应等待手动继续。重进应保留最高分和金币。此流程是后续开发者工具与真机验证清单。

## 依据与边界

微信开发者文档站入口 https://developers.weixin.qq.com/minigame/dev/guide/framework/start.html 请求遇 CONNECT 403。以下依据来自实际读取的官方代码库及 npm 类型包，未在线核对完整指南。

- [微信小游戏官方示例项目配置](https://github.com/wechat-miniprogram/minigame-demo/blob/de1c8edf16cf8bf3d9432f83e1f0d397598e70a3/project.config.json) 使用 compileType game、miniprogramRoot。[示例目录](https://github.com/wechat-miniprogram/minigame-demo/tree/de1c8edf16cf8bf3d9432f83e1f0d397598e70a3/miniprogram) 含 game.js、game.ts、game.json 和本地资源。[示例配置](https://github.com/wechat-miniprogram/minigame-demo/blob/de1c8edf16cf8bf3d9432f83e1f0d397598e70a3/miniprogram/game.json) 支持 portrait。仅借鉴布局约定，未引入示例代码、账号、云服务或权限。
- [微信小游戏官方类型仓库](https://github.com/wechat-miniprogram/minigame-api-typings) 对应 [minigame-api-typings 3.8.24](https://www.npmjs.com/package/minigame-api-typings/v/3.8.24)，可在 node_modules/minigame-api-typings/types/wx 下按以下接口查阅声明及文档链接。TypeScript 5.9.3 严格检查，直接使用已有 esbuild 0.28.2 将依赖内联为 ES2018 IIFE，小游戏不依赖 npm 运行时、浏览器、框架或开发者工具 TS 插件。共享队列尾项改用索引以避免依赖 ES2022 Array.at。
- wx.createCanvas 首次调用为屏幕画布，getContext('2d') 的官方返回类型为 any，当前本地绘制类型仅供编译。wx.getWindowInfo 声明标注基础库 2.25.3 起，作为初步目标，尚未测最低版本。以 windowWidth/Height 布局，按 pixelRatio 放大缓冲区，上限 3。避开 safeArea 和菜单胶囊，安全区缺失时回退窗口，极小区域提示竖屏。onWindowResize 重算并暂停。
- wx.onTouchStart/End/Cancel 配合 touches、changedTouches、identifier、clientX/Y。使用逻辑坐标，取消和多指不触发。全局 requestAnimationFrame 单循环，wx.onHide 停音、清触点并暂停，wx.onShow 重绘，禁止自动续局。
- wx.getStorageSync/setStorageSync 适配原 JSON 档案，微信本地独立初始化，键 snake-game:profile，结构 v1。浏览器与微信不共享存档，不读取或清理旧站数据。未知版本或写入失败沿用内存降级，后续变更需先保留旧档、验证新档再切换。
- wx.createInnerAudioContext 的 src、play、stop、onError、destroy 用于进食反馈。构建时生成原创 80 ms 单声道 PCM 提示音。game/ 白名单只含 game.js、game.json、bite.wav。已验证文件生成与模拟路径，未证实设备解码、混音、音量或微信实际打包体积。开发者工具需检查资源路径、基础库与音频支持。

## 迁移边界与回退

保留 src/core/game.ts、skins.ts、app/session.ts、ports/profile.ts 的规则与档案校验，使用 input/touch.ts 中纯 swipe。构建排除 DOM 绑定。后续拆出独立手势和存储接口，保持核心不引用 wx。替换浏览器 main、键盘、Pointer、页面、CSS、Web Audio 和 localStorage。wechat/game.ts 当前用方块和简易文字验证平台路径，下一阶段分离布局、绘制、按钮命中、时钟与生命周期。wechat/ports.ts 封装档案与音频。

每阶段独立提交，回退通过审查 PR 撤回对应增量或检出上一个已验证的小游戏提交。WX0 之前仅有历史仓库基线 6798c028bf9c332ea07103569e8eb006679d4782，无微信可发布版本。保留存档，不重置主分支、不切回 Web 开发、不触发 Pages。正式提审、公开发布、费用或扩权另需明确批准。
