// First drafts of Terms, Privacy and Refund for Lman to review. Every open choice is marked "[Lman to decide]" and listed in the PR description.
// Facts about the site come from the code (no cookies, no third-party scripts); facts about Polar and Cloudflare come from docs/legal-sources.md.
import type { Locale } from '../config/site';
import { coffeeView, usd } from './coffee';

export type LegalSlug = 'terms' | 'privacy' | 'refund';
export const LEGAL_SLUGS: LegalSlug[] = ['terms', 'privacy', 'refund'];
const MAIL = 'hello@harborclaw.ai';
const DECIDE = '[Lman to decide]';
const BUYER_TERMS = 'https://polar.sh/legal/checkout-buyer-terms';

export const DRAFT_BANNER = {
  en: '**Draft for review.** This page is a first draft that has not been approved yet. Text marked [Lman to decide] is an open choice.',
  'zh-tw': '**草稿，待審閱。** 本頁是尚未核可的初稿。標示 [Lman to decide] 的地方是尚未決定的選項。',
};
const banner = (l: Locale) => `> ${DRAFT_BANNER[l === 'zh-tw' ? 'zh-tw' : 'en']}\n\n`;

function plans(l: Locale): string {
  const v = coffeeView(l);
  const zh = l === 'zh-tw';
  const head = zh
    ? '| 方案 | 每月 | 年繳（10 杯咖啡卡，12 個月） | 內容 |\n| - | - | - | - |'
    : '| Plan | Monthly | Annual (10-cup Coffee Pass, 12 months) | What you get |\n| - | - | - | - |';
  const rows = v.tiers.map((t) => `| ${t.name} | ${usd(t.data.price_monthly)}${v.t('perMo')} | ${usd(t.data.price_annual)}${v.t('perYear')} | ${t.features.join(' ')} |`);
  return [head, ...rows].join('\n');
}

