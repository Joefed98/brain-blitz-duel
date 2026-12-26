/**
 * arcade-standard-check's entry for `swing` (swingRev 21, the race through the jungle, Action; docs/arcade-standard/swing.md
 * "swingRev 21"). Perfect runs are the planner's (swing-race-oracle.ts) through the server's grade on dealt courses at every
 * level; the core is the furthest vine or platform held on a straight line, and speed falls from 50 at the level's target to
 * 0 at the buzzer. The older stamps' entry (swingRev 19 and 20) is proved beside it (scripts/arcade-standard-archive/swing.ts,
 * release-standard.ts).
 */
import { swingGameFor, type SwingState } from "../../src/lib/arcade/swing";
import { SR, SWING_RACE_LEVELS, SWING_RACE_OF, SWING_HERO_STD_SPEC, SWING_REV_HERO, swingRaceInit, type SwingRaceState } from "../../src/lib/arcade/swingRace";
import { revealStdParts } from "../../src/lib/arcade/revealStdParts";
import { SWING_V22_DEAL } from "../../src/lib/duel/swingDealV22.server";
import { ACTION_LEVELS } from "../action-gameplay-lib";
import { swingRaceProof } from "../swing-race-deal";
import { swingRacePlan } from "../swing-race-oracle";
import type { StdEntry } from "./entry";

const game = swingGameFor(SWING_REV_HERO);
const parts = (s: SwingRaceState) => revealStdParts("swing", s)!;
const rec = (s: SwingRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.points]));
const maxes = (s: SwingRaceState) => Object.fromEntries(parts(s).map((p) => [p.key, p.max]));
/** Normal's race with so many thousandths of the course held, or the line at a tick. */
const at = (units: number, tick: number = SR.runTicks): SwingRaceState => {
  const s = swingRaceInit(SWING_V22_DEAL.normal[0]!, "normal", SWING_REV_HERO);
  const { startX, finishX } = s.race;
  const over = units >= SWING_RACE_OF;
  return { ...s, acted: 1, tick, ended: 1, endedTick: tick, race: { ...s.race, best: over ? finishX : startX + Math.ceil(((finishX - startX) * units) / SWING_RACE_OF), finishTick: over ? tick : null } };
};
const target = SWING_RACE_LEVELS.normal.target;

export const entry: StdEntry = {
  type: "swing",
  field: "swingRev",
  rev: SWING_REV_HERO,
  before: 21,
  parts: SWING_HERO_STD_SPEC.parts,
  spec: SWING_HERO_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    ACTION_LEVELS.flatMap((level) =>
      SWING_V22_DEAL[level].slice(0, 2).map((seed) => {
        const r = swingRaceProof(seed, level, swingRacePlan(swingRaceInit(seed, level, SWING_REV_HERO)).events, SWING_REV_HERO);
        return { label: `${level} course ${seed}'s planned run through the server's grade`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "a swing that got nowhere", score: game.score(at(0) as SwingState), want: 1 }],
  idle: () => [{ label: "a hero nobody moved", score: swingRaceProof(SWING_V22_DEAL.normal[0]!, "normal", [], SWING_REV_HERO).score }],
  help: { terms: ["over the line", "sooner"] },
  core: { fullAt: SWING_RACE_OF, at: (v: number) => at(v), parts: (s: SwingRaceState) => parts(s) },
  extra(ok) {
    ok(rec(at(SWING_RACE_OF, target))["pace"] === 50 && rec(at(SWING_RACE_OF, SR.runTicks))["pace"] === 0, "swing: speed is 50 at the level's target and 0 at the buzzer");
    ok(game.score(at(SWING_RACE_OF) as SwingState) === 150 && game.score(at(SWING_RACE_OF - 1) as SwingState) === 149, "swing: the line is worth at least 150, anything short of it at most 149");
    // swingRev 20 (its stored rounds) keeps its own parts.
    const old = revealStdParts("swing", { ...swingGameFor(20).init(1), acted: 1 });
    ok(old?.map((p) => `${p.key} ${p.max}`).join() === "core 110,par 40,gates 10,streak 40", "swing: a state without the race scores on swingRev 20's parts");
  },
};
