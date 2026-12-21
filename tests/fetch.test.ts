import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { emptyHashes, fetchSource } from '../scripts/fetch/fetcher';
import { claudePlans, parseClaudePricing } from '../scripts/fetch/parse-claude';
import { RobotsGate } from '../scripts/fetch/robots';
import { SOURCES, USER_AGENT } from '../scripts/fetch/sources';
import { htmlToText, normalizeBody } from '../src/lib/extract/text';

interface Call { url: string; ua?: string; inm?: string }
function mock(routes: Record<string, { status?: number; body?: string; headers?: Record<string, string> }>) {
  const calls: Call[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    const h = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ url, ua: h['User-Agent'], inm: h['If-None-Match'] });
    const r = routes[url];
    if (!r) return new Response('nope', { status: 404 });
    const st = r.status ?? 200;
    return new Response(st === 304 ? null : r.body ?? '', { status: st, headers: r.headers });
  }) as unknown as typeof fetch;
  return { f, calls };
}
const src = SOURCES.find((s) => s.id === 'openai-api')!;
const fixed = () => new Date('2026-12-21T00:00:00Z');
const opt = (f: typeof fetch, previous = emptyHashes()) => ({ outDir: mkdtempSync(join(tmpdir(), 'hc-')), previous, fetchFn: f, now: fixed, delayMs: 0 });

describe('polite fetch', () => {
  it('uses the harborclaw UA and checks robots.txt before the fetch', async () => {
    const m = mock({ 'https://developers.openai.com/robots.txt': { body: 'User-agent: *\nAllow: /' }, [src.url]: { body: '# Pricing\n| a | $1 |' } });
    const o = opt(m.f);
    const r = await fetchSource(src, new RobotsGate(m.f), o);
    expect(r.status).toBe('new');
    expect(m.calls.map((c) => c.url)).toEqual(['https://developers.openai.com/robots.txt', src.url]);
    expect(m.calls.every((c) => c.ua === USER_AGENT)).toBe(true);
    expect(readFileSync(join(o.outDir, 'openai-api.txt'), 'utf8')).toContain('Pricing');
  });
  it('does not fetch when robots.txt disallows (and never stores a body)', async () => {
    const m = mock({ 'https://developers.openai.com/robots.txt': { body: 'User-agent: *\nDisallow: /api/' }, [src.url]: { body: 'secret' } });
    const o = opt(m.f);
    const r = await fetchSource(src, new RobotsGate(m.f), o);
    expect(r.status).toBe('robots_disallowed');
    expect(m.calls.some((c) => c.url === src.url)).toBe(false);
    expect(existsSync(join(o.outDir, 'openai-api.txt'))).toBe(false);
  });
  it('treats an unreadable robots.txt (5xx) as do-not-fetch', async () => {
    const m = mock({ 'https://developers.openai.com/robots.txt': { status: 503 }, [src.url]: { body: 'x' } });
    expect((await fetchSource(src, new RobotsGate(m.f), opt(m.f))).status).toBe('robots_disallowed');
  });
  it('a custom UA falls back to the * group; a specific UA group wins', async () => {
    const txt = 'User-agent: harborclaw-radar\nDisallow: /\n\nUser-agent: *\nAllow: /';
    const m = mock({ 'https://developers.openai.com/robots.txt': { body: txt } });
    expect((await new RobotsGate(m.f).check(src.url)).allowed).toBe(false);
    expect((await new RobotsGate(m.f, 'otherbot/1').check(src.url)).allowed).toBe(true);
  });
  it('sends If-None-Match and handles 304; detects changed content', async () => {
    const prevHashes = emptyHashes();
    const first = mock({ 'https://developers.openai.com/robots.txt': { body: '' }, [src.url]: { body: 'v1', headers: { ETag: '"abc"' } } });
    const r1 = await fetchSource(src, new RobotsGate(first.f), opt(first.f));
    prevHashes.sources[src.id] = r1.entry!;
    expect(r1.entry!.etag).toBe('"abc"');
    const second = mock({ 'https://developers.openai.com/robots.txt': { body: '' }, [src.url]: { status: 304 } });
    const r2 = await fetchSource(src, new RobotsGate(second.f), opt(second.f, prevHashes));
    expect(r2.status).toBe('not_modified');
    expect(second.calls.find((c) => c.url === src.url)!.inm).toBe('"abc"');
    const third = mock({ 'https://developers.openai.com/robots.txt': { body: '' }, [src.url]: { body: 'v2' } });
    expect((await fetchSource(src, new RobotsGate(third.f), opt(third.f, prevHashes))).status).toBe('changed');
    const same = mock({ 'https://developers.openai.com/robots.txt': { body: '' }, [src.url]: { body: 'v1\n' } });
    expect((await fetchSource(src, new RobotsGate(same.f), opt(same.f, prevHashes))).status).toBe('unchanged');
  });
  it('never fetches the manual source (grok.com Cloudflare challenge)', async () => {
    const grok = SOURCES.find((s) => s.id === 'grok-consumer')!;
    const m = mock({});
    const r = await fetchSource(grok, new RobotsGate(m.f), opt(m.f));
    expect(r.status).toBe('manual');
    expect(m.calls).toEqual([]);
  });
});

describe('Claude consumer deterministic parse', () => {
  const html = readFileSync('tests/fixtures/claude-pricing-snippet.html', 'utf8');
  it('reads data-plan attributes, ignores script blobs and non-price text', () => {
    const rows = parseClaudePricing(html);
    expect(rows.map((r) => `${r.plan}:${r.field}:${r.amount}`)).toEqual(['free:null:0', 'pro_annual:amount_per_month:17', 'pro_annual:amount_total:200', 'pro_monthly:null:20', 'max_5x_monthly:null:100', 'max_20x_monthly:null:200', 'unknown_plan:null:9']);
  });
  it('maps to plan records with per-month and total', () => {
    const plans = claudePlans(parseClaudePricing(html));
    expect(plans.find((p) => p.product === 'Claude Pro' && p.billing === 'annual')).toMatchObject({ price: 17, price_total: 200, period: 'month' });
    expect(plans.some((p) => p.product === 'unknown_plan')).toBe(false);
  });
});

describe('text normalisation', () => {
  it('strips scripts and tags; content hash ignores script churn', () => {
    expect(htmlToText('<p>A &amp; B</p><script>var t=1</script><style>x{}</style>')).toBe('A & B');
    expect(normalizeBody('<p>x</p><script>a=1</script>', 'html')).toBe(normalizeBody('<p>x</p><script>a=2</script>', 'html'));
  });
});

describe('change detection hash', () => {
  it('HTML pages hash only price lines: nav/copy churn is ignored, a price change is not', async () => {
    const { contentForHash } = await import('../src/lib/extract/text');
    const a = '<nav>More from Claude</nav><p>Pro</p><p>$20 / month</p><p>Gemini Omni Flash 12</p>';
    const b = '<nav>Capabilities</nav><p>Pro</p><p>$20 / month</p><p>Gemini Omni Flash 14</p>';
    const c = '<p>Pro</p><p>$25 / month</p>';
    expect(contentForHash(a, 'html')).toBe(contentForHash(b, 'html'));
    expect(contentForHash(a, 'html')).not.toBe(contentForHash(c, 'html'));
    expect(contentForHash('# x\n$1', 'markdown')).not.toBe(contentForHash('# x\n$2', 'markdown'));
  });
});
