import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const wrangler = readFileSync('wrangler.jsonc', 'utf8');
const wf = readFileSync('.github/workflows/deploy-preview.yml', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const config = JSON.parse(wrangler.replace(/^\s*\/\/.*$/gm, ''));

describe('preview deploy guardrails (L2: no custom domain, stays noindex)', () => {
  it('every workflow file is valid YAML with jobs', () => {
    for (const f of readdirSync('.github/workflows')) {
      const doc = parse(readFileSync(`.github/workflows/${f}`, 'utf8'));
      expect(Object.keys(doc.jobs ?? {}).length, f).toBeGreaterThan(0);
    }
  });
  it('wrangler config is assets-only, workers.dev only', () => {
    expect(config.assets.directory).toBe('./dist');
    expect(config.workers_dev).toBe(true);
    for (const k of ['main', 'route', 'routes', 'zone_id', 'env']) expect(config).not.toHaveProperty(k);
    expect(wrangler.replace(/^\s*\/\/.*$/gm, '')).not.toMatch(/harborclaw\.ai/);
  });
  it('wrangler is pinned exactly', () => {
    expect(pkg.devDependencies.wrangler).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('workflow deploys main only, keeps SITE_INDEXABLE false, uses secrets by reference', () => {
    expect(wf).toContain("github.ref == 'refs/heads/main'");
    expect(wf).toContain("SITE_INDEXABLE: 'false'");
    expect(wf).toContain('secrets.CLOUDFLARE_API_TOKEN');
    expect(wf).toMatch(/permissions:\s*\n\s+contents: read/);
    expect(wf).not.toMatch(/--route|--domain|custom_domain|harborclaw\.ai|pull_request/);
    expect(wf).not.toMatch(/\buses: [^\n]*@(v?\d+|main|master)\s*$/m);
  });
  it('workflow skips cleanly when the token is missing', () => {
    expect(wf).toContain('steps.creds.outputs.ok');
  });
  it('fetch-probe summary never prints fetched page snippets inside the code fence', () => {
    const probe = readFileSync('.github/workflows/fetch-probe.yml', 'utf8');
    expect(probe).toContain(".report |= map(del(.price_snippets))");
    expect(probe).not.toMatch(/cat probe\/probe-report\.json/);
    expect(probe).toContain('name: fetch-probe'); // the full report is still uploaded as an artifact
  });
});
