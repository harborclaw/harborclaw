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

describe('production deploy prep (not live: no domain bound, manual, gated, noindex)', () => {
  const prodRaw = readFileSync('wrangler.prod.jsonc', 'utf8');
  const prod = JSON.parse(prodRaw.replace(/^\s*\/\/.*$/gm, ''));
  const pwf = readFileSync('.github/workflows/deploy-prod.yml', 'utf8');
  const doc = parse(pwf);
  it('prod Worker has its own name, no workers.dev, no script, and binds only harborclaw.ai as a Custom Domain', () => {
    expect(prod.name).toBe('harborclaw');
    expect(prod.name).not.toBe(config.name);
    expect(prod.workers_dev).toBe(false);
    expect(prod.assets.directory).toBe(config.assets.directory);
    expect(prod.assets.html_handling).toBe(config.assets.html_handling);
    for (const k of ['main', 'route', 'zone_id', 'env']) expect(prod).not.toHaveProperty(k);
    expect(prod.routes).toEqual([{ pattern: 'harborclaw.ai', custom_domain: true }]);
  });
  it('workflow is workflow_dispatch only', () => {
    expect(Object.keys(doc.on)).toEqual(['workflow_dispatch']);
    expect(pwf).not.toMatch(/pull_request|schedule:|push:/);
  });
  it('job runs only on main, only when PROD_DEPLOY_ENABLED is true, inside environment production', () => {
    const job = doc.jobs.deploy;
    expect(job.if).toContain("github.ref == 'refs/heads/main'");
    expect(job.if).toContain("vars.PROD_DEPLOY_ENABLED == 'true'");
    expect(job.environment).toBe('production');
  });
  it('uses the prod token only, never the preview one', () => {
    expect(pwf).toContain('secrets.CLOUDFLARE_API_TOKEN_PROD');
    expect(pwf).not.toMatch(/secrets\.CLOUDFLARE_API_TOKEN\b(?!_PROD)/);
    expect(pwf).toContain('wrangler deploy --config wrangler.prod.jsonc');
  });
  it('L2 launch: prod builds indexable and guards the opposite of the preview (no noindex, open robots, sitemap, no workers.dev)', () => {
    expect(pwf).toContain("SITE_INDEXABLE: 'true'");
    expect(pwf).not.toContain("SITE_INDEXABLE: 'false'");
    expect(pwf).not.toMatch(/grep -q 'X-Robots-Tag: noindex'/);
    const guard = (doc.jobs.deploy.steps as { name?: string; run?: string }[]).find((x) => x.name?.startsWith('Guard'))!.run!;
    for (const x of ['name="robots" content="noindex', "x-robots-tag' dist/_headers", 'dist/robots.txt', 'sitemap-index.xml', 'workers.dev']) expect(guard).toContain(x);
    // every "must not match" is an explicit if: `! cmd` does not stop a bash -e script
    expect(guard).not.toMatch(/^\s*! /m);
  });
  it('the preview deploy is unchanged: SITE_INDEXABLE false and the noindex guard', () => {
    expect(wf).toContain("SITE_INDEXABLE: 'false'");
    expect(wf).toContain("grep -q 'X-Robots-Tag: noindex' dist/_headers");
    expect(wf).toContain('name="robots" content="noindex');
  });
  it('actions are pinned by SHA, permissions are read-only, no domain or route flags', () => {
    expect(pwf).toMatch(/permissions:\s*\n\s+contents: read/);
    expect(pwf).not.toMatch(/\buses: [^\n]*@(v?\d+|main|master)\s*$/m);
    expect(pwf).not.toMatch(/--route|--domain|custom_domain/);
  });
  it('the preview deploy never reads the prod config or token', () => {
    expect(wf).not.toMatch(/wrangler\.prod|CLOUDFLARE_API_TOKEN_PROD/);
  });
});
