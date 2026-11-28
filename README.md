# 星軌攻略中樞 · Tactics Codex（桌面應用程式 ＋ 離線 PWA）

整合 **《星之拯救者（Star Savior）》**、**《雷索納斯（台服）》** 與 **《第七史詩（Epic Seven）》** 的多遊戲策略攻略、底層傷害／循環計算器、**556 名全角色（100% 覆蓋三款遊戲已持有與未持有全圖鑑）**、Fribbels 風格 JSON 批量匯入與帳號資產管理應用程式。

---

## 核心特色

1. **三遊戲各自獨立架構 ＋ PvE／PvP 嚴格分流**
   - 《星之拯救者》：官方 NOA 傷害與加法稀釋計算器、星穹 S8 12 人零重複配隊、聖鎧策略戰 PvP 獨立體系。
   - 《雷索納斯（台服）》：費用／大招縮冷卻循環與乘區計算器、台服自動戰鬥三層控制架構、S1 12 SSR 自選決策樹。
   - 《第七史詩》：1.871 官方拆包傷害公式、±5% 亂速檢定、15% 絕對抵抗、裝備 GS/ES 評分、PvE（異界／討伐／龜裂）與 PvP（RTA／團戰）分流。
2. **全 556 名角色 100% 全圖鑑收錄（含所有非主流／未持有／轉職／聯動角）**
   - 星之拯救者 **59 名全實裝角色**（27 已持有 ＋ 32 未持有，100% 覆蓋 NamuWiki 2026/11 全六職業表）
   - 雷索納斯 **104 名全乘員**（29 已持有 ＋ 75 未持有，100% 覆蓋 BWiki 全 SSR／SR／R／N 乘員）
   - 第七史詩 **393 位全英雄**（23 深度核心手冊置頂 ＋ 370 全 5★／4★／3★／月光／轉職英雄，含官方繁中譯名與 Fribbels T1 Lv.60 6★ 覺醒白值與技能倍率）
   - 內建「全圖鑑／已持有／未持有」與屬性篩選，抽到未持有角色可一鍵 **「＋ 抽到了！加入我的角色庫」**。
3. **依各遊戲維護週期定期更新與新角色收錄**
   - 排程檢查與遠端 T1/L2 探測：`npm run check:updates -- --sync-new`
   - 自動化 GitHub Actions 每週二／四定期排程：`.github/workflows/scheduled-guide-update.yml`
   - 應用程式內「版本更新排程 → 新版本角色收錄工作台」支援單筆建檔與批次 JSON 補丁即時入庫。
4. **Fribbels 風格角色與裝備 JSON 批量匯入／匯出**
   - 原生支援《第七史詩》Fribbels Optimizer `autosave.json`（`{ heroes, items }` 自動英翻中＋計算預估 ES）。
   - 提供《星之拯救者》（`units`）與《雷索納斯》（`crew`）標準交換 JSON 與範本（`templates/*.json`），支援增量合併／完整覆蓋。
5. **獨立 Electron 桌面程式 ＋ OWASP 資安強化**
   - 桌面核心（`desktop/main.cjs` + `desktop/preload.cjs`）啟用 `contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`、`webSecurity: true`、強制 CSP 回應標頭與 HTTPS 白名單外連保護。
   - 內建繁體中文原生選單（`Ctrl+S` 本機安全備份、`Ctrl+O` 安全還原、`Ctrl+U` 版本更新中心）。

---

## 快速指令

```bash
# 安裝依賴
npm install

# 1. 以獨立桌面程式啟動（Electron）
npm run desktop:dev

# 2. 打包跨平台桌面程式（Windows .exe / macOS .dmg / Linux .AppImage）
npm run desktop:dist

# 僅打包免安裝目錄（已於 Linux 實測產出 release/linux-unpacked）
npm run desktop:pack

# 3. 以網頁開發模式啟動 / 建置單檔離線版
npm run dev
npm run build:singlefile

# 4. 定期版本維護與新角色檢查
npm run check:updates -- --sync-new

# 5. 品質與 OWASP 資安檢測（0 警告、21/21 測試、0 資安風險、0 npm 漏洞）
npm run lint
npm test
npm run security:audit
```
