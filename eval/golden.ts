import { readFileSync } from 'node:fs';

export interface GoldenEntry {
  id: string;
  kind: 'api' | 'plan';
  status: 'verified' | 'pending_us_fetch';
  source_id: string;
  source_url: string;
  vendor: string;
  model?: string;
  product?: string;
  tier?: string | null;
  tier_keywords?: string[];
  aliases?: string[];
  billing?: 'monthly' | 'annual';
  field: 'input_per_1m' | 'output_per_1m' | 'price';
  value: number | null;
  currency: string | null;
  quote: string;
  section_heading?: string | null;
  ambiguity?: string;
  quote_note?: string;
  observed_local?: { amount: number; currency: string };
  /** 'us': the snapshot is .snapshots/us/<source_id>.* (fetched from a US runner), not the default Taiwan fetch. */
  snapshot_variant?: 'us';
  evidence?: { workflow_run: string; note: string };
}
export interface Golden { version: number; created: string; entries: GoldenEntry[] }

/** Key used for snapshots, outputs and scoring: one extraction per (source, variant). */
export const sourceKey = (e: Pick<GoldenEntry, 'source_id' | 'snapshot_variant'>): string => (e.snapshot_variant ? `${e.source_id}@${e.snapshot_variant}` : e.source_id);

export const loadGolden = (path = 'eval/golden/pricing-2026-12.json'): Golden => JSON.parse(readFileSync(path, 'utf8'));

/** Whitespace-collapsed raw text, and tag-stripped variant with table pipes removed. */
export function views(text: string): { raw: string; plain: string } {
  const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();
  return {
    raw: collapse(text),
    plain: collapse(text.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\|/g, ' ').replace(/&amp;/g, '&')),
  };
}

export interface QuoteCheck { id: string; ok: boolean; how?: 'raw' | 'plain'; problem?: string }

export function checkQuote(e: GoldenEntry, text: string): QuoteCheck {
  let scope = text;
  if (e.section_heading) {
    const start = text.indexOf(e.section_heading);
    if (start < 0) return { id: e.id, ok: false, problem: `section heading not found: ${e.section_heading}` };
    const rest = text.slice(start + e.section_heading.length);
    const next = rest.search(/\n#{2,3} /);
    scope = e.section_heading + (next < 0 ? rest : rest.slice(0, next));
  }
  const { raw, plain } = views(scope);
  const q = e.quote.replace(/\s+/g, ' ').trim();
  if (raw.includes(q)) return { id: e.id, ok: true, how: 'raw' };
  const qp = q.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
  if (plain.includes(qp)) return { id: e.id, ok: true, how: 'plain' };
  return { id: e.id, ok: false, problem: 'quote not found in source (within section if given)' };
}

/** The value must appear in the quote as a number (guards against labelling the wrong figure). */
export function valueInQuote(e: GoldenEntry): boolean {
  if (e.value === null) return true;
  const nums = [...e.quote.matchAll(/(?:US)?\$\s?([0-9][0-9,]*(?:\.[0-9]+)?)/g)].map((m) => Number(m[1].replace(/,/g, '')));
  return nums.includes(e.value);
}
