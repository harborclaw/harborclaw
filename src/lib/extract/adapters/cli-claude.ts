import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SYSTEM_PROMPT, buildUserPayload } from '../prompt';
import { runCli } from '../run-cli';
import { parseModelJson } from '../schemas';
import type { ExtractRequest, ExtractResult, Extractor, Usage } from '../types';

/**
 * `claude -p` with no tools at all. Flags (from `claude --help`, v2.1.x):
 *   --tools ""            no built-in tools          --strict-mcp-config (no --mcp-config)  no MCP servers
 *   --restricted          drops code-running tools + WebFetch and ignores user/project/local settings (hooks, memory files)
 *   --disable-slash-commands, --no-session-persistence, --output-format json
 * Runs from an empty temp dir; the page goes in on stdin; only JSON is accepted back.
 * Do NOT use --bare: it never reads the stored login.
 */
export const CLAUDE_ARGS = (model: string): string[] => [
  '-p', '--model', model, '--output-format', 'json', '--tools', '',
  '--strict-mcp-config', '--restricted', '--disable-slash-commands', '--no-session-persistence',
  '--system-prompt', SYSTEM_PROMPT,
];

export function parseClaudeJson(stdout: string): { text?: string; usage: Usage; isError: boolean; error?: string } {
  let j: any;
  try { j = JSON.parse(stdout); } catch { return { usage: {}, isError: true, error: 'claude output is not JSON' }; }
  const u = j.usage ?? {};
  const usage: Usage = {
    input_tokens: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) || undefined,
    output_tokens: u.output_tokens,
    cached_input_tokens: u.cache_read_input_tokens,
    reported_cost_usd: typeof j.total_cost_usd === 'number' ? j.total_cost_usd : undefined,
  };
  return { text: typeof j.result === 'string' ? j.result : undefined, usage, isError: !!j.is_error, error: j.is_error ? String(j.result ?? 'error').slice(0, 200) : undefined };
}

export class ClaudeCliExtractor implements Extractor {
  readonly id: string;
  constructor(private model: string, private timeoutMs = 300_000, private bin = 'claude') { this.id = `cli:claude:${model}`; }

  async extract(req: ExtractRequest): Promise<ExtractResult> {
    const cwd = mkdtempSync(join(tmpdir(), 'hc-claude-'));
    try {
      const r = await runCli(this.bin, CLAUDE_ARGS(this.model), { input: buildUserPayload(req), cwd, timeoutMs: this.timeoutMs });
      if (r.timedOut) return { ok: false, usage: {}, wall_ms: r.wall_ms, error: 'timeout' };
      if (r.code !== 0 && !r.stdout.trim()) return { ok: false, usage: {}, wall_ms: r.wall_ms, error: `exit ${r.code}: ${r.stderr.slice(0, 200)}` };
      const p = parseClaudeJson(r.stdout);
      if (p.isError || p.text === undefined) return { ok: false, usage: p.usage, wall_ms: r.wall_ms, error: p.error ?? 'no result' };
      const parsed = parseModelJson(req.task, p.text);
      return parsed.ok ? { ok: true, data: parsed.data, usage: p.usage, wall_ms: r.wall_ms } : { ok: false, usage: p.usage, wall_ms: r.wall_ms, error: parsed.error };
    } finally { rmSync(cwd, { recursive: true, force: true }); }
  }
}
