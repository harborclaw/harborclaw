import type { Locale } from '../config/site';

/** Verbatim text. Do not edit without Lman. */
export const DISCLAIMER: Partial<Record<Locale, string>> = {
  en: 'I am Lman Chu, co-founder and COO of IrisGo.AI. Since 2024, I have also been a Founder in Residence at Andrew Ng\'s AI Fund, which led IrisGo\'s seed round. Harborclaw is my own experiment, separate from IrisGo. AI agents run the site. I publish what they do, and I publish the times I have to step in.',
  'zh-tw':
    'Lman Chu，IrisGo.AI 共同創辦人暨營運長。2024 年起同時擔任吳恩達的 AI Fund Founder in Residence。IrisGo 種子輪由 AI Fund 領投。Harborclaw 是我自己的實驗，跟 IrisGo 分開。站交給一組 AI agent 跑。我公開他們做了什麼，也公開我哪次不得不插手。',
};
