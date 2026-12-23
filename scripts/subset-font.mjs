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

/** Kana, Japanese punctuation, glossary terms, and quoted `ja` strings. Not a dump of Traditional Chinese. */
const jaChars = () => {
  const chars = ascii();
  const addRange = (a, b) => { for (let c = a; c <= b; c++) chars.add(String.fromCodePoint(c)); };
  addRange(0x3000, 0x303f);
  addRange(0x3040, 0x309f);
  addRange(0x30a0, 0x30ff);
  addRange(0xff61, 0xff9f);
  const add = (s) => { for (const ch of s) chars.add(ch); };
  const pullJson = (v) => {
    if (!v || typeof v !== 'object') return;
    if (typeof v.ja === 'string') add(v.ja);
    else if (v.ja && typeof v.ja === 'object') {
      const collect = (x) => {
        if (typeof x === 'string') add(x);
        else if (x && typeof x === 'object') for (const y of Object.values(x)) collect(y);
      };
      collect(v.ja);
    }
    for (const x of Object.values(v)) pullJson(x);
  };
  const files = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|astro|json)$/.test(n)) files.push(p);
    }
  };
  walk('src');
  walk('data');
  const quoted = /(?:'ja'|"ja"|\bja)\s*:\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")/g;
  // `ja: { ... }` and `const ja: Type = { ... }`. Quoted strings only; template bodies stay out so the case article does not land in the subset.
  const jaObject = /\bja\b\s*(?::\s*(?:[A-Za-z0-9_]+\s*)?)?(?:=\s*)?\{/g;
  const pullJaObject = (text) => {
    for (const m of text.matchAll(jaObject)) {
      let depth = 0;
      for (let i = m.index + m[0].length - 1; i < text.length; i++) {
        const c = text[i];
        if (c === '{') depth++;
        else if (c === '}') {
          depth--;
          if (depth === 0) break;
        } else if (c === "'" || c === '"') {
          const q = c;
          let s = '';
          i++;
          while (i < text.length && text[i] !== q) {
            if (text[i] === '\\' && i + 1 < text.length) { s += text[i + 1]; i += 2; continue; }
            s += text[i];
            i++;
          }
          add(s);
        } else if (c === '`') {
          i++;
          while (i < text.length && text[i] !== '`') {
            if (text[i] === '\\') i++;
            i++;
          }
        }
      }
    }
  };
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    if (f.endsWith('.json')) {
      try { pullJson(JSON.parse(text)); } catch { /* not every json file is an object we own */ }
    }
    for (const m of text.matchAll(quoted)) add((m[1] ?? m[2] ?? '').replace(/\\n/g, '\n').replace(/\\'/g, "'").replace(/\\"/g, '"'));
    pullJaObject(text);
  }
  add('日本語');
  return chars;
};

const chars = locale === 'ja' ? jaChars() : walkChars();
const outName = locale === 'ja' ? 'assets/fonts/NotoSansJP-Bold-subset.otf' : 'assets/fonts/NotoSansTC-Bold-subset.otf';
const out = await subsetFont(readFileSync(src), [...chars].join(''), { targetFormat: 'sfnt' });
writeFileSync(outName, out);
console.log(`${locale}: ${chars.size} chars, ${out.length} bytes -> ${outName}`);
