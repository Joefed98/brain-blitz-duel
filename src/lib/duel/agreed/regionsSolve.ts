/**
 * Regions with equality links (fillominoRev 4, 22 Dec 2026): fillominoSolve.ts's deductions with the links added as rules
 * of their own, so the one exact search and the person-style solver (logicHuman.server.ts) both read them. With no links
 * the deductions are the old ones, untouched. Pure; integers only.
 */
import { fillominoGroups, fillominoSolvedGrid } from "../fillomino";
import { fillominoDeductions, solveFillomino, type FillominoSolveResult } from "../fillominoSolve";
import { regionLinksHold } from "./regionLinks";

const MAX = 9;

export function regionsRules(size: number, links: readonly (readonly number[])[]) {
  const base = fillominoDeductions(size);
  const finished = (vals: readonly number[]) => fillominoSolvedGrid(size, vals) && regionLinksHold(links, vals, fillominoGroups(size, vals).group);
  if (!links.length) return { d: { n: base.n, nbs: base.nbs, propagate: base.propagate }, finished };

  const propagate = (vals: number[], excl: Int32Array): ReturnType<typeof base.propagate> => {
    for (;;) {
      const state = base.propagate(vals, excl);
      if (!state) return null;
      const { cand, gr } = state;
      let changed = false;
      for (const link of links) {
        // Equality: only a number every cell of the link can still hold.
        let mask = (1 << (MAX + 1)) - 2;
        for (const c of link) mask &= vals[c] ? 1 << vals[c]! : cand[c]!;
        if (!mask) return null;
        for (const c of link) {
          if (vals[c] || (cand[c]! & ~mask) === 0) continue;
          if ((mask & (mask - 1)) === 0) vals[c] = 31 - Math.clz32(mask);
          else excl[c] = excl[c]! | (cand[c]! & ~mask);
          changed = true;
        }
        // Separation: never one region, and no blank may join two of its regions.
        const ids = link.map((c) => gr.id[c]!);
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (ids[i]! >= 0 && ids[i] === ids[j]) return null;
      }
      if (changed) continue;
      for (let c = 0; c < base.n; c++) {
        if (vals[c]) continue;
        for (const link of links) {
          for (let v = 1; v <= MAX; v++) {
            if (!(cand[c]! & (1 << v))) continue;
            // The link's regions c would join by taking v (c itself counts when it is an end).
            let joined = link.includes(c) ? 1 : 0;
            const seen: number[] = [];
            for (const nb of base.nbs[c]!) {
              const g = gr.id[nb]!;
              if (g < 0 || gr.nums[g] !== v || seen.includes(g)) continue;
              seen.push(g);
              for (const e of link) if (gr.id[e] === g) joined++;
            }
            if (joined < 2) continue;
            excl[c] = excl[c]! | (1 << v);
            changed = true;
          }
        }
      }
      if (!changed) return state;
    }
  };
  return { d: { n: base.n, nbs: base.nbs, propagate }, finished };
}

/** Counts solutions up to `limit` under the links. */
export function solveRegions(size: number, givens: readonly number[], links: readonly (readonly number[])[], limit = 2, budget = Infinity): FillominoSolveResult {
  return solveFillomino(size, givens, limit, budget, regionsRules(size, links));
}
