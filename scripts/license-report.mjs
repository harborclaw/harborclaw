// Generates the dependency license tables for docs/licenses.md from node_modules. Usage: node scripts/license-report.mjs > /tmp/deps.md
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = JSON.parse(readFileSync('package.json', 'utf8'));
const direct = { ...root.dependencies, ...root.devDependencies };
const prod = new Set(Object.keys(root.dependencies));

function pkgDirs() {
  const out = [];
  for (const n of readdirSync('node_modules')) {
    if (n.startsWith('.')) continue;
    if (n.startsWith('@')) for (const m of readdirSync(join('node_modules', n))) out.push(join('node_modules', n, m));
    else out.push(join('node_modules', n));
  }
  return out;
}
const lic = (p) => (typeof p.license === 'string' ? p.license : p.license?.type ?? (p.licenses ?? []).map((l) => l.type).join(' OR ') ?? 'UNKNOWN') || 'UNKNOWN';

const all = [];
for (const d of pkgDirs()) {
  const f = join(d, 'package.json');
  if (!existsSync(f)) continue;
  const p = JSON.parse(readFileSync(f, 'utf8'));
  all.push({ name: p.name, version: p.version, license: lic(p), direct: p.name in direct, prod: prod.has(p.name) });
}
all.sort((a, b) => a.name.localeCompare(b.name));
const bad = (l) => /AGPL|GPL|SSPL/i.test(l) && !/LGPL/i.test(l);
const weak = (l) => /LGPL|MPL|EPL|CDDL|CC-BY|OFL/i.test(l);

console.log('## Direct dependencies\n\n| Package | Version | License | Kind |\n| --- | --- | --- | --- |');
for (const p of all.filter((x) => x.direct)) console.log(`| ${p.name} | ${p.version} | ${p.license} | ${p.prod ? 'runtime (build)' : 'dev / CI only'} |`);
const counts = {};
for (const p of all) counts[p.license] = (counts[p.license] ?? 0) + 1;
console.log(`\n## All installed packages (${all.length}) by license\n\n| License | Count |\n| --- | --- |`);
for (const [l, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log(`| ${l} | ${n} |`);
const flagged = all.filter((p) => bad(p.license));
const weakOnes = all.filter((p) => weak(p.license) && !bad(p.license));
console.log(`\n## GPL / AGPL / SSPL packages: ${flagged.length}\n`);
for (const p of flagged) console.log(`- ${p.name}@${p.version}: ${p.license}`);
console.log(`\n## Weak-copyleft or attribution licenses (${weakOnes.length})\n`);
for (const p of weakOnes) console.log(`- ${p.name}@${p.version}: ${p.license}${p.direct ? ' (direct)' : ''}`);
const unknown = all.filter((p) => p.license === 'UNKNOWN');
console.log(`\n## Unknown license: ${unknown.length}\n`);
for (const p of unknown) console.log(`- ${p.name}@${p.version}`);
