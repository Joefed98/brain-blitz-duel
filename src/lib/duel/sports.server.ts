/**
 * Server-only deals for the Sports group (30 Oct 2026). Home Run Derby, Free Kick and Racing store one seed from the
 * game's proved deal (`<game>Deal.server.ts`: seeds the oracle took to exactly 200 through the server replay), picked by
 * a fresh CSPRNG seed; Minigolf, Speed Pool and Curling deal from their banks of proven courses, tables and sheets
 * (every one played to 200 by its oracle through the server's replay; minigolf-check, pool-check and curling-check
 * replay the proofs). Everyone in a room plays the identical run and a perfect run is always there; each is stamped
 * on its first revision, on the arcade scoring standard.
 */
import { HOMERUN_REV_DEALT } from "@/lib/arcade/homerun";
import { FREEKICK_REV_DEALT, FREEKICK_REV_7 } from "@/lib/arcade/freekick";
import { RACING_REV_3, RACING_REV_4, RACING_REV_5, RACING_REV_6, RACING_REV_DEALT, racingV6Level, racingV7Level, type RacingLevelSettings } from "@/lib/arcade/racing";
import { checkOverride } from "@/lib/checkOverride";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import { NORMAL, type Level } from "@/lib/levels/levels";
import { racingDealSeedV3 } from "./racingDealV3.server";
import { arcadeSeed } from "./arcade.server";
import { homerunDealSeedV5 } from "./homerunDealV5.server";
import { homerunDealSeedV4 } from "./homerunDealV4.server";
import { freekickDealSeedV4 } from "./freekickDealV4.server";
import { dealPinned, setDealPin } from "./dealEra";
import { freekickDealSeedV6 } from "./freekickDealV6.server";
import { freekickDealSeedV7 } from "./freekickDealV7.server";
import { freekickDealSeedV8 } from "./freekickDealV8.server";
import { FREEKICK_REV_8, FREEKICK_REV_9, FREEKICK_REV_10, FREEKICK_REV_11 } from "@/lib/arcade/freekickV8";
import { freekickDealSeed as freekickDealSeedV9 } from "./freekickDealV9.server";
import { freekick10DealSeed } from "./freekickDealV10.server";
import { freekick11DealSeed } from "./freekickDealV11.server";
import { HOMERUN_REV_6, HOMERUN_REV_7, HOMERUN_REV_8, HOMERUN_REV_9, HOMERUN_REV_10, hrLevelOf } from "@/lib/arcade/homerunInnings";
import { homerunDealSeedV6 } from "./homerunDealV6.server";
import { homerunDealSeedV7 } from "./homerunDealV7.server";
import { homerunDealSeedV8 } from "./homerunDealV8.server";
import { homerun10DealSeed } from "./homerunDealV10.server";
import { fkLevelOf } from "@/lib/arcade/freekick";
import { racingDealSeedV4 } from "./racingDealV4.server";
import { racingDealSeedV4Easy } from "./racingDealV4Easy.server";
import { racingDealSeedV4Hard } from "./racingDealV4Hard.server";
import { racingDealSeedV4Expert } from "./racingDealV4Expert.server";
import { racingDealSeedV5Easy } from "./racingDealV5Easy.server";
import { racingDealSeedV5Hard } from "./racingDealV5Hard.server";
import { racingDealSeedV5Expert } from "./racingDealV5Expert.server";
import { MINIGOLF_PARS_V7 } from "./minigolfParsV7.server";
import { MINIGOLF_REV, MINIGOLF_REV_COURSE, MINIGOLF_REV_AGREED, MINIGOLF_REV_BUILD, MINIGOLF_REV_CLUB, MINIGOLF_REV_D6, MINIGOLF_REV_SIG, MG_V5_FIGURES, mgLevelOf, MG_LEVELS, MG_LEVEL_NAMES, type MgLevel } from "@/lib/arcade/minigolf";
import { MINIGOLF_HOLES_BANK, type MinigolfHoleEntry } from "./minigolfHolesBank.server";
import { MINIGOLF_HOLES_BANK_V5, type MinigolfHoleEntryV5 } from "./minigolfHolesBankV5.server";
import { MG_V6_ALL_FEATURES, MINIGOLF_HOLES_BANK_V6, type MinigolfHoleEntryV6 } from "./minigolfHolesBankV6.server";
import { POOL_REV, POOL_REV_AGREED, POOL_REV_CUE, POOL_REV_BIG_BALL, POOL_REV_FIFTH, POOL_REV_V4, POOL_REV_ZONES } from "@/lib/arcade/pool";
import { CURL6_PAUSE_MS, CURL7_PAUSE_MS, CURL8_PAUSE_MS, CURL10_PAUSE_MS, CURL9_PAUSE_MS, CURLING_REV, CURLING_REV_V10, CURLING_REV_V9, CURLING_REV_V4, CURLING_REV_V5, CURLING_REV_V6, CURLING_REV_V7 } from "@/lib/arcade/curling";
import { CURLING_BANK_V4 } from "./curlingBankV4.server";
import { CURLING_LEVEL_BANKS } from "./curlingLevelBanks.server";
import { CURLING_BANK_V5 } from "./curlingBankV5.server";
import { CURLING_LEVEL_BANKS_V5 } from "./curlingLevelBanksV5.server";
import { curlingDealSeed } from "./curlingDealV6.server";
import { curling8DealSeed } from "./curlingDealV8.server";
import { curling9DealSeed } from "./curlingDealV9.server";
import { MINIGOLF_BANK_V2 } from "./minigolfBankV2.server";
import { POOL_BANK_V3 } from "./poolBankV3.server";
import { POOL_BANK_V6 } from "./poolBankV6.server";
import { POOL_BANK_V7 } from "./poolBankV7.server";
import { POOL_BANK_V8 } from "./poolBankV8.server";
import { ALLEYROLL_REV_DEALT } from "@/lib/arcade/alleyroll";
import { PUCKRUSH_REV, PUCKRUSH_REV_AGREED, PUCKRUSH_REV_DEALT, PUCKRUSH_REV_STICK } from "@/lib/arcade/puckrush";
import { CURLING10_TIME_MS, CURLING8_TIME_MS, HOMERUN10_TIME_MS } from "./types";
import type { AlleyRollPuzzleData, PuckRushPuzzleData, CurlingPuzzleData, FreekickPuzzleData, HomerunPuzzleData, MinigolfPuzzleData, PoolPuzzleData, RacingPuzzleData } from "./types";
import { ALLEYROLL_REV_COMEBACK, ALLEYROLL_REV_FEEL, ALLEYROLL_REV_SUM } from "@/lib/arcade/ringer3";
import { ringerDealSeedV3 } from "./ringerDealV3.server";
import { alleyrollDealSeed } from "./alleyrollDealV4.server";
import { alleyroll5DealSeed } from "./alleyrollDealV5.server";

