// Terms, Privacy and Refund. Final text after Lman's decisions (2026-12-21).
// Facts about the site come from the code; facts about Polar and Cloudflare come from docs/legal-sources.md.
import type { Locale } from '../config/site';
import { exact } from '../lib/locale-text';
import { coffeeView, usd } from './coffee';

export type LegalSlug = 'terms' | 'privacy' | 'refund';
export const LEGAL_SLUGS: LegalSlug[] = ['terms', 'privacy', 'refund'];
/** Human-authored. These pages never enter the machine-translation pipeline. */
export const LEGAL_MACHINE_TRANSLATION = false;

export function requireLegalLocale(l: Locale): 'en' | 'zh-tw' {
  if (l === 'en' || l === 'zh-tw') return l;
  throw new Error(`legal/${l} is human-authored and is not in the machine-translation pipeline`);
}
/** The single "Last updated" date for all three pages. Change it in the same commit as any text change. */
export const LEGAL_UPDATED = '2026-12-21';
const MAIL = 'hello@harborclaw.ai';
const BUYER_TERMS = 'https://polar.sh/legal/checkout-buyer-terms';

const updated = (l: Locale) => `*${exact({ en: 'Last updated', 'zh-tw': '最後更新' }, requireLegalLocale(l), 'legal updated')}: ${LEGAL_UPDATED}*\n\n`;

function plans(l: Locale): string {
  const loc = requireLegalLocale(l);
  const v = coffeeView(loc);
  const head = exact({
    en: '| Plan | Monthly | Annual (10-cup Coffee Pass, 12 months) | What you get |\n| - | - | - | - |',
    'zh-tw': '| 方案 | 每月 | 年繳（10 杯咖啡卡，12 個月） | 內容 |\n| - | - | - | - |',
  }, loc, 'legal plan table');
  const rows = v.tiers.map((t) => `| ${t.name} | ${usd(t.data.price_monthly)}${v.t('perMo')} | ${usd(t.data.price_annual)}${v.t('perYear')} | ${t.features.join(' ')} |`);
  return [head, ...rows].join('\n');
}

