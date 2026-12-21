/** Plan ids (product names) from a previous verified snapshot such as radar/extracted/<source>.json ({ plans: [{ product }] }). */
export function knownPlanIds(snapshot: { plans?: { product?: unknown }[] }): string[] {
  const ids = (snapshot.plans ?? []).map((p) => p.product).filter((p): p is string => typeof p === 'string' && p.length > 0);
  return [...new Set(ids)];
}
