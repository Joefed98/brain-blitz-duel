/**
 * arcade-standard-check's entry for `bringdown` (Bring It Down, bringdownRev 1, 27 Dec 2026; docs/arcade-standard/bringdown.md).
 *
 * Perfect runs are the oracle's logs on each level's own deal seeds through the server replay. Towers is a straight line on
 * the towers down; One charge pays 10 a block one charge took and 3 for two; Homes safe needs over six in ten towers down;
 * Speed needs every tower.
 */
import { BD_BLOCKS, BD_RUN_TICKS, BRINGDOWN_LEVELS, BRINGDOWN2_STD_SPEC, bringdownInit, bringdownScore, bringdownStdParts, bringdownTotal, type BringdownState } from "../../src/lib/arcade/bringdown";
import { BRINGDOWN_DEAL } from "../../src/lib/duel/bringdownDeal.server";
import { LEVELS } from "../../src/lib/levels/levels";
import { bringdownOracle } from "../bringdown-player";
import type { StdEntry } from "./entry";

const rec = (s: BringdownState) => Object.fromEntries(bringdownStdParts(s).map((p) => [p.key, p.points]));
const maxes = (s: BringdownState) => Object.fromEntries(bringdownStdParts(s).map((p) => [p.key, p.max]));
let base: BringdownState | null = null;
const init = () => (base ??= bringdownInit(3, "normal"));
const TOTAL = bringdownTotal("normal");
/** `n` towers down on many charges with four homes hit, out of time: the core alone. */
const coreOnly = (n: number): BringdownState => ({ ...init(), acted: 1, ended: 3, down: n, homes: 4, endTick: BD_RUN_TICKS });

export const entry: StdEntry = {
  type: "bringdown",
  field: "bringdownRev",
  rev: 2,
  parts: BRINGDOWN2_STD_SPEC.parts,
  spec: BRINGDOWN2_STD_SPEC,
  perfect: () =>
    LEVELS.flatMap((level) =>
      BRINGDOWN_DEAL[level].slice(0, 2).map((seed) => {
        const r = bringdownOracle(seed, level, 2)!.result;
        return { label: `${level} deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a swipe, then no tower down", score: bringdownScore({ ...init(), acted: 1, ended: 3, endTick: BD_RUN_TICKS }), want: 1 },
    { label: "every tower down at the buzzer, two charges a block, one home hit", score: bringdownScore({ ...init(), acted: 1, ended: 1, down: TOTAL, twos: BD_BLOCKS, homes: 1, endTick: BD_RUN_TICKS }), want: 140 },
  ],
  idle: () => [{ label: "no input to the buzzer", score: bringdownScore({ ...init(), ended: 3, endTick: BD_RUN_TICKS }) }],
  help: { terms: ["tower", "charge", "home"] },
  core: { fullAt: TOTAL, at: coreOnly, parts: bringdownStdParts },
  extra(ok) {
    const s = init();
    const part = (o: Partial<BringdownState>, key: string) => bringdownStdParts({ ...s, acted: 1, ended: 1, down: TOTAL, endTick: BRINGDOWN_LEVELS.normal.par, ...o }).find((p) => p.key === key)!.points;
    ok(part({ ones: 5 }, "one") === 50 && part({ ones: 3, twos: 2 }, "one") === 36 && part({}, "one") === 0, "bringdown: One charge pays 10 a block, 3 for two charges");
    ok(part({}, "homes") === 20 && part({ homes: 1 }, "homes") === 15 && part({ homes: 5 }, "homes") === 0, "bringdown: Homes safe pays 20, less 5 a home");
    ok(part({ ended: 3, down: Math.floor(TOTAL * 0.6) }, "homes") === 0, "bringdown: Homes safe needs more than six in ten towers down");
    ok(part({}, "speed") === 20 && part({ endTick: BD_RUN_TICKS }, "speed") === 0 && part({ ended: 3, down: TOTAL - 1 }, "speed") === 0, "bringdown: Speed is full at the par, 0 at the buzzer and needs every tower");
    for (const level of LEVELS) ok(bringdownScore({ ...bringdownInit(3, level), acted: 1, ended: 1, down: bringdownTotal(level), ones: 5, endTick: BRINGDOWN_LEVELS[level].par }) === 200, `bringdown: a clean full run is 200 at ${level}`);
  },
};
