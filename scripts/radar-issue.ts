// Opens or updates ONE GitHub issue labeled `radar-change` when the daily snapshot saw a hash change.
// Deterministic: reads report.json from scripts/fetch/run.ts, shells out to `gh` (no shell string). Needs GH_TOKEN/GITHUB_TOKEN with issues: write.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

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

const gh = (args: string[]) => execFileSync('gh', args, { encoding: 'utf8' });

if (process.argv[1]?.endsWith('radar-issue.ts')) {
  const report: Report = JSON.parse(readFileSync(process.argv[process.argv.indexOf('--report') + 1], 'utf8'));
  if (!report.changed.length) { console.log('no hash changes; no issue'); process.exit(0); }
  const { GITHUB_SERVER_URL: s, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: id } = process.env;
  const runUrl = s && repo && id ? `${s}/${repo}/actions/runs/${id}` : null;
  const date = new Date().toISOString().slice(0, 10);
  const body = buildIssueBody(report, runUrl, date);
  gh(['label', 'create', LABEL, '--color', 'fbca04', '--description', 'Daily snapshot saw a source change', '--force']);
  const open = JSON.parse(gh(['issue', 'list', '--label', LABEL, '--state', 'open', '--json', 'number', '--limit', '1']));
  if (open.length) { gh(['issue', 'comment', String(open[0].number), '--body', body]); console.log(`updated issue #${open[0].number}`); }
  else { console.log(gh(['issue', 'create', '--title', `Radar: source change detected ${date}`, '--label', LABEL, '--body', body]).trim()); }
}
