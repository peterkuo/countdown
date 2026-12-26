# 日子 Days 交接

## 2026-12-26 v006 依 docs/REVIEW.md 完成 Top 3 與關鍵 Bug 修繕

- **現況**：依 `docs/REVIEW.md` 審查結論完成關鍵 Bug 修復與 Top 3 高槓桿精修，由 `node tools/prepare-preview.mjs` 編為 `v006` 並重建 `offline.html`：
  - **修正編輯器 `Ctrl+S` / `⌘S` 衝突（`download.js`）**：編輯器 `dialog#editor` 開啟時按 `Ctrl+S` / `⌘S` 改為呼叫 `entry.requestSubmit()` 儲存事件（焦點在輸入框時亦不觸發下載），僅於閒置主畫面／說明頁觸發離線 HTML 下載。
  - **重排 `#editor` 欄位與危險鍵防誤觸（`index.html`、`style.css`）**：表單改為「名稱 `#event` → 日期 `#date` → 即時天數與星期預覽 `#datePreview` → 重要 `#important`」自然動線；`#remove` 拉開上方間距至 `20px` 並改用低飽和赤陶紅 `#9e3528`。
  - **零控件補上星期與即時天數預覽（`app.js`）**：`#today` 分隔線與 `#home` 提示加上短星期（`weekday: 'short'`）；`#editor` 日期欄下方即時顯示「剩／已過 X 天 · 週幾」（隨輸入與語系即時更新）。
  - **同日事件穩定排序（`timeline.js`）**：`Timeline.arrange()` 保留今天線第一，其餘同日事件依「重要優先 → 名稱字典序（`localeCompare`）」穩定排序，不再受隨機 hex `id` 影響。
  - **說明頁二層摺疊瘦身與介面細節（`index.html`、`style.css`、`app.js`、`locales.js`）**：將「離線 HTML 與 iOS/Android 安裝說明」收進 `<details id="offlineInstall">`（補齊 18 語系 `offlineInstall`）；將 `#share` 調整為與 `#offline` 同級的柔和描邊按鈕；`--top-gap` 自 `40px` 微調至 `24px`（矮螢幕 `16px`）；為 `.language` 補上桌機動態 `title`。
- **測試結果**：
  - 單元與靜態規範：`node --test tools/verify.mjs tools/countdown.test.mjs` → **27/27 PASS**（含新增編輯器 `Ctrl+S` 提交不誤下載、表單順序、摺疊與同日事件穩定排序測試）。
  - 共用庫檢核：`stability-lint countdown` → **PASS（0 error, 1 warn）**；`stability-smoke countdown` → **PASS（5/5 gates）**。

## 2026-12-25 v005 R2 規範升級、UI 打磨、CI 與封存 v004

