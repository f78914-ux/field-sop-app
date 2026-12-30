# FieldSOP 未來升級與客製化指南

本專案在架構設計上已預留未來擴充空間，日後新增災害種類、調整分隊專屬 SOP、修改醫院名單或升級資料欄位，都不會破壞既有已儲存的出勤紀錄。

---

## 1. 修改或新增災害 SOP 檢核項目

所有災害流程皆集中於 [`src/data/sopTemplates.ts`](./src/data/sopTemplates.ts)：

- **修改現有流程**：直接在 `SOP_TEMPLATES.ems`、`hazmat`、`fire`、`trc`、`usar` 內的 `phases` 與 `tasks` 增減項目。
- **新增第 6 種災害類型**：
  1. 在 `src/types/incident.ts` 的 `DisasterType` 聯合型別加入新代號（例如 `'typhoon'`）。
  2. 在 `src/data/sopTemplates.ts` 的 `SOP_TEMPLATES` 補上對應模板，並將新代號加入 `DISASTER_TYPE_LIST`。
  3. 畫面大廳與檢核分頁會自動讀取並呈現，無須改動 UI 程式碼。

## 2. 客製化常用急救責任醫院清單

編輯 [`src/data/sopTemplates.ts`](./src/data/sopTemplates.ts) 中的 `COMMON_HOSPITALS` 陣列，即可將轄區內最常後送的醫院排在最前面，方便戴手套時一鍵點選。

## 3. 資料結構升級（不遺失舊歷史紀錄）

- 每筆出勤案件都帶有 `schemaVersion`（定義於 `src/types/incident.ts`）。
- 若未來要新增欄位（例如「天氣風向」、「分隊指揮官簽名」）：
  1. 遞增 `CURRENT_SCHEMA_VERSION`。
  2. 在 `src/services/db.ts` 的 `migrateIncident()` 為舊資料補上預設值。
  3. 若需新增 IndexedDB 資料表或索引，遞增 `DB_VERSION` 並在 `onupgradeneeded` 中處理升級即可。

## 4. 發布新版到手機（自動無縫更新）

本專案已整合 GitHub Actions（`.github/workflows/deploy.yml`）與 `vite-plugin-pwa`（`registerType: 'autoUpdate'`）：

1. 修改程式碼並於本機執行 `npm run test` 與 `npm run build` 確認無誤。
2. 執行 `git add . && git commit -m "升級說明" && git push origin main`。
3. GitHub Actions 會自動測試並重新部署至 GitHub Pages（約 1 分鐘完成）。
4. 手機下次在有網路狀態下開啟 FieldSOP 時，Service Worker 會在背景自動下載新版資源，無需重新安裝！

## 5. 未來進階升級路線建議

- **多人團隊即時同步**：若日後需要指揮官與救護組跨手機同步，可串接 Firebase Firestore / Supabase，將 `src/services/db.ts` 加上雲端同步層即可保留原本離線優先體驗。
- **語音輸入備註**：可在傷患狀況與 Hot Wash 欄位整合瀏覽器 Web Speech API 或直接利用手機鍵盤語音聽寫。
- **自訂分隊 SOP 編輯器**：可新增一個 IndexedDB store 儲存使用者於 App 內自行編輯的模板覆寫檔，與內建 `SOP_TEMPLATES` 合併載入。
