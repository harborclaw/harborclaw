// Case: Andrew Ng's four agentic design patterns, from his 2024-03-20 Batch letter.
// Every dollar is CALCULATED from data/api-pricing.json in tests/cases.test.ts.
// The letter does not print the surname Ng. The title of this case does, because that is whose letter it is.
export const NG_CASE = {
  slug: 'andrew-ng-four-patterns',
  published: '2026-12-24',
  updated: '2026-12-24',
  title: {
    en: "Andrew Ng's four agentic design patterns",
    'zh-tw': '吳恩達的四個 agent 設計模式',
    ja: 'Andrew Ng の4つのエージェントパターン',
  },
  description: {
    en: "Andrew Ng's letter names four patterns and no monthly volume. The dollars are a worked example at list price, not his bill.",
    'zh-tw': '吳恩達的一封信列出四個模式，沒有月用量。金額是公開牌價的計算例，不是他的帳單。',
    ja: '4つのパターン。月間の量は書いていない。リスト価格の仮定で、請求書ではない。',
  },
  ogZh: {
    title: 'Andrew Ng 的四個 agent 設計模式',
    subtitle: '一封信列出四個模式。原文沒有月用量。公開牌價的假設帶，不是帳單。',
  },
  card: {
    en: {
      build: [
        'A letter names Reflection, Tool use, Planning, and Multi-agent collaboration',
        'The page signs Andrew. It does not print the surname Ng',
        'The dollars are a worked example at list price',
      ],
      cost: {
        value: 'US$0.03–4.80',
        unit: 'a month, calculated',
        note: 'Four worked examples, 30 days, list price. The letter names no monthly volume. This is not a bill, and it is not an Andrew Ng bill.',
      },
      guards: [
        'The letter names no monthly volume and no token counts',
        'GPT-3.5 and GPT-4 are not on this price table',
        'The 15× line is the Anthropic case, not this letter',
      ],
    },
    'zh-tw': {
      build: [
        '一封信列出 Reflection、Tool use、Planning、Multi-agent collaboration',
        '頁面署名 Andrew。頁面沒有印出姓 Ng',
        '金額是公開牌價的計算例',
      ],
      cost: {
        value: 'US$0.03–4.80',
        unit: '每月，計算值',
        note: '四個計算例，30 天，牌價。原文沒有月用量。這不是帳單，也不是 Andrew Ng 的帳單。',
      },
      guards: [
        '原文沒有月用量，也沒有 token 數',
        'GPT-3.5 和 GPT-4 不在本站牌價表',
        '15 倍那一條是 Anthropic 那篇，不是這封信',
      ],
    },
    ja: {
      build: [
        '手紙は Reflection、Tool use、Planning、Multi-agent collaboration を挙げる',
        'ページの署名は Andrew。姓の Ng は印刷されていない',
        '金額はリスト価格の計算例',
      ],
      cost: {
        value: 'US$0.03–4.80',
        unit: '月額、計算値',
        note: '4つの計算例。30日。リスト価格。月間の量は手紙にない。請求書ではなく、Andrew Ng の請求でもない。',
      },
      guards: [
        '手紙に月間の量もトークン数もない',
        'GPT-3.5 と GPT-4 はこの価格表にない',
        '15倍は Anthropic の分解であり、この手紙の数字ではない',
      ],
    },
  },
  body: {
    en: `This page takes apart one letter. Andrew Ng does not work with Harborclaw. This page is not his endorsement. I do not work for him or for DeepLearning.AI. I did not run his examples.

**Source.** Andrew Ng, the letter signed "Andrew" and filed under "Andrew's Letters" on The Batch, DeepLearning.AI. Visible heading: Agentic Design Patterns Part 1. Visible subheading: Four AI agent strategies that improve GPT-4 and GPT-3.5 performance. The page's JSON-LD headline is "Agentic Design Patterns Part 1: Four AI agent strategies that improve GPT-4 and GPT-3.5 performance", with \`datePublished\` 2024-03-20. Read 2026-12-24. [The letter](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/). The same JSON-LD names the author "Analytics DeepLearning.AI", not a person. The visible page does not print the surname Ng. I put that name in the title of this case. \`REPORTED\`

One sentence on the page names the team he says is using the patterns. I do not copy that sentence. It is about his team, not about Harborclaw. \`REPORTED\`

Each claim carries one of four labels. Section 6 explains them.

## 1. The 30-second verdict

This case is free from start to finish.

**Skip it if** you came for his token counts or a monthly volume. The letter has neither.

**Use the names if** you want the four patterns in his words, with a list-price worked example beside each one.

- The letter names Reflection, Tool use, Planning, and Multi-agent collaboration. \`REPORTED\`
- It names GPT-3.5 and GPT-4, and three HumanEval scores. It does not say which of the four patterns produced the 95.1% score. \`REPORTED\`
- Monthly volume: not on the page. The dollars in section 3 are not an Andrew Ng bill.

## 2. How it is put together

The letter gives two lists. They are not one system I ran.

Before the four names, it gives an example of an agent workflow. It says the model might take a sequence of steps: plan an outline, decide what, if any, web searches are needed, write a first draft, read that draft for unjustified arguments or extraneous information, revise, and so on. \`REPORTED\`

\`\`\`
an example in the letter, not a system I ran
  -> plan an outline
  -> decide whether a web search is needed
  -> write a first draft
  -> read the draft
  -> revise
  -> and so on
\`\`\`

After that, the letter names four patterns for categorizing agent designs. These sentences are the letter's.

> Reflection: The LLM examines its own work to come up with ways to improve it.

> Tool Use: The LLM is given tools such as web search, code execution, or any other function to help it gather information, take action, or process data.

> Planning: The LLM comes up with, and executes, a multistep plan to achieve a goal (for example, writing an outline for an essay, then doing online research, then writing a draft, and so on).

> Multi-agent collaboration: More than one AI agent work together, splitting up tasks and discussing and debating ideas, to come up with better solutions than a single agent would.

\`REPORTED\`

The letter says it will elaborate next week, and it links four later letters. This page does not summarize those later letters.

> Next week, I’ll elaborate on these design patterns and offer suggested readings for each.

\`REPORTED\`

The letter also mentions a Devin demo, then states three scores on the HumanEval coding benchmark. A diagram sits on the page. I use the prose, not numbers read off the image.

> GPT-3.5 (zero shot) was 48.1% correct. GPT-4 (zero shot) does better at 67.0%. However, the improvement from GPT-3.5 to GPT-4 is dwarfed by incorporating an iterative agent workflow. Indeed, wrapped in an agent loop, GPT-3.5 achieves up to 95.1%.

\`REPORTED\`

GPT-3.5 and GPT-4 are Not listed on this site's price table, so section 3 does not price them. The 95.1% line is a benchmark score in the letter. The letter does not tie it to one of the four patterns. \`REPORTED\`

## 3. What it costs

The letter names no monthly volume and no token counts. It names no price. The four columns below are a worked example I chose. They are list price, not a bill, and not an Andrew Ng bill.

The shapes are mine. \`INFERRED\`

- **Reflection.** The letter says the model examines its own work. I counted 2 calls a day: one to write, one to examine. 2,000 input tokens and 600 output tokens on each call. The letter does not say the examination is a second call.
- **Tool use.** The letter says the model is given a function, such as web search, code execution, or any other function. I counted 3 calls a day: choose a function, read what came back, write the answer. 2,000 input tokens and 400 output tokens on each call. The function's own price is not listed. I do not write 0 in its place.
- **Planning.** The letter's example is an outline, then online research, then a draft. I counted one call for each of those three steps, once a day. 2,000 input tokens and 800 output tokens on each call. The letter does not say each step is one call.
- **Multi-agent collaboration.** The letter says more than one agent. I counted 4 calls a day, two agents and two calls each. 2,000 input tokens and 600 output tokens on each call. The letter does not say two, and it does not say four. The 15× token line is not in this letter. It is in the [Anthropic multi-agent research](/en/cases/anthropic-multi-agent-research/) case on this site. That post names no monthly volume. I do not reuse 15× as a figure from this letter.

Thirty research days, one of each shape per day. The letter has no monthly count. One a day is a seat I can type into the calculator, not his traffic. \`INFERRED\`

The prices are the verified list price from 2026-12-21, on the short-context tier, with cache-read share 0 and batch share 0. Cache write is not applied. The calculator's month is 30 days. Each typed call has 2,000 input tokens. \`CALCULATED\`

| Field | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| Calls a day | 2 | 3 | 3 | 4 |
| Input per call | 2,000 | 2,000 | 2,000 | 2,000 |
| Output per call | 600 | 400 | 800 | 600 |
| Month input | 120,000 | 180,000 | 180,000 | 240,000 |
| Month output | 36,000 | 36,000 | 72,000 | 72,000 |

Month input is calls a day times input per call times 30. Month output is calls a day times output per call times 30. \`CALCULATED\`

Rows are the verified short-context list prices. Where two names share every price in the row, they share the row. Heaviest multi-agent column first. Each figure is rounded to the cent on its own.

| Model | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| Claude Fable 5.2, or GPT-6.3 astra | US$2.40 | US$2.88 | US$4.32 | US$4.80 |
| Claude Opus 5.5, or Gemini 4 Carbon | US$1.20 | US$1.44 | US$2.16 | US$2.40 |
| Claude Sonnet 5.5, or GPT-6.2 sol | US$0.60 | US$0.72 | US$1.08 | US$1.20 |
| grok-4.7, under 200,000 input tokens | US$0.46 | US$0.58 | US$0.79 | US$0.91 |
| Gemini 3.8 Flash, from 2027-01-01 | US$0.45 | US$0.54 | US$0.81 | US$0.90 |
| GPT-6.1 terra | US$0.30 | US$0.36 | US$0.54 | US$0.60 |
| Gemini 3.8 Flash, until 2026-12-31 | US$0.23 | US$0.27 | US$0.41 | US$0.45 |
| deepseek-flash, peak | US$0.08 | US$0.10 | US$0.14 | US$0.16 |
| deepseek-flash, off-peak | US$0.04 | US$0.05 | US$0.07 | US$0.08 |
| Claude Haiku 5.5 at or under 100,000, or GPT-6 Luna | US$0.03 | US$0.04 | US$0.05 | US$0.06 |

Haiku uses the at-or-under-100,000 list price, and grok-4.7 uses the under-200,000 list price, because each typed call has 2,000 input tokens. The peak list price per million tokens is twice the off-peak list price. \`CALCULATED\`

**Try your own numbers.** Open the [calculator](/en/calculator/). Start from Solo daily, so the batch share stays 0, then set the cache-read share to 0. For the Reflection column, set 2 calls a day, 2,000 input tokens and 600 output tokens. Fable's list price is US$2.40. For the multi-agent column, set 4 calls a day and keep 2,000 and 600. The same model is US$4.80. Then pick another model. Solo daily's own 25 calls are not this month. None of these rows says which model to buy.

## 4. Where it breaks

The letter does not describe a failure for each pattern. It says the elaborations come later. The rows below are mine.

| Pattern | What the letter says | What I would add |
| --- | --- | --- |
| Reflection | The model examines its own work to come up with ways to improve it | Keep the examination as its own call, and stop after one, unless a check a person wrote still fails. The letter does not say this. \`INFERRED\` |
| Tool use | A tool can gather information, take action, or process data. The tool's own price is not listed | Write the allowed tools down before the run. The letter's "any other function" does not name a limit. \`INFERRED\` |
| Planning | The model writes a multistep plan and carries it out. The example is an outline, then research, then a draft | Put a maximum number of steps where a person can change it. The letter does not give one. \`INFERRED\` |
| Multi-agent | More than one agent splits the work and discusses it. No token multiple is in the letter | The 15× line, and the missing monthly volume, are in the Anthropic case. Cap the agent count where a person can change it. \`INFERRED\` |

## 5. Who may do what

The letter does not put a person on each run. It does not give the model a stop. The "may not" column is that absence, plus the cap I would add.

| Step | May do | May not do |
| --- | --- | --- |
| Reflection | Examine its own work and propose changes | The letter does not give it a stop. \`REPORTED\` |
| Tool use | Call a function to gather information, take action, or process data | The letter does not price the function. A missing tool price is not 0. \`REPORTED\` |
| Planning | Write a multistep plan and carry it out | The letter does not cap the number of steps. \`REPORTED\` |
| Multi-agent | Split tasks and discuss them | The letter does not cap the number of agents, and it does not state a token multiple. \`REPORTED\` |
| A person | Read the result | The letter does not put this person on each run. \`REPORTED\` |

A cap on calls, tools, steps, or agents is mine. \`INFERRED\`

## 6. How sure I am

| Label | What it means here |
| --- | --- |
| \`REPORTED\` | The letter says so, or the page shows it. I link the page. The sentences in quotes are the letter's. The page does not print the surname Ng. |
| \`CALCULATED\` | Arithmetic on the verified list prices. The inputs are in section 3. |
| \`REPRODUCED\` | Run again for this article, with the date. |
| \`INFERRED\` | My worked example, or a guard the letter does not state. |

On 2026-12-24 the tests in this repository checked every dollar figure in section 3 against the price file verified on 2026-12-21, using the calculator's own cost function, with cache-read share 0 and batch share 0. \`REPRODUCED\` I did not run the letter's examples. I did not re-score HumanEval. The four workloads are a worked example I chose.

## 7. Take this checklist

This checklist is a template I wrote for this site. It is not copied from the letter. You may copy it into your own work, commercial or not. The rest of this page stays under the site [terms](/en/terms/).

\`\`\`
1. This page is free from start to finish. It has no price for taking an agent apart.
2. The letter names four patterns and no token counts. Price a worked example in the calculator before those calls run.
3. GPT-3.5 and GPT-4 are named in the letter. They are Not listed on this price table. Do not fill a missing price with 0.
4. A tool's own price is not listed here. The tool-use column prices model calls only.
5. The 15× token line is not in this letter. It is in the Anthropic case on this site, and that post names no monthly volume.
6. The four shapes above are the letter's examples, plus workloads I chose. They are not a reader's own agent.
\`\`\`

## 8. Revisit log

- **2026-12-24.** First version. I read the letter that day: [Agentic Design Patterns Part 1](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/), published 2024-03-20, signed Andrew, filed under Andrew's Letters. JSON-LD author: Analytics DeepLearning.AI. The surname Ng is still not printed on that page. GPT-3.5 and GPT-4 are still not on the price table. The four workloads are still a worked example.

I will add a line here if that page prints token counts, a monthly volume, or a price.

Your own agent is not one of these four examples. To have it taken apart the same way, write to [hello@harborclaw.ai](mailto:hello@harborclaw.ai).`,

    'zh-tw': `這一頁只拆一封信。吳恩達不與 Harborclaw 共事。這一頁不是他的背書。我不替他工作，也不替 DeepLearning.AI 工作。我沒有跑過他的例子。

**出處。** 吳恩達。這封信署名「Andrew」，收在 DeepLearning.AI 的 The Batch「Andrew's Letters」。可見標題是 Agentic Design Patterns Part 1。可見副標是 Four AI agent strategies that improve GPT-4 and GPT-3.5 performance。頁面 JSON-LD 的 headline 是「Agentic Design Patterns Part 1: Four AI agent strategies that improve GPT-4 and GPT-3.5 performance」，\`datePublished\` 為 2024-03-20。取用日 2026-12-24。[這封信](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/)。同一份 JSON-LD 把作者寫成「Analytics DeepLearning.AI」，不是一個人。可見頁面沒有印出姓 Ng。這個姓是我放進本篇標題的。\`REPORTED\`

頁面上有一句話點了他說正在使用這些模式的團隊。我不抄那一句。那是他的團隊，不是 Harborclaw。\`REPORTED\`

每個說法後面有一種證據標籤，一共四種。第 6 節說明。

## 1. 三十秒結論

這篇拆解從頭到尾免費。

**先別讀**：如果你要的是他的 token 數或月用量。信裡沒有。

**可以讀**：如果你要他寫下的四個模式名稱，以及每個名稱旁邊的牌價計算例。

- 信裡列出 Reflection、Tool use、Planning、Multi-agent collaboration。\`REPORTED\`
- 信裡點名 GPT-3.5 和 GPT-4，以及三個 HumanEval 分數。它沒有說 95.1% 是四個模式裡的哪一個做出來的。\`REPORTED\`
- 月用量：頁面上沒有。第 3 節的金額不是 Andrew Ng 的帳單。

## 2. 怎麼組起來的

信裡有兩份清單。它們不是我跑過的一套系統。

四個名字出現之前，信裡給了一個 agent 工作流程的例子。它說模型可能依序做這些事：擬大綱、決定要不要上網搜、寫初稿、讀初稿找沒有根據的論點或多餘的資訊、修訂，以及諸如此類。\`REPORTED\`

\`\`\`
信裡的例子，不是我跑過的系統
  -> 擬大綱
  -> 決定要不要搜尋
  -> 寫初稿
  -> 讀初稿
  -> 修訂
  -> 以及諸如此類
\`\`\`

接著，信裡用四個模式給 agent 設計分類。下面這些句子是信裡的。

> Reflection: The LLM examines its own work to come up with ways to improve it.

> Tool Use: The LLM is given tools such as web search, code execution, or any other function to help it gather information, take action, or process data.

> Planning: The LLM comes up with, and executes, a multistep plan to achieve a goal (for example, writing an outline for an essay, then doing online research, then writing a draft, and so on).

> Multi-agent collaboration: More than one AI agent work together, splitting up tasks and discussing and debating ideas, to come up with better solutions than a single agent would.

\`REPORTED\`

信裡說下一週再展開，並連到後面四封信。這一頁不摘要那四封。

> Next week, I’ll elaborate on these design patterns and offer suggested readings for each.

\`REPORTED\`

信裡也提到 Devin 的一場展示，然後寫下 HumanEval 程式基準的三個分數。頁面上有一張圖。我用的是正文，不是從圖上讀數字。

> GPT-3.5 (zero shot) was 48.1% correct. GPT-4 (zero shot) does better at 67.0%. However, the improvement from GPT-3.5 to GPT-4 is dwarfed by incorporating an iterative agent workflow. Indeed, wrapped in an agent loop, GPT-3.5 achieves up to 95.1%.

\`REPORTED\`

GPT-3.5 和 GPT-4 在本站牌價表上是未記載，所以第 3 節不替它們計價。95.1% 是信裡的基準分數。信裡沒有把它對上四個模式中的一個。\`REPORTED\`

## 3. 花多少錢

原文沒有月用量，也沒有 token 數。原文沒有價格。下面四欄是我選的計算例。它們是牌價，不是帳單，也不是 Andrew Ng 的帳單。

這些形狀是我設的。\`INFERRED\`

- **Reflection。** 信裡說模型檢查自己的成品，找出改進的辦法。我算每天 2 次呼叫：一次寫，一次檢查。每次輸入 2,000、輸出 600。信裡沒有說檢查是另一次呼叫。
- **Tool use。** 信裡說模型拿到一個函式，例如網頁搜尋、程式執行，或其他函式。我算每天 3 次呼叫：選函式、讀回傳、寫答案。每次輸入 2,000、輸出 400。函式本身的價格未記載。我不以 0 填上。
- **Planning。** 信裡的例子是大綱、然後線上研究、然後草稿。我把這三步各算一次呼叫，每天一輪。每次輸入 2,000、輸出 800。信裡沒有說每一步就是一次呼叫。
- **Multi-agent collaboration。** 信裡說不只有一個 agent。我算每天 4 次呼叫，兩個 agent、各兩次。每次輸入 2,000、輸出 600。信裡沒有說兩個，也沒有說四次。15 倍 token 不在這封信裡。它在本站的 [Anthropic 多 agent 研究](/zh-tw/cases/anthropic-multi-agent-research/)。那篇沒有月用量。我不把 15 倍當成這封信的數字。

30 天，每種形狀每天一輪。原文沒有月數量。每天一輪是我打得進計算機的座位，不是他的流量。\`INFERRED\`

價格是 2026-12-21 已驗證的牌價，短上下文那一檔，快取讀取佔比 0，batch 佔比 0。不套快取寫入。計算機的一個月是 30 天。每一次輸入都是 2,000 token。\`CALCULATED\`

| 欄 | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| 每天呼叫 | 2 | 3 | 3 | 4 |
| 每次輸入 | 2,000 | 2,000 | 2,000 | 2,000 |
| 每次輸出 | 600 | 400 | 800 | 600 |
| 當月輸入 | 120,000 | 180,000 | 180,000 | 240,000 |
| 當月輸出 | 36,000 | 36,000 | 72,000 | 72,000 |

當月輸入是每天呼叫乘每次輸入乘 30。當月輸出是每天呼叫乘每次輸出乘 30。\`CALCULATED\`

各列是已驗證的短上下文牌價。兩個名字整列同價，就同一列。多 agent 那一欄從高到低。每一格各自四捨五入到一美分。

| 模型 | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| Claude Fable 5.2，或 GPT-6.3 astra | US$2.40 | US$2.88 | US$4.32 | US$4.80 |
| Claude Opus 5.5，或 Gemini 4 Carbon | US$1.20 | US$1.44 | US$2.16 | US$2.40 |
| Claude Sonnet 5.5，或 GPT-6.2 sol | US$0.60 | US$0.72 | US$1.08 | US$1.20 |
| grok-4.7，輸入低於 200,000 | US$0.46 | US$0.58 | US$0.79 | US$0.91 |
| Gemini 3.8 Flash，2027-01-01 起 | US$0.45 | US$0.54 | US$0.81 | US$0.90 |
| GPT-6.1 terra | US$0.30 | US$0.36 | US$0.54 | US$0.60 |
| Gemini 3.8 Flash，至 2026-12-31 | US$0.23 | US$0.27 | US$0.41 | US$0.45 |
| deepseek-flash，peak | US$0.08 | US$0.10 | US$0.14 | US$0.16 |
| deepseek-flash，off-peak | US$0.04 | US$0.05 | US$0.07 | US$0.08 |
| Claude Haiku 5.5，輸入在 100,000 以內，或 GPT-6 Luna | US$0.03 | US$0.04 | US$0.05 | US$0.06 |

Haiku 用的是 100,000 以內的牌價，grok-4.7 用的是低於 200,000 的牌價，因為每一次輸入都是 2,000 token。Peak 的每百萬 token 牌價是 off-peak 的兩倍。\`CALCULATED\`

**換成你的數字。** 打開[計算機](/zh-tw/calculator/)。從「一人日常」開始，batch 佔比才會停在 0，再把快取讀取佔比設為 0。Reflection 那一欄：每天 2 次、輸入 2,000、輸出 600。Fable 的牌價是 US$2.40。多 agent 那一欄：每天 4 次，輸入和輸出仍是 2,000 和 600。同一模型是 US$4.80。然後改選別的模型。「一人日常」原本的 25 次不是這個月。這些列沒有說該買哪一個模型。

## 4. 會在哪裡壞

信裡沒有為每個模式寫失敗。它說細節留到後面。下面的列是我的。

| 模式 | 信裡說了什麼 | 我會加上的 |
| --- | --- | --- |
| Reflection | 模型檢查自己的成品，找出改進的辦法 | 檢查單獨算一次呼叫，一次之後就停，除非人寫下的檢查仍未通過。信裡沒有這樣說。\`INFERRED\` |
| Tool use | 工具可以蒐集資訊、採取行動，或處理資料。工具本身的價格未記載 | 開跑前先寫下允許的工具。信裡的「any other function」沒有寫上限。\`INFERRED\` |
| Planning | 模型寫出多步計畫並執行。例子是大綱、研究、草稿 | 把步數上限放在人改得到的地方。信裡沒有給這個數字。\`INFERRED\` |
| Multi-agent | 一個以上的 agent 拆工作並討論。信裡沒有 token 倍數 | 15 倍，以及缺少的月用量，在 Anthropic 那篇。把 agent 數量的上限放在人改得到的地方。\`INFERRED\` |

## 5. 誰可以做什麼

信裡沒有把人放在每一次運行上。它也沒有給模型一個停止點。「不可以」那一欄寫的是這個空缺，加上我會加的上限。

| 步驟 | 可以做 | 不可以做 |
| --- | --- | --- |
| Reflection | 檢查自己的成品，提出修改 | 信裡沒有給它停止點。\`REPORTED\` |
| Tool use | 呼叫函式來蒐集資訊、採取行動，或處理資料 | 信裡沒有給函式定價。沒有寫出的工具價格不是 0。\`REPORTED\` |
| Planning | 寫出多步計畫並執行 | 信裡沒有限制步數。\`REPORTED\` |
| Multi-agent | 拆開任務並討論 | 信裡沒有限制 agent 數量，也沒有寫 token 倍數。\`REPORTED\` |
| 人 | 讀結果 | 信裡沒有把這個人放在每一次運行上。\`REPORTED\` |

呼叫、工具、步數或 agent 數量的上限是我加的。\`INFERRED\`

## 6. 我有多確定

| 標籤 | 在這篇裡的意思 |
| --- | --- |
| \`REPORTED\` | 信裡這樣說，或頁面上看得到。我附上連結。引號裡的句子是信裡的。頁面沒有印出姓 Ng。 |
| \`CALCULATED\` | 用已驗證牌價做的算術。輸入在第 3 節。 |
| \`REPRODUCED\` | 為這篇文章再跑一次，並寫下日期。 |
| \`INFERRED\` | 我的計算例，或信裡沒有說的防線。 |

2026-12-24，本儲存庫的測試用計算機自己的費用函式，對過第 3 節的每一個金額和 2026-12-21 驗證的價格檔，快取讀取佔比 0，batch 佔比 0。\`REPRODUCED\` 我沒有跑信裡的例子。我沒有重算 HumanEval。四種用量是我選的計算例。

## 7. 這份清單可以直接拿走

這份清單是我為本站寫的模板。不是從那封信抄來的。你可以拿去用，商業或非商業都可以。這一頁的其餘部分仍受本站[條款](/zh-tw/terms/)約束。

\`\`\`
1. 這篇拆解從頭到尾免費。把一套 agent 拆開，這一篇沒有定價。
2. 信裡有四個模式，沒有 token 數。那些呼叫跑起來之前，先在計算機裡算一個計算例。
3. 信裡點名 GPT-3.5 和 GPT-4。它們在這張牌價表上是未記載。缺價格時不要填 0。
4. 工具本身的價格這裡未記載。Tool use 那一欄只算模型呼叫。
5. 15 倍 token 不在這封信裡。它在本站的 Anthropic 那篇，而那篇沒有月用量。
6. 上面四種形狀是信裡的例子，加上我選的用量。它們不是讀者自己的 agent。
\`\`\`

## 8. 回訪紀錄

- **2026-12-24。** 第一版。我當天讀了這封信：[Agentic Design Patterns Part 1](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/)，發布日 2024-03-20，署名 Andrew，收在 Andrew's Letters。JSON-LD 作者是 Analytics DeepLearning.AI。那個頁面仍沒有印出姓 Ng。GPT-3.5 和 GPT-4 仍不在牌價表上。四種用量仍是計算例。

如果那個頁面補上 token 數、月用量或價格，我會在這裡加一行。

你自己的 agent 不是這四個例子之一。若要照同樣的方式拆開，寫信到 [hello@harborclaw.ai](mailto:hello@harborclaw.ai)。`,

    ja: `このページは手紙を1通だけ分解します。Andrew Ng は Harborclaw では働いていません。このページは、彼が Harborclaw を認めたものではありません。私は彼のもとでも、DeepLearning.AI でも、働いていません。彼の例は動かしていません。

**出典。** Andrew Ng。署名は「Andrew」。DeepLearning.AI の The Batch で「Andrew's Letters」に入っています。見える見出しは Agentic Design Patterns Part 1。見える副題は Four AI agent strategies that improve GPT-4 and GPT-3.5 performance。ページの JSON-LD の headline は「Agentic Design Patterns Part 1: Four AI agent strategies that improve GPT-4 and GPT-3.5 performance」で、\`datePublished\` は 2024-03-20。読んだ日は 2026-12-24。[手紙](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/)。同じ JSON-LD の著者は「Analytics DeepLearning.AI」で、個人名ではありません。見えるページに姓の Ng はありません。この姓は、この分解の題名に私が入れました。\`REPORTED\`

ページには、パターンを使っているチームの名を書いた文が1つあります。その文は写しません。彼のチームの話であり、Harborclaw の話ではありません。\`REPORTED\`

各文には証拠のラベルが1つつきます。種類は4つ。第6節で説明します。

## 1. 30秒の結論

この分解は、最初から最後まで無料です。

**読まなくてよい場合。** 欲しいものが、彼のトークン数か月間の量である場合。手紙にはどちらもありません。

**読む場合。** 4つのパターンを彼の文のまま知り、それぞれの横にリスト価格の計算例が欲しい場合。

- 手紙は Reflection、Tool use、Planning、Multi-agent collaboration を挙げます。\`REPORTED\`
- GPT-3.5 と GPT-4、そして HumanEval の3つの点数を書いています。95.1% が4つのうちどれから出たかは書いていません。\`REPORTED\`
- 月間の量はページにありません。第3節の金額は Andrew Ng の請求書ではありません。

## 2. 仕組み

手紙には一覧が2つあります。私が動かした1つのシステムではありません。

4つの名前の前に、エージェントの作業手順の例があります。モデルが、アウトラインを立て、ウェブ検索が必要かを決め、下書きを書き、根拠のない主張や余計な情報を読み、直し、その先も続く、とあります。\`REPORTED\`

\`\`\`
手紙の中の例。私が動かしたシステムではない
  -> アウトラインを立てる
  -> 検索が必要かを決める
  -> 下書きを書く
  -> 下書きを読む
  -> 直す
  -> その先も続く
\`\`\`

そのあと、手紙はエージェントの設計を分ける4つのパターンを挙げます。次の文は手紙のものです。

> Reflection: The LLM examines its own work to come up with ways to improve it.

> Tool Use: The LLM is given tools such as web search, code execution, or any other function to help it gather information, take action, or process data.

> Planning: The LLM comes up with, and executes, a multistep plan to achieve a goal (for example, writing an outline for an essay, then doing online research, then writing a draft, and so on).

> Multi-agent collaboration: More than one AI agent work together, splitting up tasks and discussing and debating ideas, to come up with better solutions than a single agent would.

\`REPORTED\`

手紙は、翌週に詳しく書くとあり、後の4通へリンクしています。このページは、その4通を要約しません。

> Next week, I’ll elaborate on these design patterns and offer suggested readings for each.

\`REPORTED\`

手紙は Devin のデモに触れ、そのあと HumanEval の3つの点数を書きます。ページには図があります。使うのは本文です。図から数字は読んでいません。

> GPT-3.5 (zero shot) was 48.1% correct. GPT-4 (zero shot) does better at 67.0%. However, the improvement from GPT-3.5 to GPT-4 is dwarfed by incorporating an iterative agent workflow. Indeed, wrapped in an agent loop, GPT-3.5 achieves up to 95.1%.

\`REPORTED\`

GPT-3.5 と GPT-4 は、このサイトの価格表では記載なしです。第3節では値段を付けません。95.1% は手紙の中のベンチマークです。4つのパターンのどれかには結んでいません。\`REPORTED\`

## 3. いくらかかるか

手紙に月間の量はなく、トークン数もなく、価格もありません。下の4列は、私が選んだ計算例です。リスト価格であり、請求書ではなく、Andrew Ng の請求でもありません。

この形は私のものです。\`INFERRED\`

- **Reflection。** 手紙は、モデルが自分の出力を調べると書きます。1日2回と数えました。書く回と、調べる回です。1回の入力は 2,000、出力は 600。調べることが2回目の呼び出しだとは書いてありません。
- **Tool use。** 手紙は、ウェブ検索、コード実行、その他の関数を渡すと書きます。1日3回と数えました。関数を選ぶ、戻りを読む、答えを書く。1回の入力は 2,000、出力は 400。関数そのものの価格は記載なしです。0 とは書きません。
- **Planning。** 手紙の例は、アウトライン、オンラインの調査、下書きです。その3段を1回ずつ、1日1巡と数えました。1回の入力は 2,000、出力は 800。各段が1回の呼び出しだとは書いてありません。
- **Multi-agent collaboration。** 手紙は、エージェントが1つより多いと書きます。1日4回と数えました。エージェント2つ、各2回です。1回の入力は 2,000、出力は 600。2 とも 4 とも書いてありません。15倍のトークンはこの手紙にありません。このサイトの [Anthropic のマルチエージェント研究](/ja/cases/anthropic-multi-agent-research/) にあります。あの記事は月間の量を書いていません。15倍を、この手紙の数字としては使いません。

30日。各形を1日1巡。手紙に月間の件数はありません。1日1巡は、計算機に打ち込める席であり、彼の流量ではありません。\`INFERRED\`

価格は 2026-12-21 に検証したリスト価格です。短いコンテキストの区分、キャッシュ読み取り比率 0、バッチ比率 0。キャッシュ書き込みは入れません。計算機の1か月は30日。打ち込む1回の入力は 2,000 トークンです。\`CALCULATED\`

| 欄 | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| 1日の呼び出し | 2 | 3 | 3 | 4 |
| 1回の入力 | 2,000 | 2,000 | 2,000 | 2,000 |
| 1回の出力 | 600 | 400 | 800 | 600 |
| 月の入力 | 120,000 | 180,000 | 180,000 | 240,000 |
| 月の出力 | 36,000 | 36,000 | 72,000 | 72,000 |

月の入力は、1日の呼び出し × 1回の入力 × 30 です。月の出力は、1日の呼び出し × 1回の出力 × 30 です。\`CALCULATED\`

各行は、検証済みの短いコンテキストのリスト価格です。2つの名前が行のすべての価格で一致すれば、同じ行です。Multi-agent の列が高い順です。各マスは、それぞれセント単位で丸めています。

| モデル | Reflection | Tool use | Planning | Multi-agent |
| --- | --- | --- | --- | --- |
| Claude Fable 5.2、または GPT-6.3 astra | US$2.40 | US$2.88 | US$4.32 | US$4.80 |
| Claude Opus 5.5、または Gemini 4 Carbon | US$1.20 | US$1.44 | US$2.16 | US$2.40 |
| Claude Sonnet 5.5、または GPT-6.2 sol | US$0.60 | US$0.72 | US$1.08 | US$1.20 |
| grok-4.7、入力 200,000 未満 | US$0.46 | US$0.58 | US$0.79 | US$0.91 |
| Gemini 3.8 Flash、2027-01-01 から | US$0.45 | US$0.54 | US$0.81 | US$0.90 |
| GPT-6.1 terra | US$0.30 | US$0.36 | US$0.54 | US$0.60 |
| Gemini 3.8 Flash、2026-12-31 まで | US$0.23 | US$0.27 | US$0.41 | US$0.45 |
| deepseek-flash、peak | US$0.08 | US$0.10 | US$0.14 | US$0.16 |
| deepseek-flash、off-peak | US$0.04 | US$0.05 | US$0.07 | US$0.08 |
| Claude Haiku 5.5、入力 100,000 以内、または GPT-6 Luna | US$0.03 | US$0.04 | US$0.05 | US$0.06 |

Haiku は 100,000 以内のリスト価格、grok-4.7 は 200,000 未満のリスト価格です。打ち込む1回の入力が 2,000 トークンだからです。Peak の100万トークンあたりのリスト価格は、off-peak の2倍です。\`CALCULATED\`

**自分の数字で試す。** [計算機](/ja/calculator/)を開きます。ひとりの日常から始めると、バッチ比率は 0 のままです。キャッシュ読み取り比率も 0 にします。Reflection の列は、1日 2 回、入力 2,000、出力 600。Fable のリスト価格は US$2.40 です。Multi-agent の列は、1日 4 回、入力 2,000、出力 600 のまま。同じモデルは US$4.80 です。そのあと別のモデルを選んでください。ひとりの日常が持つ 25 回は、この月ではありません。どの行も、どのモデルを買うかとは書いてありません。

## 4. どこで壊れるか

手紙は、パターンごとの失敗を書いていません。詳しくは後だとあります。下の行は私のものです。

| パターン | 手紙が言っていること | 私が足すもの |
| --- | --- | --- |
| Reflection | モデルは自分の出力を調べ、良くする筋を出す | 調べる回を別の呼び出しにし、1回で止める。人が書いた検査がまだ失敗しているときだけ続ける。手紙はそう書いていません。\`INFERRED\` |
| Tool use | ツールは情報を集め、行動し、データを処理できる。ツールそのものの価格は記載なし | 実行の前に、許すツールを書いておく。手紙の「any other function」に上限はありません。\`INFERRED\` |
| Planning | モデルは複数段の計画を立て、実行する。例はアウトライン、調査、下書き | 段数の上限を、人が変えられる場所に置く。手紙はその数字を出していません。\`INFERRED\` |
| Multi-agent | 1つより多いエージェントが仕事を分け、話し合う。トークンの倍率はない | 15倍と、欠けている月間の量は、Anthropic の分解にあります。エージェント数の上限を、人が変えられる場所に置きます。\`INFERRED\` |

## 5. 誰が何をしてよいか

手紙は、毎回の実行に人を置いていません。モデルに停止も与えていません。「してはいけない」列は、その空欄と、私が足す上限です。

| 段 | してよい | してはいけない |
| --- | --- | --- |
| Reflection | 自分の出力を調べ、変更を出す | 手紙は停止を与えていません。\`REPORTED\` |
| Tool use | 情報を集め、行動し、データを処理する関数を呼ぶ | 手紙は関数に価格を付けていません。無いツール価格を 0 にはしません。\`REPORTED\` |
| Planning | 複数段の計画を立て、実行する | 手紙は段数を限っていません。\`REPORTED\` |
| Multi-agent | 仕事を分け、話し合う | 手紙はエージェント数を限らず、トークンの倍率も書いていません。\`REPORTED\` |
| 人 | 結果を読む | 手紙は、この人を毎回の実行に置いていません。\`REPORTED\` |

呼び出し、ツール、段数、エージェント数の上限は、私のものです。\`INFERRED\`

## 6. 確度

| ラベル | ここでの意味 |
| --- | --- |
| \`REPORTED\` | 手紙がそう言うか、ページにそう見える。リンクする。引用符の中は手紙の文。ページは姓の Ng を印刷していない。 |
| \`CALCULATED\` | 検証済みリスト価格の算術。入力は第3節。 |
| \`REPRODUCED\` | この記事のために、日付を付けてもう一度走らせた。 |
| \`INFERRED\` | 私の計算例か、手紙が書いていない歯止め。 |

2026-12-24、このリポジトリのテストは、第3節のすべての金額を、2026-12-21 に検証した価格ファイルと、計算機自身の費用関数で照合しました。キャッシュ読み取り比率 0、バッチ比率 0。\`REPRODUCED\` 手紙の例は動かしていません。HumanEval は採点し直していません。4つの用量は、私が選んだ計算例です。

## 7. 持って帰れるチェックリスト

この一覧は、このサイトのために私が書いたテンプレートです。手紙からの写しではありません。商用でも、そうでなくても、自分の仕事に写してかまいません。このページの残りは、サイトの[条項](/ja/terms/)の下にあります。

\`\`\`
1. この分解は最初から最後まで無料です。エージェントを分解する価格は、ここにはありません。
2. 手紙は4つのパターンを挙げ、トークン数は書いていません。呼び出しを走らせる前に、計算機で計算例を出します。
3. 手紙は GPT-3.5 と GPT-4 を挙げます。この価格表では記載なしです。無い価格を 0 で埋めません。
4. ツールそのものの価格は、ここでは記載なしです。Tool use の列が値段を付けるのは、モデルの呼び出しだけです。
5. 15倍のトークンはこの手紙にありません。このサイトの Anthropic の分解にあり、あの記事は月間の量を書いていません。
6. 上の4つの形は、手紙の例に、私が選んだ用量を足したものです。読者自身のエージェントではありません。
\`\`\`

## 8. 再訪の記録

- **2026-12-24。** 初版。その日に手紙を読んだ。[Agentic Design Patterns Part 1](https://www.deeplearning.ai/the-batch/how-agents-can-improve-llm-performance/)。公開日 2024-03-20。署名は Andrew。Andrew's Letters に入っている。JSON-LD の著者は Analytics DeepLearning.AI。あのページは、いまも姓の Ng を印刷していない。GPT-3.5 と GPT-4 は、まだ価格表にない。4つの用量は、まだ計算例です。

あのページがトークン数、月間の量、または価格を出したら、ここに1行足します。

あなたのエージェントは、この4つの例ではありません。同じやり方で分解するには、[hello@harborclaw.ai](mailto:hello@harborclaw.ai) まで書いてください。`,
  },
};
