// Usage: tsx scripts/fetch/run.ts [--only id,id] [--out .snapshots] [--hashes radar/snapshot-hashes.json] [--report path] [--write-hashes]
// Deterministic only: no LLM. Raw snapshots go to --out (gitignored / Actions artifact). Only hashes + parsed fields are committed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fetchAll, emptyHashes, type HashFile } from './fetcher';
import { claudePlans, parseClaudePricing } from './parse-claude';
import { SOURCES, fetchable } from './sources';

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const flag = (n: string) => process.argv.includes(`--${n}`);

const out = arg('out') ?? '.snapshots';
const hashPath = arg('hashes') ?? 'radar/snapshot-hashes.json';
const only = arg('only')?.split(',');
const previous: HashFile = existsSync(hashPath) ? JSON.parse(readFileSync(hashPath, 'utf8')) : emptyHashes();
const noGeo = flag('no-geo');
const sources = SOURCES.filter((s) => (only ? only.includes(s.id) : fetchable(s) && !s.crossCheckOnly && !(noGeo && s.geoLocalized)));

const results = await fetchAll(sources, { outDir: out, previous });
const next: HashFile = { version: 1, sources: { ...previous.sources } };
for (const r of results) {
  if (r.entry && r.status !== 'error') next.sources[r.id] = r.entry;
  console.log(`${r.status.padEnd(18)} ${r.id}${r.detail ? `  (${r.detail})` : ''}`);
}

// Deterministic parse of Claude consumer prices (data-plan attributes).
const claude = join(out, 'claude-consumer.html');
if (existsSync(claude) && results.some((r) => r.id === 'claude-consumer' && r.entry)) {
  const plans = claudePlans(parseClaudePricing(readFileSync(claude, 'utf8')));
  mkdirSync('radar/extracted', { recursive: true });
  if (plans.length) {
    writeFileSync('radar/extracted/claude-consumer.json', JSON.stringify({ source_url: 'https://claude.com/pricing', extracted_by: 'deterministic:data-plan', plans }, null, 2) + '\n');
    console.log(`parsed ${plans.length} Claude plan prices`);
  } else console.log('WARNING: no data-plan prices found on claude.com/pricing (page layout changed?)');
}

const changed = results.filter((r) => r.status === 'changed' || r.status === 'new');
if (flag('write-hashes')) {
  mkdirSync(dirname(hashPath), { recursive: true });
  writeFileSync(hashPath, JSON.stringify(next, null, 2) + '\n');
}
const report = arg('report');
if (report) {
  mkdirSync(dirname(report), { recursive: true });
  writeFileSync(report, JSON.stringify({ generated_at: new Date().toISOString(), results: results.map(({ id, url, status, detail, entry, previous_sha256_content }) => ({ id, url, status, detail, sha256_content: entry?.sha256_content, previous_sha256_content })), changed: changed.map((r) => ({ id: r.id, url: r.url })) }, null, 2) + '\n');
}
process.exit(results.some((r) => r.status === 'error') ? 1 : 0);
