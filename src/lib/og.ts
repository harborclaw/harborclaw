import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { Locale } from '../config/site';
import { ogFontFor } from './og-fonts';

const fonts = new Map<string, Buffer>();
const loadFont = (file: string) => {
  const hit = fonts.get(file);
  if (hit) return hit;
  const buf = readFileSync(join(process.cwd(), file));
  fonts.set(file, buf);
  return buf;
};

export const OG_MARK = 'HARBORCLAW';
export const OG_FOOTER = 'harborclaw.ai';
export const OG_FOOTER_META = 'AI Pricing Radar · CC BY 4.0';
export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Characters satori paints for this card, including the clipped ellipsis. */
export function ogDrawnText(o: { title: string; subtitle: string; badge: string }): string {
  return [OG_MARK, o.badge, clip(o.title, 48), clip(o.subtitle, 90), OG_FOOTER, OG_FOOTER_META].join('');
}

/** 1200x630 PNG in the Roaster Lab editorial palette. Text is clipped, never wrapped off-canvas. */
export async function renderOg(o: { lang: Locale; title: string; subtitle: string; badge: string }): Promise<Buffer> {
  const face = ogFontFor(o.lang);
  const dot = (bg: string) => ({
    type: 'div',
    props: { style: { width: 14, height: 14, borderRadius: 7, background: bg, border: '2px solid #1b1b1b', display: 'flex' } },
  });
  const node = {
    type: 'div',
    props: {
      style: {
        width: 1200,
        height: 630,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '52px 72px 48px',
        background: '#faf9f6',
        borderTop: '10px solid #b0401a',
        color: '#1b1b1b',
        fontFamily: face.family,
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 24,
              borderBottom: '2px solid #d9d6cf',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: { display: 'flex', alignItems: 'center', gap: 18 },
                  children: [
                    { type: 'div', props: { style: { fontSize: 28, letterSpacing: '0.14em', color: '#b0401a', display: 'flex' }, children: OG_MARK } },
                    { type: 'div', props: { style: { display: 'flex', alignItems: 'center', gap: 8 }, children: [dot('#d9a54f'), dot('#9c592a'), dot('#4a2a1a')] } },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: 22,
                    color: '#1b1b1b',
                    background: '#f6ecd9',
                    border: '2px solid #1b1b1b',
                    padding: '6px 18px',
                    display: 'flex',
                  },
                  children: o.badge,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexDirection: 'column', gap: 22, padding: '24px 0' },
            children: [
              { type: 'div', props: { style: { fontSize: 72, lineHeight: 1.15, color: '#1b1b1b', display: 'flex' }, children: clip(o.title, 48) } },
              { type: 'div', props: { style: { fontSize: 30, lineHeight: 1.45, color: '#5b5b57', display: 'flex' }, children: clip(o.subtitle, 90) } },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 22,
              borderTop: '2px solid #d9d6cf',
              fontSize: 22,
              color: '#5b5b57',
            },
            children: [
              { type: 'div', props: { style: { color: '#1b1b1b', display: 'flex' }, children: OG_FOOTER } },
              { type: 'div', props: { style: { display: 'flex' }, children: OG_FOOTER_META } },
            ],
          },
        },
      ],
    },
  };
  const svg = await satori(node as never, {
    width: 1200, height: 630,
    fonts: [{ name: face.family, data: loadFont(face.file), weight: 700, style: 'normal' }],
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
