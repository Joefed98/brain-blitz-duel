/**
 * What every game deals, as digests (B4 of docs/audit-nov-2026/architecture.md): the deal with no pins, each check
 * pin on its own, explicit puzzleScoreRev pins, and whole rooms. Each deal runs under withSeededRandom, so the same
 * tree always digests the same; scripts/deal-identity-record.ts wrote scripts/fixtures/deal-identity.json.gz on
 * main before the deal moved into one place, and scripts/deal-identity-check.ts proves today's tree matches it.
 *
 * It reaches the pins only through the old pinX functions, which still exist, so the same code runs on both trees.
 */
import { createHash } from "node:crypto";

import { buildRoomPuzzles, generatePuzzle } from "../src/lib/duel/generate.server";
import { PUZZLE_REGISTRY } from "../src/lib/duel/registry";
import { withSeededRandom } from "../src/lib/duel/random";
import { stampSignature } from "../src/lib/duel/practiceStamps";
import { stampTieRev } from "../src/lib/duel/tieBreak";
import {
  pinCardsPreShare,
  pinInkPreBig,
  pinInkPreClover,
  pinOrbitPreFuel,
  pinSwingPreAssault,
  pinSwingPreDark,
  pinSwingPreRework,
  pinSwingPreSlide,
} from "../src/lib/duel/arcade.server";
import { pinD5LegacyDeal } from "../src/lib/duel/d5Remodels";
import { pinDepth4Off } from "../src/lib/duel/depth4/deal.server";
import { pinPreTopup } from "../src/lib/duel/depthTopup";
import { pinNumberDepth } from "../src/lib/duel/numberDepth";
import { pinPreOperatorGaps } from "../src/lib/duel/operatorGaps";
import { pinPreParMoves, pinPreParStrict } from "../src/lib/duel/parMoves";
import { pinPrePartialCredit } from "../src/lib/duel/partialCredit";
import { pinPrePhoneNotes } from "../src/lib/duel/phoneNotes";
import { pinPrePuzzleNotes } from "../src/lib/duel/puzzleNotes";
import { pinDealtPuzzleScoreRev } from "../src/lib/duel/puzzleScoreRev";
import { pinPreNov7 } from "../src/lib/duel/speedPipesNov7";
import { pinPreStandard } from "../src/lib/duel/standard/stamps";
import { pinPreDepthTapRev } from "../src/lib/duel/tapLog";
import { pinPreDepth } from "../src/lib/duel/wordDepth";
import { pinPreWordNov7 } from "../src/lib/duel/wordNov7";
import type { PuzzleType } from "../src/lib/duel/types";
import { setDealPin, type DealOptions, type DealPin } from "../src/lib/duel/dealEra";

/** Each check pin, switched on and off through its own function. */
export const PIN_VARIANTS: Record<string, (on: boolean) => unknown> = {
  cardsPreShare: pinCardsPreShare,
  inkPreClover: pinInkPreClover,
  inkPreBig: pinInkPreBig,
  orbitPreFuel: pinOrbitPreFuel,
  swingPreAssault: pinSwingPreAssault,
  swingPreRework: pinSwingPreRework,
  swingPreDark: pinSwingPreDark,
  swingPreSlide: pinSwingPreSlide,
  d5LegacyDeal: pinD5LegacyDeal,
  depth4Off: pinDepth4Off,
  preTopup: pinPreTopup,
  numberDepthOff: pinNumberDepth,
  preOperatorGaps: pinPreOperatorGaps,
  preParMoves: pinPreParMoves,
  preParStrict: pinPreParStrict,
  prePartialCredit: pinPrePartialCredit,
  prePhoneNotes: pinPrePhoneNotes,
  prePuzzleNotes: pinPrePuzzleNotes,
  preNov7: pinPreNov7,
  preStandard: pinPreStandard,
  preDepthTapRev: pinPreDepthTapRev,
  preDepth: pinPreDepth,
  preWordNov7: pinPreWordNov7,
  // The pins checks most often set together (pinPreStandard with the top-up and word depth).
  "preStandard+preTopup+preDepth": (on) => {
    pinPreStandard(on);
    pinPreTopup(on);
    pinPreDepth(on);
  },
  "scoreRev1": (on) => pinDealtPuzzleScoreRev(on ? 1 : null),
  "scoreRev2": (on) => pinDealtPuzzleScoreRev(on ? 2 : null),
};

