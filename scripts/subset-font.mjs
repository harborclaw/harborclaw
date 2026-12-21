// Build the OG-image font: Noto Sans TC Bold (SIL OFL 1.1) subset to the characters this site uses.
// Usage: node scripts/subset-font.mjs /path/to/NotoSansTC-Bold.otf
// Re-run whenever new CJK text is added to src/ or data/.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/subset-font.mjs <NotoSansTC-Bold.otf>'); process.exit(2); }

const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : /\.(ts|astro|json|md)$/.test(n) && files.push(p); } };
walk('src'); walk('data');
const chars = new Set();
for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c));
for (const f of files) for (const ch of readFileSync(f, 'utf8')) if (ch.codePointAt(0) > 0x7f) chars.add(ch);
const out = await subsetFont(readFileSync(src), [...chars].join(''), { targetFormat: 'sfnt' });
writeFileSync('assets/fonts/NotoSansTC-Bold-subset.otf', out);
console.log(`${chars.size} chars, ${out.length} bytes`);