/**
 * homerunRev 5 (15 Nov 2026, the innings): the level's own proved deal (homerunDealV5.server.ts). `level` is the
 * difficulty framework's (absent or "normal": Normal, stamped with no `level` field); rev 1–4 rounds replay on their own
 * revisions (their deal files stay as they were).
 */
export function generateHomerun(level?: string | null): HomerunPuzzleData {
  // A check's era pin (dealEra.ts): rooms' deal before the overhaul, homerunRev 4 from its own proved deal.
  if (dealPinned("sportsPreOverhaul")) return { type: "homerun", seed: homerunDealSeedV4(arcadeSeed()), homerunRev: 4 };
  const l = hrLevelOf(level);
  // homerunRev 10 (26 Dec 2026, the outside review): three innings of 25 s on their own clock, from their own proved deal
  // (homerunDealV10.server.ts, both swipe styles). Checks written for homerunRev 9 pin arcadePreB.
  if (!dealPinned("homerunPreV7") && !dealPinned("homerunPreV8") && !dealPinned("homerunPreSwipe") && !dealPinned("arcadePreB")) return { type: "homerun", seed: homerun10DealSeed(l, arcadeSeed()), homerunRev: HOMERUN_REV_10, ...(l !== "normal" ? { level: l } : {}), timeLimitMs: HOMERUN10_TIME_MS };
  // homerunRev 8 (22 Dec 2026, the agreed gameplay decisions): runs, hits and walks alone score; every level deals from its
  // own proved deal (homerunDealV8.server.ts). Checks written for homerunRev 7 pin homerunPreV8.
  // homerunRev 9 (23 Dec 2026, the swipe is the swing): the same innings from the same deal, every seed proved again with
  // smooth swipes alone and with full swipes alone (homerun-v9-check). Checks written for homerunRev 8 pin homerunPreSwipe.
  if (!dealPinned("homerunPreV7") && !dealPinned("homerunPreV8")) return { type: "homerun", seed: homerunDealSeedV8(arcadeSeed(), l), homerunRev: dealPinned("homerunPreSwipe") ? HOMERUN_REV_8 : HOMERUN_REV_9, ...(l !== "normal" ? { level: l } : {}) };
  // Comebacks build 2 (18 Dec 2026): Home Run returns on homerunRev 7 at every level (Normal stamped with no `level`
  // field) from its own proved deal (homerunDealV7.server.ts). Checks written for the stamps before pin homerunPreV7.
  if (!dealPinned("homerunPreV7")) return { type: "homerun", seed: homerunDealSeedV7(arcadeSeed(), l), homerunRev: HOMERUN_REV_7, ...(l !== "normal" ? { level: l } : {}) };
  // D6 (23 Nov 2026): level deals stamp homerunRev 6 and play D6's levels (HR_LEVEL_SETTINGS' "easy6" … keys) from their
  // own proved deal (homerunDealV6.server.ts); Normal stays homerunRev 5. Checks written for the levels before pin
  // d6PreLevels.
  if (l !== "normal" && !dealPinned("d6PreLevels")) return { type: "homerun", seed: homerunDealSeedV6(arcadeSeed(), l), homerunRev: HOMERUN_REV_6, level: l } as HomerunPuzzleData;
  return { type: "homerun", seed: homerunDealSeedV5(arcadeSeed(), l), homerunRev: HOMERUN_REV_DEALT, ...(l !== "normal" ? { level: l } : {}) };
}

