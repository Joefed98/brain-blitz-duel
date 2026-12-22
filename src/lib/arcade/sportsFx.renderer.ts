/**
 * The Sports group's moments on the shared success layer (arcadeFx.renderer.ts; display only, 30 Oct 2026: Home Run
 * Derby, Free Kick, Racing, Minigolf, Speed Pool, Curling): which sim counters fire a burst, a banner or the miss
 * pulse. Each count is a counter its sim already keeps; nothing here writes to a sim.
 */
import type { ArcadeFxSpec } from "./arcadeFx.renderer";
import { homerunSignCount, homerunViewHFor, HOMERUN_REV_DEALT, HOMERUN_REV_4, HOMERUN_WORLD_H, HOMERUN_WORLD_W, OUT_CAUGHT, OUT_FOUL, OUT_TAKEN, OUT_WHIFF, type HomerunState } from "./homerun";
import { freekickFxCounts, FREEKICK_WORLD_H, FREEKICK_WORLD_W, type FreekickState } from "./freekick";
import { racingFxCounts, RACING_WORLD_H, RACING_WORLD_W, type RacingState } from "./racing";
import { px } from "./engine";
import { MINIGOLF_H, MINIGOLF_HOLES, MINIGOLF_W, type MinigolfState } from "./minigolf";
import { poolBlackOpen, POOL_H, POOL_SPOTS, POOL_W, type PoolState } from "./pool";
import { DH_H, DH_W, downhillTime, type DownhillState } from "./downhill";
import { slipstreamPlace, type SlipstreamState } from "./slipstream";
import { curlShotTeam, curlTakeouts, curlTakeoutsShown, curlStoneMax, CURLING_H, CURLING_H_V2, CURLING_H_V4, CURLING_H_V5, CURLING_STONES, CURLING_W, TEAM_MINE, type CurlingState } from "./curling";
import { curlProject, CURL_VIEW_V1, CURL_VIEW_V2, CURL_VIEW_V4, CURL_VIEW_V5 } from "./curling.renderer";

// homerunRev 5: an out is a miss moment, a perfect streak's growth a streak burst (the innings keeps its own counters).
const homerunMisses = (s: HomerunState) => (s.inn ? s.inn.outs : 0) + s.hits.filter((h) => h.out === OUT_WHIFF || h.out === OUT_TAKEN || h.out === OUT_FOUL || h.out === OUT_CAUGHT).length;

/**
 * Home Run's success layer over the dealt stage view (homerunRev 4: the 720-row world again; homerunRev 3's view runs
 * on below it, homerunViewHFor, and takes a copy of this at its height). A caught ball (rev 4) is a miss moment.
 */
export const HOMERUN_FX: ArcadeFxSpec<HomerunState> = {
  game: "homerun",
  world: "realworld",
  width: HOMERUN_WORLD_W,
  height: homerunViewHFor(HOMERUN_REV_DEALT),
  shake: false,
  textInset: 40,
  events: [
    // The renderer writes the call ("HOME RUN", the distance); the layer adds the burst over the stands (31 Oct 2026:
    // the stands sit higher with the camera behind the batter).
    { kind: "perfect", count: (s) => s.homers, at: () => ({ x: HOMERUN_WORLD_W / 2, y: 120 }), label: () => null, lights: ["#F2C75C", "#FFF1C2", "#FFFFFF"] },
    { kind: "streak", count: (s) => (s.inn ? s.inn.best : s.rev >= HOMERUN_REV_4 ? (s.bonus ?? 0) : homerunSignCount(s)), at: () => ({ x: HOMERUN_WORLD_W / 2, y: 140 }), label: () => null, neon: true },
  ],
  misses: [{ count: homerunMisses }],
};
/** Home Run's success layer over homerunRev 1 and 2's view (the 720-row world). */
export const HOMERUN_FX_V2: ArcadeFxSpec<HomerunState> = { ...HOMERUN_FX, height: HOMERUN_WORLD_H };

export const FREEKICK_FX: ArcadeFxSpec<FreekickState> = {
  game: "freekick",
  world: "realworld",
  width: FREEKICK_WORLD_W,
  height: FREEKICK_WORLD_H,
  shake: false,
  textInset: 40,
  events: [
    { kind: "perfect", count: (s) => freekickFxCounts(s).goals, at: (s) => freekickFxCounts(s).at, label: () => null, lights: ["#F2C75C", "#FFFFFF"] },
    { kind: "streak", count: (s) => freekickFxCounts(s).targets, at: (s) => freekickFxCounts(s).at, label: () => "TARGET!", neon: true },
  ],
  misses: [{ count: (s) => freekickFxCounts(s).misses }],
};

