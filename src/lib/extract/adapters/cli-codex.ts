import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SYSTEM_PROMPT, buildUserPayload } from '../prompt';
import { runCli } from '../run-cli';
import { OUTPUT_SCHEMAS, parseModelJson } from '../schemas';
import type { ExtractRequest, ExtractResult, Extractor, Usage } from '../types';

/**
 * `codex exec`. Codex has no "no tools" switch, so the lock-down is the strictest available (from `codex exec --help`):
 *   -s read-only (no writes, no network)  --ignore-user-config (no user MCP servers/config)  --ignore-rules
 *   --ephemeral  --skip-git-repo-check  -C <empty temp dir>  --output-schema <schema>  prompt on stdin
 * Residual risk: the built-in sandboxed shell still exists; the empty cwd and read-only sandbox mean it can reach nothing of value.
 */
export const codexArgs = (model: string, cwd: string, schemaFile: string, outFile: string): string[] => [
  'exec', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--skip-git-repo-check',
  '-s', 'read-only', '-C', cwd, '-m', model, '--json', '--color', 'never',
  '--output-schema', schemaFile, '-o', outFile, '-',
];

/** Codex strict structured output needs every property listed in `required` and additionalProperties false (ours already do). */
export function parseCodexEvents(jsonl: string): { usage: Usage; error?: string } {
  const usage: Usage = {};
  let error: string | undefined;
  for (const line of jsonl.split('\n')) {
    if (!line.startsWith('{')) continue;
    try {
      const e = JSON.parse(line);
      if (e.type === 'turn.completed' && e.usage) {
        usage.input_tokens = (usage.input_tokens ?? 0) + (e.usage.input_tokens ?? 0);
        usage.output_tokens = (usage.output_tokens ?? 0) + (e.usage.output_tokens ?? 0);
        usage.cached_input_tokens = (usage.cached_input_tokens ?? 0) + (e.usage.cached_input_tokens ?? 0);
      }
      if (e.type === 'error' || e.type === 'turn.failed') error = String(e.message ?? e.error?.message ?? 'codex error').slice(0, 200);
    } catch { /* ignore non-JSON lines */ }
  }
  return { usage, error };
}

export class CodexCliExtractor implements Extractor {
  readonly id: string;
  constructor(private model: string, private timeoutMs = 300_000, private bin = 'codex') { this.id = `cli:codex:${model}`; }

  async extract(req: ExtractRequest): Promise<ExtractResult> {
    const work = mkdtempSync(join(tmpdir(), 'hc-codex-'));
    const cwd = join(work, 'empty');
    try {
      mkdirSync(cwd);
      const schemaFile = join(work, 'schema.json');
      const outFile = join(work, 'last.txt');
      writeFileSync(schemaFile, JSON.stringify(OUTPUT_SCHEMAS[req.task]));
      const r = await runCli(this.bin, codexArgs(this.model, cwd, schemaFile, outFile), { input: `${SYSTEM_PROMPT}\n\n${buildUserPayload(req)}`, cwd, timeoutMs: this.timeoutMs });
      const ev = parseCodexEvents(r.stdout);
      if (r.timedOut) return { ok: false, usage: ev.usage, wall_ms: r.wall_ms, error: 'timeout' };
      let text = '';
      try { text = readFileSync(outFile, 'utf8'); } catch { /* no output */ }
      if (!text.trim()) return { ok: false, usage: ev.usage, wall_ms: r.wall_ms, error: ev.error ?? `no output (exit ${r.code}): ${r.stderr.slice(-200)}` };
      const parsed = parseModelJson(req.task, text);
      return parsed.ok ? { ok: true, data: parsed.data, usage: ev.usage, wall_ms: r.wall_ms } : { ok: false, usage: ev.usage, wall_ms: r.wall_ms, error: parsed.error };
    } finally { rmSync(work, { recursive: true, force: true }); }
  }
}
