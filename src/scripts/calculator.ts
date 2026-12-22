// Calculator island. Own JS only, no network, no LLM. The math is in src/lib/calc.ts.
import { clampRatio, clampTokens, cups, formatUsd, quoteCost, quoteNotes, roundUsd, type QuoteModel } from '../lib/calc';

interface Plan { id: string; label: string; price: number; verifiedAt: string; source: string }
interface Preset { id: string; callsPerDay: number; inputPerCall: number; outputPerCall: number; days: number; cacheHitRatio: number; batchShare: number }
interface Data { models: QuoteModel[]; plans: Plan[]; cup: number; max: number; proPrice: number | null; presets: Preset[]; defaults: string[]; coffee: string; t: Record<string, any> }

const root = document.getElementById('calc');
if (root) {
  const d: Data = JSON.parse(root.dataset.calc ?? '{}');
  const t = d.t;
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const list = $<HTMLUListElement>('calc-model-list');
  const callsEl = $<HTMLInputElement>('calc-calls'), inEl = $<HTMLInputElement>('calc-in'), outEl = $<HTMLInputElement>('calc-out'), cacheEl = $<HTMLInputElement>('calc-cache');
  const seatEl = $<HTMLSelectElement>('calc-seat');
  const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  const el = (tag: string, text?: string, attrs: Record<string, string> = {}) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  const money = (n: number) => formatUsd(Math.abs(n));
  const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '-' : ''}${money(n)}`;
  let preset = d.presets[0];
  let byEff = true;
  const boxes: HTMLInputElement[] = d.models.map((m) => {
    const li = el('li'), cb = el('input', undefined, { type: 'checkbox', id: `m-${m.id}`, value: m.id }) as HTMLInputElement;
    cb.checked = d.defaults.includes(m.id);
    li.append(cb, el('label', ` ${m.label}`, { for: cb.id }));
    list.append(li);
    return cb;
  });
  for (const p of d.plans) seatEl.append(el('option', `${p.label} ${formatUsd(p.price)}`, { value: p.id }));
  const pro = d.plans.find((p) => p.id === 'anthropic-claude-pro-monthly');
  if (pro) seatEl.value = pro.id;
  const chosen = () => boxes.filter((b) => b.checked).map((b) => d.models.find((m) => m.id === b.value)!);

  function render() {
    let sel = chosen();
    if (!sel.length) { boxes[0].checked = true; sel = chosen(); }
    const full = sel.length >= d.max;
    for (const b of boxes) b.disabled = (full && !b.checked) || (sel.length === 1 && b.checked);
    $('calc-max').textContent = full ? t.maxModels : '';
    const cacheShare = clampRatio(+cacheEl.value / 100);
    $('calc-cache-val').textContent = `${Math.round(cacheShare * 100)}%`;
    $('calc-batch-line').textContent = `${t.batchNow}: ${Math.round(preset.batchShare * 100)}%`;
    $('calc-preset-desc').textContent = t.presetDescs[preset.id] ?? '';
    const w = { callsPerDay: clampTokens(+callsEl.value), inputPerCall: clampTokens(+inEl.value), outputPerCall: clampTokens(+outEl.value), days: preset.days, cacheShare, batchShare: preset.batchShare };
    const rows = sel.map((m, i) => ({ i, m, q: quoteCost(m, w) }));
    const key = (r: typeof rows[number]) => roundUsd(byEff ? r.q.effectiveUsd : r.q.listUsd);
    rows.sort((a, b) => key(a) - key(b) || a.i - b.i);
    const low = key(rows[0]);
    const body = root!.querySelector('tbody')!;
    body.replaceChildren();
    const cols = t.resultsCols;
    for (const r of rows) {
      const q = r.q;
      const eff = roundUsd(q.effectiveUsd);
      const tr = el('tr');
      const effTd = el('td', undefined, { class: 'c-eff', 'data-label': cols.effective });
      effTd.append(formatUsd(q.effectiveUsd), el('small', quoteNotes(q).map((c: string) => t.notes[c] ?? c).join(', '), { class: 'calc-notes' }));
      const delta = roundUsd(key(r) - low);
      const lowest = delta === 0;
      const dTd = el('td', lowest ? t.lowest : signed(delta), { class: `c-delta ${lowest ? 'is-low' : 'is-high'}`, 'data-label': cols.vsLow });
      const proDelta = d.proPrice == null ? null : roundUsd(eff - d.proPrice);
      const proCls = proDelta == null ? 'c-pro' : proDelta > 0 ? 'c-pro is-high' : proDelta < 0 ? 'c-pro is-low' : 'c-pro';
      const pTd = el('td', proDelta == null ? t.missing : proDelta === 0 ? formatUsd(0) : signed(proDelta), { class: proCls, 'data-label': cols.vsPro });
      const src = el('td', undefined, { class: 'c-src', 'data-label': cols.source });
      src.append(el('a', t.source, { href: r.m.source }));
      tr.append(
        el('th', r.m.label, { scope: 'row' }),
        el('td', formatUsd(q.listUsd), { class: 'c-list', 'data-label': cols.list }),
        effTd, dTd, pTd,
        el('td', r.m.verifiedAt, { class: 'c-ver', 'data-label': cols.verified }),
        src,
      );
      body.append(tr);
    }
    const gaps = rows.flatMap(({ m, q }) => {
      const miss = [!q.cacheReadListed && t.notes.cache_read_missing, !q.batchListed && t.notes.batch_missing, !q.cacheWriteListed && t.notes.cache_write_missing].filter(Boolean);
      return miss.length ? `${m.label}: ${miss.join(', ')}` : [];
    });
    $('calc-gaps').textContent = gaps.length ? fill(t.gaps, { detail: gaps.join('; ') }) : '';
    const seat = d.plans.find((p) => p.id === seatEl.value) ?? d.plans[0];
    const top = rows[0];
    const api = roundUsd(top.q.effectiveUsd);
    const box = $('calc-versus');
    box.replaceChildren();
    if (seat) {
      const delta = roundUsd(api - seat.price);
      const para = el('p', fill(t.seatLine, { api: formatUsd(api), model: top.m.label, plan: seat.label, planPrice: formatUsd(seat.price), delta: signed(delta) }) + ' ');
      para.append(el('a', t.source, { href: seat.source }), ` (${t.verified} ${seat.verifiedAt})`);
      box.append(para);
      const c = $('calc-cups');
      c.replaceChildren();
      const n = cups(roundUsd(seat.price - api), d.cup);
      if (n > 0) { c.append(fill(t.cups, { n: String(n), cup: formatUsd(d.cup) }) + ' '); c.append(el('a', t.coffeeLink, { href: d.coffee })); }
    }
  }
  const apply = (p: Preset) => {
    preset = p;
    callsEl.value = String(p.callsPerDay);
    inEl.value = String(p.inputPerCall);
    outEl.value = String(p.outputPerCall);
    cacheEl.value = String(Math.round(p.cacheHitRatio * 100));
    render();
  };
  root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => b.addEventListener('click', () => apply(d.presets.find((x) => x.id === b.dataset.preset)!)));
  $<HTMLButtonElement>('calc-sort-eff').addEventListener('click', () => { byEff = true; $<HTMLButtonElement>('calc-sort-eff').setAttribute('aria-pressed', 'true'); $<HTMLButtonElement>('calc-sort-list').setAttribute('aria-pressed', 'false'); render(); });
  $<HTMLButtonElement>('calc-sort-list').addEventListener('click', () => { byEff = false; $<HTMLButtonElement>('calc-sort-list').setAttribute('aria-pressed', 'true'); $<HTMLButtonElement>('calc-sort-eff').setAttribute('aria-pressed', 'false'); render(); });
  for (const e of [callsEl, inEl, outEl, cacheEl, seatEl, ...boxes]) e.addEventListener('input', render);
  apply(preset);
  root.hidden = false;
}