function stable(value: unknown): unknown {
  if (value instanceof Map) return { __map: [...value.entries()].map(([k, v]) => [stable(k), stable(v)]) };
  if (value instanceof Set) return { __set: [...value].map(stable) };
  if (ArrayBuffer.isView(value)) return { __typed: Array.from(value as unknown as ArrayLike<number>) };
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      // Lightbender stores how long its build took (laser.server.ts): wall-clock time, not part of the deal.
      if (k === "generationMs") continue;
      out[k] = v === undefined ? { __undef: true } : stable(v);
    }
    return out;
  }
  return value;
}

/** Key order kept: a reordered puzzle counts as a different deal. */
export function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(stable(value))).digest("hex").slice(0, 24);
}

/**
 * Era switches newer than main's recording: every deal here pins them, so each game still deals exactly as main did.
 * Changed with Joe's approval, 13 Nov 2026: Minefield's minesRev 2 (13 Nov 2026) is a deliberate deal change after
 * main's recording (its check-only minesPreLogic switch).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game review fixes' Brimful measureRev 4):
 * preGameReviewNov15.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of notesRev 1, notesFree.ts): preNotesFree.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul, logicOverhaul1.ts): preLogicOverhaul1.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul, logicOverhaul2.ts: Trail
 * depthRev 3 and Regions fillominoRev 2): preLogic2.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Number overhaul, numberOverhaul.ts):
 * preNumberOverhaul.
 * Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): preCheckoutLevels and
 * preKakuroLevels (Checkout's and Kakuro's new Normal, numberLevels.ts).
 * Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): preMeasureLevels (Brimful's new
 * Normal, measureLevels.ts; whole rooms need no entry: any pinned era deals Brimful's old Normal).
 * Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): preBalanceLevels (Counterweight's
 * new Normal, balanceLevels.ts; any pinned era deals its old Normal too).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul, patternNov15.ts): prePatternNov15.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Word overhaul, wordOverhaul.ts): preWordOverhaul.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Attention overhaul): preAttentionOverhaul.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Speed overhaul, speedOverhaul.ts): preSpeedOverhaul.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): preRetro (Tempo beatRev 12).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): orbitPreGrace (orbitRev 15),
 * flipPreGrace (Roofbound flipRev 13), skylinePreLives (High Rise skylineRev 11).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): ricoPreBig (Moon Climb ricoRev 4).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): swingPreBig (Grappler swingRev 18).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): orbitPreBig (Orbit orbitRev 16).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): bastionPreLevels (Iron Wall
 * bastionRev 4, the levels).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): bubblePreFast and inkPreHills,
 * and matchupPreIce2 (Gemstone matchupRev 13).
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Crazy Golf overhaul, golfRev 3's hole bank):
 * minigolfPreCourse.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Sports overhaul: Apex deals racingRev 4's three
 * circuits): racingPreCircuits.
 * Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): the puzzle train's pins, then the arcade train's.
 */