function terms(l: Locale): string {
  if (l === 'zh-tw') return `${banner(l)}## 誰在賣

Harborclaw（harborclaw.ai）是朱宜振（Lman Chu）個人經營的獨立數位出版與軟體模板事業，登記為獨資（sole proprietor），營業地在台灣。它與 IrisGo 無關，是分開的事業。

付款走 Polar，Polar 是這些交易的 Merchant of Record（交易商）。意思是：你向 Polar 購買，Polar 負責收款、銷售稅與 VAT、開收據。購買時你也同意 [Polar 的買家條款](${BUYER_TERMS})。你在這些條款下取得的使用授權，由我（賣方）依本頁條款授予。

聯絡：${MAIL}

## 賣什麼

三個月繳方案，和三個年繳「10 杯咖啡卡」（付 10 個月，用滿 12 個月）：

${plans(l)}

年繳卡是否每年自動續約：${DECIDE}（預設寫法：到期前自動續約，可隨時在 Polar 客戶入口取消。）

## 怎麼取得內容

- **GitHub repo 讀取權**：你需要自己的 GitHub 帳號。付款後，在 Polar 的結帳確認頁或客戶入口連結你的 GitHub 帳號並按「Request my invite」，再到 GitHub 接受邀請。方案結束時，存取權會被移除。
- **License Key**（Pour Over）：由 Polar 發放，在客戶入口查看。
- **PDF 與 Markdown 報告**（Americano 起）：依方案說明提供，細節以購買當下方案頁為準。

我們承諾上表列出的項目，不承諾其他功能或特定的更新內容。

## 使用授權

- **Drip 與 Americano：個人使用。** 供你一個人使用。不可轉給他人、分享帳號或 key、再散布 repo 內容或報告，也不可轉售。可否供同一人的多台裝置使用：${DECIDE}
- **Pour Over：團隊與商用。** 透過 License Key 授權你的團隊在商業工作中使用。可用人數與啟用數上限：${DECIDE}。仍不可把內容本身轉售或公開散布。
- 內容的著作權屬於我。你取得的是使用授權，不是所有權。

## 公開資料與網站內容

- 雷達上的公開價格與方案資料，以 **CC BY 4.0** 授權，需標示「Harborclaw (harborclaw.ai)」。每筆資料都附來源連結與驗證日。
- 網站其他內容（文字、圖像、角色卡的公開部分）的授權：${DECIDE}

## 資料與內容的性質

- 價格資料依現狀提供，不附任何保證。它可能有誤或已過期。以供應商自己的頁面為準；每筆資料都附來源與驗證日，方便你自行核對。
- 這些資料與計算機的估算不是財務、稅務或法律建議。計算機只比價格，不比用量上限。
- 角色卡與模板是工作流程範例，不是專業建議。你的情況請諮詢合格的專業人士。

## 付款、續約與取消

付款、稅金與收據由 Polar 處理。月繳方案會自動續約，直到你取消。取消在 Polar 客戶入口進行（訂單信件裡有連結），取消後在已付的期間結束時生效，之後就不再扣款。已過的期間不退款，退款規則見[退款政策](/zh-tw/refund/)。

## 使用規則

不得分享或轉賣你的存取權或 key，不得把付費內容貼到公開地方。違反時，我可以透過 Polar 移除存取權。

## 責任限制

在法律允許的範圍內，我對因使用本服務造成的間接損失不負責；直接損失的責任上限是你過去 12 個月實際付的金額。上限數字：${DECIDE}。法律不允許排除的消費者權利不受影響。

## 準據法

${DECIDE}

## 修改

條款有實質變更時，會更新本頁並在頁首寫上日期。通知方式：${DECIDE}

## 聯絡

${MAIL}
`;
  return `${banner(l)}## Who sells this

Harborclaw (harborclaw.ai) is an independent digital publishing and software-template business run by Lman Chu as a sole proprietor in Taiwan. It is separate from IrisGo.

Payments go through Polar, which is the Merchant of Record for these sales. That means you buy from Polar, and Polar handles payment, sales tax and VAT, and receipts. When you buy, you also accept [Polar's buyer terms](${BUYER_TERMS}). Your licence to use what you buy comes from me, the seller, under the terms on this page.

Contact: ${MAIL}

## What is sold

Three monthly plans and three annual plans (the 10-cup Coffee Pass: pay for 10 months, use it for 12):

${plans(l)}

Whether the annual pass renews automatically each year: ${DECIDE} (default wording: it renews before it ends and you can cancel any time in the Polar customer portal).

## How you get it

- **GitHub repo read access:** you need your own GitHub account. After you pay, connect it on the Polar checkout confirmation page or in the customer portal, click "Request my invite", then accept the invitation on GitHub. When your plan ends, the access is removed.
- **License key** (Pour Over): issued by Polar and shown in the customer portal.
- **PDF and Markdown reports** (Americano and up): delivered as described for the plan. The plan page at the time of purchase is the reference.

We promise the items listed in the table. We do not promise other features or any particular content in future updates.

## Licence

- **Drip and Americano: personal use.** For you alone. You may not share the access or key, redistribute the repo contents or reports, or resell them. Use across several devices by the same person: ${DECIDE}
- **Pour Over: team and commercial use.** The licence key lets your team use the content in commercial work. Team size and activation limit: ${DECIDE}. You still may not resell or publicly redistribute the content itself.
- The content stays mine. You get a licence to use it, not ownership.

## Public data and site content

- The public price and plan data on the radar is licensed **CC BY 4.0**. Credit it as "Harborclaw (harborclaw.ai)". Each record links to its source and shows its verification date.
- Licence for the rest of the site content (text, images, the public part of the role cards): ${DECIDE}

## What the data and tools are

- Price data is provided as is, with no warranty. It can be wrong or out of date. The vendor's own page is the authority; each record shows its source and verification date so you can check.
- The data and the calculator's estimates are not financial, tax or legal advice. The calculator compares prices only. It ignores usage limits.
- Role cards and templates are workflow examples, not professional advice. Ask a qualified professional about your own situation.

## Payment, renewal and cancelling

Polar handles payment, tax and receipts. Monthly plans renew automatically until you cancel. You cancel in the Polar customer portal (the link is in your order emails). Cancelling takes effect at the end of the period you already paid for, and you are not charged again. Elapsed periods are not refunded; see the [Refund policy](/en/refund/).

## Rules of use

Do not share or resell your access or key, and do not post paid content in public. If you do, I can have your access removed through Polar.

## Liability

As far as the law allows, I am not liable for indirect loss from using this service, and my liability for direct loss is capped at what you paid in the previous 12 months. The cap: ${DECIDE}. Consumer rights that the law does not let anyone exclude are not affected.

## Governing law

${DECIDE}

## Changes

If these terms change in a material way, this page is updated and shows the date at the top. How you will be told: ${DECIDE}

## Contact

${MAIL}
`;
}

