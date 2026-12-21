import { SYSTEM_PROMPT, buildUserPayload } from '../prompt';
import { parseModelJson } from '../schemas';
import type { ExtractRequest, ExtractResult, Extractor } from '../types';

/**
 * Dormant fallback: any OpenAI-compatible /chat/completions endpoint. Not used by default and not wired to any workflow.
 * It only works when LLM_API_KEY is set in the environment (there is no default key). The key is read from env only;
 * request headers and the key are never logged. LLM_BASE_URL has no default on purpose.
 */
export class OpenAICompatibleExtractor implements Extractor {
  readonly id: string;
  constructor(private model: string, private env: NodeJS.ProcessEnv = process.env, private timeoutMs = 120_000) { this.id = `http:openai-compatible:${model}`; }

  async extract(req: ExtractRequest): Promise<ExtractResult> {
    const t0 = Date.now();
    const key = this.env.LLM_API_KEY, base = this.env.LLM_BASE_URL;
    if (!key || !base) return { ok: false, usage: {}, wall_ms: 0, error: 'http:openai-compatible is dormant: set LLM_BASE_URL and LLM_API_KEY to enable' };
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST', signal: AbortSignal.timeout(this.timeoutMs),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: this.model, temperature: 0, messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: buildUserPayload(req) }] }),
      });
      if (!res.ok) return { ok: false, usage: {}, wall_ms: Date.now() - t0, error: `HTTP ${res.status}` };
      const j: any = await res.json();
      const usage = { input_tokens: j.usage?.prompt_tokens, output_tokens: j.usage?.completion_tokens };
      const parsed = parseModelJson(req.task, String(j.choices?.[0]?.message?.content ?? ''));
      return parsed.ok ? { ok: true, data: parsed.data, usage, wall_ms: Date.now() - t0 } : { ok: false, usage, wall_ms: Date.now() - t0, error: parsed.error };
    } catch (e) { return { ok: false, usage: {}, wall_ms: Date.now() - t0, error: (e as Error).name === 'TimeoutError' ? 'timeout' : 'request failed' }; }
  }
}
