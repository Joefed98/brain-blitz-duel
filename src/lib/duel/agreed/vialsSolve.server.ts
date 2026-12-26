/**
 * The exact fewest pours of a Polypotions rack with its vial (tubesRev 4, 22 Dec 2026), the uses left part of the state:
 * A* on a bound that never overestimates (every place one colour lies on another needs a pour, and every colour whose
 * bottom layers stand in several flasks needs one for each flask past the first), so the first finish found is the
 * fewest. Used by the bank builder and its check; server only.
 */
import type { TubeMove, TubeState } from "../tubes";
import { tubesCapacity } from "../tubes";
import type { VialRules } from "./vials";

export type VialSolve = { kind: "solved"; pours: number; route: TubeMove[] } | { kind: "none" } | { kind: "budget" };

interface Node {
  g: number;
  f: number;
  t: string[];
  uses: number;
  parent: Node | null;
  from: number;
  to: number;
}

const code = (tube: readonly number[]) => String.fromCharCode(...tube.map((c) => 65 + c));

/** Never more than the pours really needed, vial or not (the vial only takes pours away). */
export function vialsLowerBound(tubes: readonly string[]): number {
  let n = 0;
  const bottoms = new Map<string, number>();
  for (const t of tubes) {
    if (!t.length) continue;
    for (let i = 1; i < t.length; i++) if (t[i] !== t[i - 1]) n++;
    bottoms.set(t[0]!, (bottoms.get(t[0]!) ?? 0) + 1);
  }
  for (const k of bottoms.values()) n += k - 1;
  return n;
}

/** `none`: proved that no route of at most `limit` pours finishes. `uses`: the vial's uses left (its full allowance by default). */
export function solveVials(start: TubeState, rules: VialRules, limit = Infinity, budget = 400_000, uses = rules.vial.uses): VialSolve {
  const cap = tubesCapacity(start);
  const count = start.length;
  const v = rules.vial.flask;
  const o = rules.only?.flask ?? -1;
  const oc = rules.only ? String.fromCharCode(65 + rules.only.colour) : "";
  const plain = Array.from({ length: count }, (_, i) => i).filter((i) => i !== v && i !== o);
  // Plain flasks are interchangeable, the marked ones are not; an emptied vial with no use left is only a gap.
  const key = (t: readonly string[], u: number) => `${plain.map((i) => t[i]!).sort().join("|")}/${t[v]}${u}${o >= 0 ? `/${t[o]}` : ""}`;
  const done = (t: readonly string[]) => t.every((s) => !s || (s.length === cap && s === s[0]!.repeat(cap)));

  // Buckets by f, deepest first inside one: the bound rises by at most one a pour.
  const buckets: Node[][] = [];
  const push = (n: Node) => (buckets[n.f] ??= []).push(n);
  const t0 = start.map(code);
  push({ g: 0, f: vialsLowerBound(t0), t: t0, uses, parent: null, from: -1, to: -1 });
  const seen = new Map<string, number>([[key(t0, uses), 0]]);
  let nodes = 0;
  for (let f = 0; f < buckets.length && f <= limit; f++) {
    const bucket = buckets[f];
    while (bucket?.length) {
      const node = bucket.pop()!;
      if ((seen.get(key(node.t, node.uses)) ?? Infinity) < node.g) continue;
      if (done(node.t)) {
        const route: TubeMove[] = [];
        for (let n: Node | null = node; n && n.parent; n = n.parent) route.unshift({ from: n.from, to: n.to });
        return { kind: "solved", pours: node.g, route };
      }
      let emptied = false;
      for (let from = 0; from < count; from++) {
        const a = node.t[from]!;
        if (!a) continue;
        const top = a[a.length - 1]!;
        let run = 1;
        while (run < a.length && a[a.length - 1 - run] === top) run++;
        if (run === cap) continue;
        emptied = false;
        for (let to = 0; to < count; to++) {
          if (to === from) continue;
          const b = node.t[to]!;
          if (b.length >= cap || (b && b[b.length - 1] !== top)) continue;
          if (to === v && node.uses <= 0) continue;
          if (to === o && top !== oc) continue;
          if (!b && to !== v && to !== o) {
            // One plain empty flask is as good as another, and a flask of one colour gains nothing by moving to one.
            if (emptied) continue;
            emptied = true;
            if (run === a.length && from !== v && from !== o) continue;
          }
          const k = Math.min(run, cap - b.length);
          const t = [...node.t];
          t[from] = a.slice(0, a.length - k);
          t[to] = b + top.repeat(k);
          const u = to === v ? node.uses - 1 : node.uses;
          const g = node.g + 1;
          const kk = key(t, u);
          if ((seen.get(kk) ?? Infinity) <= g) continue;
          const nf = Math.max(f, g + vialsLowerBound(t));
          if (nf > limit) continue;
          if (++nodes > budget) return { kind: "budget" };
          seen.set(kk, g);
          push({ g, f: nf, t, uses: u, parent: node, from, to });
        }
      }
    }
  }
  return { kind: "none" };
}
