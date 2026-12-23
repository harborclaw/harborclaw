// Case 02: Block's Buzz Healer. Counts in the post are REPORTED. Every dollar is CALCULATED
// from data/api-pricing.json in tests/cases.test.ts. Evidence labels are `REPORTED` etc. in Markdown.
export const BUZZ_CASE = {
  slug: 'block-buzz-healer',
  published: '2026-12-23',
  updated: '2026-12-23',
  title: { en: 'Block Buzz Healer', 'zh-tw': 'Buzz Healer：修補要等人合併', ja: 'Block Buzz Healer' },
  description: {
    en: 'Three agents fix bugs in Buzz, and a person still merges the pull request. No model or monthly volume is named, so the band is list price, not a bill.',
    'zh-tw': '拆開 Block 的 Buzz Healer：三個 agent、人審 pull request、裝錯版本，以及依公開牌價重算的每月費用。',
    ja: '3つのエージェントがバグを直し、人が pull request を merge する。モデルも月間の回数も書いていない。リスト価格で置いた仮定。',
  },
  ogZh: { subtitle: '三個 agent 修 bug，合併前等人看過。原文沒有模型，也沒有每月用量。公開牌價算出的假設帶，不是實測帳單。' },
  card: {
    en: {
      build: ['A support agent files the ticket and cannot push code', 'Healer reproduces the bug in its own worktree and opens a draft pull request', 'A person moves the bug to the backlog, and a person merges'],
      cost: { value: 'US$1.62–1214.40', unit: 'a month, calculated', note: 'Lean Haiku 5.5 to heavy Fable 5.2 at list price, for an assumed 50 fixes. The post names no model and no volume. This is not a Block bill.' },
      guards: ['The agent that writes the fix is not the one that tries to break it', 'A version check has to reject an older build, not only a different string', 'Merging the pull request stays with a person'],
    },
    'zh-tw': {
      build: ['支援 agent 建票，不能 push 程式', 'Healer 在自己的 worktree 重現 bug，並開 draft pull request', '人把 bug 移進 backlog，也由人合併'],
      cost: { value: 'US$1.62–1214.40', unit: '每月，計算值', note: '假設一個月 50 個修補，從 lean 的 Haiku 5.5 到 heavy 的 Fable 5.2，依牌價計算。原文沒有模型，也沒有用量。這不是 Block 的帳單。' },
      guards: ['寫修補的 agent 不負責打破它', '版本檢查要擋下較舊的 build，不能只看字串相不相同', '合併 pull request 留在人手上'],
    },
    ja: {
      build: ['サポートのエージェントはチケットを作り、コードは push しない', 'Healer は自分の worktree で再現し、draft pull request を開く', '人が Backlog へ移し、merge も人が出す'],
      cost: { value: 'US$1.62–1214.40', unit: '月額、計算値', note: '仮定は月50件。lean の Haiku 5.5 から heavy の Fable 5.2 まで、リスト価格。原文にモデルも量もない。Block の請求書ではない。' },
      guards: ['パッチを書く役は、それを壊しに行かない', 'バージョン比較は、文字列の差ではなく、より古い build を拒む', 'pull request の merge は人に残す'],
    },
  },
  body: {
    en: `This is Buzz Healer, the repair agent in Block's open-source workspace Buzz. I do not work for Block. What follows is one post, plus list prices from this site. I did not run their agents.

**Source.** Diem Nguyen and Lucas Isaza, Block, [Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz), published 2026-12-12, read 2026-12-23. The post calls Lucas Isaza the Buzz PM. \`REPORTED\`

Each claim carries one of four labels. Section 6 explains them.

## 1. The 30-second verdict

**Skip it if** you need a named model, a real invoice, or a loop that merges with no person in it. This post has none of those.

**Copy the shape if** the bug can be reproduced in one repository with a local test, a second agent can try to break the fix, and a person still merges.

- Window in the post: from mid-November to the post on 2026-12-12. \`REPORTED\`
- Merged Healer fixes: 47. Engineers who reviewed them: 18. Already in a stable release or production: 34. Follow-ups: at least 98 people on 83 tickets. \`REPORTED\`
- Models and monthly call volume: not named. The dollars in section 3 are not a Block bill.

## 2. How it is put together

Buzz is the open-source app. Healer is the repair agent. For a different assistant the team wrote coordination code. For Buzz they did not: each agent got its job in plain language. \`REPORTED\`

\`\`\`
#feedback
  -> support agent files the bug in Triage
  -> a person moves a real bug to Backlog
  -> dispatcher (at most 20 in progress, every 30 minutes during work hours)
  -> Healer, in its own worktree, opens a draft pull request
  -> dispatcher tries to break the fix
  -> a person approves the pull request
  -> it merges once the checks pass
  -> Healer tells the reporter only after a published build includes the fix
\`\`\`

1. **Support agent.** It was already there. It answers in #feedback and files each new bug in Triage, with a link to the thread. It is set up only to reply and to file tickets. Anyone can post in that channel. \`REPORTED\`
2. **A person.** Someone on the team reviews Triage and moves real bugs to Backlog. Later, a maintainer reviews and approves the pull request. A person can also reply in the thread and steer an agent. \`REPORTED\`
3. **Dispatcher.** Every 30 minutes during work hours, while fewer than 20 tickets are in progress, it takes the newest bug from Backlog, opens a thread in #repairs, and mentions Healer. The job lives in Attention, a Buzz feature: a standing job in plain language, woken by a timer or by a matching message. When Healer asks for a review, the dispatcher tries to break the fix. Once a week it asks Healer to recheck blocked tickets. It keeps notes on handoffs. There is no webhook server and no workflow engine. Handoffs are mentions. \`REPORTED\`
4. **Healer.** For each ticket it reproduces the bug in its own worktree, shows the failing test, opens a draft pull request, and asks the dispatcher to review. It can push code. It only takes work from the dispatcher, and only after a person has triaged that work. It tells the reporter the bug is fixed only when a published build includes the fix. \`REPORTED\`

The boundaries I keep from the post: the agent that reads public posts does not push code; the agent that writes the fix does not review it; a person still approves every pull request; the cap of 20 is what keeps the review queue at a size the team can read. \`REPORTED\`

The last paragraph of the post lists harnesses and model families a Buzz workspace can run: Claude, GPT, Gemini, Grok, DeepSeek, Kimi and GLM. That is a product list. It is not the mix used on these 47 fixes. Kimi and GLM are Not listed on this site's price table, so section 3 does not price them. \`REPORTED\`

## 3. What it costs

The original post does not name the models actually used or the monthly call volume. The band below is an assumption at public list price, not a measured Block bill.

The post counts merged fixes. It does not count tokens. The volume below is mine. \`INFERRED\`

- 50 fixes in a 30-day month. The post has 47 merged fixes from mid-November to 2026-12-12, about four weeks. 50 stretches that count onto the calculator's 30-day month. \`INFERRED\`
- One total for the whole loop, not a total per person. Support-agent chatter is left out. So are the 30-minute polls that find no bug. Leaving those out can make a real month higher. I have no count for them. \`INFERRED\`
- Lean, per fix: Healer does 25 turns at 8,000 input tokens and 600 output tokens. The dispatcher review does 6 turns at 6,000 input and 400 output. That is 236,000 input and 17,400 output per fix. Times 50: 11,800,000 input and 870,000 output.
- Heavy, per fix: Healer does 60 turns at 40,000 input and 1,200 output. The dispatcher does 12 turns at 20,000 input and 600 output. That is 2,640,000 input and 79,200 output per fix. Times 50: 132,000,000 input and 3,960,000 output.

The prices are the verified list price from 2026-12-21, on the short-context tier, with cache-read share 0 and batch share 0. Cache write is not applied. The calculator's month is 30 days. \`CALCULATED\`

Some models change price above 100,000 input tokens per call. I folded each month into calls that stay under that line.

| Field | Lean | Heavy |
| --- | --- | --- |
| Calls a day | 5 | 50 |
| Input per call | 78,667 | 88,000 |
| Output per call | 5,800 | 2,640 |
| Month input | 11,800,050 | 132,000,000 |
| Month output | 870,000 | 3,960,000 |

The lean design total was 11,800,000 input tokens. The Lean column above is 50 tokens higher, so five calls a day of 78,667 tokens stay under 100,000 each. Those 50 tokens do not change any cent in the table. Heavy matches 132,000,000 input and 3,960,000 output exactly. \`CALCULATED\`

Rows are the verified short-context list prices. Where two names share a price, they share a row. Heaviest heavy-band first.

| Model | Lean | Heavy |
| --- | --- | --- |
| Claude Fable 5.2, or GPT-6.3 astra | US$129.20 | US$1214.40 |
| Claude Opus 5.5, or Gemini 4 Carbon | US$64.60 | US$607.20 |
| Claude Sonnet 5.5, or GPT-6.2 sol | US$32.30 | US$303.60 |
| grok-4.7, under 200,000 input tokens | US$28.82 | US$287.76 |
| Gemini 3.8 Flash, from 2027-01-01 | US$24.23 | US$227.70 |
| GPT-6.1 terra | US$16.15 | US$151.80 |
| Gemini 3.8 Flash, until 2026-12-31 | US$12.11 | US$113.85 |
| deepseek-flash, peak | US$4.58 | US$44.35 |
| deepseek-flash, off-peak | US$2.29 | US$22.18 |
| Claude Haiku 5.5 at or under 100,000, or GPT-6 Luna | US$1.62 | US$15.18 |

Haiku uses the at-or-under-100,000 list price, and grok-4.7 uses the under-200,000 list price, because each typed call has fewer than 100,000 input tokens. The peak list price per million tokens is twice the off-peak list price. Engineer time is absent from the post, so it is absent here. \`CALCULATED\`

**Try your own numbers.** Open the [calculator](/en/calculator/). Start from Solo daily, so the batch share stays 0, then set the cache-read share to 0. For the lean Fable row, enter 5 calls a day, 78,667 input tokens and 5,800 output tokens. The list price is US$129.20. For the heavy row, enter 50, 88,000 and 2,640. The same model is US$1214.40. Then pick another model. Solo daily's own 25 calls are not this loop.

## 4. Where it breaks

The post tells one bad fix and one miss.

The bad fix was the updater. After Buzz had downloaded a release, it stopped checking. The first Update installed an old cached build. Only the second Update got the new one. Healer's first fix looked for a newer build before installing, and its test passed. The dispatcher then tried a case Healer had not written: the build already on disk was newer than the build on the release feed.

> The patch installed the older one, because it only checked that the versions were different (\`!==\`), not that the offered one was newer.

That sentence is theirs. Healer then installed only a newer version, and added a test for that case. The fix merged about four hours after the report. Two hours of that were triage. Twenty minutes were the fix and the review. On the 1.0.13 beta, Healer told the reporters they would have to update twice one last time, because the old updater was what installed the fix. \`REPORTED\`

The miss: Healer and the dispatcher both check releases, and Healer's check missed a preview build for a day. \`REPORTED\`

Scope: 43 of the 47 merged fixes were single-repo desktop bugs that Healer could reproduce, test and check on the machine. The others stall. The post's buckets are a product or design call, production credentials or logs the agent does not have, a physical phone or a long native session, and larger cross-repo or permission-sensitive changes. On those, Healer traces the code, lays out the options, and stops for a person. \`REPORTED\`

Healer writes fixes faster than the team decides. The slow steps in the post were human: moving a ticket from Triage to Backlog, reviewing a pull request, and choosing when the change touches UX or design, or when two options look equally good. The cap of 20 is one line in the dispatcher's instructions. The post says they want obvious bugs to move to Backlog on their own next, and they want Healer to ask design questions before it writes the pull request. That is a plan, not the loop in section 2. \`REPORTED\`

| What went wrong | What the post already does | What I would add |
| --- | --- | --- |
| The updater treated a different version string as a reason to install | The dispatcher tried the missing case. The patch then installed only a newer version, with a test | Put the ordered comparison in the tests before the first merge. \`INFERRED\` |
| A preview build went unseen for a day | The post records the miss. It does not describe a new alarm | Count a cycle that sees nothing. A day of missed preview builds is a dispatcher failure even when no bad patch merged. \`INFERRED\` |
| Left alone, Healer would pick up every ticket | The dispatcher stops at 20, and a person triages before Healer starts | That 20 is a line in the agent's instructions. Keep the number with a person. \`INFERRED\` |

## 5. Who may do what

| Step | May do | May not do |
| --- | --- | --- |
| Support agent | Reply in #feedback, file a ticket in Triage | Push code, open a pull request |
| Dispatcher | Take up to 20 bugs, hand them to Healer, try to break the fix | Merge |
| Healer | Reproduce in its own worktree, open a draft pull request | Merge, or tell the reporter it is fixed before a published build includes the fix |
| A person | Move a real bug from Triage to Backlog, approve the pull request, steer an agent in the thread | - |

The merge stays with a person. The post says a person still approves every pull request, and it merges once the checks pass. The dispatcher's attempt to break the fix is not that approval. The other human gate is earlier: a real bug moves from Triage to Backlog before Healer is allowed to start. \`REPORTED\`

Shipping the build is outside this loop. Healer waits for a published build before it tells the reporter the bug is fixed. \`REPORTED\`

## 6. How sure I am

| Label | What it means here |
| --- | --- |
| \`REPORTED\` | The Block post says so. I name the authors and link the page. One sentence, in the updater section, is quoted. Nothing else is. |
| \`CALCULATED\` | Arithmetic on the verified list prices. The inputs are in section 3. |
| \`REPRODUCED\` | Run again for this article, with the date. |
| \`INFERRED\` | My assumption or my extra guard. The post does not say it. |

On 2026-12-23 the tests in this repository checked every dollar figure in section 3 against the price file verified on 2026-12-21, using the calculator's own cost function, with cache-read share 0 and batch share 0. \`REPRODUCED\` I did not run Buzz. I did not re-run the updater bug. The 47 fixes are their count, not one I made.

## 7. Take this checklist

This checklist is a template I wrote for this site. It is not copied from the Block post. You may copy it into your own work, commercial or not. The rest of this page stays under the site [terms](/en/terms/).

\`\`\`
1. Order the versions. A different string is not a reason to install. If the build already on disk is newer, do not replace it.
2. The role that writes the patch does not review it. A second role tries to break it, including a case the author did not write.
3. A person merges. An agent's pass is not a merge.
4. Auto-fix only a bug one repository can reproduce with a local test. A design choice, a production log, a physical device, or a cross-repo change stops for a person.
5. A missed preview build is a dispatcher failure even when no bad patch merged. Count the idle cycles.
6. The agent that reads untrusted reports cannot push code.
\`\`\`

## 8. Revisit log

- **2026-12-23.** First version. I read the post that day: [Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz), published 2026-12-12, authors Diem Nguyen and Lucas Isaza. The post covers mid-November through 2026-12-12. No later Block post is on this page. The model mix and the token counts are still assumptions.

I will add a line if Block publishes the model mix, the monthly volume, or a change to the human merge. If you spot a mistake, write to [hello@harborclaw.ai](mailto:hello@harborclaw.ai).`,

    'zh-tw': `這是 Block 開放原始碼工作區 Buzz 裡的修補 agent，Buzz Healer。我不在 Block 工作。下面只用他們的一篇文章，加上本站的牌價。我沒有跑過他們的 agent。

**出處。** Diem Nguyen、Lucas Isaza，Block，[Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz)，發布日 2026-12-12，取用日 2026-12-23。原文稱 Lucas Isaza 為 Buzz PM。\`REPORTED\`

每個說法後面有一種證據標籤，一共四種。第 6 節說明。

## 1. 三十秒結論

**不適合**：你要具名的模型、一張真實發票，或一條沒有人也能合併的迴路。這篇原文三樣都沒有。

**適合照做**：bug 能在單一 repo 用本地測試重現，第二個 agent 會試著打破修補，而且合併仍由人做。

- 原文的時間窗：11 月中到 2026-12-12 這篇文章。\`REPORTED\`
- Healer 合併的修補：47 個。審過的工程師：18 位。已進 stable 或 production：34 個。後續聯絡：至少 98 人、83 張票。\`REPORTED\`
- 實際使用的模型與月呼叫量：原文沒有。第 3 節的金額不是 Block 的帳單。

## 2. 怎麼組起來的

Buzz 是那個開放原始碼的 app。Healer 是修補 agent。另一個助手，他們寫過程式來協調 agent。Buzz 沒有：每個 agent 的工作用白話寫下。\`REPORTED\`

\`\`\`
#feedback
  -> 支援 agent 把 bug 建進 Triage
  -> 人把真 bug 移到 Backlog
  -> dispatcher（同時最多 20 張，上班時間每 30 分鐘）
  -> Healer 在自己的 worktree 開 draft pull request
  -> dispatcher 試圖打破修補
  -> 人核准 pull request
  -> 檢查通過後合併
  -> 已發布的 build 含這個修補之後，Healer 才通知回報的人
\`\`\`

1. **支援 agent。** 它本來就在。它在 #feedback 回覆，並把每個新 bug 建進 Triage，附上討論串連結。它的設定只做回覆和建票。任何人都能在那個頻道發文。\`REPORTED\`
2. **人。** 團隊裡的人看 Triage，把真 bug 移到 Backlog。之後由 maintainer 審核並核准 pull request。人也可以在討論串裡回覆，把 agent 拉回來。\`REPORTED\`
3. **Dispatcher。** 上班時間每 30 分鐘，若進行中的票少於 20 張，就從 Backlog 拿最新的 bug，在 #repairs 開討論串，並提及 Healer。這份工作放在 Attention，那是 Buzz 的功能：一段白話的常駐工作，由計時器或對得上的訊息叫醒。Healer 要求複審時，dispatcher 試著打破修補。每週一次，它請 Healer 再看被擋住的票。它自己記交接。沒有 webhook 伺服器，也沒有 workflow engine。交接靠彼此提及。\`REPORTED\`
4. **Healer。** 每張票在自己的 worktree 重現 bug、出示失敗的測試、開 draft pull request，再請 dispatcher 複審。它能 push 程式。它只接 dispatcher 交來的工作，而且要先有人做過 triage。已發布的 build 含這個修補之後，它才跟回報的人說修好了。\`REPORTED\`

我從原文留下的邊界是：讀公開貼文的 agent 不 push 程式；寫修補的 agent 不複審自己；每個 pull request 仍由人核准；同時 20 張的上限，是為了讓複審佇列維持在團隊讀得完的大小。\`REPORTED\`

原文最後一段列出 Buzz 工作區可以跑的 harness 和模型家族：Claude、GPT、Gemini、Grok、DeepSeek、Kimi、GLM。那是產品能力清單，不是這 47 個修補的用量混合。Kimi 和 GLM 在本站牌價表上是未記載，所以第 3 節不替它們計價。\`REPORTED\`

## 3. 花多少錢

原文未具名實際使用的模型與月呼叫量，以下為依公開牌價的假設試算帶，非 Block 實測帳單。

原文數的是合併的修補，不是 token。下面的量是我設的。\`INFERRED\`

- 30 天的一個月設成 50 個修補。原文從 11 月中到 2026-12-12 合併了 47 個，大約四週。50 是把這個數拉到計算機的 30 天。\`INFERRED\`
- 整條迴路一筆總數，不是每人一筆。支援 agent 的閒聊不算。每 30 分鐘空跑、沒接到 bug 的那幾次也不算。把它們留在外面，真實的一個月可能更高。我沒有次數。\`INFERRED\`
- Lean，每個修補：Healer 25 輪，每輪輸入 8,000、輸出 600。Dispatcher 複審 6 輪，每輪輸入 6,000、輸出 400。一個修補是輸入 236,000、輸出 17,400。乘上 50：輸入 11,800,000、輸出 870,000。
- Heavy，每個修補：Healer 60 輪，每輪輸入 40,000、輸出 1,200。Dispatcher 12 輪，每輪輸入 20,000、輸出 600。一個修補是輸入 2,640,000、輸出 79,200。乘上 50：輸入 132,000,000、輸出 3,960,000。

價格是 2026-12-21 已驗證的牌價，短上下文那一檔，快取讀取佔比 0，batch 佔比 0。不套快取寫入。計算機的一個月是 30 天。\`CALCULATED\`

有些模型在每次輸入超過 100,000 token 時換價。我把每個月折成低於這條線的呼叫。

| 帶 | 每天呼叫 | 每次輸入 | 每次輸出 | 當月輸入 token | 當月輸出 token |
| --- | --- | --- | --- | --- | --- |
| Lean | 5 | 78,667 | 5,800 | 11,800,050 | 870,000 |
| Heavy | 50 | 88,000 | 2,640 | 132,000,000 | 3,960,000 |

Lean 的設計總量是輸入 11,800,000 token。上一列多了 50 token，好讓每天 5 次、每次 78,667，都停在 100,000 以下。這 50 token 不會改變表上任何一美分。Heavy 正好是輸入 132,000,000、輸出 3,960,000。\`CALCULATED\`

各列是已驗證的短上下文牌價。兩個名字同一價，就同一列。Heavy 從高到低。

| 模型 | Lean | Heavy |
| --- | --- | --- |
| Claude Fable 5.2，或 GPT-6.3 astra | US$129.20 | US$1214.40 |
| Claude Opus 5.5，或 Gemini 4 Carbon | US$64.60 | US$607.20 |
| Claude Sonnet 5.5，或 GPT-6.2 sol | US$32.30 | US$303.60 |
| grok-4.7，輸入低於 200,000 | US$28.82 | US$287.76 |
| Gemini 3.8 Flash，2027-01-01 起 | US$24.23 | US$227.70 |
| GPT-6.1 terra | US$16.15 | US$151.80 |
| Gemini 3.8 Flash，至 2026-12-31 | US$12.11 | US$113.85 |
| deepseek-flash，peak | US$4.58 | US$44.35 |
| deepseek-flash，off-peak | US$2.29 | US$22.18 |
| Claude Haiku 5.5，輸入在 100,000 以內，或 GPT-6 Luna | US$1.62 | US$15.18 |

Haiku 用的是 100,000 以內的牌價，grok-4.7 用的是低於 200,000 的牌價，因為每一次輸入都少於 100,000 token。Peak 的每百萬 token 牌價是 off-peak 的兩倍。工程師的時間原文沒有，所以不在這裡。\`CALCULATED\`

**換成你的數字。** 打開[計算機](/zh-tw/calculator/)。從「一人日常」開始，batch 佔比才會停在 0，再把快取讀取佔比設為 0。Lean 的 Fable 那一列：每天 5 次、輸入 78,667、輸出 5,800。牌價是 US$129.20。Heavy 那一列：改成 50、88,000、2,640。同一模型是 US$1214.40。然後改選別的模型。「一人日常」原本的 25 次不是這條迴路。

## 4. 會在哪裡壞

原文講了一個寫錯的修補，和一次漏看。

寫錯的是 updater。Buzz 下載過一個 release 之後就不再檢查。第一次 Update 裝上的是已經快取的舊 build。第二次才拿到新的。Healer 的第一版修補會在安裝前找較新的 build，測試過了。Dispatcher 接著試了一個 Healer 沒寫的情況：已經在磁碟上的 build，比 release feed 上的還新。

> The patch installed the older one, because it only checked that the versions were different (\`!==\`), not that the offered one was newer.

這一句是他們的。Healer 之後改成只安裝較新的版本，並補上那個情況的測試。修補大約在回報後四小時合併。其中兩小時是 triage，二十分鐘是修補和複審。修補進到 1.0.13 beta 時，Healer 告訴回報的人，他們還得再更新兩次，這是最後一次，因為裝上這個修補的，仍是舊的 updater。\`REPORTED\`

漏看：Healer 和 dispatcher 都會檢查 release，Healer 的檢查有一天沒看到 preview build。\`REPORTED\`

範圍：47 個合併修補裡的 43 個，是單一 repo 的桌面 bug，Healer 能在機器上重現、寫測試、核對。其餘會停住。原文的幾類是：要產品或設計決定、要 agent 沒有的 production 憑證或日誌、要實機或很長的原生工作階段，以及較大的跨 repo 或碰權限的變更。這些票上，Healer 追過程式、列出選項，然後停下來等人。\`REPORTED\`

Healer 寫修補寫得比團隊做決定快。原文裡慢的步驟都是人：把票從 Triage 移到 Backlog、複審 pull request，以及變更碰到 UX 或設計、或兩個方案看起來一樣好時做選擇。20 的上限是 dispatcher 指令裡的一行。原文說，接下來想讓明顯的 bug 自己進 Backlog，也想讓 Healer 在寫 pull request 之前先問設計問題。那是計畫，不是第 2 節的迴路。\`REPORTED\`

| 出了什麼問題 | 原文已經做的 | 我會加上的 |
| --- | --- | --- |
| Updater 把「版本字串不同」當成安裝的理由 | Dispatcher 試了漏掉的情況。修補改成只裝較新版本，並有測試 | 第一次合併前，就把有順序的版本比較放進測試。\`INFERRED\` |
| Preview build 有一天沒被看到 | 原文記下這次漏看。沒有寫新的警報 | 數一下什麼都沒看到的那一輪。一整天沒看到 preview build，即使沒有壞修補合併，也算 dispatcher 的失敗。\`INFERRED\` |
| 放著不管，Healer 會一次拿走全部的票 | Dispatcher 停在 20，而且 Healer 開工前先有人做 triage | 那個 20 是 agent 指令裡的一行。把這個數字留在人手上。\`INFERRED\` |

## 5. 誰可以做什麼

| 步驟 | 可以做 | 不可以做 |
| --- | --- | --- |
| 支援 agent | 在 #feedback 回覆，把票建進 Triage | Push 程式、開 pull request |
| Dispatcher | 最多拿 20 張 bug，交給 Healer，試著打破修補 | 合併 |
| Healer | 在自己的 worktree 重現，開 draft pull request | 合併，或在已發布的 build 含這個修補之前告訴回報的人已經修好 |
| 人 | 把真 bug 從 Triage 移到 Backlog，核准 pull request，在討論串裡把 agent 拉回來 | - |

合併留在人手上。原文說每個 pull request 仍由人核准，檢查通過才合併。Dispatcher 試著打破修補，不是這個核准。另一個人手關卡更早：真 bug 先從 Triage 移到 Backlog，Healer 才可以開始。\`REPORTED\`

把 build 發出去不在這條迴路裡。Healer 要等到已發布的 build 含這個修補，才告訴回報的人修好了。\`REPORTED\`

## 6. 我有多確定

| 標籤 | 在這裡的意思 |
| --- | --- |
| \`REPORTED\` | Block 的原文這樣寫。我寫出作者並附上頁面。Updater 那一節引用一句。除此之外不引。 |
| \`CALCULATED\` | 用已驗證牌價做的算術。輸入在第 3 節。 |
| \`REPRODUCED\` | 為了這篇文章重跑過，並寫上日期。 |
| \`INFERRED\` | 我的假設，或我多加的防線。原文沒有說。 |

2026-12-23，本 repo 的測試拿第 3 節的每一筆金額，對上 2026-12-21 已驗證的價格檔，用的是計算機自己的成本函式，快取讀取佔比 0，batch 佔比 0。\`REPRODUCED\` 我沒有跑 Buzz。我也沒有重跑那個 updater bug。47 是他們的數字，不是我數的。

## 7. 這份清單可以直接拿走

這份檢查清單是本站整理的範本，不是從 Block 原文抄來的。你可以把它複製到自己的作品，商用也可以。這一頁的其他部分仍依本站[條款](/zh-tw/terms/)。

\`\`\`
1. 版本要排順序。字串不同不是安裝的理由。磁碟上的 build 若比較新，不要換掉它。
2. 寫修補的角色不複審自己。另一個角色試著打破它，包括作者沒寫的情況。
3. 人來合併。Agent 通過了，不是合併。
4. 只自動修一個 repo 能用本地測試重現的 bug。設計取捨、production 日誌、實機，或跨 repo 的變更，停下來等人。
5. 漏看 preview build 是 dispatcher 的失敗，即使沒有壞修補合併。把空轉的輪次數進去。
6. 讀不受信任回報的 agent，不能 push 程式。
\`\`\`

## 8. 回訪紀錄

- **2026-12-23。** 第一版。我當天讀了原文：[Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz)，發布日 2026-12-12，作者 Diem Nguyen、Lucas Isaza。原文涵蓋 11 月中到 2026-12-12。這一頁沒有更晚的 Block 文章。模型組合和 token 數量仍是假設。

如果 Block 公開了模型組合、每月用量，或改了人手合併，我會補一行。發現錯誤，請寫信到 [hello@harborclaw.ai](mailto:hello@harborclaw.ai)。`,

    ja: `これは Block のオープンソース作業空間 Buzz にある修復エージェント、Buzz Healer です。私は Block の人間ではありません。使ったのは彼らの記事 1 本と、このサイトのリスト価格だけです。彼らのエージェントは動かしていません。

**出典。** Diem Nguyen、Lucas Isaza、Block、[Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz)。公開日 2026-12-12、読んだ日 2026-12-23。記事は Lucas Isaza を Buzz の PM と呼んでいます。\`REPORTED\`

各主張にはラベルが 1 つ付きます。説明は第 6 節です。

## 1. 30秒の結論

**向かないとき**：モデル名、本当の請求、人なしで merge するループが欲しいとき。この記事には、その 3 つがありません。

**持って帰るなら**：バグが 1 つのリポジトリでローカルのテストにより再現でき、2 体目が修正を壊しに行き、merge は人が出すとき。

- 記事の期間：11 月中旬から、2026-12-12 の記事まで。\`REPORTED\`
- Healer が merge した修正：47。レビューしたエンジニア：18 人。stable か production に出たもの：34。フォロー：少なくとも 98 人、83 チケット。\`REPORTED\`
- 実際のモデルと月間の呼び出し量：記事にない。第 3 節の金額は Block の請求ではありません。

## 2. 仕組み

Buzz がオープンソースのアプリです。Healer が修復エージェントです。別のアシスタントでは、エージェントを束ねるコードを書いています。Buzz では書きません。各エージェントの仕事は、ふつうの言葉で渡しています。\`REPORTED\`

\`\`\`
#feedback
  -> サポートのエージェントがバグを Triage に入れる
  -> 人が本当のバグを Backlog へ移す
  -> dispatcher（進行中は多くて 20、就業時間に 30 分ごと）
  -> Healer が自分の worktree で draft pull request を開く
  -> dispatcher が修正を壊しに行く
  -> 人が pull request を承認する
  -> チェックが通ったら merge
  -> 公開ビルドがその修正を含んでから、Healer が報告者に伝える
\`\`\`

1. **サポートのエージェント。** もともといました。#feedback に答え、新しいバグを Triage に入れ、スレッドへのリンクを付けます。設定は返信と起票だけです。そのチャンネルには誰でも書けます。\`REPORTED\`
2. **人。** チームの誰かが Triage を見て、本当のバグを Backlog へ移します。あとで maintainer が pull request を見て承認します。人はスレッドに返信して、エージェントの向きを変えることもできます。\`REPORTED\`
3. **Dispatcher。** 就業時間に 30 分ごと、進行中が 20 未満なら、Backlog からいちばん新しいバグを取り、#repairs にスレッドを開き、Healer に言及します。仕事の置き場は Attention です。Buzz の機能で、ふつうの言葉の常駐ジョブを、タイマーか一致するメッセージで起こします。Healer がレビューを頼むと、dispatcher は修正を壊しに行きます。週に 1 度、止まったチケットを Healer にもう一度見させます。引き継ぎのメモは自分で持ちます。Webhook サーバも workflow engine もありません。引き継ぎは言及です。\`REPORTED\`
4. **Healer。** チケットごとに、自分の worktree でバグを再現し、落ちるテストを見せ、draft pull request を開き、dispatcher にレビューを頼みます。コードは push できます。仕事は dispatcher からだけ受け、人が triage したあとだけです。公開ビルドがその修正を含んでから、報告者に直ったと伝えます。\`REPORTED\`

記事から残す境界はこれです。公開の投稿を読むエージェントはコードを push しない。修正を書くエージェントは自分をレビューしない。pull request は毎回人が承認する。20 の上限は、レビューの列をチームが読める大きさに保つためです。\`REPORTED\`

記事の末尾は、Buzz の作業空間で動かせるハーネスとモデルの族を並べています。Claude、GPT、Gemini、Grok、DeepSeek、Kimi、GLM です。製品の能力一覧であり、この 47 件の混合ではありません。Kimi と GLM はこのサイトの価格表では記載なしなので、第 3 節では値段を付けません。\`REPORTED\`

## 3. いくらかかるか

原文は、実際に使ったモデル名も、月間の呼び出し量も書いていない。以下は公開のリスト価格による仮定の試算帯で、Block の実測した請求ではない。

記事が数えているのは merge された修正です。トークンではありません。下の量は私の仮定です。\`INFERRED\`

- 30 日の月に修正 50 件。記事は 11 月中旬から 2026-12-12 までに 47 件を merge したと書きます。おおよそ 4 週です。50 は、その数を計算機の 30 日へ伸ばしたものです。\`INFERRED\`
- ループ全体で 1 本の合計です。人ごとの合計ではありません。サポート役の雑談は入れていません。バグがなかった 30 分ごとの空回りも入れていません。それらを外すと、実際の月は高くなり得ます。回数は持っていません。\`INFERRED\`
- Lean、1 件あたり。Healer は 25 ターン、入力 8,000、出力 600。Dispatcher のレビューは 6 ターン、入力 6,000、出力 400。1 件は入力 236,000、出力 17,400。50 件で入力 11,800,000、出力 870,000。
- Heavy、1 件あたり。Healer は 60 ターン、入力 40,000、出力 1,200。Dispatcher は 12 ターン、入力 20,000、出力 600。1 件は入力 2,640,000、出力 79,200。50 件で入力 132,000,000、出力 3,960,000。

価格は 2026-12-21 に検証済みのリスト価格です。短いコンテキストの段、キャッシュ読み取り比率 0、バッチ比率 0。キャッシュ書き込みは入れていません。計算機の 1 か月は 30 日です。\`CALCULATED\`

モデルによっては、1 回の入力が 100,000 トークンを超えると単価が変わります。各月は、その線より下の呼び出しへ折っています。

| 帯 | 1 日の呼び出し | 1 回の入力 | 1 回の出力 | 月間の入力トークン | 月間の出力トークン |
| --- | --- | --- | --- | --- | --- |
| Lean | 5 | 78,667 | 5,800 | 11,800,050 | 870,000 |
| Heavy | 50 | 88,000 | 2,640 | 132,000,000 | 3,960,000 |

Lean の設計上の入力は 11,800,000 トークンでした。上の行は 50 トークン多く、1 日 5 回、1 回 78,667 が、どれも 100,000 未満に収まります。この 50 トークンは、表の 1 セントも動かしません。Heavy は入力 132,000,000、出力 3,960,000 に一致します。\`CALCULATED\`

行は、検証済みの短いコンテキストのリスト価格です。同じ値段の名前は同じ行です。Heavy の高い順です。

| モデル | Lean | Heavy |
| --- | --- | --- |
| Claude Fable 5.2、または GPT-6.3 astra | US$129.20 | US$1214.40 |
| Claude Opus 5.5、または Gemini 4 Carbon | US$64.60 | US$607.20 |
| Claude Sonnet 5.5、または GPT-6.2 sol | US$32.30 | US$303.60 |
| grok-4.7、入力 200,000 未満 | US$28.82 | US$287.76 |
| Gemini 3.8 Flash、2027-01-01 から | US$24.23 | US$227.70 |
| GPT-6.1 terra | US$16.15 | US$151.80 |
| Gemini 3.8 Flash、2026-12-31 まで | US$12.11 | US$113.85 |
| deepseek-flash、peak | US$4.58 | US$44.35 |
| deepseek-flash、off-peak | US$2.29 | US$22.18 |
| Claude Haiku 5.5、入力 100,000 以内、または GPT-6 Luna | US$1.62 | US$15.18 |

Haiku は 100,000 以内のリスト価格、grok-4.7 は 200,000 未満のリスト価格です。入力した 1 回が、どれも 100,000 トークン未満だからです。Peak の 100 万トークンあたりのリスト価格は、off-peak の 2 倍です。エンジニアの時間は記事にないので、ここにもありません。\`CALCULATED\`

**自分の数字で。** [計算機](/ja/calculator/)を開きます。「ひとりの日常」から始めると、バッチ比率は 0 のままです。そのあとキャッシュ読み取り比率を 0 にします。Lean の Fable の行は、1 日 5 回、入力 78,667、出力 5,800 です。リスト価格は US$129.20 です。Heavy の行は 50、88,000、2,640 に変えます。同じモデルで US$1214.40 です。それから別のモデルを選びます。「ひとりの日常」が最初に持つ 25 回は、このループではありません。

## 4. どこで壊れるか

記事が語る失敗は、悪い修正が 1 つと、見落としが 1 つです。

悪い修正は updater です。Buzz がリリースを一度ダウンロードすると、その後は確認をやめました。最初の Update は、キャッシュ済みの古い build を入れました。新しいものは 2 回目だけが取りました。Healer の最初の修正は、入れる前に新しい build を探し、テストは通りました。Dispatcher は、Healer が書いていない場合を試しました。ディスク上の build が、release feed の build より新しい場合です。

> The patch installed the older one, because it only checked that the versions were different (\`!==\`), not that the offered one was newer.

この 1 文は記事のものです。Healer はその後、より新しい版だけを入れるようにし、その場合のテストを足しました。修正は報告から約 4 時間で merge されました。うち 2 時間は triage、20 分は修正とレビューです。1.0.13 の beta に入ったとき、Healer は報告者へ、もう一度だけ 2 回更新が必要だと伝えました。修正を入れたのが、古い updater だったからです。\`REPORTED\`

見落とし：Healer も dispatcher もリリースを確認します。Healer の確認は、preview build を 1 日見ませんでした。\`REPORTED\`

範囲：merge された 47 件のうち 43 件は、単一リポジトリのデスクトップのバグで、Healer はマシン上で再現し、テストし、確認できました。残りは止まります。記事の区分は、製品か設計の判断、エージェントが持たない production の資格情報かログ、実機か長いネイティブのセッション、そしてより大きい複数リポジトリか権限に触れる変更です。そこでは Healer がコードをたどり、選択肢を並べ、人に渡して止まります。\`REPORTED\`

Healer は、チームが決めるより速く修正を書きます。記事で遅かったのは人の手順です。Triage から Backlog へ移すこと、pull request をレビューすること、変更が UX か設計に触れるとき、または 2 つの案が同じように見えるときに選ぶことです。20 の上限は dispatcher の指示の 1 行です。記事は、次に明らかなバグを自分で Backlog へ移したいこと、Healer に pull request を書く前に設計の質問をさせたいこと、を書いています。これは計画であり、第 2 節のループではありません。\`REPORTED\`

| 何が起きたか | 記事がすでにしていること | 私が足すこと |
| --- | --- | --- |
| Updater は、バージョン文字列が違うことを入れる理由にした | Dispatcher が抜けていた場合を試した。修正はより新しい版だけを入れ、テストがある | 最初の merge の前に、順序のある比較をテストへ入れる。\`INFERRED\` |
| Preview build を 1 日見なかった | 記事はその見落としを書いている。新しい警報は書いていない | 何も見なかった周回を数える。悪いパッチが merge されなくても、preview build を 1 日見逃すのは dispatcher の失敗。\`INFERRED\` |
| 放っておくと Healer はチケットを全部取る | Dispatcher は 20 で止まり、Healer の前に人が triage する | その 20 はエージェントの指示の 1 行。数字は人が持つ。\`INFERRED\` |

## 5. 誰が何をしてよいか

| 手順 | してよい | してはいけない |
| --- | --- | --- |
| サポートのエージェント | #feedback に返信し、Triage にチケットを作る | コードを push する、pull request を開く |
| Dispatcher | 多くて 20 件を取り、Healer に渡し、修正を壊しに行く | Merge する |
| Healer | 自分の worktree で再現し、draft pull request を開く | Merge する、または公開ビルドが修正を含む前に報告者へ直ったと伝える |
| 人 | 本当のバグを Triage から Backlog へ移す、pull request を承認する、スレッドで向きを変える | - |

Merge は人に残します。記事は、pull request を毎回人が承認し、チェックが通ってから merge する、と書きます。Dispatcher が修正を壊しに行くことは、その承認ではありません。もう 1 つの人の関門はもっと前です。本当のバグが Triage から Backlog へ移ってから、Healer は始めてよい。\`REPORTED\`

ビルドを出すことは、このループの外です。Healer は、公開ビルドが修正を含んでから、報告者に直ったと伝えます。\`REPORTED\`

## 6. 確度

| ラベル | ここでの意味 |
| --- | --- |
| \`REPORTED\` | Block の記事がそう書いている。著者を書き、ページを貼る。Updater の節で 1 文だけ引用する。それ以外は引用しない。 |
| \`CALCULATED\` | 検証済みリスト価格の算術。入力は第 3 節にある。 |
| \`REPRODUCED\` | この記事のためにやり直した。日付を書く。 |
| \`INFERRED\` | 私の仮定か、私が足した歯止め。記事はそう書かない。 |

2026-12-23、このリポジトリのテストは、第 3 節の金額をすべて、2026-12-21 に検証済みの価格ファイルと照合しました。計算機と同じコスト関数、キャッシュ読み取り比率 0、バッチ比率 0 です。\`REPRODUCED\` Buzz は動かしていません。Updater のバグもやり直していません。47 は彼らの数であり、私の数えではありません。

## 7. 持って帰れるチェックリスト

このチェックリストは、このサイトで整理した雛形です。Block の原文の複製ではありません。自分の仕事へ複製してかまいません。商用でもかまいません。このページの残りは、サイトの[条項](/ja/terms/)に従います。

\`\`\`
1. バージョンは順序で比べる。文字列が違うことは、入れる理由にならない。ディスク上の build の方が新しければ、置き換えない。
2. パッチを書く役は、自分をレビューしない。別の役が壊しに行く。作者が書いていない場合も含む。
3. 人が merge する。エージェントが通したことは merge ではない。
4. 自動で直すのは、1 つのリポジトリでローカルのテストにより再現できるバグだけ。設計の選択、production のログ、実機、複数リポジトリの変更は、人を待って止まる。
5. Preview build の見逃しは、悪いパッチが merge されなくても dispatcher の失敗。空回りの周回を数える。
6. 信頼できない報告を読むエージェントは、コードを push できない。
\`\`\`

## 8. 再訪の記録

- **2026-12-23。** 初版。その日に記事を読んだ。[Autohealing Buzz, inside Buzz](https://engineering.block.xyz/blog/autohealing-buzz-inside-buzz)。公開日 2026-12-12。著者は Diem Nguyen と Lucas Isaza。記事が覆うのは 11 月中旬から 2026-12-12 まで。これよりあとの Block の記事は、このページにない。モデルの混合とトークン数は、まだ仮定です。

Block がモデルの混合、月間の量、または人による merge の変更を公開したら、1 行足します。誤りがあれば [hello@harborclaw.ai](mailto:hello@harborclaw.ai) へ。`,
  },
};
