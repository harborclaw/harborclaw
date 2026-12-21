> Superseded: the final design is now the real page (`src/components/Coffee.astro`, styles in `src/styles/`). Prices are locked in `data/coffee.json` (Drip US$3 / Pass US$30, Americano US$5 / US$50, Pour Over US$10 / US$100); the "proposed / 暫定" wording below describes the earlier mockups only.

# harborclaw.ai 咖啡頁 · 3 個方向 mockup

靜態 HTML，無 JS、無外部網路。選杯（radio + `:has(:checked)`）、語言切換（EN / 中文）、月繳／年繳皆為純 CSS。年繳切換成「10 杯咖啡卡 · 12 個月」：每杯顯示 10 個印章＋2 個虛線「送 2 杯」，價格 US$50 / 120 / 290 /年，標示 proposed／暫定（Lman 尚未確認）。
文案集中在 `copy.mjs`（Orpheus 最終版：tiers / note / roaster；其餘 UI 字串為暫代）。改完文案執行 `node build.mjs` 重新產生 a/b/c。`shoot.mjs` 產生 `shots/`。

## A — Café menu board（`a/index.html`）
- 想法：牛皮紙底＋黑板菜單，serif 標題、粉筆手繪感杯子（SVG feTurbulence），價格用點線引導，像咖啡店菜單。
- 適合：想要溫暖、親切、個人品牌感的調性。
- 風險：偏「餐飲」，與技術／成本量測的專業感有落差；黑板大面積深色在小螢幕偏重。

## B — Specialty roaster lab（`b/index.html`）
- 想法：淺底、細線、mono 標籤，烘焙曲線圖對應 Drip→Specialty，三欄像規格表。
- 適合：要強調「精準、可量測」、面向團隊／企業買家。
- 風險：最冷靜、最不好玩；杯子靠細線表現，視覺記憶點最弱。

## C — Night shift radar（`c/index.html`）
- 想法：深色、monospace、緩慢雷達掃描＋scanline，琥珀色咖啡光暈，呼應站上的 price-radar 識別；含 demo 的「radar 連續運轉天數」（17 days，標示 demo）。
- 適合：最貼近站台既有身分，開發者／AI 工具使用者。
- 風險：與一般「咖啡」聯想距離最遠；動態裝飾較多，需維持低調；深焙色在暗底對比靠外框補。

## 其他說明
- 字型：全為系統字型 stack，無 vendored 字型。授權清單：無第三方資源（無 CDN、無函式庫）。
- A 的「128 cups」、C 的「17 days」是 demo 假值，頁面上已標 demo。
- 禁用字（donate / tip / support me / 贊助 等）與 sponsor 已 grep 確認不在頁面與文案中。
- `prefers-reduced-motion: reduce`：無任何動畫，已驗證 0 個 running animations；選取杯保留靜態蒸氣與滿杯。
- CTA 為 placeholder `#checkout-drip|americano|specialty`；Roaster 無結帳、僅 mailto 連結。

## final/（選定版：B 為底，A 的手繪杯）
- `final/index.html`，文案 `final/copy.mjs`，重建 `node build.mjs`，截圖與 axe 檢查 `node shoot.mjs`（需 PW_CORE、PW_EXE、AXE_JS 環境變數）。
- 第三個杯型改名 Pour Over（zh-tw：手沖 Pour Over），id/href 為 `pourover` / `#checkout-pourover`。
- CSS tokens 在 `:root`（color / type / space / shape），可直接搬成全站 design system。
- CTA：卡片只負責選杯，底部 sticky bar 是唯一結帳按鈕。
- 年繳：10 個咖啡杯＋2 個禮物杯（白底、accent 描邊與蝴蝶結，標示「2 on the house／贈 2 杯」），價格 US$50/120/290 標 proposed／暫定。
- 授權：axe-core 4.14.1（MPL-2.0），只在 repo 外的 /tmp 安裝並於測試時注入，未 vendor 進 repo。
