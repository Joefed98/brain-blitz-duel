/**
 * The final-state hash comebacks-legacy-record and comebacks-legacy-check compare: FNV-1a over the state's JSON with
 * its keys sorted, so the same state always hashes the same however its fields were built.
 */
function canonical(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => [k, canonical(o[k])]));
  }
  return v;
}

export function stateHash(state: unknown): string {
  const s = JSON.stringify(canonical(state));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${h.toString(16)}:${s.length}`;
}