/** Top Bins deals freekickRev 11 (30 Dec 2026, sports feel: draw the shot) at every level; before that freekickRev 10 (23 Dec 2026, natural controls); before that freekickRev 9 (22 Dec 2026, the agreed gameplay), freekickRev 8 (comebacks build 2, 18 Dec 2026), and freekickRev 6 (16 Nov 2026: rev 5 with Easy and Normal eased, Hard and Expert harder) from the level’s proved deal; rev 1–5 rounds replay on their own. */
export function generateFreekick(level?: string | null): FreekickPuzzleData {
  if (dealPinned("sportsPreOverhaul")) return { type: "freekick", seed: freekickDealSeedV4(arcadeSeed()), freekickRev: 4 };
  const l = fkLevelOf(level);
  // Comebacks build 2 (18 Dec 2026): every level deals freekickRev 8 from its own proved deal (scripts/freekick-v8-deal.ts).
  // Checks written for rev 6 / 7 pin freekickPreV8. The agreed gameplay (22 Dec 2026) deals freekickRev 9 the same way
  // (scripts/sports-gameplay-deal.ts); checks written for rev 8 pin sportsPreGameplay.
  // Natural controls (23 Dec 2026) deal freekickRev 10 from its own proved deal; checks written for rev 9 pin sportsPreControls.
  // Sports feel (30 Dec 2026) deals freekickRev 11 from its own proved deal; checks written for rev 10 pin sportsPreFeel.
  if (!dealPinned("freekickPreV8") && !dealPinned("sportsPreGameplay") && !dealPinned("sportsPreControls") && !dealPinned("sportsPreFeel")) return { type: "freekick", seed: freekick11DealSeed(l, arcadeSeed()), freekickRev: FREEKICK_REV_11, ...(l !== "normal" ? { level: l } : {}) };
  if (!dealPinned("freekickPreV8") && !dealPinned("sportsPreGameplay") && !dealPinned("sportsPreControls")) return { type: "freekick", seed: freekick10DealSeed(l, arcadeSeed()), freekickRev: FREEKICK_REV_10, ...(l !== "normal" ? { level: l } : {}) };
  if (!dealPinned("freekickPreV8") && !dealPinned("sportsPreGameplay")) return { type: "freekick", seed: freekickDealSeedV9(l, arcadeSeed()), freekickRev: FREEKICK_REV_9, ...(l !== "normal" ? { level: l } : {}) };
  if (!dealPinned("freekickPreV8")) return { type: "freekick", seed: freekickDealSeedV8(arcadeSeed(), l), freekickRev: FREEKICK_REV_8, ...(l !== "normal" ? { level: l } : {}) };
  // D6 (23 Nov 2026): a level deals freekickRev 7 (the wall's players the lever, FK_LEVEL_SETTINGS_V7) from its own proved
  // deal (scripts/freekick-d6-deal.ts); Normal keeps freekickRev 6. Checks written for the levels before pin d6PreLevels.
  if (l !== "normal" && !dealPinned("d6PreLevels")) return { type: "freekick", seed: freekickDealSeedV7(arcadeSeed(), l), freekickRev: FREEKICK_REV_7, level: l };
  return { type: "freekick", seed: freekickDealSeedV6(arcadeSeed(), l), freekickRev: FREEKICK_REV_DEALT, ...(l !== "normal" ? { level: l } : {}) };
}

