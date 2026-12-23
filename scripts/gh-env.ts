// Shared by open-pr.ts and radar-issue.ts: the environment git and gh run with, and the token check.
// The child environment is built from scratch (an allow-list), never copied from the parent, so nothing ambient
// (GIT_CONFIG_COUNT / GIT_CONFIG_KEY_* / GIT_CONFIG_VALUE_*, GIT_ASKPASS, SSH_ASKPASS, GITHUB_TOKEN, GH_HOST, proxies ...) can reach git or gh.

/** PATs (classic ghp_, fine-grained github_pat_) and every other non-ghs_ token: unchanged, [A-Za-z0-9_] up to 255. GitHub does not document an alphabet or length for PATs, so this path is not loosened. */
export const TOKEN_RE = /^[A-Za-z0-9_]{1,255}$/;

/**
 * GitHub App installation tokens, which is what the Actions GITHUB_TOKEN is. Since the April 2026 rollout they are stateless JWTs, `ghs_APPID_JWT`,
 * ~520 characters with two dots; the old opaque form has no dots. GitHub's own recommended regex for both is `ghs_[A-Za-z0-9\.\-_]{36,}`
 * (https://github.blog/changelog/2026-05-15-github-app-installation-tokens-per-request-override-header, editor's note of 2026-05-26).
 * The 2048 upper bound is ours, not GitHub's: the length "will vary based on the data stored within it" and no maximum is documented.
 * Only dots, hyphens and underscores are added, and only behind the `ghs_` prefix. No whitespace, control character, quote or shell metacharacter is allowed.
 */
export const INSTALLATION_TOKEN_RE = /^ghs_[A-Za-z0-9.\-_]{36,2043}$/;

/** Variables copied from the parent when present. PATH finds git and gh, HOME is what git reads its global config from. The GIT_AUTHOR_* / GIT_COMMITTER_* identity is set by the caller per commit. */
export const PASS_THROUGH = ['PATH', 'HOME', 'GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL'] as const;

/** Throws unless the token is non-empty and matches a documented GitHub token shape. Never trims: a stray newline or space is rejected, not repaired. The message never contains the token. */
export function assertToken(token: string | undefined): string {
  const t = token ?? '';
  if (!t.trim()) throw new Error('the GitHub token is empty. Refusing to run: no gh or git call is made without an explicit token.');
  if (t.startsWith('ghs_')) {
    if (!INSTALLATION_TOKEN_RE.test(t)) throw new Error('the GitHub installation token (ghs_) has characters outside [A-Za-z0-9._-], whitespace, or a length outside 40-2047. Refusing to run.');
    return t;
  }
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
  const gh = parent.GH_TOKEN ?? '';
  const gt = parent.GITHUB_TOKEN ?? '';
  if (!gh.trim() && !gt.trim()) throw new Error('both GH_TOKEN and GITHUB_TOKEN are empty. Refusing to run gh.');
  return assertToken(gh.trim() ? gh : gt);
}