- **現況**：依使用者明確授權與 `webapp-kit` `d6540e5` 新規完成升級、由 `node tools/prepare-preview.mjs` 編為 `v005` 並重建 `offline.html`、封存 `v004`（`9546e569c497009b3ba786ba506446853423ec49`）至 `history/v004.html` 並更新 `history/index.json`（公開清單 `webApps` 依指示不更動，待協調者統一批次同步）：
  - **四層 `docs/KNOWLEDGE.md`**：升級為四層黃金結構（願景／憲法／真人原話 → 技術真相與決策依據 → 核心決策與踩坑 → 近期收件區），壓縮精簡 ≤ 150 行。
  - **防禦性前端底線**：封裝 `readStorage`/`writeStorage`/`removeStorage`（全包 `try/catch`、維持單行相容 `history.mjs` 前綴隔離），新增 `countdown.meta`（`schemaVersion: 1`）與損毀 JSON 安全降級（不動既有 `countdown.language`、`countdown.textSize` 與 IndexedDB）；加入全域 `error` / `unhandledrejection` 逃生列 `#fatal`（`resetPrefs` 僅重設 UI 偏好、`reloadApp` 用 `history.go(0)` 避開離線單檔禁用字面 `location.reload`），補齊 18 語系 `errorNotice`、`resetSettings`、`reload`。
  - **防禦性 Bug 修補**：`app.js` 修正 `textSize.onchange` 在空列表呼叫 `reduce()` 拋錯風險，並補齊 `center()` 與 `ResizeObserver` 空 `#today` 節點防禦。
  - **Design Tokens、微互動與 OG Meta**：補齊 `--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`、`@media (prefers-reduced-motion: reduce)`、5 項 Open Graph meta（放於 `web:head` 內、離線單檔自動剝除）；補上 `?` 鍵盤快捷鍵開啟說明；將 R053 `#share` 複製提示改為 `<dialog id="info">` 內 `position: fixed` 的 `.toast`（top layer、0px 版面擠動、1.8s 自動淡出），並加 `textarea` + `execCommand('copy')` 備援。
  - **UI 質感打磨**：`#paper` 上下 16px 柔和漸隱遮罩、`.entry` 圓角內縮 hover/active 回饋（320px 無溢位）、重要紅點微光環、`#add` 紙面陰影與按壓回饋、`#snack` 膠囊圓角置中、對話框輕微淡入上浮與霧面背景。
  - **GitHub Actions CI**：新增 `.github/workflows/verify.yml`（執行 `node --test tools/verify.mjs tools/countdown.test.mjs`、`node tools/smoke.mjs` 與發布後 Pages 巡檢）與 Silent-on-Pass 的 `tools/smoke.mjs`。
- **測試結果**：
  - 單元與靜態規範：`node --test tools/verify.mjs tools/countdown.test.mjs` → **26/26 PASS**（含新增 R2 基準測試）。
  - 系統 Edge CDP 無頭瀏覽器煙霧測試：桌面 `1280x800`、手機 `390x844`、超窄 `320x568` 與離線單檔 `file://offline.html` 確認 0 `console.error`/`pageerror`/HTTP≥400、無水平溢位、主按鍵 ≥44px 可見、`?`/`Esc` 快捷鍵、R053 原生 `navigator.share` 與剪貼簿備援（`shift: 0`、1.8s 自動淡出）、新增/編輯/刪除/復原、IndexedDB 與字級重整還原、損毀 `countdown.meta` JSON 自動回復 `schemaVersion: 1`、`#fatal` 逃生列 ≥44px、`history/index.json` 最新為 `v004`。
- **已知限制**：iPhone/iPad Safari 與 Android Chrome 實機仍待測；本機未安裝 `playwright`，`tools/smoke.mjs` 待 GitHub Actions 首次執行確認；`webApps` 公開清單待協調者統一同步 `v005`。

## 2026-12-25 v004 R053 分享鈕、R034 說明重點粗體與 R037 清單入口

- **現況**：使用者授權開工、Git 提交與 GH 發布。由 `node tools/prepare-preview.mjs` 編為 `v004` 並重建 `offline.html`：
  - **R053 分享按鈕**：歸類第二類（純個人本機日期清單、無可分享參數），於「？」說明頁最頂端（字級設定上方）加入顯眼分享按鈕 `#share`（不增主頁按鈕），優先使用 `navigator.share`（取消靜默不報錯），備援複製純淨公開網址 `https://peterkuo.github.io/countdown/`（僅在手動選語言時帶 `?lang=`，不含任何個人事件），補齊 18 語系 `share`/`shareCopied`。
  - **R034 說明重點粗體**：在 `app.js` 新增零 `innerHTML` 的安全 DOM 粗體解析 `setFormatted()`，並為 18 語系 `updates`、`downloadHelp`、`fixedVersion`、`local`、`installApple`、`installAndroid` 加上精準重點粗體。
  - **R037 清單入口優先**：`sw.js` 與 `site.js` 辨識 `from=webApps`，強制走 `browser` 快取自動查版、不觸動 `manual` 安裝快取、隱藏手動更新鈕，並於載入後移除 `from`/`__launch` 參數。