function privacy(l: Locale): string {
  if (l === 'zh-tw') return `${banner(l)}## 誰負責你的資料

朱宜振（Lman Chu，獨資，台灣）負責本站與銷售流程中由我取得的資料。付款資料由 Polar（Merchant of Record）以它自己的身分處理，見 [Polar 隱私權政策](https://polar.sh/legal/privacy-policy)。聯絡：${MAIL}

## 本站目前做什麼

- **沒有 cookie**，也沒有使用 localStorage 或 sessionStorage。網站沒有帳號、沒有登入。
- **沒有第三方腳本**、沒有廣告、沒有追蹤像素、沒有外部字型。
- 計算機在你的瀏覽器裡計算，輸入的數字不會送出。
- 網站是靜態的，放在 Cloudflare 上。

## 流量統計：Cloudflare Web Analytics

我們[計畫使用] Cloudflare Web Analytics 看頁面瀏覽與載入效能。Cloudflare 說明它不使用 cookie 或 localStorage 等用戶端儲存，不以 IP 或 User Agent 做個人指紋，也不追蹤個別使用者跨站。注意：這段目前與網站程式不符，因為站上還沒有放它的腳本。${DECIDE}（要開啟才保留這一節，否則刪除。）

## Cloudflare 請求紀錄

網站由 Cloudflare 提供。每次請求時，Cloudflare 必須處理技術資料（IP 位址、請求的網址、瀏覽器類型）才能送出頁面。我只看它提供的彙總數字，不用它建立個人檔案。

## 購買時

- 付款在 Polar 的結帳頁完成。卡片資料由 Polar 的付款處理商處理，不會經過我的伺服器，我看不到你的卡號。
- 我在 Polar 後台會看到訂單與客戶資料，例如你的 email、帳單國家、買了什麼與金額。
- **GitHub：** 若方案含 repo 存取，你要把 GitHub 帳號連到 Polar 並接受邀請。我會在 repo 的協作者名單看到你的 GitHub 使用者名稱。方案結束時會移除。GitHub 依自己的條款處理你的帳號資料。
- Polar 與 GitHub 各自是資料控管者，處理它們自己取得的資料。

## 寄到 ${MAIL} 的信

信會轉寄到我的個人信箱（信箱服務：${DECIDE}）。我只用它回覆你和處理你的請求。

## 為什麼可以處理（法律依據）

- **履行契約**：處理訂單、提供存取權、客服。
- **正當利益**：維持網站運作與安全、彙總的流量統計。
- **法律義務**：帳務與稅務紀錄。
- **同意**：只在我明確問你的時候，例如你主動寄信給我。

依台灣個人資料保護法，我只在上述特定目的內蒐集與使用資料。對歐盟買家，適用 GDPR 的基本原則。是否需要指定歐盟代表（GDPR 第 27 條）：${DECIDE}

## 保存多久

- 寄到 ${MAIL} 的信：${DECIDE}（預設：處理完成後最多 24 個月。）
- 訂單與帳務紀錄：依法律規定的年限保存。年限：${DECIDE}
- GitHub 協作者身分：方案結束或退款時移除。
- Polar 與 Cloudflare 保存的資料依它們各自的政策。

## 你的權利

你可以要求查閱、更正、取得副本、刪除、限制處理，或反對處理你的資料；GDPR 適用時也包括可攜權與向主管機關申訴的權利。寄信到 ${MAIL} 即可，我會在 30 天內回覆。法定要保存的帳務紀錄不能刪除。Polar 持有的資料請向 Polar 提出。

## 國際傳輸

我在台灣。Polar 在美國，Cloudflare 與 GitHub 在全球營運。你的資料因此可能在你所在國以外處理。

## 我們沒有的東西

本站沒有任何資安認證，也沒有宣稱符合特定標準。我盡量少蒐集資料，不把資料賣給任何人。

## 修改

有實質變更時，會更新本頁並寫上日期。通知方式：${DECIDE}
`;
  return `${banner(l)}## Who is responsible for your data

Lman Chu (sole proprietor, Taiwan) is responsible for the data that this site and the sales process give me. Payment data is handled by Polar, the Merchant of Record, in its own right: see [Polar's privacy policy](https://polar.sh/legal/privacy-policy). Contact: ${MAIL}

## What the site does today

- **No cookies.** The site also does not use localStorage or sessionStorage. There are no accounts and no logins.
- **No third-party scripts**, no ads, no tracking pixels, no external fonts.
- The calculator runs in your browser. The numbers you type are not sent anywhere.
- The site is static and hosted on Cloudflare.

## Traffic statistics: Cloudflare Web Analytics

We [plan to] use Cloudflare Web Analytics to see page views and load performance. Cloudflare states that it does not use client-side state such as cookies or localStorage, does not fingerprint individuals by IP address or User Agent, and does not track individual users across sites. Note: this paragraph does not match the site yet, because its script is not installed. ${DECIDE} (keep this section only if you turn it on, otherwise delete it.)

## Cloudflare request logs

The site is served by Cloudflare. For each request, Cloudflare has to process technical data (IP address, the requested URL, browser type) to deliver the page. I only look at the aggregate numbers it shows me and do not build profiles from them.

## When you buy

- You pay on Polar's checkout page. Card details go to Polar's payment processor and never touch my servers; I cannot see your card number.
- In my Polar dashboard I see order and customer details, such as your email, billing country, what you bought and the amount.
- **GitHub:** if your plan includes repo access, you connect your GitHub account to Polar and accept an invitation. I see your GitHub username in the repo's collaborator list. It is removed when your plan ends. GitHub handles your account data under its own terms.
- Polar and GitHub are each a controller of the data they collect themselves.

## Email sent to ${MAIL}

Mail is forwarded to Lman's own mailbox (mail provider: ${DECIDE}). I use it only to answer you and handle your request.

## Why this is allowed (legal basis)

- **Contract:** processing orders, giving access, support.
- **Legitimate interests:** running and securing a small site, aggregate traffic statistics.
- **Legal obligation:** accounting and tax records.
- **Consent:** only where I ask you explicitly, for example when you choose to write to me.

Under Taiwan's Personal Data Protection Act, I collect and use data only for the purposes above. For EU buyers the basic GDPR principles apply. Whether to appoint an EU representative (GDPR Article 27): ${DECIDE}

## How long it is kept

- Email to ${MAIL}: ${DECIDE} (default: up to 24 months after the matter is closed.)
- Order and accounting records: for as long as the law requires. The period: ${DECIDE}
- GitHub collaborator access: removed when the plan ends or is refunded.
- Data held by Polar and Cloudflare follows their own policies.

## Your rights

You can ask to see, correct, get a copy of, delete, restrict or object to the processing of your data. Where GDPR applies this also includes data portability and the right to complain to your supervisory authority. Write to ${MAIL}; I reply within 30 days. Accounting records that the law requires me to keep cannot be deleted. For data held by Polar, ask Polar.

## International transfers

I am in Taiwan. Polar is in the United States, and Cloudflare and GitHub operate worldwide. Your data may therefore be processed outside your own country.

## What we do not have

This site holds no security certification and claims no compliance standard. I collect as little as I can and do not sell data to anyone.

## Changes

If this policy changes in a material way, this page is updated and shows the date at the top. How you will be told: ${DECIDE}
`;
}

