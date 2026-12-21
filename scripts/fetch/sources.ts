export type SourceKind = 'api-pricing' | 'plans';
export type Parser = 'llm' | 'claude-data-plan' | 'none';

export interface Source {
  id: string;
  vendor: string;
  url: string;
  kind: SourceKind;
  format: 'markdown' | 'html';
  parser: Parser;
  /** Pages we may only fetch when robots.txt allows (checked before every fetch regardless). */
  geoLocalized?: boolean;
  /** Never fetched by code. A human records the data. */
  manual?: { reason: string };
  /** Cross-check only. Not republished. */
  crossCheckOnly?: boolean;
  license?: string;
}

export const USER_AGENT = 'harborclaw-radar/0.1 (+https://harborclaw.ai/about)';

export const SOURCES: Source[] = [
  { id: 'anthropic-api', vendor: 'Anthropic', url: 'https://platform.claude.com/docs/en/about-claude/pricing.md', kind: 'api-pricing', format: 'markdown', parser: 'llm' },
  { id: 'openai-api', vendor: 'OpenAI', url: 'https://developers.openai.com/api/docs/pricing.md', kind: 'api-pricing', format: 'markdown', parser: 'llm' },
  { id: 'gemini-api', vendor: 'Google', url: 'https://aistudio.google.com/docs/pricing.md', kind: 'api-pricing', format: 'markdown', parser: 'llm' },
  { id: 'xai-api', vendor: 'xAI', url: 'https://docs.grok.com/developers/models.md', kind: 'api-pricing', format: 'markdown', parser: 'llm' },
  { id: 'deepseek-api', vendor: 'DeepSeek', url: 'https://api-docs.deepseek.com/quick_start/pricing.md', kind: 'api-pricing', format: 'markdown', parser: 'llm' },
  { id: 'claude-consumer', vendor: 'Anthropic', url: 'https://claude.com/pricing', kind: 'plans', format: 'html', parser: 'claude-data-plan' },
  { id: 'chatgpt-consumer', vendor: 'OpenAI', url: 'https://chatgpt.com/pricing', kind: 'plans', format: 'html', parser: 'llm', geoLocalized: true },
  { id: 'gemini-consumer', vendor: 'Google', url: 'https://gemini.google/subscriptions/', kind: 'plans', format: 'html', parser: 'llm', geoLocalized: true },
  { id: 'grok-consumer', vendor: 'xAI', url: 'https://grok.com/plans', kind: 'plans', format: 'html', parser: 'none', manual: { reason: 'Cloudflare challenge. Never bypassed. A human records these prices.' } },
  { id: 'openrouter-models', vendor: 'OpenRouter', url: 'https://openrouter.ai/api/v1/models', kind: 'api-pricing', format: 'markdown', parser: 'none', crossCheckOnly: true },
  { id: 'litellm-prices', vendor: 'LiteLLM', url: 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json', kind: 'api-pricing', format: 'markdown', parser: 'none', crossCheckOnly: true, license: 'MIT' },
];

/** What the daily snapshot job fetches: everything that is fetchable and feeds the radar. */
export const fetchable = (s: Source): boolean => !s.manual;
