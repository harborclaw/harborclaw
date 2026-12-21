import type { Locale } from '../config/site';

/** Copy for the per-seat block. Kept off the personal monthly comparison. */
export function teamPlansCopy(lang: Locale): { title: string; note: string } {
  if (lang === 'zh-tw') {
    return {
      title: '團隊每席方案',
      note: '每一列是一席的價格，不放進個人月繳方案的對照。未公開的用量上限沒有換算成 token 數。',
    };
  }
  return {
    title: 'Per-seat Team plans',
    note: 'Each row is the price of one seat. These rows stay out of the personal monthly comparison. Unpublished usage caps are not converted into token counts.',
  };
}