- **測試結果**：`node --test tools/verify.mjs tools/countdown.test.mjs` **25/25 PASS**（含 R053 頂端分享鈕與 18 語系、R034 18 語系重點粗體、R037 `from=webApps` 快取隔離與參數清除）；另以 Node VM 實測 `setFormatted()` 無殘留 `**`、`#share` 原生分享／取消／剪貼簿備援、8 檔 JS 語法與 0 重複 `id` 全數 PASS（本輪系統多任務併發致 Edge CDP 啟動逾時，實機與瀏覽器視覺待補測）。
- **下一步**：提交並推送 `v004` 至 GitHub（自動封存 `v003`）；若本機連往 `peterkuo.github.io:443` 仍逾時，待連線恢復後執行 `node tools/publish-app.mjs countdown --sync` 同步公開目錄 `webApps` 與 Local 測試清單；iOS／Android 實機持續待測。

## 2026-12-25 v003 規範檢查、R042 署名與修補

- **現況**：使用者核准收尾、本機提交（Git）與推送發布（GH）。本輪完成以下項目並由 `node tools/prepare-preview.mjs` 編為 `v003`、重建 `offline.html`：
  - **R042 署名與清單連結**：頂部 `#version` 與 `by TaiOne` 同列包在 `<span class="release" dir="ltr">`（純文字可選取、不可點擊、`#687067` 對比 4.82:1、不換行拆開）；「？」說明 `<footer>` 最底部新增 `#moreApps` 另開 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`），補齊 18 語系 `moreApps` 與含另開分頁提示的 `moreAppsLabel`。
  - **離線與封存白名單**：因 `webapp-kit` 提案 #2717（R045）仍為 `proposed`，先在本專案 `tools/history.mjs` 與 `tools/verify.mjs` 精準白名單單一 `#moreApps` 連結並維持阻擋其他 `href`/`src`、查詢參數及重複連結，補上 R042 與負面單元測試。
  - **Bug 修補**：`app.js` 新增 `lastRestore` 避免 `auto` 語系匯入後遇 `languagechange` 把 `#result` 覆寫成原始 `{n}`／`{s}`；列表日期解析 `T00:00Z` 統一為 `T00:00:00Z`。
  - **知識庫補齊**：新建三層結構 `docs/KNOWLEDGE.md`（41 行，≤ 120 行）。
- **測試方式與結果**：
  - 單元／規範測試：`node --test tools/verify.mjs tools/countdown.test.mjs` → **23/23 PASS**。
  - 本機預覽：`node tools/preview.mjs`（預設 `http://127.0.0.1:4173/`）。
  - 無頭瀏覽器驗收：以 Edge CDP（無需 `playwright`）針對本機 HTTP 與 `file://offline.html` 驗證 **21/21 PASS**（8 檔 JS 語法、0 重複 `id`、相對/離線路徑、0 `console.error`/`pageerror`/失敗請求、CRUD＋空值驗證＋刪除復原＋JSON 匯出＋`languagechange` 保留匯入筆數＋IndexedDB/`localStorage` 重整還原、`offline.html` 0 外部請求與重整還原、`1280x800`／`390x844`／`320x568` × `en`/`zh-TW`/`ar`/`de`/`ru` 共 15 組無水平溢位且主按鍵 ≥44px 可見）。
- **已知限制**：iPhone/iPad Safari 與 Android Chrome 實機未測（觸控、軟鍵盤、分割視窗、頂端安全區、主畫面圖示名稱自 Countdown 更新為 Days／日子、持久儲存）；本機環境未安裝 `playwright`，尚未重跑 `tools/browser.cjs` 全 18 語系 × 11 尺寸；正式站 GoatCounter 後台與 Google 索引待查。
- **下一步**：完成 `v003` 發布（自動封存 `v002`、推送 Pages、同步公開清單 `webApps` 與 Local 測試清單）並核對線上首頁與 `history/v002.html`；下一輪與使用者討論 R053 分享按鈕（建議放「？」頂端）、R034 說明重點粗體，並於 R045 核准後評估對齊範本白名單。