export const RACING_FX: ArcadeFxSpec<RacingState> = {
  game: "racing",
  world: "realworld",
  width: RACING_WORLD_W,
  height: RACING_WORLD_H,
  shake: false,
  textInset: 40,
  events: [
    { kind: "pop", count: (s) => racingFxCounts(s).cleanSectors, at: () => ({ x: RACING_WORLD_W - 70, y: 90 }), label: () => "CLEAN", textOnly: true },
    { kind: "clear", count: (s) => racingFxCounts(s).laps, at: () => ({ x: RACING_WORLD_W / 2, y: 160 }), label: (_s, n) => (n >= 2 ? "FINISH!" : "LAP 2"), sweep: true },
  ],
  misses: [{ count: (s) => racingFxCounts(s).contacts }],
};

const holedCount = (s: MinigolfState) => s.holed.reduce((a, v) => a + v, 0);
const lastHole = (s: MinigolfState) => Math.max(0, Math.min(s.hole, MINIGOLF_HOLES - 1));
const cupAt = (s: MinigolfState) => {
  const h = s.course[lastHole(s)]!;
  return { x: px(h.cup.x), y: px(h.cup.y) };
};

/** Minigolf: every hole holed pops at the cup (named by its score to par), all five holed is the finale; water is a miss. */
export const MINIGOLF_FX: ArcadeFxSpec<MinigolfState> = {
  game: "minigolf",
  world: "realworld",
  width: MINIGOLF_W,
  height: MINIGOLF_H,
  fit: "world",
  shake: false,
  events: [
    {
      kind: "pop",
      count: holedCount,
      at: cupAt,
      label: (s) => {
        const i = lastHole(s);
        const diff = (s.taken[i] ?? 0) - (s.pars[i] ?? 0);
        if (s.taken[i] === 1) return "HOLE IN ONE!";
        return diff <= -2 ? "EAGLE!" : diff === -1 ? "BIRDIE!" : diff === 0 ? "PAR" : `+${diff}`;
      },
      when: (s) => (s.taken[lastHole(s)] ?? 9) >= (s.pars[lastHole(s)] ?? 0),
    },
    {
      kind: "perfect",
      count: holedCount,
      at: cupAt,
      label: (s) => (s.taken[lastHole(s)] === 1 ? "HOLE IN ONE!" : "BIRDIE!"),
      when: (s) => (s.taken[lastHole(s)] ?? 9) < (s.pars[lastHole(s)] ?? 0),
      lights: ["#F2C75C", "#FFFFFF", "#7FD58A"],
    },
    { kind: "final", count: (s) => (holedCount(s) === MINIGOLF_HOLES ? 1 : 0), label: () => "ALL FIVE HOLED!" },
  ],
  misses: [{ count: (s) => s.waters, at: (s) => ({ x: px(s.x), y: px(s.y) }) }],
};

/** Speed Pool: a run of pots pops its count, the spots cleared and the black are banners; a foul or a scratch is a miss. */
export const POOL_FX: ArcadeFxSpec<PoolState> = {
  game: "pool",
  world: "realworld",
  width: POOL_W,
  height: POOL_H,
  fit: "world",
  shake: false,
  events: [
    // The run's count by the rack (the Sports overhaul, stage 2), just under the HUD row, not mid-table.
    { kind: "combo", count: (s) => s.follows, at: () => ({ x: 104, y: 52 }), label: (s) => `${s.streak} IN A ROW` },
    { kind: "clear", count: (s) => (poolBlackOpen(s) ? 1 : 0), label: () => "NOW THE BLACK" },
    // The black has dropped (the shot ends once every ball is still): CLEARED! with the clear's time on the clock.
    { kind: "final", count: (s) => (s.black === 1 ? 1 : 0), label: (s) => `CLEARED! ${(Math.round(s.finishAt / 6) / 10).toFixed(1)} s` },
  ],
  misses: [{ count: (s) => s.fouls + s.scratches }],
};

/**
 * poolRev 6 (the signed Sports redesign): the effects without their words; the signed HUD (poolV6.renderer.ts) says
 * POT!, n IN A ROW!, POSITION!, the foul chip and CLEARED! itself, small, in both views.
 */
export const POOL_FX_V6: ArcadeFxSpec<PoolState> = { ...POOL_FX, events: [] };