// sportsPreOverhaul added 15 Nov 2026 (routine consequence of the Home Run and Top Bins overhaul: their live deal moved
// to rev 5, so the recorded deals are compared on rev 4 exactly as before; homerun-innings-check and
// freekick-layered-check prove the rev-5 deals).
// Changed with Joe's approval, 22 Nov 2026 (D2): prePyramidPartial and preBallparkBullseyes, newer than the recording.
// Changed with Joe's approval, 22 Nov 2026 (D4's Topsy-Turvy gravityRev 9): preTopsyLine, newer than the recording.
// Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): preD3Speed and preD3Maze, newer than the recording.
// Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's five stamps): ricoPreMid, burstPreSmall, wavPreWide, skylinePreCount, orbitPreLost. Re-applied on main's list (with D2's two pins), 26 Nov 2026: the era count is shared.
// Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): fivehandsPre128, poolPreFifth and tiltPreThree, so
// the recorded Normal deals are compared on fiveHandsRev 3, poolRev 4 and tiltRev 12 exactly as before; d6-normal-stamps-check
// proves the new deals.
// Changed with Joe's approval, 23 Nov 2026 (D6's further Normal scoring stamps and its levels): freecellPrePar98,
// tripeaksPreEase and racingPreFive, so the recorded Normal deals are compared on freecellRev 5, tripeaksRev 3 and
// racingRev 4 exactly as before, and d6PreLevels, so a recorded room at a level deals the levels before D6
// (d6-cards-levels-check and d6-sports-levels-check prove D6's).
// Changed with Joe's approval, 19 Dec 2026 (the new-games batch: every era switch its comebacks and Sports redesigns added is newer than main's recording; each is pinned in every recorded deal, so the six games they change still deal as main did): alleyRollPreComeback, binTossPreComeback, bullseyePreComeback, swervePreComeback (#765), balltrackPreLogic, ringsPreGears, freekickPreV8, homerunPreV7 (#767), minigolfPreSig, poolPreZones, poolPreBigBall (#764) and curlingPreRedesign (curlRev 5, #764).
// Changed with Joe's approval, 19 Dec 2026 (the redesign build's orbitPreChase, tiltPreLean and bastionPreBig are newer than main's recording).
// Added 22 Dec 2026 (the Word gameplay build Joe asked for, src/lib/duel/wordPlay/): preWordPlay, newer than main's recording.
// Added at the merge, 22 Dec 2026: the eight pins of this batch their branches had left out, and joulzPreDec22 (last nine below).
// Added 24 Dec 2026 with Joe's approval of PR 813's missing pins (it counted 27; there are 29): strategyPreVisual to preKiller, all on main before.
// Added 26 Dec 2026 ("Game changes, Puzzles A", five puzzles' next stamps, src/lib/duel/puzzlesA.ts): prePuzzlesA, newer than main's recording.
// Added 26 Dec 2026 (the next gameplay batch, Arcade A): flipPrePairs, swervePreAuto, stormPreThree, reactorPreBet, crossPreTimetable and breakerPreLaunch, newer than main's recording.
// Added 1 Jan 2027 (the reworked Rainbow Bridge, inkRev 22): inkPrePluck, newer than main's recording.
// Added 31 Dec 2026 (Swerve, the space race, swerveRev 6): swervePreRace, newer than main's recording.
// Added 31 Dec 2026 (Hover hoverRev 17, the race Joe agreed): hoverPreSkim, newer than main's recording.
// Added 31 Dec 2026 (Downhill's race): downhillPreRace, newer than main's recording.
// Added 31 Dec 2026 (Meteor back to its original, the rush, snakeRev 19): snakePreRush, newer than main's recording.
// Added 1 Jan 2027 (divideRev 3): dividePreCage, newer than main's recording.
// Added 1 Jan 2027 (Circuit Duel's circuitRev 3): circuitPreSplit, newer than main's recording.
// Added 1 Jan 2027 (Charge & Bank, the beat and the catch, bankRev 4): chargebankPreCatch, newer than main's recording.
// Added 1 Jan 2027 (Flail's thrown ball, flailRev 3): flailPreThrow, newer than main's recording.
// Added 1 Jan 2027 (Roofbound, the lava sprint, flipRev 19): flipPreRace, newer than main's recording.
// Added 2 Jan 2027 (Slipstream's dives, slipstreamRev 3): slipstreamPreDive, newer than main's recording.
// Added 2 Jan 2027 (Hover's levels made real, hoverRev 18): hoverPreLevels, newer than main's recording.
// Added 2 Jan 2027 (Vertigo's levels made real, vertigoRev 5): vertigoPreLevels, newer than main's recording.
// Added 2 Jan 2027 (the arcade difficulty pass): arcadePreDifficulty, newer than main's recording.
// Added 2 Jan 2027 (Downhill's levels made real, downhillRev 6): downhillPreLevels, newer than main's recording.
// Added 2 Jan 2027 (Swerve's levels made real, swerveRev 8): swervePreLevels, newer than main's recording.
// Added 1 Jan 2027: skylinePreThrow (High Rise skylineRev 16, the thrown floor).
export const POST_RECORDING_PINS: readonly DealPin[] = ["swervePreLevels", "arcadePreDifficulty", "downhillPreLevels", "hoverPreLevels", "vertigoPreLevels", "preLevelPace", "preLevelPace2", "flipPreRace", "minesPreLogic", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "preNumberOverhaul", "preCheckoutLevels", "preKakuroLevels", "preMeasureLevels", "preBalanceLevels", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "orbitPreGrace", "flipPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "matchupPreIce2", "minigolfPreCourse", "sportsPreOverhaul", "racingPreCircuits", "prePyramidPartial", "preBallparkBullseyes", "preTopsyLine", "preD3Speed", "preD3Maze", "preWordStar", "ricoPreMid", "burstPreSmall", "wavPreWide", "skylinePreCount", "orbitPreLost", "swingPreLadder", "bastionPreLadder", "beatPreLanes", "blockfallPreLevels", "hoverPreFit", "snakePreLadder", "rallyPreLadder", "breakerPreLadder", "pinballPreLadder", "flipPreLadder", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "d6PreLevels", "pyramidPreSpeed22", "matchupPreD6", "balltrackPreD6", "inkPreD6", "minigolfPreD6", "breakerPreOvercharge", "matchupPreOvercharge", "skylinePreOvercharge", "snakePreOvercharge", "blockfallPreOvercharge", "hoverPreOvercharge", "burstPreOvercharge", "wavPreOvercharge", "pinballPreOvercharge", "rallyPreOvercharge", "beatPreOvercharge", "crossPreOvercharge", "ricoPreOvercharge", "bastionPreOvercharge", "orbitPreOvercharge", "bubblePreOvercharge", "balltrackPreOvercharge", "mahjongPreOvercharge", "tripeaksPreOvercharge", "pyramidPreOvercharge", "clayPreOvercharge", "whackPreOvercharge", "rallyPreRedesign", "beatPreRedesign", "orbitPreChase", "tiltPreLean", "bastionPreBig", "alleyRollPreComeback", "binTossPreComeback", "bullseyePreComeback", "swervePreComeback", "balltrackPreLogic", "ringsPreGears", "freekickPreV8", "homerunPreV7", "minigolfPreSig", "poolPreZones", "poolPreBigBall", "curlingPreRedesign", "preAttentionPlay", "preNumberDec22", "preWordPlay", "speedPreAgreed", "prePatternDec22", "queensPreAgreed", "roundtripPreAgreed", "codebreakerPreAgreed", "towerPreAgreed", "fillominoPreAgreed", "fencesPreAgreed", "tubesPreAgreed", "floodPreAgreed", "balltrackPreAgreed", "rummyPrePar", "fivehandsPreDraft", "freecellPreCosts", "tripeaksPrePark", "mahjongPreBridges", "matchupPreRefill", "bubblePreRoots", "inkPreFlex", "tiltPrePlates", "outpostPreCrossing", "goldrushPreDepot", "touchdownPreOneTank", "blockfallPreCascade", "breakerPreCharge", "hoverPreRace", "sportsPreGameplay", "puckrushPreAgreed", "racingPreAgreed", "slipstreamPreAgreed", "swervePreLance", "vertigoPreRace", "shiftPreHeist", "skylinePrePairs", "bastionPreValley", "ricoPreRace", "flipPreCave", "orbitPreRace", "swingPreRace", "preLogicDec22", "burstPreFusion", "pinballPreCalls", "beatPreSong", "crossPreCargo", "homerunPreV8", "minigolfPreAgreed", "poolPreAgreed", "joulzPreDec22", "snakePreLoops", "rallyPreAttack", "wavPreFleet", "pinballPreTall", "goldrushPreDeep", "vertigoPreDrag", "pinballPrePlunger", "puckrushPreStick", "homerunPreSwipe", "minigolfPreClub", "poolPreCue", "sportsPreControls", "swingPreHero", "ricoPreHero", "clayPreBody", "strategyPreVisual", "strategyPreRedesign", "burstPreRedesign", "burstPreDirectional", "wavPreRedesign", "crossPreFast", "crossPreRedesign", "freecellPreTable", "tripeaksPreTable", "tripeaksPreStock", "mahjongPreTurtle", "preAttentionRedesign", "swingPreLight", "ricoPreVines", "ricoPreGestures", "skylinePreGold", "flipPreCorridor", "hoverPreZoom", "breakerPreSmooth", "blockfallPreChain", "prePatternDec14", "preNumberRedesign", "speedPreRedesign", "preWordRedesign", "preRegionsGiven", "preTowerScatter", "floodPreWide", "preLogicDeadline", "preKiller", "orbitPreCraft", "roomPreJoulzFinal", "prePuzzlesA", "prePuzzlesB", "flipPrePairs", "swervePreAuto", "stormPreThree", "reactorPreBet", "crossPreTimetable", "breakerPreLaunch", "arcadePreB", "actionPreFeel", "sportsPreFeel", "newGamesPrePolish", "swervePreRace", "vertigoPreRoll", "hoverPreSkim", "downhillPreRace", "snakePreRush", "dividePreCage", "circuitPreSplit", "chargebankPreCatch", "inkPrePluck", "senderPreVolley", "flailPreThrow", "slipstreamPreDive", "skylinePreThrow", "swingPreForest", "outpostPreValleys", "bubblePreShots", "swervePreSight", "roomPreJan2Games", "roomPreDraft"]; // "senderPreVolley" appended, 1 Jan 2027 (Return to Sender senderRev 3 is newer than the recording); Changed 22 Dec 2026 (routine consequence of matchupRev 16) (matchupPreRefill, appended); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build is newer than the recording); Changed 22 Dec 2026 (listed for Joe in the PR; the agreed gameplay decisions, puckRev 2) (puckrushPreAgreed, appended); Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (the two, appended); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) (the five, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps) (the four, appended); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps) (the five, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13) (skylinePreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15) (matchupPreOvercharge, appended); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14) (breakerPreOvercharge, appended); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: D5's fifteen pins after main's list) D6's twelve (fivehandsPre128, poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase, racingPreFive, d6PreLevels, pyramidPreSpeed22, matchupPreD6, balltrackPreD6, inkPreD6, minigolfPreD6; Changed with Joe's approval, 23 and 27 Nov 2026) re-applied on top of D5's at D6's merge of main after #485, 27 Nov 2026.
// Added 2 Jan 2027 (Grappler, the race through the forest, swingRev 24): swingPreForest, newer than main's recording.
// Added 2 Jan 2027 (Grappler, the race through the forest, swingRev 24): swingPreForest, newer than main's recording.
// Added 2 Jan 2027 (Outpost's forked valleys, outpostRev 3): outpostPreValleys, newer than main's recording.
// Added 2 Jan 2027 (Swerve's race made readable and tuned again, swerveRev 7): swervePreSight, newer than main's recording.
// Added 2 Jan 2027 (rooms deal Hit Me, Past Lives, Return to Sender and Flail): roomPreJan2Games, newer than main's recording.
// Added 2 Jan 2027 (bans and picks in rooms): roomPreDraft, newer than main's recording.

/** Runs `fn` with every POST_RECORDING_PINS era pinned, restoring each after. */
export function withPostRecordingPins<T>(fn: () => T, pins: readonly DealPin[] = POST_RECORDING_PINS): T {
  const was = pins.map((pin) => setDealPin(pin, true));
  try {
    return fn();
  } finally {
    pins.forEach((pin, i) => setDealPin(pin, was[i]!));
  }
}

export function dealDigest(type: PuzzleType, seed: number, banked: boolean, options?: DealOptions): string {
  const opts: DealOptions | undefined = options ? { ...options, pins: [...(options.pins ?? []), ...POST_RECORDING_PINS] } : undefined;
  const run = () => {
    try {
      return digest(
        withSeededRandom(seed, () =>
          generatePuzzle(type, banked ? { unblockRow: null, bankSeed: (seed * 7919 + 13) >>> 0 } : { unblockRow: null }, opts),
        ),
      );
    } catch (error) {
      return `ERR ${String((error as Error)?.message ?? error).split("\n")[0]}`;
    }
  };
  return opts ? run() : withPostRecordingPins(run);
}

export const TYPES = Object.keys(PUZZLE_REGISTRY).sort() as PuzzleType[];

export interface DealIdentity {
  /** `${variant}|${type}|${seed}|${banked ? "b" : "l"}` → digest. */
  deals: Record<string, string>;
  rooms: Record<string, string>;
}

/** One variant's deals: every game on each seed, banked (a room or practice seed) and live (no bank seed). */
export function variantDigests(name: string, pin: ((on: boolean) => unknown) | null, seeds: readonly number[], deals: Record<string, string>, types: readonly PuzzleType[] = TYPES): void {
  pin?.(true);
  try {
    for (const type of types) {
      for (const seed of seeds) {
        deals[`${name}|${type}|${seed}|b`] = dealDigest(type, seed, true);
        deals[`${name}|${type}|${seed}|l`] = dealDigest(type, seed, false);
      }
    }
  } finally {
    pin?.(false);
  }
}

/**
 * Whole rooms (buildRoomPuzzles). A room deals its rounds under one seeded stream, and some builds take a varying
 * number of draws (on main as well), so the later rounds' contents are not repeatable; what is recorded is repeatable:
 * the round order, each dealt puzzle's keys and version stamps, and each round re-dealt with the room's own context
 * (its seed as the bank seed, the tie-break stamp) on a stream of its own.
 */
export function roomDigests(seeds: readonly number[]): Record<string, string> {
  // Whole rooms pin only the switches newer than the recording that reach a room's puzzle deals (Minefield's is an
  // arcade deal, unpinned here as before).
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul): preLogicOverhaul1 too.
  // Changed with Joe's approval, 16 Nov 2026 (routine: puzzle train combine): preLogic2 and prePatternNov15 too.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Word overhaul): preWordOverhaul too.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Attention overhaul): preAttentionOverhaul.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): preRetro, Tempo's room deal.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action
  // overhaul): the new arcade stamps that reach a room's deals, orbitPreGrace and skylinePreLives, beside flipPreGrace;
  // ricoPreBig (Moon Climb ricoRev 4) and swingPreBig (Grappler swingRev 18), the same approval; orbitPreBig (Orbit
  // orbitRev 16), the same approval; bastionPreLevels (Iron Wall bastionRev 4), the same approval.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy
  // overhaul): Coral Pop's bubbleRev 12 and Rainbow Bridge's inkRev 15 stamp the room's puzzles, so their pins join.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Crazy
  // Golf overhaul): rooms deal Crazy Golf's hole bank, so minigolfPreCourse is pinned for the rooms too.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Home Run and Top Bins overhaul, stage 1
  // approved at 72b7b38f): sportsPreOverhaul reaches a room's Home Run and Top Bins deals, so rooms pin it too and
  // compare on rev 4 exactly as recorded; homerun-innings-check and freekick-layered-check prove the new deals.
  // Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): both trains' room pins, the puzzle train's first.
  // Changed with Joe's approval, 22 Nov 2026 (D3): preD3Speed and preD3Maze reach a room's Speed and Labyrinth deals.
  // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps reach a room's deals): fivehandsPre128,
  // poolPreFifth, tiltPreThree, freecellPrePar98, tripeaksPreEase and racingPreFive, so rooms compare on the stamps recorded.
  return withPostRecordingPins(() => roomDigestsNow(seeds), ["arcadePreDifficulty", "preLevelPace", "preLevelPace2", "preGameReviewNov15", "preNotesFree", "preLogicOverhaul1", "preLogic2", "prePatternNov15", "preWordOverhaul", "preAttentionOverhaul", "preSpeedOverhaul", "preRetro", "flipPreGrace", "orbitPreGrace", "skylinePreLives", "ricoPreBig", "swingPreBig", "orbitPreBig", "bastionPreLevels", "bubblePreFast", "inkPreHills", "minigolfPreCourse", "sportsPreOverhaul", "preD3Speed", "preD3Maze", "preWordStar", "fivehandsPre128", "poolPreFifth", "tiltPreThree", "freecellPrePar98", "tripeaksPreEase", "racingPreFive", "mahjongPreOvercharge", "preAttentionPlay", "actionPreFeel", "sportsPreFeel", "downhillPreRace", "inkPrePluck", "slipstreamPreDive", "skylinePreThrow", "outpostPreValleys", "roomPreJan2Games"]); // "downhillPreRace" appended, 31 Dec 2026 (Downhill's race: room 11 deals Downhill); // "preAttentionPlay" appended, 22 Dec 2026 (the Attention gameplay build); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps) (mahjongPreOvercharge appended: room 19 deals Mahjong); Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
}

