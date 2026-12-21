import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { assertInterventionCount, buildReport, countHumanInterventions, countReverts, defaultWeekEnding, radarFromChanges, radarRunwayDays, toMarkdown, weekRange, type GitCommit } from '../scripts/weekly-report';
import { makeAjv, readJson } from '../src/lib/schemas';

const validate = makeAjv().compile(readJson('reports/schema/weekly.schema.json'));
const c = (subject: string, body = ''): GitCommit => ({ sha: subject, parents: ['p'], subject, body: `${subject}\n\n${body}`, date: '2026-12-20T00:00:00Z' });

describe('null behavior', () => {
  const empty = buildReport({ weekEnding: '2026-12-20', now: new Date('2026-12-21T00:00:00Z') });
  it('with no data sources everything is null, never 0, and the report matches the schema', () => {
    expect(validate(empty), JSON.stringify(validate.errors)).toBe(true);
    expect(empty.human_interventions).toBeNull();
    expect(empty.radar).toMatchObject({ price_down: null, price_up: null, rate_limit_changes: null, new_or_retired_models: null, items: [] });
    expect(empty.agents).toEqual({ prs_opened: null, prs_merged: null, prs_reverted: null, jobs_failed: null });
    expect(empty.product).toEqual({ calculator_runs: null, template_downloads: null, confirmed_subscribers: null });
    expect(Object.values(empty.traffic.sessions_by_locale)).toEqual([null, null, null, null, null]);
    expect(Object.keys(empty.traffic.sessions_by_locale)).toEqual(['en', 'zh-Hant', 'zh-Hans', 'ja', 'th']);
    expect(empty.coffee).toEqual({ drip_cups: null, americano_cups: null, pour_over_cups: null, amount_usd: null, api_cost_usd_per_day: null, radar_runway_days: null });
    expect(JSON.stringify(empty)).not.toMatch(/:\s*0[,}\n]/);
  });
  it('markdown marks missing values instead of printing 0', () => expect(toMarkdown(empty)).toContain('n/a (no data source)'));
  it('schema has no roaster_bags and no extra top-level fields', () => {
    expect(validate({ ...empty, extra: 1 })).toBe(false);
    expect(validate({ ...empty, coffee: { ...empty.coffee, roaster_bags: null } })).toBe(false);
  });
});

describe('radar_runway_days', () => {
  it('is null when amount_usd is null or not a number', () => {
    expect(radarRunwayDays(null, 5)).toBeNull();
    expect(radarRunwayDays(undefined, 5)).toBeNull();
    expect(radarRunwayDays(Number.NaN, 5)).toBeNull();
  });
  it('is null when api cost is null, zero or negative', () => {
    expect(radarRunwayDays(100, null)).toBeNull();
    expect(radarRunwayDays(100, 0)).toBeNull();
    expect(radarRunwayDays(100, -1)).toBeNull();
  });
  it('zero cost never divides by zero even with money in', () => expect(radarRunwayDays(0, 0)).toBeNull());
  it('floors', () => {
    expect(radarRunwayDays(100, 3)).toBe(33);
    expect(radarRunwayDays(99.99, 10)).toBe(9);
    expect(radarRunwayDays(10, 10)).toBe(1);
    expect(radarRunwayDays(0, 5)).toBe(0);
  });
  it('is wired through buildReport and stays schema-valid with numbers', () => {
    const r = buildReport({ weekEnding: '2026-12-20' });
    r.coffee.amount_usd = 100; r.coffee.api_cost_usd_per_day = 3;
    r.coffee.radar_runway_days = radarRunwayDays(r.coffee.amount_usd, r.coffee.api_cost_usd_per_day);
    expect(r.coffee.radar_runway_days).toBe(33);
    expect(validate(r)).toBe(true);
  });
});