/** Curling's success layer on a revision's view (curlRev 1: 390 × 720; curlRev 2: 390 × 540). */
function curlingFx(rev: 1 | 2 | 4 | 5): ArcadeFxSpec<CurlingState> {
  const view = rev === 5 ? CURL_VIEW_V5 : rev === 4 ? CURL_VIEW_V4 : rev === 2 ? CURL_VIEW_V2 : CURL_VIEW_V1;
  // curlRev 5 places its words under the HUD's top row (the 3D cameras move the house; a fixed spot reads in both views).
  const houseAt = () => {
    if (rev === 5) return { x: CURLING_W / 2, y: 120 };
    const p = curlProject(0, 0, view);
    return { x: p.sx, y: p.sy };
  };
  return {
    game: "curling",
    world: "realworld",
    width: CURLING_W,
    height: rev === 5 ? CURLING_H_V5 : rev === 4 ? CURLING_H_V4 : rev === 2 ? CURLING_H_V2 : CURLING_H,
    fit: "world",
    shake: false,
    events: [
      { kind: "perfect", count: (s) => s.pts.filter((p) => p === curlStoneMax(s.rev)).length, at: houseAt, label: () => "ON THE BUTTON!" },
      { kind: "pop", count: rev === 5 ? curlTakeoutsShown : curlTakeouts, at: houseAt, label: () => "TAKEOUT!" },
      // curlRev 5 ends on its own in-world finish (SHOT! over the lit house, curling.renderer.ts drawCurlingFinishV5).
      ...(rev === 5 ? [] : [{ kind: "final" as const, count: (s: CurlingState) => (s.thrown >= CURLING_STONES && s.over && curlShotTeam(s) === TEAM_MINE ? 1 : 0), label: () => "SHOT STONE!" }]),
    ],
    misses: [{ count: (s) => s.pts.filter((p, i) => i < s.thrown && p === 0).length }],
  };
}

/** Curling: a stone on the button, a takeout and the shot stone at the end; a stone that stops outside the house is a miss (curlRev 2 and 3's view; rooms deal curlRev 4, CURLING_FX_V4). */
export const CURLING_FX: ArcadeFxSpec<CurlingState> = curlingFx(2);
/** curlRev 1's success layer (its taller world). */
export const CURLING_FX_V1: ArcadeFxSpec<CurlingState> = curlingFx(1);
/** curlRev 4's view (3 Nov 2026, display only; the stamp rooms deal): the same events on its taller world. */
export const CURLING_FX_V4: ArcadeFxSpec<CurlingState> = curlingFx(4);
/** curlRev 5's view (the signed redesign, Dec 2026): its 390 × 720 world; no SHOT STONE! banner (its finish is in-world). */
export const CURLING_FX_V5: ArcadeFxSpec<CurlingState> = curlingFx(5);
/** The success layer for a stored curlRev. */

/**
 * Downhill (Dec 2026): the replay's moments only. Its stage draws its own words over the skier (downhillHud.renderer.ts)
 * and is not wrapped in the shared layer, so these counters name the highlights a stored run shows: every full push on
 * the beat, all the gold flags, and the finish under par; a missed gate is the miss. Counters the sim already keeps.
 */
export const curlingFxFor = (rev: number | null | undefined): ArcadeFxSpec<CurlingState> => ((rev ?? 1) >= 5 ? CURLING_FX_V5 : (rev ?? 1) >= 4 ? CURLING_FX_V4 : (rev ?? 1) >= 2 ? CURLING_FX : CURLING_FX_V1);
export const DOWNHILL_FX: ArcadeFxSpec<DownhillState> = {
  game: "downhill",
  world: "realworld",
  width: DH_W,
  height: DH_H,
  shake: false,
  textInset: 40,
  events: [
    { kind: "perfect", count: (s) => s.pushes, label: () => "PERFECT PUSH", textOnly: true },
    { kind: "streak", count: (s) => (s.plan.gold.length > 0 && s.gold >= s.plan.gold.length ? 1 : 0), label: () => "ALL THE GOLD!", neon: true },
    { kind: "clear", count: (s) => (s.ended === 1 && downhillTime(s) <= s.plan.par ? 1 : 0), label: () => "UNDER PAR!", sweep: true },
  ],
  misses: [{ count: (s) => s.missed }],
};

/**
 * Slipstream (Dec 2026): the replay's moments only. Its stage draws its own words over the riders
 * (slipstreamHud.renderer.ts) and is not wrapped in the shared layer, so these counters name the highlights a stored
 * run shows: every slingshot pass, every swoop with a burst, every attack covered, and first over the line, from
 * counters the sim already keeps. Its miss is a mistimed dive or a rival riding past you: the sim's own pops (kinds 10
 * and 4) on the tick they land.
 */
export const SLIPSTREAM_FX: ArcadeFxSpec<SlipstreamState> = {
  game: "slipstream",
  world: "realworld",
  width: 390,
  height: 720,
  shake: false,
  textInset: 40,
  events: [
    { kind: "perfect", count: (s) => s.slings, label: () => "SLINGSHOT!", textOnly: true },
    { kind: "streak", count: (s) => s.swoops, label: () => "SWOOP!", textOnly: true },
    { kind: "combo", count: (s) => s.covers, label: () => "ON HIS WHEEL!", textOnly: true },
    { kind: "clear", count: (s) => (s.ended === 1 && slipstreamPlace(s) === 1 ? 1 : 0), label: () => "FIRST OVER THE LINE!", sweep: true },
  ],
  misses: [{ count: (s) => s.pops.filter((p) => p.t === s.tick && (p.k === 10 || p.k === 4)).length }],
};
