import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { mdLink, mdText, mdUrl } from '../src/lib/escape';
import { renderMarkdown } from '../src/lib/md';
import { buildCopy, type SiteCopy } from './helpers/site-copy';

const EVIL = '</span><img src=x onerror=alert(1)>';

describe('markdown escaping', () => {
  it('mdText turns markup and Markdown punctuation into text', () => {
    expect(mdText(EVIL)).toBe('&lt;/span&gt;&lt;img src=x onerror=alert(1)&gt;');
    expect(mdText('a|b *c* _d_ [e](f) `g`\nh')).toBe('a\\|b \\*c\\* \\_d\\_ \\[e\\](f) \\`g\\` h');
  });
  it('mdUrl keeps only http(s) and encodes characters that end a destination', () => {
    expect(mdUrl('javascript:alert(1)')).toBe('');
    expect(mdUrl('data:text/html,<script>')).toBe('');
    expect(mdUrl('https://example.com/a b')).toBe('');
    expect(mdUrl('https://example.com/a)(b')).toBe('https://example.com/a%29%28b');
    expect(mdLink('x', 'javascript:alert(1)')).toBe('x');
  });
  it('renderMarkdown never emits raw HTML or unsafe links, and keeps the one allowed span', () => {
    expect(renderMarkdown(EVIL)).not.toMatch(/<img|<\/span>/);
    expect(renderMarkdown('<script>alert(1)</script>')).not.toContain('<script');
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href');
    expect(renderMarkdown('![a"><b>](https://x.test/a.png)')).not.toContain('<img');
    expect(renderMarkdown('<span lang="en">[t](/en/changes/x/)</span>')).toContain('<span lang="en"><a href="/en/changes/x/">t</a></span>');
  });
});

describe('a poisoned changes.json cannot inject markup (build output)', () => {
  let site: SiteCopy | undefined;
  afterAll(() => site?.cleanup());
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

  it('title, summary, vendor, model and source_url come out as text in the HTML, the twins and llms files', () => {
    site = buildCopy((root) => {
      const f = join(root, 'data/changes.json');
      const d = JSON.parse(readFileSync(f, 'utf8'));
      const r = d.records[0];
      Object.assign(r, { title: EVIL, summary: `${EVIL} summary`, vendor: `Ven${EVIL}`, model: `mod${EVIL}`, source_url: 'javascript:alert(1)' });
      r.i18n['zh-tw'].title = EVIL;
      writeFileSync(f, JSON.stringify(d));
    });
    const files = walk(site.dist).filter((f) => /\.(html|md|txt)$/.test(f));
    const seen = files.filter((f) => readFileSync(f, 'utf8').includes('onerror=alert(1)'));
    expect(seen.length).toBeGreaterThan(5); // the text is shown, in HTML pages, twins and llms files
    for (const f of files) {
      // Attribute values (meta content) may hold the characters as quoted text; that is not markup, so meta tags are dropped before looking for elements.
      const t = readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<meta(?:[^>"]|"[^"]*")*>/g, '');
      expect(t, f).not.toMatch(/<img[^>]*onerror/i);
      expect(t, f).not.toMatch(/<img src=x/);
      expect(t, f).not.toMatch(/(href|src)="?\s*javascript:/i); // shown as plain text at most, never as a link
      expect(t, f).not.toMatch(/\]\(javascript:|<javascript:/);
    }
    // In the HTML the text is entity-encoded; in the Markdown twin it is the escaped Markdown source.
    const page = readFileSync(join(site.dist, 'en/changes/2026-12-21-google-gemini-3-8-flash-price-step-up/index.html'), 'utf8');
    expect(page).toContain('&lt;img src=x onerror=alert(1)&gt;');
    const twin = readFileSync(join(site.dist, 'en/changes/2026-12-21-google-gemini-3-8-flash-price-step-up.md'), 'utf8');
    expect(twin).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(twin).not.toContain('<img');
  }, 120_000);
});
