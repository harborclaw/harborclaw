// Deterministic helper for agent runs: branch, commit (with `Agent-Run:` trailer), push, open a PR labeled `agent`.
// Uses `gh` and git only. FAILS CLOSED: aborts before any git or gh call when GH_TOKEN is empty. gh runs with an empty, throwaway GH_CONFIG_DIR
// (so it can never fall back to a default login), and `git push` resets every credential helper and answers only from GH_TOKEN.
// Never called by an LLM directly with a shell string.
// Usage: tsx scripts/open-pr.ts --run-id <id> --branch <name> --title <t> [--body-file f] [--paths a,b] [--dry-run]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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

/** Exact allowlist. Nothing else: no variant without .git, no old lmanchu/ redirect, no ssh, no URL with credentials. */
export const ORIGIN_ALLOWLIST = ['https://github.com/harborclaw/harborclaw.git', 'https://github.com/harborclaw/harborclaw-pro.git'] as const;
export const originAllowed = (o: string): boolean => (ORIGIN_ALLOWLIST as readonly string[]).includes(o);
const redact = (o: string) => o.replace(/\/\/[^/@\s]*@/, '//***@');

/** Credential helper that answers only `get`, only from the GH_TOKEN env var (the token is never in argv). */
export const TOKEN_HELPER = '!f() { test "$1" = get || exit 0; echo username=x-access-token; echo "password=$GH_TOKEN"; }; f';

/** Resets every configured credential helper (including the host-specific gh one) and installs the token-only helper. */
export function pushArgs(args: string[]): string[] {
  return ['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=', '-c', `credential.helper=${TOKEN_HELPER}`, ...args];
}

export type Exec = (cmd: string, args: string[], opts: { env: NodeJS.ProcessEnv; stdio: 'inherit' | 'pipe' }) => string | Buffer | null | void;
export interface RunDeps { env: NodeJS.ProcessEnv; exec: Exec; mkTmp: () => string; rmTmp?: (p: string) => void; log: (s: string) => void; readFile: (p: string) => string; now?: () => Date }

export function realDeps(): RunDeps {
  return {
    env: process.env,
    exec: (cmd, args, opts) => execFileSync(cmd, args, { ...opts, encoding: 'utf8' }),
    mkTmp: () => mkdtempSync(join(tmpdir(), 'harborclaw-gh-')),
    rmTmp: (p) => rmSync(p, { recursive: true, force: true }),
    log: (s) => console.log(s),
    readFile: (p) => readFileSync(p, 'utf8'),
    now: () => new Date(),
  };
}

/** Every temp dir created through `mkTmp` is removed on every exit path (success, failure, thrown error). */
export function run(a: string[], d: RunDeps): void {
  const made: string[] = [];
  const tracked: RunDeps = { ...d, mkTmp: () => { const p = d.mkTmp(); made.push(p); return p; } };
  try { runInner(a, tracked); } finally {
    for (const p of made) { try { d.rmTmp?.(p); } catch { /* cleanup must not mask the real exit */ } }
  }
}

function runInner(a: string[], d: RunDeps): void {
  if (a.includes('--token-check')) return tokenCheck(d);
  const get = (n: string) => { const i = a.indexOf(`--${n}`); return i >= 0 ? a[i + 1] : undefined; };
  const need = (n: string) => get(n) ?? (() => { throw new Error(`--${n} is required`); })();
  const dry = a.includes('--dry-run');
  const bodyFile = get('body-file');
  const steps = plan({ runId: need('run-id'), branch: need('branch'), title: need('title'), body: bodyFile ? d.readFile(bodyFile) : '', paths: get('paths')?.split(',') ?? [], base: get('base') ?? 'main' });
  const token = (d.env.GH_TOKEN ?? '').trim();
  if (!token && !dry) throw new Error('GH_TOKEN is empty. Refusing to run: open-pr never falls back to a default git or gh login. Read the token first: GH_TOKEN="$(security find-generic-password -s harborclaw -w)" (and stop if that fails). See docs/agent-sop.md.');
  const show = (s: { cmd: string; args: string[] }) => `$ ${s.cmd} ${s.args.map((x) => (x.includes('\n') || x.length > 60 ? `'${x.slice(0, 40).replace(/\n/g, ' ')}...'` : x)).join(' ')}`;
  if (dry) { for (const s of steps) d.log(show(s)); return; }
  // Isolated gh config: empty, throwaway, so gh cannot read ~/.config/gh/hosts.yml.
  const env: NodeJS.ProcessEnv = { ...d.env, GH_TOKEN: token, GH_CONFIG_DIR: d.mkTmp(), GH_PROMPT_DISABLED: '1', GIT_TERMINAL_PROMPT: '0' };
  delete env.GITHUB_TOKEN;
  const origin = String(d.exec('git', ['remote', 'get-url', 'origin'], { env, stdio: 'pipe' }) ?? '').trim();
  if (!originAllowed(origin)) throw new Error(`origin is not on the allowlist (${ORIGIN_ALLOWLIST.join(' or ')}); got "${redact(origin)}". Refusing to push.`);
  for (const s of steps) {
    d.log(show(s));
    const args = s.cmd === 'git' && s.args[0] === 'push' ? pushArgs(s.args) : s.args;
    try { d.exec(s.cmd, args, { env, stdio: 'inherit' }); } catch (e) { if (!s.tolerateFailure) throw e; }
  }
}

export const TOKEN_CHECK_BRANCH_RE = /^agent\/token-check-[0-9]{8}$/;
const NOREPLY = { GIT_AUTHOR_NAME: 'Lman Chu', GIT_AUTHOR_EMAIL: 'lmanchu@users.noreply.github.com', GIT_COMMITTER_NAME: 'Lman Chu', GIT_COMMITTER_EMAIL: 'lmanchu@users.noreply.github.com' };

