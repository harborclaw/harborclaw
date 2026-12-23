import { describe, expect, it } from 'vitest';
import { PRESETS, breakEven, clampRatio, clampTokens, cups, formatTokens, formatUsd, monthlyCost, presetUsage, rank, roundUsd, type ModelPrice } from '../src/lib/calc';
import { cupPrice, modelOptions, planOptions } from '../src/lib/calc-data';
import { calcText } from '../src/i18n/calc';

const m = (id: string, input: number, output: number, cacheRead: number | null = null): ModelPrice => ({ id, input, output, cacheRead });
const use = (i: number, o: number, r = 0) => ({ inputTokens: i, outputTokens: o, cacheHitRatio: r });

describe('monthlyCost', () => {
  it('is tokens/1e6 times the per-1M price, input plus output', () => {
    expect(monthlyCost(m('a', 2, 10), use(1e6, 1e5)).usd).toBeCloseTo(3, 10);
    expect(monthlyCost(m('a', 0.1, 0.5), use(36e6, 3.6e6)).usd).toBeCloseTo(5.4, 10);
  });
  it('zero, negative, NaN and Infinity usage cost nothing', () => {
    expect(monthlyCost(m('a', 2, 10), use(0, 0)).usd).toBe(0);
    expect(monthlyCost(m('a', 2, 10), use(-5, -1)).usd).toBe(0);
    expect(monthlyCost(m('a', 2, 10), use(NaN, Infinity)).usd).toBe(0);
  });
  it('missing cache price: the ratio is ignored and not reported as applied', () => {
    const c = monthlyCost(m('a', 2, 10, null), use(1e6, 0, 0.9));
    expect(c).toEqual({ usd: 2, cacheApplied: false });
  });
  it('cache price present: the hit share is billed at the cache-read price', () => {
    const c = monthlyCost(m('a', 2, 10, 0.2), use(1e6, 0, 0.5));
    expect(c.usd).toBeCloseTo(1.1, 10); // 0.5M x $2 + 0.5M x $0.2
    expect(c.cacheApplied).toBe(true);
  });
  it('ratio edges: 0 means no cache, 1 means all cache, out of range and NaN are clamped', () => {
    const model = m('a', 2, 10, 0.2);
    expect(monthlyCost(model, use(1e6, 0, 0))).toEqual({ usd: 2, cacheApplied: false });
    expect(monthlyCost(model, use(1e6, 0, 1)).usd).toBeCloseTo(0.2, 10);
    expect(monthlyCost(model, use(1e6, 0, 7)).usd).toBeCloseTo(0.2, 10);
    expect(monthlyCost(model, use(1e6, 0, -1)).usd).toBe(2);
    expect(monthlyCost(model, use(1e6, 0, NaN)).usd).toBe(2);
    expect(clampRatio(0.25)).toBe(0.25);
    expect(clampTokens(12)).toBe(12);
  });
  it('cache with zero input is not applied; output is never discounted', () => {
    expect(monthlyCost(m('a', 2, 10, 0.2), use(0, 1e6, 1))).toEqual({ usd: 10, cacheApplied: false });
  });
});

describe('rounding and formatting', () => {
  it('rounds to whole cents, half away from zero, despite binary floats', () => {
    expect(roundUsd(1.005)).toBe(1.01);
    expect(roundUsd(2.675)).toBe(2.68);
    expect(roundUsd(0.004)).toBe(0);
    expect(roundUsd(-1.005)).toBe(-1.01);
    expect(roundUsd(NaN)).toBe(0);
  });
  it('formats USD with thousands separators and flags sub-cent amounts instead of showing $0.00', () => {
    expect(formatUsd(0)).toBe('$0.00');
    expect(formatUsd(0.004)).toBe('<$0.01');
    expect(formatUsd(1234.5)).toBe('$1,234.50');
    expect(formatUsd(5.4)).toBe('$5.40');
  });
  it('formats token counts', () => {
    expect([formatTokens(900), formatTokens(1500), formatTokens(36e6), formatTokens(2.5e9)]).toEqual(['900', '1.5K', '36M', '2.5B']);
  });
});

describe('rank', () => {
  it('sorts cheapest first and keeps input order on ties', () => {
    const r = rank([m('x', 2, 10), m('y', 1, 1), m('z', 2, 10)], use(1e6, 1e6));
    expect(r.map((x) => x.id)).toEqual(['y', 'x', 'z']);
  });
});

describe('breakEven and cups', () => {
  const plans = [{ id: 'max', usdPerMonth: 100 }, { id: 'pro', usdPerMonth: 20 }, { id: 'free', usdPerMonth: 0 }];
  it('ignores free plans, sorts by plan price and reports plan minus API', () => {
    const b = breakEven(12.345, plans);
    expect(b.map((x) => x.planId)).toEqual(['pro', 'max']);
    expect(b[0]).toEqual({ planId: 'pro', planUsd: 20, apiUsd: 12.35, saving: 7.65 });
  });
  it('negative saving when the API costs more', () => expect(breakEven(30, plans)[0].saving).toBe(-10));
  it('cups: only for a positive saving, whole cups, guarded against bad prices', () => {
    expect(cups(7.65, 5)).toBe(1);
    expect(cups(15, 5)).toBe(3);
    expect(cups(4.99, 5)).toBe(0);
    expect(cups(0, 5)).toBe(0);
    expect(cups(-3, 5)).toBe(0);
    expect(cups(10, 0)).toBe(0);
    expect(cups(10, NaN)).toBe(0);
  });
});

describe('presets', () => {
  it('state their assumptions and multiply them out', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['solo-chat', 'docs', 'coding', 'coding-batch', 'long-context', 'wall']);
    expect(presetUsage(PRESETS[0])).toEqual({ inputTokens: 1_500_000, outputTokens: 450_000, cacheHitRatio: 0.1 });
    expect(presetUsage(PRESETS[2])).toEqual({ inputTokens: 112_500_000, outputTokens: 3_600_000, cacheHitRatio: 0.75 });
    expect(PRESETS[3].batchShare).toBe(0.5);
    expect(presetUsage(PRESETS[5]).inputTokens).toBe(presetUsage(PRESETS[2]).inputTokens);
  });
  it('have a name and description in every enabled locale', () => {
    for (const l of ['en', 'zh-tw', 'ja'] as const) for (const p of PRESETS) { expect(calcText(l).presetNames[p.id]).toBeTruthy(); expect(calcText(l).presetDescs[p.id]).toBeTruthy(); }
  });
});

describe('real data', () => {
  it('lists only verified, USD, input+output priced options with a source and date', () => {
    const o = modelOptions();
    expect(o.length).toBeGreaterThanOrEqual(6);
    for (const x of o) { expect(x.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(x.source).toMatch(/^https:\/\//); expect(x.standard.input).toBeGreaterThan(0); expect(x.standard.output).toBeGreaterThan(0); }
    expect(new Set(o.map((x) => x.id)).size).toBe(o.length);
    expect(o).toHaveLength(14);
  });
  it('has a verified cache-read price on every current standard side', () => expect(modelOptions().every((x) => x.standard.cacheRead != null && x.standard.cacheRead > 0)).toBe(true));
  it('plans are monthly, paid, consumer; the cup is the Americano monthly price', () => {
    const p = planOptions();
    expect(p.length).toBeGreaterThan(0);
    expect(p.every((x) => x.usdPerMonth > 0)).toBe(true);
    expect(p.some((x) => /team/i.test(x.id) || /team/i.test(x.label))).toBe(false);
    expect(cupPrice()).toBe(5);
  });
});
