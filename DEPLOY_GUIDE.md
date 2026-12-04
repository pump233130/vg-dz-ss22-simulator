# VG-DZ-SS22「26人的先導者」免費部署指南（GitHub + Firebase Spark 零月費版）

本專案採用 **100% 免費、免綁信用卡** 架構：
- **GitHub Pages**：託管前端網頁（任何瀏覽器打開網址即玩，不用自己開著電腦）。
- **Firebase Spark 免費方案**：
  - **Firestore Database**：你和朋友共用的卡組庫與自訂卡圖（自動壓縮 WebP）。
  - **Realtime Database**：雙人房號即時對戰狀態同步。

---

## 第一步：建立免費 Firebase 專案

1. 前往 [Firebase Console](https://console.firebase.google.com/) 並用 Google 帳號登入。
2. 點擊 **新增專案（Add project）**，輸入名稱（例如 `vg-dz-ss22`），關閉 Google Analytics 即可建立（**全程保持預設 Spark 免費方案，不需要輸入信用卡**）。
3. 啟用 **Firestore Database**：
   - 左側選單 → **Build（建構）→ Firestore Database → 建立資料庫**。
   - 選擇亞洲地區（例如 `asia-east1` 台灣 或 `asia-northeast1` 東京）。
   - 先選 **正式版（Production mode）** 建立後，點上方 **規則（Rules）** 分頁，將本專案的 `firestore.rules` 內容完整貼上並按 **發布（Publish）**。
4. 啟用 **Realtime Database**：
   - 左側選單 → **Build（建構）→ Realtime Database → 建立資料庫**。
   - 同樣選擇亞洲節點（`asia-southeast1` 新加坡）。
   - 點 **規則（Rules）** 分頁，將本專案的 `database.rules.json` 內容貼上並按 **發布（Publish）**。
5. 取得網頁設定碼（`firebaseConfig`）：
   - 點左上齒輪 → **專案設定（Project settings）** → 拉到下方「您的應用程式」→ 點選網頁圖示 `</>` 註冊應用程式。
   - 畫面會顯示 `apiKey`、`authDomain`、`databaseURL`、`projectId`、`storageBucket`、`messagingSenderId`、`appId` 共 7 個欄位。

---

## 第二步：在本機或 GitHub 上線

### 選項 A：上傳 GitHub Pages 自動免費部署（推薦）

1. 在 GitHub 建立一個新 Repository（例如 `vg-simulator`），將本專案程式碼 `push` 到 `main` 分支。
2. 進入 Repository 的 **Settings → Pages**，將 Source 改為 **GitHub Actions**。
3. 進入 **Settings → Secrets and variables → Actions → New repository secret**，逐一填入第一步取得的 7 個環境變數名稱與值：
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_DATABASE_URL`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. 進入 GitHub **Actions** 分頁執行一次 workflow（或再 push 一次），約 1 分鐘後即可獲得永久網址 `https://<你的帳號>.github.io/<repo名稱>/`，發給朋友即可異地開房對戰！

### 選項 B：本機搶先體驗雙人連線（免開 Firebase）

如果不急著上線，直接於本機打開兩個瀏覽器分頁進入 `http://localhost:5173/`：
- 分頁 A 按「建立雙人對戰房間」取得 `VG-XXXX`。
- 分頁 B 輸入該房號按「加入對戰」。
- 兩個分頁會透過瀏覽器內置通道即時同步雙人對戰！

---

## （選配）開啟「5 位 Deck Log 代碼一鍵抓取」

如果你想直接輸入 Bushiroad Deck Log 5 位代碼自動抓卡表：
1. 登入免費的 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → Create Worker**。
2. 將 `cloudflare-worker/decklog-proxy.js` 貼上並部署，取得 `https://xxx.workers.dev` 網址。
3. 在模擬器「匯入 Deck Log / JSON」視窗貼上該網址即可永久使用。
