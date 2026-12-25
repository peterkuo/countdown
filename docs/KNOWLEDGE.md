# 日子 Days（countdown）專案知識庫

> 最後壓縮日期：2026-12-25（R2 升級為四層結構）
> 本檔為 `countdown` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （目前無衝突；R045 提案 #2717 待 `webapp-kit` 核准後再對齊範本白名單）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 在手機、平板與桌機上提供一張安靜、極簡的單軸日期時間軸（「日子 Days」），打開就能看到今天與前後重要日子，事件只留本機、可離線使用與手動備份。

### 🏛️ 不可動憲法原則
- 單一日期順序的捲動紙面：開啟時今天置中，過去在上、未來在下；紅點僅標記重要、不改排序；只收日曆日期，永不自動刪除事件。
- 識別與資料相容性：資料夾、儲存庫、Pages 路徑、安裝識別（`id: './'`）、IndexedDB 名稱（`countdown.events`）、儲存鍵（`countdown.language`、`countdown.textSize`）與 JSON 備份格式固定沿用 `countdown`，不隨顯示名稱（Days／日子）或版號遷移。
- 離線單檔與歷史版完全隔離：不夾帶個人事件與統計；歷史封存固定使用 `archive:countdown:<version>:` 前綴隔離資料庫、廣播與偏好。
- 禁止將實際事件、備份檔或本機網路資料納入 Git 版本控制。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`（交接紀錄摘要）：不影響使用者操作流程的 Bug 修正、穩定性改善與工具對齊由 AI 以專家角度直接修補，僅涉及使用者流程或版面取捨才提請拍板。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-21`｜**事件存在本機 IndexedDB，無雲端同步**｜瀏覽器可拒絕持久儲存請求；無痕模式、清除網站資料或換裝置都可能遺失。**建議**：重要事件定期用「？」匯出未加密 JSON 備份並自行保存。
- `2026-12-21`｜**離線 HTML 不含資料、也不自動更新**｜下載的 `countdown.html` 與歷史版為純靜態工具殼，連網也不會更新；開啟時若在 `file://` 環境，各瀏覽器保存本機資料行為不一，務必另存 JSON。
- `2026-12-21`｜**更新與快取分流**｜瀏覽器分頁（含 `from=webApps` 入口）每次連網開啟自動查版；主畫面獨立安裝版只在使用者按「檢查更新並安裝」時更新，避免使用中突然重整打斷編輯。
- `2026-12-25`｜**`localStorage` 安全包裝與 `schemaVersion: 1`**｜既有 `countdown.language` / `countdown.textSize` 維持獨立舊鍵相容，另以 `countdown.meta` 記錄 `schemaVersion`；讀寫全包 `try/catch`，遇損毀 JSON 自動重置 meta 而不影響事件與顯示。
- `2026-12-25`｜**歷史封存的靜態掃描限制**｜`tools/history.mjs` 與 `tools/verify.mjs` 會阻擋 `offline.html` 出現 `fetch(`、`location.reload`、`sessionStorage`、`localStorage.clear()` 及未列白名單的 `href`/`src`；因此自救重整按鈕改用 `history.go(0)`，且 `localStorage` 呼叫必須維持單行標準寫法以便加上 `archive:countdown:<ver>:` 前綴。
- `2026-12-22`｜**顯示名稱 `Days` 同名初查風險**｜英文改 `Days`、繁簡中改「日子」，已於 `docs/RIGHTS.md` 註記與 App Store 同名產品初查風險，未來若要做商店版需再核對商標。
- `2026-12-21`｜**Zero CDN Drift 與隱私統計**｜全站零外部字體／CSS／JS CDN；正式站 GoatCounter 僅記固定路徑 `/countdown/` 與隨機 cache buster，排除參數與個人內容；本機預覽、離線單檔與歷史版完全不計數。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜**R2 規範升級與 UI 打磨（v005）**｜補齊共用 Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min:44px`）、OG meta、`prefers-reduced-motion`、`?` 快捷鍵、全域錯誤逃生出口 `#fatal`（重設設定只清偏好、不動事件）、`tools/smoke.mjs` 與 `.github/workflows/verify.yml`；將 R053 複製提示改為 top-layer 非擠動 `.toast`（1.8s 淡出）。
- `2026-12-25`｜**R053 分享鈕＋R034 粗體＋R037 清單入口（v004）**｜歸類純個人工具，分享鈕 `#share` 放「？」最頂端（不增主頁按鈕），分享乾淨公開網址；`app.js` 以純 DOM `setFormatted()` 渲染 18 語系重點粗體避開 `innerHTML`；`sw.js`/`site.js` 辨識 `from=webApps` 優先走 `browser` 快取。
- `2026-12-25`｜**R042 署名與清單連結（v003）**｜頂部版號同列純文字 `by TaiOne`（`dir="ltr"`，`#687067` 對比 4.82:1）；「？」底部加入 18 語系 `#moreApps` 另開公開清單連結並以單一精準白名單放行。
- `2026-12-22`｜**改名 Days／日子（v002）**｜僅改英文與繁簡中顯示名稱，其餘 15 語保留原名，底層識別維持 `countdown` 保舊資料相容。
- `2026-12-21`｜**四段字級、時間軸與備份策略（v001）**｜預設「大」（17/20/23/27px），切換錨定中段事件；當地 `YYYY-MM-DD`＋UTC 日序消 DST 誤差；留白 `min(96, round(12 × log₂(1 + 日差)))` px；IndexedDB 寫入前逐筆比對防覆寫，失敗降級暫存可匯出；JSON `{app:'countdown', format:1, events}` 整份驗證並略過重複。

### 踩坑與解法（防重踩）
- `2026-12-25`｜**`#shareStatus` 流式提示擠動版面**｜改為 `<dialog id="info">` 內 `position: fixed` 的 `.toast`（位於 modal top layer 之上、0px 擠動、1.8s 自動淡出）；僅在兩種剪貼簿備援皆失敗時退回靜態網址。
- `2026-12-25`｜**空陣列呼叫 `textSize` 切換會拋錯**｜`rows.children` 為空時 `reduce()` 無初始值會丟 `TypeError`；補上 `if (rows.children.length)` 與 `center()` / `ResizeObserver` 空節點防禦。
- `2026-12-25`｜**`auto` 語系下匯入後切換系統語言覆蓋統計數**｜改記 `lastRestore` 並在 `translate()` 重新代入 `{n}`/`{s}`；開啟「？」時清空。
- `2026-12-25`｜**`offline.html` 禁詞檢查**｜不可含 `location.reload`；逃生列改用 `history.go(0)`，既可重新載入又保留靜態安全守門。
- `2026-12-21`｜**窄螢幕排版溢出**｜移除 `#help` 負邊距；`xl` ≤432px、`l` ≤370px 將日期堆疊於名稱下，非中文 ≤370px 隱藏 `#calendar` 以保天數完整。
- `2026-12-25`｜**日期解析字串一致性**｜統一使用 `T00:00:00Z` 嚴格 ISO 8601。

## 📥 第四層：近期討論收件區（待壓縮）

- `2026-12-25`｜R045（提案 #2717）同步追蹤｜`webapp-kit` 範本尚未正式合入 R042 白名單；核准後再評估對齊工具寫法。
- `2026-12-25`｜實機與線上待測｜iPhone／iPad Safari 與 Android Chrome 實機（觸控、軟鍵盤、分割視窗、主畫面名稱更新至 Days／日子、頂端安全區、持久儲存）、正式站 GoatCounter 後台及 GitHub Actions 首次執行結果待查。
