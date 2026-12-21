import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export interface ModelsConfig { tasks: Record<string, { extractor: string }> }

export function loadModelsConfig(path = 'config/models.yaml'): ModelsConfig {
  const c = parse(readFileSync(path, 'utf8')) as ModelsConfig;
  for (const [task, v] of Object.entries(c.tasks ?? {}))
    if (!/^(cli:(claude|codex|gemini)|http:openai-compatible):.+/.test(v.extractor)) throw new Error(`models.yaml: bad extractor for ${task}`);
  return c;
}
