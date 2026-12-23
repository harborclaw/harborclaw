import type { Locale } from '../config/site';
import { exact } from './locale-text';

const TEAM_COPY = {
  en: {
    title: 'Per-seat Team plans',
    note: 'Each row is the price of one seat. These rows stay out of the personal monthly comparison. Unpublished usage caps are not converted into token counts.',
  },
  'zh-tw': {
    title: '團隊每席方案',
    note: '每一列是一席的價格，不放進個人月繳方案的對照。未公開的用量上限沒有換算成 token 數。',
  },
  ja: {
    title: 'シートごとのチームプラン',
    note: '各行は1シートの価格です。個人の月額との対照には入れません。未公開の利用上限は、トークン数に換算しません。',
  },
} as const;

/** Copy for the per-seat block. Kept off the personal monthly comparison. */
export function teamPlansCopy(lang: Locale): { title: string; note: string } {
  return exact(TEAM_COPY, lang, 'team plans');
}
