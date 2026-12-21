import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { GetStaticPaths } from 'astro';

/** The public, versioned data contract (CC BY 4.0). Explicit allowlist: nothing else under data/ (coffee.json, schemas) is published here. */
export const PUBLIC_DATA_V1 = ['plans', 'api-pricing', 'changes'] as const;

export const getStaticPaths = (() => PUBLIC_DATA_V1.map((file) => ({ params: { file } }))) satisfies GetStaticPaths;

export const GET = ({ params }: { params: { file: string } }) => {
  if (!(PUBLIC_DATA_V1 as readonly string[]).includes(params.file)) return new Response('Not found', { status: 404 });
  return new Response(readFileSync(join(process.cwd(), 'data', `${params.file}.json`), 'utf8'), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