function terms(l: Locale): string {
  if (requireLegalLocale(l) === 'zh-tw') return `${updated(l)}## 誰在賣

Harborclaw（harborclaw.ai）是朱宜振（Lman Chu）個人經營的獨立數位出版與軟體模板事業，登記為獨資（sole proprietor），營業地在台灣。它與 IrisGo 無關，是分開的事業。

付款走 Polar，Polar 是這些交易的 Merchant of Record（交易商）。意思是：你向 Polar 購買，Polar 負責收款、銷售稅與 VAT、開收據。購買時你也同意 [Polar 的買家條款](${BUYER_TERMS})。你在這些條款下取得的使用授權，由我（賣方）依本頁條款授予。

聯絡：${MAIL}

## 賣什麼

三個月繳方案，和三個年繳「10 杯咖啡卡」（付 10 個月，用滿 12 個月）：

${plans(l)}

年繳的 10 杯咖啡卡每年自動續約。你可以隨時在 Polar 客戶入口取消，取消後就不會再續約下一年。

## 怎麼取得內容

- **GitHub repo 讀取權**（三個方案都有）：私有 repo harborclaw/harborclaw-pro，透過 Polar 的 GitHub repository access 權益發送邀請。你需要自己的 GitHub 帳號。付款後，在 Polar 的結帳確認頁或客戶入口連結你的 GitHub 帳號並按「Request my invite」，再到 GitHub 接受邀請。方案結束時，存取權會被移除。
- **License Key**（Pour Over）：由 Polar 發放，在客戶入口查看。
- **檔案**（Americano 的每月成本報告 PDF 與 Markdown、Pour Over 的 Workflow JSON）：以 Polar 的檔案下載（File Downloads）權益提供。購買後到 Polar 客戶入口下載。細節以購買當下方案頁為準。

我們承諾上表列出的項目，不承諾其他功能或特定的更新內容。

## 使用授權

- **Drip 與 Americano：個人授權，限一人使用。** 這個人可以在自己的任意數量裝置上使用。不可與他人共用、轉給他人、分享帳號或 key、再散布 repo 內容或報告，也不可轉售。
- **Pour Over：一個組織或團隊。** 透過 License Key 授權一個組織或團隊在工作中使用，最多 5 人、最多 5 個 License Key 啟用。仍不可把內容本身轉售或公開散布。
- 內容的著作權屬於我。你取得的是使用授權，不是所有權。

## 授權補充

- **Pour Over 的 repo 邀請與團隊使用。** GitHub repo 邀請只發給 1 個帳號，也就是買家的帳號，與 Polar 一次邀請一個帳號的做法一致。買家團隊最多 5 人可以使用下載的檔案。
- **Drip 與 Americano 僅限個人、非商業使用。** 商業使用或團隊使用（最多 5 人）需要 Pour Over。
- **訂閱或卡片結束後。** 你保有用這些內容做出的成果。已下載的檔案你可以繼續修改，但不可再散布。已下載的副本維持取得當時的原授權。
- **Americano 的新高管崗位卡搶先看。** 以 Polar 的檔案下載（File Downloads）權益提供，方式與每月成本報告相同。

## 公開資料與網站內容

- 雷達上的公開價格與方案資料，以 **CC BY 4.0** 授權，需標示「Harborclaw (harborclaw.ai)」。每筆資料都附來源連結與驗證日。
- 網站其他內容（文章、圖像、公開的角色卡、觀點卡片）：**保留所有權利**（All rights reserved）。未經書面同意，不可複製、轉載或再散布。引用時請標明出處並附連結。
- /data/v1/ 底下的資料維持 **CC BY 4.0**。

## 資料與內容的性質

- 價格資料依現狀提供，不附任何保證。它可能有誤或已過期。以供應商自己的頁面為準；每筆資料都附來源與驗證日，方便你自行核對。
- 這些資料與計算機的估算不是財務、稅務或法律建議。計算機只比價格，不比用量上限。
- 角色卡與模板是工作流程範例，不是專業建議。你的情況請諮詢合格的專業人士。

## 付款、續約與取消

付款、稅金與收據由 Polar 處理。月繳方案會自動續約直到你取消；年繳卡每年自動續約。取消在 Polar 客戶入口進行（訂單信件裡有連結）。取消會停止下一次續約，已付的期間照常使用到結束，之後不再扣款。已過的期間不退款，退款規則見[退款政策](/zh-tw/refund/)。

## 使用規則

不得分享或轉賣你的存取權或 key，不得把付費內容貼到公開地方。違反時，我可以透過 Polar 移除存取權。

## 責任限制

在法律允許的範圍內，我對因使用本服務造成的間接損失不負責；直接損失的責任上限是你過去 12 個月內為該方案所付的金額，包含 Polar 以 merchant of record 身分代收的金額。法律不允許排除的消費者權利不受影響。

## 準據法與管轄

本條款以中華民國（台灣）法律為準據法。因本條款或你的購買所生之爭議，以台灣台北地方法院為第一審管轄法院。適用於你的強制性消費者保護法規不受影響。

## 修改

條款有實質變更時，我會在本站公布，並在變更生效前至少 14 天張貼；頁首的「最後更新」日期會一併更新。我不承諾以電子郵件另行通知。

## 聯絡

${MAIL}
`;
  return `${updated(l)}## Who sells this

Harborclaw (harborclaw.ai) is an independent digital publishing and software-template business run by Lman Chu as a sole proprietor in Taiwan. It is separate from IrisGo.

Payments go through Polar, which is the Merchant of Record for these sales. That means you buy from Polar, and Polar handles payment, sales tax and VAT, and receipts. When you buy, you also accept [Polar's buyer terms](${BUYER_TERMS}). Your licence to use what you buy comes from me, the seller, under the terms on this page.

Contact: ${MAIL}

## What is sold

Three monthly plans and three annual plans (the 10-cup Coffee Pass: pay for 10 months, use it for 12):

${plans(l)}

The annual 10-cup Coffee Pass renews every year. You can cancel any time in the Polar customer portal, and cancelling stops the next renewal.

## How you get it

- **GitHub repo read access** (all three plans): the private repo harborclaw/harborclaw-pro, with the invitation sent through Polar's GitHub repository access benefit. You need your own GitHub account. After you pay, connect it on the Polar checkout confirmation page or in the customer portal, click "Request my invite", then accept the invitation on GitHub. When your plan ends, the access is removed.
- **License key** (Pour Over): issued by Polar and shown in the customer portal.
- **Files** (the Americano monthly cost report in PDF and Markdown, and the Pour Over Workflow JSON): provided as Polar File Downloads benefits. After purchase, download them from the Polar customer portal. The plan page at the time of purchase is the reference.

We promise the items listed in the table. We do not promise other features or any particular content in future updates.

## Licence

- **Drip and Americano: personal licence for one person.** That person may use it on any number of their own devices. No sharing: you may not share the access or key, redistribute the repo contents or reports, or resell them.
- **Pour Over: one organization or team.** The licence key lets one organization or team use the content in its work, for up to 5 people and up to 5 licence key activations. You still may not resell or publicly redistribute the content itself.
- The content stays mine. You get a licence to use it, not ownership.

## Licence details

- **Pour Over repo invite and team use.** The GitHub repo invite goes to 1 account, the buyer's. This matches Polar's one-account invite. Up to 5 people on the buyer's team may use the downloaded files.
- **Drip and Americano are for personal, non-commercial use only.** Commercial use, or use by a team (up to 5 people), needs Pour Over.
- **After a subscription or pass ends.** You keep the outputs you made with the content. You may keep modifying the files you already have, but you may not redistribute them. Copies you already downloaded keep their original licence.
- **Americano early access to new exec role cards.** It is delivered through a Polar File Downloads benefit, the same way as the monthly cost report.

## Public data and site content

- The public price and plan data on the radar is licensed **CC BY 4.0**. Credit it as "Harborclaw (harborclaw.ai)". Each record links to its source and shows its verification date.
- All other site content (articles, images, public role cards, notes cards) is **All rights reserved**. Do not copy, republish or redistribute it without written permission. If you quote it, name the source and link back.
- Data under /data/v1/ stays **CC BY 4.0**.

## What the data and tools are

- Price data is provided as is, with no warranty. It can be wrong or out of date. The vendor's own page is the authority; each record shows its source and verification date so you can check.
- The data and the calculator's estimates are not financial, tax or legal advice. The calculator compares prices only. It ignores usage limits.
- Role cards and templates are workflow examples, not professional advice. Ask a qualified professional about your own situation.

## Payment, renewal and cancelling

Polar handles payment, tax and receipts. Monthly plans renew automatically until you cancel, and the annual Coffee Pass renews every year. You cancel in the Polar customer portal (the link is in your order emails). Cancelling stops the next renewal; you keep access to the end of the period you already paid for, and you are not charged again. Elapsed periods are not refunded; see the [Refund policy](/en/refund/).

## Rules of use

Do not share or resell your access or key, and do not post paid content in public. If you do, I can have your access removed through Polar.

## Liability

As far as the law allows, I am not liable for indirect loss from using this service, and my liability for direct loss is capped at the amount paid for the plan in the previous 12 months, including amounts collected by Polar as merchant of record. Consumer rights that the law does not let anyone exclude are not affected.

## Governing law and courts

These terms are governed by the law of the Republic of China (Taiwan). The Taipei District Court in Taiwan is the court of first instance for disputes about these terms or your purchase. Mandatory consumer-protection law that applies to you is not affected.

## Changes

Material changes to these terms are posted on this site at least 14 days before they take effect, and the "Last updated" date at the top is updated. I do not promise a separate email notice.

## Contact

${MAIL}
`;
}