export function generateRacing(level: Level = NORMAL): RacingPuzzleData {
  // Apex deals racingRev 4 (15 Nov 2026, the Sports overhaul: three named circuits) from its own proved deal;
  // racingRev 3, 2 and 1 rounds replay on theirs (racingDealV3.server.ts, racingDealV2.server.ts, racingDeal.server.ts).
  // Checks written for racingRev 3 pin racingPreCircuits, a check-only switch read through checkOverride (as Minefield's
  // minesPreLogic): a production build never deals rev 3.
  if (checkOverride<boolean>("__DUELZ_RACING_PRE_CIRCUITS__") === true) return { type: "racing", seed: racingDealSeedV3(arcadeSeed()), racingRev: RACING_REV_3 };
  // Difficulty levels (stage 3, 16 Nov 2026): Easy, Hard and Expert deal from their own proved deals and stamp the
  // level's settings (racingLevel) for the sim; Normal deals exactly as before (no field, the same draw).
  // racingRev 5 (D6, 23 Nov 2026): racingRev 4's play, pace and clean sectors within the realistic elite's reach; the
  // same proved deal (each circuit's oracle reaches rev 4's par, past rev 5's). Checks written for rev 4 pin
  // racingPreFive; the levels before D6 (rev 4 and their own settings) d6PreLevels.
  // racingRev 6 (22 Dec 2026, the agreed gameplay decisions): the same proved deals (a seed only picks the circuit, and
  // racing-v6-check proves every circuit and level at 200); racingPreAgreed deals racingRev 5.
  // racingRev 7 (2 Jan 2027, clean exits and the race rule): the same proved deals again, each level naming its own race
  // (RACING_V7_LEVELS; racing-v7-check proves them); arcadePreDifficulty deals racingRev 6.
  const racingRev = dealPinned("racingPreFive") ? RACING_REV_4 : dealPinned("racingPreAgreed") ? RACING_REV_5 : dealPinned("arcadePreDifficulty") ? RACING_REV_6 : RACING_REV_DEALT;
  const settings = level === NORMAL ? null : gameLevelSettings<RacingLevelSettings>("racing", level);
  if (!settings) return { type: "racing", seed: racingDealSeedV4(arcadeSeed()), racingRev };
  if (dealPinned("d6PreLevels") || racingRev === RACING_REV_4) return racingLevelDealBeforeD6(level as "easy" | "hard" | "expert");
  const deal = level === "easy" ? racingDealSeedV5Easy : level === "hard" ? racingDealSeedV5Hard : racingDealSeedV5Expert;
  if (racingRev === RACING_REV_DEALT) return { type: "racing", seed: deal(arcadeSeed()), racingRev, racingLevel: racingV7Level(settings, level as "easy" | "hard" | "expert") };
  if (racingRev === RACING_REV_6) {
    // racingRev 6 stamps the road, the gravel and the aids, with its own walls and target times (RACING_V6_TRIAL.levels).
    return { type: "racing", seed: deal(arcadeSeed()), racingRev, racingLevel: racingV6Level(settings, level as "easy" | "hard" | "expert") };
  }
  return { type: "racing", seed: deal(arcadeSeed()), racingRev, racingLevel: {
      keep: settings.keep,
      road: settings.road,
      kerb: settings.kerb,
      wall: settings.wall,
      tight: settings.tight,
      ...(settings.tightBy ? { tightBy: [...settings.tightBy] } : {}),
      aids: settings.aids,
      ...(settings.pace ? { pace: [...settings.pace] } : {}),
      ...(settings.spread ? { spread: settings.spread } : {}),
      ...(settings.cleanFull ? { cleanFull: settings.cleanFull } : {}),
    },
  };
}

/** The level deals before D6 (main 7e25a4d0): racingRev 4, its own proved deals and the settings it stamped then. */
type RacingLevelStamp = NonNullable<RacingPuzzleData["racingLevel"]>;
export const RACING_LEVELS_BEFORE_D6: Readonly<Record<"easy" | "hard" | "expert", RacingLevelStamp>> = {
  easy: { keep: 80, road: 75366, kerb: 83558, wall: 140902, tight: 0, aids: 2, pace: [1920, 2055, 1750] },
  hard: { keep: 60, road: 65536, kerb: 73728, wall: 108134, tight: 0, aids: 1, spread: 320 },
  expert: { keep: 50, road: 65536, kerb: 73728, wall: 108134, tight: 2, tightBy: [2, 2, 0], aids: 0, pace: [2175, 2352, 1964], spread: 250 },
};
function racingLevelDealBeforeD6(level: "easy" | "hard" | "expert"): RacingPuzzleData {
  const deal = level === "easy" ? racingDealSeedV4Easy : level === "hard" ? racingDealSeedV4Hard : racingDealSeedV4Expert;
  const lv = RACING_LEVELS_BEFORE_D6[level];
  const racingLevel: RacingLevelStamp = { ...lv, ...(lv.tightBy ? { tightBy: [...lv.tightBy] } : {}), ...(lv.pace ? { pace: [...lv.pace] } : {}) };
  return { type: "racing", seed: deal(arcadeSeed()), racingRev: RACING_REV_4, racingLevel };
}

