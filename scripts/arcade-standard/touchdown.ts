/**
 * arcade-standard-check's entry for `touchdown` (Touchdown, touchdownRev 1, Retro, Dec 2026; docs/arcade-standard/touchdown.md):
 * born on the standard, on STANDARD_ROSTER since the game was registered.
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay (every pad landed soft, in the
 * gold band, with at least the par fuel left). The core is the pads landed on a straight line, full at the level's
 * pads; soft 30 and centre 30 are each pad's share; fuel 20 by the fuel left at the landings, full at par.
 */
import {
  TD_CENTRE_MAX, TD_CORE_MAX, TD_FUEL_MAX, TD_SOFT_MAX, TOUCHDOWN_STD_SPEC, touchdownGameFor, touchdownInit, touchdownStdParts,
  type TouchdownLanding, type TouchdownState,
} from "../../src/lib/arcade/touchdown";
import { TOUCHDOWN_DEAL_NORMAL } from "../../src/lib/duel/touchdownDeal.server";
import { touchdownOracleRun } from "../touchdown-oracle";
import type { StdEntry } from "./entry";

const game = touchdownGameFor("normal");
const rec = (s: TouchdownState) => Object.fromEntries((touchdownStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: TouchdownState) => Object.fromEntries((touchdownStdParts(s) ?? []).map((p) => [p.key, p.max]));

let base: TouchdownState | null = null;
const init = () => (base ??= touchdownInit(3, "normal"));
const landing = (o: Partial<TouchdownLanding> = {}): TouchdownLanding => ({ vy: 0, off: 0, soft: 0, centre: 0, fuel: 0, tilt: 0, ...o });
/** A run that landed `n` pads at the limit, on the amber edge, on an empty tank: the core alone. */
function coreOnly(n: number): TouchdownState {
  const s = init();
  return { ...s, acted: 1, ended: 2, why: 1, landings: Array.from({ length: n }, () => landing()) };
}

/** The deal seeds the perfect runs replay (Normal's first two; touchdown-check proves every list at every level). */
export const TOUCHDOWN_ENTRY_SEEDS = [0, 1] as const;

export const entry: StdEntry = {
  type: "touchdown",
  field: "touchdownRev",
  rev: 1,
  parts: TOUCHDOWN_STD_SPEC.parts,
  spec: TOUCHDOWN_STD_SPEC,
  perfect: () =>
    TOUCHDOWN_ENTRY_SEEDS.map((i) => {
      const seed = TOUCHDOWN_DEAL_NORMAL[i]!;
      const r = touchdownOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a lean, then a crash on the first pad", score: game.score({ ...init(), acted: 1, ended: 2, why: 1 }), want: 1 },
    { label: "two pads landed hard on the edge, then dry", score: game.score({ ...init(), acted: 1, ended: 2, why: 2, landings: [landing(), landing()] }) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(touchdownInit(12, "normal")) },
    { label: "no input, the craft falls and crashes", score: game.score({ ...touchdownInit(12, "normal"), ended: 2, why: 1 }) },
  ],
  help: { terms: ["pad", "speed limit", "fuel"] },
  core: { fullAt: init().lv.pads, at: coreOnly, parts: touchdownStdParts },
  older: () => touchdownStdParts({ ...init(), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = init();
    const lv = s.lv;
    const part = (st: TouchdownState, key: string) => touchdownStdParts(st)!.find((p) => p.key === key)!.points;
    const all = (o: Partial<TouchdownLanding>) => ({ ...s, acted: 1, landings: Array.from({ length: lv.pads }, () => landing(o)) });
    ok(TD_CORE_MAX + TD_SOFT_MAX + TD_CENTRE_MAX + TD_FUEL_MAX === 200, "touchdown: 120 + 30 + 30 + 20 = 200");
    ok(part(all({ soft: 1000 }), "soft") === TD_SOFT_MAX && part(all({ soft: 500 }), "soft") === TD_SOFT_MAX / 2, "touchdown: softness is each pad's share of 30");
    ok(part(all({ centre: 1000 }), "centre") === TD_CENTRE_MAX && part(all({ centre: 500 }), "centre") === TD_CENTRE_MAX / 2, "touchdown: centre full in the gold band, half in the green");
    ok(part(all({ fuel: lv.parFuel }), "fuel") === TD_FUEL_MAX && part(all({ fuel: lv.tank }), "fuel") === TD_FUEL_MAX, "touchdown: fuel is full at the par left at every landing, held there");
    ok(part(all({ fuel: lv.parFuel / 2 }), "fuel") === TD_FUEL_MAX / 2 && part(all({ fuel: 0 }), "fuel") === 0, "touchdown: fuel falls on a straight line to 0");
    ok(part({ ...s, acted: 1, landings: [landing({ soft: 1000, centre: 1000, fuel: lv.tank })] }, "soft") === Math.floor(TD_SOFT_MAX / lv.pads), "touchdown: one pad earns one pad's share");
  },
};
