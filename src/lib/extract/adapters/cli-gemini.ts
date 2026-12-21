import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SYSTEM_PROMPT, buildUserPayload } from '../prompt';
import { runCli } from '../run-cli';
import { parseModelJson } from '../schemas';
import type { ExtractRequest, ExtractResult, Extractor, Usage } from '../types';

/**
 * `gemini -p` headless (flags from `gemini --help`): --approval-mode default (a headless run cannot approve tool calls),
 * --skip-trust, -e none (no extensions), -o json, prompt = short instruction + page on stdin, empty temp cwd.
 * Gemini CLI has no switch that removes its built-in tools; with approval-mode default every tool call is denied when headless.
 */
export const geminiArgs = (model: string): string[] => [
  '-m', model, '--approval-mode', 'default', '--skip-trust', '-e', 'none', '-o', 'json',
  '-p', 'Follow the rules and the task given on stdin. Reply with the JSON object only.',
];

export function parseGeminiJson(stdout: string): { text?: string; usage: Usage; error?: string } {
  const start = stdout.indexOf('{');
  let j: any;
  try { j = JSON.parse(stdout.slice(start)); } catch { return { usage: {}, error: 'gemini output is not JSON' }; }
  if (j.error) return { usage: {}, error: String(j.error.message ?? j.error).slice(0, 200) };
  const models = j.stats?.models ?? {};
  const usage: Usage = {};
  for (const m of Object.values<any>(models)) {
    const t = m.tokens ?? {};
    usage.input_tokens = (usage.input_tokens ?? 0) + (t.prompt ?? t.input ?? 0);
    usage.output_tokens = (usage.output_tokens ?? 0) + (t.candidates ?? 0) + (t.thoughts ?? 0);
    usage.cached_input_tokens = (usage.cached_input_tokens ?? 0) + (t.cached ?? 0);
  }
  return { text: typeof j.response === 'string' ? j.response : undefined, usage };
}

export class GeminiCliExtractor implements Extractor {
  readonly id: string;
  constructor(private model: string, private timeoutMs = 300_000, private bin = 'gemini') { this.id = `cli:gemini:${model}`; }

  async extract(req: ExtractRequest): Promise<ExtractResult> {
    const cwd = mkdtempSync(join(tmpdir(), 'hc-gemini-'));
    try {
      const r = await runCli(this.bin, geminiArgs(this.model), { input: `${SYSTEM_PROMPT}\n\n${buildUserPayload(req)}`, cwd, timeoutMs: this.timeoutMs });
      if (r.timedOut) return { ok: false, usage: {}, wall_ms: r.wall_ms, error: 'timeout' };
      const p = parseGeminiJson(r.stdout);
      if (p.error || p.text === undefined) return { ok: false, usage: p.usage, wall_ms: r.wall_ms, error: p.error ?? `no response (exit ${r.code}): ${r.stderr.slice(-200)}` };
      const parsed = parseModelJson(req.task, p.text);
      return parsed.ok ? { ok: true, data: parsed.data, usage: p.usage, wall_ms: r.wall_ms } : { ok: false, usage: p.usage, wall_ms: r.wall_ms, error: parsed.error };
    } finally { rmSync(cwd, { recursive: true, force: true }); }
  }
}