/**
 * golfRev 3's five holes at a level, one per slot, drawn with `draw` (the server's CSPRNG; checks pass a seeded one):
 * five whose witnesses fit the level's Speed time together (their worst times summed, the bank's `t`), so a perfect run
 * always scores 200. A fresh draw until one fits (at least half of all draws do at every level), else each slot's
 * quickest hole, which always fits (crazy-golf-v3-check).
 */
export function pickMinigolfHoles(level: MgLevel, draw: () => number): MinigolfHoleEntry[] {
  const at = MG_LEVEL_NAMES.indexOf(level);
  const budget = MG_LEVELS[level].fullByS * 60;
  const sum = (p: readonly MinigolfHoleEntry[]) => p.reduce((a, e) => a + e.t[at]!, 0);
  let picks = MINIGOLF_HOLES_BANK.map((slot) => slot[draw() % slot.length]!);
  for (let tries = 0; tries < 64 && sum(picks) > budget; tries++) picks = MINIGOLF_HOLES_BANK.map((slot) => slot[draw() % slot.length]!);
  if (sum(picks) > budget) picks = MINIGOLF_HOLES_BANK.map((slot) => slot.reduce((a, e) => (e.t[at]! < a.t[at]! ? e : a)));
  return picks;
}

/**
 * golfRev 5's five holes at a level (the signed Sports redesign, Dec 2026), one per slot of golfRev 5's bank, drawn with
 * `draw`: five whose witnesses fit the level's Speed time together (the bank's `t` summed) and beat par (the proven best
 * route under the realistic elite's par) on at least the level's Under par count, so a perfect run always scores 200. A
 * fresh draw until one fits, else each slot's quickest hole that beats par, which always fits (crazy-golf-v5-check).
 */
export function pickMinigolfHolesV5(level: MgLevel, draw: () => number): MinigolfHoleEntryV5[] {
  const at = MG_LEVEL_NAMES.indexOf(level);
  const budget = MG_V5_FIGURES[level].fullByS * 60;
  const need = MG_V5_FIGURES[level].underFull;
  const fits = (p: readonly MinigolfHoleEntryV5[]) => p.reduce((a, e) => a + e.t[at]!, 0) <= budget && p.filter((e) => e.best[at]! < e.pars[at]!).length >= need;
  for (let tries = 0; tries < 64; tries++) {
    const picks = MINIGOLF_HOLES_BANK_V5.map((slot) => slot[draw() % slot.length]!);
    if (fits(picks)) return picks;
  }
  return MINIGOLF_HOLES_BANK_V5.map((slot) =>
    slot.reduce((a, e) => {
      const ua = a.best[at]! < a.pars[at]! ? 0 : 1;
      const ue = e.best[at]! < e.pars[at]! ? 0 : 1;
      return ue < ua || (ue === ua && e.t[at]! < a.t[at]!) ? e : a;
    }),
  );
}

/**
 * A golfRev 6 course (22 Dec 2026, docs/gameplay/games/minigolf.md): one hole from each slot of golfRev 6's bank. Any five
 * reach 200 inside the 90 s (minigolf-v6-check), so every level but Normal takes the first draw; Normal's five between them
 * hold every surface, obstacle and shortcut (the bank's `f` bits), drawn again until they do.
 */
export function pickMinigolfHolesV6(level: MgLevel, draw: () => number): MinigolfHoleEntryV6[] {
  const one = () => MINIGOLF_HOLES_BANK_V6.map((slot) => slot[draw() % slot.length]!);
  const all = (p: readonly MinigolfHoleEntryV6[]) => p.reduce((m, e) => m | e.f, 0) === MG_V6_ALL_FEATURES;
  let picks = one();
  if (level !== "normal") return picks;
  for (let tries = 0; tries < 256 && !all(picks); tries++) picks = one();
  if (all(picks)) return picks;
  // Never seen in practice: the first holes that between them hold everything, slot by slot.
  let missing = MG_V6_ALL_FEATURES;
  return MINIGOLF_HOLES_BANK_V6.map((slot) => {
    const best = slot.reduce((a, e) => (bitCount(e.f & missing) > bitCount(a.f & missing) ? e : a));
    missing &= ~best.f;
    return best;
  });
}
const bitCount = (n: number): number => {
  let c = 0;
  for (let v = n; v > 0; v >>= 1) c += v & 1;
  return c;
};

