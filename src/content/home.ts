// Copy and facts for the home page. Home.astro and the Markdown twin both read from here.
import type { Locale } from '../config/site';
import { ui } from '../i18n/ui';
import { apiPrices, maxDate, plans } from '../lib/data';
import { CASES, inLocale } from './cases';
import { coffeeTiers, usd } from './coffee';

const path = (l: Locale, slug: string) => `/${l}/${slug}/`;
const uniq = (xs: string[]) => [...new Set(xs)];

/** Scope of the data, counted at build time. */
export function homeScope() {
  const api = apiPrices();
  const all = plans();
  return {
    vendors: uniq(api.map((r) => r.vendor)).length,
    models: uniq(api.map((r) => `${r.vendor}|${r.model}`)).length,
    consumerVendors: uniq(all.filter((p) => p.segment !== 'team').map((p) => p.vendor)),
    verified: maxDate([...api, ...all]) ?? '',
  };
}

export function homeView(l: Locale) {
  if (l !== 'en' && l !== 'zh-tw' && l !== 'ja') throw new Error(`missing home for locale ${l}`);
  const zh = l === 'zh-tw';
  const s = homeScope();
  const c = CASES[0];
  const cups = coffeeTiers().map((t) => usd(t.price_monthly));
  const seats = s.consumerVendors.join(l === 'en' ? ', ' : '、');
  const casePath = path(l, `cases/${c.slug}`);
  if (l === 'ja') {
    return {
      promise: ui(l).site.tagline,
      kicker: 'Lman Chu の、ひとりで動かすエージェント実験室',
      lead: 'エージェントを1本ずつ分解し、部品、計算、失敗、再利用できるファイルを書きます。最新の1本は Anthropic のマルチエージェント研究です。Buzz Healer とこのサイトの価格レーダーは一覧に残します。',
      primary: { href: casePath, label: '最新の分解を読む →' },
      secondary: { href: path(l, 'calculator'), label: '自分の数字で試す' },
      case: {
        href: casePath, kicker: '最新の分解 · 全文無料',
        title: inLocale(c.title, l), description: inLocale(c.description, l), date: c.published, card: inLocale(c.card, l),
        labels: { build: '仕組み', cost: '月額', guards: '歯止め' },
        calc: { href: path(l, 'calculator'), label: '自分の数字に替える →' },
        more: { href: casePath, label: '分解の全文を読む →' },
        all: { href: path(l, 'cases'), label: 'すべての分解 →' },
      },
      tools: {
        kicker: 'ツール', title: '分解に使う価格データ',
        cards: [
          { idx: '01', kicker: '検証済みのリスト価格', title: ui(l).nav.radar, href: path(l, 'radar'),
            desc: '各社の API トークンのリスト価格、個人プラン、シートごとのチーム価格。各行に検証日と公式の出典があります。', cta: '価格を見る →' },
          { idx: '02', kicker: '時系列', title: ui(l).nav.changes, href: path(l, 'changes'),
            desc: '価格変更も、予告された変更も、それぞれ固定の URL があります。Atom フィードもあります。', cta: '変更を見る →' },
          { idx: '03', kicker: 'ブラウザの中で計算', title: ui(l).nav.calculator, href: path(l, 'calculator'),
            desc: '使用量を入れると、最大6モデルの月額を比べられます。数字はどこにも送られません。', cta: '試す →' },
        ],
      },
      scopeLabel: 'データの範囲',
      scope: [
        { label: 'API のリスト価格', value: `${s.vendors} 社、${s.models} モデル` },
        { label: '出典', value: '各行に公式ページ' },
        { label: '個人プラン', value: `今は ${seats} のみ` },
        { label: '最終検証', value: s.verified },
      ],
      data: { href: '/data/v1/api-pricing.json', label: 'JSON を取得（CC BY 4.0）' },
      person: {
        title: '私は Lman です。',
        body: 'このサイトは私ひとりで運営しています。AI エージェントがデータの取得、下書き、コードを担当します。お金、法律、公開に触れるものは、最後に私が押します。エージェントが間違えたときも、書きます。',
        about: { href: path(l, 'about'), label: '人とエージェントの分担 →' },
        coffeeTitle: 'コーヒー1杯で、ファイル一式。',
        coffee: `月額 ${cups[0]} は空白の役職カードテンプレート。${cups[1]} は月次のコスト試算と、公開前の役職カードが加わります。${cups[2]} は Workflow JSON とチーム向けの許諾が加わります。ファイルはコーヒーのページに全部あります。`,
        cta: { href: path(l, 'coffee'), label: '各カップの中身を見る →' },
      },
    };
  }
  return {
    promise: ui(l).site.tagline,
    kicker: zh ? 'Lman Chu 的一人 AI agent 實驗站' : "Lman Chu's one-person agent lab",
    lead: zh
      ? '我一次拆一套 agent，把架構、算式、出過的錯和可以拿走的檔案寫下來。最新一篇是 Anthropic 的多 agent 研究系統。Buzz Healer 和本站的價格雷達仍在清單上。'
      : 'I take one agent build at a time and write down the parts, the arithmetic, the failures and the files you can reuse. The latest one is Anthropic\'s multi-agent research. Buzz Healer and the price radar stay on the list.',
    primary: { href: casePath, label: zh ? '看最新拆解 →' : 'Read the latest case →' },
    secondary: { href: path(l, 'calculator'), label: zh ? '用你的數字試算' : 'Price your own agent' },
    case: {
      href: casePath, kicker: zh ? '最新拆解 · 免費全文' : 'Latest case · free, in full',
      title: inLocale(c.title, l), description: inLocale(c.description, l), date: c.published, card: inLocale(c.card, l),
      labels: zh ? { build: '架構', cost: '每月費用', guards: '關鍵防線' } : { build: 'How it is built', cost: 'Monthly cost', guards: 'What stops it going wrong' },
      calc: { href: path(l, 'calculator'), label: zh ? '換成你的數字 →' : 'Use your own numbers →' },
      more: { href: casePath, label: zh ? '讀完整拆解 →' : 'Read the full case →' },
      all: { href: path(l, 'cases'), label: zh ? '所有拆解 →' : 'All cases →' },
    },
    tools: {
      kicker: zh ? '工具區' : 'Tools', title: zh ? '拆解時用的價格資料' : 'The price data behind the cases',
      cards: [
        { idx: '01', kicker: zh ? '已驗證牌價' : 'Verified list prices', title: ui(l).nav.radar, href: path(l, 'radar'),
          desc: zh ? '各家 API token 牌價、個人訂閱方案與團隊每席價格，每筆都有驗證日期與官方來源。' : 'API token rates, consumer plans and per-seat team prices, each with its official source and the date it was checked.', cta: zh ? '看價格 →' : 'See prices →' },
        { idx: '02', kicker: zh ? '時間軸' : 'Timeline', title: ui(l).nav.changes, href: path(l, 'changes'),
          desc: zh ? '每次調價或預告調價都有固定網址，也能用 Atom 訂閱。' : 'Each price change, announced or in effect, has its own address. There is an Atom feed too.', cta: zh ? '看變動 →' : 'See changes →' },
        { idx: '03', kicker: zh ? '在你的瀏覽器裡算' : 'Runs in your browser', title: ui(l).nav.calculator, href: path(l, 'calculator'),
          desc: zh ? '填入用量，最多比較 6 個模型的每月費用。數字不會送出。' : 'Enter your usage and compare the monthly cost of up to six models. Your numbers are not sent anywhere.', cta: zh ? '開始試算 →' : 'Start →' },
      ],
    },
    scopeLabel: zh ? '資料範圍' : 'What the data covers',
    scope: zh
      ? [
          { label: 'API 牌價', value: `${s.vendors} 家廠商、${s.models} 個模型` },
          { label: '來源', value: '每筆附官方來源' },
          { label: '個人訂閱', value: `目前只涵蓋 ${seats}` },
          { label: '最後驗證', value: s.verified },
        ]
      : [
          { label: 'API prices', value: `${s.vendors} vendors, ${s.models} models` },
          { label: 'Sources', value: 'Official page on every row' },
          { label: 'Consumer plans', value: `${seats} only, for now` },
          { label: 'Last verified', value: s.verified },
        ],
    data: { href: '/data/v1/api-pricing.json', label: zh ? '下載 JSON（CC BY 4.0）' : 'Get the JSON (CC BY 4.0)' },
    person: {
      title: zh ? '我是 Lman。' : "I'm Lman.",
      body: zh
        ? '這個站由我一個人經營，AI agent 幫我抓資料、寫初稿、寫程式。碰到錢、法律和正式上線，最後都由我按下去。它們出過的錯，我也會寫出來。'
        : 'I run this site alone. AI agents fetch the data, write first drafts and write code. Anything that touches money, law or going live waits for me. When they get something wrong, I write that down too.',
      about: { href: path(l, 'about'), label: zh ? '我和 agent 怎麼分工 →' : 'Who does what here →' },
      coffeeTitle: zh ? '一杯咖啡，換一包回禮。' : 'One coffee, one pack of files back.',
      coffee: zh
        ? `每月 ${cups[0]} 是空白崗位卡模板，${cups[1]} 加上成本試算月報和搶先看的崗位卡，${cups[2]} 再加 Workflow JSON 和團隊授權。每個檔案都列在咖啡頁。`
        : `${cups[0]} a month gets you a blank role-card template. ${cups[1]} adds the monthly cost report and early role cards. ${cups[2]} adds Workflow JSON files and a team license. The coffee page lists every file.`,
      cta: { href: path(l, 'coffee'), label: zh ? '看看每杯裡有什麼 →' : 'See what is in each cup →' },
    },
  };
}

