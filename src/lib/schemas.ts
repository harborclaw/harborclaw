import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ROOT = process.cwd();

export function readJson<T = unknown>(rel: string): T {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8')) as T;
}

/** Ajv instance with all data schemas registered under their $id. */
export function makeAjv() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  (addFormats as unknown as (a: unknown) => void)(ajv);
  ajv.addSchema(readJson('data/schema/common.schema.json'));
  return ajv;
}

export const DATA_FILES = ['plans', 'api-pricing', 'changes'] as const;
export type DataFile = (typeof DATA_FILES)[number];

export interface ValidationResult {
  file: string;
  ok: boolean;
  errors: string[];
}

export function validateData(): ValidationResult[] {
  const ajv = makeAjv();
  const out: ValidationResult[] = [];
  for (const name of DATA_FILES) {
    const validate = ajv.compile(readJson(`data/schema/${name}.schema.json`));
    const data = readJson<{ records: { id: string }[] }>(`data/${name}.json`);
    const errors = validate(data) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`);
    const ids = new Set<string>();
    for (const r of data.records ?? []) {
      if (ids.has(r.id)) errors.push(`duplicate id: ${r.id}`);
      ids.add(r.id);
    }
    out.push({ file: `data/${name}.json`, ok: errors.length === 0, errors });
  }
  return out;
}