describe('dates and locale mapping', () => {
  it('week ending is a Taipei Sunday', () => {
    expect(defaultWeekEnding(new Date('2026-12-21T09:00:00+08:00'))).toBe('2026-12-20'); // Monday
    expect(defaultWeekEnding(new Date('2026-12-20T23:30:00+08:00'))).toBe('2026-12-20'); // Sunday night Taipei
    expect(defaultWeekEnding(new Date('2026-12-20T17:00:00Z'))).toBe('2026-12-20'); // already Monday 01:00 Taipei -> still previous Sunday
    expect(weekRange('2026-12-20')).toEqual(['2026-12-14', '2026-12-20']);
  });
});

describe('human_interventions rule', () => {
  it('counts commits without Agent-Run, skips agent commits and agent-branch merges', () => {
    const commits = [c('human fix'), c('agent price update', 'Agent-Run: run-1'), c('Merge PR #4'), c('another human')];
    expect(countHumanInterventions(commits, new Set(['Merge PR #4']))).toBe(2);
    expect(countHumanInterventions([])).toBe(0);
  });
  it('is null in the report when git history is unavailable', () => expect(buildReport({ weekEnding: '2026-12-20', mainCommits: null }).human_interventions).toBeNull());
  it('counts reverts', () => expect(countReverts([c('Revert "x"'), c('feat')])).toBe(1));
});

describe('radar from changes.json', () => {
  const rec = (o: object) => ({ vendor: 'V', model: 'M', change_type: 'price_change', price: 1, previous_price: 2, observed_at: '2026-12-15', source_url: 'https://x.example/', title: 't', ...o });
  it('null when there is nothing in the week and no coverage declared; 0 when coverage declared', () => {
    expect(radarFromChanges([], undefined, '2026-12-14', '2026-12-20').price_down).toBeNull();
    expect(radarFromChanges([], '2026-12-01', '2026-12-14', '2026-12-20').price_down).toBe(0);
    expect(radarFromChanges([], '2026-12-18', '2026-12-14', '2026-12-20').price_down).toBeNull();
  });
  it('classifies and only lists items with a source_url', () => {
    const r = radarFromChanges([rec({}), rec({ price: 3 }), rec({ change_type: 'rate_limit_change' }), rec({ change_type: 'model_added', source_url: undefined }), rec({ observed_at: '2026-11-01' })], undefined, '2026-12-14', '2026-12-20');
    expect([r.price_down, r.price_up, r.rate_limit_changes, r.new_or_retired_models]).toEqual([1, 1, 1, 1]);
    expect(r.items).toHaveLength(3);
  });
});

describe('report:weekly needs the human-intervention count', () => {
  it('assertInterventionCount throws for null, undefined and NaN, and accepts 0', () => {
    for (const v of [null, undefined, Number.NaN]) expect(() => assertInterventionCount({ human_interventions: v as number | null | undefined })).toThrow(/human_interventions is missing/);
    expect(() => assertInterventionCount({})).toThrow();
    expect(() => assertInterventionCount({ human_interventions: 0 })).not.toThrow();
  });
  const tsx = join(process.cwd(), 'node_modules/tsx/dist/cli.mjs');
  const script = join(process.cwd(), 'scripts/weekly-report.ts');
  const repo = (withMain: boolean) => {
    const d = mkdtempSync(join(tmpdir(), 'weekly-'));
    mkdirSync(join(d, 'data'));
    cpSync('data/changes.json', join(d, 'data/changes.json'));
    const g = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: d, stdio: 'pipe' });
    g('init', '-q', '-b', withMain ? 'main' : 'other');
    g('add', '.');
    g('commit', '-q', '-m', 'init');
    return d;
  };
  it('exits non-zero and writes no file when git history for main is unavailable', () => {
    const d = repo(false);
    const r = spawnSync(process.execPath, [tsx, script, '--week-ending', '2026-12-20'], { cwd: d, encoding: 'utf8' });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/human_interventions is missing/);
    expect(existsSync(join(d, 'reports'))).toBe(false);
  });
  it('writes the report when main history is available', () => {
    const d = repo(true);
    const r = spawnSync(process.execPath, [tsx, script, '--week-ending', '2026-12-20'], { cwd: d, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    expect(existsSync(join(d, 'reports/weekly/2026-12-20.json'))).toBe(true);
  });
});
