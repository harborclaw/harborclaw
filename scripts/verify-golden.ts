// Second, independent check of the golden set: every quote must appear in the snapshot fetched by scripts/fetch, and every value must appear in its quote.
// Usage: tsx scripts/verify-golden.ts [snapshotDir=.snapshots/live]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkQuote, loadGolden, valueInQuote } from '../eval/golden';

const dir = process.argv[2] ?? '.snapshots/live';
const g = loadGolden();
let bad = 0;
for (const e of g.entries) {
  const base = e.snapshot_variant ? join(dir, '..', e.snapshot_variant) : dir;
  const file = ['txt', 'html'].map((x) => join(base, `${e.source_id}.${x}`)).find(existsSync);
  if (!file) { console.log(`MISSING snapshot for ${e.id} (${e.source_id})`); bad++; continue; }
  const c = checkQuote(e, readFileSync(file, 'utf8'));
  const v = valueInQuote(e);
  console.log(`${c.ok && v ? 'ok  ' : 'FAIL'} ${e.status === 'pending_us_fetch' ? '[pending] ' : ''}${e.id}${c.ok ? ` (${c.how})` : ` ${c.problem}`}${v ? '' : ' value not in quote'}`);
  if (!(c.ok && v)) bad++;
}
console.log(`${g.entries.length} entries, ${g.entries.filter((e) => e.status === 'pending_us_fetch').length} pending_us_fetch, ${bad} problem(s)`);
process.exit(bad ? 1 : 0);
