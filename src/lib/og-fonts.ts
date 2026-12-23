import type { Locale } from '../config/site';

export interface OgFontFace {
  file: string;
  family: string;
}

/** Per-locale OG subset. ja must not borrow the Traditional Chinese face. */
export const OG_FONTS: Record<Locale, OgFontFace> = {
  en: { file: 'assets/fonts/NotoSansTC-Bold-subset.otf', family: 'Noto Sans TC' },
  'zh-tw': { file: 'assets/fonts/NotoSansTC-Bold-subset.otf', family: 'Noto Sans TC' },
  'zh-cn': { file: 'assets/fonts/NotoSansTC-Bold-subset.otf', family: 'Noto Sans TC' },
  ja: { file: 'assets/fonts/NotoSansJP-Bold-subset.otf', family: 'Noto Sans JP' },
  th: { file: 'assets/fonts/NotoSansTC-Bold-subset.otf', family: 'Noto Sans TC' },
};

export function ogFontFor(lang: Locale): OgFontFace {
  const face = OG_FONTS[lang];
  if (lang === 'ja' && /TC/.test(face.file)) throw new Error('ja OG font must be the JP subset, not Noto Sans TC');
  return face;
}
