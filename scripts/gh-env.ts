// Shared by open-pr.ts and radar-issue.ts: the environment git and gh run with, and the token check.
// The child environment is built from scratch (an allow-list), never copied from the parent, so nothing ambient
// (GIT_CONFIG_COUNT / GIT_CONFIG_KEY_* / GIT_CONFIG_VALUE_*, GIT_ASKPASS, SSH_ASKPASS, GITHUB_TOKEN, GH_HOST, proxies ...) can reach git or gh.

/** GitHub token alphabet: classic and fine-grained PATs, app and Actions tokens are all [A-Za-z0-9_]. */
export const TOKEN_RE = /^[A-Za-z0-9_]{1,255}$/;

/** Variables copied from the parent when present. PATH finds git and gh, HOME is what git reads its global config from. The GIT_AUTHOR_* / GIT_COMMITTER_* identity is set by the caller per commit. */
export const PASS_THROUGH = ['PATH', 'HOME', 'GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'] as const;

/** Throws unless the token is non-empty and matches the GitHub PAT alphabet. The message never contains the token. */
export function assertToken(token: string | undefined): string {
  const t = (token ?? '').trim();
  if (!t) throw new Error('the GitHub token is empty. Refusing to run: no gh or git call is made without an explicit token.');
  if (!TOKEN_RE.test(t)) throw new Error('the GitHub token has characters outside [A-Za-z0-9_] (or is longer than 255). Refusing to run.');
  return t;
}

/** Exactly one token variable (GH_TOKEN), a throwaway GH_CONFIG_DIR, no prompts. */
export function minimalEnv(parent: NodeJS.ProcessEnv, token: string, configDir: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const k of PASS_THROUGH) if (parent[k] !== undefined) env[k] = parent[k];
  return { ...env, GH_TOKEN: token, GH_CONFIG_DIR: configDir, GH_PROMPT_DISABLED: '1', GIT_TERMINAL_PROMPT: '0' };
}

/** For calls that need no token (the keychain lookup). */
export function tokenlessEnv(parent: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const k of ['PATH', 'HOME'] as const) if (parent[k] !== undefined) env[k] = parent[k];
  return env;
}

/** radar-issue: GH_TOKEN wins, GITHUB_TOKEN is the fallback (Actions provides GITHUB_TOKEN). Both empty aborts. Only the chosen one is passed on, as GH_TOKEN. */
export function pickToken(parent: NodeJS.ProcessEnv): string {
  const gh = (parent.GH_TOKEN ?? '').trim();
  const gt = (parent.GITHUB_TOKEN ?? '').trim();
  if (!gh && !gt) throw new Error('both GH_TOKEN and GITHUB_TOKEN are empty. Refusing to run gh.');
  return assertToken(gh || gt);
}
