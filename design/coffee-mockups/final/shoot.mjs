import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW_CORE);
const axeSrc = readFileSync(process.env.AXE_JS, 'utf8');
const b = await chromium.launch({ executablePath: process.env.PW_EXE });
const url = pathToFileURL(resolve('index.html')).href;
const report = [];
async function open(w, h, setup) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto(url); for (const s of setup) await p.check(s); await p.waitForTimeout(900); return p;
}
const jobs = [
  ['en-desktop', 1440, 900, []], ['en-mobile', 390, 844, []], ['zh-desktop', 1440, 900, ['#l-zh']], ['zh-mobile', 390, 844, ['#l-zh']],
  ['en-pourover-selected', 1440, 900, ['#s-pourover']], ['zh-pourover-selected', 1440, 900, ['#l-zh', '#s-pourover']],
  ['annual-en', 1440, 900, ['#b-annual', '#s-pourover']], ['annual-zh', 1440, 900, ['#l-zh', '#b-annual', '#s-pourover']],
  ['annual-en-mobile', 390, 844, ['#b-annual']], ['annual-zh-mobile', 390, 844, ['#l-zh', '#b-annual']]
];
for (const [name, w, h, setup] of jobs) {
  const p = await open(w, h, setup);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  await p.addStyleTag({ content: '.sum{position:static!important}' });
  await p.screenshot({ path: `shots/${name}.png`, fullPage: true });
  await p.addScriptTag({ content: axeSrc });
  const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] }));
  const bad = r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes[0].target.join(' ') + ' :: ' + (v.nodes[0].any[0]?.message || v.nodes[0].failureSummary || '').slice(0, 140) }));
  console.log(name, 'scrollW', sw, 'violations', JSON.stringify(bad), 'passes', r.passes.length);
}
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
await p.goto(url); await p.check('#s-pourover'); await p.waitForTimeout(300);
console.log('reduced-motion running animations:', await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length));
await b.close();
