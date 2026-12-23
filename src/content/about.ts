import type { Locale } from '../config/site';
import { DISCLAIMER } from '../i18n/disclaimer';
import { exact } from '../lib/locale-text';

export const aboutBody = (lang: Locale): string => exact({ en: EN, 'zh-tw': ZH }, lang, 'about');

const EN = `I'm Lman Chu. Harborclaw is a one-person lab that I run from Taiwan as a sole proprietor. I take AI agent setups apart and write down what they cost, where they break, and which pieces you can reuse.

${DISCLAIMER.en}

## What the agents do

- Fetch public pricing pages once a day and flag the ones that changed.
- Turn those pages into rows of numbers. The model that reads them has no tools.
- Write code and first drafts, run the tests, and open pull requests.
- Merge a price-only update when every check passes.

## What I do

- Decide what gets published and what the site says about money or law.
- Merge anything that touches page routes, deployment, legal text, coffee prices or checkout.
- Add new models and plans to the radar. Agents may only update the ones already there.
- Look at whatever the agents flag as unclear. They are told to stop and ask, not guess.
- Answer the mail, and answer for the mistakes.

The [radar case](/en/cases/harborclaw-radar/) shows this split in detail, including the day it failed.

## Why every number has a source

Prices change, and models sometimes state a wrong number with full confidence. So each price here links to the vendor's own page and shows the date it was checked. You can check me in one click. If a number was calculated, the page says so and shows the inputs. If nobody recorded it, the page says that too.

Found something wrong? Write to [hello@harborclaw.ai](mailto:hello@harborclaw.ai).

## Radar crawler

The crawler's User-Agent is \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`. It reads each site's robots.txt before every fetch and skips anything disallowed. It uses ETag and If-Modified-Since to cut traffic, and fetches each source at most once a day.

If you run one of those sites and want it to stop, the address above reaches me.`;

const ZH = `我是 Lman Chu。Harborclaw 是我在台灣獨資經營的一人實驗站。我把 AI agent 的做法拆開，寫下它花多少錢、會在哪裡壞、哪些部分你可以拿去用。

${DISCLAIMER['zh-tw']}。

## AI agent 負責什麼

- 每天抓一次公開的價格頁，標出有變動的。
- 把網頁整理成一列一列的數字。負責讀的那個模型沒有任何工具。
- 寫程式和初稿、跑測試、開 pull request。
- 只動到價格的更新，所有檢查都通過時可以自己合併。

## 我負責什麼

- 決定要發布什麼，以及網站上跟錢、法律有關的內容怎麼寫。
- 只要動到頁面路由、部署、法律文字、咖啡價格或結帳，都由我合併。
- 把新模型和新方案加進雷達。Agent 只能更新已經在上面的。
- 處理 agent 標成不確定的東西。它們的規則是停下來問，不要猜。
- 回信，還有為錯誤負責。

[雷達那篇拆解](/zh-tw/cases/harborclaw-radar/)把這套分工寫得更細，包括它失敗的那一天。

## 為什麼每個數字都要附來源

價格會變，模型有時也會很有自信地講錯數字。所以這裡的每個價格都連到廠商自己的頁面，並寫上查證日期，你點一下就能查我有沒有寫錯。算出來的數字，頁面會說是算的，也會列出算式的輸入。沒有人記錄的，就寫未記錄。

發現哪裡不對，請寫信到 [hello@harborclaw.ai](mailto:hello@harborclaw.ai)。

## 雷達爬蟲

爬蟲的 User-Agent 是 \`harborclaw-radar/0.1 (+https://harborclaw.ai/about)\`。每次抓取前先讀該站的 robots.txt，被禁止就不抓；使用 ETag 與 If-Modified-Since 降低流量；每個來源每天最多抓一次。

如果你是其中某個網站的管理者，希望它停下來，寫到上面的信箱就找得到我。`;
