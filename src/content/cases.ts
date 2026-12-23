import type { Locale } from '../config/site';
import { exact } from '../lib/locale-text';
import { NG_CASE } from './case-andrew-ng-four-patterns';
import { RESEARCH_CASE } from './case-anthropic-multi-agent-research';
import { BUZZ_CASE } from './case-block-buzz-healer';
import { RADAR_CASE } from './case-harborclaw-radar';

type L<T> = { en: T; 'zh-tw': T; ja: T };
export interface CaseCard { build: string[]; cost: { value: string; unit: string; note: string }; guards: string[] }
export interface CaseStudy { slug: string; published: string; updated: string; title: L<string>; description: L<string>; card: L<CaseCard>; body: L<string>; ogZh: { title?: string; subtitle?: string } }

/** Newest first. The home page features the first one. */
export const CASES: CaseStudy[] = [NG_CASE, RESEARCH_CASE, BUZZ_CASE, RADAR_CASE];

export const EVIDENCE_LABELS = ['REPORTED', 'CALCULATED', 'REPRODUCED', 'INFERRED'] as const;

/** Locales a case is written in. A missing locale throws; it does not fall back to English. */
export const inLocale = <T>(m: L<T>, l: Locale): T => exact(m, l, 'case');

const LIST: Record<'title' | 'description' | 'intro' | 'free' | 'order', L<string>> = {
  title: { en: 'Cases', 'zh-tw': '拆解', ja: '分解' },
  description: {
    en: 'Agent builds, taken apart: what it costs, where it breaks, what to copy.',
    'zh-tw': '拆開真實的 AI agent：花多少錢、會在哪裡壞、哪些可以直接拿來用。',
    ja: 'エージェントの作りを分解する。いくらかかるか、どこで壊れるか、何を持って帰れるか。',
  },
  intro: {
    en: 'Each case takes one agent build apart in the same eight steps, so you can compare them: a 30-second verdict, how it is put together, what it costs, where it breaks, who may do what, how sure I am, pieces to copy, and a log of later visits.',
    'zh-tw': '每一篇拆一套 agent，都走同樣的八步，方便互相比較：三十秒結論、怎麼組起來的、花多少錢、會在哪裡壞、誰可以做什麼、我有多確定、可以拿走的東西、回訪紀錄。',
    ja: '各編はエージェントを1本、同じ8ステップで分解します。比べられるようにするためです。30秒の結論、仕組み、費用、壊れる場所、誰が何をしてよいか、確度、持って帰れる部品、再訪の記録。',
  },
  free: { en: 'The first case is free from start to finish.', 'zh-tw': '第一篇從頭到尾免費。', ja: '最初の1本は、最初から最後まで無料です。' },
  order: { en: 'Newest first', 'zh-tw': '從新到舊', ja: '新しい順' },
};
const OG_ZH = '真實的 AI agent：要多少錢、哪裡會出問題、哪些可以直接用。';
/** zh-tw image text that stays inside the current font subset (it has no 拆, 解, 花 or 壞). ja draws the real title. */
export const casesOg = (k: 'home' | 'list', l: Locale): { title?: string; subtitle?: string } => {
  if (l === 'zh-tw') return k === 'home' ? { subtitle: OG_ZH } : { title: 'AI agent 案例', subtitle: OG_ZH };
  if (l === 'en' || l === 'ja') return {};
  throw new Error(`missing cases og for locale ${l}`);
};

export const casesText = (k: keyof typeof LIST, l: Locale): string => inLocale(LIST[k], l);

export const casesMarkdown = (l: Locale): string => [
  casesText('intro', l), '', casesText('free', l), '',
  `## ${casesText('order', l)}`, '',
  ...CASES.map((c) => `- ${c.published} [${inLocale(c.title, l)}](/${l}/cases/${c.slug}/): ${inLocale(c.description, l)}`),
].join('\n');

/** Turns the `LABEL` code spans of a rendered case into styled evidence labels. The Markdown twin keeps the code spans. A table with five or more header cells scrolls sideways instead of breaking a price in half. */
export const styleEvidence = (html: string): string =>
  html
    .replace(new RegExp(`<code>(${EVIDENCE_LABELS.join('|')})</code>`, 'g'), (_m, k: string) => `<span class="ev ev-${k.toLowerCase()}">${k}</span>`)
    .replace(/<table>[\s\S]*?<\/table>/g, (table) => {
      const head = table.match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? '';
      const cols = (head.match(/<th[\s>]/g) ?? []).length;
      if (cols < 5) return table;
      return `<div class="tblwrap is-scrollable" tabindex="0">${table.replace('<table>', '<table class="case-wide">')}</div>`;
    });
