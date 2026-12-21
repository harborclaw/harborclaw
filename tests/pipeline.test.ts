import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { currenciesSeen, priceSnippets } from '../scripts/fetch/probe';
import { buildIssueBody } from '../scripts/radar-issue';
import { TOKEN_HELPER, assertTokenCheckBranch, commitMessage, originAllowed, plan, pushArgs, run, tokenCheck, tokenCheckBranch, type RunDeps } from '../scripts/open-pr';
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
    const { d, calls } = deps({ GH_TOKEN: 'test-token-value', GITHUB_TOKEN: 'other', GH_CONFIG_DIR: '/Users/x/.config/gh' });
    run(argv, d);
    const gh = calls.filter((c) => c.cmd === 'gh');
    expect(gh.length).toBeGreaterThan(0);
    for (const c of gh) {
      expect(c.env.GH_CONFIG_DIR).toBe('/tmp/fake-empty-gh-config');
      expect(c.env.GH_TOKEN).toBe('test-token-value');
      expect(c.env.GITHUB_TOKEN).toBeUndefined();
    }
  });
  it('git push resets both credential helpers, then installs a helper that answers only from GH_TOKEN; the token is never in argv', () => {
    const { d, calls } = deps({ GH_TOKEN: 'test-token-value' });
    run(argv, d);
    const push = calls.find((c) => c.cmd === 'git' && c.args.includes('push'))!;
    expect(push.args.slice(0, 6)).toEqual(['-c', 'credential.helper=', '-c', 'credential.https://github.com.helper=', '-c', `credential.helper=${TOKEN_HELPER}`]);
    expect(push.args.slice(6)).toEqual(['push', '-u', 'origin', 'agent/x']);
    expect(TOKEN_HELPER).toContain('$GH_TOKEN');
    expect(JSON.stringify(calls.map((c) => c.args))).not.toContain('test-token-value');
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
      const { d, calls } = deps({ GH_TOKEN: 't' }, origin);
      run(argv, d);
      expect(calls.some((c) => c.args.includes('push'))).toBe(true);
    }
    for (const origin of REFUSE) {
      const { d, calls } = deps({ GH_TOKEN: 't' }, origin);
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
  const TOKEN = 'secret-pat-value';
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
