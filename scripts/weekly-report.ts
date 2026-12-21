// Writes reports/weekly/YYYY-MM-DD.json and .md. Missing data source -> null, never a fake 0.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPORT_LOCALE_KEY, ALL_LOCALES } from '../src/config/site';
import { readJson } from '../src/lib/schemas';

export interface WeeklyReport {
  week_ending: string;
  generated_at: string;
  site_revision: string | null;
  human_interventions: number | null;
  intervention_notes: string | null;
  radar: {
    price_down: number | null; price_up: number | null; rate_limit_changes: number | null; new_or_retired_models: number | null;
    items: { provider: string; model: string; change: string; source_url: string; observed_at: string }[];
  };
  agents: { prs_opened: number | null; prs_merged: number | null; prs_reverted: number | null; jobs_failed: number | null };
  product: { calculator_runs: number | null; template_downloads: number | null; confirmed_subscribers: number | null };
  traffic: { bot_filter: string | null; sessions_by_locale: Record<string, number | null>; locales_unlocked: string[] | null };
  coffee: {
    drip_cups: number | null; americano_cups: number | null; pour_over_cups: number | null;
    amount_usd: number | null; api_cost_usd_per_day: number | null; radar_runway_days: number | null;
  };
}

/** floor(amount / cost) only when amount is a number and cost > 0; every other case is null. */
export function radarRunwayDays(amountUsd: number | null | undefined, apiCostUsdPerDay: number | null | undefined): number | null {
  if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd)) return null;
  if (typeof apiCostUsdPerDay !== 'number' || !Number.isFinite(apiCostUsdPerDay) || apiCostUsdPerDay <= 0) return null;
  return Math.floor(amountUsd / apiCostUsdPerDay);
}

