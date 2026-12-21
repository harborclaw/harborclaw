import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentForHash, sha256 } from '../../src/lib/extract/text';
import { RobotsGate } from './robots';
import { USER_AGENT, type Source } from './sources';

export interface HashEntry {
  url: string;
  sha256_raw: string;
  sha256_content: string;
  bytes: number;
  fetched_at: string;
  etag?: string;
  last_modified?: string;
  http_status: number;
}
export interface HashFile { version: 1; sources: Record<string, HashEntry> }

export type FetchStatus = 'changed' | 'new' | 'unchanged' | 'not_modified' | 'robots_disallowed' | 'manual' | 'error';
export interface FetchResult { id: string; url: string; status: FetchStatus; detail?: string; entry?: HashEntry; previous_sha256_content?: string }

export interface FetchOptions {
  outDir: string;
  previous: HashFile;
  fetchFn?: typeof fetch;
  now?: () => Date;
  delayMs?: number;
  timeoutMs?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const emptyHashes = (): HashFile => ({ version: 1, sources: {} });

/** Fetch one source once: robots check first, conditional headers, raw body stored under outDir (never committed). */
export async function fetchSource(src: Source, gate: RobotsGate, o: FetchOptions): Promise<FetchResult> {
  const base = { id: src.id, url: src.url };
  if (src.manual) return { ...base, status: 'manual', detail: src.manual.reason };
  const verdict = await gate.check(src.url);
  if (!verdict.allowed) return { ...base, status: 'robots_disallowed', detail: `${verdict.reason} (${verdict.robotsUrl})` };

  const prev = o.previous.sources[src.id];
  const headers: Record<string, string> = { 'User-Agent': USER_AGENT, Accept: src.format === 'html' ? 'text/html,*/*;q=0.5' : 'text/markdown,text/plain,application/json,*/*;q=0.5' };
  if (prev?.etag) headers['If-None-Match'] = prev.etag;
  if (prev?.last_modified) headers['If-Modified-Since'] = prev.last_modified;
  try {
    const res = await (o.fetchFn ?? fetch)(src.url, { headers, redirect: 'follow', signal: AbortSignal.timeout(o.timeoutMs ?? 45_000) });
    if (res.status === 304) return { ...base, status: 'not_modified', entry: prev, previous_sha256_content: prev?.sha256_content };
    if (!res.ok) return { ...base, status: 'error', detail: `HTTP ${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    const body = buf.toString('utf8');
    const entry: HashEntry = {
      url: src.url,
      sha256_raw: sha256(buf),
      sha256_content: sha256(contentForHash(body, src.format)),
      bytes: buf.length,
      fetched_at: (o.now?.() ?? new Date()).toISOString(),
      http_status: res.status,
      ...(res.headers.get('etag') ? { etag: res.headers.get('etag')! } : {}),
      ...(res.headers.get('last-modified') ? { last_modified: res.headers.get('last-modified')! } : {}),
    };
    mkdirSync(o.outDir, { recursive: true });
    writeFileSync(join(o.outDir, `${src.id}.${src.format === 'html' ? 'html' : 'txt'}`), buf);
    const status: FetchStatus = !prev ? 'new' : prev.sha256_content === entry.sha256_content ? 'unchanged' : 'changed';
    return { ...base, status, entry, previous_sha256_content: prev?.sha256_content };
  } catch (e) {
    return { ...base, status: 'error', detail: (e as Error).message };
  }
}

export async function fetchAll(sources: Source[], o: FetchOptions): Promise<FetchResult[]> {
  const gate = new RobotsGate(o.fetchFn ?? fetch);
  const out: FetchResult[] = [];
  for (const s of sources) {
    out.push(await fetchSource(s, gate, o));
    await sleep(o.delayMs ?? 1500); // polite spacing between sources
  }
  return out;
}
