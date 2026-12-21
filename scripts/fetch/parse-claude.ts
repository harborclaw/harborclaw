// Deterministic parse of claude.com/pricing: prices live in data-plan / data-plan-field attributes. No LLM.
export interface ClaudePlanPrice { plan: string; field: string | null; amount: number; raw: string }

const TAG = /<([a-z0-9]+)\b[^>]*\bdata-plan="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/gi;

export function parseClaudePricing(html: string): ClaudePlanPrice[] {
  const out: ClaudePlanPrice[] = [];
  for (const m of html.matchAll(TAG)) {
    const plan = m[2];
    const field = /data-plan-field="([^"]+)"/.exec(m[0])?.[1] ?? null;
    const inner = m[4].replace(/<[^>]+>/g, '').trim();
    const num = /^\$\s*([0-9][0-9,]*(?:\.[0-9]+)?)$/.exec(inner);
    if (!num) continue;
    out.push({ plan, field, amount: Number(num[1].replace(/,/g, '')), raw: inner });
  }
  // de-duplicate (page repeats blocks for responsive layouts)
  const seen = new Set<string>();
  return out.filter((r) => { const k = `${r.plan}|${r.field}|${r.amount}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

const PLAN_MAP: Record<string, { product: string; billing: 'monthly' | 'annual'; segment: 'consumer' | 'team' }> = {
  free: { product: 'Claude Free', billing: 'monthly', segment: 'consumer' },
  pro_monthly: { product: 'Claude Pro', billing: 'monthly', segment: 'consumer' },
  pro_annual: { product: 'Claude Pro', billing: 'annual', segment: 'consumer' },
  max_5x_monthly: { product: 'Claude Max', billing: 'monthly', segment: 'consumer' },
  max_20x_monthly: { product: 'Claude Ultra', billing: 'monthly', segment: 'consumer' },
  team_monthly_per_seat: { product: 'Claude Team Standard (per seat)', billing: 'monthly', segment: 'team' },
  team_annual_per_seat: { product: 'Claude Team Standard (per seat)', billing: 'annual', segment: 'team' },
  team_premium_monthly_per_seat: { product: 'Claude Team Premium (per seat)', billing: 'monthly', segment: 'team' },
  team_premium_annual_per_seat: { product: 'Claude Team Premium (per seat)', billing: 'annual', segment: 'team' },
};

export interface ExtractedPlan { product: string; billing: 'monthly' | 'annual'; segment: string; price: number; currency: 'USD'; period: 'month'; price_total?: number }

/** Normalise raw attributes to plan records. `amount_per_month` is the per-month price; `amount_total` is the up-front annual total. */
export function claudePlans(rows: ClaudePlanPrice[]): ExtractedPlan[] {
  const out: ExtractedPlan[] = [];
  for (const r of rows) {
    if (r.field === 'amount_total') continue;
    const meta = PLAN_MAP[r.plan];
    if (!meta) continue;
    const total = rows.find((x) => x.plan === r.plan && x.field === 'amount_total')?.amount;
    out.push({ ...meta, price: r.amount, currency: 'USD', period: 'month', ...(total !== undefined ? { price_total: total } : {}) });
  }
  return out;
}
