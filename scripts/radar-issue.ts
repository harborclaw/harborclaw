// Opens or updates ONE GitHub issue labeled `radar-change` when the daily snapshot saw a hash change.
// Deterministic: reads report.json from scripts/fetch/run.ts, shells out to `gh` (no shell string). Needs GH_TOKEN/GITHUB_TOKEN with issues: write.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { minimalEnv, pickToken } from './gh-env';

interface Report { results: { id: string; url: string; status: string; detail?: string; sha256_content?: string; previous_sha256_content?: string }[]; changed: { id: string; url: string }[] }

export const LABEL = 'radar-change';

export function buildIssueBody(r: Report, runUrl: string | null, date: string): string {
  const rows = r.changed.map((c) => {
    const res = r.results.find((x) => x.id === c.id);
    return `- \`${c.id}\` ${c.url}\n  - content hash ${res?.previous_sha256_content?.slice(0, 12) ?? '(none)'} -> ${res?.sha256_content?.slice(0, 12) ?? '?'}`;
  });
  const problems = r.results.filter((x) => x.status === 'error' || x.status === 'robots_disallowed').map((x) => `- \`${x.id}\`: ${x.status}${x.detail ? ` (${x.detail})` : ''}`);
  return [
    `The daily radar snapshot on ${date} saw changed content at:`, '', ...rows, '',
    runUrl ? `Raw snapshots (artifact): ${runUrl}` : 'Raw snapshots: see the workflow run artifact.',
    ...(problems.length ? ['', 'Sources with problems:', ...problems] : []),
    '', 'Next: run the extraction locally, review the diff, and open a PR with `scripts/open-pr.ts`. This issue is updated, not duplicated, until it is closed.',
  ].join('\n');
}

export interface IssueDeps {
  env: NodeJS.ProcessEnv;
  /** Runs gh with exactly this environment. */
  gh: (args: string[], env: NodeJS.ProcessEnv) => string;
  mkTmp: () => string;
  rmTmp: (p: string) => void;
  log: (s: string) => void;
}

/**
 * Fail closed: both token variables empty aborts before any gh call. gh then runs with a fresh empty GH_CONFIG_DIR (so it cannot read
 * ~/.config/gh) and exactly one token variable, GH_TOKEN. The env is an allow-list (see gh-env.ts).
 */
export function openOrUpdateIssue(report: Report, d: IssueDeps, date: string): void {
  if (!report.changed.length) { d.log('no hash changes; no issue'); return; }
  const token = pickToken(d.env); // throws before any gh call
  const { GITHUB_SERVER_URL: s, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: id } = d.env;
  const runUrl = s && repo && id ? `${s}/${repo}/actions/runs/${id}` : null;
  const body = buildIssueBody(report, runUrl, date);
  const dir = d.mkTmp();
  try {
    const env = { ...minimalEnv(d.env, token, dir), ...(repo ? { GH_REPO: repo } : {}) };
    const gh = (args: string[]) => d.gh(args, env);
    gh(['label', 'create', LABEL, '--color', 'fbca04', '--description', 'Daily snapshot saw a source change', '--force']);
    const open = JSON.parse(gh(['issue', 'list', '--label', LABEL, '--state', 'open', '--json', 'number', '--limit', '1']));
    if (open.length) { gh(['issue', 'comment', String(open[0].number), '--body', body]); d.log(`updated issue #${open[0].number}`); }
    else { d.log(gh(['issue', 'create', '--title', `Radar: source change detected ${date}`, '--label', LABEL, '--body', body]).trim()); }
  } finally {
    try { d.rmTmp(dir); } catch { /* cleanup must not mask the real exit */ }
  }
}

if (process.argv[1]?.endsWith('radar-issue.ts')) {
  const report: Report = JSON.parse(readFileSync(process.argv[process.argv.indexOf('--report') + 1], 'utf8'));
  try {
    openOrUpdateIssue(report, {
      env: process.env,
      gh: (args, env) => execFileSync('gh', args, { encoding: 'utf8', env }),
      mkTmp: () => mkdtempSync(join(tmpdir(), 'harborclaw-gh-')),
      rmTmp: (p) => rmSync(p, { recursive: true, force: true }),
      log: (s) => console.log(s),
    }, new Date().toISOString().slice(0, 10));
  } catch (e) { console.error(`radar-issue: ${(e as Error).message}`); process.exit(1); }
}
