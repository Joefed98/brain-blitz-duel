/**
 * arcade-standard-check's entry for `fragile` (Fragile, fragileRev 1, 27 Dec 2026; 3 and 4, 2 Jan 2027; docs/arcade-standard/fragile.md).
 *
 * Perfect runs are the oracle's logs on each level's own deal seeds through the server replay. Banked is a straight line
 * on the globes sent through the ring; Juggled is the globes banked with their mark; Unbroken needs half the globes
 * banked and the run over.
 */
import { FR_JUGGLE_OF, FR_SHIELDS, FRAGILE_LEVELS, FRAGILE_PACE2_LEVELS, FRAGILE4_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
import { FRAGILE_DEAL } from "../../src/lib/duel/fragileDeal.server";
import { FRAGILE_PACE2_DEAL } from "../../src/lib/duel/fragilePace2Deal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { fragileOracle } from "../fragile-player";
import type { StdEntry } from "./entry";

const rec = (s: FragileState) => Object.fromEntries(fragileStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: FragileState) => Object.fromEntries(fragileStdParts(s).map((p) => [p.key, p.max]));
let base: FragileState | null = null;
const init = () => (base ??= fragileInit(3, "normal"));
/** `n` globes banked, all the shields gone, none juggled: the core alone. */
const coreOnly = (n: number): FragileState => ({ ...init(), acted: 1, ended: 1, banked: n, smashed: FR_SHIELDS });

export const entry: StdEntry = {
  type: "fragile",
  field: "fragileRev",
  rev: 4,
  parts: FRAGILE4_STD_SPEC.parts,
  spec: FRAGILE4_STD_SPEC,
  perfect: () =>
    LEVELS.flatMap((level) =>
      (level === "normal" ? FRAGILE_DEAL : FRAGILE_PACE2_DEAL)[level as "easy"].slice(0, 2).map((seed) => {
        const r = fragileOracle(seed, level, 4)!.result;
        return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a touch, then nothing banked and all broken", score: fragileScore({ ...init(), acted: 1, ended: 1, smashed: FR_SHIELDS }), want: 1 },
    { label: "nine of eighteen banked, two broken, two of them juggled", score: fragileScore({ ...init(), acted: 1, ended: 2, banked: 9, smashed: 2, juggled: 2 }), want: 96 },
  ],
  idle: () => [{ label: "no input to the buzzer", score: fragileScore({ ...init(), ended: 2 }) }],
  help: { terms: ["globe", "banked", "broken"] },
  core: { fullAt: FRAGILE_LEVELS.normal.n, at: coreOnly, parts: fragileStdParts },
  extra(ok) {
    const s = init();
    const part = (o: Partial<FragileState>, key: string) => fragileStdParts({ ...s, acted: 1, ended: 1, ...o }).find((p) => p.key === key)!.points;
    ok([0, 1, 2, 3, 4, 5, 6].every((n) => part({ juggled: n }, "up") === Math.min(40, 8 * n)), "fragile: Juggled pays 8 a globe, full at five");
    ok(part({ banked: 18 }, "whole") === 20 && part({ banked: 17, smashed: 1 }, "whole") === 15 && part({ banked: 9, smashed: 4 }, "whole") === 0, "fragile: Unbroken pays 20, less 5 a break");
    ok(part({ banked: 8 }, "whole") === 0 && part({ banked: 18, ended: 0 }, "whole") === 0, "fragile: Unbroken needs half the globes banked and the run over");
    for (const level of LEVELS) ok(fragileScore({ ...fragileInit(3, level, 4), acted: 1, ended: 1, banked: FRAGILE_PACE2_LEVELS[level].n, juggled: FR_JUGGLE_OF }) === 200, `fragile: a clean full run is 200 at ${level}`);
  },
};
