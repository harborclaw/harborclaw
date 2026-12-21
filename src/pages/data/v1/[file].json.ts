import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { GetStaticPaths } from 'astro';
import { DATA_FILES } from '../../../lib/schemas';

export const getStaticPaths = (() => DATA_FILES.map((file) => ({ params: { file } }))) satisfies GetStaticPaths;

export const GET = ({ params }: { params: { file: string } }) =>
  new Response(readFileSync(join(process.cwd(), 'data', `${params.file}.json`), 'utf8'), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
