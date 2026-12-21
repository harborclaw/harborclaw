import { spawn } from 'node:child_process';

export interface CliRun { stdout: string; stderr: string; code: number | null; timedOut: boolean; wall_ms: number }

/** Only these variables reach the child. No GH_TOKEN, no API keys; the CLIs use their own stored login via HOME. */
const ENV_ALLOW = ['PATH', 'HOME', 'USER', 'LOGNAME', 'LANG', 'LC_ALL', 'TMPDIR', 'SHELL', 'CODEX_HOME', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME'];

export function cleanEnv(src: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const k of ENV_ALLOW) if (src[k] !== undefined) out[k] = src[k];
  return out;
}

/** Run a CLI with the payload on stdin, no shell, hard timeout, capped output. Never logs args or env. */
export function runCli(cmd: string, args: string[], o: { input: string; cwd: string; timeoutMs: number; env?: NodeJS.ProcessEnv; maxBytes?: number }): Promise<CliRun> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const max = o.maxBytes ?? 8 * 1024 * 1024;
    const child = spawn(cmd, args, { cwd: o.cwd, env: o.env ?? cleanEnv(), stdio: ['pipe', 'pipe', 'pipe'], shell: false });
    let stdout = '', stderr = '', timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, o.timeoutMs);
    child.stdout.on('data', (d: Buffer) => { if (stdout.length < max) stdout += d.toString('utf8'); });
    child.stderr.on('data', (d: Buffer) => { if (stderr.length < max) stderr += d.toString('utf8'); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ stdout, stderr: stderr + String(e.message), code: null, timedOut, wall_ms: Date.now() - t0 }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ stdout, stderr, code, timedOut, wall_ms: Date.now() - t0 }); });
    child.stdin.on('error', () => { /* child exited early */ });
    child.stdin.end(o.input);
  });
}
