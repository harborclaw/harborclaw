// Per-locale OG font subsets. Noto Sans CJK is SIL OFL 1.1 (see assets/fonts/OFL.txt).
//   node scripts/subset-font.mjs --locale zh-tw --source /path/to/NotoSansCJKtc-Bold.otf
//   node scripts/subset-font.mjs --locale ja --source /path/to/NotoSansCJKjp-Bold.otf
// A bare source path still builds the Traditional Chinese subset (the previous command).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';

const args = process.argv.slice(2);
let locale = 'zh-tw';
let src;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--locale') locale = args[++i];
  else if (args[i] === '--source') src = args[++i];
  else if (!args[i].startsWith('--') && !src) src = args[i];
}
if (!src || (locale !== 'zh-tw' && locale !== 'ja' && locale !== 'en')) {
  console.error('usage: node scripts/subset-font.mjs --locale zh-tw|ja --source <font.otf>');
  process.exit(2);
}

const ascii = () => {
  const chars = new Set();
  for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c));
  chars.add('…');
  chars.add('·');
  return chars;
};

const walkChars = () => {
  const chars = ascii();
  const files = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|astro|json|md)$/.test(n)) files.push(p);
    }
  };
  walk('src');
  walk('data');
  for (const f of files) for (const ch of readFileSync(f, 'utf8')) if (ch.codePointAt(0) > 0x7f) chars.add(ch);
  return chars;
};

/** Kana, Japanese punctuation, and the glossary. Not a dump of the site's Traditional Chinese. */
const jaChars = () => {
  const chars = ascii();
  const addRange = (a, b) => { for (let c = a; c <= b; c++) chars.add(String.fromCodePoint(c)); };
  addRange(0x3000, 0x303f);
  addRange(0x3040, 0x309f);
  addRange(0x30a0, 0x30ff);
  addRange(0xff61, 0xff9f);
  const pull = (v) => {
    if (typeof v === 'string') for (const ch of v) chars.add(ch);
    else if (v && typeof v === 'object') for (const x of Object.values(v)) pull(x);
  };
  pull(JSON.parse(readFileSync('src/i18n/glossary.json', 'utf8')));
  for (const ch of '日本語') chars.add(ch);
  return chars;
};

const chars = locale === 'ja' ? jaChars() : walkChars();
const outName = locale === 'ja' ? 'assets/fonts/NotoSansJP-Bold-subset.otf' : 'assets/fonts/NotoSansTC-Bold-subset.otf';
const out = await subsetFont(readFileSync(src), [...chars].join(''), { targetFormat: 'sfnt' });
writeFileSync(outName, out);
console.log(`${locale}: ${chars.size} chars, ${out.length} bytes -> ${outName}`);
