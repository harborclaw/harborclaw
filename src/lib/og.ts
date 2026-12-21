import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

let font: Buffer | undefined;
const loadFont = () => (font ??= readFileSync(join(process.cwd(), 'assets/fonts/NotoSansTC-Bold-subset.otf')));

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** 1200x630 PNG. Text is clipped, never wrapped off-canvas. */
export async function renderOg(o: { title: string; subtitle: string; badge: string }): Promise<Buffer> {
  const node = {
    type: 'div',
    props: {
      style: { width: 1200, height: 630, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#0f1b2d', color: '#f5f7fa', fontFamily: 'Noto Sans TC' },
      children: [
        { type: 'div', props: { style: { fontSize: 36, color: '#7fd1c7', display: 'flex' }, children: `Harborclaw · ${o.badge}` } },
        { type: 'div', props: { style: { fontSize: 76, lineHeight: 1.15, display: 'flex' }, children: clip(o.title, 48) } },
        { type: 'div', props: { style: { fontSize: 32, lineHeight: 1.4, color: '#b8c4d4', display: 'flex' }, children: clip(o.subtitle, 90) } },
      ],
    },
  };
  const svg = await satori(node as never, {
    width: 1200, height: 630,
    fonts: [{ name: 'Noto Sans TC', data: loadFont(), weight: 700, style: 'normal' }],
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