/** Asia/Taipei calendar date (YYYY-MM-DD) of an instant. */
export function taipeiDate(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Most recent Sunday (Asia/Taipei) on or before `now`. */
export function defaultWeekEnding(now = new Date()): string {
  const today = taipeiDate(now);
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

/** [start, end] ISO dates (inclusive) of the 7-day week ending on `weekEnding`. */
export function weekRange(weekEnding: string): [string, string] {
  const s = new Date(`${weekEnding}T00:00:00Z`);
  s.setUTCDate(s.getUTCDate() - 6);
  return [s.toISOString().slice(0, 10), weekEnding];
}

export interface GitCommit { sha: string; parents: string[]; subject: string; body: string; date: string }

const AGENT_TRAILER = /^Agent-Run:\s*\S+/m;

/**
 * human_interventions rule (git part): commits on main's first-parent history in the week that carry no
 * `Agent-Run:` trailer, excluding merge commits that only merge an agent branch (a merge click on an agent PR).
 * `agentMerged` = shas of merge commits whose merged-in side carries the trailer (computed by the caller).
 */
export function countHumanInterventions(commits: GitCommit[], agentMerged: Set<string> = new Set()): number {
  return commits.filter((c) => !AGENT_TRAILER.test(c.body) && !agentMerged.has(c.sha)).length;
}

export const countReverts = (commits: GitCommit[]): number => commits.filter((c) => /^Revert\b/i.test(c.subject)).length;

function git(args: string[]): string | null {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; }
}

export function readMainCommits(start: string, end: string, ref = 'main'): GitCommit[] | null {
  if (git(['rev-parse', '--verify', '-q', ref]) === null) return null;
  const SEP = '\u001e', F = '\u001f';
  const out = git(['log', '--first-parent', `--since=${start}T00:00:00+08:00`, `--until=${end}T23:59:59+08:00`, `--format=%H${F}%P${F}%s${F}%B${F}%cI${SEP}`, ref]);
  if (out === null) return null;
  return out.split(SEP).map((r) => r.trim()).filter(Boolean).map((r) => {
    const [sha, parents, subject, body, date] = r.split(F);
    return { sha, parents: parents.split(' ').filter(Boolean), subject, body, date };
  });
}

function mergedSideHasTrailer(c: GitCommit): boolean {
  if (c.parents.length < 2) return false;
  const msgs = git(['log', '--format=%B', `${c.parents[0]}..${c.parents[1]}`]);
  return msgs !== null && AGENT_TRAILER.test(msgs);
}

interface ChangeRec { vendor: string; model?: string; product?: string; change_type: string; price: number; previous_price?: number | null; observed_at: string; source_url?: string; title: string }

export function radarFromChanges(
  records: ChangeRec[], coverageSince: string | undefined, start: string, end: string,
): WeeklyReport['radar'] {
  const inWeek = records.filter((r) => r.observed_at >= start && r.observed_at <= end);
  const covered = coverageSince !== undefined && coverageSince <= start;
  // No coverage declaration and nothing in the week: we cannot tell "no changes" from "not watching" -> null.
  const count = (f: (r: ChangeRec) => boolean): number | null => (inWeek.length || covered ? inWeek.filter(f).length : null);
  const isPrice = (r: ChangeRec) => r.change_type === 'price_change' || r.change_type === 'scheduled_price_change';
  return {
    price_down: count((r) => isPrice(r) && r.previous_price != null && r.price < r.previous_price),
    price_up: count((r) => isPrice(r) && r.previous_price != null && r.price > r.previous_price),
    rate_limit_changes: count((r) => r.change_type === 'rate_limit_change'),
    new_or_retired_models: count((r) => ['model_added', 'model_retired'].includes(r.change_type)),
    // Items without source_url are not counted.
    items: inWeek.filter((r) => r.source_url).map((r) => ({
      provider: r.vendor, model: r.model ?? r.product ?? '', change: r.title, source_url: r.source_url!, observed_at: r.observed_at,
    })),
  };
}

export interface BuildInput {
  weekEnding: string;
  now?: Date;
  siteRevision?: string | null;
  mainCommits?: GitCommit[] | null;
  agentMerged?: Set<string>;
  changes?: { coverage_since?: string; records: ChangeRec[] } | null;
}

export function buildReport(i: BuildInput): WeeklyReport {
  const [start, end] = weekRange(i.weekEnding);
  const commits = i.mainCommits ?? null;
  const sessions: Record<string, number | null> = {};
  for (const l of ALL_LOCALES) sessions[REPORT_LOCALE_KEY[l]] = null;
  const coffee = { drip_cups: null, americano_cups: null, pour_over_cups: null, amount_usd: null, api_cost_usd_per_day: null } as const;
  return {
    week_ending: i.weekEnding,
    generated_at: (i.now ?? new Date()).toISOString(),
    site_revision: i.siteRevision ?? null,
    human_interventions: commits ? countHumanInterventions(commits, i.agentMerged) : null,
    intervention_notes: commits
      ? 'Git-derived: commits on main (first-parent) without an Agent-Run trailer, excluding merges of agent branches. PR labels are not consulted yet.'
      : null,
    radar: i.changes
      ? radarFromChanges(i.changes.records, i.changes.coverage_since, start, end)
      : { price_down: null, price_up: null, rate_limit_changes: null, new_or_retired_models: null, items: [] },
    agents: { prs_opened: null, prs_merged: null, prs_reverted: commits ? countReverts(commits) : null, jobs_failed: null },
    product: { calculator_runs: null, template_downloads: null, confirmed_subscribers: null },
    traffic: { bot_filter: null, sessions_by_locale: sessions, locales_unlocked: null },
    coffee: { ...coffee, radar_runway_days: radarRunwayDays(coffee.amount_usd, coffee.api_cost_usd_per_day) },
  };
}

const show = (v: unknown) => (v === null || v === undefined ? 'n/a (no data source)' : String(v));

export function toMarkdown(r: WeeklyReport): string {
  const L = [
    `# Harborclaw weekly report, week ending ${r.week_ending}`, '',
    `Generated ${r.generated_at}. Site revision: ${show(r.site_revision)}.`, '',
    `Human interventions: ${show(r.human_interventions)}`,
    ...(r.intervention_notes ? [`Notes: ${r.intervention_notes}`] : []), '',
    '## Radar', '',
    `- Price down: ${show(r.radar.price_down)}`, `- Price up: ${show(r.radar.price_up)}`,
    `- Rate limit changes: ${show(r.radar.rate_limit_changes)}`, `- New or retired models: ${show(r.radar.new_or_retired_models)}`,
    ...r.radar.items.map((x) => `- ${x.observed_at} ${x.provider} ${x.model}: ${x.change} (${x.source_url})`), '',
    '## Agents', '',
    ...Object.entries(r.agents).map(([k, v]) => `- ${k}: ${show(v)}`), '',
    '## Product', '', ...Object.entries(r.product).map(([k, v]) => `- ${k}: ${show(v)}`), '',
    '## Traffic', '', `- bot_filter: ${show(r.traffic.bot_filter)}`,
    ...Object.entries(r.traffic.sessions_by_locale).map(([k, v]) => `- sessions ${k}: ${show(v)}`),
    `- locales_unlocked: ${show(r.traffic.locales_unlocked?.join(', ') ?? null)}`, '',
    '## Coffee', '', ...Object.entries(r.coffee).map(([k, v]) => `- ${k}: ${show(v)}`), '',
  ];
  return L.join('\n');
}

/** The report opens with the human-intervention count. Without it there is no report: refuse, write nothing. */
export function assertInterventionCount(r: { human_interventions?: number | null }): void {
  if (typeof r.human_interventions !== 'number' || !Number.isFinite(r.human_interventions))
    throw new Error('human_interventions is missing (git history for main is unavailable). Not writing a report without it.');
}

function main() {
  const args = process.argv.slice(2);
  const wi = args.indexOf('--week-ending');
  const weekEnding = wi >= 0 ? args[wi + 1] : defaultWeekEnding();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekEnding)) throw new Error('--week-ending must be YYYY-MM-DD');
  const [start, end] = weekRange(weekEnding);
  const commits = readMainCommits(start, end);
  const agentMerged = new Set((commits ?? []).filter(mergedSideHasTrailer).map((c) => c.sha));
  const report = buildReport({
    weekEnding, siteRevision: git(['rev-parse', '--short', 'HEAD'])?.trim() ?? null,
    mainCommits: commits, agentMerged, changes: readJson('data/changes.json'),
  });
  assertInterventionCount(report);
  mkdirSync('reports/weekly', { recursive: true });
  writeFileSync(join('reports/weekly', `${weekEnding}.json`), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(join('reports/weekly', `${weekEnding}.md`), toMarkdown(report));
  console.log(`wrote reports/weekly/${weekEnding}.{json,md}`);
}

if (process.argv[1]?.endsWith('weekly-report.ts')) {
  try { main(); } catch (e) { console.error(`report:weekly: ${(e as Error).message}`); process.exit(1); }
}