export function homeMarkdown(l: Locale): string {
  const v = homeView(l);
  const a = (x: { href: string; label: string }) => `[${x.label.replace(/ →$/, '')}](${x.href})`;
  const k = v.case;
  return [
    v.promise, '', v.lead, '', `${a(v.primary)} · ${a(v.secondary)}`, '',
    `## ${k.title}`, '', k.description, '',
    `### ${k.labels.build}`, '', ...k.card.build.map((x) => `- ${x}`), '',
    `### ${k.labels.cost}`, '', `${k.card.cost.value} ${k.card.cost.unit}. ${k.card.cost.note} ${a(k.calc)}`, '',
    `### ${k.labels.guards}`, '', ...k.card.guards.map((x) => `- ${x}`), '',
    `${a(k.more)} · ${a(k.all)}`, '',
    `## ${v.tools.title}`, '', ...v.tools.cards.map((c) => `- [${c.title}](${c.href}): ${c.desc}`), '',
    ...v.scope.map((x) => `- ${x.label}: ${x.value}`), `- ${a(v.data)}`, '',
    `## ${v.person.title}`, '', v.person.body, '', a(v.person.about), '',
    `### ${v.person.coffeeTitle}`, '', v.person.coffee, '', a(v.person.cta),
  ].join('\n');
}
