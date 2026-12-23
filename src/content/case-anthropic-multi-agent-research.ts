// Case 03: Anthropic's multi-agent Research system. The 15× ratio is REPORTED.
// Every dollar is CALCULATED from data/api-pricing.json in tests/cases.test.ts.
export const RESEARCH_CASE = {
  slug: 'anthropic-multi-agent-research',
  published: '2026-12-23',
  updated: '2026-12-23',
  title: { en: 'Anthropic multi-agent research', 'zh-tw': '多 agent 研究：15 倍 token', ja: 'Anthropic のマルチエージェント研究' },
  description: {
    en: 'A lead agent fans out to subagents. The post says about 15x the tokens of one chat, and it names no monthly volume. The band is list price, not a bill.',
    'zh-tw': 'Anthropic 的多 agent 研究：lead 與子 agent、約 15 倍 token、重複搜尋。月費是公開牌價的假設帶，不是實測帳單。',
    ja: 'マルチエージェントの研究は、1回のチャットの約15倍のトークンを使う。月間の量は書いていない。リスト価格の仮定。',
  },
  ogZh: { subtitle: '人看的是上線前的測試，不是每一則查詢。token 約 15 倍。公開牌價的假設帶，不是實測帳單。' },
  card: {
    en: {
      build: ['A lead agent plans the query and spawns subagents', 'Each subagent searches in its own context and returns a short note', 'People test outputs before launch. A live query has no approver in the post'],
      cost: { value: 'US$0.01–18.00', unit: 'a month, calculated', note: 'One chat-shaped call a day, and the same month at 15× tokens. List price. The post names no monthly volume. This is not an Anthropic bill.' },
      guards: ['Each subagent gets a different question, or they repeat the search', 'The effort rules need a token budget a person can change', 'Research tools stay read-only'],
    },
    'zh-tw': {
      build: ['Lead agent 規劃問題，並派出子 agent', '每個子 agent 在自己的 context 裡搜尋，交回短摘記', '上線前有人測輸出。原文沒有寫每一則查詢都有人核准'],
      cost: { value: 'US$0.01–18.00', unit: '每月，計算值', note: '每天一則聊天形狀的呼叫，以及同一個月的 15 倍 token。牌價。原文沒有月查詢量。這不是 Anthropic 的帳單。' },
      guards: ['每個子 agent 要有不同的問題，不然會重複搜尋', '努力刻度旁邊要有人能改的 token 上限', '研究工具維持唯讀'],
    },
    ja: {
      build: ['リードが計画し、サブエージェントを出す', '各サブエージェントは自分の context で検索し、短いメモを返す', '公開前に人が出力を試す。本番の1件ごとに承認者は書かれていない'],
      cost: { value: 'US$0.01–18.00', unit: '月額、計算値', note: '1日1件のチャット形。同じ月を15倍のトークンでも置く。リスト価格。月間の量は原文にない。Anthropic の請求書ではない。' },
      guards: ['サブエージェントごとに問いを分ける。同じ検索は失敗', '努力の目安の横に、人が変えられるトークン上限', '研究のツールは読み取り専用のまま'],
    },
  },
  body: {
    en: `This is the multi-agent system behind Claude's Research feature, as Anthropic described it. I do not work for Anthropic. What follows is one post, plus list prices from this site. I did not run their agents.

**Source.** Jeremy Hadfield, Barry Zhang, Kenneth, Florian Scholz, Jeremy Fox, and Daniel Ford, Anthropic, [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), published 2025-06-13, read 2026-12-23. The page records a modification on 2026-12-22. I did not diff that edit. Kenneth has no surname on the contributors line. The page's own JSON-LD names the organization Anthropic as the author. \`REPORTED\`

Each claim carries one of four labels. Section 6 explains them.

## 1. The 30-second verdict

**Skip it if** the job is a cheap or low-latency question you ask every day. The post says this shape burns tokens, and it fits only when the answer is worth the extra spend.

**Copy the shape if** the question splits into parallel searches, one context window is not enough, and you can pay about 15× the tokens of one chat.

- The feature searches the web, Google Workspace, and integrations. \`REPORTED\`
- A live query, as the post describes it, goes from the user to the lead agent to subagents and back. It does not stop for a person. \`REPORTED\`
- Monthly query volume: not published. The dollars in section 3 are not an Anthropic bill.

## 2. How it is put together

The post calls the shape an orchestrator-worker pattern. The lead agent coordinates. Subagents work in parallel, each in its own context window, then compress what they found and hand it back. The lead writes the answer. \`REPORTED\`

\`\`\`
user question
  -> lead agent plans
  -> subagents search in parallel, each in its own context
  -> short notes back to the lead
  -> lead writes the answer
  -> the user reads it
development: people test the outputs
\`\`\`

1. **Lead agent.** It reads the question, plans, decides how many subagents to spawn, and gives each one an objective, an output format, the tools and sources to use, and a boundary. It uses extended thinking as a scratchpad for that plan. In production it waits for a set of subagents to finish before it continues. It cannot steer them in the middle of a search. \`REPORTED\`
2. **Subagents.** They search, often with several tools at once, then return a compressed note. The post also describes storing work outside the chat and passing a short reference back, so the lead does not recopy a long document. For a long conversation, an agent can summarize a finished phase into external memory and start a fresh subagent. \`REPORTED\`
3. **A person, in evaluation.** People testing the system catch failures the automatic judge misses. The post does not describe an approver on each live answer. The human gate in the post sits in evaluation, before and around the launch, not on the path of one query. \`REPORTED\`

On an internal research eval, a lead of Claude Opus 4 with Claude Sonnet 4 subagents scored 90.2% higher than a single Claude Opus 4 agent. One example in the post: listing the board members of every Information Technology company in the S&P 500. The multi-agent run split the work. The single agent searched in sequence and did not finish. Opus 4 and Sonnet 4 are Not listed on this site's price table, so section 3 does not price them. \`REPORTED\`

Two speed choices are in the post. The lead starts 3–5 subagents in parallel instead of one after another. Each subagent calls 3 or more tools in parallel. The post says those changes cut research time by up to 90% on complex queries. The appendix separates this read-only research path from agents that change state as they go. \`REPORTED\`

They point at example prompts in their Cookbook. This page does not copy those prompts.

## 3. What it costs

The original post does not publish a monthly query volume. The band below is an assumption at public list price, not a measured Anthropic bill.

> In our data, agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats.

That sentence is theirs. The "about" is theirs too. The table below takes an assumed chat shape and multiplies both sides by 15 exactly. It does not price the 4× line. \`REPORTED\`

The post does not count tokens per chat. The shape below is mine. I took one call from this site's Solo daily preset, 2,000 input tokens and 600 output tokens, and called that a chat. Fifteen times that is 30,000 input and 9,000 output. \`INFERRED\`

- 30 research queries in a 30-day month, one a day. The post has no monthly count. One a day is a seat I can type into the calculator, not their traffic. \`INFERRED\`
- The same 30 days at the chat shape, so the 1× column and the 15× column share a calendar. \`INFERRED\`

The prices are the verified list price from 2026-12-21, on the short-context tier, with cache-read share 0 and batch share 0. Cache write is not applied. The calculator's month is 30 days. Each typed call stays under 100,000 input tokens. \`CALCULATED\`

| Field | Chat | 15× |
| --- | --- | --- |
| Calls a day | 1 | 1 |
| Input per call | 2,000 | 30,000 |
| Output per call | 600 | 9,000 |
| Month input | 60,000 | 900,000 |
| Month output | 18,000 | 270,000 |

Month input and month output are exactly 15× the chat column. \`CALCULATED\`

Rows are the verified short-context list prices. Where two names share both prices, they share a row. Heaviest 15× column first. A printed chat cent times 15 is not always the printed 15× cent, because each figure is rounded to the cent on its own. Haiku prints US$0.01 and US$0.23.

| Model | Chat month | 15× month |
| --- | --- | --- |
| Claude Fable 5.2, or GPT-6.3 astra | US$1.20 | US$18.00 |
| Claude Opus 5.5, or Gemini 4 Carbon | US$0.60 | US$9.00 |
| Claude Sonnet 5.5, or GPT-6.2 sol | US$0.30 | US$4.50 |
| grok-4.7, under 200,000 input tokens | US$0.23 | US$3.42 |
| Gemini 3.8 Flash, from 2027-01-01 | US$0.23 | US$3.38 |
| GPT-6.1 terra | US$0.15 | US$2.25 |
| Gemini 3.8 Flash, until 2026-12-31 | US$0.11 | US$1.69 |
| deepseek-flash, peak | US$0.04 | US$0.59 |
| deepseek-flash, off-peak | US$0.02 | US$0.30 |
| Claude Haiku 5.5 at or under 100,000, or GPT-6 Luna | US$0.01 | US$0.23 |

Haiku uses the at-or-under-100,000 list price, and grok-4.7 uses the under-200,000 list price, because each typed call has fewer than 100,000 input tokens. The peak list price per million tokens is twice the off-peak list price. \`CALCULATED\`

**Try your own numbers.** Open the [calculator](/en/calculator/). Start from Solo daily, so the batch share stays 0, then set the cache-read share to 0. For the chat month, set 1 call a day, 2,000 input tokens and 600 output tokens. Fable's list price is US$1.20. For the 15× month, change the input to 30,000 and the output to 9,000. The same model is US$18.00. Then pick another model. Solo daily's own 25 calls are not this month.

## 4. Where it breaks

The post names three failures I can point at, plus the bias a person noticed.

Early agents kept going after they already had enough, wrote search queries that were too long, and picked the wrong tool. The team saw this by replaying the real prompts and tools in their Console. Early versions also spent too many subagents on simple questions. \`REPORTED\`

Vague delegation made subagents repeat each other. A short instruction such as "research the semiconductor shortage" was not enough. In one run, one subagent studied the 2021 automotive chip crisis while two others duplicated a search of 2025 supply chains. The post's rule after that: every subagent gets an objective, an output format, tools and sources, and a boundary. \`REPORTED\`

A bad tool description can send the agent down a completely wrong path. They built a tool-testing agent that uses a flawed tool and rewrites the description. The post says the new descriptions cut task completion time by 40% for later agents. \`REPORTED\`

Human testers saw a source bias the automatic judge did not. Early agents preferred SEO-optimized content farms over academic PDFs or personal blogs. Adding source-quality rules to the prompt is what the post says changed that. \`REPORTED\`

The effort rules they wrote into the prompt: a fact is 1 agent and 3–10 tool calls; a comparison is 2–4 subagents and 10–15 calls each; complex research can pass 10 subagents, with the work split. \`REPORTED\`

| What went wrong | What the post already does | What I would add |
| --- | --- | --- |
| Subagents repeated the same search | The lead must hand over an objective, a format, sources, and a boundary | Give each subagent a different year or source list. Two identical queries fail the run. \`INFERRED\` |
| The agent kept searching after it had enough | Effort rules in the prompt, scaled to the question | Put a token budget next to those rules, and let a person change the number. \`INFERRED\` |
| A vague tool description took the agent off the path | A tool-testing agent rewrote descriptions. Later tasks finished 40% faster | One tool, one job. If the description can be read as a second job, rewrite it before the run. \`INFERRED\` |

The lead waits for each set of subagents and cannot steer a search that has already started. A stuck subagent holds the whole query. The post treats async handoff as future work, with its own coordination cost. A budget still has to stop that wait. \`INFERRED\`

## 5. Who may do what

| Step | May do | May not do |
| --- | --- | --- |
| Lead agent | Plan, spawn subagents, write the answer | Approve its own answer. The post does not give it that gate |
| Subagent | Search in its own context, return a short note | Spend an unbounded number of calls. The prompt carries the effort rules |
| A person, in evaluation | Test outputs, catch bias and bad answers the judge misses | The post does not put this person on each live query |
| The user | Read the answer and decide what to do with it | The post does not say the product waits for the user before it shows the answer |

Research tools in this path stay read-only. The appendix says a research task does not change the environment the way a workflow that writes state does. A tool that writes, pays, sends, or deletes is outside the path the post describes. \`REPORTED\`

Deploys use rainbow releases: old and new versions run together, and traffic moves gradually, so a query already in flight is not cut over mid-search. That is an engineering control, not a human approval. \`REPORTED\`

The fan-out is the billing risk. Three to five subagents, each calling several tools, is the speed choice in the post. Nothing in the post caps the dollar spend of one user. The cap I would keep is a person-owned token budget, plus read-only tools, so a loose prompt cannot fan out into a write action. \`INFERRED\`

## 6. How sure I am

| Label | What it means here |
| --- | --- |
| \`REPORTED\` | The Anthropic post says so. I name the contributors and link the page. One sentence, in the cost section, is quoted. Nothing else is. |
| \`CALCULATED\` | Arithmetic on the verified list prices. The inputs are in section 3. |
| \`REPRODUCED\` | Run again for this article, with the date. |
| \`INFERRED\` | My assumption or my extra guard. The post does not say it. |

On 2026-12-23 the tests in this repository checked every dollar figure in section 3 against the price file verified on 2026-12-21, using the calculator's own cost function, with cache-read share 0 and batch share 0. \`REPRODUCED\` I did not run Research. I did not re-run the 90.2% eval. The 15× figure is their ratio, applied to a chat shape I chose.

## 7. Take this checklist

This checklist is a template I wrote for this site. It is not copied from the Anthropic post. You may copy it into your own work, commercial or not. The rest of this page stays under the site [terms](/en/terms/).

\`\`\`
1. Cap the fan-out before the first query. Write the maximum subagents and tool calls where a person can change the number.
2. Give each subagent a different question, year, or source list. Two identical searches are a failed split.
3. Stop when the evidence is enough. A rule that only says to keep going needs a token budget next to it.
4. One tool, one job, one description. If the description can be read as a second job, rewrite it before the run.
5. Research tools stay read-only. A tool that writes, pays, sends, or deletes waits for a person.
6. Price the 15× shape in the calculator before the fan-out is turned on. The post's 15× is tokens. Your printed cents are a separate rounding.
\`\`\`

## 8. Revisit log

- **2026-12-23.** First version. I read the post that day: [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), published 2025-06-13, contributors Jeremy Hadfield, Barry Zhang, Kenneth, Florian Scholz, Jeremy Fox, and Daniel Ford. The page records a modification on 2026-12-22. Opus 4 and Sonnet 4 are still not on the price table. The chat shape and the one-query-a-day volume are still assumptions.

I will add a line if Anthropic publishes the monthly volume, the token counts behind the 15× ratio, or a human gate on live queries. If you spot a mistake, write to [hello@harborclaw.ai](mailto:hello@harborclaw.ai).`,

    'zh-tw': `這是 Anthropic 寫的 Claude Research 多 agent 系統。我不在 Anthropic 工作。下面只用他們的一篇文章，加上本站的牌價。我沒有跑過他們的 agent。

**出處。** Jeremy Hadfield、Barry Zhang、Kenneth、Florian Scholz、Jeremy Fox、Daniel Ford，Anthropic，[How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)，發布日 2025-06-13，取用日 2026-12-23。頁面記錄 2026-12-22 有一次修改。我沒有對過那次差異。Kenneth 在貢獻者那一行沒有姓。頁面自己的 JSON-LD 把作者寫成組織 Anthropic。\`REPORTED\`

每個說法後面有一種證據標籤，一共四種。第 6 節說明。

## 1. 三十秒結論

**不適合**：每天問的便宜問題，或不能等的短問答。原文說這個形狀很燒 token，只有答案值回那個花費時才划算。

**適合照做**：問題能拆成平行的搜尋，一個 context window 不夠，而且你付得起大約 15 倍於一則聊天的 token。

- 這個功能搜尋網頁、Google Workspace，以及接上的整合。\`REPORTED\`
- 原文描述的一則線上查詢，從使用者到 lead agent 到子 agent，再回到使用者。中間沒有停下來等人。\`REPORTED\`
- 月查詢量：原文沒有。第 3 節的金額不是 Anthropic 的帳單。

## 2. 怎麼組起來的

原文把這個形狀叫做 orchestrator-worker。Lead agent 負責協調。子 agent 平行工作，各自有自己的 context window，再把找到的東西壓短交回。Lead 寫最終答案。\`REPORTED\`

\`\`\`
使用者的問題
  -> lead agent 規劃
  -> 子 agent 平行搜尋，各自用自己的 context
  -> 短摘記交回 lead
  -> lead 寫答案
  -> 使用者閱讀
開發期：人測試輸出
\`\`\`

1. **Lead agent。** 它讀問題、規劃、決定派幾個子 agent，並給每個子 agent 目標、輸出格式、要用的工具和來源，以及邊界。規劃時它用 extended thinking 當草稿。上線後，它等一組子 agent 做完才繼續。搜尋進行到一半時，它不能把子 agent 拉回來。\`REPORTED\`
2. **子 agent。** 它們搜尋，常常一次叫好幾個工具，然後交回壓短的摘記。原文也寫到把工作存到對話外面，只把短的參照交回，這樣 lead 不必把長文件再抄一遍。長對話裡，agent 可以把做完的一段摘要進外部記憶，再起一個新的子 agent。\`REPORTED\`
3. **人，在評測裡。** 人測系統時，會抓到自動評審漏掉的失敗。原文沒有描述每一則線上答案都有人核准。原文裡的人手關卡在評測，在上線前後，不在單一查詢的路上。\`REPORTED\`

內部研究評測上，lead 用 Claude Opus 4、子 agent 用 Claude Sonnet 4，比單一個 Claude Opus 4 高 90.2%。原文的一個例子是列出 S&P 500 裡每家資訊科技公司的董事。多 agent 把工作拆開。單一 agent 依序搜尋，沒有做完。Opus 4 和 Sonnet 4 在本站牌價表上是未記載，所以第 3 節不替它們計價。\`REPORTED\`

原文寫了兩個換速度的選擇。Lead 一次平行派出 3 到 5 個子 agent，而不是一個做完再一個。每個子 agent 一次平行呼叫 3 個或更多工具。原文說，這些改動讓複雜查詢的研究時間最多降下 90%。附錄把這條唯讀的研究路徑，和會沿路改狀態的 agent 分開。\`REPORTED\`

他們指向 Cookbook 裡的範例 prompt。這一頁不抄那些 prompt。

## 3. 花多少錢

原文未公開月查詢量，以下為公開牌價假設帶，非 Anthropic 實測帳單。

> In our data, agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats.

這一句是他們的。「about」也是他們的。下面的表拿一個假設的聊天形狀，把兩邊都正好乘上 15。4 倍那一條不另計價。\`REPORTED\`

原文沒有數一則聊天有多少 token。下面的形狀是我設的。我拿本站「一人日常」情境的一次呼叫，輸入 2,000、輸出 600，把它當成一則聊天。15 倍是輸入 30,000、輸出 9,000。\`INFERRED\`

- 30 天的一個月設成 30 則研究查詢，每天一則。原文沒有月數量。每天一則是我打得進計算機的座位，不是他們的流量。\`INFERRED\`
- 同樣的 30 天也放一欄聊天形狀，讓 1 倍和 15 倍共用一個日曆。\`INFERRED\`

價格是 2026-12-21 已驗證的牌價，短上下文那一檔，快取讀取佔比 0，batch 佔比 0。不套快取寫入。計算機的一個月是 30 天。每一次輸入都低於 100,000 token。\`CALCULATED\`

| 欄 | Chat | 15× |
| --- | --- | --- |
| 每天呼叫 | 1 | 1 |
| 每次輸入 | 2,000 | 30,000 |
| 每次輸出 | 600 | 9,000 |
| 當月輸入 | 60,000 | 900,000 |
| 當月輸出 | 18,000 | 270,000 |

當月輸入和當月輸出正好是聊天那一欄的 15 倍。\`CALCULATED\`

各列是已驗證的短上下文牌價。兩個名字兩邊同價，就同一列。15 倍那一欄從高到低。印出來的聊天金額乘 15，不一定等於印出來的 15 倍金額，因為每一格各自四捨五入到一美分。Haiku 印的是 US$0.01 和 US$0.23。

| 模型 | 聊天月 | 15× 月 |
| --- | --- | --- |
| Claude Fable 5.2，或 GPT-6.3 astra | US$1.20 | US$18.00 |
| Claude Opus 5.5，或 Gemini 4 Carbon | US$0.60 | US$9.00 |
| Claude Sonnet 5.5，或 GPT-6.2 sol | US$0.30 | US$4.50 |
| grok-4.7，輸入低於 200,000 | US$0.23 | US$3.42 |
| Gemini 3.8 Flash，2027-01-01 起 | US$0.23 | US$3.38 |
| GPT-6.1 terra | US$0.15 | US$2.25 |
| Gemini 3.8 Flash，至 2026-12-31 | US$0.11 | US$1.69 |
| deepseek-flash，peak | US$0.04 | US$0.59 |
| deepseek-flash，off-peak | US$0.02 | US$0.30 |
| Claude Haiku 5.5，輸入在 100,000 以內，或 GPT-6 Luna | US$0.01 | US$0.23 |

Haiku 用的是 100,000 以內的牌價，grok-4.7 用的是低於 200,000 的牌價，因為每一次輸入都少於 100,000 token。Peak 的每百萬 token 牌價是 off-peak 的兩倍。\`CALCULATED\`

**換成你的數字。** 打開[計算機](/zh-tw/calculator/)。從「一人日常」開始，batch 佔比才會停在 0，再把快取讀取佔比設為 0。聊天月：每天 1 次、輸入 2,000、輸出 600。Fable 的牌價是 US$1.20。15 倍月：把輸入改成 30,000、輸出改成 9,000。同一模型是 US$18.00。然後改選別的模型。「一人日常」原本的 25 次不是這個月。

## 4. 會在哪裡壞

原文點名三個我指得出的失敗，加上人眼看到的來源偏差。

早期的 agent 在已經夠用之後還繼續找，搜尋詞寫得太長，也選錯工具。團隊用真實的 prompt 和工具在 Console 裡重放，才看到這些。早期版本也會在簡單問題上派太多子 agent。\`REPORTED\`

含糊的分工讓子 agent 互相重複。一句「research the semiconductor shortage」不夠。有一次，一個子 agent 去看 2021 的車用晶片危機，另外兩個重複查 2025 的供應鏈。原文後來的規則是：每個子 agent 都要有目標、輸出格式、工具和來源，以及邊界。\`REPORTED\`

工具描述寫壞，會把 agent 帶上完全錯誤的路。他們做了一個工具測試 agent，拿有問題的工具去用，再改寫描述。原文說，新描述讓後來的 agent 把任務完成時間降下 40%。\`REPORTED\`

人眼測試看到自動評審沒看到的來源偏差。早期 agent 偏向 SEO 內容農場，不偏向學術 PDF 或個人部落格。原文說，是在 prompt 裡加上來源品質的規則之後，這個偏向才改過來。\`REPORTED\`

他們寫進 prompt 的努力刻度：查事實是 1 個 agent、3 到 10 次工具呼叫；比較是 2 到 4 個子 agent、各 10 到 15 次；複雜研究可以超過 10 個子 agent，工作要拆開。\`REPORTED\`

| 出了什麼問題 | 原文已經做的 | 我會加上的 |
| --- | --- | --- |
| 子 agent 重複同一個搜尋 | Lead 必須交出目標、格式、來源和邊界 | 每個子 agent 給不同的年份或來源清單。兩次相同的查詢，這次運行算失敗。\`INFERRED\` |
| 已經夠了還繼續搜 | Prompt 裡的努力刻度，依問題縮放 | 在那些規則旁邊放 token 上限，並讓人能改那個數字。\`INFERRED\` |
| 含糊的工具描述把 agent 帶離正路 | 工具測試 agent 改寫了描述。後來的任務快了 40% | 一個工具只做一件事。描述若能讀成第二件事，運行前先改寫。\`INFERRED\` |

Lead 會等每一組子 agent，已經開始的搜尋它拉不回來。一個卡住的子 agent 拖住整則查詢。原文把非同步交接寫成以後的工作，而且它自己也有協調成本。預算仍得能停住這段等待。\`INFERRED\`

## 5. 誰可以做什麼

| 步驟 | 可以做 | 不可以做 |
| --- | --- | --- |
| Lead agent | 規劃、派出子 agent、寫答案 | 核准自己的答案。原文沒有給它這道關卡 |
| 子 agent | 在自己的 context 裡搜尋，交回短摘記 | 無上限地呼叫。努力刻度寫在 prompt 裡 |
| 人，在評測裡 | 測試輸出，抓住評審漏掉的偏差和壞答案 | 原文沒有把這個人放在每一則線上查詢上 |
| 使用者 | 讀答案，並決定拿它做什麼 | 原文沒有說產品會等使用者點頭才把答案顯示出來 |

這條路徑上的研究工具維持唯讀。附錄說，研究任務不會像會寫入狀態的 workflow 那樣改變環境。會寫入、付款、送出或刪除的工具，不在原文描述的這條路徑上。\`REPORTED\`

部署用 rainbow release：舊版和新版一起跑，流量慢慢移過去，所以已經在跑的查詢不會在搜尋中途被切換。那是工程控制，不是人的核准。\`REPORTED\`

扇出是帳單風險。一次 3 到 5 個子 agent、每個再叫好幾個工具，是原文裡換速度的選擇。原文沒有限制一個使用者能花多少錢。我會留下的上限是人持有的 token 預算，加上唯讀工具，這樣鬆掉的 prompt 不能扇出成寫入動作。\`INFERRED\`

## 6. 我有多確定

| 標籤 | 在這裡的意思 |
| --- | --- |
| \`REPORTED\` | Anthropic 的原文這樣寫。我寫出貢獻者並附上頁面。費用那一節引用一句。除此之外不引。 |
| \`CALCULATED\` | 用已驗證牌價做的算術。輸入在第 3 節。 |
| \`REPRODUCED\` | 為了這篇文章重跑過，並寫上日期。 |
| \`INFERRED\` | 我的假設，或我多加的防線。原文沒有說。 |

2026-12-23，本 repo 的測試拿第 3 節的每一筆金額，對上 2026-12-21 已驗證的價格檔，用的是計算機自己的成本函式，快取讀取佔比 0，batch 佔比 0。\`REPRODUCED\` 我沒有跑 Research。我也沒有重跑那個 90.2% 的評測。15 倍是他們的比例，套在我選的聊天形狀上。

## 7. 這份清單可以直接拿走

這份檢查清單是本站整理的範本，不是從 Anthropic 原文抄來的。你可以把它複製到自己的作品，商用也可以。這一頁的其他部分仍依本站[條款](/zh-tw/terms/)。

\`\`\`
1. 第一次查詢前就封住扇出。把子 agent 數量和工具呼叫的上限寫在人能改的地方。
2. 每個子 agent 給不同的問題、年份或來源清單。兩次相同的搜尋，是一次失敗的分工。
3. 證據夠了就停。只叫它繼續找的規則，旁邊要有 token 上限。
4. 一個工具、一件事、一段描述。描述若能讀成第二件事，運行前先改寫。
5. 研究工具維持唯讀。會寫入、付款、送出或刪除的工具，停下來等人。
6. 打開扇出之前，先在計算機裡對 15 倍的形狀計價。原文的 15 倍是 token。印出來的美分是另一層四捨五入。
\`\`\`

## 8. 回訪紀錄

- **2026-12-23。** 第一版。我當天讀了原文：[How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)，發布日 2025-06-13，貢獻者 Jeremy Hadfield、Barry Zhang、Kenneth、Florian Scholz、Jeremy Fox、Daniel Ford。頁面記錄 2026-12-22 有一次修改。Opus 4 和 Sonnet 4 仍不在牌價表上。聊天形狀和每天一則的用量仍是假設。

如果 Anthropic 公開了月查詢量、15 倍背後的 token 數，或在線上查詢加上人手關卡，我會補一行。發現錯誤，請寫信到 [hello@harborclaw.ai](mailto:hello@harborclaw.ai)。`,

    ja: `これは Anthropic が書いた、Claude の Research 機能のマルチエージェントです。私は Anthropic の人間ではありません。使ったのは彼らの記事 1 本と、このサイトのリスト価格だけです。彼らのエージェントは動かしていません。

**出典。** Jeremy Hadfield、Barry Zhang、Kenneth、Florian Scholz、Jeremy Fox、Daniel Ford、Anthropic、[How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)。公開日 2025-06-13、読んだ日 2026-12-23。ページは 2026-12-22 の更新を記録しています。その差分は見ていません。Kenneth は貢献者の行に姓がありません。ページ自身の JSON-LD は、著者を組織 Anthropic としています。\`REPORTED\`

各主張にはラベルが 1 つ付きます。説明は第 6 節です。

## 1. 30秒の結論

**向かないとき**：毎日の安い質問、または待てない短い問答。記事は、この形はトークンを多く使い、答えがその費用に見合うときだけ合う、と書きます。

**持って帰るなら**：問いが平行の検索に分かれ、1 つの context window では足りず、1 回のチャットの約 15 倍のトークンを払えるとき。

- この機能は、ウェブ、Google Workspace、連携先を検索します。\`REPORTED\`
- 記事が書く本番の 1 件は、利用者からリード、サブエージェント、そして利用者へ戻ります。途中で人は待ちません。\`REPORTED\`
- 月間のクエリ量：記事にない。第 3 節の金額は Anthropic の請求ではありません。

## 2. 仕組み

記事はこの形を orchestrator-worker と呼びます。リードが調整します。サブエージェントは並行して働き、それぞれ自分の context window を持ち、見つけたものを短くして返します。リードが答えを書きます。\`REPORTED\`

\`\`\`
利用者の問い
  -> リードが計画する
  -> サブエージェントが並行して検索する。context は各自
  -> 短いメモがリードへ戻る
  -> リードが答えを書く
  -> 利用者が読む
開発中：人が出力を試す
\`\`\`

1. **リード。** 問いを読み、計画し、サブエージェントを何体出すか決め、それぞれに目的、出力の形式、使うツールと情報源、境界を渡します。計画には extended thinking を下書きとして使います。本番では、一組のサブエージェントが終わるまで待ちます。検索の途中で向きを変えることはできません。\`REPORTED\`
2. **サブエージェント。** 検索します。しばしば複数のツールを一度に呼び、短いメモを返します。記事は、仕事を会話の外に置き、短い参照だけを返すことも書いています。リードが長い文書を写し直さないためです。長い会話では、終わった段階を外部メモリへ要約し、新しいサブエージェントを始められます。\`REPORTED\`
3. **人、評価の中で。** 人がシステムを試すと、自動の判定が落とす失敗に気づきます。記事は、本番の答え 1 件ごとに承認者がいるとは書いていません。記事の人の関門は評価にあり、公開の前後にあります。1 件のクエリの途中にはありません。\`REPORTED\`

内部の研究評価では、リードが Claude Opus 4、サブエージェントが Claude Sonnet 4 のとき、単体の Claude Opus 4 より 90.2% 高い、とあります。記事の例は、S&P 500 の情報技術企業すべての取締役を挙げることです。マルチエージェントは仕事を分けました。単体は順に検索し、終えませんでした。Opus 4 と Sonnet 4 はこのサイトの価格表では記載なしなので、第 3 節では値段を付けません。\`REPORTED\`

記事には、速くするための選択が 2 つあります。リードは 3 から 5 体のサブエージェントを並行して出します。1 体が終わってから次、ではありません。各サブエージェントは 3 つ以上のツールを並行して呼びます。記事は、この変更で複雑なクエリの調査時間が最大 90% 短くなった、と書きます。付録は、この読み取り専用の研究の道と、進むにつれて状態を変えるエージェントとを分けています。\`REPORTED\`

彼らは Cookbook の例示プロンプトを指しています。このページは、そのプロンプトを複製しません。

## 3. いくらかかるか

原文は月間のクエリ量を公開していない。以下は公開のリスト価格による仮定の試算帯で、Anthropic の実測した請求ではない。

> In our data, agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats.

この 1 文は記事のものです。「about」も記事のものです。下の表は、仮定したチャットの形の両側を、ちょうど 15 倍します。4 倍の行は値段にしません。\`REPORTED\`

記事は、チャット 1 回のトークンを数えていません。下の形は私の仮定です。このサイトの「ひとりの日常」の 1 回、入力 2,000、出力 600 を、チャット 1 回と置きました。15 倍は入力 30,000、出力 9,000 です。\`INFERRED\`

- 30 日の月に研究クエリ 30 件。1 日 1 件です。記事に月間の数はありません。1 日 1 件は、計算機へ打てる席であり、彼らの流量ではありません。\`INFERRED\`
- 同じ 30 日にチャットの形も置きます。1 倍と 15 倍が同じ暦を共有します。\`INFERRED\`

価格は 2026-12-21 に検証済みのリスト価格です。短いコンテキストの段、キャッシュ読み取り比率 0、バッチ比率 0。キャッシュ書き込みは入れていません。計算機の 1 か月は 30 日です。入力した 1 回は、どれも 100,000 トークン未満です。\`CALCULATED\`

| 項目 | Chat | 15× |
| --- | --- | --- |
| 1 日の呼び出し | 1 | 1 |
| 1 回の入力 | 2,000 | 30,000 |
| 1 回の出力 | 600 | 9,000 |
| 月間の入力 | 60,000 | 900,000 |
| 月間の出力 | 18,000 | 270,000 |

月間の入力と月間の出力は、チャットの列のちょうど 15 倍です。\`CALCULATED\`

行は、検証済みの短いコンテキストのリスト価格です。同じ値段が両方に付く名前は同じ行です。15 倍の列の高い順です。印字したチャットのセントを 15 倍しても、印字した 15 倍のセントにならないことがあります。各マスを別々にセントへ丸めるからです。Haiku の印字は US$0.01 と US$0.23 です。

| モデル | チャットの月 | 15× の月 |
| --- | --- | --- |
| Claude Fable 5.2、または GPT-6.3 astra | US$1.20 | US$18.00 |
| Claude Opus 5.5、または Gemini 4 Carbon | US$0.60 | US$9.00 |
| Claude Sonnet 5.5、または GPT-6.2 sol | US$0.30 | US$4.50 |
| grok-4.7、入力 200,000 未満 | US$0.23 | US$3.42 |
| Gemini 3.8 Flash、2027-01-01 から | US$0.23 | US$3.38 |
| GPT-6.1 terra | US$0.15 | US$2.25 |
| Gemini 3.8 Flash、2026-12-31 まで | US$0.11 | US$1.69 |
| deepseek-flash、peak | US$0.04 | US$0.59 |
| deepseek-flash、off-peak | US$0.02 | US$0.30 |
| Claude Haiku 5.5、入力 100,000 以内、または GPT-6 Luna | US$0.01 | US$0.23 |

Haiku は 100,000 以内のリスト価格、grok-4.7 は 200,000 未満のリスト価格です。入力した 1 回が、どれも 100,000 トークン未満だからです。Peak の 100 万トークンあたりのリスト価格は、off-peak の 2 倍です。\`CALCULATED\`

**自分の数字で。** [計算機](/ja/calculator/)を開きます。「ひとりの日常」から始めると、バッチ比率は 0 のままです。そのあとキャッシュ読み取り比率を 0 にします。チャットの月は、1 日 1 回、入力 2,000、出力 600 です。Fable のリスト価格は US$1.20 です。15 倍の月は、入力を 30,000、出力を 9,000 に変えます。同じモデルで US$18.00 です。それから別のモデルを選びます。「ひとりの日常」が最初に持つ 25 回は、この月ではありません。

## 4. どこで壊れるか

記事が指せる失敗は 3 つあり、それに人が気づいた情報源の偏りが加わります。

初期のエージェントは、足りているのに検索を続け、検索語を長くしすぎ、ツールを選び間違えました。チームは、本物のプロンプトとツールを Console で再生して、これを見ました。初期版は、簡単な問いにサブエージェントを出しすぎることもしました。\`REPORTED\`

曖昧な分担は、サブエージェントを重複させます。「research the semiconductor shortage」のような短い指示では足りませんでした。1 回の実行では、1 体が 2021 年の自動車用チップ危機を調べ、別の 2 体が 2025 年の供給網を重複して調べました。その後の記事の規則は、各サブエージェントに目的、出力の形式、ツールと情報源、境界を渡すことです。\`REPORTED\`

悪いツール説明は、エージェントをまったく違う道へ送ります。彼らは、欠陥のあるツールを使って説明を書き直す、ツール試験のエージェントを作りました。記事は、新しい説明で、その後のエージェントのタスク完了時間が 40% 短くなった、と書きます。\`REPORTED\`

人の試験は、自動の判定が見なかった情報源の偏りを見ました。初期のエージェントは、学術 PDF や個人のブログより、SEO 向けのコンテンツ農場を選びました。記事が言う変化は、プロンプトへ情報源の質の規則を足したことです。\`REPORTED\`

プロンプトへ書いた努力の目安は、事実ならエージェント 1 体とツール呼び出し 3 から 10 回、比較ならサブエージェント 2 から 4 体で各 10 から 15 回、複雑な研究はサブエージェントが 10 体を超えてもよく、仕事は分けます。\`REPORTED\`

| 何が起きたか | 記事がすでにしていること | 私が足すこと |
| --- | --- | --- |
| サブエージェントが同じ検索を繰り返した | リードは目的、形式、情報源、境界を渡す | 各サブエージェントに別の年か情報源の一覧を渡す。同じクエリが 2 つなら、その実行は失敗。\`INFERRED\` |
| 足りているのに検索を続けた | プロンプトの努力の目安。問いに合わせて縮める | その規則の横にトークン上限を置き、人が数字を変えられるようにする。\`INFERRED\` |
| 曖昧なツール説明が道を外した | ツール試験のエージェントが説明を書き直した。後のタスクは 40% 速い | ツール 1 つに仕事 1 つ。説明が 2 つ目の仕事に読めるなら、実行の前に書き直す。\`INFERRED\` |

リードはサブエージェントの各組を待ち、始まった検索の向きは変えられません。止まった 1 体が、クエリ全体を止めます。記事は非同期の引き継ぎを先の仕事として書き、それ自身にも調整の費用がある、としています。予算は、その待ちを止められる必要があります。\`INFERRED\`

## 5. 誰が何をしてよいか

| 手順 | してよい | してはいけない |
| --- | --- | --- |
| リード | 計画する、サブエージェントを出す、答えを書く | 自分の答えを承認する。記事はその関門を渡していない |
| サブエージェント | 自分の context で検索し、短いメモを返す | 呼び出しを上限なく重ねる。努力の目安はプロンプトにある |
| 人、評価の中で | 出力を試し、判定が落とす偏りと悪い答えを拾う | 記事はこの人を、本番の 1 件ごとに置いていない |
| 利用者 | 答えを読み、それで何をするか決める | 記事は、利用者がうなずくまで製品が答えを隠すとは書いていない |

この道の研究ツールは読み取り専用のままです。付録は、研究のタスクは、状態を書くワークフローのようには環境を変えない、と書きます。書く、支払う、送る、消すツールは、記事が書くこの道の外です。\`REPORTED\`

デプロイは rainbow release です。古い版と新しい版を同時に動かし、流量を少しずつ移します。すでに走っているクエリは、検索の途中で切り替わりません。これは工学上の制御であり、人の承認ではありません。\`REPORTED\`

ファンアウトが請求の危険です。サブエージェント 3 から 5 体、それぞれが複数のツールを呼ぶのが、記事の速度の選択です。記事は、1 人の利用者がいくら使えるかを封じていません。私が残す上限は、人が持つトークン予算と、読み取り専用のツールです。緩んだプロンプトが、書き込みへファンアウトしないためです。\`INFERRED\`

## 6. 確度

| ラベル | ここでの意味 |
| --- | --- |
| \`REPORTED\` | Anthropic の記事がそう書いている。貢献者を書き、ページを貼る。費用の節で 1 文だけ引用する。それ以外は引用しない。 |
| \`CALCULATED\` | 検証済みリスト価格の算術。入力は第 3 節にある。 |
| \`REPRODUCED\` | この記事のためにやり直した。日付を書く。 |
| \`INFERRED\` | 私の仮定か、私が足した歯止め。記事はそう書かない。 |

2026-12-23、このリポジトリのテストは、第 3 節の金額をすべて、2026-12-21 に検証済みの価格ファイルと照合しました。計算機と同じコスト関数、キャッシュ読み取り比率 0、バッチ比率 0 です。\`REPRODUCED\` Research は動かしていません。90.2% の評価もやり直していません。15 倍は彼らの比率であり、私が選んだチャットの形へ掛けたものです。

## 7. 持って帰れるチェックリスト

このチェックリストは、このサイトで整理した雛形です。Anthropic の原文の複製ではありません。自分の仕事へ複製してかまいません。商用でもかまいません。このページの残りは、サイトの[条項](/ja/terms/)に従います。

\`\`\`
1. 最初のクエリの前にファンアウトを封ずる。サブエージェントの数とツール呼び出しの上限を、人が変えられる場所へ書く。
2. 各サブエージェントに、別の問い、年、または情報源の一覧を渡す。同じ検索が 2 つなら、分担は失敗。
3. 証拠が足りたら止める。続けることだけを言う規則には、横にトークン上限が要る。
4. ツール 1 つ、仕事 1 つ、説明 1 つ。説明が 2 つ目の仕事に読めるなら、実行の前に書き直す。
5. 研究のツールは読み取り専用のまま。書く、支払う、送る、消すツールは、人を待つ。
6. ファンアウトをオンにする前に、15 倍の形を計算機で値段にする。記事の 15 倍はトークン。印字したセントは別の丸め。
\`\`\`

## 8. 再訪の記録

- **2026-12-23。** 初版。その日に記事を読んだ。[How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)。公開日 2025-06-13。貢献者は Jeremy Hadfield、Barry Zhang、Kenneth、Florian Scholz、Jeremy Fox、Daniel Ford。ページは 2026-12-22 の更新を記録している。Opus 4 と Sonnet 4 は、まだ価格表にない。チャットの形と、1 日 1 件の量は、まだ仮定です。

Anthropic が月間の量、15 倍の背後のトークン数、または本番クエリの人の関門を公開したら、1 行足します。誤りがあれば [hello@harborclaw.ai](mailto:hello@harborclaw.ai) へ。`,
  },
};
