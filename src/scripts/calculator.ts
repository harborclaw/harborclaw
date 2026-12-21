// Placeholder calculator island. Own JS only, no network, no LLM.
interface Model { label: string; input: number; output: number }
const root = document.getElementById('calc');
if (root) {
  const models: Model[] = JSON.parse(root.dataset.models ?? '[]');
  const sel = root.querySelector<HTMLSelectElement>('#calc-model')!;
  const inp = root.querySelector<HTMLInputElement>('#calc-in')!;
  const out = root.querySelector<HTMLInputElement>('#calc-out')!;
  const res = root.querySelector<HTMLOutputElement>('#calc-result')!;
  models.forEach((m, i) => sel.add(new Option(m.label, String(i))));
  const update = () => {
    const m = models[Number(sel.value)];
    if (!m) return;
    const cost = (Math.max(0, +inp.value || 0) / 1e6) * m.input + (Math.max(0, +out.value || 0) / 1e6) * m.output;
    res.textContent = `$${cost.toFixed(2)}`;
  };
  for (const el of [sel, inp, out]) el.addEventListener('input', update);
  update();
}