export function tokenCheckBranch(now: Date): string {
  const y = now.getUTCFullYear(), m = now.getUTCMonth() + 1, day = now.getUTCDate();
  const name = `agent/token-check-${String(y).padStart(4, '0')}${String(m).padStart(2, '0')}${String(day).padStart(2, '0')}`;
  assertTokenCheckBranch(name);
  return name;
}
export function assertTokenCheckBranch(name: string): void {
  if (!TOKEN_CHECK_BRANCH_RE.test(name)) throw new Error(`refusing branch "${name}": it must match ${TOKEN_CHECK_BRANCH_RE}`);
}

/**
 * --token-check: proves the PAT can push and delete, and leaves nothing behind. Fails closed like the normal path.
 * Empty commit on top of origin/main (same tree, so it cannot touch .github/workflows), plain push (never force),
 * delete through the REST API with the same PAT, then the ref must read back as HTTP 404.
 */
export function tokenCheck(d: RunDeps): void {
  const left: string[] = [];
  let token = '';
  const scrub = (t: string) => (token ? t.split(token).join('***') : t);
  try {
    // 1. The keychain entry must exist (no -w, nothing printed), then the PAT is read. An empty token aborts before any git or gh call.
    const base: NodeJS.ProcessEnv = { ...d.env };
    delete base.GH_TOKEN; delete base.GITHUB_TOKEN;
    try { d.exec('security', ['find-generic-password', '-s', 'harborclaw'], { env: base, stdio: 'pipe' }); } catch { throw new Error('the keychain entry "harborclaw" does not exist: waiting for PAT. Nothing was pushed.'); }
    token = String(d.exec('security', ['find-generic-password', '-s', 'harborclaw', '-w'], { env: base, stdio: 'pipe' }) ?? '').trim();
    if (!token) throw new Error('the keychain entry is empty. Nothing was pushed.');
    const env: NodeJS.ProcessEnv = { ...base, ...NOREPLY, GH_TOKEN: token, GH_CONFIG_DIR: d.mkTmp(), GH_PROMPT_DISABLED: '1', GIT_TERMINAL_PROMPT: '0' };
    const git = (args: string[], cred = false) => String(d.exec('git', cred ? pushArgs(args) : args, { env, stdio: 'pipe' }) ?? '').trim();

    // 2. Origin on the exact allowlist; owner/repo come from it.
    const origin = git(['remote', 'get-url', 'origin']);
    if (!originAllowed(origin)) throw new Error(`origin is not on the allowlist (${ORIGIN_ALLOWLIST.join(' or ')}); got "${redact(origin)}". Nothing was pushed.`);
    const [, owner, repo] = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\.git$/.exec(origin)!;

    // 3. The script builds the branch name itself.
    const branch = tokenCheckBranch((d.now ?? (() => new Date()))());
    const date = branch.slice(-8);

    // 4. Empty commit on origin/main (same tree), proven not to touch anything, pushed without force.
    git(['fetch', 'origin', 'main'], true);
    const baseSha = git(['rev-parse', 'origin/main']);
    const msg = `Token check ${date}\n\nEmpty commit to prove the PAT can push and delete a branch. Deleted right after.\n\nAgent-Run: token-check-${date}\n`;
    const sha = git(['commit-tree', `${baseSha}^{tree}`, '-p', baseSha, '-m', msg]);
    const touched = git(['diff', '--name-only', baseSha, sha]);
    if (touched) throw new Error(`the check commit changes files (${touched.split('\n').slice(0, 3).join(', ')}); refusing to push`);
    d.log(`$ git push origin <empty commit>:refs/heads/${branch}`);
    left.push(`remote branch ${branch} may exist`);
    git(['push', 'origin', `${sha}:refs/heads/${branch}`], true);

    // 5. Delete through the REST API, then require 404 on a second read.
    const status = (args: string[]): number => {
      let out = '';
      try { out = String(d.exec('gh', ['api', '-i', ...args], { env, stdio: 'pipe' }) ?? ''); } catch (e) { const x = e as { stdout?: unknown; stderr?: unknown }; out = `${x.stdout ?? ''}\n${x.stderr ?? ''}`; }
      const m = /^HTTP\/[\d.]+ (\d{3})/m.exec(out) ?? /\(HTTP (\d{3})\)/.exec(out);
      if (!m) throw new Error(`could not read an HTTP status from gh api ${args.join(' ')}`);
      return Number(m[1]);
    };
    const ref = `repos/${owner}/${repo}/git/refs/heads/${branch}`;
    d.log(`$ gh api -X DELETE ${ref}`);
    const del = status(['-X', 'DELETE', ref]);
    if (del !== 204) throw new Error(`DELETE returned HTTP ${del}, expected 204`);
    const again = status([ref]);
    if (again !== 404) throw new Error(`the branch still exists after DELETE: reading it again returned HTTP ${again}, expected 404`);
    left.length = 0;
    d.log(`token-check ok: pushed and deleted ${branch}; the ref reads back as HTTP 404`);
  } catch (e) {
    const detail = left.length ? `\nLEFT BEHIND: ${left.join('; ')}. Delete it by hand before anything else.` : '';
    throw new Error(`${scrub((e as Error).message)}${detail}`);
  }
}

if (process.argv[1]?.endsWith('open-pr.ts')) {
  try { run(process.argv.slice(2), realDeps()); } catch (e) { console.error(`open-pr: ${(e as Error).message}`); process.exit(1); }
}
