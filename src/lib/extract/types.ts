export type Task = 'api-pricing' | 'plans';

export interface ExtractRequest {
  task: Task;
  vendor: string;
  sourceUrl: string;
  /** Untrusted page content (already normalised to text). */
  text: string;
  /** ISO date the prices must be valid on. */
  asOf: string;
  /** plans only: plan ids (product names) known from the previous verified snapshot. The extractor must return each one or flag it missing. */
  knownPlans?: string[];
}

export interface ApiRecord { model: string; tier: string | null; input_usd_per_1m: number | null; output_usd_per_1m: number | null; context_length: number | null }
export interface PlanRecord { /** true: a known plan id that could not be found on the page (price/billing/currency/period are then null). */ missing?: boolean; product: string; billing: 'monthly' | 'annual' | null; price: number | null; currency: string | null; period: 'month' | 'year' | null }
export type ExtractOutput = { records: ApiRecord[] } | { records: PlanRecord[] };

export interface Usage { input_tokens?: number; output_tokens?: number; cached_input_tokens?: number; reported_cost_usd?: number }

export interface ExtractResult {
  ok: boolean;
  data?: ExtractOutput;
  usage: Usage;
  wall_ms: number;
  error?: string;
}

/** extract(snapshot) -> JSON validated against the task schema. Adapters never write files or call git. */
export interface Extractor {
  readonly id: string;
  extract(req: ExtractRequest): Promise<ExtractResult>;
}
