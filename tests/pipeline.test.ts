import { describe, expect, it } from 'vitest';
import { currenciesSeen, priceSnippets } from '../scripts/fetch/probe';
import { buildIssueBody } from '../scripts/radar-issue';
import { commitMessage, plan } from '../scripts/open-pr';
import { loadModelsConfig } from '../src/lib/extract/config';

describe('open-pr helper', () => {
  const o = { runId: 'run-42', branch: 'agent/price-update', title: 'Update prices', body: 'details', paths: ['data/api-pricing.json'], base: 'main' };
  it('every commit carries the Agent-Run trailer and the PR carries the agent label', () => {
    const steps = plan(o);
    const commit = steps.find((s) => s.args[0] === 'commit')!;
    expect(commit.args[2]).toMatch(/\n\nAgent-Run: run-42\n$/);
    const pr = steps.find((s) => s.cmd === 'gh' && s.args[0] === 'pr')!;
    expect(pr.args).toEqual(expect.arrayContaining(['--label', 'agent']));
    expect(steps.some((s) => s.args.includes('--force') && s.args[0] === 'push')).toBe(false);
  });
  it('refuses main, option-like branches and unsafe run ids', () => {
    expect(() => plan({ ...o, branch: 'main' })).toThrow();
    expect(() => plan({ ...o, branch: '--upload-pack=x' })).toThrow();
    expect(() => plan({ ...o, runId: 'x; rm -rf /' })).toThrow();
  });
  it('trailer is last', () => expect(commitMessage('s', 'b', 'r1').trim().split('\n').at(-1)).toBe('Agent-Run: r1'));
});

describe('radar issue body', () => {
  it('lists changed sources, hashes and the run link', () => {
    const b = buildIssueBody({ changed: [{ id: 'openai-api', url: 'https://u/' }], results: [{ id: 'openai-api', url: 'https://u/', status: 'changed', sha256_content: 'b'.repeat(64), previous_sha256_content: 'a'.repeat(64) }, { id: 'xai-api', url: 'https://x/', status: 'error', detail: 'HTTP 500' }] }, 'https://github.com/o/r/actions/runs/1', '2026-12-21');
    expect(b).toContain('https://u/');
    expect(b).toContain('https://github.com/o/r/actions/runs/1');
    expect(b).toContain('aaaaaaaaaaaa -> bbbbbbbbbbbb');
    expect(b).toContain('`xai-api`: error (HTTP 500)');
  });
});

describe('probe currency detection', () => {
  it('tells NT$ from US$ from bare $', () => {
    expect(currenciesSeen('Plus NT$690 / month. Pro NT$3,300')).toEqual([{ currency: 'TWD (NT$)', count: 2 }]);
    expect(currenciesSeen('Plus $20 / month. Team US$25')).toEqual([{ currency: 'USD (US$)', count: 1 }, { currency: 'USD/other ($)', count: 1 }]);
    expect(currenciesSeen('nothing')).toEqual([]);
    expect(priceSnippets('Go NT$270 / month')[0]).toContain('NT$270');
  });
});

describe('models.yaml', () => {
  it('parses and names no OpenRouter or API key', () => {
    const c = loadModelsConfig();
    expect(Object.keys(c.tasks).length).toBeGreaterThan(0);
    expect(JSON.stringify(c)).not.toMatch(/openrouter/i);
  });
});
