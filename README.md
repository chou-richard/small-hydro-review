# 小水力發電示範獎勵審查系統

GitHub Pages 前端搭配 Firebase Authentication 與 Realtime Database，提供：

- 三大評分項目、每項五個子項及五級距快速評分。
- 依案件設定不同大項配分，自動計算大項與總分。
- 管理員自由新增委員並產生隨機專屬填報網址。
- 委員評分即時儲存、案件平均、70 分及格判定與排名。
- 委員總分及案件平均四捨五入至小數點第一位；及格判定與名次依該分數計算。
- 管理員可排除特定委員成績後重新計算。
- 管理頁保留 Google 雲端表單備用入口。
- 管理頁可依目前固定 Word 範本匯出單案、單一委員的 `.docx` 評分表；只填評比次序、15 項配分與實得分、總分、書面意見及日期，保留範本的評估文字、表格、段落與頁面設定，並將所有輸出文字強制設為標楷體。
- PDF 使用相同評分資料產生列印版面，於瀏覽器列印視窗選擇「另存為 PDF」。

## 安全設計

公開儲存庫不包含管理權杖或 Firebase 初始資料檔。存取由 Firebase 匿名驗證、不可猜測的網址權杖及 Realtime Database Rules 共同限制。

## 維護

- 網頁設定：`firebase-config.js`
- 資料庫規則：`database.rules.json`
- 委員與管理頁程式：`?v=34` 載入 `app-v34.js`，`?v=35` 載入 `app-v35.js`，未指定版本載入 `app-v5.js`（目前 v36）。三版使用相同的 Firebase 專案與資料庫。
- 儲存流程如需修正，須同步檢查 `app-v34.js`、`app-v35.js` 及 `app-v5.js`，並更新 `index.html` 的模組修訂參數，避免瀏覽器使用舊快取。
- Word 範本原檔為 `review-template.docx`，網頁匯出程式為 `review-docx.js`；更換原檔時需同步重建 `review-template-data.js`。

