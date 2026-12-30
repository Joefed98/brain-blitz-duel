/**
 * arcade-standard-check's entry for `freekick` (Top Bins, freekickRev 8 since 18 Dec 2026, comebacks build 2: the drawn
 * path, the reading keeper and the short pass; Goals 100 full at 8, Top bins 40, Under the wall 20, Pass and strike 25,
 * Five in a row 15; see ./entry.ts and docs/arcade-standard/freekick.md). Perfect runs are the exact oracle's
 * (scripts/freekick-v8-oracle.ts) on proved freekickRev 8 deal seeds, replayed through the server path: 12 of the 60
 * Normal seeds at quick depth (spread through the deal), every level's with CHECKS_FULL=1.
 *
 * Changed on 18 Dec 2026 (comebacks build 2, listed for Joe in the PR): the entry follows the dealt stamp, freekickRev 8.
 * Rev 6's entry (the layered kick) is in git history; rev 1–7 rounds replay as before (comebacks2-legacy-check).
 *
 * Changed on 22 Dec 2026 (the agreed gameplay, docs/gameplay/games/freekick.md): the entry follows the dealt stamp,
 * freekickRev 9; everything asserted about freekickRev 8 is still asserted on it (gameplayEntry).
 *
 * Since 23 Dec 2026 the entry follows freekickRev 10, the flick (scripts/sports-controls/freekick.ts); freekickRev 9's own
 * assertions below it still hold the same way.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { freekickStdParts, FREEKICK_REV_7 } from "../../src/lib/arcade/freekick";
import {
  FK8_INPUT_SHOT,
  FK8_LEVELS,
  FREEKICK_INPUT_RANGES_V8,
  FREEKICK_REV_8,
  FREEKICK_V8_CORE_FULL,
  FREEKICK_V8_STD_SPEC,
  freekickGameV8,
  type Fk8Level,
  type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import { FREEKICK_DEAL_V8 } from "../../src/lib/duel/freekickDealV8.server";
import { fk8OracleRun } from "../freekick-v8-oracle";
import { storedScoreFk8 } from "../freekick-v8-deal";
import type { StdEntry, StdRun } from "./entry";
import { gameplayEntry } from "../sports-gameplay/entry";
import { proof as drawn } from "../sports-gameplay/freekick";
import { proof as flicked } from "../sports-controls/freekick";
import { proof } from "../sports-feel/freekick";

const FULL = process.env["CHECKS_FULL"] === "1";
const normal = FREEKICK_DEAL_V8.normal;
const seeds = FULL ? [...normal] : normal.filter((_, i) => i % 5 === 0);
const game = freekickGameV8("normal");
const parts = (s: Fk8State) => freekickStdParts(s as never);

function replayed(seed: number, events: ArcadeInputEvent[], label: string, level: Fk8Level = "normal"): StdRun {
  // The stored score through the server's replay (with the phone's checkpoints); the parts from the same play.
  const score = storedScoreFk8(seed, events, level);
  const g = freekickGameV8(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = g.init(seed);
  while (!g.isOver(s)) s = g.step(s, at.get(s.tick + 1) ?? null);
  const list = parts(s) ?? [];
  return { label, score, parts: Object.fromEntries(list.map((p) => [p.key, p.points])), partMaxes: Object.fromEntries(list.map((p) => [p.key, p.max])) };
}

const base = (over: Partial<Fk8State>): Fk8State => ({ ...game.init(normal[0]!), acted: 1, ...over });

const before: StdEntry = {
  type: "freekick",
  field: "freekickRev",
  rev: FREEKICK_REV_8,
  before: FREEKICK_REV_7,
  parts: FREEKICK_V8_STD_SPEC.parts,
  spec: FREEKICK_V8_STD_SPEC,
  liveSpec: true,
  perfect: () => [
    ...seeds.map((seed) => replayed(seed, fk8OracleRun(seed, "normal").events, `the oracle on freekickRev 8 Normal deal seed ${seed}`)),
    ...(FULL ? FK8_LEVELS.filter((l) => l !== "normal").flatMap((l) => FREEKICK_DEAL_V8[l].map((seed) => replayed(seed, fk8OracleRun(seed, l).events, `the oracle on freekickRev 8 ${l} seed ${seed}`, l))) : []),
  ],
  played: () => {
    const events: ArcadeInputEvent[] = [];
    // A line that ends on the grass at the ball's feet (no length), drawn on the first aiming tick: it scores nothing.
    recordInput(events, { t: 41, k: FK8_INPUT_SHOT, a: 0, b: 0, c: 0, d: 0 }, FREEKICK_INPUT_RANGES_V8);
    return [{ ...replayed(normal[0]!, events, "one feeble kick"), want: 1 }];
  },
  idle: () => [replayed(normal[1]!, [], "no input at all")],
  core: { fullAt: FREEKICK_V8_CORE_FULL, at: (v) => base({ goals: v, units: v }), parts: (s) => parts(s) },
  extra(ok) {
    const p = (s: Fk8State, k: string) => parts(s)!.find((x) => x.key === k)!.points;
    for (let t = 0; t <= 6; t++) ok(p(base({ targets: t }), "targets") === Math.min(40, 10 * t), `${t} top bins → ${Math.min(40, 10 * t)}`);
    for (let c = 0; c <= 6; c++) ok(p(base({ curled: c }), "under") === Math.min(20, 5 * c), `${c} goals under the wall → ${Math.min(20, 5 * c)}`);
    for (let g = 0; g <= 7; g++) ok(p(base({ passGoals: g }), "pass") === Math.min(25, 5 * g), `${g} pass goals → ${Math.min(25, 5 * g)}`);
    ok(p(base({ best: 4 }), "streak") === 0 && p(base({ best: 5 }), "streak") === 15 && p(base({ best: 10 }), "streak") === 15, "five in a row: 15 once, from five");
    ok(base({}).freekickRev === FREEKICK_REV_8 && FREEKICK_V8_STD_SPEC.parts.map((x) => `${x.key}:${x.max}`).join() === "core:100,targets:40,under:20,pass:25,streak:15", "freekickRev 8's parts (100 + 40 + 20 + 25 + 15)");
    ok(p(base({ goals: 10, units: 10 }), "core") === 100 && p(base({ goals: 8, units: 8 }), "core") === 100 && p(base({ goals: 7, units: 7 }), "core") === 87, "the core is full at 8 goals");
    ok(p(base({ goals: 6, units: 6, curled: 3, targets: 3, passGoals: 4, best: 6 }), "core") === p(base({ goals: 6, units: 6 }), "core"), "the features never cost core");
  },
};

export const entry: StdEntry = gameplayEntry(proof, gameplayEntry(flicked, gameplayEntry(drawn, before)));
