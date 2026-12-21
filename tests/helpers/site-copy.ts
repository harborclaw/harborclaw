// Build the site in a temporary copy of the repo, so a test can change data, content or env without touching the working tree.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface SiteCopy { root: string; dist: string; cleanup: () => void }

/** `prepare(root)` runs before the build (edit files in the copy). `env` is added to the build env; PUBLIC_CF_WA_TOKEN is cleared unless given. */
export function buildCopy(prepare: (root: string) => void, env: Record<string, string> = {}): SiteCopy {
  const root = mkdtempSync(join(tmpdir(), 'harborclaw-site-'));
  execFileSync('rsync', ['-a', '--exclude', 'node_modules', '--exclude', 'dist', '--exclude', '.git', '--exclude', '.snapshots', '--exclude', '.astro', '--exclude', '.wrangler', './', `${root}/`]);
  symlinkSync(join(process.cwd(), 'node_modules'), join(root, 'node_modules'));
  prepare(root);
  const clean = { ...process.env, PUBLIC_CF_WA_TOKEN: '', ...env };
  execFileSync(process.execPath, [join(process.cwd(), 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: root, env: clean, stdio: 'pipe' });
  return { root, dist: join(root, 'dist'), cleanup: () => rmSync(root, { recursive: true, force: true }) };
}
