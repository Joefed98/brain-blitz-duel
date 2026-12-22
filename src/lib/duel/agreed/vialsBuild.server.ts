/**
 * Builds a Polypotions rack with its vial (tubesRev 4, 22 Dec 2026) from a seed: the sorted rack scrambled backwards by
 * legal pours, the vial's uses counted, until both spares stand empty; then the exact par with the vial's uses in the
 * solver's state, and the level's tests. Too slow for a live deal: the banks are built by scripts/tubes-agreed-bank.ts.
 */
import type { SeededRng } from "../seededRng";
import { colourAlreadyHome, pour, topGroup, tubeSortedCap, tubesCapacity, type TubeMove, type TubeState } from "../tubes";
import { POTIONS_AGREED, type PotionsLevel } from "./potions";
import { vialPourAmount, type VialRules } from "./vials";
import { solveVials } from "./vialsSolve.server";

/** Backward pours tried for each layer on the rack, fewest and most, and the search one proof may take. */
const SCRAMBLE: readonly [number, number] = [0.8, 3];
const BUDGET = 200_000;

export interface VialBuild {
  tubes: TubeState;
  rules: VialRules;
  par: number;
  route: TubeMove[];
}

/** One try; null when any test fails. */
export function buildPotions(rng: SeededRng, level: PotionsLevel): VialBuild | null {
  const L = POTIONS_AGREED.levels[level];
  const cap = L.capacity;
  const vial = L.flasks - 1;
  const spare = L.flasks - 2;
  const only = L.only ? { flask: spare, colour: rng.below(L.colours) } : undefined;
  const rules: VialRules = { vial: { flask: vial, uses: L.uses }, ...(only ? { only } : {}) };
  let state: TubeState = Array.from({ length: L.flasks }, (_, i) => (i < L.colours ? new Array<number>(cap).fill(i) : []));
  let uses = 0;
  const steps = rng.int(Math.round(SCRAMBLE[0] * cap * L.colours), Math.round(SCRAMBLE[1] * cap * L.colours));
  for (let step = 0; ; step++) {
    if (step > steps * 3) return null;
    const closing = step >= steps;
    if (closing && !state[vial]!.length && !state[spare]!.length) break;
    // A backward pour lifts `n` layers off a flask's top run and lays them on another colour: forward, it pours them back.
    const options: { from: number; to: number; n: number }[] = [];
    state.forEach((source, from) => {
      const run = topGroup(source);
      if (!run) return;
      // Forward this fills the vial: it spends a use, and the only-one-colour spare is filled with its colour alone.
      if (from === vial && uses >= L.uses) return;
      if (closing && from !== vial && from !== spare) return;
      for (let n = 1; n <= run.count; n++)
        state.forEach((dest, to) => {
          if (to === from || dest.length + n > cap || dest.at(-1) === run.colour) return;
          if (closing && (to === vial || to === spare)) return;
          if (only && to === only.flask && (dest.length > 0 || run.colour !== only.colour)) return;
          if (to === vial && dest.length > 0) return;
          // With its uses spent the vial could never be emptied again (Expert, where no other spare takes every colour).
          if (only && to === vial && uses >= L.uses) return;
          options.push({ from, to, n });
        });
    });
    if (!options.length) return null;
    const { from, to, n } = rng.pick(options);
    if (from === vial) uses++;
    const next = state.map((t) => [...t]);
    next[to]!.push(...next[from]!.splice(next[from]!.length - n, n));
    state = next;
  }
  if (state.some((t) => tubeSortedCap(t, cap)) || colourAlreadyHome(state)) return null;
  const order = rng.shuffle(Array.from({ length: L.colours }, (_, i) => i));
  state = [...order.map((i) => state[i]!), ...state.slice(L.colours)];

  const found = solveVials(state, rules, L.par[1], BUDGET);
  if (found.kind !== "solved" || found.pours < L.par[0]) return null;
  if (!vialMatters(state, rules, found.pours, found.route, level)) return null;
  return { tubes: state, rules, par: found.pours, route: found.route };
}

/** The best finish after each way of opening with a pour into the vial, in pours; Infinity when none fits the allowance. */
export function vialOpenings(tubes: TubeState, rules: VialRules, par: number): (number | null)[] {
  const cap = tubesCapacity(tubes);
  const most = par + POTIONS_AGREED.spare;
  return tubes.flatMap((_, from) => {
    const move = { from, to: rules.vial.flask };
    if (vialPourAmount(rules, { tubes, uses: rules.vial.uses }, from, move.to, cap) <= 0) return [];
    const r = solveVials(pour(tubes, from, move.to, cap), rules, most - 1, BUDGET, rules.vial.uses - 1);
    return [r.kind === "solved" ? r.pours + 1 : r.kind === "none" ? Infinity : null];
  });
}

/** The rack cannot be sorted in its allowance without the vial, and using it straight away costs what the level asks. */
function vialMatters(tubes: TubeState, rules: VialRules, par: number, route: readonly TubeMove[], level: PotionsLevel): boolean {
  const L = POTIONS_AGREED.levels[level];
  if (solveVials(tubes, rules, par + POTIONS_AGREED.spare, BUDGET, 0).kind !== "none") return false;
  if (L.saving === "none") return true;
  if (L.saving === "all" && route.findIndex((m) => m.to === rules.vial.flask) < par / 4) return false;
  const costs = vialOpenings(tubes, rules, par);
  if (costs.includes(null)) return false;
  return L.saving === "all" ? costs.every((c) => c! > par) : costs.some((c) => c! > par);
}