function privacy(l: Locale): string {
  if (requireLegalLocale(l) === 'zh-tw') return `${updated(l)}## 誰負責你的資料

朱宜振（Lman Chu，獨資，台灣）負責本站與銷售流程中由我取得的資料。付款資料由 Polar（Merchant of Record）以它自己的身分處理，見 [Polar 隱私權政策](https://polar.sh/legal/privacy-policy)。聯絡：${MAIL}

## 本站做什麼

- **沒有 cookie**，也沒有使用 localStorage 或 sessionStorage。網站沒有帳號、沒有登入。
- 唯一的第三方腳本是 Cloudflare Web Analytics（見下一節）。沒有廣告、沒有追蹤像素、沒有外部字型。
- 計算機在你的瀏覽器裡計算，輸入的數字不會送出。
- 網站是靜態的，放在 Cloudflare 上。

## 流量統計：Cloudflare Web Analytics

本站使用 Cloudflare Web Analytics，在我的 Cloudflare 帳號（Lman Lab）下運作。以下依 Cloudflare 自己的文件說明，我沒有另外驗證：

- 它是不使用 cookie 的統計。Cloudflare 說明它不使用 cookie 或 localStorage 等用戶端儲存，也不以 IP 位址或 User Agent 辨識個人。
- 它用瀏覽器的 Performance API 收集最少量的資訊，也就是頁面載入的計時指標，用來顯示網站的表現與頁面瀏覽。
- Cloudflare 說明它不會跨客戶的網站追蹤個別使用者，也不收集或使用訪客的個人資料。
- 腳本從 static.cloudflareinsights.com 載入；回報的資料會送到 Cloudflare（cloudflareinsights.com 或本站網域下的 /cdn-cgi/rum）。

來源列在 Cloudflare 文件：[關於](https://developers.cloudflare.com/web-analytics/about/)、[資料來源與收集](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/)。

## 誰會處理你的資料

- **Polar**（Merchant of Record）：結帳、付款、稅金、收據與客戶入口。
- **GitHub**：三個方案（Drip、Americano、Pour Over）都含 repo 存取。你要把 GitHub 帳號連到 Polar（Polar 的 GitHub repository access 權益會把邀請發到你的 GitHub 使用者名稱）並接受邀請。我會處理你的 GitHub 使用者名稱，並在 repo 的協作者名單看到它。方案結束或退款時移除。
- **Cloudflare**：託管本站、Web Analytics，以及 ${MAIL} 的 Email Routing。每次請求時，Cloudflare 必須處理技術資料（IP 位址、請求的網址、瀏覽器類型）才能送出頁面。我只看它提供的彙總數字。
- **Google**：${MAIL} 的信件經 Cloudflare Email Routing 轉到我的 Google Gmail 信箱。

付款時，卡片資料由 Polar 的付款處理商處理，不會經過我的伺服器，我看不到你的卡號。我在 Polar 後台會看到訂單與客戶資料，例如你的 email、帳單國家、買了什麼與金額。

## 寄到 ${MAIL} 的信

信會經 Cloudflare Email Routing 轉到我的 Google Gmail 信箱。我只用它回覆你和處理你的請求。

## 為什麼處理這些資料

- 處理訂單、提供存取權、客服。
- 維持網站運作與安全，以及彙總的流量統計。
- 保存帳務與稅務紀錄。

## 保存多久

- 寄到 ${MAIL} 的信：24 個月。
- 訂單與帳務紀錄：5 年。Polar 另外依它自己的政策保存它的紀錄。
- GitHub 協作者身分：方案結束或退款時移除。
- Cloudflare 與 Google 保存的資料依它們各自的政策。

## 你的權利與請求

你可以要求查閱、更正、取得副本或刪除你的資料。寄信到 ${MAIL} 即可。我沒有指定歐盟 GDPR 第 27 條的代表，歐盟的請求也寄到同一個信箱。必須保存的帳務紀錄在保存期間結束前不能刪除。Polar 持有的資料請向 Polar 提出。

## 國際傳輸

我在台灣。Polar 在美國，Cloudflare、Google 與 GitHub 在全球營運。你的資料因此可能在你所在國以外處理。

## 修改

隱私權政策有變更時，會公布在本站並更新頁首的「最後更新」日期。
`;
  return `${updated(l)}## Who is responsible for your data

Lman Chu (sole proprietor, Taiwan) is responsible for the data that this site and the sales process give me. Payment data is handled by Polar, the Merchant of Record, in its own right: see [Polar's privacy policy](https://polar.sh/legal/privacy-policy). Contact: ${MAIL}

## What the site does

- **No cookies.** The site also does not use localStorage or sessionStorage. There are no accounts and no logins.
- The only third-party script is Cloudflare Web Analytics (next section). No ads, no tracking pixels, no external fonts.
- The calculator runs in your browser. The numbers you type are not sent anywhere.
- The site is static and hosted on Cloudflare.

## Traffic statistics: Cloudflare Web Analytics

The site uses Cloudflare Web Analytics, under the Cloudflare account I run (Lman Lab). What follows is what Cloudflare's own documentation says; I have not verified it independently.

- It is cookieless. Cloudflare states that it does not use client-side state such as cookies or localStorage, and does not fingerprint individuals by IP address or User Agent.
- The script uses the browser's Performance API to collect the minimum amount of information, which is page-load timing metrics, to show how the site performs and how many pages are viewed.
- Cloudflare states that it does not track individual end users across its customers' sites, and that Web Analytics does not collect or use visitors' personal data.
- The script loads from static.cloudflareinsights.com. The data it reports goes to Cloudflare (cloudflareinsights.com, or /cdn-cgi/rum on this site's own domain).

Sources, from Cloudflare's docs: [About](https://developers.cloudflare.com/web-analytics/about/) and [Data origin and collection](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/).

## Who handles your data

- **Polar** (Merchant of Record): checkout, payment, tax, receipts and the customer portal.
- **GitHub:** all three plans (Drip, Americano and Pour Over) include repo access. You connect your GitHub account to Polar (Polar's GitHub repository access benefit sends the invitation to your GitHub username) and accept the invitation. I process your GitHub username, and I see it in the repo's collaborator list. It is removed when your plan ends or is refunded.
- **Cloudflare:** hosts this site, runs Web Analytics, and provides Email Routing for ${MAIL}. For each request, Cloudflare has to process technical data (IP address, the requested URL, browser type) to deliver the page. I only look at the aggregate numbers it shows me.
- **Google:** mail to ${MAIL} is routed by Cloudflare Email Routing to a Google Gmail inbox that I use.

When you pay, card details go to Polar's payment processor and never touch my servers; I cannot see your card number. In my Polar dashboard I see order and customer details, such as your email, billing country, what you bought and the amount.

## Email sent to ${MAIL}

Mail is routed by Cloudflare Email Routing to my Google Gmail inbox. I use it only to answer you and handle your request.

## Why I handle this data

- To process orders, give access and give support.
- To run and secure the site and to see aggregate traffic statistics.
- To keep accounting and tax records.

## How long it is kept

- Email to ${MAIL}: 24 months.
- Order and billing records: 5 years. Polar keeps its own records under its own policy.
- GitHub collaborator access: removed when the plan ends or is refunded.
- Data held by Cloudflare and Google follows their own policies.

## Your rights and requests

You can ask to see, correct, get a copy of, or delete your data. Write to ${MAIL}. No EU representative under Article 27 of the GDPR is appointed; requests from the EU go to the same address. Records that I must keep cannot be deleted before the retention period ends. For data held by Polar, ask Polar.

## International transfers

I am in Taiwan. Polar is in the United States, and Cloudflare, Google and GitHub operate worldwide. Your data may therefore be processed outside your own country.

## Changes

Changes to this policy are posted on this site and the "Last updated" date at the top is updated.
`;
}

