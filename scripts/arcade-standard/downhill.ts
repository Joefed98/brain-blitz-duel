/**
 * arcade-standard-check's entry for `downhill` (Downhill, downhillRev 1, Sports, Dec 2026; docs/arcade-standard/downhill.md):
 * born on the standard, on STANDARD_ROSTER since the game was registered (the second half, Dec 2026).
 *
 * Perfect runs are the oracle's logs on Normal's own deal seeds through the server replay; the core is gates passed on
 * a straight line, full at all 24; gold flags 3 each of 10; speed 40 on a finished run at par or better, 0 three seconds after par.
 *
 * Changed on 22 Dec 2026 (the agreed gameplay, docs/gameplay/games/downhill.md): the entry follows the dealt stamp,
 * downhillRev 2; everything asserted about downhillRev 1 is still asserted on it (gameplayEntry). Since 23 Dec 2026 it
 * follows downhillRev 3 the same way (scripts/sports-controls/downhill.ts), and downhillRev 2's own assertions still hold;
 * since 26 Dec 2026 downhillRev 4 (scripts/arcade-b/downhill.ts), on top of downhillRev 3's; since 31 Dec 2026 downhillRev 5,
 * the race (scripts/downhill-race/proof.ts), on top of downhillRev 4's; since 2 Jan 2027 downhillRev 6, its levels made real, on top of downhillRev 5's.
 */
import { DH_GATES, DH_GOLD, DH_GOLD_EACH, DH_RUN_TICKS, DH_SPEED_GAP, DH_SPEED_MAX, DOWNHILL_STD_SPEC_V1, downhillGame, downhillInit, downhillStdParts, type DownhillState } from "../../src/lib/arcade/downhill";
import { DOWNHILL_DEAL } from "../../src/lib/duel/downhillDeal.server";
import { downhillOracleRun } from "../downhill-oracle";
import type { StdEntry } from "../entry";
import { gameplayEntry } from "../sports-gameplay/entry";
import { proof as race } from "../sports-gameplay/downhill";
import { proof as mountain } from "../sports-controls/downhill";
import { proof as clean } from "../arcade-b/downhill";
import { proof, proofV5 } from "../downhill-race/proof";

const rec = (s: DownhillState) => Object.fromEntries((downhillStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: DownhillState) => Object.fromEntries((downhillStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** A state that passed `gates` gates and ran out of time (no gold, no speed). */
let base: DownhillState | null = null;
function coreOnly(gates: number): DownhillState {
  const s = (base ??= downhillInit(3));
  return { ...s, tick: DH_RUN_TICKS, ended: 2, endTick: DH_RUN_TICKS, passed: Math.min(gates, DH_GATES), next: DH_GATES, acted: 1 };
}

/** The deal seeds the perfect runs replay (Normal's first two; downhill-check proves every list). */
export const DOWNHILL_ENTRY_SEEDS = [0, 1] as const;

const before: StdEntry = {
  type: "downhill",
  field: "downhillRev",
  rev: 1,
  parts: DOWNHILL_STD_SPEC_V1.parts,
  spec: DOWNHILL_STD_SPEC_V1,
  perfect: () =>
    DOWNHILL_ENTRY_SEEDS.map((i) => {
      const seed = DOWNHILL_DEAL[i]!;
      const r = downhillOracleRun(seed, "normal").result;
      return { label: `Normal deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [
    { label: "a lean, then no gate and out of time", score: downhillGame.score({ ...downhillInit(4), tick: DH_RUN_TICKS, ended: 2, endTick: DH_RUN_TICKS, acted: 1 }), want: 1 },
    { label: "a lean and 5 gates", score: downhillGame.score({ ...downhillInit(4), tick: DH_RUN_TICKS, ended: 2, endTick: DH_RUN_TICKS, passed: 5, acted: 1 }) },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: downhillGame.score(downhillInit(12)) },
    { label: "no input, run straight to the buzzer", score: downhillGame.score({ ...downhillInit(12), tick: DH_RUN_TICKS, ended: 2, endTick: DH_RUN_TICKS, passed: 3 }) },
  ],
  help: { terms: ["gate", "Gold", "par"] },
  core: { fullAt: DH_GATES, at: coreOnly, parts: downhillStdParts },
  older: () => downhillStdParts({ ...downhillInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = { ...downhillInit(5), tick: 300, ended: 2, endTick: 300, acted: 1 };
    const part = (st: DownhillState, key: string) => downhillStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, gold: 1 }, "gold") === DH_GOLD_EACH && part({ ...s, gold: DH_GOLD }, "gold") === 30, "downhill: 3 for each of the 10 gold flags, 30 for all");
    ok(part(s, "speed") === 0, "downhill: no speed points without a finish");
    const fin = { ...s, ended: 1, endTick: s.plan.par };
    ok(part(fin, "speed") === DH_SPEED_MAX && part({ ...fin, endTick: s.plan.par - 60 }, "speed") === DH_SPEED_MAX, "downhill: speed is full at par or better");
    ok(part({ ...fin, endTick: DH_RUN_TICKS }, "speed") === 0, "downhill: speed is 0 at the buzzer");
    ok(DH_SPEED_GAP === 180 && part({ ...fin, endTick: s.plan.par + DH_SPEED_GAP }, "speed") === 0, "downhill: speed is 0 three seconds after par");
    ok(part({ ...fin, endTick: s.plan.par + DH_SPEED_GAP - 6 }, "speed") > 0, "downhill: speed is above 0 a tenth of a second before that");
    const mid = s.plan.par + DH_SPEED_GAP / 2;
    const half = part({ ...fin, endTick: mid }, "speed");
    ok(half >= 19 && half <= 20, `downhill: speed falls on a straight line from par to 3 s after it (halfway ${half})`);
  },
};

export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(proofV5, gameplayEntry(clean, gameplayEntry(mountain, gameplayEntry(race, before)))));
