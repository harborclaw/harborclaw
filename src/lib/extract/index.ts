import { ClaudeCliExtractor } from './adapters/cli-claude';
import { CodexCliExtractor } from './adapters/cli-codex';
import { GeminiCliExtractor } from './adapters/cli-gemini';
import { OpenAICompatibleExtractor } from './adapters/http-openai';
import type { Extractor } from './types';

/** spec: `cli:claude:<model>` | `cli:codex:<model>` | `cli:gemini:<model>` | `http:openai-compatible:<model>` */
export function createExtractor(spec: string): Extractor {
  const m = /^(cli:claude|cli:codex|cli:gemini|http:openai-compatible):(.+)$/.exec(spec);
  if (!m) throw new Error(`bad extractor spec: ${spec}`);
  const [, kind, model] = m;
  switch (kind) {
    case 'cli:claude': return new ClaudeCliExtractor(model);
    case 'cli:codex': return new CodexCliExtractor(model);
    case 'cli:gemini': return new GeminiCliExtractor(model);
    default: return new OpenAICompatibleExtractor(model);
  }
}
export * from './types';