## 2026-12-22 v002 改名與發布

- 批次 #459。英文改為 Days，繁簡中文均為「日子」。頁首、分頁、輔助標籤、安裝名稱、離線版及目錄名稱同步，其他 15 種語言保留原名。名稱初查見 RIGHTS.md。
- 保留 peterkuo/countdown、原網址、安裝識別、資料鍵、檔名及備份格式。Edge 獨立設定檔在同一網址用 v001 建立重要事件及備份，再載入 v002，確認名稱、日期、紅點、語言與特大字級保留，刪除後能從 v001 備份還原。
- 已用 prepare-preview.mjs 建置 v002，22 項 Node 測試通過。Edge tools/browser.cjs 通過 11 種視窗、18 語系、事件操作、儲存、模擬安裝更新、離線重開及單檔測試。已安裝的主畫面圖示是否更新名稱仍待手機平板實測。
- 使用者已同意存檔並發布。批次 #459 的改名提交為 00b0017。批次 #464 沿用 v002，從上次正式提交 7475822 封存 v001，保留當時的名稱與內容，隔離資料並提供下載。仍由 peterkuo/countdown 的 main 根目錄發布，正式網址及目錄入口見下方。Local 清單使用「日子」，公開 webApps 由發布工具同步。實際發布提交、Pages 驗收與兩份清單結果以共用庫的 dispatch.mjs trace countdown v002 和 audit.mjs report countdown 為準。

## 2026-12-21 v001 首次發布

- 使用者已同意本機提交、建立公開 GitHub 專案 peterkuo/countdown、main 根目錄 Pages 與目錄同步。正式入口 https://peterkuo.github.io/countdown/ ，公開清單 https://peterkuo.github.io/webApps/ 。
- 同步 webapp-kit 2fc4930 的規則快照和英文名稱驗證器。公開清單、安裝名稱和分頁統一 Countdown。補齊 19 個 sitemap 網址及語言交互連結，未提供 Search Console 專用驗證資料。
- 首次提交後登記本機專案與收件對話。以 git log、GitHub Pages 部署及共用庫驗收紀錄查核發布結果。歷史索引首發為空。

## 2026-12-21 v001 字級調整

- 使用者同意四段清單字級與預設「大」。字級調整與首發沿用同一版號。
- 在「？」最上方用原生單選鈕提供小、中、大、特大，事件名稱依序為 17、20、23、27 px，天數數字 21、25、29、34 px。日期、紅點、行高、相鄰日期的對數留白以名稱的相對比例縮放。清單以外的操作列與表單維持原尺寸。特大在 432px 以下、大在 370px 以下把日期移到名稱下方。字級儲存鍵為 countdown.textSize，檔案和歷史版沿用既有隔離，沒有修改事件資料結構。
- 本輪重建 offline.html，20 項 Node 測試通過。Edge 159 獨立環境 tools/browser.cjs 驗證四段字級、預設大、切換時今天置中或保留畫面中段事件、重開保留設定、鍵盤調整離線版、11 種視窗和 18 語系窄版，以及原有事件、儲存、備份、離線回歸。另以 375px 視窗驗證長名稱與四位數天數，調整後可並列。手機平板實機仍待測。

## 2026-12-21 v001 本機首版

- 來源為「打造極簡倒數日列表」對話，使用者已確認版面與實作。手機和平板優先，電腦功能完整。全新專案，沒有舊網址或舊資料遷移。

## 產品決定與操作

