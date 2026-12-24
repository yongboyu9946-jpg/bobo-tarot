# BOBO TAROT 2.3.1 — BOBO的塔羅指引

獨立靜態塔羅應用；不依賴 Vercel 或後端。採用 Three.js 卡牌幾何體、完整 RWS 公版牌面、本機 MediaPipe 手部追蹤、六種獨立牌陣與正逆位傳統牌義。新增動態星雲、原創紙牌滑動與翻牌音效、可略過的靜心儀式、今日之牌及本機占卜紀錄。非 AI 生成本版解讀，不保證預測未來。

## 使用
若從源碼倉庫克隆而非完整包，請先執行 pip install Pillow==12.0.0 和 python fetch-assets.py。啟動任意靜態 HTTP 服務：`python3 -m http.server 8080`，訪問 localhost:8080。
選擇牌陣、選擇卡牌後逐張揭示。洗牌後同時展開 78 張牌，桌面為完整單排弧形魚眼牌陣，手機左右滑動瀏覽同一弧線上的 78 張牌；移動指標或滑動觸屏時局部展開，點擊或捏合才抽牌，無分頁。開啟手勢使用相機，食指定位、拇指和食指捏合選牌及翻牌（停留後捏合，放開再選下一張）。手勢需要 HTTPS 或 localhost；不上傳相機畫面。滑鼠和觸屏可獨立完成流程。

## GitHub Pages
將項目源碼（含 assets/asset-manifest.json 和 .github）推送至獨立 GitHub 公開倉庫的 main 分支。Settings → Pages → Build and deployment → Source → GitHub Actions。運行 Verify and deploy BOBO Tarot 工作流；部署地址由實際 Actions 輸出確認。工作流會下載固定版本的公版牌庫與本地運行時資源並部署完整自包含站點。如果已經下載全部二進制資產，也可以使用 Deploy from a branch / main / root。使用相對路徑，兼容項目子路徑。

## 測試
`npm test` 驗證牌庫、隨機、六種牌陣、主題推薦、每日牌及本機紀錄、全牌組在五種視窗的邊界。瀏覽器測試 browser-test.cjs 需要 Playwright 和 Chromium；本機服務 8080。相機回歸測試：`CHROME_BIN=/path/to/chromium node camera-test.cjs`（可用 TAROT_URL 切換目標），覆蓋模型失敗、取消啟動、離開牌桌及背景分頁時相機釋放。真實相機手勢與 iPhone Safari 必須實機驗收。

## 資產
牌面：1909 年 Rider–Waite–Smith Tarot，Pamela Colman Smith，Wikimedia Commons 公版 Geldard 掃描；由 mixvlad/TarotCards 提供 1086×1862 JPG 版本，轉換為相同分辨率 WebP。見 assets/asset-manifest.json 逐張來源。牌背採用原創 Canvas 星芒圖案。銀河全景 ESO/S. Brunier (https://www.eso.org/public/images/eso0932a/) CC BY 4.0，縮放轉檔及調色。夜間配樂由 OpenAI Sound 生成，經交叉淡化處理。
Three.js r165 (MIT)；MediaPipe Tasks Vision 0.10.21 (Apache-2.0)，Hand Landmarker float16 模型來自 Google 官方模型分發。第三方許可見 assets/vendor。
不使用獨立服務端，不公開 API 密鑰，不需要任何賬號。

## 2.2 本機解讀
78 張牌各自附有圖像線索與正逆位解讀。依提問、牌位與相鄰或對照牌的主題組合文字。常見問法使用簡繁關鍵字辨識，未識別時回到牌陣及牌義。無外部模型或 API 費用。

## 2.3 多維解讀
deck.js 依 78 張牌的既有次序保存每張牌的正逆位感情、工作、財務情境。學習、搬遷、人際、自我探索採主題對照，結合牌位與牌組。解讀僅在瀏覽器內執行，不呼叫外部模型。執行 npm test 可檢查 468 個情境、所有牌位、正逆位及典型問題。

## 2.3.1 牌陣解讀
每日、時間、關係、選擇、事業、內在各自組織解讀。留白時依牌陣與牌面閱讀，填寫問題時補充相關語境。圖鑑保留原始牌義。
