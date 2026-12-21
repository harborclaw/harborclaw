// Deterministic helper for agent runs: branch, commit (with `Agent-Run:` trailer), push, open a PR labeled `agent`.
// Uses `gh` and git only. Honors GH_TOKEN from the environment. Never called by an LLM directly with a shell string.
// Usage: tsx scripts/open-pr.ts --run-id <id> --branch <name> --title <t> [--body-file f] [--paths a,b] [--dry-run]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const AGENT_LABEL = 'agent';
const SAFE = /^[A-Za-z0-9._\-\/]+$/;

export interface Opts { runId: string; branch: string; title: string; body: string; paths: string[]; base: string }
export type Step = { cmd: 'git' | 'gh'; args: string[]; tolerateFailure?: boolean };

export function commitMessage(subject: string, body: string, runId: string): string {
  return `${subject}\n\n${body ? body + '\n\n' : ''}Agent-Run: ${runId}\n`;
}

export function plan(o: Opts): Step[] {
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(o.runId)) throw new Error('run id must match [A-Za-z0-9._-]{1,64}');
  if (!SAFE.test(o.branch) || o.branch.startsWith('-') || o.branch === o.base) throw new Error(`bad branch: ${o.branch}`);
  if (['main', 'master'].includes(o.branch)) throw new Error('refusing to commit to main; agent changes go through a PR');
  const msg = commitMessage(o.title, '', o.runId);
  return [
    { cmd: 'git', args: ['switch', '-c', o.branch] },
    { cmd: 'git', args: ['add', '--', ...(o.paths.length ? o.paths : ['.'])] },
    { cmd: 'git', args: ['commit', '-m', msg] },
    { cmd: 'git', args: ['push', '-u', 'origin', o.branch] },
    { cmd: 'gh', args: ['label', 'create', AGENT_LABEL, '--color', '5319e7', '--description', 'Opened by an agent run', '--force'], tolerateFailure: true },
    { cmd: 'gh', args: ['pr', 'create', '--base', o.base, '--head', o.branch, '--title', o.title, '--body', `${o.body}\n\nAgent-Run: ${o.runId}`, '--label', AGENT_LABEL] },
  ];
}

if (process.argv[1]?.endsWith('open-pr.ts')) {
  const a = process.argv.slice(2);
  const get = (n: string) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const need = (n: string) => get(n) ?? (() => { throw new Error(`--${n} is required`); })();
  const bodyFile = get('body-file');
  const steps = plan({ runId: need('run-id'), branch: need('branch'), title: need('title'), body: bodyFile ? readFileSync(bodyFile, 'utf8') : '', paths: get('paths')?.split(',') ?? [], base: get('base') ?? 'main' });
  for (const s of steps) {
    console.log(`$ ${s.cmd} ${s.args.map((x) => (x.includes('\n') || x.length > 60 ? `'${x.slice(0, 40).replace(/\n/g, ' ')}...'` : x)).join(' ')}`);
    if (a.includes('--dry-run')) continue;
    try { execFileSync(s.cmd, s.args, { stdio: 'inherit' }); } catch (e) { if (!s.tolerateFailure) throw e; }
  }
}
