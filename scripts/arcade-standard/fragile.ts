/**
 * arcade-standard-check's entry for `fragile` (Fragile, fragileRev 1, 27 Dec 2026; docs/arcade-standard/fragile.md).
 *
 * Perfect runs are the oracle's logs on each level's own deal seeds through the server replay. Banked is a straight line
 * on the globes sent through the ring; All up at once is the longest spell with enough up; Unbroken needs half the globes
 * banked and the run over.
 */
import { FR_SHIELDS, FR_UP_TICKS, FRAGILE_LEVELS, FRAGILE_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
import { FRAGILE_DEAL } from "../../src/lib/duel/fragileDeal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { fragileOracle } from "../fragile-player";
import type { StdEntry } from "./entry";

const rec = (s: FragileState) => Object.fromEntries(fragileStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: FragileState) => Object.fromEntries(fragileStdParts(s).map((p) => [p.key, p.max]));
let base: FragileState | null = null;
const init = () => (base ??= fragileInit(3, "normal"));
/** `n` globes banked, all the shields gone, never enough up: the core alone. */
const coreOnly = (n: number): FragileState => ({ ...init(), acted: 1, ended: 1, banked: n, smashed: FR_SHIELDS });

export const entry: StdEntry = {
  type: "fragile",
  field: "fragileRev",
  rev: 1,
  parts: FRAGILE_STD_SPEC.parts,
  spec: FRAGILE_STD_SPEC,
  perfect: () =>
    LEVELS.flatMap((level) =>
      FRAGILE_DEAL[level].slice(0, 2).map((seed) => {
        const r = fragileOracle(seed, level)!.result;
        return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a touch, then nothing banked and all broken", score: fragileScore({ ...init(), acted: 1, ended: 1, smashed: FR_SHIELDS }), want: 1 },
    { label: "nine of eighteen banked, two broken, two seconds with four up", score: fragileScore({ ...init(), acted: 1, ended: 2, banked: 9, smashed: 2, hot: 120 }), want: 100 },
  ],
  idle: () => [{ label: "no input to the buzzer", score: fragileScore({ ...init(), ended: 2 }) }],
  help: { terms: ["globe", "banked", "broken"] },
  core: { fullAt: FRAGILE_LEVELS.normal.n, at: coreOnly, parts: fragileStdParts },
  extra(ok) {
    const s = init();
    const part = (o: Partial<FragileState>, key: string) => fragileStdParts({ ...s, acted: 1, ended: 1, ...o }).find((p) => p.key === key)!.points;
    ok(part({ hot: FR_UP_TICKS }, "up") === 40 && part({ hot: FR_UP_TICKS / 2 }, "up") === 20 && part({ hot: 0 }, "up") === 0, "fragile: All up at once is a straight line, full at 4 s");
    ok(part({ banked: 18 }, "whole") === 20 && part({ banked: 17, smashed: 1 }, "whole") === 15 && part({ banked: 9, smashed: 4 }, "whole") === 0, "fragile: Unbroken pays 20, less 5 a break");
    ok(part({ banked: 8 }, "whole") === 0 && part({ banked: 18, ended: 0 }, "whole") === 0, "fragile: Unbroken needs half the globes banked and the run over");
    for (const level of LEVELS) ok(fragileScore({ ...fragileInit(3, level), acted: 1, ended: 1, banked: FRAGILE_LEVELS[level].n, hot: FR_UP_TICKS }) === 200, `fragile: a clean full run is 200 at ${level}`);
  },
};