export function generateMinigolf(level: unknown = "normal"): MinigolfPuzzleData {
  if (dealPinned("minigolfPreCourse")) {
    // golfRev 2 (crazy golf, 31 Oct 2026) deals from its own proven bank; golfRev 1's bank (minigolfBank.server.ts) still replays.
    const entry = MINIGOLF_BANK_V2[arcadeSeed() % MINIGOLF_BANK_V2.length]!;
    return { type: "minigolf", seed: entry.seed, golfRev: MINIGOLF_REV, pars: [...entry.pars] };
  }
  // golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026): one hole from each slot of the proven hole bank, with its par at the
  // dealt level (a level the deal doesn't know is Normal). Stored once, so a room's players all play the same five.
  const lv: MgLevel = mgLevelOf(level);
  const at = MG_LEVEL_NAMES.indexOf(lv);
  const seed = arcadeSeed();
  // golfRev 6 (22 Dec 2026, the agreed gameplay decisions): 24 a hole and 16 for its target, its own hole bank. Checks
  // written for golfRev 5 pin minigolfPreAgreed; every earlier era deals as it did.
  if (!dealPinned("minigolfPreAgreed") && !dealPinned("minigolfPreSig") && !dealPinned("minigolfPreD6") && !dealPinned("d6PreLevels")) {
    const v6 = pickMinigolfHolesV6(lv, arcadeSeed);
    // golfRev 7 (23 Dec 2026, the club strikes the ball 0.1 s after the stroke is let go): the same holes and routes, and
    // the pars the swing moved at the windmills (minigolfParsV7.server.ts). Checks written for golfRev 6 pin minigolfPreClub.
    // golfRev 8 (2 Jan 2027, the difficulty pass): golfRev 7's holes and pars on its own points.
    if (!dealPinned("minigolfPreClub")) return { type: "minigolf", seed, golfRev: dealPinned("arcadePreDifficulty") ? MINIGOLF_REV_CLUB : MINIGOLF_REV_BUILD, holes: v6.map((e) => e.id), pars: v6.map((e) => MINIGOLF_PARS_V7[`${e.id}:${lv}`] ?? e.pars[at]!), ...(lv === "normal" ? {} : { level: lv }) };
    return { type: "minigolf", seed, golfRev: MINIGOLF_REV_AGREED, holes: v6.map((e) => e.id), pars: v6.map((e) => e.pars[at]!), ...(lv === "normal" ? {} : { level: lv }) };
  }
  // golfRev 5 (the signed Sports redesign, Dec 2026): par from a strong human-limit player's score, the landing pads and
  // shortcuts, the redundant obstacles cut; every level from golfRev 5's bank. Checks written for golfRev 4 (or 3) pin
  // minigolfPreSig; golfRev 4 and older rounds replay exactly as dealt. The eras before (minigolfPreD6, d6PreLevels) are
  // before golfRev 5 too, so they deal as they did.
  if (!dealPinned("minigolfPreSig") && !dealPinned("minigolfPreD6") && !dealPinned("d6PreLevels")) {
    const v5 = pickMinigolfHolesV5(lv, arcadeSeed);
    return {
      type: "minigolf",
      seed,
      golfRev: MINIGOLF_REV_SIG,
      holes: v5.map((e) => e.id),
      pars: v5.map((e) => e.pars[at]!),
      ...(lv === "normal" ? {} : { level: lv }),
    };
  }
  const picks = pickMinigolfHoles(lv, arcadeSeed);
  return {
    type: "minigolf",
    seed,
    // golfRev 4 (D6, 27 Nov 2026): golfRev 3's holes and play, each part on the level's own figures (MG_D6_FIGURES).
    // Checks written for golfRev 3 pin minigolfPreD6; the levels before D6, d6PreLevels.
    golfRev: dealPinned("minigolfPreD6") || (lv !== "normal" && dealPinned("d6PreLevels")) ? MINIGOLF_REV_COURSE : MINIGOLF_REV_D6,
    holes: picks.map((e) => e.id),
    pars: picks.map((e) => e.pars[at]!),
    ...(lv === "normal" ? {} : { level: lv }),
  };
}

