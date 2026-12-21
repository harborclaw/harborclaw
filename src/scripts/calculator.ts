// Calculator island. Own JS only, no network, no LLM. The math is in src/lib/calc.ts.
import { breakEven, clampRatio, clampTokens, cups, formatUsd, rank, type ModelPrice } from '../lib/calc';

interface M extends ModelPrice { label: string; verifiedAt: string; source: string }
interface P { id: string; label: string; price: number; verifiedAt: string; source: string }
interface Preset { id: string; inputTokens: number; outputTokens: number; cacheHitRatio: number }
interface Data { models: M[]; plans: P[]; cup: number; max: number; presets: Preset[]; defaults: string[]; coffee: string; t: Record<string, any> }

const root = document.getElementById('calc');
if (root) {
  const d: Data = JSON.parse(root.dataset.calc ?? '{}');
  const t = d.t;
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const list = $<HTMLUListElement>('calc-model-list'), inEl = $<HTMLInputElement>('calc-in'), outEl = $<HTMLInputElement>('calc-out'), cacheEl = $<HTMLInputElement>('calc-cache');
  const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const el = (tag: string, text?: string, attrs: Record<string, string> = {}) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  const boxes: HTMLInputElement[] = d.models.map((m) => {
    const li = el('li'), cb = el('input', undefined, { type: 'checkbox', id: `m-${m.id}`, value: m.id }) as HTMLInputElement;
    cb.checked = d.defaults.includes(m.id);
    li.append(cb, el('label', ` ${m.label}`, { for: cb.id }));
    list.append(li);
    return cb;
  });
  const chosen = () => boxes.filter((b) => b.checked).map((b) => d.models.find((m) => m.id === b.value)!);

  function render() {
    let sel = chosen();
    if (!sel.length) { boxes[0].checked = true; sel = chosen(); }
    const full = sel.length >= d.max;
    for (const b of boxes) b.disabled = (full && !b.checked) || (sel.length === 1 && b.checked);
    $('calc-max').textContent = full ? t.maxModels : '';
    const usage = { inputTokens: clampTokens(+inEl.value), outputTokens: clampTokens(+outEl.value), cacheHitRatio: clampRatio(+cacheEl.value / 100) };
    $('calc-cache-val').textContent = `${Math.round(usage.cacheHitRatio * 100)}%`;
    const ranked = rank(sel, usage);
    const body = root!.querySelector('tbody')!;
    body.replaceChildren();
    for (const r of ranked) {
      const m = sel.find((x) => x.id === r.id)!, tr = el('tr');
      const a = el('a', t.source, { href: m.source });
      const td = el('td'); td.append(a);
      tr.append(el('th', m.label, { scope: 'row' }), el('td', formatUsd(r.usd)), el('td', m.verifiedAt), td);
      body.append(tr);
    }
    const ignored = sel.filter((m) => m.cacheRead === null).map((m) => m.label);
    $('calc-cache-note').textContent = usage.cacheHitRatio === 0 ? '' : ignored.length === sel.length ? t.cacheNone : ignored.length ? fill(t.cacheIgnored, { models: ignored.join(', ') }) : '';
    const top = ranked[0], topM = sel.find((x) => x.id === top.id)!;
    const box = $('calc-versus');
    box.replaceChildren();
    const rows = breakEven(top.usd, d.plans.map((p) => ({ id: p.id, usdPerMonth: p.price })));
    let bestSaving = 0, bestPlan: P | undefined;
    for (const b of rows) {
      const p = d.plans.find((x) => x.id === b.planId)!;
      const line = fill(t.versus, { api: formatUsd(b.apiUsd), model: `${t.cheapest}: ${topM.label}`, plan: p.label, planPrice: formatUsd(p.price) });
      const verdict = b.saving === 0 ? '' : ' ' + fill(b.saving > 0 ? t.apiCheaper : t.apiDearer, { saving: formatUsd(Math.abs(b.saving)) });
      const para = el('p', line + verdict + ' ');
      para.append(el('a', t.source, { href: p.source }), ` (${t.verified} ${p.verifiedAt})`);
      box.append(para);
      if (b === rows[0] && b.saving > 0) { bestSaving = b.saving; bestPlan = p; }
    }
    // Non-pushy coffee note: only when the API beats the cheapest paid plan by at least one cup.
    const n = bestPlan ? cups(bestSaving, d.cup) : 0;
    const c = $('calc-cups');
    c.replaceChildren();
    if (n > 0) {
      c.append(fill(t.cups, { n: String(n), cup: formatUsd(d.cup) }) + ' ');
      c.append(el('a', t.coffeeLink, { href: d.coffee }));
    }
  }
  const setUsage = (i: number, o: number, c: number) => { inEl.value = String(Math.round(i)); outEl.value = String(Math.round(o)); cacheEl.value = String(Math.round(c * 100)); render(); };
  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const p = d.presets.find((x) => x.id === b.dataset.preset)!;
    setUsage(p.inputTokens, p.outputTokens, p.cacheHitRatio);
  }));
  for (const e of [inEl, outEl, cacheEl, ...boxes]) e.addEventListener('input', render);
  const p0 = d.presets[0];
  setUsage(p0.inputTokens, p0.outputTokens, p0.cacheHitRatio);
  root.hidden = false;
}
