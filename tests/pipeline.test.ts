import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { currenciesSeen, priceSnippets } from '../scripts/fetch/probe';
import { buildIssueBody, openOrUpdateIssue, type IssueDeps } from '../scripts/radar-issue';
import { L2_DENYLIST, TOKEN_HELPER, assertTokenCheckBranch, commitMessage, deniedPath, hasAgentTrailer, mergeBlockers, originAllowed, plan, pushArgs, run, tokenCheck, tokenCheckBranch, type PrFacts, type RunDeps } from '../scripts/open-pr';
import { loadModelsConfig } from '../src/lib/extract/config';

// made-up installation-token shape (ghs_ + at least 36 documented characters); not a real token
const GHS_TWO = 'ghs_' + 'two'.repeat(14);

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

describe('open-pr fails closed', () => {
  const argv = ['--run-id', 'r1', '--branch', 'agent/x', '--title', 't'];
  const deps = (env: NodeJS.ProcessEnv, origin = 'https://github.com/harborclaw/harborclaw.git') => {
    const calls: { cmd: string; args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const d: RunDeps = {
      env, log: () => {}, readFile: () => '', mkTmp: () => '/tmp/fake-empty-gh-config',
      exec: (cmd, args, o) => { calls.push({ cmd, args, env: o.env }); return cmd === 'git' && args[0] === 'remote' ? `${origin}\n` : ''; },
    };
    return { d, calls };
  };
  it('empty or blank GH_TOKEN aborts before any git or gh call', () => {
    for (const t of [undefined, '', '   ']) {
      const { d, calls } = deps({ GH_TOKEN: t });
      expect(() => run(argv, d)).toThrow(/GH_TOKEN is empty/);
      expect(calls).toEqual([]);
    }
  });
  it('the CLI exits non-zero without starting git or gh (stubs on PATH record any call)', () => {
    const bin = mkdtempSync(join(tmpdir(), 'fake-bin-'));
    const log = join(bin, 'calls.log');
    for (const n of ['git', 'gh']) { writeFileSync(join(bin, n), `#!/bin/sh\necho ${n} >> "${log}"\n`); chmodSync(join(bin, n), 0o755); }
    const r = spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/open-pr.ts', ...argv], { env: { PATH: `${bin}:${process.env.PATH}`, GH_TOKEN: '', HOME: bin }, encoding: 'utf8' });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/GH_TOKEN is empty/);
    expect(existsSync(log)).toBe(false);
  });
  it('gh always gets the token and an isolated empty GH_CONFIG_DIR; GITHUB_TOKEN is dropped', () => {
    const { d, calls } = deps({ GH_TOKEN: 'test_token_value', GITHUB_TOKEN: 'other', GH_CONFIG_DIR: '/Users/x/.config/gh' });
    run(argv, d);
    const gh = calls.filter((c) => c.cmd === 'gh');
    expect(gh.length).toBeGreaterThan(0);
    for (const c of gh) {
      expect(c.env.GH_CONFIG_DIR).toBe('/tmp/fake-empty-gh-config');
      expect(c.env.GH_TOKEN).toBe('test_token_value');
      expect(c.env.GITHUB_TOKEN).toBeUndefined();
    }
  });
  it('git push resets both credential helpers, then installs a helper that answers only from GH_TOKEN; the token is never in argv', () => {
    const { d, calls } = deps({ GH_TOKEN: 'test_token_value' });
    run(argv, d);
    const push = calls.find((c) => c.cmd === 'git' && c.args.includes('push'))!;
    expect(push.args.slice(0, 6)).toEqual(['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=', '-c', `credential.helper=${TOKEN_HELPER}`]);
    expect(push.args.slice(6)).toEqual(['push', '-u', 'origin', 'agent/x']);
    expect(TOKEN_HELPER).toContain('$GH_TOKEN');
    expect(JSON.stringify(calls.map((c) => c.args))).not.toContain('test_token_value');
    expect(pushArgs(['push']).filter((x) => x.includes('helper'))).toHaveLength(3);
    // Every other git call is unchanged and the push is the only one with credential flags.
    expect(calls.filter((c) => c.cmd === 'git' && c.args.includes('credential.helper='))).toHaveLength(1);
  });
  const OLD = ['lmanchu', 'harborclaw'].join('/'); // the pre-transfer repo, built from parts
  const ACCEPT = ['https://github.com/harborclaw/harborclaw.git', 'https://github.com/harborclaw/harborclaw-pro.git'];
  const REFUSE = [
    'https://github.com/harborclaw/harborclaw', 'https://github.com/harborclaw/harborclaw-pro', // no .git
    `https://github.com/${OLD}.git`, `https://github.com/${OLD}`, `https://github.com/${OLD}-pro.git`, // old redirects
    'git@github.com:harborclaw/harborclaw.git', 'ssh://git@github.com/harborclaw/harborclaw.git', // ssh
    'https://user:secret@github.com/harborclaw/harborclaw.git', 'https://x-access-token:abc@github.com/harborclaw/harborclaw.git', // credentials
    'https://github.com/harborclaw/irisgo.git', 'https://github.com/lmanchu/irisgo.git', 'https://github.com/harborclaw/harborclaw.git.evil',
    'http://github.com/harborclaw/harborclaw.git', 'https://github.com/harborclaw/harborclaw.git/', 'https://evil.example/harborclaw/harborclaw.git', '',
  ];
  it('origin allowlist: exactly the two https .git URLs', () => {
    for (const o of ACCEPT) expect(originAllowed(o), o).toBe(true);
    for (const o of REFUSE) expect(originAllowed(o), o).toBe(false);
  });
  it('the normal path pushes for each allowed origin and refuses every other, without printing credentials', () => {
    for (const origin of ACCEPT) {
      const { d, calls } = deps({ GH_TOKEN: 'tok' }, origin);
      run(argv, d);
      expect(calls.some((c) => c.args.includes('push'))).toBe(true);
    }
    for (const origin of REFUSE) {
      const { d, calls } = deps({ GH_TOKEN: 'tok' }, origin);
      let msg = '';
      try { run(argv, d); } catch (e) { msg = (e as Error).message; }
      expect(msg, origin).toMatch(/origin is not on the allowlist/);
      expect(msg).not.toMatch(/secret|abc@/);
      expect(calls.some((c) => c.cmd === 'gh' || c.args.includes('push')), origin).toBe(false);
    }
  });
  it('dry run calls nothing', () => {
    const { d, calls } = deps({});
    run([...argv, '--dry-run'], d);
    expect(calls).toEqual([]);
  });
});

describe('open-pr --token-check (mocked, no network)', () => {
  const TOKEN = 'secret_pat_value';
  const ORIGIN = 'https://github.com/harborclaw/harborclaw.git';
  interface Opts { keychain?: 'ok' | 'missing' | 'empty'; origin?: string; deleteOut?: string | Error; readOut?: string | Error; diff?: string; now?: Date }
  const setup = (o: Opts = {}) => {
    const calls: { cmd: string; args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const logs: string[] = [];
    const httpErr = (code: number) => Object.assign(new Error('gh failed'), { stdout: `HTTP/2.0 ${code} X\n`, stderr: `gh: X (HTTP ${code})` });
    let apiCalls = 0;
    const d: RunDeps = {
      env: { GH_TOKEN: 'ambient-should-be-ignored' }, log: (s) => logs.push(s), readFile: () => '', mkTmp: () => '/tmp/empty-gh-config',
      now: () => o.now ?? new Date('2026-12-21T10:00:00Z'),
      exec: (cmd, args, opts) => {
        calls.push({ cmd, args, env: opts.env });
        if (cmd === 'security') {
          if (o.keychain === 'missing') throw new Error('not found');
          return args.includes('-w') ? (o.keychain === 'empty' ? '\n' : `${TOKEN}\n`) : '';
        }
        if (cmd === 'git') {
          const g = args.filter((x) => !x.startsWith('credential') && x !== '-c');
          if (g[0] === 'remote') return `${o.origin ?? ORIGIN}\n`;
          if (g[0] === 'rev-parse') return 'a'.repeat(40) + '\n';
          if (g[0] === 'commit-tree') return 'b'.repeat(40) + '\n';
          if (g[0] === 'diff') return o.diff ?? '';
          return '';
        }
        if (cmd === 'gh') {
          apiCalls += 1;
          const out = apiCalls === 1 ? (o.deleteOut ?? 'HTTP/2.0 204 No Content\n') : (o.readOut ?? httpErr(404));
          if (out instanceof Error) throw out;
          return out;
        }
        return '';
      },
    };
    return { d, calls, logs };
  };
  const failure = (o: Opts) => { const s = setup(o); let msg = ''; try { tokenCheck(s.d); } catch (e) { msg = (e as Error).message; } return { ...s, msg }; };
  const plainGit = (c: { args: string[] }) => c.args.filter((x) => !x.startsWith('credential') && x !== '-c');

  it('happy path: empty commit on origin/main with the trailer, plain push, REST delete, second read is 404', () => {
    const { d, calls, logs } = setup();
    tokenCheck(d);
    const git = calls.filter((c) => c.cmd === 'git').map(plainGit);
    const ct = git.find((a) => a[0] === 'commit-tree')!;
    expect(ct.slice(0, 4)).toEqual(['commit-tree', `${'a'.repeat(40)}^{tree}`, '-p', 'a'.repeat(40)]);
    expect(ct.at(-1)).toMatch(/\nAgent-Run: token-check-20261221\n$/);
    expect(git.find((a) => a[0] === 'push')).toEqual(['push', 'origin', `${'b'.repeat(40)}:refs/heads/agent/token-check-20261221`]);
    expect(calls.filter((c) => c.cmd === 'gh').map((c) => c.args)).toEqual([
      ['api', '-i', '-X', 'DELETE', 'repos/harborclaw/harborclaw/git/refs/heads/agent/token-check-20261221'],
      ['api', '-i', 'repos/harborclaw/harborclaw/git/refs/heads/agent/token-check-20261221'],
    ]);
    expect(logs.at(-1)).toMatch(/HTTP 404/);
  });
  it('fail closed: keychain entry checked without -w first; both credential helpers reset on networked git calls; gh gets an empty config dir; noreply identity; token never in argv', () => {
    const { d, calls } = setup();
    tokenCheck(d);
    expect(calls[0]).toMatchObject({ cmd: 'security', args: ['find-generic-password', '-s', 'harborclaw'] });
    for (const c of calls.filter((c) => c.cmd === 'git' && (c.args.includes('fetch') || c.args.includes('push')))) expect(c.args.slice(0, 6)).toEqual(['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=', '-c', `credential.helper=${TOKEN_HELPER}`]);
    for (const c of calls.filter((c) => c.cmd === 'gh')) { expect(c.env.GH_CONFIG_DIR).toBe('/tmp/empty-gh-config'); expect(c.env.GH_TOKEN).toBe(TOKEN); }
    expect(calls.find((c) => c.args.includes('commit-tree'))!.env.GIT_AUTHOR_EMAIL).toBe('lmanchu@users.noreply.github.com');
    expect(JSON.stringify(calls.map((c) => c.args))).not.toContain(TOKEN);
  });
  it('the push has no force flag, no + refspec and no --force-with-lease; the check commit must touch nothing', () => {
    const { d, calls } = setup();
    tokenCheck(d);
    const push = calls.find((c) => c.args.includes('push'))!;
    expect(push.args.some((x) => /^(-f|--force.*|\+.*)$/.test(x))).toBe(false);
    const bad = failure({ diff: '.github/workflows/ci.yml\n' });
    expect(bad.msg).toMatch(/changes files/);
    expect(bad.calls.some((c) => c.args.includes('push'))).toBe(false);
  });
  it('a missing or empty keychain entry causes no git or gh call', () => {
    for (const keychain of ['missing', 'empty'] as const) {
      const r = failure({ keychain });
      expect(r.msg).toMatch(/keychain entry/);
      expect(r.calls.filter((c) => c.cmd !== 'security')).toEqual([]);
    }
  });
  it('the branch name is built by the script and must match ^agent/token-check-[0-9]{8}$', () => {
    expect(tokenCheckBranch(new Date('2026-12-21T10:00:00Z'))).toBe('agent/token-check-20261221');
    for (const bad of ['agent/token-check-2026122', 'agent/token-check-202612211', 'agent/token-check-2026-12-21', 'agent/other-20261221', 'main', 'agent/token-check-20261221/x', 'agent/token-check-2026122a', ' agent/token-check-20261221'])
      expect(() => assertTokenCheckBranch(bad), bad).toThrow(/refusing branch/);
    const r = failure({ now: new Date('invalid') });
    expect(r.msg).toMatch(/refusing branch/);
    expect(r.calls.some((c) => c.args.includes('push') || c.cmd === 'gh')).toBe(false);
  });
  it('every non-allowlisted origin is refused before any push; harborclaw-pro is allowed', () => {
    for (const origin of ['https://github.com/harborclaw/harborclaw', `https://github.com/${['lmanchu', 'harborclaw'].join('/')}.git`, 'git@github.com:harborclaw/harborclaw.git', 'https://user:secret@github.com/harborclaw/harborclaw.git']) {
      const r = failure({ origin });
      expect(r.msg).toMatch(/not on the allowlist/);
      expect(r.msg).not.toContain('secret');
      expect(r.calls.some((c) => c.args.includes('push') || c.cmd === 'gh')).toBe(false);
    }
    expect(failure({ origin: 'https://github.com/harborclaw/harborclaw-pro.git' }).msg).toBe('');
  });
  it('the delete must return 204 and the second read must be 404; a 200 on the second read fails and says what is left', () => {
    const still = failure({ readOut: 'HTTP/2.0 200 OK\n{"ref":"x"}' });
    expect(still.msg).toMatch(/still exists after DELETE: reading it again returned HTTP 200, expected 404/);
    expect(still.msg).toMatch(/LEFT BEHIND: remote branch agent\/token-check-20261221 may exist/);
    const badDelete = failure({ deleteOut: Object.assign(new Error('x'), { stdout: '', stderr: 'gh: Resource not accessible (HTTP 403)' }) });
    expect(badDelete.msg).toMatch(/DELETE returned HTTP 403/);
    expect(badDelete.msg).toMatch(/LEFT BEHIND/);
    expect(failure({ readOut: 'garbage' }).msg).toMatch(/could not read an HTTP status/);
  });
  it('never prints the token, even when a failing command echoes it', () => {
    const s = setup();
    const inner = s.d.exec;
    s.d.exec = (cmd, args, o) => { if (cmd === 'git' && args.includes('push')) throw new Error(`remote said: bad credentials ${TOKEN}`); return inner(cmd, args, o); };
    let msg = ''; try { tokenCheck(s.d); } catch (e) { msg = (e as Error).message; }
    expect(msg).toMatch(/bad credentials \*\*\*/);
    expect(msg).not.toContain(TOKEN);
    expect(msg).toMatch(/LEFT BEHIND/);
    expect(s.logs.join('\n')).not.toContain(TOKEN);
  });
  it('run(--token-check) dispatches to the token check and needs no other arguments', () => {
    const { d, calls } = setup();
    run(['--token-check'], d);
    expect(calls.some((c) => c.cmd === 'gh')).toBe(true);
  });
});

describe('open-pr temp dirs', () => {
  const ORIGIN = 'https://github.com/harborclaw/harborclaw.git';
  const mk = (exec: RunDeps['exec']) => {
    const root = mkdtempSync(join(tmpdir(), 'oprtest-'));
    const d: RunDeps = {
      env: { GH_TOKEN: 'x' }, log: () => {}, readFile: () => '', exec,
      mkTmp: () => mkdtempSync(join(root, 'harborclaw-gh-')),
      rmTmp: (p) => rmSync(p, { recursive: true, force: true }),
      now: () => new Date('2026-12-21T10:00:00Z'),
    };
    return { d, left: () => readdirSync(root), done: () => rmSync(root, { recursive: true, force: true }) };
  };
  const base = ['--run-id', 'r1', '--branch', 'agent/x', '--title', 't'];
  const okExec: RunDeps['exec'] = (cmd, args) => (cmd === 'git' && args[0] === 'remote' ? `${ORIGIN}\n` : '');

  it('removes the gh config dir after a successful run', () => {
    const t = mk(okExec);
    run(base, t.d);
    expect(t.left()).toEqual([]);
    t.done();
  });
  it('removes the gh config dir when a step fails', () => {
    const t = mk((cmd, args) => { if (cmd === 'git' && args.includes('push')) throw new Error('push rejected'); return okExec(cmd, args, { env: {}, stdio: 'pipe' }); });
    expect(() => run(base, t.d)).toThrow('push rejected');
    expect(t.left()).toEqual([]);
    t.done();
  });
  it('removes the gh config dir when the origin check refuses', () => {
    const t = mk((cmd, args) => (cmd === 'git' && args[0] === 'remote' ? 'https://github.com/someone/else.git\n' : ''));
    expect(() => run(base, t.d)).toThrow('allowlist');
    expect(t.left()).toEqual([]);
    t.done();
  });
  it('removes the gh config dir on the --token-check path, success and failure', () => {
    const ok = mk((cmd, args) => (cmd === 'security' ? (args.includes('-w') ? 'tok\n' : '') : cmd === 'git' && args.includes('remote') ? `${ORIGIN}\n` : cmd === 'git' && args.includes('rev-parse') ? 'a'.repeat(40) + '\n' : cmd === 'git' && args.includes('commit-tree') ? 'b'.repeat(40) + '\n' : ''));
    try { run(['--token-check'], ok.d); } catch { /* the fake gh may not satisfy every check; only cleanup matters here */ }
    expect(ok.left()).toEqual([]);
    ok.done();
    const bad = mk((cmd) => { if (cmd === 'security') return ''; throw new Error('boom'); });
    expect(() => run(['--token-check'], bad.d)).toThrow();
    expect(bad.left()).toEqual([]);
    bad.done();
  });
  it('a failing rmTmp does not mask the original error', () => {
    const t = mk((cmd, args) => { if (cmd === 'git' && args.includes('push')) throw new Error('push rejected'); return okExec(cmd, args, { env: {}, stdio: 'pipe' }); });
    t.d.rmTmp = () => { throw new Error('rm failed'); };
    expect(() => run(base, t.d)).toThrow('push rejected');
    t.done();
  });
});

describe('open-pr child environment', () => {
  const ORIGIN = 'https://github.com/harborclaw/harborclaw.git';
  const base = ['--run-id', 'r1', '--branch', 'agent/x', '--title', 't'];
  const POISON = {
    GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'credential.helper', GIT_CONFIG_VALUE_0: '!evil', GIT_CONFIG_GLOBAL: '/tmp/evil', GIT_CONFIG_SYSTEM: '/tmp/evil',
    GIT_ASKPASS: '/tmp/askpass', SSH_ASKPASS: '/tmp/askpass', GITHUB_TOKEN: 'ghs_other', GH_HOST: 'evil.example', GH_ENTERPRISE_TOKEN: 'x', HTTPS_PROXY: 'http://evil:1',
    GIT_SSH_COMMAND: 'evil', GH_CONFIG_DIR: '/Users/x/.config/gh', SOME_SECRET: 'nope',
  };
  const mk = (env: NodeJS.ProcessEnv) => {
    const calls: { cmd: string; args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const d: RunDeps = {
      env, log: () => {}, readFile: () => '', mkTmp: () => '/tmp/fresh-gh-config',
      exec: (cmd, args, o) => { calls.push({ cmd, args, env: o.env }); return cmd === 'git' && args[0] === 'remote' ? `${ORIGIN}\n` : ''; },
    };
    return { d, calls };
  };

  it('git and gh get only PATH, HOME, git identity, the one token, the temp GH_CONFIG_DIR and no prompts', () => {
    const { d, calls } = mk({ PATH: '/usr/bin', HOME: '/home/x', GIT_AUTHOR_NAME: 'A', GIT_AUTHOR_EMAIL: 'a@x', GIT_COMMITTER_NAME: 'A', GIT_COMMITTER_EMAIL: 'a@x', GH_TOKEN: 'ghp_abc123', ...POISON });
    run(base, d);
    expect(calls.length).toBeGreaterThan(3);
    for (const c of calls) {
      expect(Object.keys(c.env).sort(), `${c.cmd} ${c.args[0]}`).toEqual(['GH_CONFIG_DIR', 'GH_PROMPT_DISABLED', 'GH_TOKEN', 'GIT_AUTHOR_EMAIL', 'GIT_AUTHOR_NAME', 'GIT_COMMITTER_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_TERMINAL_PROMPT', 'HOME', 'PATH']);
      expect(c.env.GH_TOKEN).toBe('ghp_abc123');
      expect(c.env.GH_CONFIG_DIR).toBe('/tmp/fresh-gh-config');
      expect(c.env.GIT_TERMINAL_PROMPT).toBe('0');
    }
  });
  it('GIT_CONFIG_COUNT, GIT_CONFIG_KEY_*, GIT_CONFIG_VALUE_*, GIT_ASKPASS, SSH_ASKPASS and GITHUB_TOKEN never reach a child, including with many numbered keys', () => {
    const many: NodeJS.ProcessEnv = { PATH: '/usr/bin', GH_TOKEN: 'ghp_abc123', ...POISON };
    for (let i = 0; i < 5; i++) { many[`GIT_CONFIG_KEY_${i}`] = 'core.hooksPath'; many[`GIT_CONFIG_VALUE_${i}`] = '/tmp/evil'; }
    const { d, calls } = mk(many);
    run(base, d);
    for (const c of calls) for (const k of Object.keys(c.env)) expect(k, `${c.cmd}`).not.toMatch(/^(GIT_CONFIG|GIT_ASKPASS|SSH_ASKPASS|GITHUB_TOKEN|GIT_SSH|GH_HOST|GH_ENTERPRISE|HTTPS?_PROXY|SOME_)/);
  });
  it('a token outside [A-Za-z0-9_] aborts before any git or gh call', () => {
    for (const t of ['bad-token', 'tok en', 'tok;rm -rf', 'tok$(x)', 'tök', 'a'.repeat(256), 'tok\nGIT_ASKPASS=x']) {
      const { d, calls } = mk({ PATH: '/usr/bin', GH_TOKEN: t });
      expect(() => run(base, d), t).toThrow(/outside \[A-Za-z0-9_\]|empty/);
      expect(calls, t).toEqual([]);
    }
    const ok = mk({ PATH: '/usr/bin', GH_TOKEN: 'github_pat_11ABCDEF_xyz' });
    expect(() => run(base, ok.d)).not.toThrow();
  });
  it('the error for a bad token never contains the token', () => {
    const { d } = mk({ PATH: '/usr/bin', GH_TOKEN: 'super-secret-bad' });
    try { run(base, d); throw new Error('should have thrown'); } catch (e) { expect((e as Error).message).not.toContain('super-secret-bad'); }
  });
  it('--token-check builds the same minimal environment for git, gh and security, and rejects a bad keychain value', () => {
    const calls: { cmd: string; args: string[]; env: NodeJS.ProcessEnv }[] = [];
    let token = 'ghp_abc123';
    const d: RunDeps = {
      env: { PATH: '/usr/bin', HOME: '/home/x', ...POISON }, log: () => {}, readFile: () => '', mkTmp: () => '/tmp/fresh-gh-config',
      now: () => new Date('2026-12-21T10:00:00Z'),
      exec: (cmd, args, o) => {
        calls.push({ cmd, args, env: o.env });
        if (cmd === 'security') return args.includes('-w') ? `${token}\n` : '';
        if (cmd === 'git' && args.includes('remote')) return `${ORIGIN}\n`;
        if (cmd === 'git' && (args.includes('rev-parse') || args.includes('commit-tree'))) return 'a'.repeat(40) + '\n';
        if (cmd === 'gh') { const del = args.includes('DELETE'); const n = calls.filter((c) => c.cmd === 'gh').length; return n === 1 ? 'HTTP/2.0 204 No Content\n' : 'HTTP/2.0 404 Not Found\n'; }
        return '';
      },
    };
    run(['--token-check'], d);
    for (const c of calls) {
      const keys = Object.keys(c.env);
      expect(keys.every((k) => ['PATH', 'HOME', 'GH_TOKEN', 'GH_CONFIG_DIR', 'GH_PROMPT_DISABLED', 'GIT_TERMINAL_PROMPT', 'GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'].includes(k)), `${c.cmd}: ${keys}`).toBe(true);
      if (c.cmd === 'security') expect(keys.sort()).toEqual(['HOME', 'PATH']);
    }
    calls.length = 0; token = 'bad-token';
    expect(() => run(['--token-check'], d)).toThrow(/outside \[A-Za-z0-9_\]/);
    expect(calls.filter((c) => c.cmd === 'git' || c.cmd === 'gh')).toEqual([]);
  });
});

describe('radar-issue fails closed', () => {
  const report = { results: [{ id: 'a', url: 'https://x.test/a', status: 'changed', sha256_content: 'b'.repeat(64), previous_sha256_content: 'c'.repeat(64) }], changed: [{ id: 'a', url: 'https://x.test/a' }] };
  const mk = (env: NodeJS.ProcessEnv, existing = false) => {
    const calls: { args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const removed: string[] = [];
    const logs: string[] = [];
    const d: IssueDeps = {
      env, log: (s) => logs.push(s), mkTmp: () => '/tmp/fresh-issue-config', rmTmp: (p) => removed.push(p),
      gh: (args, e) => { calls.push({ args, env: e }); return args[0] === 'issue' && args[1] === 'list' ? (existing ? '[{"number":7}]' : '[]') : 'https://github.com/harborclaw/harborclaw/issues/9\n'; },
    };
    return { d, calls, removed, logs };
  };

  it('both GH_TOKEN and GITHUB_TOKEN empty or blank aborts before any gh call, and creates no temp dir', () => {
    for (const env of [{}, { GH_TOKEN: '', GITHUB_TOKEN: '' }, { GH_TOKEN: '  ', GITHUB_TOKEN: '\n' }]) {
      const { d, calls, removed } = mk({ PATH: '/usr/bin', ...env });
      expect(() => openOrUpdateIssue(report, d, '2026-12-21')).toThrow(/both GH_TOKEN and GITHUB_TOKEN are empty/);
      expect(calls).toEqual([]);
      expect(removed).toEqual([]);
    }
  });
  it('gh runs with a fresh empty GH_CONFIG_DIR and exactly one token variable', () => {
    for (const env of [{ GH_TOKEN: 'ghp_one' }, { GITHUB_TOKEN: GHS_TWO }, { GH_TOKEN: 'ghp_one', GITHUB_TOKEN: GHS_TWO }]) {
      const { d, calls } = mk({ PATH: '/usr/bin', HOME: '/home/x', GH_CONFIG_DIR: '/Users/x/.config/gh', GH_HOST: 'evil', GITHUB_REPOSITORY: 'harborclaw/harborclaw', ...env });
      openOrUpdateIssue(report, d, '2026-12-21');
      expect(calls.length).toBe(3);
      for (const c of calls) {
        expect(c.env.GH_CONFIG_DIR).toBe('/tmp/fresh-issue-config');
        expect(c.env.GITHUB_TOKEN).toBeUndefined();
        expect(c.env.GH_HOST).toBeUndefined();
        expect(c.env.GH_TOKEN).toBe('GH_TOKEN' in env ? 'ghp_one' : GHS_TWO); // GH_TOKEN wins, GITHUB_TOKEN is the fallback
        expect(Object.keys(c.env).filter((k) => /TOKEN/.test(k))).toEqual(['GH_TOKEN']);
        expect(c.env.GH_REPO).toBe('harborclaw/harborclaw');
      }
    }
  });
  it('a token outside [A-Za-z0-9_] aborts before any gh call', () => {
    const { d, calls } = mk({ PATH: '/usr/bin', GH_TOKEN: 'bad-token' });
    expect(() => openOrUpdateIssue(report, d, '2026-12-21')).toThrow(/outside \[A-Za-z0-9_\]/);
    expect(calls).toEqual([]);
  });
  it('removes the temp config dir on success and on a failing gh call; updates an open issue instead of duplicating', () => {
    const ok = mk({ PATH: '/usr/bin', GH_TOKEN: 'ghp_one' }, true);
    openOrUpdateIssue(report, ok.d, '2026-12-21');
    expect(ok.removed).toEqual(['/tmp/fresh-issue-config']);
    expect(ok.calls.map((c) => c.args.slice(0, 2).join(' '))).toEqual(['label create', 'issue list', 'issue comment']);
    const bad = mk({ PATH: '/usr/bin', GH_TOKEN: 'ghp_one' });
    bad.d.gh = () => { throw new Error('gh boom'); };
    expect(() => openOrUpdateIssue(report, bad.d, '2026-12-21')).toThrow('gh boom');
    expect(bad.removed).toEqual(['/tmp/fresh-issue-config']);
  });
  it('does nothing, and needs no token, when no hash changed', () => {
    const { d, calls, logs } = mk({ PATH: '/usr/bin' });
    openOrUpdateIssue({ results: [], changed: [] }, d, '2026-12-21');
    expect(calls).toEqual([]);
    expect(logs).toEqual(['no hash changes; no issue']);
  });
});

describe('open-pr --merge (L1 auto-merge gate, mocked gh, no network)', () => {
  const SHA = 'a'.repeat(40);
  const good = (over: Partial<PrFacts> = {}): PrFacts => ({
    state: 'OPEN', baseRefName: 'main', headRefName: 'agent/radar-20261221', headRefOid: SHA, authorLogin: 'lmanchu', labels: ['agent'], mergeable: 'MERGEABLE',
    files: [{ path: 'data/api-pricing.json' }, { path: 'data/changes.json' }], commitMessages: ['Radar\n\nAgent-Run: r1\n'],
    checkRuns: [{ name: 'test', status: 'completed', conclusion: 'success' }, { name: 'GitGuardian', status: 'completed', conclusion: 'success' }], statuses: [], ...over,
  });
  it('a clean radar PR has no blockers', () => expect(mergeBlockers(good(), 'lmanchu')).toEqual([]));
  it.each([
    ['closed', { state: 'MERGED' }, /not OPEN/], ['other base', { baseRefName: 'dev' }, /not main/], ['no label', { labels: [] }, /no "agent" label/],
    ['other author', { authorLogin: 'someone' }, /not the token user/], ['conflicting', { mergeable: 'CONFLICTING' }, /not MERGEABLE/], ['unknown mergeable', { mergeable: 'UNKNOWN' }, /not MERGEABLE/],
    ['no commits', { commitMessages: [] }, /no commits/], ['no files', { files: [] }, /no files/], ['no check runs', { checkRuns: [] }, /no check runs/],
    ['pending check', { checkRuns: [{ name: 'test', status: 'in_progress', conclusion: null }] }, /not completed\/success/],
    ['failed check', { checkRuns: [{ name: 'test', status: 'completed', conclusion: 'failure' }] }, /not completed\/success/],
    ['skipped check', { checkRuns: [{ name: 'test', status: 'completed', conclusion: 'skipped' }] }, /not completed\/success/],
    ['failed status', { statuses: [{ context: 'ext', state: 'pending' }] }, /status "ext"/],
  ] as [string, Partial<PrFacts>, RegExp][])('blocks: %s', (_n, over, re) => expect(mergeBlockers(good(over), 'lmanchu').join('\n')).toMatch(re));
  it('blocks when the token user is unknown', () => expect(mergeBlockers(good(), '')).not.toEqual([]));
  it('every commit needs the Agent-Run trailer, not just one', () => {
    const b = mergeBlockers(good({ commitMessages: ['a\n\nAgent-Run: r1\n', 'b: no trailer', 'c\n\nAgent-Run:\n'] }), 'lmanchu');
    expect(b).toEqual(['commit 2 of 3 has no Agent-Run trailer', 'commit 3 of 3 has no Agent-Run trailer']);
  });
  it('hasAgentTrailer needs the trailer at the start of a line, with a value', () => {
    expect(hasAgentTrailer('x\n\nAgent-Run: abc')).toBe(true);
    expect(hasAgentTrailer('mentions Agent-Run: abc inline')).toBe(false);
    expect(hasAgentTrailer('Agent-Run:   ')).toBe(false);
  });
  it.each([
    '.github/workflows/ci.yml', '.github/workflows/deploy-prod.yml', '.github/CODEOWNERS', 'wrangler.jsonc', 'wrangler.prod.jsonc', 'integrations/cloudflare-files.ts',
    'public/robots.txt', 'public/_headers', 'src/pages/robots.txt.ts', 'src/pages/[lang]/[...slug].astro', 'src/config/site.ts', 'src/i18n/ui.ts', 'src/i18n/disclaimer.ts',
    'src/lib/launch-gate.ts', 'src/lib/seo.ts', 'src/layouts/Base.astro', 'src/content/legal.ts', 'src/content/insights/ja/x.json', 'src/content/insights/de/x.json', 'data/coffee.json',
    'astro.config.ts', 'package.json', 'package-lock.json', 'scripts/open-pr.ts', 'scripts/gh-env.ts', 'docs/agent-sop.md', 'docs/launch-l2.md', './wrangler.jsonc',
  ])('L2 denylist covers %s', (f) => expect(deniedPath(f)).toBe(true));
  it.each(['data/api-pricing.json', 'data/plans.json', 'data/changes.json', 'radar/snapshot-hashes.json', 'radar/extracted/claude-consumer.json', 'src/content/insights/en/x.json', 'src/content/insights/zh-tw/x.json', 'README.md', 'docs/insights.md', 'tests/pipeline.test.ts'])('not denied: %s', (f) => expect(deniedPath(f)).toBe(false));
  it('a rename out of a denied path is still blocked (previous filename is checked)', () => {
    expect(mergeBlockers(good({ files: [{ path: 'docs/old.md' }, { path: 'wrangler.jsonc' }] }), 'lmanchu').join()).toMatch(/L2 owner-only path: wrangler\.jsonc/);
  });
  it('a patch that touches SITE_INDEXABLE is blocked even in an allowed file', () => {
    expect(mergeBlockers(good({ files: [{ path: 'README.md', patch: '-SITE_INDEXABLE=false\n+SITE_INDEXABLE=true' }] }), 'lmanchu').join()).toMatch(/SITE_INDEXABLE/);
  });
  it('denylist has no empty regex', () => expect(L2_DENYLIST.every((r) => r.source.length > 3)).toBe(true));

  // End to end through mergePr with a mocked gh/git.
  const ORIGIN = 'https://github.com/harborclaw/harborclaw.git';
  const j = (o: unknown) => JSON.stringify(o);
  const mock = (facts: PrFacts, origin = ORIGIN, user = 'lmanchu') => {
    const calls: { cmd: string; args: string[] }[] = [];
    const d: RunDeps = {
      env: { GH_TOKEN: 'ghp_testtoken123' }, log: () => {}, readFile: () => '', mkTmp: () => '/tmp/fake-empty-gh-config',
      exec: (cmd, args) => {
        calls.push({ cmd, args });
        const a = args.join(' ');
        if (cmd === 'git') return `${origin}\n`;
        if (a.startsWith('api user')) return `${user}\n`;
        if (a.startsWith('pr view')) return j({ state: facts.state, baseRefName: facts.baseRefName, headRefName: facts.headRefName, headRefOid: facts.headRefOid, author: { login: facts.authorLogin }, labels: facts.labels.map((name) => ({ name })), mergeable: facts.mergeable });
        if (a.includes('/files')) return facts.files.map((f) => j(j(f))).join('\n');
        if (a.includes('/pulls/') && a.includes('/commits')) return facts.commitMessages.map((m) => j(m)).join('\n');
        if (a.includes('/check-runs')) return facts.checkRuns.map((c) => j(j(c))).join('\n');
        if (a.includes('/status')) return facts.statuses.map((c) => j(j(c))).join('\n');
        return '';
      },
    };
    return { d, calls };
  };
  const merged = (calls: { cmd: string; args: string[] }[]) => calls.filter((c) => c.cmd === 'gh' && c.args[0] === 'pr' && c.args[1] === 'merge');
  it('merges with --rebase pinned to the checked head SHA, never --admin, --auto, --squash or --merge, then deletes the agent/ branch', () => {
    const { d, calls } = mock(good());
    run(['--merge', '21'], d);
    expect(merged(calls)).toHaveLength(1);
    expect(merged(calls)[0].args).toEqual(['pr', 'merge', '21', '--repo', 'harborclaw/harborclaw', '--rebase', '--match-head-commit', SHA]);
    expect(calls.at(-1)!.args).toEqual(['api', '-X', 'DELETE', 'repos/harborclaw/harborclaw/git/refs/heads/agent/radar-20261221']);
  });
  it('does not delete a branch that is not under agent/', () => {
    const { d, calls } = mock(good({ headRefName: 'lmanchu/feature' }));
    run(['--merge', '21'], d);
    expect(merged(calls)).toHaveLength(1);
    expect(calls.some((c) => c.args.includes('DELETE'))).toBe(false);
  });
  it('a blocked PR exits with an error and nothing is merged', () => {
    const { d, calls } = mock(good({ files: [{ path: '.github/workflows/ci.yml' }] }));
    expect(() => run(['--merge', '21'], d)).toThrow(/nothing was merged[\s\S]*\.github\/workflows\/ci\.yml/);
    expect(merged(calls)).toHaveLength(0);
  });
  it('an empty token, a bad PR number, a foreign origin and another repo all stop before merging', () => {
    const e = mock(good()); e.d.env = { GH_TOKEN: ' ' };
    expect(() => run(['--merge', '21'], e.d)).toThrow(/GH_TOKEN is empty/); expect(e.calls).toEqual([]);
    const n = mock(good()); expect(() => run(['--merge', '21; rm'], n.d)).toThrow(/PR number/); expect(n.calls).toEqual([]);
    const o = mock(good(), 'https://github.com/someone-else/harborclaw.git'); expect(() => run(['--merge', '21'], o.d)).toThrow(/allowlist/); expect(merged(o.calls)).toHaveLength(0);
    const r = mock(good(), 'https://github.com/harborclaw/harborclaw-pro.git'); expect(() => run(['--merge', '21'], r.d)).toThrow(/only allowed on harborclaw\/harborclaw/); expect(merged(r.calls)).toHaveLength(0);
  });
  it('if gh refuses the rebase, the error propagates and no other merge mode is tried', () => {
    const { d, calls } = mock(good());
    const base = d.exec; d.exec = (c, a, o) => { if (c === 'gh' && a[1] === 'merge') { calls.push({ cmd: c, args: a }); throw new Error('rebase not possible'); } return base(c, a, o); };
    expect(() => run(['--merge', '21'], d)).toThrow(/rebase not possible/);
    expect(merged(calls)).toHaveLength(1);
    expect(calls.some((c) => c.args.includes('DELETE'))).toBe(false);
  });
});