export function generatePool(level?: string | null): PoolPuzzleData {
  // poolRev 4 (3 Nov 2026) deals from poolRev 3's proved bank, every layout re-proved at 200 on poolRev 4
  // (pool-bank.ts --rev=4, pool-check); poolRev 2 and 1 rounds replay on theirs (poolBankV2 / poolBank).
  // poolRev 5 (D6, 22 Nov 2026: Speed from the fifth pot) deals the same bank, every layout re-proved at 200 on it
  // (pool-bank.ts --rev=5). Checks written for poolRev 4 pin poolPreFifth.
  // poolRev 6 (the signed Sports redesign, Dec 2026: fouls −5, position zones, Speed cut) deals its own re-proved bank
  // (poolBankV6.server.ts, pool-bank-v6.ts: every layout's witness 200 at every level). Checks written for poolRev 5
  // pin poolPreZones (poolRev 5 from poolRev 3's bank, exactly as before).
  // poolRev 7 (19 Dec 2026: poolRev 6 with the gallery's bigger ball) deals its own re-proved bank (poolBankV7.server.ts,
  // pool-bank-v6.ts --rev=7). Checks written for poolRev 6 pin poolPreBigBall (poolRev 6 from its bank, exactly as before).
  if (dealPinned("poolPreFifth")) return { type: "pool", seed: POOL_BANK_V3[arcadeSeed() % POOL_BANK_V3.length]!, poolRev: POOL_REV_V4 };
  if (dealPinned("poolPreZones")) return { type: "pool", seed: POOL_BANK_V3[arcadeSeed() % POOL_BANK_V3.length]!, poolRev: POOL_REV_FIFTH };
  if (dealPinned("poolPreBigBall")) return { type: "pool", seed: POOL_BANK_V6[arcadeSeed() % POOL_BANK_V6.length]!, poolRev: POOL_REV_ZONES };
  // poolRev 8 (22 Dec 2026, the agreed gameplay decisions): a proved bank a level (poolBankV8.server.ts, pool-bank-v8.ts).
  // Checks written for poolRev 7 pin poolPreAgreed (poolRev 7 from its bank, exactly as before).
  if (dealPinned("poolPreAgreed")) return { type: "pool", seed: POOL_BANK_V7[arcadeSeed() % POOL_BANK_V7.length]!, poolRev: POOL_REV_BIG_BALL };
  // poolRev 9 (23 Dec 2026, the one cue action) deals the same bank: the table is poolRev 8's. Checks written for poolRev 8
  // pin poolPreCue.
  const bank = POOL_BANK_V8[level === "easy" || level === "hard" || level === "expert" ? level : "normal"];
  // poolRev 10 (2 Jan 2027, the difficulty pass) moves only the points: the same bank.
  return { type: "pool", seed: bank[arcadeSeed() % bank.length]!, poolRev: dealPinned("poolPreCue") ? POOL_REV_AGREED : dealPinned("arcadePreDifficulty") ? POOL_REV_CUE : POOL_REV };
}

export function generateCurling(level?: string | null): CurlingPuzzleData {
  // Checks written for curlRev 4 (deal-identity-check's recorded deals) ask for the deal before the redesign: the same draws from
  // curlRev 4's banks (Normal curlingBankV4, the levels curlingLevelBanks), stamped curlRev 4, exactly as main dealt them.
  if (dealPinned("curlingPreRedesign")) {
    if (level === "easy" || level === "hard" || level === "expert") {
      const bank = CURLING_LEVEL_BANKS[level];
      return { type: "curling", seed: bank[arcadeSeed() % bank.length]!, curlRev: CURLING_REV_V4 };
    }
    return { type: "curling", seed: CURLING_BANK_V4[arcadeSeed() % CURLING_BANK_V4.length]!, curlRev: CURLING_REV_V4 };
  }
  // The agreed gameplay (curlRev 6, 22 Dec 2026): seeds proved on it; the red team's turns stop the player's clock.
  if (!dealPinned("sportsPreGameplay")) {
    const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
    // Natural controls (curlRev 7, 23 Dec 2026): the same seeds, since the same throw does the same on both; checks written for
    // curlRev 6 pin sportsPreControls.
    if (dealPinned("sportsPreControls")) return { type: "curling", seed: curlingDealSeed(at, arcadeSeed()), curlRev: CURLING_REV_V6, pauseMs: CURL6_PAUSE_MS };
    // Four stones (curlRev 8, 26 Dec 2026): its own proved deal and its own clock; checks written for curlRev 7 pin arcadePreB.
    if (dealPinned("arcadePreB")) return { type: "curling", seed: curlingDealSeed(at, arcadeSeed()), curlRev: CURLING_REV_V7, pauseMs: CURL7_PAUSE_MS };
    // Aim, push, sweep (curlRev 9, 30 Dec 2026): its own proved deal, the same clock; checks written for curlRev 8 pin sportsPreFeel.
    if (dealPinned("sportsPreFeel")) return { type: "curling", seed: curling8DealSeed(at, arcadeSeed()), curlRev: CURLING_REV, pauseMs: CURL8_PAUSE_MS, timeLimitMs: CURLING8_TIME_MS };
    if (dealPinned("arcadePreDifficulty")) return { type: "curling", seed: curling9DealSeed(at, arcadeSeed()), curlRev: CURLING_REV_V9, pauseMs: CURL9_PAUSE_MS, timeLimitMs: CURLING8_TIME_MS };
    // Time to aim (curlRev 10, 2 Jan 2027, the difficulty pass): the same proved seeds, since a throw with its frost swept leaves the same sheet
    // on both (arcade-difficulty-check grades every one). Checks written for curlRev 9 pin arcadePreDifficulty.
    return { type: "curling", seed: curling9DealSeed(at, arcadeSeed()), curlRev: CURLING_REV_V10, pauseMs: CURL10_PAUSE_MS, timeLimitMs: CURLING10_TIME_MS };
  }
  // curlRev 5 (the signed Sports redesign, Dec 2026: sweep taps and the red team's throws between yours): Normal deals
  // from its own bank (curlingBankV5.server.ts), Easy, Hard and Expert from theirs (curlingLevelBanksV5.server.ts), every
  // seed proved at 200 through the server's replay at its level; the deal stamps `level` itself (generate.server.ts).
  // curlRev 4 rounds replay on curlingBankV4 / curlingLevelBanks' sheets, curlRev 3 on curlingBankV3's, and so on.
  if (level === "easy" || level === "hard" || level === "expert") {
    const bank = CURLING_LEVEL_BANKS_V5[level];
    return { type: "curling", seed: bank[arcadeSeed() % bank.length]!, curlRev: CURLING_REV_V5 };
  }
  return { type: "curling", seed: CURLING_BANK_V5[arcadeSeed() % CURLING_BANK_V5.length]!, curlRev: CURLING_REV_V5 };
}