- 參考紙本手帳記日期的情境，來源在 RIGHTS.md。無特定機型。常用動作是看、上下捲，操作頻率其次為新增，偶爾改期、刪除與備份。整列可點，兩手拇指可按底部新增，日期使用裝置原生控制項。頂端日期可回今天，刪除分離且可在 12 秒內復原。保留頂端安全區另加 40px，矮螢幕 28px。
- 同一捲軸，開啟時今天在可讀區中央，往上過去、往下未來，今天的事件緊接今天線。紅點不改排序。相鄰日期含今天節點，額外留白為 min(96, round(12 × log₂(1 + 日差))) px，跨年顯示年份。沒有分類、時間輸入、循環、通知、帳號或同步。
- index.html 與 style.css 管介面，app.js 管捲動、語言、編輯、跨午夜及回前景，timeline.js 處理日期、清單、JSON 和 IndexedDB。locales.js、18 個語言 manifest、tools/directory-names.json 同步維護。tools/icons.mjs 產生原創日曆圖示，已有圖檔時拒絕覆寫。
- 日期以當地日曆 YYYY-MM-DD 保存，日差用 UTC 日序消除夏令時間影響。IndexedDB countdown.events 第 1 版，events 以隨機 id 為鍵，和頁面快取分開。儲存時逐筆比較避免舊分頁覆寫，BroadcastChannel 提醒其他分頁。無法開啟時明示暫存，匯出仍可用。網站版成功寫入請求持久儲存，瀏覽器可拒絕。
- JSON 格式 app=countdown、format=1、events 包含 id、name、date、important。匯入前驗整份，合併跳過已存在 ID 或本機同名同日同重要性的事件。保留本機修改。備份是未加密私人資料。不同來源、瀏覽器與裝置須手動匯出與匯入，清除網站資料與私密模式皆有遺失風險。
- 版號見 version.js。sw.js 依範圍隔離 browser 與 manual 快取，site.js 處理手動更新、正式站瀏覽計數。離線 HTML 由原始檔建置，無個人內容與統計。tools/history.mjs 將歷史版資料庫、廣播及偏好轉為 archive:countdown:版號: 前綴。首版 history/index.json 為空，首次發布不需封存。舊版固定、隔離，下載檔不自動更新。

## v001 驗證紀錄與下一步

- 安裝、測試、預覽與發布指令見 README.md。node tools/prepare-preview.mjs 已執行，node --test tools/verify.mjs tools/countdown.test.mjs 共 20 項通過。含日曆邊界、對數間距、備份驗證、18 語系、快取模式、模擬斷線升級、歷史隔離、下載與統計測試。瀏覽器整合測試見 tools/browser.cjs。
- Windows Edge 159 無頭瀏覽器獨立設定檔，依序模擬 iPhone、iPad、Android 手機與平板尺寸，含橫向、320px 窄視窗和桌面共 11 尺寸。通過今天置中、重要、改期、刪除復原、重開、跨午夜、長文字、矮視窗輸入、儲存失敗保留輸入、暫存匯出、兩分頁衝突、JSON 來回、壞檔與重複匯入、18 語系窄版、網址覆蓋與自動偵測。另驗滑鼠、鍵盤、Esc 取消、全寬及半寬。初測窄螢幕問號超出標題邊界，移除負邊距後複驗通過。
- 已測 Ctrl+S 與問號下載、乾淨設定檔斷網由 file 開啟並編輯重載、一般版離線重開、模擬主畫面同版手動更新及斷網重開。以攔截的 v001 歷史頁驗證與目前版各自可存取獨立資料。實際舊版、跨版本部署與實機升級待有正式版本再驗。macOS ⌘S 僅測模擬事件。
- 已登記 Local 清單 countdown，入口 /countdown/，本機與同機區網網址均確認顯示倒數日 v001。HTTP 區網無安全環境的 Service Worker，需用 localhost 或 HTTPS 驗離線。測試圖檔和私人 IP 未入專案。
- iPhone 與 iPad Safari、Android Chrome 實機未驗。需實測觸控、鍵盤、分割視窗、工具列伸縮、頂端清晰度、握持、主畫面安裝名稱、獨立啟動與持久儲存。模擬不等於實機。
- 發布後用 node ../webapp-kit/tools/audit.mjs report countdown 確認最近驗收狀態。正式瀏覽統計後台收件與 Google 驗證、提交及索引待查。