function roomDigestsNow(seeds: readonly number[]): Record<string, string> {
  const rooms: Record<string, string> = {};
  for (const seed of seeds) {
    try {
      const room = withSeededRandom(seed, () => buildRoomPuzzles({ seed, unblockRow: null }));
      const shapes = room.puzzles.map((p) => {
        const loose = p as unknown as Record<string, unknown>;
        return [Object.keys(loose).filter((k) => k !== "generationMs").sort(), stampSignature(loose)];
      });
      const rounds = room.roundOrder.map((type, i) =>
        digest(withSeededRandom(seed * 31 + i, () => stampTieRev(generatePuzzle(type, { unblockRow: null, bankSeed: seed })))),
      );
      rooms[String(seed)] = digest({ order: room.roundOrder, shapes, rounds });
    } catch (error) {
      rooms[String(seed)] = `ERR ${String((error as Error)?.message ?? error).split("\n")[0]}`;
    }
  }
  return rooms;
}

export function dealIdentity(opts: { liveSeeds: number[]; pinSeeds: number[]; roomSeeds: number[]; log?: (s: string) => void }): DealIdentity {
  const deals: Record<string, string> = {};
  const variants: [string, ((on: boolean) => unknown) | null][] = [["live", null], ...Object.entries(PIN_VARIANTS)];
  for (const [name, pin] of variants) {
    const started = Date.now();
    variantDigests(name, pin, pin ? opts.pinSeeds : opts.liveSeeds, deals);
    opts.log?.(`${name}: ${Date.now() - started} ms`);
  }
  return { deals, rooms: roomDigests(opts.roomSeeds) };
}

export const FIXTURE = "scripts/fixtures/deal-identity.json.gz";
export const SEEDS = {
  liveSeeds: [1, 2, 3, 101, 20261017, 987654321],
  pinSeeds: [7, 20261109],
  roomSeeds: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
};