export function generateAlleyRoll(level?: unknown): AlleyRollPuzzleData {
  // Alley Roll (1 Nov 2026): the lane is the same for every seed (the oracle's line scores 200 on any), so any seed.
  // Ringer (alleyRollRev 2, 3 Nov 2026): the seed sets the gold cup's path; the oracle times it to 200 on any seed.
  if (dealPinned("alleyRollPreComeback")) return { type: "alleyroll", seed: arcadeSeed(), alleyRollRev: ALLEYROLL_REV_DEALT };
  // Ringer's comeback (alleyRollRev 3, 18 Dec 2026; docs/arcade-standard/alleyroll.md "alleyRollRev 3"): every level deals
  // from its own proved deal (ringerDealV3.server.ts: seeds the oracle takes to 200 through the server's grade); the deal
  // stamps `level` off Normal and the sim's layout reads it.
  const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  // alleyRollRev 5 (30 Dec 2026, docs/arcade-standard/alleyroll.md "alleyRollRev 5"): every level from its own proved deal.
  // Checks written for alleyRollRev 4 pin sportsPreFeel.
  if (!dealPinned("sportsPreGameplay") && !dealPinned("sportsPreFeel")) return { type: "alleyroll", seed: alleyroll5DealSeed(at, arcadeSeed()), alleyRollRev: ALLEYROLL_REV_FEEL, ...(at === "normal" ? {} : { level: at }) };
  // alleyRollRev 4 (22 Dec 2026, docs/gameplay/games/alleyroll.md): every level from its own proved deal. Checks written
  // for alleyRollRev 3 pin sportsPreGameplay.
  if (!dealPinned("sportsPreGameplay")) return { type: "alleyroll", seed: alleyrollDealSeed(at, arcadeSeed()), alleyRollRev: ALLEYROLL_REV_SUM, ...(at === "normal" ? {} : { level: at }) };
  return { type: "alleyroll", seed: ringerDealSeedV3(at, arcadeSeed()), alleyRollRev: ALLEYROLL_REV_COMEBACK, ...(at === "normal" ? {} : { level: at }) };
}

/** Checks written for alleyRollRev 2: deal Ringer on rev 2 as rooms did before the comeback (returns the previous setting). */
export function pinAlleyRollPreComeback(on: boolean): boolean {
  return setDealPin("alleyRollPreComeback", on);
}

export function generatePuckRush(): PuckRushPuzzleData {
  // Puck Rush (puckRev 1, Dec 2026): any seed. The deal (src/lib/arcade/puckrush.ts prDeal) re-rolls each serve the
  // level's target needs until a shot beating the keeper's read is proved on it, so every seed's run reaches 200 (the
  // oracle plays those shots through the server's replay; puckrush-check). The level is stamped by the deal itself.
  // puckRev 2 (22 Dec 2026, the agreed gameplay decisions): the same, each serve proved with its own obstacles by any goal
  // (puckrush-v2-check). Checks written for puckRev 1 pin puckrushPreAgreed.
  // puckRev 3 (23 Dec 2026, the stick): the same, each serve proved by a plain strike of the stick at a hand's pace, with a
  // degree and three ticks to spare (puckrush-v3-check). Checks written for puckRev 2 pin puckrushPreStick.
  // puckRev 4 (2 Jan 2027, the signed sizes and the difficulty pass): the same, each serve proved against its own quarter's
  // gliding keeper and obstacles (arcade-difficulty-check). Checks written for puckRev 3 pin arcadePreDifficulty.
  const puckRev = dealPinned("puckrushPreAgreed") ? PUCKRUSH_REV : dealPinned("puckrushPreStick") ? PUCKRUSH_REV_AGREED : dealPinned("arcadePreDifficulty") ? PUCKRUSH_REV_STICK : PUCKRUSH_REV_DEALT;
  return { type: "puckrush", seed: arcadeSeed(), puckRev };
}
