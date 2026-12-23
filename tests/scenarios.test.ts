import { describe, expect, it } from 'vitest';
import { planOptions } from '../src/lib/calc-data';
import { plans } from '../src/lib/data';
import { changes } from '../src/lib/data';
import { changeMarkdown, radarMarkdown } from '../src/lib/pages';
import { STEP0_SCENARIOS, geminiStepMarkdown, listBill, scenarioUsage, shownDelta } from '../src/lib/scenarios';

describe('step 0 scenarios', () => {
  it('uses the published 30-day workloads and ignores cache and batch in the bill', () => {
    const solo = STEP0_SCENARIOS[0];
    expect(scenarioUsage(solo)).toEqual({ inputTokens: 1_500_000, outputTokens: 450_000 });
    const coding = STEP0_SCENARIOS.find((s) => s.id === 'coding')!;
    const batch = STEP0_SCENARIOS.find((s) => s.id === 'coding-batch')!;
    const wall = STEP0_SCENARIOS.find((s) => s.id === 'wall')!;
    expect(batch.batchShare).toBe(0.5);
    expect(listBill(0.75, 3.75, batch)).toBeCloseTo(listBill(0.75, 3.75, coding), 10);
    expect(listBill(1.5, 7.5, wall)).toBeCloseTo(listBill(1.5, 7.5, coding), 10);
    expect(shownDelta(listBill(0.75, 3.75, solo), listBill(1.5, 7.5, solo))).toBe(2.82);
    expect(shownDelta(97.875, 195.75)).toBe(97.87);
  });

  it('publishes the four extracted Claude Team rows and keeps them out of the personal dropdown', () => {
    const team = plans().filter((p) => p.segment === 'team');
    expect(team.map((p) => [p.id, p.price, p.billing])).toEqual([
      ['anthropic-claude-team-standard-annual', 20, 'annual'],
      ['anthropic-claude-team-standard-monthly', 25, 'monthly'],
      ['anthropic-claude-team-premium-annual', 100, 'annual'],
      ['anthropic-claude-team-premium-monthly', 125, 'monthly'],
    ]);
    for (const p of team) {
      expect(p.product).toMatch(/per seat/);
      expect(p.source_url).toBe('https://claude.com/pricing');
      expect(p.verified_at).toBe('2026-12-21');
      expect(p.limits).toBeUndefined();
    }
    expect(planOptions().some((p) => p.id.includes('team'))).toBe(false);
  });

  it('puts team rows in their own radar section', () => {
    const md = radarMarkdown('en');
    const consumer = md.indexOf('## Consumer plans');
    const team = md.indexOf('## Per-seat Team plans');
    expect(consumer).toBeGreaterThan(-1);
    expect(team).toBeGreaterThan(consumer);
    expect(md.slice(consumer, team)).not.toContain('Claude Team');
    expect(md.slice(team)).toContain('Claude Team Standard (per seat)');
    expect(radarMarkdown('zh-tw')).toContain('## 團隊每席方案');
    expect(radarMarkdown('ja')).toContain('## シートごとのチームプラン');
  });

  it('prints both Gemini windows for six workflows without buy-language', () => {
    const c = changes().find((x) => x.id === '2026-12-21-google-gemini-3-8-flash-price-step-up')!;
    const en = changeMarkdown(c, 'en');
    const zh = changeMarkdown(c, 'zh-tw');
    const ja = changeMarkdown(c, 'ja');
    expect(en).toContain('This is not a personal measured bill');
    expect(en).toContain('Not listed');
    expect(en).toContain('$40.92');
    expect(en).toContain('$30.69');
    expect(en).not.toContain('Prompt Caching and Batch discounts are not applied');
    expect(en).toContain('$2.81');
    expect(en).toContain('$5.63');
    expect(en).toContain('$16.88');
    expect(en).toContain('$33.75');
    expect(en).toContain('$97.88');
    expect(en).toContain('$195.75');
    expect(en).toContain('$24.30');
    expect(en).toContain('$48.60');
    expect(geminiStepMarkdown('en')).toContain('/en/radar/#radar-team');
    expect(zh).toContain('這不是個人實測帳單');
    expect(zh).toContain('未記載');
    expect(zh).toContain('門檻以內');
    expect(zh).not.toContain('尚未套用');
    expect(zh).toContain('/zh-tw/radar/#radar-team');
    expect(ja).toContain('記載なし');
    expect(ja).toContain('しきい値以内');
    expect(ja).toContain('/ja/radar/#radar-team');
    expect(ja).not.toContain('you should');
    for (const text of [en, zh, ja]) {
      expect(text).not.toMatch(/you should|switch to|建議改買|建議切換/i);
      expect(text).not.toMatch(/IrisGo|AI Fund|Andrew Ng|\/Users\//);
    }
  });
});
