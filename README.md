# BOBO TAROT 2.0 — Celestial Oracle

独立静态塔罗应用；不依赖 Vercel 或后端。采用 Three.js 卡牌几何体、完整 RWS 公版牌面、本地 MediaPipe 手部跟踪、四种独立牌阵与正逆位传统牌义。非 AI 生成本版解读，不保证预测未来。

## 使用
若从源码仓库克隆而非完整包，请先执行 pip install Pillow==12.0.0 和 python fetch-assets.py。启动任意静态 HTTP 服务：`python3 -m http.server 8080`，访问 localhost:8080。
选择牌阵、选择卡牌后逐张揭示。左右箭头浏览六组卡牌，每组13张。开启手势使用摄像头，食指定位、拇指和食指捏合选牌及翻牌、张掌横扫切换牌组。手势需要 HTTPS 或 localhost；不上传摄像头画面。鼠标和触屏可独立完成流程。

## GitHub Pages
将项目源码（含 assets/asset-manifest.json 和 .github）推送至独立 GitHub 公开仓库的 main 分支。Settings → Pages → Build and deployment → Source → GitHub Actions。运行 Verify and deploy BOBO Tarot 工作流；部署地址由实际 Actions 输出确认。工作流会下载固定版本的公版牌库与本地运行时资源并部署完整自包含站点。如果已经下载全部二进制资产，也可以使用 Deploy from a branch / main / root。使用相对路径，兼容项目子路径。

## 测试
`npm test` 运行牌库、随机、牌阵和主题推荐测试。 `node --check app.js` 校验模块脚本语法。浏览器测试脚本 browser-test.cjs 需要 Playwright 和可运行的 Chromium；本地服务 8080。摄像头回归测试：`CHROME_BIN=/path/to/chromium node camera-test.cjs`（同样需要 Playwright，可用 `TAROT_URL` 切换到已部署站点）。覆盖模型加载失败、取消启动、退出牌桌、切换标签页时释放摄像头，以及模拟摄像头的冷启动、预热启动。真实摄像头手势与 iPhone Safari 必须实机验收。

## 资产
牌面：1909 年 Rider–Waite–Smith Tarot，Pamela Colman Smith，Wikimedia Commons 公版 Geldard 扫描；由 mixvlad/TarotCards 提供 1086×1862 JPG 版本，转换为相同分辨率 WebP。见 assets/asset-manifest.json 逐张来源。牌背与网页布局由本项目原创。
Three.js r165 (MIT)；MediaPipe Tasks Vision 0.10.21 (Apache-2.0)，Hand Landmarker float16 模型来自 Google 官方模型分发。第三方许可见 assets/vendor。
不使用独立服务端，不公开 API 密钥，不需要任何账号。
