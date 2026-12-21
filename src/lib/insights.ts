// Insights: short cards (thesis + 3 takeaways) that point to full articles on lmanchu.github.io.
// Site content, not data: All rights reserved, so it lives in src/content/insights/, not in data/v1 (CC BY 4.0).
// The same schema feeds the Astro content collection (src/content.config.ts, validated at build) and the
// synchronous loader below (getPages() is synchronous and unit-testable outside Astro).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { enabledLocales, type Locale } from '../config/site';

/** URL section for the list and the cards: /<locale>/<INSIGHTS_SECTION>/ and /<locale>/<INSIGHTS_SECTION>/<slug>/. Renamed from "insights" to "notes" (the folder src/content/insights/ keeps its internal name). */
export const INSIGHTS_SECTION = 'notes';
export const SOURCE_PREFIX = 'https://lmanchu.github.io/';
export const INSIGHT_LOCALES = ['en', 'zh-tw'] as const;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD').refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), 'not a real date');
const sentences = (t: string) => t.split(/(?<=[.!?。！？])\s*/).filter((x) => x.trim()).length;

export const insightSchema = z.object({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/, 'lowercase letters, digits and - only'),
  locale: z.enum(INSIGHT_LOCALES),
  title: z.string().trim().min(1).max(120),
  thesis: z.string().trim().min(1).max(400).refine((t) => sentences(t) >= 1 && sentences(t) <= 2, 'thesis is 1 to 2 sentences'),
  takeaways: z.tuple([z.string().trim().min(1).max(300), z.string().trim().min(1).max(300), z.string().trim().min(1).max(300)]),
  source_url: z.string().url().refine((u) => u.startsWith(SOURCE_PREFIX), `source_url must start with ${SOURCE_PREFIX}`),
  source_title: z.string().trim().min(1).max(200),
  source_published: day,
  updated: day,
}).strict();

export type Insight = z.infer<typeof insightSchema>;

const DIR = join(process.cwd(), 'src', 'content', 'insights');
const cache = new Map<string, Insight[]>();

/** All cards in enabled locales, newest `updated` first. Throws with the file name on any invalid card, so a bad card fails the build. */
export function loadInsights(dir = DIR): Insight[] {
  const hit = cache.get(dir);
  if (hit) return hit;
  const out: Insight[] = [];
  for (const locale of INSIGHT_LOCALES) {
    if (!(enabledLocales as readonly string[]).includes(locale)) continue;
    const d = join(dir, locale);
    if (!existsSync(d)) continue;
    for (const f of readdirSync(d).filter((n) => n.endsWith('.json')).sort()) {
      const file = `${locale}/${f}`;
      let raw: unknown;
      try { raw = JSON.parse(readFileSync(join(d, f), 'utf8')); } catch (e) { throw new Error(`insights/${file}: not valid JSON`); }
      const r = insightSchema.safeParse(raw);
      if (!r.success) throw new Error(`insights/${file}: ${r.error.issues.map((i) => `${i.path.join('.') || '(root)'} ${i.message}`).join('; ')}`);
      if (r.data.locale !== locale) throw new Error(`insights/${file}: locale "${r.data.locale}" does not match its folder`);
      if (`${r.data.slug}.json` !== f) throw new Error(`insights/${file}: slug "${r.data.slug}" does not match the file name`);
      out.push(r.data);
    }
  }
  out.sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
  cache.set(dir, out);
  return out;
}

export const insightsFor = (l: Locale, dir?: string): Insight[] => loadInsights(dir).filter((c) => c.locale === l);
/** A locale gets the list page and the nav link only once it has at least one card. */
export const hasInsights = (l: Locale, dir?: string): boolean => insightsFor(l, dir).length > 0;
