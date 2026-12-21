// axe + screenshots for built pages. axe-core (MPL-2.0) and playwright-core are NOT dependencies of this repo; install them outside it:
//   (cd /tmp/axe-run && npm i axe-core playwright-core)
//   PW_CORE=/tmp/axe-run/node_modules/playwright-core PW_EXE=<chrome binary> AXE_JS=/tmp/axe-run/node_modules/axe-core/axe.min.js \
//   node scripts/a11y-check.mjs http://localhost:4399 /en/coffee/ /zh-tw/coffee/
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW_CORE);
const axeSrc = readFileSync(process.env.AXE_JS, 'utf8');
const [base, ...paths] = process.argv.slice(2);
const shots = process.env.SHOTS_DIR ?? 'docs/coffee-port-shots';
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_EXE });
let total = 0;
for (const path of paths) {
  for (const [label, w, h, setup] of [['desktop', 1440, 900, []], ['mobile', 390, 844, []], ['annual-pourover', 1440, 900, ['#b-annual', '#s-pourover']]]) {
    if (label === 'annual-pourover' && !path.includes('coffee')) continue;
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await page.goto(base + path);
    for (const s of setup) await page.check(s);
    await page.waitForTimeout(800);
    const name = `${path.replace(/\//g, '-').replace(/^-|-$/g, '')}-${label}`;
    await page.addStyleTag({ content: '.sum{position:static!important}' });
    await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
    await page.addScriptTag({ content: axeSrc });
    const r = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    total += r.violations.length;
    console.log(`${name}: violations ${r.violations.length}, passes ${r.passes.length}, incomplete ${r.incomplete.length}, scrollWidth ${sw}/${w}`);
    for (const v of r.violations) console.log(`  - ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0].target.join(' ')} :: ${(v.nodes[0].failureSummary ?? '').split('\n')[1] ?? ''}`);
  }
}
await browser.close();
console.log(total ? `TOTAL VIOLATIONS: ${total}` : 'axe: no violations');
process.exit(total ? 1 : 0);
