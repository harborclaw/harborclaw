import Ajv2020 from 'ajv/dist/2020.js';
import type { ExtractOutput, Task } from './types';

const num = { type: ['number', 'null'], minimum: 0 };
export const OUTPUT_SCHEMAS: Record<Task, object> = {
  'api-pricing': {
    type: 'object', additionalProperties: false, required: ['records'],
    properties: { records: { type: 'array', items: {
      type: 'object', additionalProperties: false,
      required: ['model', 'tier', 'input_usd_per_1m', 'output_usd_per_1m', 'context_length'],
      properties: { model: { type: 'string', minLength: 1 }, tier: { type: ['string', 'null'] }, input_usd_per_1m: num, output_usd_per_1m: num, context_length: { type: ['integer', 'null'], minimum: 1 } },
    } } },
  },
  plans: {
    type: 'object', additionalProperties: false, required: ['records'],
    properties: { records: { type: 'array', items: {
      type: 'object', additionalProperties: false,
      required: ['product', 'billing', 'price', 'currency', 'period'],
      properties: {
        missing: { type: 'boolean' }, product: { type: 'string', minLength: 1 }, billing: { enum: ['monthly', 'annual', null] }, price: num,
        currency: { type: ['string', 'null'], pattern: '^[A-Z]{3}$' }, period: { enum: ['month', 'year', null] },
      },
    } } },
  },
};

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validators = Object.fromEntries(Object.entries(OUTPUT_SCHEMAS).map(([k, s]) => [k, ajv.compile(s)])) as Record<Task, ReturnType<typeof ajv.compile>>;

export type Parsed = { ok: true; data: ExtractOutput } | { ok: false; error: string };

/** Accepts only a JSON document (optionally wrapped in exactly one code fence). Anything else is rejected. */
export function parseModelJson(task: Task, text: string): Parsed {
  let t = text.trim();
  const fence = /^```(?:json)?\s*\n([\s\S]*?)\n```$/.exec(t);
  if (fence) t = fence[1].trim();
  let v: unknown;
  try { v = JSON.parse(t); } catch { return { ok: false, error: 'output is not JSON' }; }
  const validate = validators[task];
  if (!validate(v)) return { ok: false, error: `schema: ${(validate.errors ?? []).slice(0, 3).map((e) => `${e.instancePath} ${e.message}`).join('; ')}` };
  return { ok: true, data: v as ExtractOutput };
}