function refund(l: Locale): string {
  if (requireLegalLocale(l) === 'zh-tw') return `${updated(l)}## 簡短版

- 任何方案，**首次購買後 14 天內可全額退款**，不需要理由。
- 月繳與年繳卡都可隨時取消，取消會停止下一次續約；已付的期間照常使用到結束。
- 退款由 Polar 處理，退回原付款方式，稅金一併退回。
- 退款後存取權會被移除。

## 怎麼申請

寫信到 ${MAIL}，附上訂單 email 與訂單編號；或在 Polar 客戶入口、訂單信件裡找客服連結。我會透過 Polar 後台處理。我們的目標是 3 個工作天內回覆。

## 14 天退款

- 適用於每個方案的首次購買（月繳的第一期，或年繳的 10 杯咖啡卡）。
- 退款後，GitHub repo 的協作者身分會被移除，License Key 會被撤銷。

## 續約的扣款

續約扣款在 7 天內、且你還沒使用新一期的內容，可以退該期款項。

## 年繳卡超過 14 天

年繳卡超過首次購買後的 14 天，不再退款，但法律要求退款的情況除外。

## 取消

在 Polar 客戶入口取消。取消會停止下一次續約，已付的期間照常使用到結束，之後不再扣款。已過的期間不退款，法律另有規定或內容無法提供的情況除外。

## 內容無法提供

若你付了款但我無法提供內容（例如 repo 或檔案下載無法使用），你可以依比例退款或更換，由我與 Polar 處理。

## 歐盟買家：撤銷權

歐盟的消費者在線上購買後，一般有 14 天的撤銷權，不需理由。上面的 14 天全額退款讓你有同樣的權利：14 天內不需任何理由就能退款，也不需要你放棄任何權利。要退款時，寄信到 ${MAIL} 說明你要撤銷訂單即可。

其他地區的消費者保護法所賦予的權利，不受本政策限制。

## Polar 自己的退款

Polar 是賣方，依它自己的條款，在懷疑訂單有誤或詐欺、或為避免拒付時，可以自行取消訂單並退款；這種情況下存取權會結束。你的拒付（chargeback）權利不受影響，但請先聯絡我們，通常更快。

## 聯絡

${MAIL}
`;
  return `${updated(l)}## The short version

- On any plan, you can get a **full refund within 14 days of your first purchase**, no reason needed.
- Monthly plans and the annual Coffee Pass can be cancelled any time. Cancelling stops the next renewal, and you keep access to the end of the period you paid for.
- Refunds are processed by Polar, go back to the original payment method, and include the tax.
- After a refund, access is removed.

## How to ask

Write to ${MAIL} with the order email and order number, or use the support link in your Polar order emails or the customer portal. I process it in the Polar dashboard. We aim to reply within 3 business days.

## The 14-day refund

- It applies to the first purchase of each plan (the first month of a monthly plan, or the annual 10-cup Coffee Pass).
- After a refund, you are removed as a collaborator on the GitHub repo and the licence key is revoked.

## Renewal charges

A renewal charge can be refunded within 7 days of the charge if you have not used the new period's content.

## Annual pass after 14 days

The annual pass is not refundable after the 14 days from the first purchase, except where the law requires it.

## Cancelling

Cancel in the Polar customer portal. Cancelling stops the next renewal, you keep access to the end of the period you paid for, and you are not charged again. Periods already elapsed are not refunded, except where the law requires it or the content was not provided.

## If we cannot deliver

If you paid and I cannot provide the content (for example the repo or a file download is unavailable), you can get a pro-rata refund or a replacement, handled by me and Polar.

## EU buyers: right of withdrawal

Consumers in the EU who buy online generally have 14 days to withdraw without giving a reason. The 14-day full refund above gives you the same right: you can get your money back within 14 days with no reason, and you do not give up any right to get it. To withdraw, email ${MAIL} saying you withdraw from the order.

Rights that consumer protection laws elsewhere give you are not limited by this policy.

## Refunds issued by Polar

Polar is the seller of record. Under its own terms it can cancel an order and refund it when it suspects an error or fraud, or to prevent a chargeback; access ends in that case. Your right to a chargeback is not affected, but contacting us first is usually faster.

## Contact

${MAIL}
`;
}

export function legalBody(slug: LegalSlug, l: Locale): string {
  requireLegalLocale(l);
  return { terms, privacy, refund }[slug](l);
}
const LEGAL_TITLES: Record<LegalSlug, { en: string; 'zh-tw': string }> = {
  terms: { en: 'Terms', 'zh-tw': '服務條款' },
  privacy: { en: 'Privacy', 'zh-tw': '隱私權政策' },
  refund: { en: 'Refund', 'zh-tw': '退款政策' },
};
export const legalTitle = (slug: LegalSlug, l: Locale): string => exact(LEGAL_TITLES[slug], requireLegalLocale(l), `legal title ${slug}`);
