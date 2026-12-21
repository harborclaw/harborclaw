import { validateData } from '../src/lib/schemas';

const results = validateData();
let failed = false;
for (const r of results) {
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.file}`);
  for (const e of r.errors) console.log(`     ${e}`);
  if (!r.ok) failed = true;
}
process.exit(failed ? 1 : 0);
