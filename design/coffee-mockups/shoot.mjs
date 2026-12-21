// Headless screenshots. Needs playwright-core (PW_CORE env = path) + a chromium headless shell (PW_EXE env).
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PW_CORE);
const b = await chromium.launch({ executablePath: process.env.PW_EXE });
for (const d of ['a', 'b', 'c']) {
  const url = pathToFileURL(resolve(d, 'index.html')).href;
  for (const [name, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    await p.goto(url); await p.waitForTimeout(700);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(d, name, 'scrollWidth', sw);
    await p.screenshot({ path: `shots/${d}-${name}.png`, fullPage: true });
    if (name === 'desktop') {
      await p.check('#s-americano'); await p.waitForTimeout(900);
      await p.screenshot({ path: `shots/${d}-selected.png`, fullPage: true });
    }
  }
  { const q = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await q.goto(url); await q.check('#b-annual'); await q.check('#s-americano'); await q.waitForTimeout(900); await q.screenshot({ path: `shots/${d}-annual.png`, fullPage: true }); }
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await p.goto(url); await p.check('#s-americano'); await p.waitForTimeout(300);
  console.log(d, 'reduced-motion running animations:', await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length));
}
await b.close();
