import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface GlossaryTerm {
  id: string;
  en: string;
  'zh-tw': string;
  ja: string;
}

export interface Glossary {
  version: number;
  locales: string[];
  machine_translation: { excluded_slugs: string[]; reason: string };
  terms: GlossaryTerm[];
  banned: string[];
}

export function loadGlossary(path = 'src/i18n/glossary.json'): Glossary {
  return JSON.parse(readFileSync(join(process.cwd(), path), 'utf8')) as Glossary;
}

/** Latin and phrases use word boundaries so a substring does not match. Other scripts match the exact sequence. */
export function bannedPattern(word: string): RegExp {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return /^[\x00-\x7F]+$/.test(word) ? new RegExp(`\\b${esc}\\b`) : new RegExp(esc);
}

export function findBanned(text: string, banned: readonly string[]): string[] {
  return banned.filter((word) => bannedPattern(word).test(text));
}