function refund(l: Locale): string {
  if (l === 'zh-tw') return `${banner(l)}## 簡短版

- 任何方案，**首次購買後 14 天內可全額退款**，不需要理由。預設值：${DECIDE}
- 月繳可隨時取消，之後不再扣款；已過的期間不退。
- 退款由 Polar 處理，退回原付款方式，稅金一併退回。

## 怎麼申請

寫信到 ${MAIL}，附上訂單 email 與訂單編號；或在 Polar 客戶入口、訂單信件裡找客服連結。我會透過 Polar 後台處理。目標回覆時間：${DECIDE}（預設：3 個工作天）。

## 14 天退款

- 適用於每個方案的首次購買（月繳的第一期，或年繳卡）。
- 退款後存取權會結束：GitHub repo 的協作者身分被移除，License Key 失效。這個預設：${DECIDE}
- 續約的扣款：${DECIDE}（預設：續約後 7 天內、且未使用過新一期內容，可退該期款項。）
- 年繳卡超過 14 天：${DECIDE}（預設：不退，除非法律要求或內容無法提供。）

## 取消

月繳在 Polar 客戶入口取消，取消在已付期間結束時生效，之後不再扣款。已過的期間不退款，法律另有規定或內容無法提供的情況除外。

## 內容無法提供

若你付了款但我無法提供內容（例如 repo 無法使用），你可以依比例退款或更換，由我與 Polar 處理。

## 歐盟買家：撤銷權

依歐盟消費者權利指令，在線上購買的消費者一般有 14 天的撤銷權，不需理由。對立即提供的數位內容，這項權利只有在你**明確同意立即開始提供、確認你因此失去撤銷權，且賣方已向你確認**這三件事後，才會消失。

**我們不依賴這個例外。** 因為上面的 14 天全額退款對所有買家都適用，所以歐盟買家可在 14 天內退款，不需任何理由，也不需要你放棄任何權利。要撤銷時，寄信到 ${MAIL} 說明你要撤銷訂單即可（也可使用任何明確的聲明）。是否改成在結帳時加一個必須勾選的同意框（Polar 的 custom field 支援必填核取方塊），並以此取代部分退款：${DECIDE}

其他地區的消費者保護法所賦予的權利，不受本政策限制。

## Polar 自己的退款

Polar 是賣方，依它自己的條款，在懷疑訂單有誤或詐欺、或為避免拒付時，可以自行取消訂單並退款；這種情況下存取權會結束。你的拒付（chargeback）權利不受影響，但請先聯絡我們，通常更快。

## 聯絡

${MAIL}
`;
  return `${banner(l)}## The short version

- On any plan, you can get a **full refund within 14 days of your first purchase**, no reason needed. Default: ${DECIDE}
- Monthly plans can be cancelled any time and then stop charging. The period already paid is not refunded.
- Refunds are processed by Polar, go back to the original payment method, and include the tax.

## How to ask

Write to ${MAIL} with the order email and order number, or use the support link in your Polar order emails or the customer portal. I process it in the Polar dashboard. Target reply time: ${DECIDE} (default: 3 business days).

## The 14-day refund

- It applies to the first purchase of each plan (the first month of a monthly plan, or the annual pass).
- After a refund, access ends: you are removed as a collaborator on the GitHub repo and the licence key stops working. This default: ${DECIDE}
- Renewal charges: ${DECIDE} (default: refundable within 7 days of the renewal if you have not used the new period's content.)
- Annual pass after 14 days: ${DECIDE} (default: not refundable, unless the law requires it or the content cannot be provided.)

## Cancelling

Cancel monthly plans in the Polar customer portal. Cancelling takes effect at the end of the period you paid for, and you are not charged again. Periods already elapsed are not refunded, except where the law requires it or the content was not provided.

## If we cannot deliver

If you paid and I cannot provide the content (for example the repo is unavailable), you can get a pro-rata refund or a replacement, handled by me and Polar.

## EU buyers: right of withdrawal

Under the EU Consumer Rights Directive, consumers who buy online generally have 14 days to withdraw without giving a reason. For digital content supplied immediately, that right is lost only if you **expressly agree to immediate delivery, acknowledge that you lose the right, and the seller confirms both to you**.

**We do not rely on that exception.** The 14-day full refund above applies to every buyer, so EU buyers can get their money back within 14 days with no reason and without giving up any right. To withdraw, email ${MAIL} saying you withdraw from the order (any clear statement works). Whether to also add a required consent checkbox at checkout (Polar custom fields support a required checkbox) and use it in place of part of this: ${DECIDE}

Rights that consumer protection laws elsewhere give you are not limited by this policy.

## Refunds issued by Polar

Polar is the seller of record. Under its own terms it can cancel an order and refund it when it suspects an error or fraud, or to prevent a chargeback; access ends in that case. Your right to a chargeback is not affected, but contacting us first is usually faster.

## Contact

${MAIL}
`;
}

export function legalBody(slug: LegalSlug, l: Locale): string {
  return { terms, privacy, refund }[slug](l);
}
export const legalTitle = (slug: LegalSlug, l: Locale): string =>
  ({ terms: l === 'zh-tw' ? '服務條款' : 'Terms', privacy: l === 'zh-tw' ? '隱私權政策' : 'Privacy', refund: l === 'zh-tw' ? '退款政策' : 'Refund' })[slug];
