import { levelPaceLive } from "./levelPace";
import { withPaceHelp } from "./levelPaceText";
import { FR_RUN } from "@/lib/arcade/flipRace";
import { FR_LEVELS } from "@/lib/arcade/flipRaceLevels";
import { speedPreRedesignPinned } from "./speedRedesign";
import { puzzlesALive, puzzlesANumbersLive } from "./puzzlesA";
import { speedPreAgreedPinned } from "./speedGameplay";
import { sprintHelp } from "./standard/sprintRules";
import { stdHelp } from "@/lib/arcade/arcadeStandard";
import { BLOCKFALL7_LEVELS } from "@/lib/arcade/retroLevels";
import { FREEKICK_V6_STD_SPEC } from "@/lib/arcade/freekick";
import { HOMERUN_STD_SPEC_V5, HOMERUN_STD_SPEC_V7, HOMERUN_STD_SPEC_V8 } from "@/lib/arcade/homerun";
import { MINIGOLF_STD_SPEC_V5, MINIGOLF_STD_SPEC_V8 } from "@/lib/arcade/minigolf";
import { poolStdSpecFor } from "@/lib/arcade/pool";
import { PR_STD_SPEC, PR_STD_SPEC_V2 } from "@/lib/arcade/puckrush";
import { SVR_FLY, SVR_RUN_TICKS } from "@/lib/arcade/swerveRace";
import { GR_MOVE, GR_RUN_TICKS } from "@/lib/arcade/grapplerRace";
import { clayQuickWindowText } from "./speedOverhaul";
import { bonkComboText, bonkHitsText, clayQuickHitsText } from "./d3Normal";
import { openBandsLine } from "./puzzleBandsText";
import { killerSudokuHelp, logicStandardHelp } from "./standard/logicText";
import { BALLTRACK_LOGIC_GOAL, BALLTRACK_LOGIC_HOW, ballTrackLogicHelp } from "./standard/ballTrackText";
import { RINGS_GEAR_GOAL, ringsGearHelp, ringsGearHow } from "./standard/ringsGearText";
import { preKillerPinned } from "./killerSudoku";
import { gridStandardHelp } from "./standard/gridText";
import { codebreakerInstructions } from "./codebreakerText";
import { blueprintInstructions } from "./blueprintText";
import { untangleInstructions } from "./untangleText";
import { FLOOD_STANDARD_SPARE_MOVES } from "./standard/logicRules";
import { flowCutsDealt, flowSquaresDealt } from "./flow";
import { floodWideDealt } from "./floodWide";
import { wordSearchBonusHelp } from "./wordSearchText";
import { letterWheelJarHelp } from "./letterWheelText";
import { FORAGE_LIT_BONUS, FORAGE_WORDS_MAX, preWordRedesignPinned } from "./wordRedesign";
import { CODEWORD_STRETCH, TILEGRID_STRETCH_TOPUP, stretchHelp, strikeoutDepthHelp } from "./depth/stretchShapes";
import { parBonusHelp } from "./parBonusText";
import { SLIDE_PAR_BONUS_TOPUP } from "./wordSlide";
import { SW6_SPARE_SWAPS, SWAP_PAR_BONUS_TOPUP } from "./swapword";
import { CODEWORD_OVERHAUL_HELP, LOOKOUT_OVERHAUL_HELP, STD_ROUNDABOUT, STD_STRIKEOUT, WORD_NOV7_HELP, WORD_STANDARD_HELP } from "./standard/word";
import { wordOverhaulDealt } from "./wordOverhaul";
import { wordNov7Dealt } from "./wordNov7";
import { preStandardPinned } from "./standard/stamps";
import { MINES_BLAST_COST, MINES_HIT_COST } from "@/lib/arcade/minesweeper";
import { MAHJONG_SHUFFLE_COST } from "@/lib/arcade/mahjong";
import { puzzleNotesDealt } from "./puzzleNotes";
import { PAR_MOVES_MAZE_HELP, STANDARD_ATTENTION_HELP } from "./standard/attentionTexts";
import { parMovesDealt, parStrictDealt } from "./parMoves";
import { preAttentionOverhaulPinned } from "./attentionOverhaul";
import { ATTENTION_LEVEL_HELP_D3 } from "./attentionLevels";
import { cupsInstructions } from "./cupsText";
import { attentionPlayDealt } from "./attentionPlay/pin";
import { bombPlayHelp } from "./attentionPlay/bombDefusal";
import { commonGroundPlayHelp } from "./attentionPlay/commonGround";
import { cupsPlayHelp } from "./attentionPlay/threeCups";
import { spotPlayHelp } from "./attentionPlay/doubleTake";
import { mazePlayHelp } from "./attentionPlay/labyrinth";
import { pairPlayHelp } from "./attentionPlay/matchmaker";

/** The Attention gameplay build's help ends "Total {max}."; the round's own maximum is filled in below. */
const TOTAL_MARK = "{max}" as unknown as number;

/** The Attention overhaul's help (15 Nov 2026, attentionOverhaul.ts) while its stamps are dealt. */
const attentionOverhaulDealt = () => !preAttentionOverhaulPinned();
import { operatorGapsDealt } from "./operatorGaps";
import { preNumberOverhaulPinned } from "./numberOverhaul";
import { numberDec22Dealt } from "./numberGameplay";
import { preNumberRedesignPinned } from "./numberRedesign";
import { prePatternNov15Pinned } from "./patternNov15";
import { prePatternDec14Pinned } from "./patternDec14";
import { PATTERN_DEC22_HELP } from "./standard/patternDec22Text";
import { PIPES_B_HELP, PIPES_B_HOW, pipesPushBLive, PUSH_B_HELP, PUSH_B_HOW } from "./puzzlesB/pipesPushText";
import { PARTIAL_PATTERN_HELP, PATTERN_STD_HELP, PUSH_DEC14_HELP, flowRev3Help, laserRev4Help, parMovesPatternHelp, pipesPatternHelp } from "./standard/patternText";
import { partialCreditDealt } from "./partialCredit";
import { logicOverhaul1Dealt } from "./logicOverhaul1";
import { preRegionsGivenPinned } from "./regionsSizes";
import { blockPatternHelp } from "./standard/patternText"; // tessellate (Pattern overhaul)
import { BALANCE_SHARED_SPARE_HANGS } from "./balanceShared";
import { standardNumberHelp } from "./standard/numberText";
import {
  scoreWordHunt,
  WORDHUNT_FREE_MISSES,
  WORDHUNT_FREE_MISSES_PER_WORD,
  WORDHUNT_MISS_COST_PCT,
  WORDHUNT_REV_TARGET,
  WORDSMITH_V3_CAP,
  WORDSMITH_REV_TOPUP,
  WORDSMITH_V3_PANGRAM_BONUS,
  wordsmithV3Words,
} from "./scoring";
import { withPuzzleScoreRev } from "./puzzleScoreRev";
import { WORDHUNT_DEPTH_BASE_MAX, WORDHUNT_DEPTH_BONUS_MAX, WORDHUNT_V4_BASE_CURVE, WORDHUNT_V4_BONUS_CURVE } from "./wordHunt";
import { bangOnDepthHelp, flashDepthHelp } from "./depth/speedTexts";
import { BAND_GOOD_POINTS, bandMapTotal, bandOpen, bandPoints, bandTop, bandUnitsFor } from "@/lib/arcade/scoreBands";
import { WHACK_BANDS_MAP, WHACK_COMBO_POINTS, WHACK_DIAMOND_POINTS, WHACK_DIAMONDS, WHACK_QUICK_ZERO_TICKS, WHACK_AGREED } from "@/lib/arcade/whack";
import { CLAY_AGREED, CLAY_RELOAD_TICKS, CLAY_DOUBLE_POINTS, CLAY_DOUBLES, CLAY_QUICK_HIT_MAP, CLAY_QUICK_POINTS, CLAY_STREAK_POINTS } from "@/lib/arcade/clayShoot";
import { WORDFALL_BANDS_MAP } from "@/lib/arcade/wordfall";

/** Nucleus wordsmithRev 3's help numbers: the word points that first reach each score, then the curve's top. */
function wordsmithV3Line(): string {
  const words = (x: number) => wordsmithV3Words(x, WORDSMITH_REV_TOPUP);
  const first = (p: number) => RANGE_0_200.find((x) => words(x) >= p) ?? null;
  const parts = [70, 100, 130, 150, 165].map((p) => {
    const x = first(p);
    return x === null ? null : `${x} points ≈ ${words(x)}`;
  }).filter(Boolean);
  return `${parts.join(", ")}, up to ${WORDSMITH_V3_CAP} at ${first(WORDSMITH_V3_CAP)} points`;
}
const RANGE_0_200 = Array.from({ length: 201 }, (_, i) => i);

/** Search range for the open games' help numbers (word points rising). */
const RANGE_0_80 = Array.from({ length: 81 }, (_, i) => i);
import { CLASH_QUEUE } from "@/lib/arcade/colourClash";
import { BASTION_REV_ARMOUR, VALLEY, VALLEY_V10, valleyTankCount } from "@/lib/arcade/bastionValley";
import { THROW_RULES } from "@/lib/arcade/skylineThrow";
import { JUNC_V2_BUS_POINTS, JUNC_V2_CAR_POINTS, JUNC_V2_SURVIVE_BONUS } from "@/lib/arcade/junction";
import {
  TILT_V2_FINISH_BONUS,
  TILT_V2_MAZE_POINTS,
  TILT_V2_PARTIAL_MAX,
  TILT_V2_STAR_POINTS,
  TILT_P_CLEAN_POINTS,
  TILT_P_CORE_MAX,
  TILT_P_PAR_MAX,
  TILT_P_MAZE_POINTS,
  TILT_P_PAR_POINTS,
  TILT_P_PROGRESS_POINTS,
  TILT_P_SPEED_FULL,
  TILT_P_SPEED_POINTS,
  TILT_S_MAZES,
  TILT_X_TWO_FROM,
} from "@/lib/arcade/tilt";
import { TILT_V15_STD, TILT_V16_STD } from "@/lib/arcade/tiltPlates";
import { dealPinned } from "./dealEra";
import { dealsAgreed } from "./agreed/deals";
import { codebreakerAgreedInstructions } from "./agreed/codebreaker";
import { CODEBREAKER_PROBES_INTRO_SHORT, codebreakerProbesInstructions } from "./puzzlesB/codebreaker";
import { prePuzzlesBPinned } from "./puzzlesB";
import { queensAgreedInstructions } from "./agreed/queens";
import { roundTripAgreedInstructions } from "./agreed/roundTrip";
import { ballTrackAgreedInstructions } from "./agreed/ballTrack";
import { floodAgreedInstructions } from "./agreed/flood";
import { looplineAgreedInstructions } from "./agreed/loopline";
import { potionsAgreedInstructions } from "./agreed/potions";
import { regionsAgreedInstructions } from "./agreed/regions";
import { towerAgreedInstructions } from "./agreed/tower";
import { fiveHands128Dealt, tiltThreeDealt, tripeaksEaseDealt } from "./d6Normal";
import { FH_CORE_FULL_V4 } from "@/lib/arcade/cards/fiveHands";
import { BUB_V17_EARN, BUB_V17_LEVELS, BUB_V17_SWING, BUB_V17_TORPEDO_HITS, BUB_V8_CHESTS } from "@/lib/arcade/bubble";
import {
  MATCHUP_V3_PAR_RAW,
  MATCHUP_V9_FEATURE_MAX,
  MATCHUP_V17_CORE_MAX,
  MATCHUP_V17_GOALS_MAX,
  MATCHUP_V17_LEVELS,
  MATCHUP_V17_REFILL_MAX,
  MATCHUP_V17_TREASURE_MAX,
  MATCHUP_V12_TREASURES,
} from "@/lib/arcade/matchup";
import { BT_STD, BT_V7_BALLS, BT_V7_BOOST_STEPS, BT_V7_FEATURE_MAX, BT_V7_LAST_LAND_MIN } from "@/lib/arcade/ballTrack";
import { stdCore, stdFeatures, stdFeaturesHelp, stdSpecMax, type StdSpec } from "@/lib/arcade/arcadeStandard";
import { scoreList } from "./scoreList";
import { COMMON_GROUND_CLEAN_MAX, COMMON_GROUND_CLEAN_PER, COMMON_GROUND_LEVEL_RULES, COMMON_GROUND_LOCK_MS, COMMON_GROUND_PAIRS_MAX, COMMON_GROUND_UNFINISHED_MAX } from "./commonGround";
import { ROUND_TRIP_FULL_BY_MS, ROUND_TRIP_LENGTH_MAX, ROUND_TRIP_LEVEL_RULES, ROUND_TRIP_OPEN_MAX, ROUND_TRIP_SPEED_MAX, ROUND_TRIP_TOLL_KM, ROUND_TRIP_ZERO_OVER } from "./roundTrip";
import { TC_AGREED_ACCURACY_MAX, TC_AGREED_GOAL, TC_AGREED_MISS_COST, TC_CARDS, TC_LOCK_MS, TC_REACTION_MAX, TC_REACTION_PER_CARD, TRUE_COLOURS_LEVEL_RULES } from "./trueColours";
import { STANDARD_FINISH, STANDARD_UNFINISHED_CAP } from "./standard/shape";
import { towerScatterDealt } from "./towerScatter";

/** A standard game's help list from its spec: each part's label and maximum, in plain words (text pass, 4 Nov 2026). */
function listFromSpec(spec: StdSpec, hows: Record<string, string>, penalties: string[] = []): string {
  return scoreList(spec.parts.map((p) => ({ label: p.label, how: hows[p.key] ?? "", max: p.max })), { penalties, total: stdSpecMax(spec) });
}
import { HK_CHAIN_TICKS, HK_GO_TICKS, HK_HOLD, HK_RACE_TICKS, HOVER_SKIM_LEVELS_V18 } from "@/lib/arcade/hoverSkim";
import { INK_FLEX } from "@/lib/arcade/inkFlex";
import { INK_PLUCK_LEVELS, INK_PLUCK_RUN_S } from "@/lib/arcade/inkPluck";
import { INK_ANCHOR_LEVELS, INK_ANCHOR_LEVELS_N, INK_ANCHOR_RUN_S, INK_V20_STD } from "@/lib/arcade/inkAnchors";
import { METEOR_RUSH_LEVELS, RUSH_HOLD_TICKS, RUSH_SKIM_OLD, RUSH_SKIM_SQUARES, RUSH_WORTH_MAX, RUSH_WORTH_MIN } from "@/lib/arcade/meteorRushTuning";
import { BEAT_V9_CAPS, BEAT_V9_SKILL_PAY } from "@/lib/arcade/beat";
import {
  SLICE_V9_BAND_CURVE,
  SLICE_V9_BONUS_CAP,
  SLICE_V9_DODGE_POINTS,
  SLICE_V9_GOLD_POINTS,
  SLICE_V9_TICKET_POINTS,
  SLICE_V9_VALUE,
  SLICE_V9_GOLDS,
  SLICE_V9_MAX,
  SLICE_V12_COMBO_FULL,
  SLICE_V11_CHILLI,
  SLICE_V11_CLOSE,
  SLICE_V11_COMBO_CAP,
  SLICE_V11_COMBO_FOODS,
  SLICE_V11_COMBO_POINTS,
  SLICE_V11_CORE,
  SLICE_V11_DODGE_CAP,
  SLICE_V11_DODGE_POINTS,
  SLICE_V11_GOLD_CAP,
  SLICE_V11_TICKET_BREADS,
  SLICE_V11_TICKET_CAP,
} from "@/lib/arcade/slice";
import { BINTOSS_FAR_THROWS, BINTOSS_V9_FAR, BINTOSS_V9_FAR_MAX, BINTOSS_V9_HOOP, BINTOSS_FAR_CAP, BINTOSS_FAR_POINTS, BINTOSS_V7_BAND_CURVE } from "@/lib/arcade/binToss";
import { PIN_BUILD_KEPT, PIN_BUILD_LEVELS, PIN_BUILD_TUNING } from "@/lib/arcade/pinballCallTuning";
import {
  BULLSEYE_INNER_BULL_POINTS,
  BULLSEYE_RING_VALUES,
  BULLSEYE_V8_DEAD_CAP,
  BULLSEYE_V8_DEAD_PTS,
  BULLSEYE_V8_STREAK_CAP,
  BULLSEYE_V8_STREAK_STEP,
  BULLSEYE_V9_DEAD_CAP,
} from "@/lib/arcade/bullseye";
import { RALLY_BUILD_PTS } from "@/lib/arcade/rallyAttack";
import { RALLY_ATTACK_TUNING, RALLY_BUILD_LEVELS } from "@/lib/arcade/rallyAttackTuning";

import { BURST_FUSION_STD, BURST_STEPS_STD, FUSION_BOSS_RINGS } from "@/lib/arcade/burstFusion";
import { FUSION19_LEVELS, FUSION_LEVELS } from "@/lib/arcade/burstFusionTuning";
import { liveBandHelp, liveStdHelp } from "@/lib/arcade/liveBands";
import { SLIPSTREAM_V3_STD_SPEC } from "@/lib/arcade/slipstream";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { BREAKER18_LEVELS } from "@/lib/arcade/retroLevels";
import { LEVELS } from "@/lib/levels/levels";
import { VOLLEY_LEVELS } from "@/lib/arcade/senderVolleyLevels";
import { CROSS_TIMETABLE_STD } from "@/lib/arcade/crossCargo";
import { CROSS_CARGO_LEVELS, CROSS_TIMETABLE_LEVELS } from "@/lib/arcade/crossCargoTuning";
import { FLEET20_STD, FLEET_STD } from "@/lib/arcade/wavefrontFleet";
import { FLEET_LEVELS, FLEET20_LEVELS, FLEET_TUNING } from "@/lib/arcade/wavefrontFleetTuning";
import {
  BRK_V10_GOLD_HITS,
  BRK_RUN_SECONDS,
  BRK16_AUTO_TICKS,
  BRK16_LASER_BRICKS,
  BRK16_MAX_BALLS,
  BRK17_PIERCE,
} from "@/lib/arcade/breaker";
import {
  FLIP_V8_COMBO_CAP,
  FLIP_V8_CP_POINTS,
  FLIP_V8_FEATURE_CAP,
  FLIP_V9_SKILL_PAY,
  FLIP_V8_SWEETS,
  FLIP_V8_SWEET_POINTS,
  FLIP_V8_TRAILS,
  FLIP_V8_TRAIL_POINTS,
  FLIP_V8_ZONE_POINTS,
  FLIP_V14_LEVEL_RULES,
} from "@/lib/arcade/flip";
import { bandCurve, type BandCurve } from "@/lib/arcade/scoreBands";
import { SNIP_X_FEATURE_MAX, SNIP_X_FEED_UNITS, SNIP_X_GOLD_RAW, SNIP_X_LEVELS, SNIP_X_PAR_MARGIN, SNIP_X_PAR_RAW, SNIP_X_PERFECT_RAW, SNIP_X_QUICK_RAW, SNIP_X_RAW_TOP, SNIP_X_SKILL_PAY, SNIP_X_STAR2_RAW, SNIP_X_STAR_UNITS } from "@/lib/arcade/snip";
import { fillMax, liveRecord } from "./roundMax";
import { withLogicDec22Help } from "./logicDec22/text";
import { snapScoreHelp } from "./standard/snapRules";
import { blowScoreHelp } from "./standard/blowFirstRules";
import { prePatternDec22Pinned } from "./patternDec22";
import { trioScoreHelp } from "./standard/trioRules";
import { thiefScoreHelp } from "./standard/wordThiefRules";
import { SWAPWORD_PLAY_INSTRUCTIONS } from "./wordPlay/swapword";
import { THIEF_PLAY_INSTRUCTIONS } from "./wordPlay/thief";
import { NUCLEUS_PLAY_INSTRUCTIONS } from "./wordPlay/nucleus";
import { FORAGE_PLAY_INSTRUCTIONS } from "./wordPlay/forage";
import { INTERLOCK_PLAY_INSTRUCTIONS } from "./wordPlay/interlock";
import { STRIKEOUT_PLAY_INSTRUCTIONS } from "./wordPlay/strikeout";
import { LOOKOUT_PLAY_INSTRUCTIONS } from "./wordPlay/lookout";
import { LOOKOUT_CLUES_INSTRUCTIONS } from "./wordPlay/lookoutClues";
import { ROUNDABOUT_PLAY_INSTRUCTIONS } from "./wordPlay/roundabout";
import { SLIDER_PLAY_INSTRUCTIONS } from "./wordPlay/slider";
import { wordPlayDealt } from "./wordPlay/stamps";
import type { PuzzleType } from "./types";

/** Wavefront's lives by level, in words. */
const fleetLives = (lv: typeof FLEET_LEVELS): string =>
  lv.expert.lives === lv.normal.lives
    ? `Easy gives ${lv.easy.lives} lives, every other level ${lv.normal.lives}.`
    : `Easy gives ${lv.easy.lives} lives, Normal and Hard ${lv.normal.lives}, Expert ${lv.expert.lives}.`;

/** A skill pay curve in words (E3): "Skill points pay on a rising scale: 15 pay 6, 30 pay 35, …, and the full 50 needs 85." Repeated values are skipped. */
function skillPayLine(curve: BandCurve): string {
  const knots = curve.units.map((u, i) => [u, curve.points[i]!] as const).filter(([, p], i, all) => p > 0 && (i === 0 || all[i - 1]![1] !== p));
  const [topUnits, top] = knots[knots.length - 1]!;
  return `Skill points pay on a rising scale: ${knots.slice(0, -1).map(([u, p]) => `${u} pay ${p}`).join(", ")}, and the full ${top} needs ${topUnits}.`;
}

export interface PuzzleInstructionLine {
  action: string;
  detail: string;
  /** Shown only in the "?" help, not on the round intro (keeps the intro to three lines). */
  helpOnly?: boolean;
  /**
   * States Normal's own numbers (the Cards & Board levels, 15 Nov 2026): hidden at another level, whose own lines
   * (src/lib/levels/cardLevelText.data.ts) say it instead.
   */
  normalOnly?: boolean;
}

export interface PuzzleInstructions {
  goal: string;
  how: [PuzzleInstructionLine, PuzzleInstructionLine, ...PuzzleInstructionLine[]];
  score: string;
}

function instructionTemplates(): Record<PuzzleType, PuzzleInstructions> {
  return {
    wordsmith: wordPlayDealt("wordsmith") ? NUCLEUS_PLAY_INSTRUCTIONS : {
      goal: "Make words that use the centre letter.",
      how: [
        { action: "Tap letters,", detail: "then Enter. 4+ letters a word." },
        { action: "Use each tile once.", detail: "No plurals." },
        { action: "Shuffle", detail: "is free; the centre stays put." },
        // The Word redesign (14 Dec 2026, wordsmithRev 7): Charge.
        ...(preWordRedesignPinned()
          ? []
          : [
              { action: "Charge:", detail: "each outer letter has 3 uses, then goes dark. The centre never runs out." },
              { action: "The every-tile word", detail: "is always free, and the first one recharges every letter to 3.", helpOnly: true },
            ]),
        { action: "Every-tile word:", detail: `the word using every tile adds ${WORDSMITH_V3_PANGRAM_BONUS}. There’s always one.`, helpOnly: true },
        { action: "Tap a selected letter again", detail: "to remove it. Clear empties the word; Enter checks it.", helpOnly: true },
        { action: "No plurals", detail: "or -s verb forms (FINDS, BOXES); words like GLASS are fine.", helpOnly: true },
        { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
        ...(wordOverhaulDealt("wordsmith")
          ? [{ action: "The word counter", detail: "counts the board’s everyday words; a rarer dictionary word still scores, as a bonus word.", helpOnly: true }]
          : []),
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy counts three-letter words on a ring of 9 or 10 letters, 120 seconds; Hard only words of five letters or more on 10 or 11, 65 seconds; Expert only six letters or more on 11, 40 seconds.", helpOnly: true },
      ],
      score: scoreList([
        { label: "Words", how: "longer words score more (4 letters 1 word point, 5 letters 2, 6 letters 4, 7 letters 7, 8 letters 11, 9 or more 15, shown on the counter)", max: WORDSMITH_V3_CAP },
        { label: "Every-tile word", how: "find the word that uses every tile (there’s always one)", fixed: WORDSMITH_V3_PANGRAM_BONUS },
      ], { total: "{max}" as unknown as number }),
    },
    tilegrid: wordPlayDealt("tilegrid") ? INTERLOCK_PLAY_INSTRUCTIONS : {
      goal: "Build a mini crossword from your tiles.",
      how: [
        { action: "Tap a tile,", detail: "then a cell to place it." },
        { action: "Every run", detail: "must be a real word of 3+ letters." },
        { action: "Tap Done", detail: "to check. All tiles must connect." },
        { action: "Drag a placed tile", detail: "back to the tray, or double-tap it, to take it back. Clear empties the grid.", helpOnly: true },
        { action: "A run that is not a word", detail: "shows red while it stands. After Done, any left flash red for a moment: fix them and tap Done again.", helpOnly: true },
        { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy is ten tiles and two crossing words on a 6 by 6 board, 120 seconds; Hard nineteen tiles and four words on 8 by 8, 90 seconds; Expert twenty-three tiles on 8 by 8, words checked only on Done, 70 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? stretchHelp("tilegrid", TILEGRID_STRETCH_TOPUP) : wordNov7Dealt("tilegrid") ? WORD_NOV7_HELP.tilegrid : WORD_STANDARD_HELP.tilegrid,
    },
    balance: numberDec22Dealt() ? {
      goal: "Balance all the scales from one shared tray.",
      how: [
        { action: "Tap a weight,", detail: "then a hole on any scale. Further out counts for more." },
        { action: "Share them out:", detail: "a set that balances one scale can leave another stuck. Every weight must hang (all but one on Expert)." },
        { action: "Moving along a scale", detail: "is free. Moving to another scale, or hanging from the tray, costs a hang." },
        { action: "Tap a hung weight", detail: "to pick it up; tap it again to put it back on the tray." },
        { action: "A 2 on hole 3", detail: "equals a 3 on hole 2. Weight times distance must match on both sides.", helpOnly: true },
        { action: "Silver weights", detail: "are fixed. The teal ones are yours.", helpOnly: true },
        { action: "The two bars", detail: "show the turning force on each side. They match when a scale is level.", helpOnly: true },
        { action: "The count at the top", detail: "is hangs used and hangs allowed. Par is the number you need if you hang each weight once.", helpOnly: true },
        { action: "Hangs are limited", detail: `to the tray and ${BALANCE_SHARED_SPARE_HANGS} more. With none left you can still move weights along their own scale.`, helpOnly: true },
        { action: "The count at the top", detail: "is hangs used and hangs allowed. Par is the number you need if you hang each weight once.", helpOnly: true },
        { action: "Levels:", detail: "Easy is two short scales and four weights; Normal two pairs of scales, five weights a pair; Hard three 10-hole scales sharing seven weights; Expert three scales that hide their totals, and one weight that has to stay on the tray.", helpOnly: true },
      ],
      score: standardNumberHelp("balance"),
    } : {
      goal: "Balance each of the four scales.",
      how: [
        { action: "Tap a weight,", detail: "then a notch on the beam." },
        { action: "Further out", detail: "counts for more." },
        { action: "Tap a hung weight", detail: "to pick it up: moving it to another notch is free; tap it again to put it back." },
        { action: "A 2 on notch 3", detail: "equals a 3 on notch 2.", helpOnly: true },
        { action: "Grey weights", detail: "are fixed.", helpOnly: true },
        { action: "Hangs are limited:", detail: "the counter shows each scale's; only a weight hung from the tray counts. Out of hangs, the scale ends unbalanced and the next one starts.", helpOnly: true },
        { action: "Turning force", detail: "shows the total on each side. Equal is balanced.", helpOnly: true },
        { action: "Levels:", detail: "Easy has three short scales of six notches; Hard is four 10-notch scales with two or three weights already hung; Expert four 10-notch scales with three to six weights to hang, fewer spare hangs and only the heavier side shown.", helpOnly: true },
      ],
      score: standardNumberHelp("balance"),
    },
    wordslide: wordPlayDealt("wordslide") ? SLIDER_PLAY_INSTRUCTIONS : {
      goal: "Slide rows and columns until every row is a word.",
      how: [
        { action: "Swipe a row or column;", detail: "letters wrap round." },
        { action: "Lock a finished word", detail: "with its padlock." },
        // Joe's puzzle notes (28 Oct 2026, wordSlideRev 4): the last row's tiles swap once four words are locked.
        ...(puzzleNotesDealt()
          ? [{ action: "Four words locked?", detail: "Tap two tiles in the last row to swap them; each swap is a move." }]
          : []),
        { action: "Finish within par", detail: "moves for a bonus; Undo and Reset count." },
        wordOverhaulDealt("wordslide")
          ? { action: "Par", detail: "is the fewest moves that solve the board, shown beside your moves (gold while you are within it).", helpOnly: true }
          : { action: "Par", detail: "is the number of slides that scrambled the board, shown beside your moves (gold while you are within it).", helpOnly: true },
        ...(wordOverhaulDealt("wordslide") ? [{ action: "Reset", detail: "asks first: tap it twice.", helpOnly: true }] : []),
        { action: "Words are 5 letters.", detail: "Column swipes go around a locked row.", helpOnly: true },
        { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy is a 4 by 4 grid of four-letter words, 2 or 3 slides away; Hard a 6 by 6 grid of six-letter words, 6 or 7 slides away; Expert a 7 by 7 grid of seven-letter words, 6 slides away, with a looser move bonus; every level has 100 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? parBonusHelp("wordslide", SLIDE_PAR_BONUS_TOPUP, "moves", "the par moves") : wordNov7Dealt("wordslide") ? WORD_NOV7_HELP.wordslide : WORD_STANDARD_HELP.wordslide,
    },
    target: {
      goal: "Use the six numbers to make the target.",
      how: [
        { action: "Tap a number,", detail: "a sign, then another number." },
        { action: "Use each number", detail: "once at most." },
        { action: "Every step", detail: "must be a whole number." },
        // The Number redesign (14 Dec 2026, exactParRev 1): the par bonus in place of elegance.
        preNumberRedesignPinned()
          ? { action: "Elegance bonus:", detail: "hit the target with 5 numbers, not all 6." }
          : { action: "Par", detail: "beside the target is the fewest steps it can be made in. Match it for a bonus." },
        ...(numberDec22Dealt() ? [{ action: "Look for a factor:", detail: "make a useful number first, then multiply by it. For 686, make 98 and multiply by 7.", helpOnly: true }] : []),
        { action: "Levels:", detail: "Easy is a two-digit target that two or three numbers make; Hard is two targets in a row in 100 s, the second needing all six; Expert three targets in a row in 120 s, the last from small numbers using all six.", helpOnly: true },
        { action: "Tap the chosen sign again", detail: "to drop it. Undo takes a step back. Clear brings all six numbers back.", helpOnly: true },
        { action: "At the buzzer", detail: "the closest number you have made counts by itself.", helpOnly: true },
      ],
      score: standardNumberHelp("target"),
    },
    equation: {
      goal: "Fill the gaps so each equation is true.",
      // Operator's gaps (puzzle polish, 3 Nov 2026, operatorGaps.ts): sign gaps, number gaps, then both.
      how: operatorGapsDealt() && !preNumberOverhaulPinned()
        ? [
              // gapsRev 2 (the Number overhaul, 15 Nov 2026): a try only for a new fill; any open equation can be gone back to.
              { action: "Gold circles", detail: "take a sign; navy squares take a number from the tray." },
              { action: "Work left to right,", detail: "in the order shown. Any answer that’s true counts." },
              { action: "Four equations:", detail: "signs, then numbers, then both. Next skips; tap an equation’s number to go back." },
              { action: "Each tray number", detail: "can be used once; some are decoys. Tap an empty gap to fill it next, a filled one to empty it.", helpOnly: true },
              { action: "A true equation", detail: "holds for 1 second, then moves on; the timer keeps running.", helpOnly: true },
              { action: "The last one", detail: "uses division in a harder mix; every step must stay a whole number, never below 0. 90 seconds for all four.", helpOnly: true },
              { action: "3 tries each:", detail: "each new full fill is a try; the same fill again is free. After the third wrong one the equation locks.", helpOnly: true },
              { action: "Levels:", detail: "Easy uses 2 to 9 with one or two gaps a line and no ÷; Hard numbers to 25, more gaps a line, ÷ from line 3; Expert numbers to 30, every sign missing on every line, 2 or 3 decoys and 2 tries each. Hard runs 85 s and Expert 78 s.", helpOnly: true },
            ]
        : operatorGapsDealt()
        ? [
              { action: "Gold circles", detail: "take a sign; teal squares take a number from the tray." },
              { action: "Work left to right,", detail: "in the order shown. Any answer that’s true counts." },
              { action: "Four equations:", detail: "signs, then numbers, then both. Next skips." },
              { action: "Each tray number", detail: "can be used once; some are decoys. Tap a filled gap to empty it.", helpOnly: true },
              { action: "A true equation", detail: "holds for 1 second, then moves on; the timer keeps running.", helpOnly: true },
              { action: "The last one", detail: "uses division in a harder mix; every step must stay a whole number, never below 0. 90 seconds for all four.", helpOnly: true },
              { action: "3 tries each:", detail: "every full fill is a try. After the third wrong one the equation locks; tap Next.", helpOnly: true },
            ]
        : [
              { action: "Tap a gap", detail: "to choose its sign." },
              { action: "Work left to right,", detail: "in the order shown." },
              { action: "Four equations,", detail: "each harder. Next skips." },
              { action: "A true equation", detail: "holds for 1 second, then moves on; the timer keeps running.", helpOnly: true },
              { action: "The last one", detail: "uses division in a harder mix. 90 seconds for all four.", helpOnly: true },
              { action: "3 tries each:", detail: "every full set of signs is a try. After the third wrong one the equation locks; tap Next.", helpOnly: true },
            ],
      score: standardNumberHelp("equation"),
    },
    reaction: {
      goal: "Tap the instant the screen turns gold.",
      how: [
        { action: "Wait for gold;", detail: "it comes 5 to 8 times." },
        { action: "Only a full gold screen", detail: "counts: the rest are traps." },
        { action: "Don’t guess:", detail: "early taps are false starts." },
        { action: "Steady hand:", detail: "every reaction close together scores extra." },
        // The Speed redesign (14 Dec 2026, tapRev 9): fewer trap kinds, more of them and faster.
        speedPreRedesignPinned()
          ? { action: "Traps:", detail: "teal, red or blue; light orange; a gold border only; the word GOLD on a dark screen; half the screen gold.", helpOnly: true }
          : { action: "Traps:", detail: "teal, red or blue; amber, the nearest colour to gold; the word GOLD on the black. More of them, and quicker; on Normal your first false start is forgiven.", helpOnly: true },
        { action: "False starts:", detail: "a tap on a trap or the dark screen, or within 0.1 s of the gold (too fast to be real).", helpOnly: true },
        { action: "Levels:", detail: "Easy 5 golds, the first with no trap before it, plain traps only; Hard 8 golds, 3 or 4 quick traps before each, most of them gold-like; Expert 9 golds, 6 to 8 fast traps before each, and the gold shows for 0.6 seconds.", helpOnly: true },
      ],
      // Depth to 200 (tapRev 5): the stretched curve and the steady hand (depth/speedTexts.ts).
      score: flashDepthHelp(),
    },
    numhunt: {
      goal: "Tap all 24 numbers from lowest to highest.",
      how: [
        // Speed review fixes (15 Nov 2026): tapped numbers stay (gold), and every number moves.
        { action: "Tap the lowest number", detail: "left." },
        { action: "Keep going", detail: "until every number is gold." },
        ...(puzzlesALive()
          ? [
              { action: "In a lit row,", detail: "every number not yet gold slides one place along the arrows when the dial runs out." },
              { action: "Gold numbers stay put:", detail: "the others slide past them, and the one at the end comes round to the other end.", helpOnly: true },
            ]
          : [{ action: "All the numbers", detail: "move every 15 seconds." }]),
        ...(speedPreAgreedPinned()
          ? [{ action: "Flow:", detail: "right taps in a row, with no wrong tap, build a bonus." }]
          : [
              { action: "Wrong taps", detail: "cost accuracy points; play carries on." },
              puzzlesALive()
                ? { action: "Just after a slide", detail: "a number that has moved takes no taps for a third of a second, so one that moved under your thumb never counts.", helpOnly: true }
                : { action: "Just after a shuffle", detail: "the board takes no taps for a third of a second, so a number that moved under your thumb never counts.", helpOnly: true },
            ]),
        { action: "The dial at the top", detail: puzzlesALive() ? "counts the seconds to the next slide." : "counts the seconds to the next shuffle.", helpOnly: true },
        { action: "The arrow at the top", detail: "shows the order: up for lowest first, down for highest first.", helpOnly: true },
        puzzlesALive()
          ? { action: "Levels:", detail: "Easy 16 numbers from 1 to 16 that never move, in 40 seconds; Normal 24 in 45 seconds, two or three rows sliding every 5 seconds; Hard 32 in 42 seconds, three or four rows every 4 seconds; Expert 40 from highest to lowest in 55 seconds, four or five rows every 4 seconds.", helpOnly: true }
          : { action: "Levels:", detail: "Easy 16 numbers from 1 to 16 that never move; Hard 32 numbers in 42 seconds, moving every 10 seconds; Expert 40 numbers from highest to lowest in 55 seconds, moving every 8 seconds.", helpOnly: true },
      ],
      // The scoring standard (tapRev 6): standard/attentionTexts.ts.
      score: STANDARD_ATTENTION_HELP.numhunt(),
    },
    stroop: {
      goal: "Steer each falling word into the right gate.",
      how: [
        { action: "◀ ▶, joystick or tap a lane", detail: "to steer." },
        { action: "Swipe down or ▼", detail: "to drop it fast.", helpOnly: true },
        { action: "Watch the banner:", detail: "the rule swaps every 15 s." },
        { action: "The rule", detail: "is either the ink colour or what the word says.", helpOnly: true },
        { action: "Grey word in a dashed frame:", detail: "don’t touch it – let it fall." },
        { action: "Gold-bordered word:", detail: "sort it right for a bonus." },
        { action: "Streak:", detail: "words right in a row; the lanes glow brighter as it grows.", helpOnly: true },
        { action: "Sort the last word", detail: `to finish – the run ends when all ${CLASH_QUEUE} are sorted, or at 75 seconds.`, helpOnly: true },
      ],
      // The scoring standard (clashRev 10): standard/attentionTexts.ts.
      score: STANDARD_ATTENTION_HELP.stroop(),
    },
    // Landing Lights (landingRev 2, Dec 2026): the arcade standard's parts, read from LIVE_BANDS.
    landing: {
      goal: "Draw each plane a path to the runway of its colour. Never let two touch.",
      how: [
        { action: "Touch a plane and drag", detail: "to draw its path; end it on the half of its runway with the arrows, in the plane’s colour." },
        { action: "The line leads your thumb", detail: "by a little, so the plane and the line’s end stay in view." },
        { action: "Two planes too close", detail: "get red rings: draw one of them round. If they touch, the run ends." },
        { action: "An amber ring is low fuel:", detail: "land that plane within 25 s and it counts 2; if the ring empties it leaves.", helpOnly: true },
        { action: "Draw a new path", detail: "any time by touching the plane again: send a slow one the long way round to let another in first.", helpOnly: true },
        { action: "A coloured mark at the edge", detail: "shows where the next plane comes in, 2 s before it does.", helpOnly: true },
        { action: "The same planes", detail: "come at the same times for everyone, for 75 seconds. Normal has 3 runways, up to 4 planes at once and a goal of 18.", helpOnly: true },
        { action: "Levels:", detail: "Easy 2 runways, up to 2 planes, goal 9, no low fuel; Hard up to 6 planes with fast jets, goal 24; Expert 4 runways, up to 8 planes, jets and helicopters that land on the H from any side, goal 28.", helpOnly: true },
      ],
      score: liveStdHelp("landing", "A touch ends the run. Land no plane and you score 0."),
    },
    // One Match (oneMatchRev 2, Dec 2026): the arcade standard's parts, read from LIVE_BANDS.
    onematch: {
      goal: "Light one bomb on each board. Find the one that sets off all the rest.",
      how: [
        { action: "Drag the match to a bomb,", detail: "wait for the ring to close, then let go to light it. You get one match a board." },
        { action: "A bomb blasts the way its arms point,", detail: "and each blast sets off the first bomb it reaches." },
        { action: "A bomb that has gone leaves a gap,", detail: "so a later blast flies through it to the next one." },
        { action: "The match burns down", detail: "while you think. Slide off a bomb before you let go and you keep it." },
        { action: "A loose bomb", detail: "sits on a gold turntable: tap it to turn it before you light. Hard and Expert have one a board.", helpOnly: true },
        { action: "A slow fuse", detail: "has a violet coil and goes two beats late, so other blasts pass first. Expert has two a board.", helpOnly: true },
        { action: "Every board has one answer,", detail: "and it is the same five boards for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 4 by 4; Normal 5 by 5, where you need the gaps; Hard 5 by 6 with a loose bomb; Expert 5 by 7 with a loose bomb and two slow fuses. A match burns for 17 seconds at every level.", helpOnly: true },
      ],
      score: liveStdHelp("onematch", "Light nothing and you score 0."),
    },
    // Tight Fit (tightFitRev 2, Dec 2026): the arcade standard's parts, read from LIVE_BANDS.
    tightfit: {
      goal: "Turn the crystal to match the hole in the wall, then go through.",
      how: [
        { action: "Swipe", detail: "to turn the crystal a quarter turn that way." },
        { action: "Tap left or right", detail: "to spin it on the spot, that way round." },
        { action: "Hold", detail: "to charge the wall. You can keep holding and still swipe." },
        { action: "Hit the wall", detail: "in the wrong shape, or still turning, and you lose a shield. Lose them all and the run ends." },
        { action: "A small second hole", detail: "is the next wall for the same crystal. Pick the fit that leaves it the fewest turns." },
        { action: "The hole is the crystal’s outline", detail: "from the front. A cube right behind another one does not show.", helpOnly: true },
        { action: "A turn takes a moment,", detail: "and one more swipe can wait behind it. Extra swipes are lost, so read the shape first. A last turn begun just in time is let finish.", helpOnly: true },
        { action: "Fewest turns:", detail: "every wall can be fitted in one, two or three turns, and a pair in two or three through both. A spin counts as a turn.", helpOnly: true },
        { action: "On a keyboard,", detail: "arrows turn it, Q and E spin it, and holding Space charges.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 12 walls, 4 shields and 3 to 5 cubes; Normal 15 walls, 3 shields and three pairs; Hard 17 walls and five pairs, never a flat crystal; Expert 19 walls and seven pairs, up to 7 cubes, one of them hidden.", helpOnly: true },
      ],
      score: liveStdHelp("tightfit"),
    },
    symscan: {
      goal: "Find every eagle that matches the target.",
      how: [
        { action: "Tap each eagle", detail: "facing the target’s way." },
        { action: "Press Submit", detail: "to lock the grid." },
        // The Attention overhaul's levels (scanRev 5): a 60 s clock at every level.
        { action: "Three grids,", detail: attentionOverhaulDealt() ? "each bigger, in 60 seconds." : "each bigger, in 30 seconds." },
        { action: "Grid 3 has two targets:", detail: "tap every eagle facing either one.", helpOnly: true },
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.symscan, helpOnly: true }] : []),
      ],
      score: STANDARD_ATTENTION_HELP.symscan(),
    },
    // Three Cups (Dec 2026, cupsRev 1): cupsText.ts.
    cups: attentionPlayDealt() ? (cupsPlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : cupsInstructions(),
    spotdiff: attentionPlayDealt() ? (spotPlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : {
      goal: "Find six differences in each of two pictures.",
      how: [
        { action: "Compare", detail: "the two panels." },
        { action: "Tap a difference", detail: "in either panel." },
        { action: "Sweet shop first,", detail: "then the rock pool; 60 seconds for both." },
        // The Attention overhaul (spotRev 4): the picture stays until Next, so the 7th can be found after the six.
        attentionOverhaulDealt()
          ? { action: "One picture hides a 7th:", detail: "a shape drawn smaller, for a bonus. Tap Next when you’re ready." }
          : { action: "One picture hides a 7th:", detail: "a shape drawn smaller. Find it before the 6th for a bonus." },
        attentionOverhaulDealt()
          ? { action: "Next picture", detail: "moves on (Done on the last); you can’t go back.", helpOnly: true }
          : { action: "Next picture", detail: "moves on early; you can’t go back.", helpOnly: true },
        ...(attentionOverhaulDealt() ? [{ action: "5 misses allowed", detail: "for the finish bonus.", helpOnly: true }] : []),
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.spotdiff, helpOnly: true }] : []),
      ],
      score: STANDARD_ATTENTION_HELP.spotdiff(),
    },
    sprint: {
      goal: "Run 100 metres over the hurdles, fast.",
      how: [
        { action: "Tap the left and right halves of the screen", detail: "in turn to run. A steady beat beats mashing." },
        { action: "Swipe up", detail: "in the gold strip before each hurdle to clear it." },
        { action: "Swipe down", detail: "in the last metre to dip at the line." },
        { action: "Out of rhythm, or the same thumb twice,", detail: "and you stumble.", helpOnly: true },
        { action: "Hit a hurdle", detail: "and you lose speed and its points; start your beat again with either thumb.", helpOnly: true },
        { action: "The dip", detail: "takes up to 0.5 s off your time: all of it in the last metre. Too early, or twice, and you lurch.", helpOnly: true },
        { action: "On a computer:", detail: "F and J (or the arrows) to step, Space or up to jump, S or down to dip.", helpOnly: true },
        { action: "Levels:", detail: "Easy is five hurdles, a long take-off strip and a forgiving beat; Hard a shorter strip and a stricter beat; Expert ten unevenly spaced hurdles, the shortest strip and the strictest beat.", helpOnly: true },
      ],
      score: sprintHelp(),
    },
    stopwatch: {
      goal: "Stop the marker in the gold zone, ten times.",
      how: [
        { action: "Tap", detail: "to stop the marker." },
        { action: "Black blind spots", detail: "hide the marker: keep its rhythm." },
        { action: "Each watch", detail: "is a little trickier." },
        { action: "Hit the bright centre line", detail: "for extra; zone stops in a row add more." },
        { action: "From Watch 2:", detail: "blind spots (wider on later watches), some slower sweeps, and two watches run corner to corner.", helpOnly: true },
        { action: "Some targets move:", detail: "stop when they line up. Some watches hide the last third, turn vertical or speed up.", helpOnly: true },
        { action: "The counter drops at the right edge", detail: "from 2 on Watch 1 to 11 on Watch 10.", helpOnly: true },
        { action: "Watches 8–10 wrap", detail: "from the right edge back to the left.", helpOnly: true },
      ],
      // Depth to 200 (tapRev 5): tapRev 4's curve plus the dead-centre line and the zone streak (depth/speedTexts.ts).
      score: bangOnDepthHelp(),
    },
    countup: {
      goal: "Count the shapes each question asks for.",
      how: [
        // Joe's puzzle notes (28 Oct 2026, countRev 6): the second tray may ask for a shape alone or a colour alone.
        { action: "Read the question:", detail: puzzleNotesDealt() ? "a shape, a colour, or both." : "a shape and a colour." },
        { action: "Type the total;", detail: "ENTER goes to the next." },
        { action: "Tray 4 compares:", detail: "how many more of one colour than another?" },
        // The Attention overhaul (countRev 7): tap a shape to mark it as counted.
        ...(attentionOverhaulDealt() ? [{ action: "Tap a shape", detail: "to mark it as counted (a dot stays on it)." }] : []),
        { action: "Four trays", detail: "share 60 seconds.", helpOnly: true },
        { action: "Colours", detail: "are red, blue, green, purple, pink, orange and white.", helpOnly: true },
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.countup, helpOnly: true }] : []),
      ],
      score: STANDARD_ATTENTION_HELP.countup(),
    },
    wordhunt: wordPlayDealt("wordhunt") ? FORAGE_PLAY_INSTRUCTIONS : {
      goal: "Find as many words as you can.",
      how: [
        { action: "Drag or tap", detail: "through touching letters." },
        { action: "Words are 4+ letters;", detail: "plurals count." },
        ...(preWordRedesignPinned()
          ? [
              { action: "6+ letters and the gold tile", detail: "multiply a word’s points." },
              { action: "Let go or tap Submit", detail: "to enter a word.", helpOnly: true },
              { action: "Long words:", detail: "6 letters ×1.5, 7 or more ×2. A word through the glowing gold tile scores double (both can stack).", helpOnly: true },
            ]
          : [
              // The Word redesign (14 Dec 2026, wordHuntRev 6): letter values and the lit board.
              { action: "Letters are worth their number;", detail: "the gold tile doubles a word. Light every tile for a bonus." },
              { action: "Let go or tap Submit", detail: "to enter a word.", helpOnly: true },
              { action: "A tile lights", detail: "the first time a word passes through it. Every tile can be lit: each one is in a word.", helpOnly: true },
            ]),
        { action: "Diagonals count.", detail: "Don’t reuse a tile in one word.", helpOnly: true },
        { action: "Tapping the last letter again", detail: "takes it off the word.", helpOnly: true },
        { action: "The Misses pill", detail: "counts traces that were not words against your free ones; it turns red once they cost points.", helpOnly: true },
        { action: "Words are checked", detail: "against a standard British English dictionary.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: preWordRedesignPinned() ? "Easy counts three-letter words and misses are free, 120 seconds; Hard only words of five letters or more, with six free misses, 65 seconds; Expert only seven letters or more, with three free misses, 40 seconds." : "Easy counts three-letter words and misses are free, 120 seconds; Hard a taller board (6 by 7) and only words of five letters or more, with six free misses, 65 seconds; Expert the taller board and only seven letters or more, with three free misses, 40 seconds.", helpOnly: true },
      ],
      score: preWordRedesignPinned()
        ? // wordHuntRev 3 (word depth, 25 Oct 2026; wordHunt.ts): base points on their curve, the features' extras on theirs.
          scoreList([
            { label: "Words", how: "longer words score more (4 letters 1 word point, 5 letters 2, 6 letters 4, 7 letters 7, 8 or more 11)", max: WORDHUNT_DEPTH_BASE_MAX },
            { label: "Long words and gold", how: "extra for 6-letter words, double for 7 or more, double again through the gold tile", max: WORDHUNT_DEPTH_BONUS_MAX },
          ], { penalties: [`Tracing non-words: ${WORDHUNT_FREE_MISSES} plus ${WORDHUNT_FREE_MISSES_PER_WORD} for each word found are free, then each takes ${WORDHUNT_MISS_COST_PCT} % off`], total: "{max}" as unknown as number })
        : scoreList([
            { label: "Words", how: "each word scores its letters’ values (shown on the tiles), double through the gold tile", max: FORAGE_WORDS_MAX },
            { label: "Board lit", how: "light every tile on the board", fixed: FORAGE_LIT_BONUS },
          ], { penalties: [`Tracing non-words: ${WORDHUNT_FREE_MISSES} plus ${WORDHUNT_FREE_MISSES_PER_WORD} for each word found are free, then each takes ${WORDHUNT_MISS_COST_PCT} % off`], total: "{max}" as unknown as number }),
    },
    unblock: {
      goal: prePatternDec22Pinned() ? "Slide the gold car out through the exit." : "Get every glowing car to its gate at the same time.",
      how: [
        { action: "Drag a car", detail: "along its own direction." },
        prePatternDec22Pinned() ? { action: "Clear a path", detail: "for the gold car." } : { action: "Match the colours:", detail: "each glowing car has a gate striped in its colour." },
        // Pattern review fixes (15 Nov 2026): the screen shows Moves and Par pills, and Undo keeps the move counted.
        { action: "Par", detail: "is the fewest moves, shown beside your moves." },
        // The Pattern overhaul (15 Nov 2026, unblockRev 4): Undo and Reset give the move back.
        prePatternNov15Pinned()
          ? { action: "Undo and Reset", detail: "don’t give a move back: every slide counts.", helpOnly: true }
          : { action: "Undo and Reset", detail: "give the move back: only the slides left on the board count.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        // The Pattern redesign (14 Dec 2026, unblockRev 5): Hard and Expert on taller lots.
        ...(prePatternDec22Pinned()
          ? []
          : [
              { action: "A car at its gate", detail: "stays on the lot and can still be moved: the round ends only when they are all home together.", helpOnly: true },
              { action: "One slide", detail: "is one move, however far the car goes.", helpOnly: true },
            ]),
        !prePatternDec22Pinned()
          ? { action: "Levels:", detail: "Easy is the gold car alone on a 6 × 6 lot; Normal two glowing cars whose lanes cross; Hard a 7 × 8 lot, 70 seconds; Expert a 7 × 9 lot with three glowing cars, 75 seconds.", helpOnly: true }
          : prePatternDec14Pinned()
          ? { action: "Levels:", detail: "Easy is a half-empty 6 × 6 lot; Hard a fuller 7 × 7 lot and a longer line, 70 seconds; Expert the longest line, 75 seconds.", helpOnly: true }
          : { action: "Levels:", detail: "Easy is a half-empty 6 × 6 lot; Hard a taller 7 × 8 lot and a longer line, 70 seconds; Expert a 7 × 9 lot and the longest line, 75 seconds.", helpOnly: true },
      ],
      // Partial-credit fixes (7 Nov 2026, partialCredit.ts): the new stamp's unfinished credit.
      score: !prePatternDec22Pinned() ? PATTERN_DEC22_HELP.unblock : partialCreditDealt() ? PARTIAL_PATTERN_HELP.unblock : PATTERN_STD_HELP.unblock,
    },
    blockparty: {
      goal: "Fit every piece into the free squares.",
      // blockRev 5 (22 Dec 2026): studs and sockets.
      how: !prePatternDec22Pinned() ? [
        { action: "Drag a piece", detail: "onto the board; tap it to turn, double-tap to flip. Its studs and sockets turn with it." },
        { action: "Studs go in sockets", detail: "of the same shape, across the edge two pieces share." },
        { action: "Fill every square", detail: "around the pegs with every stud in its socket." },
        { action: "A clash costs 5:", detail: "a stud or socket against a peg, the edge or a plain side." },
        { action: "Facing an empty square", detail: "a stud or socket can wait. A clash shows before you let go; lift any piece to put it right, free.", helpOnly: true },
        { action: "Turn and Flip buttons", detail: "appear beside a piece you tap in the tray. Tap a piece on the board to send it back.", helpOnly: true },
        { action: "Hold any square of a piece:", detail: "the piece lands with that square under your finger.", helpOnly: true },
        { action: "Turn and Flip buttons", detail: "appear beside a piece you tap in the tray. Tap a piece on the board to send it back.", helpOnly: true },
        { action: "Levels:", detail: "Easy is a 5 × 5 board, four small pieces and one join; Hard 8 × 8, ten pieces and a chain of three, 70 seconds; Expert eleven pieces and four joins of two kinds, 70 seconds.", helpOnly: true },
      ] : [
        // ---- tessellate:start (the Pattern overhaul, 15 Nov 2026: a double tap only flips; Undo and Reset)
        { action: "Tap a piece", detail: "to turn it." },
        // Pattern review fixes (15 Nov 2026): the double tap's flip was never in the help.
        { action: "Double-tap it", detail: "to flip it over (it doesn’t turn first)." },
        { action: "Drag it", detail: "onto the board to place or move it." },
        { action: "Fit every piece", detail: "around the fixed pegs." },
        { action: "Hold any square of a piece:", detail: "the piece lands with that square under your finger.", helpOnly: true },
        ...(prePatternNov15Pinned()
          ? []
          : [{ action: "Undo", detail: "gives your last move back; Reset sends every piece back to the tray.", helpOnly: true }]),
        // ---- tessellate:end
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is a 5 × 5 board and four small pieces; Hard an 8 × 8 board and ten pieces, 70 seconds; Expert eleven pieces with only one or two ways to finish.", helpOnly: true },
      ],
      score: prePatternDec22Pinned() ? blockPatternHelp() : PATTERN_DEC22_HELP.blockparty,
    },
    lightsout: {
      goal: "Turn every light off.",
      how: [
        { action: "Tap a light", detail: "to flip it and its neighbours." },
        { action: "Plan each press:", detail: "nearby lights change too." },
        { action: "Par:", detail: "all off in the fewest presses scores a bonus." },
        { action: "Neighbours", detail: "are the four lights above, below, left and right.", helpOnly: true },
      ],
      score: logicStandardHelp("lightsout"),
    },
    pipes: {
      goal: "Join every pipe to the red valve and fill them all.",
      // pipesRev 5 (the Pattern overhaul, patternNov15.ts): turns both ways, leaks shown live.
      // pipesRev 6 (22 Dec 2026): the water is let in by hand. pipesRev 7 (26 Dec 2026): it opens by itself at 35 s.
      how: pipesPushBLive() ? PIPES_B_HOW : !prePatternDec22Pinned()
        ? [
            { action: "Tap a pipe’s right half", detail: "to turn it clockwise, its left half to turn it back." },
            { action: "Tap the red valve", detail: "to let the water in. It runs through the joined pipes a step at a time." },
            { action: "Keep turning", detail: "the dry pipes ahead of it; wet pipes lock." },
            { action: "A spill", detail: "at an open end shuts the valve and drains the board. Your turns stay, the clock runs." },
            { action: "Lighter squares", detail: "mark the pipes that fill next. Check that every end there meets another pipe.", helpOnly: true },
            { action: "Opening early", detail: "saves time if you stay ahead of the water; opening last is safer and slower.", helpOnly: true },
            { action: "Undo and Reset", detail: "turn dry pipes back, and every turn back counts. Reset drains the water first; tap it twice.", helpOnly: true },
            { action: "Levels:", detail: "Easy is 5 × 5 with 2 seconds a step and a 1-second drain; every other level 1 second a step and a 3-second drain. Hard is 8 × 8 with branches at different depths; Expert 8 × 11, a long trunk with short branches.", helpOnly: true },
          ]
        : prePatternNov15Pinned()
        ? [
            { action: "Tap a tile", detail: "to rotate its pipe." },
            { action: "Join every opening", detail: "to another pipe." },
            { action: "No leaks", detail: "at the edges." },
            { action: "Par", detail: "is the fewest taps, shown beside your taps." },
          ]
        : [
            { action: "Tap a tile", detail: "to turn it clockwise." },
            { action: "Hold or swipe a tile", detail: "to turn it anticlockwise (right click on a computer)." },
            { action: "Water spills", detail: "from every open end it reaches: join every opening, no leaks." },
            { action: "Par", detail: "is the fewest turns either way, shown above the board with your turns." },
            // The Pattern redesign (14 Dec 2026): Undo and Reset turn tiles back with ordinary turns.
            { action: "Undo and Reset", detail: "turn tiles back; every turn back counts as a turn.", helpOnly: true },
            // Difficulty levels (15 Nov 2026, pipes.levels.ts): Expert hides the live spills.
            { action: "On Expert", detail: "no spills show while you play: find the open ends yourself.", helpOnly: true },
            // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
            { action: "Levels:", detail: "Easy is 5 × 5; Hard 8 × 8 with nearly every tile turned; Expert 8 × 11 with the spills hidden.", helpOnly: true },
          ],
      // pipesRev 4 (7 Nov 2026, speedPipesNov7.ts): the tiles turned to fit.
      score: prePatternDec22Pinned() ? pipesPatternHelp() : pipesPushBLive() ? PIPES_B_HELP : PATTERN_DEC22_HELP.pipes,
    },
    // The Logic redesign (14 Dec 2026, killerSudoku.ts): Box Six is Killer Sudoku on sudokuRev 2.
    sudoku: preKillerPinned()
      ? {
          goal: "Fill the 6 × 6 sudoku grid.",
          how: [
            { action: "Tap a cell,", detail: "then a number." },
            { action: "Use 1–6 once", detail: "in each row, column and box." },
            { action: "Pencil marks", detail: "are for notes." },
            { action: "A clash turns red:", detail: "a number repeated in its row, column or box." },
            { action: "13 to 15 numbers", detail: "are given, and only one grid fits them.", helpOnly: true },
            { action: "Levels:", detail: "Easy gives 24 to 26 digits and hides a digit once all six are placed; Hard gives 10 to 12 and needs a pair or pointing step; Expert gives 8 or 9, needs three such steps and shows clashes only when you press Check, 75 seconds.", helpOnly: true },
          ],
          score: logicStandardHelp("sudoku"),
        }
      : {
          goal: "1 to 6 once in every row, column and box; each cage adds to its sum.",
          how: [
            { action: "Tap a square,", detail: "then a number." },
            { action: "Use 1–6 once", detail: "in each row, column and box." },
            { action: "Each outlined cage", detail: "adds up to the sum in its corner, no digit twice." },
            { action: "The square’s cage", detail: "shows its running sum above the board.", helpOnly: true },
            { action: "A clash turns red:", detail: "a digit repeated in a row, column, box or cage; a cage past its sum is outlined red.", helpOnly: true },
            { action: "Only one grid", detail: "fits the cages and the given digits.", helpOnly: true },
            { action: "Pencil marks", detail: "are for notes; the pad shows how many of each digit are left.", helpOnly: true },
            { action: "Levels:", detail: "Easy gives 8 digits and small cages; Normal gives 3; Hard gives 1 and bigger cages; Expert gives none, cages up to 5 squares, and shows clashes only when you press Check. 120 seconds at every level.", helpOnly: true },
          ],
          score: killerSudokuHelp(),
        },
    flow: {
      goal: "Join every colour pair and fill every square.",
      // The Pattern overhaul (flowRev 3, flow.ts flowCutsLines): drawing over a line cuts it back; a tap on a dot
      // leaves its line alone.
      how: flowSquaresDealt()
        ? [
            // The Pattern redesign (flowRev 4, flow.ts flowSquares): bridges and one-way squares from Normal up.
            prePatternDec22Pinned()
              ? { action: "Drag from a dot", detail: "to its partner; draw over a line to cut it back." }
              : { action: "Drag from a marble to its match.", detail: "Hold on a finished line to cut it: that costs 4 points." },
            { action: "Fill every square", detail: "with a path; walls block." },
            { action: "A bridge", detail: "takes two lines straight over: one across, one up and down." },
            prePatternDec22Pinned()
              ? { action: "Arrows", detail: "send a line straight through their way, from its bright start ball to its ringed end." }
              : { action: "Arrows", detail: "take a line one way, from its plain marble to its ringed one; a short line can block the only way in." },
            { action: "Drag from a loose end", detail: "to carry on (a tap leaves it as it is); Undo takes the last line back, Reset clears the board.", helpOnly: true },
            ...(prePatternDec22Pinned() ? [{ action: "Each bead", detail: "has its own symbol, so close colours are easy to tell apart.", helpOnly: true }] : []),
            { action: "Levels:", detail: "Easy is 6 × 6 with 5 or 6 pairs and no bridges or arrows; Normal 9 × 9 with a bridge and two one-way squares; Hard 9 × 11 and Expert 9 × 13 (70 seconds), each with two bridges and two one-way squares.", helpOnly: true },
          ]
        : flowCutsDealt()
        ? [
            { action: "Drag from a dot", detail: "to its partner." },
            { action: "Draw over a line", detail: "to cut it back; walls block." },
            { action: "Fill every square", detail: "with a path." },
            { action: "Drag from a loose end", detail: "to carry on; drag from a dot to start its line again (a tap leaves it as it is).", helpOnly: true },
            { action: "Each bead", detail: "has its own symbol, so close colours are easy to tell apart.", helpOnly: true },
            // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
            { action: "Levels:", detail: "Easy is 6 × 6 with 5 or 6 pairs; Hard 9 × 11 with 12 pairs; Expert 9 × 13 with 14 pairs, 70 seconds.", helpOnly: true },
          ]
        : [
            { action: "Drag from a dot", detail: "to its partner." },
            { action: "Paths can’t cross", detail: "or enter dark walls." },
            { action: "Fill every square", detail: "with a path." },
            { action: "Drag from a loose end", detail: "to carry on; tap a dot to clear its path.", helpOnly: true },
          ],
      // flowRev 3 (the Pattern overhaul): its own speed time and the levels’ times; older stamps keep the standard’s.
      score: !prePatternDec22Pinned() ? PATTERN_DEC22_HELP.flow : prePatternNov15Pinned() ? PATTERN_STD_HELP.flow : flowRev3Help(),
    },
    iceslide: {
      goal: "Slide the ball to the gold exit.",
      how: [
        // The Pattern overhaul (15 Nov 2026): the pad's arrows are named apart from the chevron tiles on the ice.
        prePatternNov15Pinned()
          ? { action: "Swipe", detail: "to slide until something stops you." }
          : prePatternDec22Pinned()
          ? { action: "Swipe or tap an arrow", detail: "to slide until something stops you." }
          : { action: "Swipe", detail: "to slide until something stops you." },
        !prePatternDec22Pinned()
          ? { action: "Chevron tiles", detail: "turn you; portals carry you to their twin." }
          : prePatternNov15Pinned()
            ? { action: "Arrows turn you;", detail: "avoid the holes." }
            : { action: "Chevron tiles turn you;", detail: "holes send you back to the start." },
        // slideRev 6 (22 Dec 2026): the ice worth saving, and a fall that mends the board.
        !prePatternDec22Pinned()
          ? { action: "Thin ice", detail: "breaks after one crossing: save it for the way out. A hole puts you and the ice back to the start." }
          : { action: "Portals", detail: "carry you across." },
        // The puzzle batch of 3 Nov 2026 (slideRev 3, parMoves.ts): no ice gems; the fewest slides score a bonus.
        parMovesDealt()
          ? { action: "Fewest slides", detail: parStrictDealt() ? "(par, shown on screen) score a bonus." : "(par) score a bonus." }
          : { action: "Ice gems", detail: "off the direct route score a bonus." },
        ...(prePatternDec22Pinned()
          ? [{ action: "Cracked ice", detail: "breaks after you cross it once.", helpOnly: true }]
          : []),
        // The Pattern overhaul (15 Nov 2026, slideRev 5): Undo and Reset give the slide back; the arrow pad or swipe is
        // chosen in the game menu (the pinned era keeps the lines before).
        ...(prePatternNov15Pinned()
          ? []
          : [
              { action: "Undo and Reset", detail: "give the slide back: only the slides left standing count.", helpOnly: true },
              // slideRev 6's look draws no arrow pad, and the SCORE text names each level's speed time.
              ...(prePatternDec22Pinned()
                ? [
                    { action: "Arrow pad or swipe:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
                    { action: "Speed by level:", detail: "full within 20 s on Easy, 41 s on Hard and 50 s on Expert (both 100 s clocks).", helpOnly: true },
                  ]
                : [{ action: "The clock", detail: "is 90 seconds on Easy and Normal, 100 seconds on Hard and Expert.", helpOnly: true }]),
            ]),
      ],
      score: !prePatternDec22Pinned() ? PATTERN_DEC22_HELP.iceslide : parMovesDealt() ? parMovesPatternHelp("iceslide") : PATTERN_STD_HELP.iceslide,
    },
    push: !prePatternDec22Pinned() ? {
      // pushRev 5 (22 Dec 2026): plates and shutters.
      goal: "Push every crate onto a marked square.",
      // pushRev 6 (26 Dec 2026): a tap walks there, and Undo takes back a push with its walking.
      how: pipesPushBLive() ? PUSH_B_HOW : [
        { action: "Swipe to walk one square.", detail: "Walk into a crate to push it; crates can’t be pulled." },
        { action: "The gold crate", detail: "on the gold plate holds a shutter open." },
        { action: "Send crates through", detail: "before you move the gold one." },
        { action: "Finish", detail: "with every crate on a mark; any mark will do." },
        { action: "Walking is free.", detail: "You push one crate at a time.", helpOnly: true },
        { action: "Shutters", detail: "are floor while their plate is held (green lights) and a wall when it isn’t (red lights). A dashed line joins each plate to its shutter.", helpOnly: true },
        { action: "A push that would shut one on a crate", detail: "is refused, and what is in the way is ringed: move it first.", helpOnly: true },
        { action: "A crate on a mark", detail: "shows a green diamond, and can be pushed off again to open a way.", helpOnly: true },
        { action: "Moves", detail: "count each push left on the board and each Undo; par is the fewest pushes, shown above the board.", helpOnly: true },
        { action: "Undo", detail: "puts the last step back and counts as a move, so a push you undo costs the same as one you keep. Reset starts the room again and keeps the count.", helpOnly: true },
        { action: "A crate cornered", detail: "off every mark gets an amber ring and a “!”: it can never leave, so undo it.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 3 crates and one guarded mark; Normal 5 and two sections; Hard 6, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose blue plate any crate can hold.", helpOnly: true },
      ],
      score: pipesPushBLive() ? PUSH_B_HELP : PATTERN_DEC22_HELP.push,
    } : {
      goal: "Push every crate onto a marked square.",
      how: [
        { action: "Swipe or use the arrows", detail: "to walk." },
        { action: "Walk into a crate", detail: "to push it." },
        { action: "Crates can’t be pulled,", detail: "so plan ahead." },
        { action: "The gold crate", detail: "on the gold mark scores a bonus." },
        { action: "The worker", detail: "moves one square at a time and pushes one crate at a time.", helpOnly: true },
        ...(prePatternDec14Pinned()
          ? [
              // The Pattern overhaul (15 Nov 2026, display only): Pushes and Par shown in play; Undo was always a real undo.
              { action: "Par", detail: "is the fewest pushes, shown beside your pushes.", helpOnly: true },
              { action: "A green tick", detail: "marks a crate on a mark; the gold crate goes on the gold mark.", helpOnly: true },
              { action: "Undo and Reset", detail: "give the push back: only the pushes left on the board count.", helpOnly: true },
              // Difficulty levels (16 Nov 2026, push.levels.ts): the stuck hint on Easy and Normal only (display only).
              { action: "On Easy and Normal", detail: "a crate pushed where it can never reach a mark turns red: undo it.", helpOnly: true },
            ]
          : [
              // The Pattern redesign (pushRev 4, 14 Dec 2026): Undo costs a move; moves against par are the big figure.
              { action: "Moves", detail: "count each push and each Undo; par is the fewest pushes, shown above the board.", helpOnly: true },
              { action: "Undo", detail: "puts the last step back but costs a move. Reset starts the room again and keeps the count.", helpOnly: true },
              { action: "A gold ring", detail: "marks a crate on a mark; the gold crate goes on the gold mark.", helpOnly: true },
              { action: "A crate cornered", detail: "off every mark gets an amber ring and a “!”: it can never leave, so undo it.", helpOnly: true },
            ]),
        { action: "Arrows or swipe:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy has 3 crates; Hard 6; Expert 7 with the longest pushes.", helpOnly: true },
      ],
      score: prePatternDec14Pinned() ? PATTERN_STD_HELP.push : PUSH_DEC14_HELP,
    },
    laser: {
      goal: "Light all six gems with one shot.",
      // laserRev 5 (22 Dec 2026): the glass splitter.
      how: !prePatternDec22Pinned() ? [
        { action: "Drag mirrors and the splitter", detail: "onto the grid; tap a piece to turn it." },
        { action: "The glass splitter", detail: "lets the beam straight on and sends a copy to one side." },
        { action: "Tap Fire:", detail: "a bomb on either beam spoils the shot. The shots left are shown above the grid." },
        { action: "Use few mirrors:", detail: "par is the fewest; the splitter is free." },
        { action: "The splitter’s arrows", detail: "show the straight way through and the side the copy takes, left or right of the beam; tap it to swap sides.", helpOnly: true },
        { action: "Meet the splitter again", detail: "from another side and it splits the beam again.", helpOnly: true },
        { action: "Gem arrows:", detail: "marked gems only light from that direction.", helpOnly: true },
        { action: "Your last shot", detail: "stays on the board, fainter once you move a piece. Moving, turning and taking pieces back is free; only a shot is spent.", helpOnly: true },
        { action: "Levels:", detail: "Easy has no splitter, one bomb, five shots and 90 seconds; Hard sends the straight beam at a bomb unless you turn it; Expert has two shots, no spare mirror, a way back through the splitter and 75 seconds.", helpOnly: true },
      ] : [
        { action: "Drag mirrors", detail: "and the splitter onto the grid." },
        { action: "Tap a piece", detail: "to turn it." },
        { action: "Tap FIRE:", detail: "three shots; avoid bombs." },
        { action: "Two spare mirrors:", detail: "use fewer for an elegant beam." },
        { action: "The splitter", detail: "forks the beam across its input axis.", helpOnly: true },
        { action: "Gem arrows:", detail: "marked gems only light from that direction.", helpOnly: true },
        // The Pattern overhaul (15 Nov 2026, laserRev 4): Undo takes back any change, free; out of shots locks the board.
        ...(prePatternNov15Pinned()
          ? []
          : [
              { action: "Undo is free:", detail: "it takes back your last change (a place, turn, move or Reset) and costs nothing; a shot isn’t given back.", helpOnly: true },
              { action: "Out of shots:", detail: "after your last shot the board locks.", helpOnly: true },
              // Difficulty levels (16 Nov 2026, laser.levels.ts): the shots and spare mirrors differ by level.
              { action: "Levels:", detail: "Easy has one bomb, five shots and three spare mirrors; Hard 6 or 7 bombs and one spare, 60 seconds; Expert 9 or 10 bombs, no spare mirror and two shots, 75 seconds.", helpOnly: true },
            ]),
      ],
      // laserRev 4 (the Pattern overhaul): its own speed time and the levels’ times; older stamps keep the standard’s.
      score: !prePatternDec22Pinned() ? PATTERN_DEC22_HELP.laser : prePatternNov15Pinned() ? PATTERN_STD_HELP.laser : laserRev4Help(),
    },
    // towerRev 2 (the Logic redesign, 14 Dec 2026, towerScatter.ts): the rings start scattered, none on gold, 4 posts.
    tower: dealsAgreed("tower") ? towerAgreedInstructions() : towerScatterDealt()
      ? {
          goal: "Move every ring onto the gold post.",
          how: [
            { action: "The rings start scattered", detail: "over the three plain posts; none is on gold." },
            { action: "Tap a post", detail: "to lift its top ring, then tap another to drop it." },
            { action: "Never put a ring", detail: "on a smaller one." },
            { action: "Par", detail: "is the fewest moves this start can be done in; meet it for a bonus." },
            { action: "Colour shows size.", detail: "Every puzzle has 4 posts.", helpOnly: true },
            { action: "A wrong post", detail: "bounces the ring back; it stays lifted for another try.", helpOnly: true },
            { action: "Levels:", detail: "Easy is 7 rings; Normal 9; Hard 10; Expert 12 rings, 120 seconds. Run out of time and the reveal says how many moves you were from done.", helpOnly: true },
          ],
          score: logicStandardHelp("tower"),
        }
      : {
          goal: "Move the whole tower onto the gold post.",
          how: [
            { action: "Tap a post", detail: "to lift its top ring." },
            { action: "Tap another post", detail: "to drop it there." },
            { action: "Never put a ring", detail: "on a smaller one." },
            { action: "Perfect solve:", detail: "the fewest moves (par) scores a bonus." },
            { action: "Colour shows size.", detail: "Each puzzle has 3 or 4 posts.", helpOnly: true },
            { action: "A wrong post", detail: "bounces the ring back; it stays lifted for another try.", helpOnly: true },
            { action: "Levels:", detail: "Easy is 7 rings on 4 posts; Hard 10 rings on 3 posts, 90 seconds; Expert 12 rings on 3 posts, 120 seconds; Normal 3 or 4 posts. Run out of time and the reveal says how many moves you were from done.", helpOnly: true },
          ],
          score: logicStandardHelp("tower"),
        },
    maze: attentionPlayDealt() ? (mazePlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : {
      goal: "Draw a path from the start to the exit.",
      how: [
        { action: "Drag", detail: "through the passages." },
        { action: "Walls", detail: "block your way." },
        { action: "Reach the exit", detail: "to finish." },
        // The puzzle batch of 3 Nov 2026 (mazeRev 4, parMoves.ts): no stars; no wasted steps scores a bonus.
        parMovesDealt()
          ? { action: "No wasted steps", detail: parStrictDealt() ? "(par, shown on screen) score a bonus." : "(par) score a bonus." }
          : { action: "Stars", detail: "anywhere in the maze add points, finished or not." },
        { action: "The path", detail: "moves one neighbouring cell at a time.", helpOnly: true },
        // The Attention overhaul (15 Nov 2026): backtracking and the controls, said plainly.
        { action: "Backtracking", detail: "counts against par: every step walked counts, back ones too.", helpOnly: true },
        { action: "Arrows or joystick:", detail: "choose in the game menu or in Settings.", helpOnly: true },
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.maze, helpOnly: true }] : []),
      ],
      // The scoring standard (mazeRev 3): standard/attentionTexts.ts.
      score: parMovesDealt() ? PAR_MOVES_MAZE_HELP() : STANDARD_ATTENTION_HELP.maze(),
    },
    tubes: dealsAgreed("tubes") ? potionsAgreedInstructions() : {
      goal: "Sort the potions so each flask is one colour.",
      how: [
        { action: "Tap a flask", detail: "to lift its top layers." },
        { action: "Tap another", detail: "to pour onto the same colour." },
        { action: "Undo or Reset", detail: "if you get stuck." },
        { action: "Par:", detail: "sort in the fewest pours for a bonus." },
        { action: "Pour", detail: "onto the same colour or an empty flask; as many layers move as fit (5 per flask).", helpOnly: true },
        { action: "A full one-colour flask", detail: "gets a cork.", helpOnly: true },
        logicOverhaul1Dealt()
          ? { action: "Pours are limited", detail: "(the counter). Undo gives its pour back; out of pours, the board ends.", helpOnly: true }
          : { action: "Pours are limited", detail: "(the counter). Undo and Reset don’t give a pour back; out of pours, the board ends.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 6 flasks of 4 colours; Hard 12 flasks of 10 colours, 90 seconds; Expert the same rack with only each flask’s top colour showing: the layers below are grey with a ? until you uncover them.", helpOnly: true },
      ],
      score: logicStandardHelp("tubes"),
    },
    safe: {
      goal: "Find the four-digit code that fits every clue.",
      how: [
        { action: "Use the arrows", detail: "to set each dial." },
        { action: "Tap TRY", detail: "to test it: three tries." },
        { action: "Only one code", detail: "fits every clue." },
        { action: "Clean crack:", detail: "open it on the first try for the full bonus." },
        { action: "A wrong try", detail: "marks the clues its code broke.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 3 dials of 0–9 with simple clues; Hard 5 dials of 0–15, seven clues and two tries, 90 seconds; Expert 6 dials of 0–15, nine clues and one try.", helpOnly: true },
      ],
      score: logicStandardHelp("safe"),
    },
    bomb: attentionPlayDealt() ? (bombPlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : {
      goal: "Defuse the bomb in six steps.",
      how: [
        { action: "Read every clue:", detail: "together they fix six steps in one order." },
        { action: "Do the six steps,", detail: "then tap DEFUSE." },
        // Attention review fixes (15 Nov 2026): nothing happens live; Reset clears the steps, and the order is
        // judged when DEFUSE is pressed.
        // The Attention overhaul (15 Nov 2026): a reasoning test; the bomb never reacts while you work.
        attentionOverhaulDealt()
          ? { action: "Nothing reacts live:", detail: "the order is checked only at DEFUSE. Reset clears your steps." }
          : { action: "Reset", detail: "clears your steps; a wrong order explodes at DEFUSE." },
        { action: "Clues say", detail: "which step an action is, what comes before or straight after what, and what not to do. “Before” means any time earlier.", helpOnly: true },
        { action: "Only one order fits:", detail: "the clues together allow exactly one six-step sequence, and every clue is needed.", helpOnly: true },
        { action: "Wires", detail: attentionOverhaulDealt() ? "are numbered from 1 on the left (Normal has 7)." : "are numbered 1–7 from the left.", helpOnly: true },
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.bomb, helpOnly: true }] : []),
      ],
      score: logicStandardHelp("bomb"),
    },
    gravity: !prePatternDec22Pinned() ? {
      // gravityRev 10 (22 Dec 2026): switch cups, and no tilt limits.
      goal: "Tilt the tray until every marble is in its own cup.",
      how: [
        { action: "Swipe to tilt the tray.", detail: "Every marble rolls until something stops it." },
        { action: "A marble drops home", detail: "as it rolls over its own colour’s cup, and then blocks the others." },
        { action: "The striped wall’s middle is a marble’s colour:", detail: "send that marble home and the wall turns to its dashed outline." },
        { action: "A plate on the tray’s edge", detail: "has an arrow in a marble’s colour: send that marble home and the whole tray turns that way. Loose marbles then roll down on their own.", helpOnly: true },
        { action: "If a marble is in the way,", detail: "the wall pulses and turns after the first roll that leaves its path clear.", helpOnly: true },
        { action: "Several switches on one roll:", detail: "the wall turns first, then each tray turn in the order of the cups under the tray.", helpOnly: true },
        { action: "Fewest tilts", detail: "(par, shown on screen) score a bonus. The marbles’ own rolls aren’t counted." },
        { action: "Tilt as often as you like.", detail: "Undo gives the tilt back and Reset gives back the board’s; the clock keeps running.", helpOnly: true },
        { action: "A tilt made in time", detail: "counts with everything it sets off.", helpOnly: true },
        { action: "Levels:", detail: "Easy is two boards of 3 marbles with no switches; Normal three of 6 with a turning wall; Hard three of 7 with tray turns; Expert three of 8 with both.", helpOnly: true },
      ],
      score: PATTERN_DEC22_HELP.gravity,
    } : {
      // gravityRev 3 (the remodel, topsy.ts); stored older rounds keep their own reveal.
      goal: "Tilt to roll every ball into its own hole, three boards in a row.",
      how: [
        { action: "Swipe or use the arrows", detail: "to tilt the board." },
        { action: "Every ball rolls", detail: "until it hits a block, the edge or a ball." },
        { action: "A ball drops home", detail: "as it rolls over its own colour’s hole." },
        { action: "A ball home fills its hole:", detail: "other balls stop against it, as they do against a ball.", helpOnly: true },
        // The puzzle batch of 3 Nov 2026 (gravityRev 6, parMoves.ts): no stars; the fewest tilts score a bonus.
        parMovesDealt()
          ? { action: "Fewest tilts", detail: parStrictDealt() ? "(par, shown on screen) score a bonus." : "(par) score a bonus." }
          : { action: "Roll through a star", detail: "for bonus points." },
        { action: "The rings", detail: "above the board fill as balls go home; a clear board brings the next.", helpOnly: true },
        // ---- topsy:start (the Pattern overhaul, 15 Nov 2026, gravityRev 8): limits from the fewest tilts; Undo gives back.
        prePatternNov15Pinned()
          ? { action: "Tilts are limited", detail: "on each board (the counter). Undo and Reset don’t give a tilt back; out of tilts, the next board comes.", helpOnly: true }
          : { action: "Tilts are limited", detail: "on each board: its par plus 8. Undo and Reset give the tilt back; out of tilts, the next board comes.", helpOnly: true },
        { action: "Arrows or a joystick:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
        // ---- topsy:end
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is two boards of 3 balls; Hard three boards of 7; Expert three boards of 8.", helpOnly: true },
      ],
      score: parMovesDealt() ? parMovesPatternHelp("gravity") : PATTERN_STD_HELP.gravity,
    },
    chain: {
      goal: "Tap 40 charms in the order shown at the top.",
      how: [
        { action: "Tap the five charms", detail: "at the top in order: shape and colour." },
        { action: "Tap again", detail: "before the ring empties." },
        { action: "When the arrow turns round,", detail: "follow the row backwards." },
        { action: "The ringed charm", detail: `at the top is the one you need next. Each right tap adds a link${speedPreAgreedPinned() ? "; one wrong tap ends the chain" : ""}.`, helpOnly: true },
        ...(speedPreAgreedPinned()
          ? []
          : [{ action: "A break", detail: "– a wrong charm, or a ring that empties – restarts this board from its first charm. Finished boards stay made and the clock keeps running." }]),
        { action: "Keep momentum", detail: "– 3 s for links 1–13, 2.5 s for 14–26, 2 s for 27–40. The first tap is untimed.", helpOnly: true },
        { action: "Every 5 links", detail: "the board reshuffles with five new charms.", helpOnly: true },
        { action: "Reverse:", detail: "the arrow at the top pulses before the turn, then points back. Links 21 to 25 run last to first.", helpOnly: true },
        { action: "Watch for look-alikes:", detail: "right shape, wrong colour.", helpOnly: true },
        { action: "Levels:", detail: "Easy 4 charms to a cycle, 24 links; Hard 6 charms, 48 links, two reversed boards; Expert 7 charms, 56 links in 70 seconds, three reversed boards.", helpOnly: true },
      ],
      // The scoring standard (chainDepthRev 3): no milestones; standard/attentionTexts.ts.
      score: STANDARD_ATTENTION_HELP.chain(),
    },
    nonogram: {
      goal: "Fill cells so every line matches its numbers.",
      how: [
        { action: "Tap or drag", detail: "to fill; tap again to mark empty. A drag paints like its first square." },
        { action: "The numbers", detail: "are the filled runs, in order." },
        { action: "A line dims", detail: "once it matches." },
        { action: "Levels:", detail: "Easy is 5 × 5 and a line that matches its numbers fills its gaps with ×; Hard 9 × 11; Expert 9 × 14, where some squares need two lines read together.", helpOnly: true },
      ],
      score: logicStandardHelp("nonogram"),
    },
    // Common Ground (17 Dec 2026): a count game, no finish (commonGround.ts scoreCommonGround).
    commonground: attentionPlayDealt() ? (commonGroundPlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : {
      goal: "Find the one picture both cards share, as many times as you can.",
      how: [
        { action: "Tap the picture", detail: "that is on both cards, on either card." },
        { action: "A new pair", detail: "comes up straight away." },
        { action: "A wrong tap", detail: `locks the cards for ${COMMON_GROUND_LOCK_MS / 1000} s.` },
        {
          action: "Levels:",
          detail: `Easy has ${COMMON_GROUND_LEVEL_RULES.easy.order + 1} pictures a card; Normal ${COMMON_GROUND_LEVEL_RULES.normal.order + 1}; Hard ${COMMON_GROUND_LEVEL_RULES.hard.order + 1}; Expert ${COMMON_GROUND_LEVEL_RULES.expert.order + 1}, smaller and turned.`,
          helpOnly: true,
        },
      ],
      score: scoreList(
        [
          { label: "Pairs", how: `the same for each pair, all of it at ${COMMON_GROUND_LEVEL_RULES.normal.fullAt} pairs (Easy ${COMMON_GROUND_LEVEL_RULES.easy.fullAt}, Hard ${COMMON_GROUND_LEVEL_RULES.hard.fullAt}, Expert ${COMMON_GROUND_LEVEL_RULES.expert.fullAt})`, max: COMMON_GROUND_PAIRS_MAX },
          { label: "Clean", how: `grows with your pairs, ${COMMON_GROUND_CLEAN_PER} less for each wrong tap`, max: COMMON_GROUND_CLEAN_MAX },
        ],
        { penalties: ["Each wrong tap also costs one pair’s worth", `Short of the full count, the most is ${COMMON_GROUND_UNFINISHED_MAX}`], total: "{max}" as unknown as number },
      ),
    },
    pairmatch: attentionPlayDealt() ? (pairPlayHelp("normal", TOTAL_MARK, true) as PuzzleInstructions) : {
      goal: "Find all fifteen pairs.",
      how: [
        { action: "Tap two cards", detail: "to turn them over." },
        attentionOverhaulDealt()
          ? { action: "A match stays up;", detail: "a miss flips back (tap another card to skip the wait)." }
          : { action: "A match stays up;", detail: "a miss flips back." },
        { action: "Remember", detail: "where each card was." },
        // The streak and the gold pair, one short line.
        { action: "Bonus:", detail: "match in a row for a streak; find the gold pair in 30 s." },
        ...(attentionOverhaulDealt() ? [{ action: "Levels:", detail: ATTENTION_LEVEL_HELP_D3.pairmatch, helpOnly: true }] : []),
      ],
      score: STANDARD_ATTENTION_HELP.pairmatch(),
    },
    flood: dealsAgreed("flood") ? floodAgreedInstructions() : {
      goal: "Flood the whole board with one colour.",
      how: [
        { action: "Tap a colour", detail: "to repaint your region." },
        { action: "Your region grows", detail: "into touching cells of it." },
        { action: "You start", detail: "from the top-left corner." },
        { action: "Moves are limited:", detail: `par + ${FLOOD_STANDARD_SPARE_MOVES} (the counter). Out of moves, the board ends and scores 0.`, helpOnly: true },
        ...(floodWideDealt()
          ? [{ action: "Levels:", detail: "Easy is 10 \u00d7 10 in four colours with par + 8 moves; Hard 10 \u00d7 17 in six, par + 5, 60 seconds; Expert 10 \u00d7 24 in six with stones the paint never covers, par + 4, 75 seconds. Where the rows don\u2019t fit, the board scrolls with your flood (drag it to look).", helpOnly: true }]
          : [{ action: "Levels:", detail: "Easy is 10 \u00d7 10 in four colours with par + 8 moves; Hard 12 \u00d7 17 in six, par + 4, 60 seconds; Expert 14 \u00d7 24 in six with stones the paint never covers, par + 3, 75 seconds.", helpOnly: true }]),
      ],
      score: logicStandardHelp("flood"),
    },
    tiles: {
      // Gradient, tilesRev 4 (Joe's phone notes, 27 Oct 2026; jumbled.ts): swaps, locked tiles, a scheme a round.
      goal: "Swap tiles to rebuild the colour gradient.",
      how: [
        { action: "Tap a tile, then another,", detail: "to swap them (or drag one onto the other)." },
        { action: "Read the colours:", detail: "they get lighter or darker, and shift hue, across the board." },
        { action: "A tile in its right place", detail: "locks (dotted), as the four corners are." },
        { action: "Every round", detail: "has its own colours, so the board never looks the same twice.", helpOnly: true },
        { action: "Par", detail: "is shown with your swaps; every swap counts.", helpOnly: true },
        // tilesRev 7 (partial-credit fixes, 7 Nov 2026): a swap limit.
        ...(partialCreditDealt() ? [{ action: "Swaps are limited:", detail: "the Left counter shows how many remain; out of swaps, the board ends.", helpOnly: true }] : []),
      ],
      score: partialCreditDealt() ? PARTIAL_PATTERN_HELP.tiles : PATTERN_STD_HELP.tiles,
    },
    // ringsRev 5 (comebacks build 2, 18 Dec 2026): the gear train (standard/ringsGearText.ts); the concentric rings'
    // words below stay for a check that pins `ringsPreGears`.
    rings: !dealPinned("ringsPreGears") ? { goal: RINGS_GEAR_GOAL, how: ringsGearHow(), score: ringsGearHelp() } : {
      goal: "Turn the rings until every spoke is one colour.",
      how: [
        { action: "Tap a ring,", detail: "then turn it with the arrows." },
        { action: "The legend", detail: "shows which rings turn together." },
        { action: "A strobe dot lights", detail: "for each finished spoke." },
        { action: "Par", detail: "is the fewest turns; the bar’s gold mark shows it." },
        { action: "Linked rings", detail: "turn the same way or the opposite way.", helpOnly: true },
        { action: "The selected ring", detail: "glows and the needle touches its edge.", helpOnly: true },
      ],
      // Partial-credit fixes (7 Nov 2026, partialCredit.ts): the new stamp's unfinished credit.
      score: partialCreditDealt() ? PARTIAL_PATTERN_HELP.rings : PATTERN_STD_HELP.rings,
    },
    hover: {
      goal: "Skip and roll to the line.",
      how: [
        { action: "Hold both sides", detail: "to climb; let go to fall." },
        { action: "Hold one side", detail: "to tip. Right round is a roll." },
        { action: "Skim lit ledges:", detail: "touch, bounce, touch again." },
        { action: "The engines:", detail: "your left thumb runs the left engine, your right thumb the right one. Both lift you and bring you level. One alone lifts and tips you away from it, and right over if you keep holding.", helpOnly: true },
        { action: "A skip:", detail: "like a stone on water: come down flat onto a glowing ledge and you are thrown off it, faster. Give both engines a short press in the hop, then let the ship fall for the next touch. Ledges above you work too, upside down.", helpOnly: true },
        { action: "A roll:", detail: "every time you go right over and come back level you surge forward. It needs room: leave enough air to come out of it.", helpOnly: true },
        { action: "Chains:", detail: `each skip or roll within ${Math.round(HK_CHAIN_TICKS / 60)} seconds of the last gives more speed than the one before, up to five in a row. Speed fades all the time, so keep feeding it.`, helpOnly: true },
        { action: "A power skip:", detail: "turn upside down and drive at the ledge with both engines, then land flat. It gives the most speed of all.", helpOnly: true },
        { action: "Sky:", detail: "you fly faster low down than high up. Where the way splits, the low or narrow way is the quick one.", helpOnly: true },
        { action: "A scrape", detail: "is a touch that is a little too steep or tipped. It costs some speed and the chain.", helpOnly: true },
        { action: "A crash", detail: `costs all your speed and holds you for ${HK_HOLD[0]! / 60} seconds, longer each time, up to ${HK_HOLD.at(-1)! / 60}. It never ends the race.`, helpOnly: true },
        { action: "The start:", detail: `three red lights, then green. Press both engines within ${HK_GO_TICKS / 60} s of green for a flying start.`, helpOnly: true },
        { action: "The race", detail: `is the same course for everyone, with ${HK_RACE_TICKS / 60} seconds to reach the line. Every round deals a new one.`, helpOnly: true },
        { action: "Levels:", detail: `each level up is a longer race in a quicker ship, with tighter gates and tunnels and more in the way. Every course has its own best run: finish within ${HOVER_SKIM_LEVELS_V18.easy.grace} seconds of it on Easy, ${HOVER_SKIM_LEVELS_V18.normal.grace} on Normal, ${HOVER_SKIM_LEVELS_V18.hard.grace} on Hard or ${HOVER_SKIM_LEVELS_V18.expert.grace} on Expert for all the speed points.`, helpOnly: true },
      ],
      score: liveStdHelp("hover"),
    },
    swerve: {
      // The space race (swerveRev 7, 2 Jan 2027; docs/arcade-standard/swerve.md "swerveRev 7": the lines it draws).
      goal: "Fly the course in 90 seconds.",
      how: [
        { action: "Left thumb", detail: "points the nose." },
        { action: "Right thumb:", detail: "hold for the engine, lift to drift." },
        { action: "Flick it:", detail: "sideways to roll, up to flip, down to boost." },
        { action: "The blue line", detail: "is where the ship is really going if you hold your thumbs as they are. The white needle is only where the nose points. The line turns red, with a cross on the end, when it runs into rock.", helpOnly: true },
        { action: "Engine on,", detail: "the ship comes round to its nose slowly: turns are wide and heavy.", helpOnly: true },
        { action: "Engine off,", detail: "it keeps the way and the speed it had, and the nose swings free.", helpOnly: true },
        { action: "The flip and burn:", detail: "lift your right thumb, swing the nose to where you want to go, then press. While you drift, a gold line shows the turn you would get if you pressed now: wait until it runs through the gap. The engine throws the ship round to it, far tighter than a turn with the engine on, and faster out of it.", helpOnly: true },
        { action: "The next gap", detail: "has a frame round it, with a sign for the move it takes. The frame lights up when you are lined up with it. Rock that stands in front of it or of your line turns see-through, but it is still solid.", helpOnly: true },
        { action: "Roll", detail: "to go through a gap too thin for the wings. A roll close to rock gives you speed.", helpOnly: true },
        { action: "Flip", detail: "to go up and over a ridge. A flip close to rock gives you more speed than a roll.", helpOnly: true },
        { action: "In open space", detail: "a roll or a flip costs a little speed, and one straight after another pays less.", helpOnly: true },
        { action: "Fly close", detail: "past rock to fill the edge of the engine button. The closer you pass, the more it fills.", helpOnly: true },
        { action: "The boost:", detail: "flick down once the edge is part full. The fuller it is, the longer it burns.", helpOnly: true },
        { action: "Hit a rock", detail: `and you lose all your speed and wait ${SVR_FLY.hold / 60} seconds, a little longer each time, up to ${SVR_FLY.holdMost / 60}.`, helpOnly: true },
        { action: "More than one way:", detail: "one way is shorter and asks the most of you, the others go round it. Fly anywhere you like: only rock stops you.", helpOnly: true },
        { action: "The course", detail: `is the same for everyone in the room, and a new one every round. You have ${SVR_RUN_TICKS / 60} seconds to reach the gold ring.`, helpOnly: true },
        { action: "On a computer:", detail: "the arrow keys point the nose, Space is the engine, A and D roll, W flips and S boosts.", helpOnly: true },
        { action: "Levels:", detail: "each level up is a longer course, with thinner gaps, sharper bends, taller ridges and more rock in the way. The controls and the 90 seconds never change.", helpOnly: true },
      ],
      score: liveStdHelp("swerve"),
    },
    skyline: {
      goal: "Build a tall tower in 60 seconds.",
      how: [
        { action: "Tap to let go.", detail: "The floor flies and slides." },
        { action: "Hang one over", detail: "and the tower tips." },
        { action: "Hang the next", detail: "the other way to balance." },
        // skylineRev 16 (1 Jan 2027, docs/arcade-standard/skyline.md "skylineRev 16"): the thrown floor.
        { action: "A drop is a throw:", detail: "the floor keeps the crane’s swing, lands and slides until it grips. Let go early at full swing for pace, or wait for the crane to slow.", helpOnly: true },
        { action: "Weights:", detail: "a light floor is glass on one cable. It slides furthest and the wind pushes it most. A heavy floor is stone on four cables. It stops short, and hung over an edge it tips the tower hardest.", helpOnly: true },
        { action: "Overhangs:", detail: "a floor left hanging over stays up, but the tower tips that way. Hang the next one over the other side and both stay: the steel fills in and the roof is wider. Leave it too long and it snaps off at the edge.", helpOnly: true },
        { action: "Read the strain:", detail: "the tower leans further, the crack grows and the sparks come faster until it snaps. The further and heavier it hangs, the less time you have.", helpOnly: true },
        { action: "Level floors", detail: "score extra: wholly on the roof, evenly over both edges, or both floors of a pair that balances.", helpOnly: true },
        { action: "A miss", detail: `puts out a red lamp on the crane, and you wait ${THROW_RULES.normal.miss / 60} seconds for the next floor (${THROW_RULES.easy.miss / 60} on Easy). The third miss ends the run.`, helpOnly: true },
        { action: "Next floors:", detail: "the two to come hang small under the left end of the crane, so you can see how wide and how heavy they are.", helpOnly: true },
        { action: "Wind:", detail: "the windsock turns just before a gust and white lines cross the sky while it blows. It pushes a floor in the air, harder the higher you are, so aim into it.", helpOnly: true },
        { action: "Setbacks:", detail: "now and then the building steps in, and you carry on from a new, narrower roof.", helpOnly: true },
        { action: "Higher up", detail: "the crane swings faster, the tower sways and an overhang snaps sooner. A pair that balances steadies the sway for a while.", helpOnly: true },
        { action: "The end:", detail: "the tower never falls. The run ends at 60 seconds, and a floor let go before the buzzer counts.", helpOnly: true },
        {
          action: "Levels:",
          detail: `Easy has a wider first roof, more time to balance and wind from floor ${THROW_RULES.easy.gustFrom}. Normal has wind from floor ${THROW_RULES.normal.gustFrom}. Hard has wind from floor ${THROW_RULES.hard.gustFrom}, more sway and less time. Expert has strong wind from floor ${THROW_RULES.expert.gustFrom} and the least time to balance.`,
          helpOnly: true,
        },
        { action: "On a computer:", detail: "Space, Down or S drops the floor.", helpOnly: true },
        { action: "Everyone", detail: "gets the same floors, setbacks and gusts.", helpOnly: true },
      ],
      score: liveStdHelp("skyline"),
    },
    bintoss: {
      // Swish (binRev 12, 23 Dec 2026, natural controls; docs/gameplay/games/bintoss.md).
      goal: "Bounce paper balls into a bucket.",
      how: [
        { action: "Tap an object", detail: "to call it, or two in order." },
        { action: "Flick the ball", detail: "at it to bounce it in." },
        { action: "Sink it that way", detail: "for 20, or 25 off two." },
        { action: "The flick", detail: "is the throw. The ball goes the way you flick, and a faster flick goes further.", helpOnly: true },
        { action: "Call again:", detail: "tap a called object to let it go. A slow or downward flick throws nothing.", helpOnly: true },
        { action: "No call", detail: "pays 15 for a bank off any object and 10 for a straight shot. Miss your call but sink the ball and it still pays 10.", helpOnly: true },
        { action: "Books and boxes", detail: "stop the ball or bounce it; the green-framed pad springs it away faster than it came; the fan pushes it sideways while it is in the pale wisps of wind.", helpOnly: true },
        { action: "Glass", detail: "cracks on the first bank and breaks on the second, and the ball drops.", helpOnly: true },
        { action: "Every call offered", detail: "can be sunk with a flick. An object that only flashes pale when you tap it cannot be called on this throw.", helpOnly: true },
        { action: "Ten throws", detail: "in 60 seconds, the same set-ups for everyone. The run also ends when you reach 200, and a ball already thrown at the end still counts.", helpOnly: true },
        { action: "Levels:", detail: "Easy has one still object a throw. Normal has two, then brings in a moving object, a moving bucket and two-object calls, one at a time. Hard has three objects and two of those at once. Expert has all of them on every throw. Each level needs a more exact flick.", helpOnly: true },
      ],
      score: liveStdHelp("bintoss"),
    },
    bullseye: {
      // Flightpath (bullRev 13, 2 Jan 2027, the difficulty pass, on bullRev 12's sight; docs/arcade-standard/bullseye.md "bullRev 13").
      goal: "Put the dot on the gold.",
      how: [
        { action: "Press and drag", detail: "to aim." },
        { action: "Hold", detail: "until the ring closes." },
        { action: "Lift", detail: "to shoot. It hits the dot." },
        { action: "The dot", detail: "is exactly where the arrow will hit if you lift now. The wind and a moving target are already counted in it.", helpOnly: true },
        { action: "The ring", detail: "is how far your hand is wobbling. Slow moves let it close; a quick one opens it. It turns green when you are steady, and the green runs down as your breath does. After that the wobble comes back.", helpOnly: true },
        { action: "Anywhere", detail: "on the screen will do for your finger. A lift before the bow is drawn lowers it and shoots nothing.", helpOnly: true },
        { action: "Wind", detail: "leans the sight the way the flags fly. The flags snap out just before a gust, so wait it out or lean against it.", helpOnly: true },
        { action: "Rings 10 to 1", detail: "from the middle; the X is the small ring inside the 10 (an inner ten). An arrow off the face scores nothing.", helpOnly: true },
        { action: "Twelve arrows", detail: "in four sets of three, 60 seconds. An arrow already shot when time runs out still counts.", helpOnly: true },
        { action: "Same range", detail: "for everyone: the wind, the gusts and the moving target.", helpOnly: true },
        { action: "Gold points", detail: "on Normal and Hard a 9 is worth 1 and a 10 is worth 2. Easy pays 1, 2 and 3 for an 8, a 9 and a 10. On Expert only a 10 pays.", helpOnly: true },
        { action: "Levels:", detail: "each one starts calm and builds set by set. You stay steady for 3 seconds on Easy, 2.5 on Normal, 1.8 on Hard and 1.3 on Expert. Easy brings in a light wind on set 3 and a slow sliding target on set 4. Normal has wind from set 2, gusts from set 3 and a sliding target further back on set 4. Hard has a new wind every arrow, gusts from set 2 and a sliding target further back from set 3. Expert is the same with stronger wind, a shorter breath, the far range from set 2 and a target that bobs as well.", helpOnly: true },
      ],
      score: liveStdHelp("bullseye"),
    },
    matchup: {
      goal: "Meet the goals, bring chests down.",
      how: [
        { action: "Swap neighbours", detail: "to make a line of three." },
        { action: "Look above the board:", detail: "those gems fall in next." },
        { action: "Bring chests down:", detail: "clear the gems below them." },
        // matchupRev 16 (planned refills, Stage 1, 22 Dec 2026; docs/gameplay/games/matchup.md).
        { action: "Previews:", detail: "above each column are the next gems to fall into it, the lowest first. Plan a swap so that the gems falling in make lines of their own.", helpOnly: true },
        { action: "Refill gems:", detail: "a gem you could see in a preview before your swap earns a refill point if it falls in and makes a line in that swap’s cascade. One cleared only by a blast doesn’t. Each preview gem that earns one lights up pale blue with a small tick.", helpOnly: true },
        { action: "Colour goals", detail: "are under the board from the start: clear that many gems of the colour to meet one. Every gem of the colour counts, in a line, a cascade or a blast.", helpOnly: true },
        { action: "The treasure chest", detail: `can’t be matched or blasted. Two ways bring it down: clear gems below it in its column, or swap it with a neighbour gem that then makes a line of three. It is collected at the bottom row; up to ${MATCHUP_V12_TREASURES} come a round, one at a time.`, helpOnly: true },
        { action: "A frozen gem", detail: "can be swapped only when the swap makes a line of three. Ice takes two hits: clear the gem in it and the ice cracks; clear the gem there again and it breaks. It never comes back and earns nothing itself.", helpOnly: true },
        { action: "Stones", detail: "(Hard and Expert) can’t be swapped or matched, and fall in with the gems. Clear a line right beside one, above, below, left or right, to break it.", helpOnly: true },
        { action: "Line of 4: a bomb", detail: "(clears around it). Line of 5: a white gem with a blue cross (its row and column). An L or T: a gold star (both diagonals).", helpOnly: true },
        { action: "An L or T with a line of 5", detail: "makes a jackpot gem: it clears every gem of its colour plus its row and column.", helpOnly: true },
        { action: "Specials", detail: "come only from the shape your own swap makes, never from a cascade. They go off when you swap them or match them, and set each other off.", helpOnly: true },
        { action: "Drag one gem onto its neighbour", detail: "to swap them. Your next swap waits until the board has settled.", helpOnly: true },
        { action: "Ninety seconds", detail: "on the same board for everyone; new gems drop from the same fixed queues. A swap made before time runs out keeps its whole cascade, and a full 200 ends the run.", helpOnly: true },
        { action: "Levels:", detail: `Easy has five colours, 3 preview gems a column, 5 frozen cells and a hint after 3 s; Normal six colours, 3 previews, 10 frozen cells and a hint after 5 s; Hard seven colours (the cyan heart is the seventh), 2 previews, 18 frozen cells, stones and no hint; Expert eight colours (a white pearl too), 2 previews, 14 frozen cells, more stones and no hint.`, helpOnly: true },
      ],
      // matchupRev 17: Normal's figures (MATCHUP_V17_LEVELS.normal.full), each part a straight line, rounded once.
      score: scoreList([
        { label: "Gems", how: `every gem cleared counts the same, all of it at ${MATCHUP_V17_LEVELS.easy.full.gems} gems on Easy, ${MATCHUP_V17_LEVELS.normal.full.gems} Normal, ${MATCHUP_V17_LEVELS.hard.full.gems} Hard, ${MATCHUP_V17_LEVELS.expert.full.gems} Expert`, max: MATCHUP_V17_CORE_MAX },
        { label: "Goals", how: `an equal share for each colour goal met, all of it at ${MATCHUP_V17_LEVELS.normal.full.goals} goals, or ${MATCHUP_V17_LEVELS.hard.full.goals} on Hard and Expert`, max: MATCHUP_V17_GOALS_MAX },
        { label: "Treasure", how: `an equal share for each chest brought down, all of it at ${MATCHUP_V17_LEVELS.normal.full.treasure} chests`, max: MATCHUP_V17_TREASURE_MAX },
        { label: "Refills", how: `every preview gem that falls in and makes a line, all of it at ${MATCHUP_V17_LEVELS.easy.full.refills} gems on Easy, ${MATCHUP_V17_LEVELS.normal.full.refills} Normal, ${MATCHUP_V17_LEVELS.hard.full.refills} Hard, ${MATCHUP_V17_LEVELS.expert.full.refills} Expert`, max: MATCHUP_V17_REFILL_MAX },
      ], { total: 200 }),
    },
    // snakeRev 19 (31 Dec 2026, the rush; docs/arcade-standard/snake.md "snakeRev 19").
    snake: {
      goal: "Race from star to star.",
      how: [
        { action: "Swipe to turn.", detail: "Off one edge, on at the other." },
        { action: "Get there fast:", detail: "stars fade as they wait." },
        { action: "Skim for speed:", detail: "pass right beside a rock." },
        { action: "One star at a time.", detail: `Its ring shows what it is still worth: ${RUSH_WORTH_MAX / RUSH_WORTH_MIN} times as much the moment it appears as after ${(RUSH_WORTH_MAX - RUSH_WORTH_MIN) / 60} seconds. Taking it brings the next.`, helpOnly: true },
        { action: "Gold stars", detail: "are worth two fresh stars as they appear, fade fast and then vanish. Go for the gold, or take the sure one first. They add nothing to your tail.", helpOnly: true },
        { action: "The skim:", detail: `fly past without touching, with a rock or a part of your tail at least ${RUSH_SKIM_OLD} squares behind you, on the very next square to your side. The next ${RUSH_SKIM_SQUARES} squares go by in half the time, and another skim starts the burst again.`, helpOnly: true },
        { action: "Speed lanes:", detail: "the violet rows and columns with arrows are just as quick, whichever way you fly along them.", helpOnly: true },
        { action: "Wormholes:", detail: "go into a mouth and you come out of the one in the same colour, still heading the same way.", helpOnly: true },
        { action: "Your tail", detail: `grows with every star: ${METEOR_RUSH_LEVELS.easy.growth} squares on Easy, ${METEOR_RUSH_LEVELS.normal.growth} on Normal, ${METEOR_RUSH_LEVELS.hard.growth} on Hard and Expert. Hit it and you crash. You speed up as you eat.`, helpOnly: true },
        { action: "Rocks hit only your head.", detail: "A red ring shows where one will land. Your tail passes over rocks.", helpOnly: true },
        { action: "Field:", detail: "19 squares across and 34 down. All four edges join.", helpOnly: true },
        { action: "A saved crash", detail: `holds you still for ${RUSH_HOLD_TICKS / 60} s, halves your tail and lets you clear it safely. With no saves left, a crash ends the run.`, helpOnly: true },
        { action: "All 200 points in:", detail: "the run ends there.", helpOnly: true },
        { action: "Everyone gets", detail: "the same stars, lanes, wormholes and rocks, and every rock lands on the same square at the same moment.", helpOnly: true },
        { action: "Levels:", detail: `Easy starts with ${METEOR_RUSH_LEVELS.easy.rocksAtStart} groups of rocks, two pairs of wormholes and ${METEOR_RUSH_LEVELS.easy.recoveries} saves; Normal ${METEOR_RUSH_LEVELS.normal.rocksAtStart} groups, Hard ${METEOR_RUSH_LEVELS.hard.rocksAtStart} and Expert ${METEOR_RUSH_LEVELS.expert.rocksAtStart}, each with three pairs and ${METEOR_RUSH_LEVELS.normal.recoveries} save. Each level is quicker than the last, and its gold stars leave sooner.`, helpOnly: true },
      ],
      score: liveStdHelp("snake"),
    },
    cross: {
      goal: "Deliver five cargoes before time runs out.",
      how: [
        { action: "Swipe to hop.", detail: "Dodge the rockets and rest on the two decks with green lights." },
        { action: "Board a ship", detail: "to take its cargo. Its symbol shows which bay to dock in." },
        { action: "Pick your order.", detail: "Each bay’s bars slide left. When one arrives, the bay opens and a safe bridge runs to it." },
        { action: "While a bay is open,", detail: "nothing on its bridge hits you, and its own ship below hands you its cargo. Set off for the bay before the bar runs out to dock at an open bay.", helpOnly: true },
        { action: "Each bay opens twice,", detail: "and the openings get shorter as the round goes on. Each open bay you dock at is worth more than the last.", helpOnly: true },
        { action: "You can dock at a shut bay too,", detail: "through the traffic, for the delivery points only. Dock once at each of the five bays.", helpOnly: true },
        { action: "Your cargo stays with you", detail: "through hops between ships, hits and steps back, until you dock at its bay.", helpOnly: true },
        { action: "Finished bays stay lit.", detail: "Their ships still carry you but give no cargo.", helpOnly: true },
        { action: "Swipe down to go back", detail: "or sideways to walk along a deck or a ship. The last hop works only into your cargo’s bay.", helpOnly: true },
        { action: "A hit, or open space with no ship under you,", detail: "costs a life and sends you back to the last safe deck. You keep your cargo, and the clock keeps running.", helpOnly: true },
        { action: "Levels", detail: `On Easy the four cargo rows fly as one deep ship. From Normal each row has its own ships, and Hard and Expert are faster with shorter ships. The openings last ${CROSS_TIMETABLE_LEVELS.easy.openTicks[0] / 60} s at first and ${CROSS_TIMETABLE_LEVELS.easy.openTicks[1] / 60} s at the end on Easy, ${CROSS_TIMETABLE_LEVELS.expert.openTicks[0] / 60} s and ${CROSS_TIMETABLE_LEVELS.expert.openTicks[1] / 60} s on Expert. Easy gives ${CROSS_CARGO_LEVELS.easy.lives} lives, Normal and Hard ${CROSS_CARGO_LEVELS.normal.lives}, Expert ${CROSS_CARGO_LEVELS.expert.lives}.`, helpOnly: true },
      ],
      score: stdHelp(CROSS_TIMETABLE_STD),
    },
    dual: {
      goal: "Keep both runners alive.",
      how: [
        { action: "Left thumb jumps", detail: "the left runner." },
        {
          action: "Right thumb jumps",
          detail: "the right runner. Tap again in the air to double jump.",
        },
        { action: "Same course", detail: "for everyone." },
      ],
      score: "The longer both survive, the more you score: all 60 seconds = 150, 45 s ≈ 84, 30 s ≈ 37.",
    },
// Breaker (brkRev 18, 2 Jan 2027; docs/arcade-standard/breaker.md "brkRev 18"): charged returns, stored powers and the last launch.
    breaker: {
      goal: "Clear the wall before time runs out.",
      how: [
        { action: "Drag the paddle;", detail: "tap to launch or use a power." },
        { action: "Stand still to charge:", detail: "the ball drills through." },
        { action: "Last few bricks:", detail: "catch still, drag to aim, let go." },
        { action: "A charged ball:", detail: `keep the paddle still for about half a second before the ball lands and it fills with gold. The ball then passes through up to ${BRK17_PIERCE} glass bricks, or breaks the first tougher one outright. Moving the paddle starts the charge again, and each ball carries its own.`, helpOnly: true },
        { action: "Aim:", detail: "where the ball lands on the paddle sets its angle: the middle sends it straight up, the ends out to the sides.", helpOnly: true },
        { action: "Bricks:", detail: `glass takes 1 hit, steel 2, chrome 3 and gold ${BRK_V10_GOLD_HITS}. A brick cracks more with each hit.`, helpOnly: true },
        { action: "Powers:", detail: `two Double Balls (one more ball each), a Triple Ball (up to ${BRK16_MAX_BALLS} balls) and a Laser (one hit on up to ${BRK16_LASER_BRICKS} bricks straight above the paddle). A caught power is stored until you tap; with ${BRK16_MAX_BALLS} balls in play the multi-balls wait in store and the tap uses the Laser.`, helpOnly: true },
        { action: "The last few bricks:", detail: `with ${BREAKER18_LEVELS.easy.last} left on Easy, ${BREAKER18_LEVELS.normal.last} on Normal, ${BREAKER18_LEVELS.hard.last} on Hard or ${BREAKER18_LEVELS.expert.last} on Expert, and none broken for a second or two, two lights stand on the paddle and the next ball you catch standing still stays there. Drag to aim along the beads and let go to fire it charged; it goes by itself after two and a half seconds. Hit a brick and the next still catch gives you another shot; miss and the wait starts again.`, helpOnly: true },
        { action: "Your powers", detail: "sit on the paddle as small orbs. The gold one is used next.", helpOnly: true },
        { action: "Losing your last ball", detail: `costs a life and every stored power, and the clock keeps running. Tap to launch the next one; it goes by itself after ${BRK16_AUTO_TICKS / TICKS_PER_SECOND} seconds.`, helpOnly: true },
        { action: "The run", detail: `lasts ${BRK_RUN_SECONDS} seconds. The ball speeds up with every hit and with time.`, helpOnly: true },
        { action: "Levels:", detail: LEVELS.map((level) => { const lv = BREAKER18_LEVELS[level]; return `${level[0]!.toUpperCase()}${level.slice(1)} ${lv.rows} rows, ${lv.lives} lives, ${lv.slideRows === 0 ? "nothing" : lv.slideRows === 1 ? "one row" : `${lv.slideRows} rows`} sliding`; }).join("; ") + ". The paddle narrows, the ball speeds up and more bricks are tough as the level rises, and the quicker ball charges sooner.", helpOnly: true },
      ],
      score: liveStdHelp("breaker"),
    },
    // Cards & Board (30 Oct 2026; docs/arcade-standard/minesweeper.md and mahjong.md).
    minesweeper: {
      goal: "Reveal every safe square without hitting a mine.",
      how: [
        { action: "Tap a square", detail: "to reveal it; the number counts the mines around it." },
        { action: "Flag a mine", detail: "with the Reveal / Flag switch, or a long press." },
        { action: "Tap a number", detail: "whose flags are all placed to reveal the rest round it." },
        { action: "The opening is revealed for you:", detail: "every board can be solved by logic alone, no guessing.", helpOnly: true },
        { action: "A mine costs 5", detail: "and stays marked; play goes on.", helpOnly: true },
        { action: "One board for everyone,", detail: "on Normal 16 mines on 10 × 16, 90 seconds.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 8 × 12 with 9 mines; Hard 26 mines, 90 seconds; Expert 40 mines on the same 10 × 16 with a small opening, 105 seconds. Never a guess on any level.", helpOnly: true },
      ],
      score: liveStdHelp("minesweeper", `Each mine hit costs ${levelPaceLive() ? MINES_BLAST_COST : MINES_HIT_COST}.`),
    },
    // mahjongRev 7 (26 Dec 2026, docs/arcade-standard/mahjong.md): 24 pairs round two bridges in 75 s.
    mahjong: !(["arcadePreB", "mahjongPreBridges", "mahjongPreTurtle", "mahjongPreOvercharge", "d6PreLevels"] as const).some((pin) => dealPinned(pin)) ? {
      goal: "Lift both bridges and clear all 24 pairs.",
      how: [
        { action: "Tap two matching tiles", detail: "with nothing on top and an open left or right side." },
        { action: "Two gold bridges", detail: "hold down half the stack. Take a bridge’s two gold-capped tiles to lift it." },
        { action: "Which bridge first?", detail: "Lift the one whose tiles you can match straight away." },
        { action: "Tap under a bridge", detail: "to see its two gold-capped tiles and what is in their way." },
        { action: "Hold the second tile", detail: "of a pair to see what taking it would free.", helpOnly: true },
        { action: "Undo and Reset", detail: "are free and as often as you like; the clock keeps running.", helpOnly: true },
        { action: "Either bridge can go first.", detail: "Both ways can clear the stack, but one is quicker. The other leaves you fewer pairs to choose from.", helpOnly: true },
        { action: "Gold-capped tiles", detail: "match only each other. Once a bridge is up, the tiles under it are ordinary tiles.", helpOnly: true },
        { action: "Four of the same face?", detail: "Take the two that free the most tiles.", helpOnly: true },
        { action: "No free pair left?", detail: "Undo and try another way. There is no Shuffle, and every stack can be cleared.", helpOnly: true },
        { action: "Undo a gold-capped pair", detail: "and its bridge comes back down. A pair counts while it is off the board, so taking it again earns nothing more.", helpOnly: true },
        { action: "At the buzzer", detail: "you keep the points for the pairs you have taken away.", helpOnly: true },
        { action: "Faces:", detail: "dots, bamboo and characters 1–9, the four winds and three dragons; a face matches only itself.", helpOnly: true },
        { action: "Levels:", detail: `Every level has 48 tiles and two bridges${dealPinned("arcadePreDifficulty") ? " and 75 seconds" : ". Easy gives 110 seconds, Normal 90, Hard 75 and Expert 65"}. Easy starts with all four gold-capped tiles free, and hints cost nothing. On Normal one of each two has something in its way. On Hard all four do. Expert buries them deepest, and more faces appear four times.`, helpOnly: true },
      ],
      score: liveStdHelp("mahjong"),
    } : !(["mahjongPreBridges", "mahjongPreTurtle", "mahjongPreOvercharge", "d6PreLevels"] as const).some((pin) => dealPinned(pin)) ? {
      // mahjongRev 6 (22 Dec 2026, docs/gameplay/games/mahjong.md): keystones and bridges, no Shuffle, no Overcharge; the rounds before keep their help.
      goal: "Release the bridges and clear every matching pair.",
      how: [
        { action: "Tap two matching tiles", detail: "to take them away." },
        { action: "Only free tiles:", detail: "nothing on top, and open on the left or right. Tap a blocked tile to see what holds it." },
        { action: "A gold bridge", detail: "holds down the tiles under it. Take the two gold-capped tiles with its mark to lift it; each pair lifts one bridge." },
        { action: "Hold the second tile", detail: "of a pair to see what taking it would free. Let go and nothing is taken; tap to take the pair." },
        { action: "Undo and Reset", detail: "are free and as often as you like; the clock keeps running. There is no Shuffle, so go back if you get stuck." },
        { action: "Gold-capped tiles", detail: "carry the mark of the bridge they lift, and match only each other. The cap shows once nothing is on top of the tile. Once a bridge is up, the tiles under it are ordinary tiles.", helpOnly: true },
        { action: "Undo a gold-capped pair", detail: "and its bridge comes back down. A pair counts while it is off the board, so taking it again earns nothing more.", helpOnly: true },
        { action: "No free pair left?", detail: "Undo and try another way.", helpOnly: true },
        { action: "Every stack can be cleared.", detail: "At the buzzer you keep the points for the pairs you have taken away.", helpOnly: true },
        { action: "Faces:", detail: "dots, bamboo and characters 1–9, the four winds and three dragons; a face matches only itself.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 56 tiles, one short bridge with its gold-capped tiles free from the start, and free hints. Normal has 72 tiles and one bridge. Hard has 80 tiles and three bridges, the last one’s gold-capped tiles under the other two. Expert has 88 tiles in 110 seconds and four bridges, each hiding a gold-capped tile of the next.", helpOnly: true },
      ],
      score: liveStdHelp("mahjong"),
    } : {
      goal: "Clear the stack in matching pairs.",
      how: [
        { action: "Tap two matching tiles", detail: "to take them away." },
        { action: "Only free tiles:", detail: "nothing on top, and open on the left or right." },
        { action: "Stuck? Shuffle", detail: `re-deals the tiles that are left (−${MAHJONG_SHUFFLE_COST}).`, normalOnly: true },
        { action: "Undo", detail: "takes back the last pair or Shuffle, free and as often as you like; the clock keeps running." },
        { action: "Reset", detail: "puts back the original stack (it asks first); the clock keeps running and Shuffles already used still count.", helpOnly: true },
        { action: "Free pairs", detail: "at the top counts the matching pairs you can take right now; at 0 only a Shuffle helps.", helpOnly: true },
        { action: "Every stack can be cleared:", detail: "it is built backwards from an empty board, and a Shuffle keeps it clearable.", helpOnly: true },
        { action: "Faces:", detail: "dots, bamboo and characters 1–9, the four winds and three dragons; a face matches only itself.", helpOnly: true },
        { action: "One stack for everyone,", detail: dealPinned("mahjongPreTurtle") || dealPinned("mahjongPreOvercharge") ? "72 tiles in four layers, 2 minutes." : "72 tiles in five layers, 2 minutes.", helpOnly: true, normalOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        // mahjongRev 4 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every pair you take counts twice towards your pairs (one undone and taken again counts once). The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        { action: "Levels:", detail: !dealPinned("mahjongPreTurtle") && !dealPinned("mahjongPreOvercharge") ? "Easy has 56 tiles and free hints. Normal has 72 tiles. Hard has 80 tiles and a Shuffle costs 10. Expert has 88 tiles in 110 seconds and a Shuffle costs 15. Hard and Expert have no hints." : "Easy is 48 tiles in two layers with free hints and cheaper Shuffles; Normal 72 tiles in four layers; Hard 104 tiles, no hints, a Shuffle costing 10; Expert 136 tiles in 110 seconds, no hints, a Shuffle costing 15.", helpOnly: true },
      ],
      score: liveStdHelp("mahjong", `Each Shuffle costs ${MAHJONG_SHUFFLE_COST}.`),
    },
    // The Sports group (30 Oct 2026; docs/arcade-standard/homerun.md, freekick.md, racing.md).
    // homerunRev 10 (26 Dec 2026, three innings of 25 seconds; docs/gameplay/games/homerun.md). The swing is homerunRev 9's.
    // The words of the revisions below stay for the checks that pin them.
    homerun: !dealPinned("homerunPreV7") && !dealPinned("homerunPreV8") && !dealPinned("homerunPreSwipe") ? {
      goal: "Score runs in three innings of 25 seconds, and keep your outs.",
      how: [
        { action: "Your swipe is the swing:", detail: "swipe as the ball arrives, towards a lit gap to place it. Leave it alone to take." },
        { action: "Swipe faster to hit further:", detail: "a full swing carries over the wall but must be timed closely. A smooth one is easier to time and hits line drives." },
        { action: "Leave balls outside the zone:", detail: "four are a walk. Chase one, and if you hit it fair it pops up for an out." },
        { action: "Outs:", detail: "a catch or three strikes is one. The third clears the bases, and so does every out after it. You bat on to the bell." },
        { action: "At the bell", detail: "the outs you have left pay, then the bases, the count and the outs start again.", helpOnly: true },
        { action: "The outs pay", detail: "only in an innings you swung in.", helpOnly: true },
        { action: "Gaps:", detail: "the pale blue gaps between the fielders are hits; a ball into a fielder is caught. From Normal up the fielders move for each batter.", helpOnly: true },
        { action: "Each innings", detail: "is nine pitches, thrown at the same moments for everyone. The last is decided just before the bell, so no hit is ever cut off.", helpOnly: true },
        { action: "Read the pitch:", detail: "each kind leaves its own coloured trail (fastball white, curveball red, slider cyan, changeup green, splitter gold).", helpOnly: true },
        { action: "The strike zone:", detail: "the box between the four white corners. A ball that touches it is a strike if you leave it; four wholly outside it are a walk.", helpOnly: true },
        { action: "Timing:", detail: "the bat starts with your swipe and meets the plate a tenth of a second later. A perfect swing goes exactly where you aimed; early pulls it, late pushes it, and either takes some distance off.", helpOnly: true },
        { action: "Runners:", detail: "run by themselves. They move up by the hit’s bases, a runner on second scores on a single, and a walk pushes them on.", helpOnly: true },
        { action: "The wall:", detail: "from Normal up the centre fielder climbs it and catches a ball that only just clears it. Aim away from him.", helpOnly: true },
        { action: "Levels:", detail: "Easy throws fastballs and changeups and closes a white ring on the ball; Normal adds curveballs, sliders, splitters, a low throwing arm, moving fielders and a centre fielder who climbs the wall; Hard has pitches that look alike at first and tighter timing; Expert is quicker again, with deeper fielders and the tightest timing.", helpOnly: true },
        { action: "In Practice,", detail: "look back at any pitch of your run after it ends.", helpOnly: true },
        { action: "Everyone", detail: "faces the same pitches and shifts in the same order.", helpOnly: true },
      ],
      score: liveStdHelp("homerun"),
    } :
    // homerunRev 8's words, for a check that pins `homerunPreSwipe`.
    !dealPinned("homerunPreV7") && !dealPinned("homerunPreV8") ? {
      goal: "Bat through one innings: bring home ten runs on ten hits and walks before three outs.",
      how: [
        { action: "Swipe the pad to swing", detail: "as the ball arrives; swipe towards a lit gap to place it. Leave it alone to take." },
        { action: "Contact or Power:", detail: "choose before the pitch. Contact is easier to time and hits line drives, Power is harder to time and carries over the wall." },
        { action: "Leave balls outside the zone:", detail: "four are a walk. Take a strike or swing and miss three times and you’re out." },
        { action: "Gaps:", detail: "the lit gaps between the fielders are hits; a ball into a fielder is caught. From Normal up the fielders shift for each batter (the radar shows how)." },
        { action: "Read the pitch:", detail: "each kind leaves its own coloured wake (fastball white, curveball red, slider cyan, changeup green, splitter gold). On Easy and Normal the lens shows its seams and names it.", helpOnly: true },
        { action: "The strike zone:", detail: "the dashed box. A ball that touches it is a strike if you leave it; four wholly outside it are a walk.", helpOnly: true },
        { action: "Timing:", detail: "a perfect swing goes exactly where you aimed; early pulls it, late pushes it, and either takes some distance off.", helpOnly: true },
        { action: "Runners:", detail: "run by themselves. They move up by the hit’s bases, a runner on second scores on a single, and a walk pushes them on.", helpOnly: true },
        { action: "The wall:", detail: "from Normal up the centre fielder climbs it and catches a ball that only just clears it. Aim away from him.", helpOnly: true },
        { action: "The innings ends", detail: "at three outs, when the clock runs out, or once you have ten runs and ten hits or walks.", helpOnly: true },
        { action: "Levels:", detail: "Easy throws fastballs and changeups, names every pitch and closes a timing ring on the ball; Normal adds curveballs, sliders, splitters, a low arm slot, the shifts and the climbing centre fielder; Hard takes the lens away, tunnels pitches and tightens the timing; Expert is quicker again, with a deeper shift and the tightest timing.", helpOnly: true },
        { action: "In Practice,", detail: "look back at any pitch of your innings after it ends.", helpOnly: true },
        { action: "Everyone", detail: "faces the same pitches and shifts in the same order.", helpOnly: true },
      ],
      score: stdHelp(HOMERUN_STD_SPEC_V8),
    } :
    // homerunRev 7 (comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/homerun/design.md). The rev 5 / 6
    // words below stay for a check that pins `homerunPreV7`.
    !dealPinned("homerunPreV7") ? {
      goal: "Bat through one innings: score as many runs as you can before three outs.",
      how: [
        { action: "Swipe the pad to swing", detail: "as the ball arrives; swipe towards a lit gap to place it. Leave it alone to take." },
        { action: "Contact or Power:", detail: "choose before the pitch. Contact has a wider window and hits line drives, Power a narrow one and carries to the wall." },
        { action: "Leave balls outside the zone,", detail: "but take a strike or swing and miss three times and you’re out." },
        { action: "Gaps:", detail: "each batter the fielders shift (the radar shows how). The lit cyan gaps between them are hits; a ball into a fielder is caught." },
        { action: "Read the pitch:", detail: "each kind leaves its own coloured wake (fastball white, curve red, slider cyan, changeup green, splitter gold). On Easy and Normal the lens shows its seams and names it.", helpOnly: true },
        { action: "The strike zone:", detail: "the dashed box. A ball that touches it is a strike if you leave it; four wholly outside it are a walk.", helpOnly: true },
        { action: "Timing:", detail: "a perfect swing goes exactly where you aimed; early pulls it, late pushes it, and either takes some distance off.", helpOnly: true },
        { action: "Runners:", detail: "move up by the hit’s bases, and a runner on second scores on a single. A hit into a lit gap runs for all its bases.", helpOnly: true },
        { action: "The innings ends", detail: "at three outs or when the clock runs out.", helpOnly: true },
        { action: "Levels:", detail: "Easy throws fastballs and changeups, names every pitch and closes a timing ring on the ball; Normal adds curveballs and a shift for each batter; Hard adds sliders and pitches that tunnel, with no lens; Expert a late-dropping splitter, a changing arm slot, a deeper shift and a centre fielder who climbs the wall.", helpOnly: true },
        { action: "Everyone", detail: "faces the same pitches and shifts in the same order.", helpOnly: true },
      ],
      score: stdHelp(HOMERUN_STD_SPEC_V7),
    } : {
      goal: "Bat through one innings: score as many runs as you can before three outs.",
      how: [
        { action: "Pick Contact or Power", detail: "before the pitch: Contact is easier to time, Power goes further." },
        { action: "Swipe to swing", detail: "as the ball reaches you; swipe the way you want to hit it, into a gap." },
        { action: "Leave balls outside the zone,", detail: "but take a strike or swing and miss three times and you’re out." },
        { action: "Hits move your runners round:", detail: "singles, doubles, triples and home runs bring them home." },
        { action: "Read the pitcher:", detail: "his arm and glove in the wind-up show the pitch. A fastball comes in quick and straight, a curveball bends, a changeup floats in slowly. The pitch’s name shows once it’s thrown.", helpOnly: true },
        { action: "The strike zone:", detail: "the dashed box. A pitch that crosses it is a strike if you leave it; four outside it are a walk. Swing at one outside it and you’ll make weak contact.", helpOnly: true },
        { action: "Two strikes:", detail: "protect the plate. A strike you leave now is strike three; a foul doesn’t count as the third.", helpOnly: true },
        { action: "Timing:", detail: "the bat meets the plate a moment after your swipe starts. Perfect timing hits it where you swiped; early pulls it to the left, late pushes it right, and either takes some distance off.", helpOnly: true },
        { action: "Fielders:", detail: "seven of them, each in a pale circle; a ball that comes down in a circle is caught for an out. They shift between pitches, so look for the gap each time. An outfielder near the ball’s line holds a hit to one base less.", helpOnly: true },
        { action: "Runners:", detail: "move up by the hit’s bases, and a runner on second scores on a single. A short single with a runner on first can be a fielder’s choice: the runner out at second.", helpOnly: true },
        { action: "The innings ends", detail: "at three outs or when the clock runs out. Your perfect swings in a row show as a streak.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy pitches are slow and straight, with fewer outside the zone, more time to swing and five outs; Hard pitches are much faster and bend more, with tighter timing and fielders who cover more ground; Expert the fastest pitches, the most bend and the tightest timing.", helpOnly: true },
        { action: "Everyone", detail: "faces the same pitches and fielders in the same order.", helpOnly: true },
      ],
      score: stdHelp(HOMERUN_STD_SPEC_V5),
    },
    // freekickRev 8 (comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/freekick/design.md). The rev 6 / 7
    // words below stay for a check that pins `freekickPreV8`. The agreed gameplay (22 Dec 2026, docs/gameplay/games/freekick.md)
    // deals freekickRev 9.
    // Natural controls (23 Dec 2026): freekickRev 10, flick through the ball.
    // Sports feel (30 Dec 2026): freekickRev 11, draw the shot; a check that pins `sportsPreFeel` reads freekickRev 10's words.
    freekick: !dealPinned("freekickPreV8") && !dealPinned("sportsPreFeel") ? {
      goal: "Score ten free kicks past the wall and the keeper.",
      how: [
        { action: "Draw your shot from the ball:", detail: "it goes where the line ends." },
        { action: "Bow the line", detail: "to bend it round the wall. Draw it fast to hit it hard." },
        { action: "Aim for a top corner:", detail: "either one pays more." },
        { action: "The line:", detail: "put a finger on the ball and draw to the goal. A sight above your finger shows where the ball will cross, and the line shows its whole path, wind and bend included. Lift to shoot. Come back to the ball to call it off.", helpOnly: true },
        { action: "Pace:", detail: "a quick line is a hard shot, a slow one is softer. It never changes where the ball goes, only how long the keeper has.", helpOnly: true },
        { action: "The wall:", detail: "a line over it is chipped over, which takes pace off. Bend it round and it keeps its pace. The path turns red where the wall would stop it.", helpOnly: true },
        { action: "Low drive:", detail: "end the line on the grass or at the foot of the goal and the ball skims along it. It goes under a wall that jumps; the path shows which do.", helpOnly: true },
        { action: "Direct or Short pass:", detail: "tap a plate on the grass before each kick. On a pass the ball is rolled to one side; draw your line and lift as the gold ring closes. Too early or too late and it skews wide.", helpOnly: true },
        { action: "The keeper dives", detail: "for where the ball is going. If it touches his gloves or body it’s saved, so go where he isn’t, and go there fast.", helpOnly: true },
        { action: "He reads you:", detail: "he stands toward the side of your last shot that reached the goal, scored or saved. Look where he is before you draw.", helpOnly: true },
        { action: "Top corners:", detail: "a ring marks each upper corner on every kick. In through either is a top corner. A line that ends near one is drawn into it.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a wall of three, big corners, more time to meet the pass and a slow keeper who doesn’t read you. Normal has a wall of four with one late jumper, a light wind, a defender closing on the pass and a keeper who reads your last shot. Hard adds rain (less bend), a wall of five, wider kicks and a keeper who reads your last two and feints. Expert has the widest and longest kicks, the smallest corners, the quickest keeper and the strongest wind.", helpOnly: true },
        { action: "At time,", detail: "a shot already drawn or in the air still counts.", helpOnly: true },
        { action: "Everyone", detail: "faces the same kicks, walls, winds and keepers.", helpOnly: true },
      ],
      score: liveStdHelp("freekick"),
    } : !dealPinned("freekickPreV8") ? {
      goal: "Score ten free kicks past the wall and the keeper.",
      how: [
        { action: "Flick through the ball:", detail: "the flick is the shot." },
        { action: "Start low", detail: "to lift it. Curve the flick to bend it." },
        { action: "Aim for a top corner:", detail: "either one pays more." },
        { action: "The flick:", detail: "the ball goes the way you flick, and a faster flick hits it harder. A slow flick, or one that misses the ball, does nothing.", helpOnly: true },
        { action: "Where you strike it:", detail: "start under the ball to lift it over the wall, on its middle or top to drive it low. Strike it off centre and it bends the other way.", helpOnly: true },
        { action: "Bend:", detail: "curve the flick out and back and the ball does the same, round the wall and in.", helpOnly: true },
        { action: "Direct or Short pass:", detail: "tap a plate on the grass before each kick. On a pass the ball is rolled to one side; flick through it as the gold ring closes. Too early or too late and it skews wide.", helpOnly: true },
        { action: "The keeper dives", detail: "for where the ball is going. If it touches his gloves or body it’s saved, so go past his reach or beat him with pace.", helpOnly: true },
        { action: "He reads you:", detail: "he leans toward the side of your last shot that reached the goal, scored or saved. Change sides, or go where he can’t reach.", helpOnly: true },
        { action: "Top corners:", detail: "a ring marks each upper corner on every kick. In through either is a top corner.", helpOnly: true },
        { action: "The wall", detail: "jumps on some kicks as the ball is struck. A low shot goes under it.", helpOnly: true },
        { action: "Wind:", detail: "on a windy kick two gold flags fly over the net. They point the way the ball will drift, and stand further out in a stronger wind.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a wall of three, big corners, more time to meet the pass and a slow keeper who doesn’t read you. Normal has a wall of four with one late jumper, a light wind, a defender closing on the pass and a keeper who reads your last shot. Hard adds rain (less curl), a wall of five, wider kicks and a keeper who reads your last two and feints. Expert has the widest and longest kicks, the smallest corners, the quickest keeper and the strongest wind.", helpOnly: true },
        { action: "At time,", detail: "a ball already in the air still counts.", helpOnly: true },
        { action: "Everyone", detail: "faces the same kicks, walls, winds and keepers.", helpOnly: true },
      ],
      score: liveStdHelp("freekick"),
    } : {
      goal: "Score ten free kicks past the wall and the keeper.",
      how: [
        { action: "Draw the shot", detail: "from the ball to where it goes: bend it to curl, keep it straight to drive, flick the end to dip." },
        { action: "Read the flag:", detail: "the wind carries the ball, so aim off or bend against it." },
        { action: "Hold the bar, release in the gold:", detail: "above the gold flies high, below it comes in low and slow." },
        { action: "Beat the wall and the keeper", detail: "for skill shots: under a jumping wall, dipped over it, round it, or to the keeper’s open side." },
        { action: "Strikes:", detail: "a curler bends round the wall; a driven shot keeps low and fast, with little bend (under a jumping wall’s feet); a dipping shot carries no bend and drops sharply past the wall, and the keeper reads it late.", helpOnly: true },
        { action: "The keeper", detail: "leans before each kick: he gets across quicker to the side he leans, slower to the other.", helpOnly: true },
        { action: "The wall", detail: "jumps on some kicks: drive it low underneath, or dip it over.", helpOnly: true },
        { action: "Gold targets:", detail: "top corners or the bar; the corner rings shrink kick by kick.", helpOnly: true },
        { action: "Redraw the shot", detail: "as often as you like until you press the bar: the marker shows where it goes in still air, dots show the bend, the chip names the strike. The bar’s needle sweeps up and back, the same speed every time.", helpOnly: true },
        { action: "Each kick", detail: "has its own spot, 18 to 32 yards out and up to 35° either side, a wall of 3 to 5 and its own wind.", helpOnly: true },
        { action: "Placement:", detail: "a goal further from the keeper is worth a little more.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy has a 2-man wall, a wider gold zone, a slow keeper and no wind; Hard a 5-man wall that jumps on 5 kicks, a narrower gold zone, a quicker keeper and wind; Expert a 7-man wall that jumps on 8 kicks, the quickest keeper and the strongest wind.", helpOnly: true },
        { action: "Everyone", detail: "faces the same kicks, walls, winds and keepers.", helpOnly: true },
      ],
      score: stdHelp(FREEKICK_V6_STD_SPEC),
    },
    // racingRev 6 (22 Dec 2026, the agreed gameplay decisions); racingRev 5's words stay for a check that pins `racingPreAgreed`.
    racing: !(dealPinned("racingPreAgreed") || dealPinned("racingPreFive")) ? {
      goal: "Finish two laps before everyone else.",
      how: [
        { action: "Five red lights:", detail: "go when they go out." },
        { action: "Press low on the screen:", detail: "a stick appears under your thumb. Left and right steer, push up to go, pull down to brake." },
        ...(dealPinned("arcadePreDifficulty") ? [] : [{ action: "Keep your speed through a sharp corner,", detail: "without touching the gravel, and the car surges out of it. The gold mark on the speed dial is the speed to keep." }]),
        { action: "The push button:", detail: "one two-second burst of extra speed a race. It pulses along the pit straight, when you can use it; braking ends it early." },
        { action: "The lane:", detail: "each circuit has a shorter way round one bend. Miss its opening and you lose more than it saves." },
        dealPinned("arcadePreDifficulty") ? { action: "Stay on the tarmac:", detail: "grass and walls cost time." } : { action: "Brake before sharp corners:", detail: "run wide and the gravel drags you to a crawl. Your tyres stay dusty and slow until the dial turns white again." },
        { action: "The start:", detail: "the car waits on its grid spot while five red lights come on, one a second. When they all go out, the race clock starts.", helpOnly: true },
        { action: "Steering", detail: "is gentle near the middle of the stick and turns the wheels smoothly; push it right out for full lock. Let go to coast.", helpOnly: true },
        { action: "PUSH", detail: "is ready from the last corner of lap 1, and again on the run to the flag if you have not used it. It holds the throttle down for you." + (dealPinned("arcadePreDifficulty") ? "" : " Tap it while you brake and it goes as you let the brake go."), helpOnly: true },
        { action: "The three circuits", detail: "and their lanes: Sunset Park’s Park cut (left, at the first hairpin), Harbour Run’s Dockside lane (right, at the third long bend) and Ridge Loop’s Mountain tunnel (right, after the second hairpin).", helpOnly: true },
        { action: "In a lane", detail: "a barrier stands between you and the road until the exit. Steer in before it starts and back out where it ends.", helpOnly: true },
        { action: "Corner speed signs:", detail: "the red-ringed sign before a sharp corner shows the speed it can be taken at. Braking boards (150, 100, 50) count down to it.", helpOnly: true },
        dealPinned("arcadePreDifficulty") ? { action: "The gravel", detail: "slows the car to about two thirds of its speed; back on the tarmac it picks up faster.", helpOnly: true } : { action: "The gravel", detail: "slows the car a little more every moment you are on it, so a wheel over the edge costs a second or two and a long slide costs several. Back on the tarmac the dial stays red while the dusty tyres pull slowly.", helpOnly: true },
        { action: "The ring", detail: "at the top right shows your lap and how much of it is done, a quarter at a time. The dial at the bottom left is your speed.", helpOnly: true },
        { action: "Ghost cars", detail: "show the other players in the room. They can’t touch you and passing them scores nothing.", helpOnly: true },
        { action: "Everyone", detail: "races the same track. The faster finish wins; anyone still out at 90 s is placed by how far they got.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy has a wider road, braking points painted before each sharp corner and gravel that keeps 80 % of your speed; Hard a narrower road and lane and gravel that keeps half your speed; Expert the narrowest road and lane, tighter hairpins (Ridge Loop keeps its own), gravel that keeps about a third of your speed and only the corner speed signs to help." : "Easy has a wider road, a slower gold mark, braking points painted before each sharp corner and gravel that lets go sooner; Hard a longer race, a narrower road and lane, a higher gold mark and gravel that sticks for longer; Expert the longest race, the narrowest road and lane, tighter hairpins (Ridge Loop keeps its own), the highest gold mark, the most costly gravel and walls, and no braking boards or racing line.", helpOnly: true },
      ],
      score: liveStdHelp("racing"),
    } : {
      goal: "Drive two laps as fast and as cleanly as you can.",
      how: [
        { action: "Five red lights:", detail: "go when they go out." },
        { action: "Joystick:", detail: "left and right steer, push up to go, pull down to brake." },
        { action: "Corner speed signs:", detail: "the red-ringed sign before a sharp corner shows the speed it can be taken at." },
        { action: "Stay on the tarmac:", detail: "grass and walls cost time." },
        { action: "The start:", detail: "the car waits on its grid spot while five red lights come on, one a second. When they all go out, the race clock starts.", helpOnly: true },
        { action: "Steering", detail: "is gentle near the middle of the stick and turns the wheels smoothly; push it right out for full lock. Let go to coast.", helpOnly: true },
        { action: "Clean sectors:", detail: "the bars on the right light for each sector with no wall or grass contact.", helpOnly: true },
        { action: "Braking boards", detail: "(150, 100, 50) count down to the tightest corners. The sign before them is the corner’s speed in km/h: be at it by the turn-in and full lock holds the corner.", helpOnly: true },
        { action: "The gravel", detail: "slows the car to about two thirds of its speed; back on the tarmac it picks up faster.", helpOnly: true },
        { action: "Ghost cars", detail: "show the other players in the room. They can’t touch you and passing them scores nothing.", helpOnly: true },
        { action: "Three circuits:", detail: "Sunset Park, Harbour Run and Ridge Loop. The round’s circuit is named on the grid; each has its own par pace for full pace points.", helpOnly: true },
        { action: "Everyone", detail: "races the same track.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy has a wider road, braking points painted before each sharp corner and gravel that keeps 80 % of your speed; Hard a narrower road, closer tyre walls and gravel that keeps half your speed; Expert the narrowest road, tighter hairpins (Ridge Loop keeps its own), gravel that keeps about a third of your speed and only the corner speed signs to help.", helpOnly: true },
      ],
      score: liveStdHelp("racing"),
    },
    // The Sports group (30 Oct 2026; docs/arcade-standard/minigolf.md, pool.md, curling.md): on the arcade scoring
    // standard from their first stamps.
    // golfRev 7 (23 Dec 2026, the club strikes the ball); golfRev 6's words stay for a check that pins `minigolfPreClub`,
    // golfRev 5's for one that pins `minigolfPreAgreed`.
    minigolf: !dealPinned("minigolfPreAgreed") && !dealPinned("minigolfPreClub") ? {
      goal: "Hole all five holes in as few strokes as you can.",
      how: [
        { action: "Pull back from the ball", detail: "to aim and set the power; let go and the club swings down and strikes the ball." },
        { action: "Putt or Chip:", detail: "choose at the foot of the screen. A chip flies over water, sand and low walls, then rolls on." },
        { action: "Par", detail: "is the hole’s target, shown at the top. Hole out in that many strokes or fewer for the full score." },
        { action: "Landing pads:", detail: "chip onto them. The bright green pad bounces the ball high over walls and buildings; the patch of long dark grass stops it dead; the blue pad kicks it the way its arrow points.", helpOnly: true },
        { action: "The map button,", detail: "top right, shows the whole hole; tap it to open the plan and tap anywhere to close it.", helpOnly: true },
        { action: "The ring round the ball", detail: "fills with your power, and the dots show the way: a putt’s run to its first bounce, a chip’s to where it lands. On Hard and Expert only the first part shows.", helpOnly: true },
        { action: "Slopes:", detail: "pale arrows on the grass point the way the ground pulls the ball. The stripes bend over every bump.", helpOnly: true },
        { action: "The last two holes", detail: "roll on uneven ground: gentle mounds push the ball away, hollows pull it in.", helpOnly: true },
        { action: "Windmills:", detail: "the sails turn across the doorway. The club takes a tenth of a second to reach the ball, so let go just before the gap opens; a sail knocks the ball back. A chip meets them too.", helpOnly: true },
        { action: "Tunnels:", detail: "roll into the dark hole ringed in red and the ball pops out of the one ringed in blue. Some holes have two, to different places.", helpOnly: true },
        { action: "Loop-the-loops:", detail: "roll in hard enough and the ball goes round and out of the far end; too slow and it rolls back out.", helpOnly: true },
        { action: "Bridges", detail: "cross the water; bowls round the cup gather a ball in.", helpOnly: true },
        { action: "Sand", detail: "slows a rolling ball hard and stops a chip dead; castle gates have one archway; the striped curved walls carry the ball round.", helpOnly: true },
        { action: "Water:", detail: "one stroke added, and the ball goes back where you played it from.", helpOnly: true },
        { action: "Levels:", detail: "Easy allows par + 4 strokes and slower sails; Normal par + 3; Hard par + 3, extra hazards, smaller landing pads and a shorter aim line; Expert par + 2, faster sails, the smallest pads and the shortest line. The ground plays the same at every level.", helpOnly: true },
        { action: "Par is what a strong player scores on the hole", detail: "at the level (never below the best route we proved), so a missed line can still be made up with a chip, a bank or a shortcut.", helpOnly: true },
        { action: "When time runs out,", detail: "a stroke already let go is played out and counts. An unfinished hole pays by how close the ball lies.", helpOnly: true },
        { action: "Every round is five holes", detail: "from a bank of proven holes, the same five for everyone. On Normal they hold every surface, obstacle and shortcut between them.", helpOnly: true },
      ],
      score: liveStdHelp("minigolf"),
    } : !dealPinned("minigolfPreAgreed") ? {
      goal: "Hole all five holes in as few strokes as you can.",
      how: [
        { action: "Pull back from the ball", detail: "to aim and set the power; let go to play the shot." },
        { action: "Putt or Chip:", detail: "choose at the foot of the screen. A chip flies over water, sand and low walls, then rolls on." },
        { action: "Par for each hole", detail: "is shown at the top; hole out in par or better for the full score." },
        { action: "Landing pads:", detail: "chip onto them. A spring bounces the ball high over walls and buildings, the shortcut; a dark rubber pad stops it dead; a gold plate kicks it the way its arrow points.", helpOnly: true },
        { action: "The map button,", detail: "top right, shows the whole hole; tap it to open the plan and tap anywhere to close it.", helpOnly: true },
        { action: "The power meter and the dots", detail: "show the power and the aim: a putt's dots run to its first bounce, ringed in gold; a chip's arc to where it lands.", helpOnly: true },
        { action: "Slopes:", detail: "the light and the mowing stripes show the ground. A lit face rises towards the top left; the stripes bend over every bump.", helpOnly: true },
        { action: "The last two holes", detail: "roll on uneven ground: gentle mounds push the ball away, hollows pull it in.", helpOnly: true },
        { action: "Windmills:", detail: "the sails turn across the doorway. Wait for the gap, then putt through; a sail knocks the ball back. A chip meets them too.", helpOnly: true },
        { action: "Tunnels:", detail: "roll over a dark hole and the ball pops out of the outlet ringed in the same colour. Some holes have two, to different places.", helpOnly: true },
        { action: "Loop-the-loops:", detail: "roll in hard enough and the ball goes round and out of the far end; too slow and it rolls back out.", helpOnly: true },
        { action: "Bridges", detail: "cross the water; bowls round the cup gather a ball in.", helpOnly: true },
        { action: "Sand", detail: "slows a rolling ball hard and stops a chip dead; castle gates have one archway; the striped curved walls carry the ball round.", helpOnly: true },
        { action: "Water:", detail: "one stroke added, and the ball goes back where you played it from.", helpOnly: true },
        { action: "Levels:", detail: "Easy allows par + 4 strokes and slower sails; Normal par + 3; Hard par + 3, extra hazards, smaller landing pads and a shorter aim line; Expert par + 2, faster sails, the smallest pads and the shortest line. The ground plays the same at every level.", helpOnly: true },
        { action: "Par is what a strong player scores on the hole", detail: "at the level (never below the best route we proved), so a missed line can still be made up with a chip, a bank or a shortcut.", helpOnly: true },
        { action: "When time runs out,", detail: "a ball already moving finishes its roll and counts. An unfinished hole pays by how close the ball lies.", helpOnly: true },
        { action: "Every round is five holes", detail: "from a bank of proven holes, the same five for everyone. On Normal they hold every surface, obstacle and shortcut between them.", helpOnly: true },
      ],
      score: stdHelp(MINIGOLF_STD_SPEC_V8),
    } : {
      goal: "Hole all five holes in as few strokes as you can.",
      how: [
        { action: "Pull back from the ball", detail: "to aim and set the power; let go to play the shot." },
        { action: "Putt or Chip:", detail: "choose at the foot of the screen. A chip flies over water, sand and low walls, then rolls on." },
        { action: "Par for each hole", detail: "is shown at the top; beat it for a bonus." },
        { action: "Landing pads:", detail: "chip onto them. A spring bounces the ball high over walls and buildings, the shortcut; a dark rubber pad stops it dead; a gold plate kicks it the way its arrow points.", helpOnly: true },
        { action: "The map button,", detail: "top right, shows the whole hole; tap it to open the plan and tap anywhere to close it.", helpOnly: true },
        { action: "The power meter and the dots", detail: "show the power and the aim: a putt's dots run to its first bounce, ringed in gold; a chip's arc to where it lands.", helpOnly: true },
        { action: "Slopes:", detail: "the light and the mowing stripes show the ground. A lit face rises towards the top left; the stripes bend over every bump.", helpOnly: true },
        { action: "The last two holes", detail: "roll on uneven ground: gentle mounds push the ball away, hollows pull it in.", helpOnly: true },
        { action: "Windmills:", detail: "the sails turn across the doorway. Wait for the gap, then putt through; a sail knocks the ball back. A chip meets them too.", helpOnly: true },
        { action: "Tunnels:", detail: "roll over a dark hole and the ball pops out of the outlet ringed in the same colour. Some holes have two, to different places.", helpOnly: true },
        { action: "Loop-the-loops:", detail: "roll in hard enough and the ball goes round and out of the far end; too slow and it rolls back out.", helpOnly: true },
        { action: "Bridges", detail: "cross the water; bowls round the cup gather a ball in.", helpOnly: true },
        { action: "Sand", detail: "slows a rolling ball hard and stops a chip dead; castle gates have one archway; the striped curved walls carry the ball round.", helpOnly: true },
        { action: "Water:", detail: "one stroke added, and the ball goes back where you played it from.", helpOnly: true },
        { action: "Levels:", detail: "Easy allows par + 4 strokes and slower sails; Normal par + 3; Hard par + 3, extra hazards, stronger slopes and a shorter aim line; Expert par + 2, faster sails, the steepest slopes and the shortest line.", helpOnly: true },
        { action: "Par is what a strong player scores on the hole", detail: "at the level (never below the best route we proved), so a birdie takes a sharper line or a shortcut.", helpOnly: true },
        { action: "Every round is five holes", detail: "from a bank of proven holes, the same five for everyone.", helpOnly: true },
      ],
      score: stdHelp(MINIGOLF_STD_SPEC_V5),
    },
    // poolRev 9 (23 Dec 2026, the one cue action); poolRev 8's words (22 Dec 2026, the agreed gameplay decisions) stay for a
    // check that pins `poolPreCue`, and poolRev 7's for one that pins `poolPreAgreed`.
    pool: !dealPinned("poolPreCue") && !dealPinned("poolPreAgreed") && !dealPinned("poolPreZones") ? {
      goal: "Pot your spots or stripes, then the black.",
      how: [
        { action: "Your set:", detail: "each table deals you spots or stripes; the tray at the bottom shows which, the ones you have potted as small gold dots. The black stays locked until they’re down." },
        { action: "Drag to aim:", detail: "a slow drag turns the cue finely, a fast one swings it round." },
        { action: "Take hold of the cue,", detail: "pull it back for power and push it through the cue ball to shoot." },
        { action: "Spin:", detail: "place the red dot on the small cue ball, bottom right: high to follow, low to draw back, left or right for side." },
        { action: "Leave a next pot:", detail: "pot one of yours and stop the cue ball where any of your balls has a clear, straight way to a pocket. It scores Position points, five times." },
        { action: "Your balls first:", detail: "hitting the other set first, potting one of theirs or touching no ball at all is a foul. It costs 5 points (8 on Hard, 10 on Expert)." },
        { action: "What counts as a next pot:", detail: "nothing between the cue ball and the ball, nothing between the ball and the pocket, no cushion needed. The ball is ringed when you leave one. After your last ball, it is the black.", helpOnly: true },
        { action: "Tap the table", detail: "to point the cue straight at that spot.", helpOnly: true },
        { action: "The aim line", detail: "runs to the first ball it hits and marks where the cue ball will meet it.", helpOnly: true },
        { action: "Power", detail: "is how far you pull, not how fast you push. The gauge at the bottom shows it.", helpOnly: true },
        { action: "To put the cue down,", detail: "let go without pushing, or touch with a second finger. Nothing is played.", helpOnly: true },
        { action: "Two views:", detail: "where your phone shows the table from behind the cue ball, pinch in or tap the gold button to rise above the whole table, and spread or tap again to come back down. You can aim and shoot from both.", helpOnly: true },
        { action: "The red dot", detail: "goes back to the middle after every shot. Side bends the bounce off a cushion.", helpOnly: true },
        { action: "Cue ball potted:", detail: "a scratch; it comes back to its spot and costs you 5 seconds.", helpOnly: true },
        { action: "The black is last:", detail: "it counts only once your seven are down (Easy: five).", helpOnly: true },
        { action: "The black too early", detail: "(before then) ends your run with no black points.", helpOnly: true },
        { action: "When time runs out,", detail: "a shot already played rolls to its end and counts. Everything you potted stays.", helpOnly: true },
        { action: "Every layout is proved clearable", detail: "without a miss, with full Position points. The same table and set for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy needs five of your seven before the black, runs the object ball’s line all the way and a foul costs 5; Normal needs all seven and shows a shorter line; Hard packs the balls tighter, shortens the line again and a foul costs 8; Expert is the tightest, with only the line to the first ball, and a foul costs 10.", helpOnly: true },
      ],
      score: liveStdHelp("pool", "Each foul costs 5 (Hard 8, Expert 10)."),
    } : !dealPinned("poolPreAgreed") && !dealPinned("poolPreZones") ? {
      goal: "Pot your seven, spots or stripes, then the black, without a miss.",
      how: [
        { action: "Your set:", detail: "each table deals you spots or stripes; the chip top left shows which, the ones you have potted faded. The black stays locked until they’re down." },
        { action: "Drag anywhere on the table", detail: "to turn the cue round the cue ball; drag further from the ball for finer aim." },
        { action: "Pull the cue back", detail: "on the power bar at the bottom and let go to shoot." },
        { action: "Leave a next pot:", detail: "pot one of yours and stop the cue ball where any of your balls has a clear, straight way to a pocket. It scores Position points, five times." },
        { action: "Your balls first:", detail: "hitting the other set first, potting one of theirs or touching no ball at all is a foul (−10)." },
        { action: "What counts as a next pot:", detail: "nothing between the cue ball and the ball, nothing between the ball and the pocket, no cushion needed. The ball is ringed when you leave one. After your last ball, it is the black.", helpOnly: true },
        { action: "Tap the table", detail: "to point the cue straight at that spot.", helpOnly: true },
        { action: "The aim line", detail: "runs to the first ball it hits and ends in a ghost ball, where the cue ball will meet it.", helpOnly: true },
        { action: "Power:", detail: "the further you pull the cue, the harder the shot; the bar shows it in %.", helpOnly: true },
        { action: "Spin:", detail: "tap the spin ball, bottom right, and place the red dot anywhere on it: high for top spin (follow), low for back spin (draw, which pulls the cue ball back), left or right for side, which bends the bounce off a cushion.", helpOnly: true },
        { action: "Cue ball potted:", detail: "a scratch; it comes back to its spot and costs you 5 seconds.", helpOnly: true },
        { action: "The black is last:", detail: "it counts only once your seven are down (Easy: five).", helpOnly: true },
        { action: "The black too early", detail: "(before then) ends your run with no black points.", helpOnly: true },
        { action: "When time runs out,", detail: "a shot already played rolls to its end and counts. Everything you potted stays.", helpOnly: true },
        { action: "Every layout is proved clearable", detail: "without a miss, with full Position points. The same table and set for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy needs five of your seven before the black, runs the object ball’s line all the way and a foul costs 5; Normal needs all seven, shows a shorter line and a foul costs 10; Hard packs the balls tighter and shortens the line again; Expert is the tightest, with only the ghost ball, and a foul costs 15.", helpOnly: true },
      ],
      score: liveStdHelp("pool", "Each foul costs 10 (Easy 5, Expert 15)."),
    } : {
      goal: "Pot your seven, spots or stripes, then the black, without a miss.",
      how: [
        { action: "Your set:", detail: "each table deals you spots or stripes; the chip top left shows which, the ones you have potted faded. The black stays locked until they’re down." },
        { action: "Drag anywhere on the table", detail: "to turn the cue round the cue ball; drag further from the ball for finer aim." },
        { action: "Pull the cue back", detail: "on the power bar at the bottom and let go to shoot." },
        { action: "Position zones:", detail: "a ring on the cloth shows where to leave the cue ball for the ball it names (ringed in gold). Pot one of yours and stop the cue ball in the ring for Position points." },
        { action: "Your balls first:", detail: "hitting the other set first, potting one of theirs or touching no ball at all is a foul (−5)." },
        { action: "Tap the table", detail: "to point the cue straight at that spot.", helpOnly: true },
        { action: "The aim line", detail: "runs to the first ball it hits and ends in a ghost ball, where the cue ball will meet it.", helpOnly: true },
        { action: "Power:", detail: "the further you pull the cue, the harder the shot; the bar shows it in %.", helpOnly: true },
        { action: "Spin:", detail: "tap the spin ball, bottom right, and place the red dot anywhere on it: high for top spin (follow), low for back spin (draw, which pulls the cue ball back), left or right for side, which bends the bounce off a cushion.", helpOnly: true },
        { action: "Cue ball potted:", detail: "a scratch; it comes back to its spot and costs you 5 seconds.", helpOnly: true },
        { action: "The black is last:", detail: "it counts only once your seven are down (Easy: five).", helpOnly: true },
        { action: "The black too early", detail: "(before then) ends your run with no black points.", helpOnly: true },
        { action: "Every layout is proved clearable", detail: "without a miss, with full Position points. The same table and set for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy runs the object ball's path all the way, opens the black once 5 of your 7 are down and a foul costs 3; Normal is as above; Hard: a foul costs 8; Expert: a foul costs 10.", helpOnly: true },
      ],
      score: stdHelp(poolStdSpecFor(7), "Each foul costs 5."),
    },
    curling: {
      goal: "Stop your stones nearer the centre than the reds.",
      how: [
        { action: "Drag to aim:", detail: "the gold ghost stone moves with your finger from wherever you touch the ice, and the gold dots show its way there." },
        { action: "Push up from below", detail: "to throw. How far you push sets the power, not how fast. Reach the white mark and let go, and the stone is thrown to the ghost." },
        { action: "Hold the ice to sweep", detail: "while your stone runs. Frost slows it unless you sweep through it. The ring shows where it will stop: let go when it reaches the gold ring." },
        { action: "Before each throw", detail: "the line at the top says what this stone is for, and the green ring on the ice shows where to put it. Your clock waits while you read." },
        { action: "The red team throws", detail: "once, after your 2nd stone. A red ribbon shows its path first; your clock is stopped.", helpOnly: true },
        { action: "Your four stones", detail: "each score by how close to the centre (the button) they come to rest, up to 35, whatever happens to them later. One that misses the rings still scores a little.", helpOnly: true },
        { action: "The final house:", detail: "each of your stones nearer the button than every red in the house adds 20, up to three. With no red in the house every stone of yours in it counts; one exactly as near as a red does not.", helpOnly: true },
        { action: "Your 100 seconds", detail: "run only while you aim, from three seconds after the last stone stops. They stand still while any stone runs.", helpOnly: true },
        { action: "The frost", detail: "is the same for everyone, and there is more of it as the round goes on: one band on most Easy stones, up to four on Expert’s last. Swept clean, it does not slow the stone at all.", helpOnly: true },
        { action: "Sweeping clean ice", detail: "carries the stone a little further and straighter. Nothing pulls a long stone back, except frost you leave alone.", helpOnly: true },
        { action: "The power bar:", detail: "the pale blue part stops in the house and the white mark is always the same push. Past it is takeout weight. Slide back down and let go to aim again: nothing is thrown.", helpOnly: true },
        { action: "The button at the bottom left", detail: "changes which side the stone curls to. Drag the stone sideways to change where it starts.", helpOnly: true },
        { action: "Red-handled stones", detail: "are the red team’s: two start in the house, the same for everyone.", helpOnly: true },
        { action: "A stone short of the far hog line,", detail: "or through the back or the sides, is out of play.", helpOnly: true },
        // D6 levels (27 Nov 2026), curlRev 5's red team (Dec 2026), curlRev 9's frost: what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Every level has 2 reds in the house and 1 thrown. Easy: they sit further from the centre, with less frost; Hard: closer than Normal, more frost, and a third of the stone’s way shown; Expert: the closest and the hardest frost, with no way shown, no pale blue part and no ring while the stone runs. On Easy the gold stone starts on the green ring.", helpOnly: true },
      ],
      score: liveStdHelp("curling"),
    },
    // pinRev 11 (the gameplay build, 22 Dec 2026): calls, combinations and eight objectives, no Overcharge.
    // pinRev 12: the same rules on the taller table, the objectives lit on it.
    pinball: {
      goal: "Light every goal on the table.",
      how: [
        { action: "Hold either side", detail: "to flip. Pull down to launch." },
        { action: "The side you pull", detail: "lights that ramp: make it." },
        { action: "Then the other ramp", detail: "in time: a combination." },
        { action: "Hold the left or right half", detail: "of the screen to raise that flipper; two thumbs raise both.", helpOnly: true },
        { action: "Skill shot:", detail: "while a ball waits, put a thumb anywhere on the table, pull down and let go: how far you pull is the power, and the ball waits until you do. A short pull drops it into Z, a full one into J. Let go on the flashing letter for a skill shot. Slide back up before letting go to cancel. On a keyboard, down and up move the pull a letter at a time, then a flipper key launches.", helpOnly: true },
        { action: "Calls:", detail: "pull on the left half of the table to light the left ramp, on the right half to light the right one. A second thumb on the other half launches without a call. The lit ramp has a green lamp by it: make that ramp for a called ramp, and then the other one lights.", helpOnly: true },
        { action: "Combinations:", detail: `follow one ramp with the other while the bar under the lamp lasts (${PIN_BUILD_LEVELS.easy.comboS} seconds on Easy, ${PIN_BUILD_LEVELS.normal.comboS} on Normal, ${PIN_BUILD_LEVELS.hard.comboS} on Hard, ${PIN_BUILD_LEVELS.expert.comboS} on Expert). The first one you make pays the most, and the other way round pays once more. Locking a ball keeps your call and its time; losing the ball ends them.`, helpOnly: true },
        { action: "Multiball:", detail: `a ramp lights the lock; with it lit, each ramp sinks the ball in the lock hole and a new one comes up. The third releases all three for ${PIN_BUILD_LEVELS.normal.multiS} seconds. Calls rest until it ends. A ball lost while another is in play costs nothing.`, helpOnly: true },
        { action: "Jackpots:", detail: "in multiball, hit the target behind the drop targets from below. One is enough to light the goal.", helpOnly: true },
        { action: "J-O-U-L-Z lanes:", detail: "a ball through a lane lights its letter, and letters stay lit from ball to ball. Each flipper press shifts them, so line a dark one up under the ball.", helpOnly: true },
        { action: "The rest of the table", detail: `counts too: pink bumpers, yellow slingshots, the spinner in the left lane and locked balls, up to ${PIN_BUILD_TUNING.tableEach} points from any one of them. The orange drop targets each pay once.`, helpOnly: true },
        { action: "Ball bonus:", detail: `when the run ends, a run that lost no ball earns ${PIN_BUILD_KEPT[0]} points, ${PIN_BUILD_KEPT[1]} if you lost one and ${PIN_BUILD_KEPT[2]} if you lost two. A ball that comes back on the ball save is not lost.`, helpOnly: true },
        { action: "A ball between the flippers drains.", detail: "Hold a flipper up to catch the ball on it, then let go and flip again to aim.", helpOnly: true },
        { action: "The run ends", detail: "when every goal is lit, your last ball drains or 115 seconds are up. The eight lights in the middle of the table show how far each goal has got.", helpOnly: true },
        { action: "Levels:", detail: `Easy has the longest flippers and the most time for a combination; Hard shorter flippers and a steeper table; Expert shorter still and the least time. Every level has ${PIN_BUILD_LEVELS.normal.balls} balls. A ball lost in its first ${PIN_BUILD_LEVELS.normal.saveS} seconds comes back (${PIN_BUILD_LEVELS.easy.saveS} on Easy, ${PIN_BUILD_LEVELS.hard.saveS} on Hard, ${PIN_BUILD_LEVELS.expert.saveS} on Expert).`, helpOnly: true },
      ],
      score: liveStdHelp("pinball"),
    },
    // Cards & Board (30 Oct 2026): born on the arcade scoring standard; the SCORE text comes from each game's spec.
    freecell: {
      goal: "Get all 36 cards home in few moves, in two minutes.",
      how: [
        { action: "Ace to 9", detail: "in each suit: 36 cards in eight columns.", normalOnly: true },
        { action: "Tap a card", detail: "to move it (and the run on it) to its best spot." },
        { action: "Drag a card", detail: "to put it on a particular pile.", helpOnly: true },
        { action: "Build down", detail: "in alternating colours; home piles build up by suit from the Ace." },
        { action: "Undo and Reset", detail: "are the buttons under the columns: Undo takes back the last move (as often as you like), Reset deals the cards back out (it asks first). Each costs one move and your earlier moves still count; the clock runs on." },
        { action: "Five free cells", detail: "each hold one card. Empty cells and columns let you move longer runs at once.", helpOnly: true, normalOnly: true },
        { action: "When no card can move,", detail: "Undo and Reset light up.", helpOnly: true },
        { action: "Hold a run", detail: "and the free cells it needs light gold, or coral if there are too few. A run moved together is one move.", helpOnly: true },
        { action: "Safe cards fly home by themselves:", detail: "aces and twos, and a card whose lower cards of the other colour are home. They are not counted as moves, and nor is a tap that moves nothing.", helpOnly: true },
        { action: "Hints", detail: "are for Practice only: the Hint button there lights one good move.", helpOnly: true },
        { action: "The count between the buttons", detail: "is your moves and par, the fewest moves we found for this deal.", helpOnly: true },
        { action: "One deal for everyone,", detail: "always solvable.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy deals 28 cards with 5 free cells; Normal 36 cards with 5; Hard 40 cards with 4; Expert 44 cards with 2. Undo and Reset cost the same on every level.", helpOnly: true },
      ],
      score: liveStdHelp("freecell"),
    },
    // tripeaksRev 8 (22 Dec 2026, docs/gameplay/games/tripeaks.md): the park, no Overcharge; the rounds before keep their help.
    tripeaks: !dealPinned("tripeaksPrePark") && !dealPinned("tripeaksPreStock") && !dealPinned("tripeaksPreTable") && !dealPinned("tripeaksPreOvercharge") && tripeaksEaseDealt() ? {
      goal: "Clear the three peaks in long runs, with few stock cards.",
      how: [
        { action: "Tap an uncovered card", detail: dealPinned("arcadePreDifficulty") ? "one higher or lower than the discard. Change direction as you like; an Ace goes with a King and a Two." : "one higher or lower than the discard, up or down as you like; an Ace goes with a King and a Two. Look ahead: a long run scores far more than the same cards in short ones." },
        { action: "Tap the stock", detail: dealPinned("arcadePreDifficulty") ? "when you are stuck: the next stock card is face up, so you can plan for it. Drawing it ends your run of cards." : "when you are stuck: the next three stock cards show above it, the first to come lowest, so you can plan for them. Drawing one ends your run of cards." },
        { action: "Park one card a game:", detail: "tap the empty slot, then any uncovered card (or drag it to the slot). Your run carries on, no longer and no shorter." },
        { action: "Play the parked card", detail: "one higher or lower than the discard, like any other. It counts as cleared only once you play it." },
        { action: "The count", detail: dealPinned("arcadePreDifficulty") ? "under the stock is cards taken and the target: the fewest this deal can be cleared with. Clear it within the target for the full bonus; each card over costs 3 points." : "under the stock is cards taken and the target, a few more than this deal needs. Clear it within the target for 60 points; each card over costs 8.", helpOnly: true },
        { action: "Covered cards", detail: "are dimmed, but you can read them; a card opens when both cards over it are gone.", helpOnly: true },
        { action: "No plays left", detail: "ends the run: no card to play, no stock and nothing to park.", helpOnly: true },
        { action: "One deal for everyone,", detail: "always clearable within the stock target with a run of ten.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy gives 90 seconds and 23 stock cards, Normal 60 seconds and 23, Hard 45 seconds and 18, Expert 32 seconds and 14. Playable cards glow on Easy and Normal. The higher the level, the fewer ways through." : "Easy gives 90 seconds and 23 stock cards, Normal 75 seconds and 23, Hard 55 seconds and 18, Expert 40 seconds and 14. Playable cards glow on Easy and Normal. Runs pay from the third card on Easy, from the fifth on the rest.", helpOnly: true },
      ],
      score: liveStdHelp("tripeaks"),
    } : {
      goal: "Clear the three peaks.",
      how: [
        { action: "Tap a glowing card", detail: "one higher or lower than the discard; Ace and King wrap.", normalOnly: true },
        { action: "Tap the stock", detail: "when you are stuck: it turns a new discard and ends your run of cards." },
        dealPinned("tripeaksPreTable") || dealPinned("tripeaksPreOvercharge") || !tripeaksEaseDealt() ? { action: "Uncover the tops", detail: "of all three peaks for the bonus." } : { action: "Longest run", detail: "earns 3 points per card, up to 30." },
        { action: "Stock · par", detail: (dealPinned("tripeaksPreTable") || dealPinned("tripeaksPreOvercharge")) && tripeaksEaseDealt() ? "at the top counts the stock cards you’ve turned against the fewest this deal can be cleared with: clear it within 8 over par for the full bonus." : "at the top counts the stock cards you’ve turned against the fewest this deal can be cleared with: clear it within par for the full bonus." },
        { action: "Face-down cards", detail: "flip face up when both cards over them are cleared.", helpOnly: true },
        { action: "The stock and discard", detail: "sit just under the peaks; with the stock gone and no card to play, the run ends (“No plays left”).", helpOnly: true },
        { action: "Drag works too:", detail: "drop a card on the discard.", helpOnly: true },
        { action: "One deal for everyone,", detail: "always clearable.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        // tripeaksRev 5 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every peak card you clear counts twice towards your cards. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        { action: "Levels:", detail: "Easy gives 90 seconds and the whole stock, glowing playable cards, 3 undos and free hints; Hard 45 seconds, 18 turns of the stock and no glow, undos or hints; Expert 32 seconds and 14 turns of the stock.", helpOnly: true },
      ],
      score: liveStdHelp("tripeaks"),
    },
    pokersquares: {
      goal: "Build poker hands in every row and column.",
      how: [
        { action: "Tap an empty square", detail: "to place the next card. Placed cards stay." },
        { action: "Rows and columns", detail: "each score as a poker hand." },
        { action: "25 cards,", detail: "one at a time; the next card is at the bottom." },
        { action: "Hands:", detail: "pair 5, two pair 10, three of a kind 20, straight 25, flush 35, full house 50, four of a kind 60, straight flush 75. The big points are straights and better.", helpOnly: true },
        { action: "Every deal", detail: "has a grid of these same 25 cards that makes a hand in all ten lines and fills the points.", helpOnly: true },
        { action: "Empty squares at the buzzer", detail: "score whatever their lines already hold.", helpOnly: true },
        { action: "Same cards, same order,", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("pokersquares"),
    },
    fivehands: dealPinned("fivehandsPreDraft") || dealPinned("fivehandsPre128") ? {
      goal: "Build five poker hands, one row each, then pick a column to add.",
      how: [
        { action: "Tap a row", detail: "to place your card in its next slot. Placed cards stay." },
        { action: "Rows fill evenly:", detail: "every row takes a card before any row takes the next. Rows already filled for the round are greyed out." },
        { action: "Each turn", detail: "also turns up a card you don’t get: it goes face up on the discard row at the bottom." },
        { action: "Then pick a column:", detail: "once every row is full, tap one column; its hand adds to your score (pick before the buzzer or it counts nothing)." },
        { action: "Hands:", detail: "high card 0, pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50.", helpOnly: true },
        { action: "20 turns", detail: "after five cards dealt one to each row: 45 of the 52 cards are seen by the end.", helpOnly: true },
        { action: "Rows at the buzzer", detail: "score as they stand.", helpOnly: true },
        // fiveHandsRev 4 (D6, 22 Nov 2026): 200 at 112 hand points (was × 1.4, 200 at 143).
        { action: "POINTS", detail: fiveHands128Dealt() ? `at the top is your score so far: 200 at ${FH_CORE_FULL_V4} hand points.` : "at the top is your score so far: your hand points × 1.4.", helpOnly: true, normalOnly: true },
        { action: "Some decks", detail: "can’t reach 200 even placed perfectly: everyone in a room has the same deck, so it’s fair.", helpOnly: true },
        { action: "Same deck, same order,", detail: "for everyone.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy gives 90 seconds, shows your next two cards and what each column is worth, with free hints; Hard 42 seconds, no preview, no hints and a pair worth 10; Expert 30 seconds and two pair worth 15 too.", helpOnly: true },
      ],
      score: liveStdHelp("fivehands"),
    } : {
      // fiveHandsRev 5 (22 Dec 2026, docs/gameplay/games/fivehands.md): the draft.
      goal: "Fill the grid with poker hands, then pick a column.",
      how: [
        { action: "Take one of the two cards", detail: "and put it in any empty square. The other goes on the discards." },
        { action: "Each square", detail: "belongs to a row and a column: both light up while your finger is on it." },
        { action: "Then pick a column:", detail: "once the grid is full, tap one column and its hand adds to your rows’ (pick before the buzzer or it counts nothing)." },
        { action: "Drag", detail: "a card straight to a square if you prefer.", helpOnly: true },
        { action: "Hands:", detail: "high card 0, pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50, the same at every level. The Poker hands button shows this in the game.", helpOnly: true },
        { action: "The next pair", detail: "is always shown, and every card you turn down stays in sight.", helpOnly: true },
        { action: "At the buzzer", detail: "only full rows count: a row short of five cards scores nothing.", helpOnly: true },
        { action: "Be quick:", detail: "name your column within 30 seconds for the whole speed part. It falls to nothing at 75 seconds, and it counts only for the share of 200 hand points you make.", helpOnly: true },
        { action: "Score 150 or more", detail: "to win the round.", helpOnly: true },
        { action: "Same cards, same order,", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy gives 120 seconds and marks the squares that suit your card; Normal 90 seconds, Hard 75 and Expert 60, on decks where the hands pull harder against each other.", helpOnly: true },
      ],
      score: liveStdHelp("fivehands"),
    },
    // Blockzone (blockfallRev 6, 22 Dec 2026; docs/arcade-standard/blockfall.md "blockfallRev 6"): cascades and Hold.
    blockfall: {
      goal: "Clear rows and build connected shapes that clear again when they fall.",
      how: [
        { action: "Drag sideways", detail: "to move the falling piece, tap to turn it." },
        { action: "Drag down", detail: "to make it fall faster; flick down to drop it at once." },
        { action: "Fill a row", detail: "to clear it. Two, three or four at once pay more." },
        { action: "Cascades:", detail: "blocks left with no way down to the floor fall in one piece, and can fill new rows." },
        { action: "Hold:", detail: "tap the empty violet box to keep this piece for later. Once for each piece you place.", helpOnly: true },
        { action: "Turn back", detail: "with the small arrow beside the Hold box.", helpOnly: true },
        { action: "What holds together:", detail: "blocks touching along an edge, whichever pieces they came from. Corners don’t join.", helpOnly: true },
        { action: "Touched down?", detail: "Slide or turn it into a gap before it locks.", helpOnly: true },
        { action: "An outline", detail: "shows where the piece will land. The next three pieces are always in view.", helpOnly: true },
        { action: "You have 90 seconds.", detail: "The pieces fall faster every 15.", helpOnly: true },
        { action: "At the buzzer", detail: "a piece already placed still finishes its cascade.", helpOnly: true },
        { action: "Stack to the top", detail: "and the run ends early, keeping its score.", helpOnly: true },
        { action: "Same pieces, same order,", detail: "for everyone.", helpOnly: true },
        { action: "Grey steel blocks", detail: "on Hard and Expert are there from the start. They fill rows and clear like any others.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy’s pieces fall slower and wait longer before they lock; Hard starts with blocks in the well and falls faster; Expert starts higher, with covered gaps, and falls faster still." : `Every run starts calm and ends fast. Easy has no stepped shapes and fills the score at ${BLOCKFALL7_LEVELS.easy.full} points, Normal at ${BLOCKFALL7_LEVELS.normal.full}. Hard starts with a few blocks, ends four times as fast and needs ${BLOCKFALL7_LEVELS.hard.full}; Expert starts higher, with covered gaps, ends faster still and needs ${BLOCKFALL7_LEVELS.expert.full}.`, helpOnly: true },
      ],
      score: liveStdHelp("blockfall"),
    },
    // The Storm (stormRev 4, Joulz, 2 Jan 2027; docs/arcade-standard/storm.md).
    storm: {
      goal: "Outlast three storms and grab the gold.",
      how: [
        { action: "Drag anywhere", detail: "to move your spark; it follows your finger from a distance." },
        { action: "Every threat warns first:", detail: "red stripes show where it will strike, and blue corners mark the safe lane, pocket or gap." },
        { action: dealPinned("arcadePreDifficulty") ? "Two hits" : "Three hits", detail: dealPinned("arcadePreDifficulty") ? "in one storm and you are out of it (three on Easy, one on Expert). The gold bolts at the top left are your lives." : "in one storm and you are out of it (four on Easy, two on Expert). The gold bolts at the top left are your lives." },
        { action: "At 30 and 60 seconds", detail: "the next storm starts. Everyone who is out comes back together, and all lives are full again." },
        { action: "Gold", detail: "pays as much as lasting. Most of it lies where a strike is about to land: grab it and get out before it burns." },
        { action: "In a room", detail: "you see the other sparks (they can’t touch you). The higher score places higher; on the same score, whoever lasted longer.", helpOnly: true },
        { action: "A last-moment dodge", detail: "is shown and heard, but earns no points.", helpOnly: true },
        { action: "Three storms", detail: "of 30 seconds, each fiercer than the last and each with its own kind of danger first: lightning, rings or walls. The order changes from round to round.", helpOnly: true },
        { action: "Gold cells:", detail: "ten in each storm, two in the calm start and eight in a strike’s way, some in pairs and some in two places at once.", helpOnly: true },
        { action: "On a computer:", detail: "hold the arrow keys to move.", helpOnly: true },
        { action: "The same storm", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy gives 3 hits a storm and longer warnings; Normal and Hard give 2, and Hard’s warnings are shorter and its strikes closer together; Expert gives 1 hit a storm and the shortest warnings." : "Easy gives 4 hits a storm, longer warnings and a gentler end; Normal and Hard give 3, and Hard’s warnings are shorter and its storms build further; Expert gives 2 hits a storm and the shortest warnings.", helpOnly: true },
      ],
      score: liveStdHelp("storm"),
    },
    // Charge & Bank (bankRev 4, Joulz, 1 Jan 2027; docs/arcade-standard/chargebank.md).
    chargebank: {
      goal: "Bank as much charge as you can in 60 seconds.",
      how: [
        { action: "Tap Charge", detail: "on every beat. Good beats raise the multiplier, up to ×6, and the beat quickens with it. A missed beat costs one step. Tap Bank to keep what is on the dial." },
        { action: "Chevrons pointing in:", detail: "a real surge. After the third light two bolts run round the dial. Bank before they meet, or the surge takes the lot." },
        { action: "The catch:", detail: "tap Charge just as the bolts meet and the dial doubles. Miss it and you lose everything on the dial." },
        { action: "Chevrons pointing out:", detail: "a false alarm. Keep to the beat: nothing is lost.", helpOnly: true },
        { action: "The beat", detail: "waits for your first tap, then follows your thumb: it learns whether you run early or late. Two good beats make a step, and a tap dead on the beat earns a little more.", helpOnly: true },
        { action: "Bank", detail: "starts the multiplier again. Banking while the bolts run earns 5 % extra.", helpOnly: true },
        { action: "A catch", detail: "keeps your multiplier, and the beat picks up from it. Tapping fills the dial to 6,000; only a catch takes it further, up to 12,000.", helpOnly: true },
        { action: "The last surge", detail: "is always real and comes just before the buzzer. Anything still on the dial at the buzzer is lost.", helpOnly: true },
        { action: "Same warnings, same target,", detail: "for everyone.", helpOnly: true },
        { action: "On a computer:", detail: "Space or J is Charge, and B or Enter is Bank.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a slower beat, more room round it and the warnings named in words; Hard and Expert have a faster beat, less room, a shorter catch and more warnings.", helpOnly: true },
      ],
      score: liveStdHelp("chargebank"),
    },
    // Circuit Duel (circuitRev 3, Joulz, 1 Jan 2027; docs/arcade-standard/circuit.md).
    circuit: {
      goal: "Wire the pulse through gold, split it and close loops.",
      how: [
        { action: "Tap a tile", detail: "to turn it a quarter. The tile the pulse is heading into is outlined in gold." },
        { action: "Tap a ringed crossing", detail: "to split the pulse there. Bring the two halves together and the loop closes: every tile on it counts, and every tile inside it counts twice." },
        { action: "Steer through the gold terminals.", detail: "One inside a loop counts as two." },
        { action: "Hold Overdrive", detail: "beside the board to run faster. Fresh tiles count twice while you hold it, then three times, then four." },
        { action: "Broken wire, a dead square or the edge", detail: "burns out one of your three sparks. Lose either half of a split and the loop goes with it." },
        { action: "A gold wash", detail: "means the loop is ready: split at the crossing and it will close. The number is what it counts.", helpOnly: true },
        { action: "After a loop", detail: "the pulse waits where the halves met. Tap it to turn its arrow.", helpOnly: true },
        { action: "The dots on the Overdrive rail", detail: "are the tiles ready ahead. A red spark on the board marks where the pulse would burn out.", helpOnly: true },
        { action: "Used wire", detail: "is replaced a few seconds after the pulse runs through it. Running it again earns nothing.", helpOnly: true },
        { action: "The pulse speeds up", detail: "over the run, most of all in the last 20 seconds.", helpOnly: true },
        { action: "The arrows at the foot of the rail", detail: "move it to the other side before the first pulse starts.", helpOnly: true },
        { action: "On a computer:", detail: "the arrows pick a tile, Space taps it, and Shift or O holds Overdrive.", helpOnly: true },
        { action: "The same tiles, terminals and sources", detail: "for everyone.", helpOnly: true },
        { action: "Full marks", detail: "on Normal take 100 tiles of wire (90 on Easy, 110 on Hard, 120 on Expert), 108 from loops (96 on Easy, 114 on Hard and Expert) and 8 terminals.", helpOnly: true },
        { action: "Levels:", detail: "Easy is slower, with longer countdowns, more crossings and one dead square. Hard and Expert are faster, with fewer crossings, three and four dead squares, and used wire replaced sooner.", helpOnly: true },
      ],
      score: liveStdHelp("circuit"),
    },
    // One Bolt (boltRev 2, Action, 30 Dec 2026; docs/arcade-standard/onebolt.md).
    onebolt: {
      goal: "Wire up every robot with one bolt and blow the hall.",
      how: [
        { action: "Draw a line", detail: "through the robots. The bolt runs along it and waits at your fingertip." },
        { action: "Let go", detail: "and it finishes the line, then strikes straight on from the end. Only a strike breaks a glass dome." },
        { action: "Every robot you touch", detail: "tops up the charge, and the bolt gets faster." },
        { action: "Every wall you hit", detail: "costs charge. At nothing the bolt dies and the hall starts again with a spare one." },
        { action: "Wire up all of them", detail: dealPinned("arcadePreDifficulty") ? "and the hall blows. Six halls, 75 seconds." : "and the hall blows. Each hall is bigger than the last: clear all you can in 75 seconds." },
        { action: "Black and yellow posts", detail: "throw the bolt off like a wall.", helpOnly: true },
        { action: "Steel", detail: "covers half of some domes on Hard and Expert: strike the glass side. On Expert the steel turns.", helpOnly: true },
        { action: "On a keyboard:", detail: "the arrows draw the line and letting go strikes.", helpOnly: true },
        { action: "The same halls", detail: "for everyone, and a hall you try again is laid out the same.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy has five halls of three to seven robots; Normal six halls with patrols, posts and two domes; Hard three domes half in steel; Expert four, turning, and thirteen robots in the last hall." : "Easy has ten halls of 3 to 10 robots and one dome at most. Normal has ten of 4 to 13, with patrols, posts and two domes, and the charge runs down faster. Hard has nine of 5 to 13, with three domes half in steel. Expert has eight of 5 to 14, with four domes whose steel turns, and the most spare bolts.", helpOnly: true },
      ],
      score: liveStdHelp("onebolt"),
    },
    // Hit Me (hitRev 1, Cards & Board, 27 Dec 2026; hitRev 2, 30 Dec 2026; docs/arcade-standard/hitme.md).
    hitme: {
      goal: "Make 21 to fire your guns before the ships land.",
      how: [
        { action: "Flick the card up", detail: "to one of the four guns." },
        { action: "21 fires it by itself", detail: dealPinned("arcadePreDifficulty") ? "and clears its whole lane. Each ship it takes scores twice. Over 21 jams that gun for 5 seconds." : "and clears its whole lane. Most of the score is in ships a 21 takes. Over 21 jams that gun for 5 seconds." },
        { action: "Tap a gun to fire early:", detail: "12 to 16 is one hit, 17 to 19 two, 20 three." },
        { action: "21 with two cards", detail: "fires all four guns." },
        { action: "Red ships take one hit,", detail: "orange two, purple three. Three get past and it is over." },
        { action: "An ace is 1 or 11,", detail: "whichever is better. A jack, queen or king is 10.", helpOnly: true },
        { action: "A gold shield", detail: "(Hard and Expert) breaks only to a 21, and it stops every other shot behind it.", helpOnly: true },
        { action: "A leaning ship", detail: "(Expert) swings into the next lane halfway down: the dots show where.", helpOnly: true },
        { action: "Two packs of 52,", detail: "one after the other: every card comes once in each, so what has gone tells you what is left. When both are gone, only the guns already loaded can fire.", helpOnly: true },
        { action: "On a keyboard:", detail: "1 to 4 deal to a gun, Q W E R fire it.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy has 24 ships, shows two cards ahead, writes what the card would make by each total and turns a tray red when it would jam it; Normal 34 ships and one card ahead; Hard adds shields; Expert ships that change lane." : "Easy has 24 slow ships, shows two cards ahead, writes what the card would make by each total and turns a tray red when it would jam it; Normal 34 ships and one card ahead; Hard 36 quicker ones, some with shields; Expert 38, quicker still, some changing lane. The points for twenty-ones start after the first 11 ships they take on Easy, 15 on Normal, 14 on Hard and 16 on Expert, and are full at 21, 30, 31 and 32.", helpOnly: true },
      ],
      score: liveStdHelp("hitme"),
    },
    // All-Rounder (rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md).
    allrounder: {
      goal: "Five events, one meeting. Make your best mark in each.",
      how: [
        { action: "Sprint, long jump:", detail: "tap as each boot lands. Hold while you run on gold, then one last hold, let go at the red line." },
        { action: "High jump, hammer:", detail: "slide with the light and over the bar. Circle ahead of the ball and let go on the gold." },
        { action: "Pole vault, always last:", detail: "slide up to raise the bar, pull down at the box, let go as the pole springs straight." },
        { action: "In the sprint,", detail: "the lights on the track show where each boot lands. Two taps to a stride trip you, so tapping fast is slow. Tap once more on the line to lean.", helpOnly: true },
        { action: "In the long jump,", detail: "let go whenever you run off the gold. The longer the last hold, the higher you go: about half a second is right, less into a headwind, more with a tailwind. Past the red line is a foul. Two jumps.", helpOnly: true },
        { action: "In the high jump,", detail: "the closer your thumb stays to the light, the higher you go. The bar then goes just under that height. Three jumps.", helpOnly: true },
        { action: "With the hammer,", detail: "every turn is faster and its gold shorter. Hold on past six seconds and you get dizzy. Two throws.", helpOnly: true },
        { action: "In the pole vault,", detail: "a higher bar is worth more, and asks for a closer plant and release. Three vaults.", helpOnly: true },
        { action: "Your best try counts", detail: "in every event. The first four events come in a new order each round.", helpOnly: true },
        { action: "On a computer:", detail: "the mouse does what a thumb does. Space taps and holds in the sprint and the long jump. The arrows slide, circle and pull in the other three, and Space lets the hammer go.", helpOnly: true },
        { action: "The same order, wind and bars", detail: "for everyone in the room.", helpOnly: true },
        { action: "Levels:", detail: "Easy forgives the most on every moment. Hard and Expert run a quicker beat with more gold stretches, a stronger wind, a narrower light to follow, a smaller gold for the hammer and a stricter pole.", helpOnly: true },
      ],
      score: liveStdHelp("allrounder"),
    },
    // The Divide (divideRev 3, 1 Jan 2027; docs/arcade-standard/divide.md).
    divide: {
      goal: "Cut the board away, cage the sparks and claim three quarters of it.",
      how: [
        { action: "Swipe anywhere", detail: "to steer. Off your land you lay a wire." },
        { action: "Back on your land", detail: "the loop closes: every pocket with no spark in it is yours. A wire that reaches a solid block is home too." },
        { action: "Cut big:", detail: "a cut counts its size squared, so one big cut beats many small ones." },
        { action: "A spark on your wire", detail: "lights it. It smoulders, then the fire runs after you: get home first and the cut still counts." },
        { action: "Cage a spark", detail: "in a small pocket and it goes out. Your next trip is then lightning: one instant cut straight across the board, and it cages in bigger pockets." },
        { action: "The run ends", detail: "with three quarters claimed, three lives gone or 75 seconds. Take the three gold beacons on the way." },
        { action: "Red sparks", detail: "fly straight and bounce. Violet ones turn towards your open wire. All of them speed up as you claim more.", helpOnly: true },
        { action: "The orange patrol", detail: "runs along the edge of your land and costs a life if it meets you there.", helpOnly: true },
        { action: "While you draw,", detail: "the part you would take is shaded with its share, and a pocket small enough says Cage.", helpOnly: true },
        { action: "On a keyboard:", detail: "the arrows steer and Space stops you.", helpOnly: true },
        { action: "A tap", detail: "stops you on your own land; you can never turn straight back or cross your own wire.", helpOnly: true },
        { action: "The same board", detail: "for everyone in the room, and a new one every round.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 4 slow sparks, 1 of them violet; Normal 6, 2 violet; Hard 8, 3 violet; Expert 10, 4 violet. Each level's fire is quicker and its cages must be smaller.", helpOnly: true },
      ],
      score: liveStdHelp("divide"),
    },
    alleyroll: {
      goal: "Roll nine balls up the lane into the turning ring of cups.",
      how: [
        { action: "Swipe up the lane", detail: "to roll: the ball starts where your finger starts, a faster swipe rolls harder, and a bend in the swipe bends the ball." },
        { action: "The dashed gold ring", detail: "shows where the gold cup will be when a ball swiped now gets there. Line the dots up under it, then swipe. Expert has no gold ring." },
        { action: "The blue line", detail: "marks how far your last ball went: swipe harder to go past it, softer to stop short." },
        { action: "The wheel turns:", detail: "each cup on it scores 12 and the one gold cup 24. Small lights run round its rim the way it turns, and flash orange a second before it turns back." },
        { action: "Speed lanes", detail: "give the ball a fixed boost when it rolls over them lit." },
        { action: "The two side pockets", detail: "pay 20: roll straight into one, or bounce off the pink cushion at the back. The gold steps below the wheel score 4, 6, 8 or 10, the outer ring 2." },
        { action: "Nine balls", detail: "or 60 seconds. The run also ends when you reach 200, and a ball already rolled at the end still counts.", helpOnly: true },
        { action: "The same rings, gold cups and lanes", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has one slow ring with wider cups and both lanes always lit. From Normal the rings turn back, the lanes pulse and a second ring joins in. On Hard and Expert the two rings turn opposite ways and the cups are narrower; Expert adds a brass pin in the lane.", helpOnly: true },
      ],
      score: liveStdHelp("alleyroll"),
    },
    // Downhill (Sports, Dec 2026, downhillRev 1; docs/arcade-standard/downhill.md): lean, the pole push and the tuck. A race
    // on the adjusted time since downhillRev 2 (22 Dec 2026), down the long mountain since 3 (23 Dec 2026, docs/gameplay/games/downhill.md),
    // and a shorter one where every clean gate pays since 4 (26 Dec 2026). The race since 5 (31 Dec 2026); downhillRev 4's words
    // stay for a check that pins `downhillPreRace`.
    downhill: !dealPinned("downhillPreRace") ? {
      goal: "Race five others down one long mountain in 90 seconds. Miss a gate and two seconds are gone.",
      how: [
        { action: "Drag sideways", detail: "to lean. Start each turn early and hold one long arc." },
        { action: "Swipe down and lift", detail: "to push with both poles while you are slow, in a steady rhythm." },
        { action: "Drag down and hold", detail: "to tuck for speed, and to stay low over the rolls." },
        { action: "Carving:", detail: "roll onto your edges smoothly and the skis cut a groove and keep your speed. Jerk your thumb across and they skid: you turn faster, but spray snow and slow down.", helpOnly: true },
        { action: "The push:", detail: "drive down, lift, and let your arms come back: a push about every 0.6 seconds pays in full. Too soon and it is worth nothing. Once you are moving fast, pushing does nothing; tuck instead.", helpOnly: true },
        { action: "The tuck:", detail: "faster on the straights, but it turns wide. Come up before a sharp gate.", helpOnly: true },
        { action: "Gates:", detail: "your boots go inside the pole. Lean over it and your arm knocks the pole flat, for a little extra speed. Hit it standing upright and you fall. Miss a gate and two seconds are added at once.", helpOnly: true },
        { action: "Falls", detail: "cost all your speed and a short wait, from half a second for the first up to a second and a half.", helpOnly: true },
        { action: "The rolls:", detail: "drag down just before the lip and your legs soak it up. Stand tall and you fly, and lose speed when you land.", helpOnly: true },
        { action: "Two ways:", detail: "over the rolls the straight line crosses the lips and the wide gates go round them. On the pitch, the narrow side of the trees is shorter and the far side is wider.", helpOnly: true },
        { action: "Splits:", detail: "at the end of each part you see your time, how far you are from the leader and your place of six.", helpOnly: true },
        { action: "Tilt:", detail: "tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks.", helpOnly: true },
        { action: "Keys:", detail: "← → lean, tap ↑ or Space to push, hold ↓ to tuck.", helpOnly: true },
        { action: "The same course", detail: "for everyone, and a new one each round.", helpOnly: true },
        { action: "Levels:", detail: "from Easy to Expert the mountain gets longer, with more gates, set narrower and wider across, and the rolls get sharper. The skis and the 90 seconds are the same on all four.", helpOnly: true },
      ],
      score: liveStdHelp("downhill"),
    } : {
      goal: "Race down the mountain, and take every gate clean. A missed gate loses its points and costs two seconds.",
      how: [
        { action: "Drag to lean", detail: "through each gate without touching a pole." },
        { action: "Swipe down", detail: "as the two blue rings meet round your boots to push." },
        { action: "Hold still", detail: "to tuck for speed." },
        { action: "Leaning", detail: "hard turns fast but costs speed; let go to run straight.", helpOnly: true },
        { action: "Gates:", detail: "pass between the two poles. Every gate you take clean pays, and its flag at the top of the screen lights up. Miss a gate or touch a pole and that flag is lost, with its points. A missed gate also adds two seconds to your time; a clipped pole slows you down.", helpOnly: true },
        { action: "The pole push", detail: "works only on flat skis, not mid-carve: on the beat, as the rings meet round your boots, for a full push.", helpOnly: true },
        { action: "The tuck:", detail: "more speed, but wider turns. Lean gently and it holds; lean hard and you stand up.", helpOnly: true },
        { action: "Splits:", detail: "two arches on the way down show your time and how far ahead or behind you are: against your best run on this phone, or against the course’s par time if you have none.", helpOnly: true },
        { action: "The hill:", detail: "steep pitches run fast and gentle ones slower, and no two courses start or join them the same way. Where the gates stand almost in line, tuck or push; where they stand close together, stand up and link your turns. It is the same length at every level.", helpOnly: true },
        { action: "Tilt:", detail: "tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks.", helpOnly: true },
        { action: "Keys:", detail: "← → lean, ↑ or Space pushes, hold ↓ to tuck.", helpOnly: true },
        { action: "The same course", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 25 wide, evenly spaced gates. Normal has 30, Hard 33 and Expert 36: narrower, on faster skis, with more runs of close gates to link your turns through.", helpOnly: true },
      ],
      score: liveStdHelp("downhill"),
    },
    // Slipstream (Sports, Dec 2026, slipstreamRev 1; docs/arcade-standard/slipstream.md): the wheel, the swoop, the cover
    // and the sprint, all gestures (Joe's signed gallery, #725 round 3). slipstreamRev 2 (22 Dec 2026, the agreed gameplay
    // decisions); slipstreamRev 1's words stay for a check that pins `slipstreamPreAgreed`.
    slipstream: !dealPinned("slipstreamPreAgreed") ? {
      goal: dealPinned("arcadePreDifficulty") || dealPinned("slipstreamPreDive") ? "Three laps in a pack of six: be the first over the line." : "Five laps in a pack of six: be the first over the line.",
      how: [
        { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
        { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
        { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
        { action: "Swipe up in a bend", detail: dealPinned("slipstreamPreDive")
          ? "to climb the banking, then swipe down as you leave it to dive: at the gold arrows on the high boards for the biggest burst."
          : dealPinned("arcadePreDifficulty")
            ? "to climb the banking. Swipe down from the top for speed. Dive at the gold arrows for the biggest burst."
            : "to climb the banking, then down when the arrows turn gold: a big burst, and energy back. A dive at any other moment gives almost nothing." },
        ...(dealPinned("arcadePreDifficulty") || dealPinned("slipstreamPreDive") ? [] : [{ action: "Don’t sit still:", detail: "the rivals ride at very different speeds. The first wheel you find is often the slowest: when your energy is up, sprint to the next one.", helpOnly: true }]),
        { action: "The bar at the bottom is your energy.", detail: "The white mark is what a sprint held from here to the line would take; the bar turns amber when you have less than that. The bell rings for the last lap.", helpOnly: true },
        { action: "Slingshots:", detail: "pull out of a rival’s slipstream, or swoop, and pass him while the speed lasts. It scores nothing by itself: it gets you to the line sooner.", helpOnly: true },
        { action: "Keys:", detail: "hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.", helpOnly: true },
        { action: "The same rivals", detail: `for everyone: they never react to you. The faster finish wins; anyone still out at ${dealPinned("arcadePreDifficulty") || dealPinned("slipstreamPreDive") ? 75 : 90} s is placed by how far they got.`, helpOnly: true },
        { action: "Levels:", detail: !(dealPinned("arcadePreDifficulty") || dealPinned("slipstreamPreDive")) ? "Easy gives you the longest moment to dive and the most from a wheel. Each harder level shortens that moment and the time to cover an attack, and its slow rivals ride slower, so there is more road to make up." : "Easy’s rivals are slower and your slipstream stronger; Hard’s and Expert’s attack more, kick from further out and leave a shorter window to cover. Hard and Expert start you with Normal’s energy.", helpOnly: true },
      ],
      score: dealPinned("arcadePreDifficulty") ? stdHelp(SLIPSTREAM_V3_STD_SPEC) : liveStdHelp("slipstream"),
    } : {
      goal: "Three laps against five rivals: beat them all to the line.",
      how: [
        { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
        { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
        { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
        { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop." },
        { action: "Slingshots:", detail: "pass a rival straight out of his slipstream or a swoop.", helpOnly: true },
        { action: "Keys:", detail: "hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.", helpOnly: true },
        { action: "The same rivals", detail: "for everyone: they never react to you.", helpOnly: true },
        { action: "Levels:", detail: "Easy’s rivals are slower and your slipstream stronger; Hard’s and Expert’s attack more, kick from further out and leave a shorter window to cover.", helpOnly: true },
      ],
      score: liveStdHelp("slipstream"),
    },
    // puckRev 4 (2 Jan 2027, the signed sizes and a keeper that glides); puckRev 2's words stay for a check that pins `puckrushPreStick`, puckRev 1's for
    // one that pins `puckrushPreAgreed`.
    puckrush: !dealPinned("puckrushPreAgreed") && !dealPinned("puckrushPreStick") ? {
      goal: "Score ten goals past the keeper before time runs out.",
      how: [
        { action: "Slide the stick with your thumb", detail: "and strike the puck. The faster the stick is moving, the harder it goes." },
        { action: "Where you hit it is where it goes:", detail: "strike it on its left side to send it right, square behind to send it straight." },
        { action: "The keeper glides across its goal:", detail: "it waits a moment at each side, so shoot for the side it has left open, or bank the puck off a side rail." },
        { action: "The puck drops to one side:", detail: "straight up the table misses from there, so every shot has to be aimed.", helpOnly: true },
        { action: "The keeper reacts after the hit:", detail: "a moment later it goes for where the puck is heading. A hard shot gets there first.", helpOnly: true },
        { action: "It builds:", detail: "every few goals the keeper gets quicker, and from Normal up the pillars and the sliding bar come out.", helpOnly: true },
        { action: "Soft hands:", detail: "nudge the puck to line it up, or hold the stick still to stop it. Only a strike that sends it over halfway counts as a shot.", helpOnly: true },
        { action: "Rebounds:", detail: "strike a puck coming back while it still moves. It glows the moment it is yours. Your end slopes, so one you leave drifts to the middle of your half.", helpOnly: true },
        { action: "Pillars and the sliding bar", detail: "turn the puck away: go round them or bank off them.", helpOnly: true },
        { action: "The round ends", detail: "when you score your tenth goal or time runs out. A shot already on its way at the end still counts.", helpOnly: true },
        { action: "Levels:", detail: "Easy is an open table and a slow keeper. Normal brings the pillar, then the bar. Hard starts with the pillar and ends with both. Expert has two pillars, the bar and the quickest keeper.", helpOnly: true },
        { action: "The same serves and the same keeper", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("puckrush"),
    } : !dealPinned("puckrushPreAgreed") ? {
      goal: "Score the target of goals past the keeper bot before time runs out.",
      how: [
        { action: "Pull back below the puck", detail: "and let go to shoot: the shot goes the other way, a longer pull is harder." },
        { action: "Flick sideways as you let go", detail: "to spin it: three steps of curl, more the faster you flick." },
        { action: "The keeper reacts after you let go:", detail: "it moves to where the puck would go in a straight line. Shoot past its reach, bank it off a side rail or curl it." },
        { action: "Rebounds:", detail: "a puck coming back down your half can be shot while it moves. A ring round it shows the moment it is yours.", helpOnly: true },
        { action: "Pillars and the sliding bar", detail: "turn the puck away: go round them or bank off them. On Normal four serves have the pillar and four the bar, never both.", helpOnly: true },
        { action: "The round ends", detail: "when you reach the target or time runs out. A shot already on its way at the end still counts.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a wider goal, a slower keeper and 8 goals to score; Normal 10; Hard has the pillar and the bar together; Expert two pillars, the bar and 12 goals.", helpOnly: true },
        { action: "The same serves and the same keeper", detail: "for everyone.", helpOnly: true },
      ],
      score: stdHelp(PR_STD_SPEC_V2),
    } : {
      goal: "Score the target of goals past the keeper bot before time runs out.",
      how: [
        { action: "Pull back below the puck", detail: "and let go to shoot: the shot goes the other way, a longer pull is harder." },
        { action: "Flick sideways as you let go", detail: "to spin it: three steps of curl, more the faster you flick." },
        { action: "The keeper reads straight:", detail: "it moves to where the puck would go in a straight line. Bank it off a side rail or curl it to beat it." },
        { action: "Read beaten:", detail: "a goal off a bank or a curl that goes in on the far side from the keeper scores extra.", helpOnly: true },
        { action: "A puck that stops in your half", detail: "is yours to shoot again from where it stopped.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a wider goal and a slower keeper with 8 goals to score; Hard adds a pillar; Expert a pair of pillars, a sliding bar and 12 goals.", helpOnly: true },
        { action: "The same serves and the same keeper", detail: "for everyone.", helpOnly: true },
      ],
      score: stdHelp(PR_STD_SPEC),
    },
    vertigo: {
      goal: "Race the ball to the finish gate.",
      how: [
        { action: "Slide a thumb", detail: "to steer. The ball has weight, so lean in early." },
        { action: "Tap to hop", detail: "a gap. A second thumb hops at once." },
        { action: "Swipe in the air to spin:", detail: "down bites for a sharp corner, sideways hooks round a bend, up runs on, most of all off a drop." },
        { action: "Glance off a kerb", detail: "at a narrow angle and it throws the ball on faster. Hit it square and you lose speed." },
        { action: "Amber strips", detail: "on the road speed the ball up.", helpOnly: true },
        { action: "Where the road splits,", detail: "low is short, narrow and has no kerbs; high is long and safe; the middle is between them.", helpOnly: true },
        { action: "A road with round edges", detail: "can be rolled right round. With speed, go over the edge and race along underneath: past the wall, on a strip. Too slow and the ball drops off.", helpOnly: true },
        { action: "A fall", detail: "costs all your speed and holds the ball: half a second the first time, up to one and a half. Roll off at a gap without a hop and you go back for another try.", helpOnly: true },
        { action: "Tilt or drag:", detail: "on a phone, choose in the game menu (⋮) or Settings → Game controls. With tilt, lean the phone to steer; tap and swipe as before.", helpOnly: true },
        { action: "The first through the gate wins;", detail: "short of it, the furthest along.", helpOnly: true },
        { action: "On a computer:", detail: "Left and Right or A and D steer, Space or Up hops. In the air Up, Down, Left and Right spin the ball.", helpOnly: true },
        { action: "Levels:", detail: "Easy is the shortest course, with the widest roads and the gentlest corners. Each level after it is quicker and narrower, with more walls, sharp corners and split roads, longer gaps, and less time to spare.", helpOnly: true },
        { action: "The same course", detail: "for everyone in a room, and a new one every time.", helpOnly: true },
      ],
      score: liveStdHelp("vertigo"),
    },
    // Stampede (Action, stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md): steer, fan out, pack tight, three walls.
    stampede: {
      goal: "Build a crowd big enough to get over three walls.",
      how: [
        { action: "Drag to steer.", detail: "Lift your thumb and the squad fans out across the road." },
        { action: "Split them at the gates:", detail: "fill a gate up to its limit, then send the rest through the other." },
        { action: "Hold to pack tight", detail: "past the saws and red mobs. Each wall needs its number of men." },
        { action: "Each man takes the gate he runs through:", detail: "+10 gives ten men however few go through, and ×2 doubles only the ones who do.", helpOnly: true },
        { action: "“Max 12” on a gate", detail: "means twelve get through and any more are lost. The count over each gate is how many are heading for it.", helpOnly: true },
        { action: "A gate scores", detail: "on the men you have left after the saw or mob past it, and only if you steered to it.", helpOnly: true },
        { action: "Saws and red mobs", detail: "take the men who touch them. Pass one without losing anyone for points.", helpOnly: true },
        { action: "Green men", detail: "wait at the side of the road. A fanned squad reaches them from further off.", helpOnly: true },
        { action: "At a wall", detail: "you need at least the number on it. One in five of the squad runs on; the rest hold the wall.", helpOnly: true },
        { action: "Fall short at a wall", detail: "or lose everyone, and the run ends there with the points you have.", helpOnly: true },
      ],
      score: liveStdHelp("stampede"),
    },
    // Gold Rush (Retro, Dec 2026, goldrushRev 4; docs/arcade-standard/goldrush.md): dig deep, bank at the depot, TNT, rocks, recovery.
    goldrush: {
      goal: "Bring the most valuable haul back to the depot before time runs out.",
      how: [
        { action: "Flick anywhere", detail: "to dig one tile that way; keep your finger down to keep going. Deeper layers dig slower, open tunnels are quicker." },
        { action: "Gems", detail: dealPinned("arcadePreDifficulty") ? "are worth 2, 6, 15 or 30, more the deeper they lie. They score only once you drive back to the depot." : "are worth 5, 10, 15 or 25, more the deeper they lie. Any part of the digger picks one up, but they score only once you drive back to the depot." },
        { action: "TNT", detail: "goes off three seconds after you tap, and clears soil and rock one tile each way. Get out of the square." },
        { action: "Rocks", detail: "shake when nothing holds them up, then fall. One landing on the digger or its drill destroys it." },
        { action: "The gauge", detail: "at the side shows the four layers of ground and how deep you are. The deeper you go, the longer the drive home.", helpOnly: true },
        { action: "One blast", detail: "damages the digger, a quarter slower until the depot repairs it. A second destroys it.", helpOnly: true },
        { action: "Destroyed,", detail: "you lose what is aboard, never what is banked, and start again at the depot after three seconds.", helpOnly: true },
        { action: "Recovery:", detail: "hold the button at the bottom left for two seconds to go back to the depot. It costs the same.", helpOnly: true },
        { action: "Supply crates", detail: "hold more TNT.", helpOnly: true },
        { action: "At the buzzer", detail: "whatever is still aboard is lost.", helpOnly: true },
        { action: "Arrow buttons:", detail: "if you prefer them to flicks, turn on the four-way pad in Settings → Game controls.", helpOnly: true },
        { action: "Keys:", detail: "arrows or WASD (hold) move, Space places TNT, hold R for recovery.", helpOnly: true },
        { action: "The same cave", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 60 rows deep, rich near the top, with three open routes and plenty of TNT; Normal is 80, with loose rocks; Hard is 90, with fewer gems near the top, more walled gold and a double wall; Expert is 100, with little near the top, the most rock and the least TNT.", helpOnly: true },
      ],
      score: liveStdHelp("goldrush"),
    },
    // Touchdown (Retro, touchdownRev 2, 22 Dec 2026; docs/arcade-standard/touchdown.md): turn, thrust, land; one tank; the levels.
    // Fragile (fragileRev 1, 27 Dec 2026) and Bring It Down (bringdownRev 1): the arcade standard's parts, from LIVE_BANDS.
    fragile: {
      goal: "Keep the globes up until they’re full, then send each one through the ring.",
      how: [
        { action: "Touch a globe", detail: "to flick it up. A quick swipe up sends it higher, and the way you swipe is the way it goes." },
        { action: "In the air they charge.", detail: "The more you have up, the faster they all fill. Flick the next one off the stand whenever you dare." },
        { action: "A gold globe is full:", detail: "flick it up through the moving gold ring." },
        { action: "Juggle for more:", detail: "a globe that fills while enough others are kept up earns a snowflake. Bank five of those." },
        { action: "The spikes break glass.", detail: "Four breaks and the run can’t be won." },
        { action: "The glow on the floor", detail: "shows where a falling globe will land, brighter as it nears.", helpOnly: true },
        { action: "Full globes pass through the others.", detail: "Globes still filling knock together, and a hard knock cracks one; a second breaks it.", helpOnly: true },
        { action: "A tap", detail: "pops a globe up a little the moment you touch it. Swipe on from there to send it higher.", helpOnly: true },
        { action: "The gold edge on the rail", detail: "shows where the ring is heading while a gold globe is up.", helpOnly: true },
        { action: "To earn the snowflake", detail: "a globe fills for a second while enough globes are up, each flicked again since the stand. Full ones don’t count.", helpOnly: true },
        { action: "The number at the top", detail: "is how many of those are up. It turns gold when there are enough.", helpOnly: true },
        { action: "Under your thumb", detail: "a globe can’t break: it hops back up, but loses half its light.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 7 slow globes, a wide ring that barely moves and three kept up for a snowflake; Normal 18 and four; Hard 20 and five, and a gold globe fades after 6 seconds; Expert 21, a quicker ring, and four heavy globes that fall faster.", helpOnly: true },
        { action: "The same globes and ring", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("fragile"),
    },
    bringdown: {
      goal: "Bring down every tower in five blocks, with one charge a block if you can.",
      how: [
        { action: "Swipe a tower", detail: "to plant a charge and topple it that way. It falls as far as it is tall." },
        { action: "What it hits starts to rock.", detail: "Swipe a rocking tower before its gold ring runs out: that costs no charge." },
        { action: "The white arrow", detail: "is the way it leans. Swipe with the lean and it falls farther, as far as the dashes run." },
        { action: "The wide gap", detail: "in the middle of a block takes a fall with the lean. There’s no other way over on one charge." },
        { action: "Leave the green homes standing.", detail: "" },
        { action: "The last tower standing", detail: "in a block comes down by itself once it is hit.", helpOnly: true },
        { action: "Gold round a roof", detail: "marks a tower your rocking one can hit. Four gold corners: only with the lean.", helpOnly: true },
        { action: "A swipe just before the hit", detail: "still counts: it goes the moment the tower is hit.", helpOnly: true },
        { action: "If a ring runs out,", detail: "that tower settles and needs a new charge.", helpOnly: true },
        { action: "Steel towers", detail: "are braced: no charge will start them. Only another tower can.", helpOnly: true },
        { action: "Two rocking at once?", detail: "Keep both going. Send one that has nothing left to hit into open ground.", helpOnly: true },
        { action: "Each block", detail: "starts with your charges full.", helpOnly: true },
        { action: "Plan the whole chain first.", detail: "There’s always a line that takes every tower in the block with one charge.", helpOnly: true },
        { action: "Levels:", detail: "Easy has small blocks, slow towers and a wide gap in the last two; Normal has the gap from the second block, and one charge fewer; Hard adds steel, and falls that rock two towers at once; Expert has up to 13 towers a block, more steel, and a home just past a near tower.", helpOnly: true },
        { action: "The same city", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("bringdown"),
    },
    touchdown: {
      goal: "Land on every lunar pad in order with fuel to spare.",
      how: [
        { action: "Turn", detail: "with the left thumb, either way. The craft keeps its lean until you turn it back." },
        { action: "Hold the flame", detail: "with the right thumb: it pushes the way the craft’s nose points." },
        { action: "Land", detail: "slow, level and central, with both feet on the pad. Too fast or too tilted is a crash." },
        { action: "One tank", detail: "lasts all five pads. Each pad but the last puts some back." },
        { action: "Wind", detail: "drifts you; a gust rolls in from the side as a block of streaks. Lean into it early.", helpOnly: true },
        { action: "A crash", detail: "takes you back to the start of that approach after 2 s, with the fuel you had left.", helpOnly: true },
        { action: "Off the pad", detail: "a slow, level landing is safe but earns nothing: thrust to lift off again.", helpOnly: true },
        { action: "The pad’s colours", detail: "show where to land: the green middle is perfect, yellow is good, the red ends are rough.", helpOnly: true },
        { action: "With the tank empty", detail: "you can still glide down onto the pad. A crash or a landing off it ends the run.", helpOnly: true },
        { action: "The dials", detail: "show fall, sideways and lean: green for a perfect or good landing, amber for a rough one, red for a crash.", helpOnly: true },
        { action: "Keys:", detail: "← → or A D turn, Space, ↑ or W thrust (hold).", helpOnly: true },
        { action: "The same pads, wind and gusts", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has broad open pads and puts 25% of the tank back; Normal adds hills and light wind, 20%; Hard has rock stacks beside each pad, 15%; Expert lands on towers in strong gusts, 10%.", helpOnly: true },
      ],
      score: liveStdHelp("touchdown"),
    },
    // Past Lives (Action, pastRev 2, 30 Dec 2026; docs/arcade-standard/pastlives.md): every life you finish runs again as a ghost.
    pastlives: {
      goal: "Pick up every power cell of every life without running into your own past.",
      how: [
        { action: "Drag anywhere", detail: "to run: the Captain follows your finger from a distance." },
        { action: "The last cell", detail: "ends that life. The next life’s cells light up and you carry straight on." },
        { action: "Every life you finish", detail: "runs again beside you as a ghost, step for step as you ran it. Tidy lives leave short, easy ghosts." },
        { action: "Touch a ghost", detail: "and it costs a shield, and burns that ghost out for good. A light brush is only a near miss. No shields left and the run ends." },
        { action: "The hollow ring", detail: "shows where your next life will start, once two cells are left. End this life beside it." },
        { action: "The dots ahead of a ghost", detail: "show where it is about to run. On Hard and Expert they show only when it is about to cross you. A red ring marks where one will hit you.", helpOnly: true },
        { action: "Each new life", detail: "starts with a moment of cover, the ring round you. So does a touch.", helpOnly: true },
        { action: "Walls", detail: "stop you, never a ghost’s path: it goes where you went.", helpOnly: true },
        { action: "Keys:", detail: "arrows or WASD (hold) run.", helpOnly: true },
        { action: "The same deck", detail: "for everyone: the walls and every life’s cells.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 9 lives with long dotted trails ahead of each ghost, and 5 shields, 4 of them for the full shield points; Normal is 10 with short trails and 4 shields; Hard is 10 longer lives, faster, with 5 shields and a trail only as a ghost is about to cross you; Expert is faster again with 4, and a ghost that reaches its end turns round and runs back, so none ever leaves.", helpOnly: true },
      ],
      score: liveStdHelp("pastlives"),
    },
    // Return to Sender (Action, senderRev 3, 1 Jan 2027; docs/arcade-standard/sender.md): one at a time. A check that pins
    // `senderPreVolley` reads senderRev 2's words.
    sender: !dealPinned("senderPreVolley") ? {
      goal: "Send the ships’ own missiles back to them and save the city.",
      how: [
        { action: "Hold anywhere", detail: "to open a gravity well. Missiles that fall into its ring are caught and swing round it." },
        { action: "Blink,", detail: "thumb off and straight back on, to throw one. The outside one always goes first, and the rest stay." },
        { action: "Lift", detail: "to throw them all at once." },
        { action: "Match the colour:", detail: "a ship hit by its own missile goes down in one. Only the next one to go shows its line, and its ship is ringed." },
        { action: "Full house:", detail: "send a whole volley of three or more home, none wasted. Two in a run pay in full." },
        { action: "The longer it swings", detail: "the harder it flies. Three laps close a gold ring: only that goes through steel.", helpOnly: true },
        { action: "The ships move,", detail: "so throw as the line comes round to where the ship is now. A shot that only just misses its own ship is helped onto it, less on the harder levels.", helpOnly: true },
        { action: "The dots", detail: "over the well are what it holds, next to go first. They turn gold as the volley gets home.", helpOnly: true },
        { action: "Hold too long", detail: "and the well snaps: the ring round its middle shows how long is left.", helpOnly: true },
        { action: "Another ship’s missile", detail: "takes more hits to sink it, pays less and breaks the full house.", helpOnly: true },
        { action: "Each dome", detail: "cracks at the first hit and falls at the second. All three down and the run ends.", helpOnly: true },
        { action: "The flagship", detail: `is last. It takes ${VOLLEY_LEVELS.normal.plates} of its own missiles on Easy and Normal and ${VOLLEY_LEVELS.expert.plates} on Hard and Expert.`, helpOnly: true },
        { action: "The same waves and shots", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "on Easy and Normal the line turns gold when the shot is going home; on Hard and Expert you judge it. Each level up is faster, with more ships that move more. Steel starts on Normal.", helpOnly: true },
      ],
      score: liveStdHelp("sender"),
    } : {
      goal: "Fling the ships’ own missiles back at them and save the city.",
      how: [
        { action: "Hold anywhere", detail: "to open a gravity well. Missiles inside its ring are caught and swing round it." },
        { action: "Lift", detail: "to let go: each missile flies off in a straight line, the way it is pointing." },
        { action: "Match the colour", detail: "to return it to its sender. A ship hit by its own missile, once you have let it go, scores the most." },
        { action: "Don’t hold too long:", detail: "the ring runs down, and a well that snaps takes a second to come back." },
        { action: "The middle is deadly:", detail: "a missile that hits it blows the well up. Open beside a missile, not on it." },
        { action: "The short line", detail: "on a missile you hold is the way it would fly if you let go now. It turns gold when that takes it home, with a little help if the line only just passes its ship. It is shorter on the harder levels.", helpOnly: true },
        { action: "Drag", detail: "to move the well and carry what it holds. It stays below the ships.", helpOnly: true },
        { action: "Each dome", detail: "cracks at the first hit and falls at the second. All three down and the run ends.", helpOnly: true },
        { action: "Another ship’s missile", detail: "only wears a big ship down. On Hard the big ships are armoured against it, and on Expert every ship is.", helpOnly: true },
        { action: "The flagship", detail: "is the last wave: 2 of its own missiles on Easy, 3 on Normal, 4 on Hard and 5 on Expert.", helpOnly: true },
        { action: "The same waves and shots", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy is slow, with the longest line; Normal is quicker; Hard is faster again, with armour; Expert adds a ship from the start, twins that need two of their own, and the shortest hold.", helpOnly: true },
      ],
      score: liveStdHelp("sender"),
    },
    // Swallow the Sun (Retro, swallowRev 2, 30 Dec 2026; docs/arcade-standard/swallow.md): steer, eat, skim, the sun; the levels.
    swallow: {
      goal: "Eat your way up until you can swallow the sun.",
      how: [
        { action: "Drag anywhere", detail: "to steer. A short push is full speed, and the hole swings the way your thumb goes." },
        { action: "Eat", detail: "any world smaller than you, and you grow. A bigger one tears a piece off you." },
        { action: "Skim", detail: "a bigger world: fly close without touching and you peel it down until you can eat it." },
        { action: "The sun", detail: "comes last. Skim it down to your size, then swallow it to win." },
        { action: "You fade", detail: "all the time, faster the bigger you are, so keep eating.", helpOnly: true },
        { action: "The gold light", detail: "streaming to you means a skim is working. Closer peels no faster, but too close touches.", helpOnly: true },
        { action: "A trail of dots", detail: "points to a world you can eat when you have gone a while without one.", helpOnly: true },
        { action: "The arrow", detail: "at the edge of the screen points to the sun.", helpOnly: true },
        { action: "Touching the sun", detail: "before you are big enough ends the run.", helpOnly: true },
        { action: "Keys:", detail: "arrows or WASD steer.", helpOnly: true },
        { action: "The same system", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has wide skims and rings what is too big; Normal needs closer skims; Hard sends big worlds in pairs that swing round each other; Expert has the closest skims, more pairs and flares off the sun.", helpOnly: true },
      ],
      score: liveStdHelp("swallow"),
    },
    // Flail (Retro, flailRev 1, 27 Dec 2026; flailRev 3, 1 Jan 2027; docs/arcade-standard/flail.md): swing, throw, call it home, big cuts; the levels.
    flail: {
      goal: "Throw the spiked ball through all six waves and call it home.",
      how: [
        { action: "Hold and circle", detail: "to swing the ball. The ring round it closes as it speeds up." },
        { action: "Let go", detail: "to throw it along the dotted line. At full speed it goes through everything; a slow one stops at the first ship." },
        { action: "Touch", detail: "to call it home through whatever is in its way. Until it is back you have nothing to hit with." },
        { action: "Big cuts", detail: "one throw that wrecks five or more, out and home together." },
        { action: "Few throws", detail: "score best. A ship hit on the chain counts as a throw, and stops the swing." },
        { action: "Keep flying", detail: "while it comes: its way home bends to you, so you choose what it cuts.", helpOnly: true },
        { action: "Armour", detail: "stops anything but a full-speed throw.", helpOnly: true },
        { action: "Mines", detail: "blow up when the ball hits them and take everything near with them, you too.", helpOnly: true },
        { action: "Chargers", detail: "line up on you, then dash straight. Step aside once the line stops moving.", helpOnly: true },
        { action: "The boss", detail: "comes last and takes several full-speed hits, one on the way out and one on the way home.", helpOnly: true },
        { action: "On a computer:", detail: "hold the mouse button and circle, or fly with the arrows or WASD. Space throws the ball, and calls it home.", helpOnly: true },
        { action: "The same waves", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy waves come slowly and bend your throw most towards the best cut; Normal waves turn as they come; Hard adds mines and more armour; Expert adds chargers and helps your aim least.", helpOnly: true },
      ],
      score: liveStdHelp("flail"),
    },
    reactor: {
      goal: "Keep every gauge in its range and clear the alarms.",
      how: [
        { action: "Hold a key", detail: "to move a system: Rods raise power, Coolant cools the heat, Vent lets pressure out." },
        { action: "Each key nudges another:", detail: "Rods heat the core, Coolant and Vent take a little power (from Normal)." },
        { action: "Power in its range", detail: "makes electricity, and in the gold stripe double. Go over the red line above it and output cuts out for 3 seconds." },
        { action: "Peak Demand:", detail: "three 10-second bursts, one for each of the three lamps. Each counts down from 5 seconds; the last runs to the buzzer. The gold stripe makes four times as much while every system is in range. From Normal, each burst pushes up the gauge with the climbing arrows." },
        { action: "An alarm", detail: "pushes one gauge out: tap its steps in order before its time runs out. The gold step is next. On Expert you see one step at a time. A wrong tap starts it again." },
        { action: "The turbine (Normal up):", detail: "hold Steam to follow the grid’s demand; it takes pressure with it. On Normal it holds steady for the first 8 seconds." },
        { action: "The reserve (Hard up):", detail: "Coolant drains it; hold Refill to top it up, which costs power." },
        { action: "The backup (Expert):", detail: "it trips twice, which halves Coolant and Refill; hold Start and let go in the green to restart it.", helpOnly: true },
        { action: "Heat at the top", detail: "melts the core and ends the run.", helpOnly: true },
        { action: "The same drift, alarms, demand and bursts", detail: "for everyone.", helpOnly: true },
        { action: "On a computer:", detail: "hold A, S and D for Rods, Coolant and Vent, and Q, W and E for Steam, Refill and Start. Press 1 to 6 for the alarm’s steps.", helpOnly: true },
        { action: "Levels:", detail: "Easy has three gauges with wide ranges and 3 alarms; Normal adds the turbine and has 5; Hard adds the reserve and has 7; Expert adds the backup and has 9, with the narrowest ranges.", helpOnly: true },
      ],
      score: liveStdHelp("reactor"),
    },
    outpost: {
      goal: "Hold the base through six waves.",
      how: [
        { action: "Read the strip", detail: "at the top: what comes next and how many. Each kind has a colour, and its line on the map is the way it will take. Tap a card to see its line alone." },
        { action: "Tap a spot,", detail: "then a tower. Tap a tower to upgrade it down one of two paths, or to sell it." },
        { action: "The big button", detail: "starts the wave. Going early pays coins. Then it raises the bridge, and lowers it again." },
        { action: "Bridge up:", detail: "troops and bikes turn back to the ford, the longer way round. Tanks, shields and medics wait at the gate, under your towers. Anything on the bridge as it rises tips into the river." },
        { action: "A dashed line", detail: "is the way round troops and bikes would take if the bridge were up.", helpOnly: true },
        { action: "Flyers", detail: "go straight over everything. Mortar, Tar and Flame can’t reach them.", helpOnly: true },
        { action: "Armour", detail: "on tanks turns small shots. Lance and Flame get through it.", helpOnly: true },
        { action: "Shields", detail: "halve every hit on the others near them, and medics heal them. Stop those first.", helpOnly: true },
        { action: "High ground,", detail: "the spots on a hill, lets a tower reach further.", helpOnly: true },
        { action: "Towers that work together:", detail: "the gold words under the map say what each goes well with, such as Flame on enemies Tar has slowed.", helpOnly: true },
        { action: "The bridge holds", detail: "for only so long each wave. Its time is on the button and comes back with the next wave.", helpOnly: true },
        { action: "The base has 100 health.", detail: "Bigger enemies take more of it, and at nothing the run ends.", helpOnly: true },
        { action: "On a computer:", detail: "1 to 5 pick a tower, 1 and 2 an upgrade, Space works the big button, Backspace sells and Escape lets go.", helpOnly: true },
        { action: "Levels:", detail: "Easy has troops, bikes and tanks and four towers; Normal adds flyers and a fifth tower; Hard adds shields and mostly two kinds a wave; Expert adds medics, tougher enemies and shorter pauses.", helpOnly: true },
        { action: "The same valley, shop and waves", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("outpost"),
    },
    pyramid: {
      goal: "Clear the pyramid in pairs that add to 13.",
      how: [
        { action: "Tap two uncovered cards", detail: "that add to 13 to remove them: Q+A, J+2, 10+3, 9+4, 8+5, 7+6." },
        { action: "A King", detail: "is 13 on its own: one tap removes it." },
        { action: "Tap the stock", detail: "to turn a card onto the waste; the waste’s top card pairs too." },
        { action: "One pass:", detail: "the stock is turned once; a waste card is buried by the next draw, so free its partner in time.", normalOnly: true },
        { action: "Undo and Reset", detail: "at the bottom take back the last action or go back to the deal (Reset asks first); the clock runs on.", helpOnly: true },
        { action: "Stuck?", detail: "With no move left, Undo or Reset to try another order; the run carries on to the buzzer.", helpOnly: true },
        // D6 (23 Nov 2026): Normal only; pyramidRev 4's taller levels fill the pairs part at their own figure (their score line).
        { action: "Pairs of two pyramid cards", detail: "score extra, 2 each, up to ten.", helpOnly: true, normalOnly: true },
        { action: "Every deal", detail: "can be cleared with pyramid pairs and Kings alone, but only in the right order: look before you pair.", helpOnly: true },
        { action: "Same deal", detail: "for everyone.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        // pyramidRev 5 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every pyramid card you remove counts twice towards your cards (one undone and removed again counts once). The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        { action: "Levels:", detail: "Easy is a 6-row pyramid with three passes through the stock, glowing pairs and free hints; Normal 7 rows and one pass; Hard 8 rows, one pass, no glow or hints; Expert 9 rows, one pass and exactly three Kings.", helpOnly: true },
      ],
      score: liveStdHelp("pyramid"),
    },
    nightshift: {
      goal: "Take the gold from three floors and reach the van.",
      how: [
        { action: "Tap a tile", detail: "to walk there; you go round walls and crates. Tap yourself to stop." },
        { action: "Keep out of the light.", detail: "Being spotted sends you back to the floor’s entrance without its gold." },
        { action: "Step on the gold", detail: "to take it: the exit unlocks, shutters move and security lights come on." },
        { action: "Plan the way out first:", detail: "steel shutters move when the gold is taken. One with a red lamp is shut and will open; one with a blue lamp is open and will shut. Hatched floor shows where a security light will point. The lights take just under a second to come on.", helpOnly: true },
        { action: "Guards, cameras and lights", detail: "keep fixed patterns, so watch them and pick your moment. Hatched floor also shows where a turning light goes next. The entrance is always safe.", helpOnly: true },
        { action: "Automatic doors", detail: "open and close on a steady cycle; your walk waits at a shut one. Conveyors carry you an extra tile at a time: tap one to ride it to the end.", helpOnly: true },
        { action: "Spotted:", detail: "that floor’s gold goes back, its security resets and it no longer counts as unseen. Guards and the clock carry on; earlier floors are safe.", helpOnly: true },
        { action: "The view follows you.", detail: "A gold glow at the edge shows which way the gold is, and a blue one the open exit.", helpOnly: true },
        { action: "On a computer:", detail: "click a tile, or step with the arrow keys or W, A, S and D.", helpOnly: true },
        { action: "Speed:", detail: dealPinned("arcadePreDifficulty") ? "counts only when all three floors are escaped." : "counts only when all three floors are escaped, and the target is close to the quickest way through. Take about twice that and it pays nothing.", helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? "Easy has simple patrols, plenty of cover and 120 seconds; Normal adds automatic doors, conveyors and a second way out, in 105 seconds; Hard has overlapping patrols and 100 seconds; Expert the most security, the longest lights and 90 seconds." : "Easy has simple patrols, plenty of cover and 120 seconds; Normal adds automatic doors, conveyors and a second way out, in 105 seconds; Hard has overlapping patrols and 100 seconds; Expert adds more guards and lights, in 90 seconds.", helpOnly: true },
        { action: "Same floors, same security,", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("nightshift"),
    },
    golfsol: {
      goal: "Clear all seven columns onto the foundation.",
      how: [
        { action: "Tap a column", detail: "to play its bottom card when it is one higher or lower than the foundation. Suits don’t matter." },
        { action: "No wrapping:", detail: "nothing goes between a King and an Ace." },
        { action: "Tap the stock", detail: "when stuck: its card becomes the new foundation." },
        { action: "Runs:", detail: "four or more cards in a row without drawing score extra, 4 each, up to five.", helpOnly: true },
        { action: "Undo and Reset", detail: "at the bottom take back the last action or go back to the deal (Reset asks first); the clock runs on.", helpOnly: true },
        { action: "Every deal", detail: "can be cleared without seeing the stock, and with five runs of four.", helpOnly: true },
        { action: "Same deal", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("golfsol"),
    },
    rummy: {
      goal: "Arrange your seven cards into sets and runs, then go out.",
      how: [
        { action: "Draw:", detail: "tap the stock or the top of the discard pile." },
        { action: "Discard:", detail: "tap a loose card." },
        { action: "A set", detail: "is three or four of a rank; a run is three or more of a suit in order (Ace low)." },
        { action: "When all seven combine,", detail: "you go out: RUMMY!" },
        { action: "Your best groups", detail: "are laid out for you and regrouped as the hand changes. A card counts in one group only.", helpOnly: true },
        { action: "A card you take from the discard pile", detail: "can’t be thrown straight back on the same turn.", helpOnly: true },
        { action: "The count", detail: "by the stock is your turn and the target: careful play without seeing the stock has gone out in that many turns on this deal.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 120 seconds and starts with three cards combined; Normal has 90 seconds, Hard 75 and Expert 60, all starting with none, and the hands need more rebuilding at each step.", helpOnly: true },
        { action: "Same cards", detail: "for everyone, in the same order.", helpOnly: true },
      ],
      score: liveStdHelp("rummy"),
    },
    muggins: {
      goal: "Play out your dominoes and score with the ends.",
      how: [
        { action: "Pick a tile,", detail: "then tap either lit end to lay it there; each end shows what it would score. Play takes the higher." },
        { action: "Score:", detail: "whenever the two open ends add to 5, 10, 15 or 20, that total scores. A double at an end counts both halves." },
        { action: "Draw", detail: "takes the pile’s face-up next tile when nothing in your hand fits; the one after turns over." },
        { action: "The round ends", detail: "when your hand is empty, at the buzzer, or when the pile is empty and nothing fits.", helpOnly: true },
        { action: "Big plays:", detail: "a single play scoring 15 or 20 scores extra, up to two.", helpOnly: true },
        { action: "Undo and Reset", detail: "take back plays back to your latest draw (a draw is final), or go back to it; the clock runs on.", helpOnly: true },
        { action: "Same start, hand and pile", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("muggins"),
    },
    rally: {
      // rallyRev 18 (the difficulty pass, 2 Jan 2027; docs/gameplay/games/rally.md): setups and finishes with gold.
      goal: "Attack with gold, keep blue alive.",
      how: [
        { action: "Drag the paddle.", detail: "Keep the blue ball alive." },
        { action: "Gold onto pink", detail: "lights a finish." },
        { action: "Then hit a finish:", detail: `wide ${RALLY_BUILD_PTS.standard}, narrow ${RALLY_BUILD_PTS.difficult}.` },
        { action: "Drag to move the paddle", detail: "along the bottom.", helpOnly: true },
        { action: "Every return", detail: "makes the paddle narrower and the balls faster.", helpOnly: true },
        { action: "Aim with the paddle:", detail: "where the ball meets it sets the angle, the edges the widest. As a gold ball comes near, dots show where it would go from there. Walls and bumpers bounce a ball like a mirror, never at random.", helpOnly: true },
        { action: "Swipe as you hit", detail: "to spin the return: it sets off the way you swiped, then curves back round the other way. Spin aims a shot; it scores nothing itself.", helpOnly: true },
        { action: "The first gold ball", detail: `arrives after ${RALLY_BUILD_LEVELS.normal.goldAtS[0]} second. Lose one and another arrives ${RALLY_ATTACK_TUNING.goldBackTicks / 60} seconds later; it costs no life.`, helpOnly: true },
        { action: "Setup:", detail: "return a gold ball onto a pink pad on the far wall. The ball burns white: your next return of it can score a finish.", helpOnly: true },
        { action: "Finish:", detail: `send the white ball onto one of the two finish panels, the wide cyan one (${RALLY_BUILD_PTS.standard}) or the narrow gold one (${RALLY_BUILD_PTS.difficult}). Off the side walls counts too. Miss and it stays white, so try again; only losing that ball, or blue, puts it out.`, helpOnly: true },
        { action: "The pads and panels", detail: "take new places on the wall after each finish or lost chance, the same for everyone in the room.", helpOnly: true },
        { action: "Lose blue", detail: `and you lose a life and every lit chance. The small balls at the top left show your lives. Blue serves again from mid-court after ${RALLY_ATTACK_TUNING.blueBackTicks / 60} seconds; gold and the clock carry on.`, helpOnly: true },
        { action: "The run ends", detail: "when you lose your last blue ball, at 200, or after 60 seconds. You keep what you have scored.", helpOnly: true },
        { action: "Bumpers in mid-court", detail: `bounce the balls. On Normal one comes at ${RALLY_BUILD_LEVELS.normal.bumper1S} seconds and another at ${RALLY_BUILD_LEVELS.normal.bumper2S}; a ring closes in on the place first.`, helpOnly: true },
        { action: "Levels:", detail: `Easy has a wider paddle, slower balls, no bumpers and ${RALLY_BUILD_LEVELS.easy.lives} lives; Hard a narrower paddle, the bumpers sooner and a second gold ball after ${RALLY_BUILD_LEVELS.hard.goldAtS[1]} seconds; Expert the narrowest paddle and finishes, two gold balls, the fastest balls and ${RALLY_BUILD_LEVELS.expert.lives} lives. With two gold balls each has its own chance.`, helpOnly: true },
      ],
      score: liveStdHelp("rally"),
    },

    steady: {
      goal: "Stay inside the track.",
      how: [
        {
          action: "Slide the ball left and right",
          detail: "to stay inside the track. It gets narrower and faster.",
        },
        { action: "Touching an edge", detail: "costs a touch every half second until you’re back inside." },
        { action: "Keep your finger down", detail: "– lifting it for more than half a second costs touches too." },
      ],
      score: "150 − 5 per touch.",
    },
    slice: {
      goal: "Slice the flying food. Don’t cut the chillies.",
      how: [
        { action: "Swipe through food.", detail: "3+ in one swipe is a combo." },
        { action: "Golden fruit and 3 breads in a row", detail: "score more." },
        { action: "Cut food near a chilli;", detail: "never cut one." },
        { action: "Never cut a chilli:", detail: `it costs ${SLICE_V11_CHILLI} points and ends your combo.`, helpOnly: true },
        { action: "Cut a bottle:", detail: "ketchup, mustard or mayo power-up.", helpOnly: true },
        { action: "Combo:", detail: `three foods in one swipe start it and each one renews its 10 seconds. Every food cut while it is live adds to the combo’s ${SLICE_V11_COMBO_CAP}, all of it at ${SLICE_V12_COMBO_FULL}.`, helpOnly: true },
        { action: "The food:", detail: "bread, watermelons, oranges and apples; the bright red chillies are the ones to miss.", helpOnly: true },
        { action: "Golden fruit:", detail: `the golden apples, ${SLICE_V9_GOLDS} a run, share ${SLICE_V11_GOLD_CAP} points.`, helpOnly: true },
        { action: "Bread tickets:", detail: `${SLICE_V11_TICKET_BREADS} breads cut in a row fill a ticket (other food in between is fine; a bread you miss starts the count again). Tickets share ${SLICE_V11_TICKET_CAP} points.`, helpOnly: true },
        { action: "Dodges:", detail: `cut a food while it is within ${SLICE_V11_CLOSE} px of a chilli (and don’t cut the chilli): ${SLICE_V11_DODGE_POINTS} each, up to ${SLICE_V11_DODGE_CAP}.`, helpOnly: true },
        { action: "Bottles:", detail: "ketchup stops chillies, mustard slows time, mayo pulls food together. They score nothing themselves.", helpOnly: true },
        { action: "Saucy (ketchup): 3 chilli-free seconds.", detail: "Simmer (mustard): 4 slow seconds. Squeeze (mayo): nearby food gathers where you cut it.", helpOnly: true },
        { action: "One finger-down-to-up path counts together", detail: "– curves too, up to the full height of the screen.", helpOnly: true },
      ],
      // sliceRev 12 (3 Nov 2026, docs/arcade-standard/slice.md): the share of food cut on a straight line from half of
      // it to 120, then the four parts. sliceRev 13 (Nov 2026, the scoring audit): the food and combo lines start at 0.
      score: scoreList([
        { label: "Food", how: "slice the food thrown up; every piece counts the same", max: SLICE_V11_CORE },
        { label: "Combos", how: "slice several foods in one swipe", max: SLICE_V11_COMBO_CAP },
        { label: "Golden fruit", how: "slice the golden fruit", max: SLICE_V11_GOLD_CAP },
        { label: "Bread tickets", how: "slice the bread", max: SLICE_V11_TICKET_CAP },
        { label: "Dodges", how: "let the chillies pass", max: SLICE_V11_DODGE_CAP },
      ], { penalties: [`Each chilli you slice costs ${SLICE_V11_CHILLI} and ends the combo`], total: SLICE_V9_MAX }),
    },
    // bubbleRev 17 (the earned shots and swinging clusters, Stage 2, 2 Jan 2027; docs/gameplay/games/bubble.md).
    bubble: {
      goal: "Cut coral roots to free treasure.",
      how: [
        { action: "Drag to aim,", detail: "further for speed; lift to shoot." },
        { action: "Pop a root bubble", detail: "and it all swings or falls." },
        { action: "Good shots", detail: "fill a seat; tap it to load it." },
        { action: "Three of a colour pop", detail: "when they touch. Bounce shots off the walls to reach round the reef.", helpOnly: true },
        { action: "Coral roots", detail: "on the ceiling hold the reef up. A bubble stays only while touching bubbles join it to a standing root; the rest falls at once. A cut root never grows back, and a shot that sticks where no root holds it falls away.", helpOnly: true },
        { action: "Swinging clusters:", detail: `most clusters hang from two roots. Cut one and what is left swings up to ${BUB_V17_SWING} bubbles across, towards the root that still holds it, until it meets the wall or another cluster. Three of a colour that meet there pop too, and can cut the next root. Cut both roots and it all falls.`, helpOnly: true },
        { action: "While you aim,", detail: "the bubbles your shot would pop light up warm white, and those that would fall with them light up pale blue. Faint bubbles show where a cluster would swing to, and the seats show what the shot would earn.", helpOnly: true },
        { action: "Three earned shots", detail: "sit beside the gun. The ring round each seat fills as you get closer. Tap a full seat to load its shot, tap it again to put it back, and keep it as long as you like. A seat holds one, and earns nothing while it is full. Firing one costs no shot and never breaks your run of matches.", helpOnly: true },
        { action: "The Joker (crown):", detail: `make ${BUB_V17_EARN[0]} matches in a row. It counts as every colour at once, so every pair it touches pops.`, helpOnly: true },
        { action: "The Mine (spikes):", detail: `drop ${BUB_V17_EARN[1]} bubbles with one shot. It blows away every bubble near where it lands, but never a chest.`, helpOnly: true },
        { action: "The Torpedo:", detail: `free ${BUB_V17_EARN[2]} chests. It bores straight through ${BUB_V17_TORPEDO_HITS} bubbles of any colour; a chest stops it.`, helpOnly: true },
        { action: `${BUB_V8_CHESTS} treasure chests`, detail: "sit in the reef. Nothing matches a chest: cut what holds it up so it falls.", helpOnly: true },
        { action: "Swap", detail: "as often as you like while no shot is in the air: tap the next bubble or the loaded one. On a keyboard X swaps, and 1, 2 and 3 load the Joker, the Mine and the Torpedo.", helpOnly: true },
        { action: "Let go to shoot.", detail: "A faster shot follows exactly the same path, only quicker.", helpOnly: true },
        { action: "The reef comes down", detail: "a row after a set number of shots. If it reaches the red rope the run ends, and you keep the bubbles and chests you have cleared.", helpOnly: true },
        { action: "Ninety seconds", detail: "on the same reef and the same bubbles for everyone. Clear the reef to finish early; a shot in the air as time runs out still counts.", helpOnly: true },
        { action: "Levels:", detail: `Easy deals three colours, a root for each section, an aim line that shows two bounces and the reef coming down every ${BUB_V17_LEVELS.easy.every} shots; Normal five colours and two clusters on two roots each, every ${BUB_V17_LEVELS.normal.every} shots; Hard joins the clusters, so one can hold up another, with an aim line to one bounce, every ${BUB_V17_LEVELS.hard.every} shots; Expert six colours (the pearl white seahorse is the sixth), clusters joined twice and a short aim line, every ${BUB_V17_LEVELS.expert.every} shots. All the shot points take ${BUB_V17_LEVELS.easy.par} shots on Easy, ${BUB_V17_LEVELS.hard.par} on Hard and ${BUB_V17_LEVELS.expert.par} on Expert.`, helpOnly: true },
      ],
      // bubbleRev 11 (the arcade scoring standard): every part, its maximum and how it pays, 200 in all.
      score: liveStdHelp("bubble"),
    },
    beat: {
      goal: "Tap the notes in time.",
      how: [
        { action: "Tap a lane", detail: "as its note reaches the line." },
        { action: "Hold long ones,", detail: "swipe arrows, tap pairs twice." },
        { action: "Tap a panel:", detail: "left is easier, right pays more." },
        { action: "The track:", detail: "75 seconds in six sections, the same notes for everyone. Rooms and the Daily share one track a day; in Practice pick one, or shuffle.", helpOnly: true },
        { action: "The five choices:", detail: "one in every section after the intro. The panels show both parts first. While they are lit, tap any lane on the left half for Standard (blue) or on the right half for Advanced (gold); a middle lane is neither. The part starts a bar later.", helpOnly: true },
        { action: "Not choosing", detail: "plays Standard with one missed note.", helpOnly: true },
        { action: "Closer is better:", detail: dealPinned("arcadePreDifficulty") ? "Perfect scores all of a note, Good three quarters, OK a quarter, a miss nothing." : "Perfect scores all of a note, Good half, OK a tenth, a miss nothing.", helpOnly: true },
        { action: "Long notes:", detail: "press as the front reaches the line and let go as the end does. Both must be Perfect for Perfect, or within Good for Good; otherwise it is a miss.", helpOnly: true },
        { action: "Arrow notes:", detail: "flick your finger that way in the lane as the note reaches the line. A plain tap won’t hit them, and the wrong way is a miss.", helpOnly: true },
        { action: "Double taps:", detail: "two notes joined by a bar in one lane. Tap both.", helpOnly: true },
        { action: "Fever:", detail: "starts by itself after a good run and lasts 8 seconds. It lifts the music and scores nothing extra.", helpOnly: true },
        { action: "The lead tune", detail: "drops away when you miss and comes back when you hit.", helpOnly: true },
        { action: "A tap with no note", detail: "costs nothing.", helpOnly: true },
        // Levels (beatRev 16, 22 Dec 2026; docs/arcade-standard/beat.md "beatRev 16").
        { action: "Levels:", detail: `${dealPinned("arcadePreDifficulty") ? "" : "every song opens plain and ends busy. "}Easy has three lanes, the fewest notes, wide timing and slow notes; Normal four lanes and a fifth from the Instrumental; Hard five lanes, busier, tighter and faster; Expert six lanes, the busiest parts and the fastest notes.`, helpOnly: true },
      ],
      score: liveStdHelp("beat"),
    },

    ricochet: {
      goal: "Climb the temple. First to the summit wins.",
      how: [
        { action: "Tap", detail: "to leap to the other wall; tap in the air to jump again." },
        { action: "Wait on the wall", detail: "to crouch, then tap to spring higher." },
        { action: "Catch a sky lantern;", detail: "tap its left or right to kick away." },
        { action: "The crouch:", detail: "you slide down as it builds. Once you are fully crouched, waiting only loses height.", helpOnly: true },
        { action: "Second jump:", detail: dealPinned("arcadePreDifficulty") ? "one in every leap, and it always kicks you higher. Save it to clear a blade or to reach higher." : "one in every leap, as strong as the crouch you leapt from. After a hasty tap it gains very little.", helpOnly: true },
        { action: "Stone, ice and moss:", detail: "stone slides slowly. Ice slides fast and allows less than half a crouch, so leave it early. Moss grips and builds a crouch quickest.", helpOnly: true },
        { action: "Vines:", detail: "hold to climb. Let go, then tap to leap.", helpOnly: true },
        { action: "Ledges", detail: "in the middle of the shaft hold you still while you plan. The clock keeps running.", helpOnly: true },
        { action: "Sky lanterns", detail: "carry you up safely. A kick from one has the power of a full crouch. A lantern comes back a few seconds after its ride.", helpOnly: true },
        { action: "Blades and shurikens", detail: "knock you down and stun you for a second, then you are safe for a moment. You are never out, and your highest point is kept.", helpOnly: true },
        { action: "The clock:", detail: "90 seconds. The sooner you reach the summit, the more points.", helpOnly: true },
        { action: "The summit", detail: "is the red bridge at the top. You reach it when the middle of your body gets there, even if a blade touches you at that moment or the clock is about to run out.", helpOnly: true },
        { action: "If nobody gets there,", detail: "the highest point reached wins.", helpOnly: true },
        { action: "On a computer:", detail: "Space, Up or W jumps, and holds on a vine. Left or A and Right or D pick a side from a lantern.", helpOnly: true },
        { action: "Levels:", detail: "every tower fills up with blades and shurikens as you climb. Easy is 550 m with few blades; Normal 525 m; Hard 490 m with more ice and more blades; Expert 480 m, the most blades, the fastest shurikens and pairs of lanterns.", helpOnly: true },
      ],
      score: liveStdHelp("ricochet"),
    },
    wordfall: {
      goal: "Make words to clear the falling letters.",
      how: [
        { action: "Tap touching tiles", detail: "to spell a word." },
        { action: "Tap the last again or Enter;", detail: "3+ letters." },
        { action: "Don’t let a column", detail: "overflow." },
        { action: "Touching", detail: "means any of 8 directions; each tile once.", helpOnly: true },
        { action: "A real word", detail: "clears its tiles; tiles above fall.", helpOnly: true },
        { action: "Not a word?", detail: "The tiles shake and the chain clears – no penalty.", helpOnly: true },
        { action: "Tiles drop faster", detail: "every 18 seconds; Qu counts as two letters.", helpOnly: true },
        { action: "If a new tile can’t fit", detail: "into a full column, the run ends.", helpOnly: true },
      ],
      score: `Longer words score more. Overflow a column and the run ends. Word points: 3 letters 1, 4 = 2, 5 = 4, 6 = 7, 7+ = 11 (a Qu tile counts as two letters). More points, higher score: 21 points ≈ ${bandMapTotal(WORDFALL_BANDS_MAP, 21)}, 31 ≈ ${bandMapTotal(WORDFALL_BANDS_MAP, 31)}, 35 ≈ ${bandMapTotal(WORDFALL_BANDS_MAP, 35)}, 40 ≈ ${bandMapTotal(WORDFALL_BANDS_MAP, 40)}, 150 at 46.`,
    },
    tendrop: {
      goal: "Hit all ten targets exactly.",
      how: [
        { action: "Tap falling tiles", detail: "to apply them to the total." },
        { action: speedPreAgreedPinned() ? "×2, ÷2, ÷3 and −N" : "×2, ÷2 and −N", detail: "change the total." },
        { action: "Overshoot", detail: "and the total drops to 0." },
        ...(speedPreAgreedPinned()
          ? [{ action: "Gold tiles:", detail: "hit a target with one for bonus points." }, { action: "Tiles apply", detail: "in the order you tap them.", helpOnly: true }]
          : [
              { action: "Look ahead:", detail: "the next three tiles and the next target are shown." },
              { action: "Press a tile", detail: "to see where it lands; let go to use it, or drag away to leave it.", helpOnly: true },
              { action: "Clear", detail: "puts the current total back to 0. It counts as one tile.", helpOnly: true },
              { action: "Each target", detail: "starts from 0. Targets you’ve hit are safe, and the same tiles fall for everyone.", helpOnly: true },
            ]),
        { action: "A ÷ that doesn’t divide exactly", detail: "is refused.", helpOnly: true },
        { action: "Levels:", detail: "Easy 8 targets up to 60, plus and minus only, falling slowly; Hard 10 targets from 40 to 250, falling faster, lots of ×2; Expert 8 targets from 150 to 400, every operator.", helpOnly: true },
      ],
      // tenRev 5 (the scoring standard, the dealt stamp): standard/numberText.ts.
      score: standardNumberHelp("tendrop"),
    },
    clayshoot: speedPreAgreedPinned()
      ? {
          goal: "Shoot all 25 clays without hitting a bird.",
          how: [
            { action: "Tap a clay", detail: "to shoot exactly there." },
            { action: "Gold clays", detail: "are faster and worth double." },
            { action: "Don’t shoot", detail: "the 14–16 white birds." },
            // clayRev 13 (the Speed redesign, 14 Dec 2026): the double barrel.
            ...(speedPreRedesignPinned()
              ? [{ action: "Unlimited shots,", detail: "no reload.", helpOnly: true }]
              : [{ action: "Two shells:", detail: "swipe down on the gun to reload (0.6 s)." }]),
            { action: "Later on, two fly at once", detail: "– keep watching both edges.", helpOnly: true },
            { action: "Each bird hit", detail: "costs 10.", helpOnly: true },
            ...(speedPreRedesignPinned()
              ? [{ action: "Aim, don’t spray:", detail: "30 shots that hit nothing are free, then every 20 more cost 1.", helpOnly: true }]
              : [{ action: "Reload in a lull:", detail: "with both barrels empty a shot only clicks; a triple’s third clay comes late enough to reload.", helpOnly: true }]),
            // clayRev 13: the reload takes the fourth intro line; doubles and streaks move to the help.
            { action: "Doubles and streaks:", detail: "hit both clays of a pair, and clays in a row, for bonuses.", ...(speedPreRedesignPinned() ? {} : { helpOnly: true }) },
            { action: "The hit streak", detail: "grows ×2 from the 5th clay in a row, ×3 from the 10th, ×4 from the 15th; a clay that gets away or a bird ends it.", helpOnly: true },
            // clayRev 12 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
            { action: "Overcharge:", detail: "once a run, for 8 seconds, every clay you hit counts twice towards your hits. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
            { action: "Levels:", detail: "Easy 20 slower clays, 3 doubles, 6 birds; Hard 30 fast clays, every one in a double, 24 birds; Expert 36 of the fastest, every one in a triple, 32 birds.", helpOnly: true },
          ],
          score: scoreList([
            { label: "Clays", how: "more for each clay hit, a gold one worth double, and a bonus for all 25 with no bird hit", max: bandMapTotal(CLAY_QUICK_HIT_MAP, 150) },
            // clayRev 10 (the Speed overhaul): the wider window; the pinned clayRev 9 keeps its words.
            // D3's clayRev 11 (d3Normal.ts): most of them quick is all of it; the pinned stamps keep their words.
            { label: "Quick hits", how: clayQuickHitsText(clayQuickWindowText()), max: CLAY_QUICK_POINTS },
            { label: "Doubles", how: `hit both clays of each of the ${CLAY_DOUBLES} doubles, more for quick hits`, max: CLAY_DOUBLE_POINTS * CLAY_DOUBLES },
            { label: "Streak", how: "hit all 25 in one unbroken streak, more for quick hits", max: CLAY_STREAK_POINTS },
            // clayRev 13 (the Speed redesign): two shells and the reload replace the spray penalty.
          ], { penalties: speedPreRedesignPinned() ? ["Each bird hit costs 10", "After 30 shots, every 20 that hit nothing cost 1"] : ["Each bird hit costs 10"], total: "{max}" as unknown as number }),
        }
      : {
          // clayRev 14 (the agreed gameplay, 22 Dec 2026).
          goal: "Shoot all 25 clays. Miss the birds.",
          how: [
            { action: "Tap a clay", detail: "to shoot exactly there." },
            { action: "Two shells:", detail: `swipe down on the gun to reload (${CLAY_RELOAD_TICKS / 60} s), from empty or with one left.` },
            { action: "Marks at the sides", detail: "show the next clays: one mark for each. Keep two shells for a pair." },
            { action: "Don’t shoot", detail: "the 15 white birds." },
            { action: "Singles and pairs", detail: "come mixed: 11 clays alone and 7 pairs. Shoot a pair in either order.", helpOnly: true },
            { action: "Should you reload?", detail: "Another clay can follow a single at once, too soon to reload. When a pair is next, reload straight away.", helpOnly: true },
            { action: "The clock on each clay", detail: "is set before the round. A miss, a late reload or an empty gun never makes it wait.", helpOnly: true },
            { action: "A clay in front of a bird", detail: "takes the shot.", helpOnly: true },
            { action: "During a reload,", detail: "taps do nothing and cost nothing.", helpOnly: true },
            { action: "Levels:", detail: "Easy 20 slower clays, 3 gentle pairs, 6 birds; Hard 30 fast clays in crossing pairs, 24 birds; Expert 36 of the fastest in pairs and triples, 32 birds.", helpOnly: true },
          ],
          score: scoreList([
            { label: "Clays", how: "a share for each clay hit", max: CLAY_AGREED.hits },
            { label: "Quick hits", how: `hit each clay within ${CLAY_AGREED.singleFullTicks / 60} s of its launch (nothing after ${(CLAY_AGREED.singleFullTicks + CLAY_AGREED.fadeTicks) / 60} s); a pair’s clock starts at its second clay and is a little longer; the average over every clay counts, a miss as nothing`, max: CLAY_AGREED.quick },
            { label: "Accuracy", how: "whole with no shot wasted; none without a hit", max: CLAY_AGREED.accuracy },
          ], { penalties: [`Each shot that hits nothing, or pull on an empty gun, takes ${CLAY_AGREED.offCost} off accuracy, and each bird ${CLAY_AGREED.birdCost}, never below 0`], total: "{max}" as unknown as number }),
        },
    whack: {
      goal: "Bonk every gopher wearing the hat shown under Now.",
      how: [
        { action: "Tap a gopher", detail: "whose hat matches Now at the top of the screen." },
        speedPreAgreedPinned()
          ? { action: "The rule flips", detail: "3–5 times: watch the banner." }
          : { action: "The hat changes", detail: "3 to 5 times: Next shows the hat to come and the seconds left." },
        { action: "Never tap", detail: "a hedgehog." },
        { action: "Gophers pop up briefly", detail: "– the window shrinks as the run goes on.", helpOnly: true },
        { action: "Hedgehogs cost 5;", detail: "a wrong-colour hat or an empty burrow costs 3.", helpOnly: true },
        // whackRev 6 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
        ...(speedPreAgreedPinned()
          ? [{ action: "Overcharge:", detail: "once a run, for 8 seconds, every right hit counts twice towards your hits. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true }]
          : [
              // whackRev 8 (the agreed gameplay, 22 Dec 2026).
              { action: "A gopher can stay up", detail: "as the hat changes. Your tap is judged by Now at that moment, so wait for the change if its hat is next.", helpOnly: true },
              { action: "Two hats:", detail: "gold is a round hard hat, red a pointed cone.", helpOnly: true },
            ]),
        // The Speed redesign (14 Dec 2026, whackRev 7): the portrait lawns, Normal 3 by 4.
        speedPreRedesignPinned()
          ? { action: "Levels:", detail: "Easy a 3 by 3 lawn, two up at once, up longer; Hard a 5 by 5 lawn, 5 to 7 rule flips, more hedgehogs; Expert a 6 by 6 lawn, 7 to 9 rule flips, a hedgehog in five.", helpOnly: true }
          : { action: "Levels:", detail: speedPreAgreedPinned() ? "Normal is a 3 by 4 lawn; Easy 3 by 3, two up at once, up longer; Hard 4 by 5, 5 to 7 rule flips, more hedgehogs; Expert 5 by 6, 7 to 9 rule flips, a hedgehog in five." : "Normal is a 3 by 4 lawn; Easy 3 by 3, up longer, 2 changes with no gopher up across one; Hard 4 by 5, 5 to 7 changes, more hedgehogs; Expert 5 by 6, 7 to 9 changes, a hedgehog in five.", helpOnly: true },
        ...(speedPreAgreedPinned()
          ? [
        { action: "Combo and diamonds:", detail: "right hits in a row multiply; tap the rare diamond fast." },
        { action: "The gold combo", detail: "grows ×2 from the 6th right hit in a row, ×3 from the 11th, ×4 from the 16th; a wrong hat, a hedgehog or an empty burrow ends it (a gopher left to sink does not).", helpOnly: true },
            ]
          : []),
      ],
      score: speedPreAgreedPinned() ? scoreList([
        // D3's whackRev 5 (d3Normal.ts): nearly all the targets count as all and the wider quick window; the pinned
        // whackRev 4 keeps its words.
        { label: "Hits", how: bonkHitsText(), max: 150 },
        { label: "Combo", how: bonkComboText(Math.round((WHACK_QUICK_ZERO_TICKS * 1000) / 60)), max: WHACK_COMBO_POINTS },
        { label: "Diamonds", how: `${WHACK_DIAMOND_POINTS} for each of the ${WHACK_DIAMONDS} diamonds`, max: WHACK_DIAMOND_POINTS * WHACK_DIAMONDS },
      ], { penalties: ["Each wrong hat or empty tap costs 3 and each hedgehog 5"], total: "{max}" as unknown as number }) : scoreList([
        { label: "Hits", how: "more for every target hit; nearly all of them earns all of it", max: WHACK_AGREED.hits },
        { label: "Quick hits", how: `hit each target within ${WHACK_AGREED.quickFullTicks / 60} s of the moment you can (nothing after ${WHACK_AGREED.quickZeroTicks / 60} s); a missed target earns none`, max: WHACK_AGREED.quick },
      ], { penalties: ["Each wrong hat or empty tap costs 3 and each hedgehog 5"], total: "{max}" as unknown as number }),
    },
    wavefront: {
      goal: "Break the formations and defeat the mothership.",
      how: [
        { action: "Drag to move;", detail: "you fire on your own." },
        { action: "Hold a second, then lift:", detail: "a heavy blast, and shots beside you turn back." },
        { action: "Shoot the leaders first.", detail: dealPinned("arcadePreDifficulty") ? "They shield, armour or speed up their ships." : "They shield or armour their ships, and score most if they fall first." },
        { action: "A leader’s letter shows what it gives.", detail: "O shields its ships: only a heavy blast or a shot you turn back gets through. A gives each a plate that takes one more hit. V makes them dive together. F makes them fire faster. It all stops when the leader falls.", helpOnly: true },
        { action: "The heavy blast", detail: `goes through up to ${FLEET_TUNING.heavyPierce} ships, breaks plates and does ${FLEET_TUNING.heavyDamage} hits to a boss’s parts. Shots you turn back do ${FLEET_TUNING.deflectDamage}.`, helpOnly: true },
        { action: "Attacks are shown before they come:", detail: "a fan of lines is a volley, a red bar is a barricade with a gap to stand in, and a ! marks each ship about to dive. Two together close in from both sides.", helpOnly: true },
        { action: "A saucer brings more ships", detail: `unless you shoot it down first. Then it drops what it shows: S is Spread (${FLEET_TUNING.spreadVolleys} wider volleys), + is a Shield that takes one hit. Neither the saucer nor its ships score.`, helpOnly: true },
        { action: "The gunship comes after wave 3.", detail: "Shoot off its two cannons, and hit the core while it is bright. The core alone brings it down.", helpOnly: true },
        { action: "The mothership comes after wave 5.", detail: "Clear its escorts and both green generators, then its weapons, then the core. A part you destroy stops attacking.", helpOnly: true },
        { action: dealPinned("arcadePreDifficulty") ? "A hit costs a life, never points." : "A hit costs a life, never points you have.", detail: `${dealPinned("arcadePreDifficulty") ? "" : "Getting through a late fight without one is worth points. "}The run ends when the mothership falls, a formation reaches your line, your last life goes or the 90 seconds are up. You keep the points for everything you hit.`, helpOnly: true },
        { action: "Levels:", detail: `${dealPinned("arcadePreDifficulty") ? "h" : "every run opens calm and builds to the mothership. H"}igher levels attack more often, warn you later and have tougher ${dealPinned("arcadePreDifficulty") ? "leaders and " : ""}bosses. ${fleetLives(dealPinned("arcadePreDifficulty") ? FLEET_LEVELS : FLEET20_LEVELS)}`, helpOnly: true },
      ],
      score: stdHelp(dealPinned("arcadePreDifficulty") ? FLEET_STD : FLEET20_STD),
    },
    // Iron Wall (id bastion; bastionRev 10, 2 Jan 2027; docs/arcade-standard/bastion.md): River Valley, its weak spots the way to win.
    bastion: {
      goal: "Hold the wall against five waves of tanks.",
      how: [
        { action: "Drag anywhere to aim;", detail: "the crosshair floats above your thumb. Lift to fire." },
        { action: "Break it open:", detail: "hit the tracks to stop a tank, or the turret to silence its cannon." },
        { action: "Shoot the gold gap:", detail: `a shell there takes ${VALLEY_V10.open} armour. One on the hull takes 1.` },
        { action: "Five shells.", detail: "Swipe down to reload early; tap in the green to halve the wait." },
        { action: "The marks:", detail: `blue corners are the tracks, orange corners the turret and its cannon. Break either and it turns to a gold frame with ×${VALLEY_V10.open} on it. That is the gap.`, helpOnly: true },
        { action: "The words by the crosshair", detail: "say what a shell sent now would do, and the part it would hit lights up.", helpOnly: true },
        { action: "Shells take a moment to land:", detail: "lead a moving tank, more on a bend, where it turns side-on.", helpOnly: true },
        { action: "Tracks:", detail: "a tank with its tracks cut never moves again, but its cannon still fires. A tank with its cannon out never fires again, but it still drives at the wall. Breaking a part takes no armour itself.", helpOnly: true },
        { action: "Three tanks:", detail: `Scouts are fast, fall to ${VALLEY_V10.armour[0]} hit and make for the wall. Mediums have ${VALLEY_V10.armour[1]} armour and fire on it. Heavies are slow, have ${VALLEY_V10.armour[2]} and hit hardest. The plates over a tank are its armour: a shell in a gap takes a whole plate.`, helpOnly: true },
        { action: "An orange ring", detail: "closes in on a tank’s gun as it charges. It turns white, then the gun fires.", helpOnly: true },
        { action: "The base", detail: `starts on ${VALLEY.health} health, shown as five gold plates at the top left, 20 each. A Medium’s shot costs ${VALLEY_V10.shot[1]} and a Heavy’s ${VALLEY_V10.shot[2]}; a tank that reaches the wall costs ${VALLEY_V10.breach[0]} (Scout), ${VALLEY_V10.breach[1]} (Medium) or ${VALLEY_V10.breach[2]} (Heavy). At none the run ends, and you keep your armour points.`, helpOnly: true },
        { action: "River Valley:", detail: `tanks cross the bridge in single file, so a stopped leader holds up the column. After ${VALLEY.divert / 60} seconds the rest find another way round, so watch the other roads. Roads split at the junction, and the hillside road climbs, so aim higher there.`, helpOnly: true },
        { action: "Reloading", detail: "takes 2 seconds and starts by itself when you run dry. A tap while the needle is in the green makes it 1. A missed tap changes nothing.", helpOnly: true },
        { action: "Small, slow drags", detail: "move the crosshair less than your thumb, for fine aim.", helpOnly: true },
        { action: "The end:", detail: "the run ends at 60 seconds, when every tank is gone, or when the base falls. Shells already in the air still land.", helpOnly: true },
        { action: "On a computer:", detail: "the mouse aims, click fires, R reloads and Space is the fast-reload tap.", helpOnly: true },
        { action: "Everyone", detail: "faces the same tanks on the same roads at the same times. What you hit changes what they do next.", helpOnly: true },
        { action: "Levels:", detail: `Easy sends ${valleyTankCount("easy", BASTION_REV_ARMOUR)} slow tanks down two roads, with a wide green zone. Normal sends ${valleyTankCount("normal", BASTION_REV_ARMOUR)} on three, with columns over the bridge. Hard sends ${valleyTankCount("hard", BASTION_REV_ARMOUR)}, several groups at once. Expert sends ${valleyTankCount("expert", BASTION_REV_ARMOUR)} on four crossing roads, with the tightest reload.`, helpOnly: true },
      ],
      score: liveStdHelp("bastion", "Base health scores only if the base stands."),
    },
    rooftop: {
      goal: "Survive the rooftops as long as you can.",
      how: [
        { action: "Swipe left or right", detail: "to change lane, up to jump, down to slide." },
        { action: "It keeps getting faster.", detail: "" },
      ],
      score: "The longer you last, the more you score – the full minute is {max}.",
    },
    // The lava sprint (flipRev 19, 1 Jan 2027; docs/arcade-standard/flip.md "flipRev 19").
    flip: {
      goal: "Get out of the cave in 90 seconds.",
      how: [
        { action: "Tap a surface", detail: "and he leaps to it. Hold his own to slide under a low bar." },
        { action: "Leap late,", detail: "in the last stride before a danger, for a kick of speed." },
        { action: "Run on crystal", detail: "to charge up, then leap at cracked rock to smash it." },
        { action: "Speed", detail: "climbs for as long as you run clean. In the air it falls a little, so leap when you need to, not all the time.", helpOnly: true },
        { action: "What is dangerous glows", detail: "before he gets there, brighter as it nears. Spikes, lava, fire, boulders and walls of rock all throw him down, and one surface is always left open, or has only a low bar to slide under.", helpOnly: true },
        { action: "The late leap:", detail: "the closer the danger when you leave, the bigger the kick. Leave too late and it is a stumble.", helpOnly: true },
        { action: "Crystal (blue)", detail: "carries him fastest, and faster the further he stays on one vein. Rough rock (broken and grey) drags him back.", helpOnly: true },
        { action: "The charge:", detail: "the ring round him fills on crystal. Once it is full it stays full until he leaps at cracked rock: the leap turns into a dash, the rock breaks, and the speed holds for four seconds. An ordinary leap never spends it.", helpOnly: true },
        { action: "The slide:", detail: "keep your finger down on the surface he is on, and lift it to stand up again. A slide builds no speed.", helpOnly: true },
        { action: "A stumble", detail: `takes his speed and costs ${FR_RUN.hold / 60} seconds on the ground, a little longer each time, up to ${FR_RUN.holdMost / 60}. Nothing can touch him for a moment after it. You are never out.`, helpOnly: true },
        { action: "Tap early", detail: "if you like: a tap while he is in the air is kept until he lands.", helpOnly: true },
        { action: "The cave", detail: "is the same for everyone in the room, and a new one every round.", helpOnly: true },
        { action: "On a computer:", detail: "Q and E are the roof, A and D the walls, Z and C the floor, and Space slides. The arrow keys work too.", helpOnly: true },
        { action: "Levels:", detail: `a row shuts ${FR_LEVELS.easy.shut} of the six surfaces on Easy, ${FR_LEVELS.normal.shut} on Normal and Hard, and ${FR_LEVELS.expert.shut} on Expert. Each level up is faster, with the rows closer together and a longer cave.`, helpOnly: true },
      ],
      score: liveStdHelp("flip"),
    },
    junction: {
      goal: "Keep traffic moving, no crashes.",
      how: [
        { action: "Tap a light", detail: "to switch its road red or green." },
        { action: "Every 12 s", detail: "a new diagonal road joins." },
        { action: "Cars from crossing roads", detail: "must not meet." },
        { action: "Each light", detail: "stands at its own road’s stop line, ringed in that road’s colour; the stop line and the arrow painted on the lane share it. Tap the light, or anywhere along its lane, and the lane flashes.", helpOnly: true },
        { action: "Sharing the middle:", detail: "straight-on traffic from opposite main roads can cross together. Turning cars, and cars from a diagonal road (they bear left onto the main road), need the middle to themselves.", helpOnly: true },
        { action: "Cars on red queue up", detail: "– and they don’t wait forever.", helpOnly: true },
        { action: "Buses (long, yellow)", detail: "take longer to clear the middle and block it while they cross.", helpOnly: true },
        { action: "Later,", detail: "some main-road cars turn – they flash an indicator a second before the line.", helpOnly: true },
        { action: "Ambulances (flashing blue)", detail: "come fast from 20 s on the main roads – give them green before they reach the line.", helpOnly: true },
        { action: "Everyone", detail: "gets the same new roads in the same order, and the same traffic.", helpOnly: true },
      ],
      score: liveBandHelp("junction", "Each car counts 2 units and each bus 3; an ambulance through adds 4 units and one stopped takes 4 off; a driver who gives up takes 1 unit off (never below 0 units).", { more: "More traffic through", good: (u) => `counts ${u} units`, finish: "Lasting the minute adds 10." }),
    },
    // inkRev 22 (1 Jan 2027; docs/arcade-standard/inkbridge.md "inkRev 22"): firm ink, six drops, and the pluck.
    inkbridge: !(["strategyPreVisual", "inkPreFlex", "arcadePreB", "actionPreFeel", "inkPrePluck"] as const).some((pin) => dealPinned(pin)) ? {
      goal: "Get all six coins into the pot.",
      how: [
        { action: "Draw a bridge,", detail: "then tap the gold button." },
        { action: "Pull anywhere", detail: "to bend it while the coin falls." },
        { action: "Let go", detail: "as the coin lands, and up it flies." },
        { action: `Six drops in ${INK_PLUCK_RUN_S} seconds:`, detail: "a plain ramp, a gap to cross, a pot above you, a pot that moves, a bird in the way, then two bridges for one drop. Each is a little harder, with the pot in a new place.", helpOnly: true },
        { action: "Ink is firm.", detail: "However long the line, the coin lands on it and rolls. Only your pluck throws it.", helpOnly: true },
        { action: "The pull:", detail: "touch any empty part of the screen once the coin is dropping and pull down. The further you pull, the harder the throw; the ring around your thumb shows how much. Lean the pull left or right to lean the throw.", helpOnly: true },
        { action: "The moment:", detail: "the ring on the bridge closes as the coin comes in. Let go as it lands for the whole throw. Early or late throws it less far, and pays less.", helpOnly: true },
        { action: "The dots", detail: "show the coin’s way if you leave the bridge alone, and the white arc a full pull. While you pull they show this pull’s throw, and turn green when it pots the coin. You see all of it on Easy, and less at each level up.", helpOnly: true },
        { action: "Ink target:", detail: "the rainbow bar at the top is the ink you have left. Pot the coin with the bar at or above its gold notch for the drop’s full ink points; more ink pays less, down to nothing.", helpOnly: true },
        { action: "Undo and Clear", detail: "give ink back. Up to four bridges on a drop.", helpOnly: true },
        { action: "A miss", detail: "keeps your bridge and shows what went wrong: how far off, and whether you let go early or late. Miss twice and a dashed bridge shows a place that works. Try again until the clock runs out.", helpOnly: true },
        { action: "Birds", detail: "stop the coin, not your ink.", helpOnly: true },
        { action: "Levels:", detail: `the pots narrow to ${Math.min(...INK_PLUCK_LEVELS.easy.potW)} px on Easy, ${Math.min(...INK_PLUCK_LEVELS.normal.potW)} on Normal, ${Math.min(...INK_PLUCK_LEVELS.hard.potW)} on Hard and ${Math.min(...INK_PLUCK_LEVELS.expert.potW)} on Expert. Higher levels want a closer moment, give less ink and show less of the throw, and on Hard and Expert the birds sway.`, helpOnly: true },
      ],
      score: liveStdHelp("inkbridge"),
    } : {
      // inkRev 21 (30 Dec 2026; docs/arcade-standard/inkbridge.md "inkRev 21"): inkRev 20's six anchor puzzles, on inkRev 19's flexible ink.
      goal: "Roll the coin into the pot.",
      how: [
        { action: "Draw a line,", detail: "then tap the gold button to drop." },
        { action: "The dots", detail: "show the coin’s way. Green lands it." },
        { action: "Long lines", detail: "bounce. An anchor holds ink stiff." },
        { action: "Six levels in " + INK_ANCHOR_RUN_S + " seconds,", detail: "and each wants something else from the ink: a spring, a stiff ramp, half a spring, a line used twice, a way past an anchor, then two lines.", helpOnly: true },
        { action: "Flexible ink:", detail: `ink is held at both ends of a line and wherever it crosses an anchor. Within ${INK_FLEX.rigid} px of a hold it is stiff and the coin rolls. Further away it gives, and bounces the coin back harder; past ${INK_FLEX.full} px it bounces it as hard as it can. Lines that run on from one another count as one long line.`, helpOnly: true },
        { action: "How far the dots reach:", detail: "green dots mean the coin lands in the pot. You see all the way on Easy, and less after the bounce at each level up. Miss a level twice and they show all of it. Birds and pots that move may have moved by the time the coin gets there.", helpOnly: true },
        { action: "The rim:", detail: "a coin that comes down on the pot’s rim tips in.", helpOnly: true },
        { action: "White dashes", detail: "under your ink show where it will bend, and how deep, before you release. No dashes, no bounce.", helpOnly: true },
        { action: "The birds", detail: "stop the coin, not your ink. Roll under them or bounce over them.", helpOnly: true },
        { action: "The pot moves", detail: "between levels, and on one level from Normal up it never stands still: time the release so the coin drops in.", helpOnly: true },
        { action: "On the last level or two from Normal up:", detail: "draw one short line, drop the coin, then keep drawing as it falls. Faded ink turns solid when you lift your finger; you can’t draw near the coin.", helpOnly: true },
        { action: "Ink target:", detail: "the rainbow bar at the top is the ink you have left. Pot the coin with the bar still at or above its gold notch for the level’s full ink points; a little under still pays some. The two curved arrows give the ink back.", helpOnly: true },
        { action: "A failed drop", detail: "gives your ink back and leaves the missed line faint, to draw beside: try again until the clock runs out. A coin still falling as time runs out counts if it lands in the pot.", helpOnly: true },
        { action: "The clouds", detail: "are only scenery.", helpOnly: true },
        { action: "Levels:", detail: `Easy has a wide pot that never moves, plenty of ink, no drawing as the coin falls and the first bridge marked for you; Normal a ${INK_ANCHOR_LEVELS.normal.potW} px pot that moves on level 5, and draws level ${INK_ANCHOR_LEVELS_N} as the coin falls; Hard a ${INK_ANCHOR_LEVELS.hard.potW} px pot that moves on level 3, more birds, less ink and levels 5 and 6 drawn as the coin falls; Expert birds that sway and the least ink.`, helpOnly: true },
      ],
      score: listFromSpec(INK_V20_STD, Object.fromEntries(INK_V20_STD.parts.map((p) => [p.key, p.how ?? ""]))),
    },

    burst: {
      goal: "Split and fuse every atom in five waves.",
      how: [
        { action: "Hold the arrows to move,", detail: "tap higher up to fire." },
        { action: "Hit the left side to send both halves right,", detail: "the right side to send them left, the middle to part them." },
        { action: "Atoms in a broken ring", detail: "fuse with another of their size. Both go." },
        ...(dealPinned("arcadePreDifficulty") ? [] : [{ action: "The marks under an atom:", detail: "the lit bar is the side your beam would hit now, and the dots are where its halves would go. Easy shows the dots on every atom.", helpOnly: true as const }]),
        { action: "One beam at a time.", detail: "A miss climbs to the top before you can fire again. The smallest atoms vanish when hit.", helpOnly: true },
        { action: "A side hit", detail: "sends one half off fast and low, the other slow and high. Walls and the ceiling bounce atoms back exactly.", helpOnly: true },
        { action: "A fusion counts everything", detail: "the two atoms would still have split into. Twins from the same split don’t fuse with each other, and plain atoms pass through.", helpOnly: true },
        { action: "Shield:", detail: dealPinned("arcadePreDifficulty") ? "the first fusion of a wave gives you one if you have none. It stays until an atom touches you." : "the first fusion of a wave gives you a dome if you have none. It stays until an atom touches it.", helpOnly: true },
        { action: "Arrows on atoms:", detail: "up bounces higher, down stays lower. Their halves do the same.", helpOnly: true },
        { action: "Wave 5 is one big atom", detail: `with ${FUSION_BOSS_RINGS} whole gold rings. Break them, then aim the third hit: it splits in two.`, helpOnly: true },
        { action: dealPinned("arcadePreDifficulty") ? "A touch costs a life, never points." : "A touch costs a life, never points already won.", detail: `You are safe for a second and the atoms keep moving. The run ends when all five waves are clear, your last life goes or the 90 seconds are up.${dealPinned("arcadePreDifficulty") ? "" : " Clear all five and each life you still have pays."}`, helpOnly: true },
        { action: "Levels:", detail: dealPinned("arcadePreDifficulty") ? `Easy has bigger, fewer atoms and ${FUSION_LEVELS.easy.lives} lives. Normal and Hard give ${FUSION_LEVELS.normal.lives} lives, Expert ${FUSION_LEVELS.expert.lives}. Harder waves mix high and low bounces.` : `Easy has bigger atoms that split fewer times, and ${FUSION19_LEVELS.easy.lives} lives. Normal gives ${FUSION19_LEVELS.normal.lives} lives, Hard and Expert ${FUSION19_LEVELS.hard.lives}. Harder waves mix high and low bounces.`, helpOnly: true },
      ],
      score: stdHelp(dealPinned("arcadePreDifficulty") ? BURST_FUSION_STD : BURST_STEPS_STD),
    },
    orbit: {
      goal: "First to the sun wins the race.",
      how: [
        { action: "Tap", detail: "as the rocket faces the next planet." },
        { action: "Circle longer", detail: "to charge up and fly further." },
        ...(dealPinned("arcadePreDifficulty") ? [] : [{ action: "The dots ahead", detail: "show how far this launch goes: far enough, and you fly past a planet.", helpOnly: true }]),
        { action: "Hit a planet’s middle", detail: "to charge faster." },
        { action: "The charge", detail: dealPinned("arcadePreDifficulty") ? "shows in the rocket’s exhaust and in the trail along the orbit: both grow longer as it fills. A quick launch reaches the next planet; a full charge can fly past one or two." : "shows in the rocket’s exhaust, in the trail along the orbit and in the line of dots ahead, which ends where this launch would: all grow longer as it fills. A quick launch reaches the next planet; a full charge can fly past one or two.", helpOnly: true },
        { action: "Any planet you reach catches you.", detail: "Fly in near the middle for a close orbit: you go round faster and charge faster, but have less time to aim. Clip the edge for a wide, slow orbit.", helpOnly: true },
        { action: "Moons:", detail: "fly through the pale ring round a small moon and it slings you on faster. The ring turns gold. Touching the moon itself is a crash.", helpOnly: true },
        { action: "Two planets together:", detail: "you fly a figure of eight round both. The crossing in the middle is marked red. Launch there and you crash.", helpOnly: true },
        { action: "Black holes:", detail: "small and hard to hit. Fly into one and you come out several planets further on.", helpOnly: true },
        { action: "Asteroids:", detail: "fly through the gap in a line of rocks, and time your way past the turning belts. You are safe from a planet’s belt while you circle it.", helpOnly: true },
        { action: "Crash, or fly off into space,", detail: dealPinned("arcadePreDifficulty") ? "and you go back to your last checkpoint after a moment. There is a checkpoint every five planets, set for you. You are never out, and your furthest point is kept." : "and you go back to the furthest planet you have reached after a moment. You are never out.", helpOnly: true },
        { action: "Slingshots, black holes and long flights", detail: "score nothing themselves. What they give you is time.", helpOnly: true },
        { action: "On a computer:", detail: "Space or a click launches.", helpOnly: true },
        { action: "At the buzzer,", detail: "a rocket already in flight finishes that flight. If nobody reaches the sun, the player who got furthest wins.", helpOnly: true },
        { action: "On a computer:", detail: "Space or a click launches.", helpOnly: true },
        { action: "Levels:", detail: "Easy has big orbits and no asteroids or black holes; Normal has everything; Hard has smaller orbits, more belts and tighter gaps; Expert the smallest orbits, the most belts and three black holes.", helpOnly: true },
      ],
      score: liveStdHelp("orbit"),
    },

    snip: {
      goal: "Feed every fruit into the basket.",
      how: [
        { action: "Swipe a rope", detail: "to cut it; crooks catch fruit." },
        { action: "Feed every fruit;", detail: "golden ones within 7 s." },
        { action: "Par:", detail: "fewest cuts, under the par time." },
        { action: `${SNIP_X_LEVELS} levels,`, detail: "up to 14 s each; 1–3 fruits a level. Pegs and rings catch falling fruit: cut the vine to drop it on.", helpOnly: true },
        { action: "Taller courses:", detail: "each level opens with a look down the course from the basket up to the fruit; then the camera follows the fruit. The map at the side shows the whole course with your view boxed.", helpOnly: true },
        { action: "Pegs:", detail: "a wooden pole with an iron hook open at the top. It snags a fruit only when it falls freely down past the hook from above. Rings snag a free fruit that passes through their middle from any side. Each catches once and holds the fruit on a green vine.", helpOnly: true },
        { action: "Orchard pieces:", detail: "fruit rolls along sloped planks and down tin gutters and chutes, bounces hard off springy green branches, and a touch on a wasp nest loses it. Some baskets slide slowly side to side.", helpOnly: true },
        { action: "Wind:", detail: "the windsock and the drifting leaves show it. It swings the ropes and the fruit they hold back and forth; a falling fruit is not blown.", helpOnly: true },
        { action: "Fewest cuts:", detail: "every swipe counts as a cut, a miss too; one swipe across several ropes is one cut. Feed every fruit in no more cuts than the level’s par (shown at the top left).", helpOnly: true },
        { action: "Par time:", detail: `each course has its own, shown beside the cuts and on the small dial under the windsock, which runs down with the level’s clock. Feed every fruit at par cuts before it and the level is quick: up to ${SNIP_X_QUICK_RAW / 10} skill points, the full amount ${SNIP_X_PAR_MARGIN / 60} s or more inside it.`, helpOnly: true },
        { action: "Golden apples:", detail: "on levels 2, 4 and 6 one fruit is golden for the level’s first 7 s (the gold ring round it runs down). Fed in time it scores extra; after that it ripens into an ordinary apple.", helpOnly: true },
        { action: "Golden leaves:", detail: "two along each course; the first counts 2, the second is a bonus.", helpOnly: true },
        { action: "Don’t let fruit settle", detail: "on a ledge or plank, or fly out the top or bottom.", helpOnly: true },
        { action: "Everyone", detail: "gets the same six courses, wind, golden apples and par times in the same order.", helpOnly: true },
      ],
      score: liveBandHelp("snip", `Each level’s fruit count ${SNIP_X_FEED_UNITS} between them and a leaf ${SNIP_X_STAR_UNITS}.`, { more: "More fruit and leaves", good: (u) => `counts ${u} – about ${Math.round(u / 20)} levels fed`, finish: `Feeding every fruit adds up to 10 for speed: the full 10 by 48 s. Skill adds up to ${SNIP_X_FEATURE_MAX} more: ${SNIP_X_GOLD_RAW / 10} a golden apple fed while golden, ${SNIP_X_PAR_RAW / 10} a level at par cuts, ${SNIP_X_STAR2_RAW / 10} a second leaf, up to ${SNIP_X_QUICK_RAW / 10} a level under its par time and ${SNIP_X_PERFECT_RAW / 10} for a perfect run (${SNIP_X_RAW_TOP / 10} in all). ${skillPayLine(bandCurve(SNIP_X_SKILL_PAY.units.map((u) => u / 10), SNIP_X_SKILL_PAY.points))}` }),
    },
    swing: {
      // The race through the forest (swingRev 24, 2 Jan 2027; docs/arcade-standard/swing.md "swingRev 24").
      goal: "Reach the flag in 90 seconds.",
      how: [
        { action: "Hold", detail: "to catch the lit ring." },
        { action: "Drag down", detail: "to pull the rope in for speed." },
        { action: "Lift", detail: "to fly. Tap to kick or leap." },
        { action: "The lit ring", detail: "is the one a hold catches now. Hold early and the Captain takes it as soon as he can reach.", helpOnly: true },
        { action: "The pull:", detail: "your speed comes from it. All of it counts as he passes the bottom of the swing, and less the further up he is. Your thumb’s gauge shows how much rope is in. Drag up to let a little out.", helpOnly: true },
        { action: "The dotted line", detail: "shows where he would fly if you let go now. Gold marks a good place to end up.", helpOnly: true },
        { action: "Three heights:", detail: "the treetops are the fastest way, the middle is steady, and the ground is slow. Get thrown up, or kick up a trunk, to reach the top.", helpOnly: true },
        { action: "Over the top:", detail: "pull in hard on a brass wheel and keep holding to go right round it. Every turn throws you further, and there are three.", helpOnly: true },
        { action: "When to let go of a wheel:", detail: "a part of the circle turns gold, with a chime. Lift anywhere in the gold and the wheel throws you on. After the third turn you run out of rope.", helpOnly: true },
        { action: "Kicks:", detail: "a trunk in your way is a wall to kick off. The sooner you tap as his feet land, the higher and faster he goes.", helpOnly: true },
        { action: "Branches and ground:", detail: "he runs by himself. Tap at the very end for the longest leap.", helpOnly: true },
        { action: "Gates:", detail: "fly through the gap. The brambles only knock you back.", helpOnly: true },
        { action: "The forest floor", detail: "is safe but slow. Low vines lift you off it again.", helpOnly: true },
        { action: "The river", detail: `costs all your speed and ${GR_MOVE.hold / 60} seconds on the far bank, a little longer each time, up to ${GR_MOVE.holdMost / 60}.`, helpOnly: true },
        { action: "Moving vines", detail: "stop where you catch them.", helpOnly: true },
        { action: "The pterodactyl", detail: "follows the second part of the race. If it catches you, you drop with no speed.", helpOnly: true },
        { action: "The course", detail: `is the same for everyone in the room, and a new one every round. You have ${GR_RUN_TICKS / 60} seconds.`, helpOnly: true },
        { action: "On a computer:", detail: "hold Space to catch and let go to fly. Down pulls the rope in, Up lets it out.", helpOnly: true },
        { action: "Levels:", detail: "each level up has longer gaps, tighter gates, wider rivers, faster moving vines and an earlier, quicker pterodactyl. The controls never change.", helpOnly: true },
      ],
      score: liveStdHelp("swing"),
    },
    // tiltRev 15 (22 Dec 2026, pressure plates): the lean, the plates, mazes and par times. A check pinned to tiltRev 12
    // (tiltPreThree) reads its text below.
    tilt: tiltThreeDealt() ? {
      goal: "Roll marbles into matching cups.",
      how: [
        { action: "Drag the dial", detail: "to lean; further leans it more." },
        { action: "Keys open gates;", detail: "do every maze in 90 seconds." },
        ...(dealPinned("arcadePreDifficulty") ? [] : [{ action: "Beat each maze’s time", detail: "on the brass plate. After it, the points left count down.", helpOnly: true }]),
        { action: "Two marbles at once?", detail: "Each to its own colour." },
        { action: "Leaning:", detail: "the further you drag from the dial’s centre, the harder the marbles pull. Let go to level the table. On a computer, hold the arrows or WASD, two at once for a diagonal; short taps lean gently.", helpOnly: true },
        { action: "Keys and gates:", detail: "a gate stays shut until either marble rolls over its key. A gate and its key share a colour.", helpOnly: true },
        { action: "Pressure plates", detail: "(Hard and Expert) are shallow dishes. Rest one marble in the dish and its gate opens; lean gently and it stays put while you guide the other marble. Lean hard and it rolls out, and the gate shuts unless a marble is in the gateway. Once a marble is right through, the gate is locked open for that maze.", helpOnly: true },
        { action: "Black holes:", detail: "a marble that falls in goes back to its start. The clock keeps running.", helpOnly: true },
        { action: "Ice:", detail: "on the faintly frosted cells the marble keeps its speed and slides further, so ease off before a turn or a hole.", helpOnly: true },
        { action: "Cups:", detail: "the blue marble goes in the blue cup, the amber marble in the amber cup. The maze is done when every marble is home. The marbles roll through each other.", helpOnly: true },
        { action: "Maze time:", detail: dealPinned("arcadePreDifficulty") ? "every maze has its own time, the same for everyone. It counts down on the top edge of the table; get every marble home before it runs out." : "every maze has its own time, the same for everyone. It counts down on the brass plate at the top edge of the table. Get every marble home inside it for the maze’s whole time share. After that the plate shows the points left, such as +14, counting down to none.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three mazes with one marble and keys, no holes or ice; Normal three mazes with ice and holes, the amber marble joining on maze 3; Hard four tighter mazes, two with a pressure plate; Expert four bigger mazes with two marbles, a key gate and a plate gate in each, ice and more holes.", helpOnly: true },
      ],
      score: ((spec) => listFromSpec(spec, Object.fromEntries(spec.parts.map((p) => [p.key, p.how ?? ""]))))(dealPinned("arcadePreDifficulty") ? TILT_V15_STD : TILT_V16_STD),
    } : {
      goal: "Roll each marble into its own cup.",
      how: [
        { action: "Drag left or right", detail: "to spin the maze." },
        // tiltRev 13 (D6, 22 Nov 2026): Normal deals tiltRev 12's first three mazes; the tight fourth is gone. A check
        // pinned to tiltRev 12 (tiltPreThree) reads its text.
        { action: "Keys open gates;", detail: `maze ${TILT_S_MAZES}: small and tight.` },
        { action: `From maze ${TILT_X_TWO_FROM}, two marbles,`, detail: "each to its own cup." },
        { action: "Marbles always roll down.", detail: `${TILT_S_MAZES} mazes, always all on screen: three big ones, then a smaller, tighter one with the blue marble alone and no holes. A marble that falls into a black hole goes back to its start: it costs time and ends your clean run.`, helpOnly: true },
        { action: "Keys and gates:", detail: "a gate across the way to the cup stays shut until either marble rolls over its key, which waits in a side passage before the gate. A gate and its key share a colour.", helpOnly: true },
        { action: "Ice:", detail: "on the faintly frosted cells the marble keeps its speed and slides further, so ease off before a turn or a hole.", helpOnly: true },
        { action: "Cups:", detail: "the blue marble goes in the blue cup, the amber marble in the amber cup, which always starts well away from it. Each marble can only leave through the gap by its own cup, and the maze is done when both are in. The marbles roll through each other.", helpOnly: true },
        { action: "Par:", detail: "every maze has a par time, the same for everyone, set by how long its route is. The seconds left to it show top right; finish the maze (every marble home) before it runs out.", helpOnly: true },
        { action: "Clean run:", detail: "keep both marbles out of the black holes. “Clean” shows top right until the first fall.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is three small mazes with no holes or ice and one marble; Normal three mazes, the amber marble joining on maze 3; Hard four mazes with holes and ice, two marbles on mazes 1 to 3; Expert four bigger mazes, four holes in each and two marbles on every maze.", helpOnly: true },
      ],
      // tiltRev 11 (3 Nov 2026): no gold stars; mazes on a straight line, then par, a clean run, all four and speed, 200 in all.
      // tiltRev 13 (D6, 22 Nov 2026): the same four parts over three mazes, speed full by 55 s.
      score: scoreList([
            { label: "Mazes", how: `${TILT_P_MAZE_POINTS + TILT_P_PROGRESS_POINTS} for each maze, part of it for getting closer to the exit`, max: TILT_P_CORE_MAX },
            { label: "Par times", how: `${TILT_P_PAR_POINTS} for each maze finished within its par time`, max: TILT_P_PAR_MAX },
            { label: "Clean run", how: `${TILT_P_CLEAN_POINTS / TILT_S_MAZES} for each maze finished before any marble falls in a hole`, max: TILT_P_CLEAN_POINTS },
            { label: "Speed", how: `finish all ${TILT_S_MAZES} within ${TILT_P_SPEED_FULL / 60} s for all of it, falling to 0 at the buzzer`, max: TILT_P_SPEED_POINTS },
          ], { total: 200 }),
    },
    hotfloor: {
      goal: "Plan a route to the exit before the floor falls.",
      how: [
        { action: "Each number is how many hops that tile lasts after you press GO.", detail: "" },
        { action: "Tap tiles to draw your route, then GO.", detail: "Stay within the hop budget. UNDO removes the last tile." },
        { action: "You have 120 seconds.", detail: "" },
      ],
      score: "15 per stage.",
    },
    shikaku: {
      goal: "Cut the grid into rectangles, one number each.",
      how: [
        { action: "Drag corner to corner", detail: "to draw a rectangle." },
        { action: "Each number", detail: "is its rectangle’s size." },
        { action: "Cover", detail: "every square." },
        { action: "Tap a rectangle", detail: "to remove it.", helpOnly: true },
        { action: "The outline turns green", detail: "while you drag once its size matches the one number inside.", helpOnly: true },
        { action: "Each rectangle", detail: "is a coloured glass pane; touching panes are never the same colour.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 10 × 7; Hard 10 × 13 with 19 to 22 rectangles, 120 seconds; Expert 10 × 15 with 22 to 26.", helpOnly: true },
      ],
      score: logicStandardHelp("shikaku"),
    },
    // Crowns (id queens, 17 Dec 2026): every word says crown, never queen.
    queens: dealsAgreed("queens") ? queensAgreedInstructions() : {
      goal: "One crown in every row, column and region.",
      how: [
        { action: "Tap a square", detail: "once for ✕, twice for a crown, again to clear." },
        { action: "No two crowns touch,", detail: "not even at a corner." },
        { action: "Crowns that break a rule", detail: "turn red.", helpOnly: true },
        { action: "Undo", detail: "takes back your last move; Reset clears the board.", helpOnly: true },
        { action: "Levels:", detail: "Easy is 5 × 5, 60 seconds; Hard 9 × 9, 120 seconds; Expert 10 × 10 with two crowns in every row, column and region, 150 seconds.", helpOnly: true },
      ],
      score: gridStandardHelp("queens"),
    },
    fences: dealsAgreed("fences") ? looplineAgreedInstructions() : {
      goal: "Draw one closed loop along the grid lines.",
      how: [
        { action: "Tap an edge", detail: "to draw a line; again for ✕, again to clear." },
        { action: "Drag along edges", detail: "to draw several at once." },
        { action: "Each number", detail: "is how many of its four sides the loop uses." },
        { action: "A number turns gold", detail: "when the loop uses exactly that many of its sides, and red when it uses more.", helpOnly: true },
        { action: "Undo", detail: "takes back your last move; Reset clears the board.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 5 × 5; Hard 7 × 7, 120 seconds; Expert 8 × 8, 120 seconds.", helpOnly: true },
      ],
      score: gridStandardHelp("fences"),
    },
    fillomino: dealsAgreed("fillomino") ? regionsAgreedInstructions() : {
      goal: "Split the grid into regions: a region of N squares holds N.",
      how: [
        // The puzzle batch of 3 Nov 2026: number first (pick a number, then tap or drag squares).
        { action: "Pick a number,", detail: "then tap or drag squares to fill them." },
        { action: "Tap it again", detail: "to clear a square, or use the eraser." },
        { action: "Each region of N", detail: preRegionsGivenPinned() ? "is N squares, all numbered N." : "is N squares, all numbered N. Every size is given at least once." },
        { action: "Same-size regions", detail: "never touch side by side." },
        // The Logic redesign (14 Dec 2026, fillominoRev 3): the pad holds only the sizes in the puzzle.
        ...(preRegionsGivenPinned() ? [] : [{ action: "The pad", detail: "holds only the sizes this puzzle uses, the ones in the Sizes row.", helpOnly: true }]),
        { action: "Every number has its own colour;", detail: "a region of the right size is edged in gold. Gold means the size is right, not that the region is correct.", helpOnly: true },
        { action: "A region past its number", detail: "turns red.", helpOnly: true },
        { action: "Undo", detail: "takes back a whole stroke; Reset clears the board.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 6 × 6; Hard 8 × 8, 120 seconds; Expert 8 × 8 with 10 to 14 numbers, 120 seconds.", helpOnly: true },
      ],
      score: gridStandardHelp("fillomino"),
    },
    bridges: {
      goal: "Join every island so each has its number of bridges.",
      how: [
        // Logic review (15 Nov 2026): a bridge builds once the drag passes halfway, so the player drags towards an island.
        { action: "Drag towards an island", detail: "to build a bridge; again for two, again to remove." },
        { action: "Tap a bridge", detail: "to cycle it: one, two, none.", helpOnly: true },
        { action: "An island turns gold", detail: "when it has exactly its number of bridges.", helpOnly: true },
        { action: "Bridges run straight,", detail: "never cross, and at most two join a pair." },
        { action: "Every island", detail: "must end up connected." },
        { action: "Undo", detail: "takes back your last move; Reset clears the board.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 6 × 6 with 7 to 9 islands; Hard 8 × 8 with 13 to 16, 120 seconds; Expert 18 to 22 islands.", helpOnly: true },
      ],
      score: gridStandardHelp("bridges"),
    },
    dig: {
      goal: "Dig a path so the water reaches the drain.",
      how: [
        { action: "Drag across sand", detail: "to dig; digs are limited." },
        { action: "Sand you dig under", detail: "falls and can’t be dug." },
        { action: "Avoid", detail: "acid and lava." },
        { action: "Still water", detail: "evaporates.", helpOnly: true },
      ],
      score: "Fill the drain with clean water: 100 + time bonus (the full bonus if you finish with at least half the time left), +20 within the planned digs. Otherwise points for clean water drained.",
    },
    trail: {
      goal: "Draw one path from 1 to the last number, through every square.",
      how: [
        { action: "Tap next to the path’s end", detail: "to add a number." },
        { action: "Diagonals count;", detail: "dragging works too." },
        { action: "Pass each fixed number", detail: "at its own step." },
        { action: "Ten gold-edged numbers are fixed", detail: "– the path must reach each one at exactly that step. You fill the other 26.", helpOnly: true },
        { action: "Undo removes your last square; Reset clears your path.", detail: "Tapping your last square or dragging back along the path also undoes. Each undo costs a little of the clean bonus.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 5 × 5 with 9 numbers shown; Hard 7 × 7 with 17; Expert 7 × 7 with 14.", helpOnly: true },
      ],
      score: standardNumberHelp("trail"),
    },
    measure: {
      goal: "Measure out exactly the target amount.",
      how: [
        { action: "Tap a jug, then another", detail: "to pour." },
        { action: "Fill and Empty", detail: "use the tap and drain." },
        { action: "Every pour, Fill or Empty", detail: "is a move." },
        { action: "Par pours:", detail: "solve the puzzles in their fewest moves for a bonus." },
        { action: "A pour", detail: "stops when the first jug is empty or the second is full.", helpOnly: true },
        { action: "On Hard and Expert, puzzle 4", detail: "has no tap or drain: make the split shown on the jugs.", helpOnly: true },
        { action: "Reset", detail: "starts the puzzle again; it costs no move, and the moves so far still count.", helpOnly: true },
        { action: "The gold line", detail: "on a jug marks the target amount.", helpOnly: true },
        { action: "Moves are limited", detail: "to about 4½× the fewest (the counter; 1½× on Expert). Out of moves, that puzzle ends and the next one starts.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three short two-jug puzzles with the tap; Hard has three jugs on every puzzle and no tap from puzzle 3; Expert has no tap at all, longer puzzles and fewer pours allowed.", helpOnly: true },
      ],
      score: standardNumberHelp("measure"),
    },
    checkout: numberDec22Dealt() ? {
      goal: "Check out every target in order on one board.",
      how: [
        { action: "Hold to aim,", detail: "then release to throw a dart." },
        { action: "Hit zero exactly", detail: "within the darts shown as dots. If a ring glows green, the last dart must land in it or in the inner bull." },
        { action: "The finishing wedge closes:", detail: "it scores nothing for the rest of the round, so plan ahead for the later targets." },
        { action: "A closed number", detail: "is hatched and its number is grey. A dart there scores nothing but is used up.", helpOnly: true },
        { action: "Stuck?", detail: "The round arrow reopens the board at the first target. Your time and darts still count." },
        { action: "Outer bull = 25,", detail: "inner bull = 50 (a double). Finishing on it closes the bull.", helpOnly: true },
        { action: "Slide to adjust.", detail: "Release outside the board to cancel.", helpOnly: true },
        { action: "The curved arrow", detail: "takes back a dart at this target, and it no longer counts. A target checked out is final.", helpOnly: true },
        { action: "Bust:", detail: "below zero; from Normal up, also zero without a double, or 1 left; on Expert, also zero with darts to spare. That target starts again; the darts still count.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three targets that any dart can finish; Normal five on a double, with a finish that is a trap; Hard uneven numbers, two or more traps, and a scoring treble closes that treble ring; Expert minus wedges and exact dart counts, and every scoring dart closes its wedge.", helpOnly: true },
      ],
      score: standardNumberHelp("checkout"),
    } : {
      goal: "Score exactly the target with your darts.",
      how: [
        { action: "Hold to aim,", detail: "then release to throw a dart." },
        { action: "Hit zero exactly", detail: "and finish in the ring shown. Go past it and it's bust: the board starts again." },
        { action: "A valid finish", detail: "checks out automatically." },
        { action: "Big finish:", detail: "end a board of 100+ on the Bull or a treble for a bonus." },
        { action: "Outer bull = 25,", detail: "inner bull = 50 (a double).", helpOnly: true },
        { action: "The ring shown", detail: "is a double or a treble.", helpOnly: true },
        { action: "Every board is different.", detail: "Solve them in any order; a wrong throw only costs time. Undo takes a dart back.", helpOnly: true },
        { action: "Slide to adjust.", detail: "Release outside the board to cancel.", helpOnly: true },
        { action: "Board 4", detail: "has a gold x4 ring. Board 5 has two minus numbers and must finish in exactly 4 darts (Hard).", helpOnly: true },
        { action: "Bust:", detail: "below zero, zero off the finishing ring, or 1 left when the finish is a double. The darts drop out and that board starts again.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three standard boards that finish on any dart, with small targets, in 120 s; Hard odd numbers from the first board, then a x4 ring, minus wedges and an exact dart count; Expert five odd boards, each with minus wedges and an exact dart count.", helpOnly: true },
      ],
      score: standardNumberHelp("checkout"),
    },
    // Codebreaker (Dec 2026, codebreakerRev 1): codebreakerText.ts.
    codebreaker: !dealsAgreed("codebreaker") ? codebreakerInstructions() : prePuzzlesBPinned() ? codebreakerAgreedInstructions() : codebreakerProbesInstructions(),
    // Blueprint (Dec 2026, blueprintRev 1): blueprintText.ts.
    blueprint: blueprintInstructions(),
    // Untangle (Dec 2026, untangleRev 1): untangleText.ts.
    untangle: untangleInstructions(),
    kakuro: {
      goal: "Make every run add up to its clue.",
      how: [
        { action: "Tap a square", detail: "then a number from 1 to 9." },
        { action: "Each run", detail: "adds to the clue before it; no digit twice in a run." },
        ...(numberDec22Dealt() ? [{ action: "Ringed digits", detail: "have an exact supply. Use every copy; a crossed-out digit isn’t in the grid." }] : []),
        { action: "Use the pencil key", detail: "to try digits without entering them." },
        { action: "Tap a clue", detail: "to see the sets of digits that can make it.", helpOnly: true },
        ...(numberDec22Dealt() ? [{ action: "A used-up digit", detail: "turns grey. Tap its key to see where yours went; clearing a square gives the copy back.", helpOnly: true }] : []),
        { action: "After a digit,", detail: "the next empty square in its run is chosen for you.", helpOnly: true },
        { action: "A broken run", detail: "turns pink, with its clue.", helpOnly: true },
        { action: "A mistake", detail: "is only a digit that breaks a rule: a repeat in a run, or a run that can no longer make its clue.", helpOnly: true },
        numberDec22Dealt()
          ? { action: "Levels:", detail: "Easy is a small 5 × 5 board with one digit missing; Normal has one missing and one used exactly once; Hard is 7 across by 6 down with two digits in short supply; Expert is 7 × 7 with three, and its clue sets ignore the supply.", helpOnly: true }
          : { action: "Levels:", detail: "Easy is a small 5 × 5 board; Hard a wider board, 7 across by 6 down; Expert a 7 × 7 board with longer chains of reasoning.", helpOnly: true },
      ],
      score: gridStandardHelp("kakuro"),
    },
    // Round Trip (Dec 2026): scored against the true shortest loop (roundTrip.ts scoreRoundTrip).
    roundtrip: dealsAgreed("roundtrip") ? roundTripAgreedInstructions() : {
      goal: "Draw one loop through every town, as short as you can.",
      how: [
        { action: "Drag from Start", detail: "through every town and back to Start." },
        { action: "The pen rides above your thumb;", detail: "a town joins when the pen reaches it." },
        { action: "Undo leg", detail: "takes back the last leg; Clear starts again." },
        { action: "Legs that cross", detail: "ring red: a crossing is never in the best loop.", helpOnly: true },
        { action: "Lift and carry on", detail: "from the open end whenever you like.", helpOnly: true },
        {
          action: "Levels:",
          detail: `Easy is ${ROUND_TRIP_LEVEL_RULES.easy.towns} towns in ${ROUND_TRIP_LEVEL_RULES.easy.timeMs / 1000} s; Normal ${ROUND_TRIP_LEVEL_RULES.normal.towns} in ${ROUND_TRIP_LEVEL_RULES.normal.timeMs / 1000} s; Hard ${ROUND_TRIP_LEVEL_RULES.hard.towns} in ${ROUND_TRIP_LEVEL_RULES.hard.timeMs / 1000} s; Expert ${ROUND_TRIP_LEVEL_RULES.expert.towns} and a river: every crossing costs ${ROUND_TRIP_TOLL_KM} km, but one ferry route is free.`,
          helpOnly: true,
        },
      ],
      score: scoreList(
        [
          { label: "Loop closed", how: "every town joined and back to Start", max: STANDARD_FINISH },
          { label: "Length", how: `all of it only for the best loop, falling to none at ${ROUND_TRIP_ZERO_OVER * 100}% over`, max: ROUND_TRIP_LENGTH_MAX },
          { label: "Speed", how: `all of it if closed by ${ROUND_TRIP_FULL_BY_MS / 1000} s, none at the buzzer`, max: ROUND_TRIP_SPEED_MAX },
        ],
        { penalties: [`Not closed: up to ${ROUND_TRIP_OPEN_MAX} by the share of legs drawn`], total: "{max}" as unknown as number },
      ),
    },
    // True Colours (Dec 2026): scored on the puzzle standard's shape (trueColours.ts scoreTrueColours).
    truecolours: {
      goal: "Grab the one right object for each card.",
      how: [
        { action: "True colour on the card?", detail: "Grab that object." },
        { action: "None?", detail: "Grab the object whose shape and colour are both missing from the card: there is always exactly one." },
        { action: "A wrong grab", detail: `loses the card and locks you out for ${TC_LOCK_MS / 1000} s, then the next card comes.`, helpOnly: true },
        { action: "A card that runs out", detail: "is lost too. After a lost card, the right object is marked.", helpOnly: true },
        { action: "Upside down", detail: "(Hard, Expert): an object drawn upside down does not count at all.", helpOnly: true },
        { action: "Words", detail: "(Expert): a word is the thing it names, in the colour of its ink.", helpOnly: true },
        {
          action: "Levels:",
          detail: `Easy is ${TRUE_COLOURS_LEVEL_RULES.easy.n} objects and ${(TRUE_COLOURS_LEVEL_RULES.easy.windowMs / 1000).toFixed(1)} s a card; Normal ${TRUE_COLOURS_LEVEL_RULES.normal.n} and ${(TRUE_COLOURS_LEVEL_RULES.normal.windowMs / 1000).toFixed(1)} s; Hard ${TRUE_COLOURS_LEVEL_RULES.hard.n}, three on a card, ${(TRUE_COLOURS_LEVEL_RULES.hard.windowMs / 1000).toFixed(1)} s and upside-down cards; Expert ${TRUE_COLOURS_LEVEL_RULES.expert.n}, ${(TRUE_COLOURS_LEVEL_RULES.expert.windowMs / 1000).toFixed(1)} s, upside-down and word cards.`,
          helpOnly: true,
        },
      ],
      score: scoreList(
        [
          { label: "Finish", how: `play all ${TC_CARDS} cards with at least ${TC_AGREED_GOAL} right`, fixed: STANDARD_FINISH },
          { label: "Speed", how: `${TC_REACTION_PER_CARD} a card for a grab by the level’s quick time (Normal ${TRUE_COLOURS_LEVEL_RULES.normal.fullByMs / 1000} s), falling to none at the card’s end`, max: TC_REACTION_MAX },
          { label: "Accuracy", how: `${TC_AGREED_MISS_COST} less for each wrong grab or card that ran out`, max: TC_AGREED_ACCURACY_MAX },
        ],
        {
          penalties: [`Not finished: right cards less wrong grabs, against the ${TC_AGREED_GOAL}, up to ${STANDARD_UNFINISHED_CAP}`],
          total: "{max}" as unknown as number,
        },
      ),
    },
    numline: {
      ...(puzzlesANumbersLive() ? {
        goal: "Place a number, then name a marked one, turn about.",
        how: [
          { action: "Drag the marker", detail: "to where the number sits, then tap Place." },
          { action: "Name the next mark:", detail: "tap the value it stands at." },
          { action: "A right name stays on the ruler.", detail: "Judge the next numbers from it." },
          { action: "The dashes", detail: "split the line evenly; the longer one is halfway." },
          { action: "After five marks,", detail: "see how close you were.", helpOnly: true },
          { action: "Estimate:", detail: "no calculator needed.", helpOnly: true },
          { action: "A wrong name", detail: "scores nothing and leaves no value to judge from.", helpOnly: true },
          { action: "Marks are locked.", detail: "Five on each of three lines: eight numbers to place, seven marks to name.", helpOnly: true },
          { action: "Numbers include", detail: "fractions, percentages and, from Normal up, powers and roots.", helpOnly: true },
          { action: "On a computer,", detail: "↑ and ↓ move the marker, Enter places it and keys 1 to 4 pick a name.", helpOnly: true },
          { action: "Levels:", detail: "Easy numbers the dash at every tenth; Normal has the same dashes without numbers; Hard has three dashes, harder fractions and a line from −100 to 100; Expert has one dash halfway, a line to 10,000 and 65 s.", helpOnly: true },
        ],
      } : {
        goal: "Place each number on the line.",
        how: [
          { action: "Drag the marker,", detail: "then tap Place." },
          { action: "After five marks,", detail: "see how close you were." },
          { action: "Estimate:", detail: "no calculator needed." },
          numberDec22Dealt()
            ? { action: "The dashes", detail: "split the line evenly; the longer one is halfway." }
            : { action: "Bullseyes:", detail: "land within 1.5% of the line for a bonus." },
          { action: "The orange line", detail: "shows where the mark will land.", helpOnly: true },
          { action: "Past an end,", detail: "the marker stops at that end.", helpOnly: true },
          { action: "Placed numbers are locked.", detail: "Five numbers on each of three lines.", helpOnly: true },
          { action: "Numbers include", detail: "fractions, percentages, powers and roots.", helpOnly: true },
          numberDec22Dealt()
            ? { action: "Levels:", detail: "Easy numbers the dash at every tenth; Normal has the same dashes without numbers; Hard has three dashes, harder fractions and a line from −100 to 100; Expert has one dash halfway, a line to 10,000 and 75 s.", helpOnly: true }
            : { action: "Levels:", detail: "Easy marks and numbers every tenth of 0 to 10, 0 to 100 and 0 to 1; Hard has harder fractions, −100 to 100 and 0 to 1,000; Expert opens on 0 to 10,000, then Hard’s fractions and negatives, in 75 s.", helpOnly: true },
        ],
      }),
      score: standardNumberHelp("numline"),
    },
    numpyramid: puzzlesANumbersLive() ? {
      goal: "Each brick is the sum of the two below it, in two linked pyramids.",
      how: [
        { action: "Drag a stone", detail: "from its tray into an empty brick." },
        { action: "A linked brick", detail: "is one stone in both pyramids. What one pyramid tells you about it settles the other." },
        { action: "From Normal up, go back and forth:", detail: "each pyramid settles a link the other needs." },
        { action: "Press Check", detail: "when every brick is filled. Changing stones is free until then." },
        { action: "The dot on a linked brick", detail: "has the colour of the tray its stone comes from (Expert has one tray, so no dot). Clearing the brick in either pyramid puts the stone back once.", helpOnly: true },
        { action: "Double-tap a placed stone", detail: "to put it back; drag it onto another brick to swap.", helpOnly: true },
        { action: "A failed Check", detail: "marks the sums that don’t add up in red. From Normal up, some stones are spare.", helpOnly: true },
        { action: "For example,", detail: "if 4 plus the linked stone makes 7 in one pyramid, it is a 3 in the other too, even if a 6 would fit there.", helpOnly: true },
        { action: "Levels:", detail: "Easy is two four-row pyramids with one linked brick and no spare stones; Normal a five-row and a four-row with two linked bricks; Hard has more empty bricks and bigger numbers; Expert adds one tray for both.", helpOnly: true },
      ],
      score: standardNumberHelp("numpyramid"),
    } : numberDec22Dealt() ? {
      goal: "Each brick is the sum of the two below it, in two linked pyramids.",
      how: [
        { action: "Drag a stone", detail: "from its tray into an empty brick. Tap the arrows to enlarge a pyramid." },
        { action: "A linked brick", detail: "is one stone in both pyramids. What one pyramid tells you about it settles the other." },
        { action: "Press Check", detail: "when every brick is filled. Changing stones is free until then." },
        { action: "The dot on a linked brick", detail: "has the colour of the tray its stone comes from. Clearing it in either pyramid puts it back once.", helpOnly: true },
        { action: "Double-tap a placed stone", detail: "to put it back; drag it onto another brick to swap.", helpOnly: true },
        { action: "A failed Check", detail: "marks the sums that don’t add up in red. Not every stone in a tray is used.", helpOnly: true },
        { action: "For example,", detail: "if 4 plus the linked stone makes 7 in one pyramid, it is a 3 in the other too, even if a 6 would fit there.", helpOnly: true },
        { action: "Levels:", detail: "Easy is two four-row pyramids a pair, no spare stones; Normal a five-row and a four-row; Hard has two linked bricks, each pyramid settling one; Expert adds one tray for both.", helpOnly: true },
      ],
      score: standardNumberHelp("numpyramid"),
    } : {
      goal: "Each cell is the sum of the two below it.",
      how: [
        { action: "Drag a tile", detail: "into an empty cell." },
        { action: "Some tiles", detail: "are decoys." },
        { action: "Skip", detail: "moves to the next pyramid." },
        { action: "Complete the pyramids", detail: "one after another.", helpOnly: true },
        { action: "Double-tap a placed tile", detail: "to return it to the tray; drag it onto another cell to swap.", helpOnly: true },
        { action: "Once both stones below are filled,", detail: "a gold seam shows the sum is right; a red crack shows it's wrong.", helpOnly: true },
        { action: "On the last pyramid,", detail: "Skip reads Finish and ends the round.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three small pyramids from three rows, with no spare tiles; Hard and Expert have larger pyramids with one spare tile each.", helpOnly: true },
      ],
      score: standardNumberHelp("numpyramid"),
    },
    // btRev 11 (comebacks build 2, 18 Dec 2026): a Logic puzzle (standard/ballTrackText.ts); the arcade stamps' words
    // below stay for a check that pins `balltrackPreLogic`.
    balltrack: !dealPinned("balltrackPreLogic") && dealsAgreed("balltrack")
      ? ballTrackAgreedInstructions()
      : !dealPinned("balltrackPreLogic")
      ? { goal: BALLTRACK_LOGIC_GOAL, how: BALLTRACK_LOGIC_HOW, score: ballTrackLogicHelp() }
      : {
        goal: "Steer every marble into the cup of its colour.",
        how: [
          { action: "Tap a gold tube", detail: "to turn it." },
          { action: "Gold marbles", detail: "and home streaks score extra." },
          { action: "Chevrons boost;", detail: "marbles meeting on an X fall." },
          { action: "Tap a cup’s drop", detail: "to close it; tap again to open.", helpOnly: true },
          { action: "Tubes turn with a marble inside;", detail: "it rolls out of the new end.", helpOnly: true },
          { action: "A gold marble", detail: "still goes to the cup of its colour; home, it’s worth more. Every marble home from the third in a row is a combo.", helpOnly: true },
          { action: "A speed booster (orange chevrons)", detail: `sends a marble on at double speed for ${BT_V7_BOOST_STEPS} tiles: set the tubes ahead sooner.`, helpOnly: true },
          { action: "A crossover (X)", detail: "lets a marble from above drop straight through and one along the row roll straight on. If two meet in it from different ways, both are knocked out.", helpOnly: true },
          { action: "A marble rolling into an upright tube", detail: "drops a row.", helpOnly: true },
          { action: "A closed drop on the bottom row", detail: "sends marbles rolling past it (gold →).", helpOnly: true },
          { action: `${BT_V7_BALLS} marbles drop, one about every 1.4 seconds`, detail: "until 49 seconds; the run lasts a minute.", helpOnly: true },
          // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
          // btRev 10 (stage 12 O3, 4 Dec 2026): Overcharge, once a run.
          { action: "Overcharge:", detail: "once a run, for 8 seconds, every marble you get home counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
          { action: "Levels:", detail: "Easy has three marble colours, 16 marbles one every 3.2 seconds and cups that never move; Normal four colours, 36 marbles one every 1.4 seconds, the cups moving twice; Hard five colours (a purple star joins), 40 marbles one every 1.3 seconds, the cups moving 4 times; Expert five colours, 42 marbles one every 1.2 seconds, the cups moving 6 times and fewer boosters.", helpOnly: true },
          { action: "Mid-round the bottom row moves and the cups swap colours;", detail: "the count under the board (“20 to switch up”) gives the seconds to the next switch-up.", helpOnly: true },
        ],
        // btRev 8 (the arcade scoring standard, docs/arcade-standard/balltrack.md): marbles home on one even line, then the
        // features' fixed shares; no speed part.
        score: listFromSpec(BT_STD, {
          core: `every marble home counts the same (${BT_V7_BALLS} in all)`,
          gold: `a share for each of the ${stdFeatures(BT_STD)[0]!.of} gold marbles home`,
          combo: "1 for each marble home from the third in a row",
          boost: "a share for each marble home after a speed booster",
        }),
      },
    wordsearch: wordPlayDealt("wordsearch") ? (puzzlesALive() ? LOOKOUT_CLUES_INSTRUCTIONS : LOOKOUT_PLAY_INSTRUCTIONS) : {
      goal: "Find the hidden words in the category (six on Normal).",
      how: [
        { action: "Drag in a straight line", detail: "through the letters." },
        { action: "Words run", detail: "any way, backwards too (Easy: across and down only)." },
        { action: "A seventh theme word hides unlisted:", detail: "find it for a bonus." },
        { action: "A found word", detail: "turns gold on the grid, with a line along it.", helpOnly: true },
        { action: "Each chip shows", detail: "a hidden word’s letter count until you find it; the word then fills it.", helpOnly: true },
        wordOverhaulDealt("wordsearch")
          ? { action: "The bonus word", detail: "fills the gold star chip. After the last listed word the round goes on: find the bonus, or tap Done.", helpOnly: true }
          : { action: "The bonus word", detail: "fills the gold star chip. Find it before the sixth word: the sixth ends the round.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        // The Word redesign (14 Dec 2026, wordSearchRev 7): the line the leftover letters spell.
        ...(preWordRedesignPinned()
          ? []
          : [{ action: "Find every listed word", detail: "and the letters no word used light up: they spell a line with the bonus word in it, in gold. Trace it to score it.", helpOnly: true }]),
        { action: "Levels:", detail: preWordRedesignPinned() ? "Easy is an 8 by 8 grid of five words, all across or down, 120 seconds; Hard a taller grid of eight words running any way, backwards too, 100 seconds; Expert ten words with false starts, 90 seconds." : "Easy is an 8 by 8 grid of five words, all across or down, 120 seconds; Hard a taller grid of eight words running any way, backwards too, 100 seconds; Expert ten words with no letter counts on the chips, 90 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? wordSearchBonusHelp() : wordOverhaulDealt("wordsearch") ? LOOKOUT_OVERHAUL_HELP : wordNov7Dealt("wordsearch") ? WORD_NOV7_HELP.wordsearch : WORD_STANDARD_HELP.wordsearch,
    },
    letterwheel: wordPlayDealt("letterwheel") ? ROUNDABOUT_PLAY_INSTRUCTIONS : {
      goal: "Fill the crossword from the letter wheel.",
      how: [
        { action: "Drag across the letters", detail: "and let go." },
        { action: "Crossword words", detail: "fill gold. 3+ letters." },
        { action: "Other real words", detail: "fill the bonus jar." },
        { action: "Lift off the wheel or ×", detail: "to drop a trace.", helpOnly: true },
        { action: "Or tap letters", detail: "then Submit.", helpOnly: true },
        { action: "The bonus jar", detail: preStandardPinned() ? "fills by word length; a full jar adds the top 50 points. Misses after the first 5 spill a drop each." : `fills by word length; the fuller it is, the more it adds (up to ${STD_ROUNDABOUT.jar}). Misses after the first 5 spill a drop each.`, helpOnly: true },
        { action: "A trace that is not a word", detail: "is a miss: the first 5 are free, then each costs 3.", helpOnly: true },
        { action: "Shuffle", detail: "rearranges the wheel without changing the crossword.", helpOnly: true },
        ...(wordOverhaulDealt("letterwheel")
          ? [
              { action: "A word you already have", detail: "is a repeat: the wheel shakes quietly and it costs nothing. A miss tints the letters red.", helpOnly: true },
              { action: "Crossword answers", detail: "are everyday words, with few three-letter ones.", helpOnly: true },
            ]
          : []),
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy has six letters on the wheel and a smaller crossword, 120 seconds; Hard a bigger crossword of 16 to 19 words with 3 free misses, 95 seconds; Expert eight letters, 20 or more words and 2 free misses, 90 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? letterWheelJarHelp() : WORD_STANDARD_HELP.letterwheel,
    },
    strikeout: wordPlayDealt("strikeout") ? STRIKEOUT_PLAY_INSTRUCTIONS : {
      goal: "Reveal five long words, one at a time, before you run out of strikes (twelve on Normal).",
      how: [
        { action: "Tap a letter", detail: "to fill every matching tile in the word." },
        { action: "Vowel guesses", detail: "are limited per word (the dots; three on Normal)." },
        { action: "Vowels are A E I O U;", detail: "the keypad resets for each word.", helpOnly: true },
        { action: "Tap Solve", detail: "to guess the word; early earns more, wrong is a strike." },
        { action: "Early solves:", detail: preStandardPinned() ? "the more letters still hidden when you Solve a word, the bigger its bonus." : `Solve a word with ${STD_STRIKEOUT.earlyHidden}+ letters still hidden for ${STD_STRIKEOUT.earlySolve} more points (up to ${STD_STRIKEOUT.earlySolveMax}). If Easy starts with fewer blanks, keep them all hidden.`, helpOnly: true },
        { action: "Starting letters", detail: preWordRedesignPinned() ? "show from the start (every copy; on Normal one more on words 1–3) and earn nothing." : "show from the start: every word's first letter, plus more on Easy and Normal (every copy of each) and earn nothing.", helpOnly: true },
        { action: "Solve:", detail: "type the missing letters, then Solve. It must be a real word (others are refused for free).", helpOnly: true },
        { action: "A word is solved", detail: "once all its letters show; the next word starts.", helpOnly: true },
        { action: "Twelve strikes", detail: "in total (misses and wrong solves, over all five words) end the round.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: preWordRedesignPinned() ? "Easy shows four starting letters on every word, with four vowel guesses, 14 strikes and 120 seconds; Hard one starting letter and two vowel guesses a word, 100 seconds; Expert no starting letters and two vowel guesses, 70 seconds." : "Easy shows four starting letters on every word, with four vowel guesses, 14 strikes and 120 seconds; Hard one starting letter and two vowel guesses a word, 100 seconds; Expert only the first letter and two vowel guesses, 70 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? strikeoutDepthHelp() : WORD_STANDARD_HELP.strikeout,
    },
    codeword: {
      goal: "Crack the code: each number is one letter.",
      how: [
        { action: "Tap a square,", detail: "then a letter." },
        { action: "Every square", detail: "with that number fills." },
        { action: "Six numbers", detail: "start decoded (on Normal)." },
        { action: "Each letter has one number.", detail: "Using a letter again moves it from its old number; Clear empties the selected number.", helpOnly: true },
        { action: "The strip above the keys", detail: "shows what you have decoded.", helpOnly: true },
        { action: "After each letter", detail: "the next number still to decode is picked for you.", helpOnly: true },
        { action: "The grid completes", detail: "the moment every number is right.", helpOnly: true },
        { action: "A full grid that isn’t cracked", detail: "flashes the words on it that aren’t real words.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy is a 5 by 5 grid of six words with six letters to start, 120 seconds; Hard five letters to start on a wider 8 by 7 grid, 110 seconds; Expert four letters on a 9 by 7 grid, 80 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? stretchHelp("codeword", CODEWORD_STRETCH) : wordOverhaulDealt("codeword") ? CODEWORD_OVERHAUL_HELP : WORD_STANDARD_HELP.codeword,
    },
    swapword: wordPlayDealt("swapword") ? SWAPWORD_PLAY_INSTRUCTIONS : {
      goal: "Swap tiles until all six words read correctly.",
      how: [
        { action: "Drag a tile onto another", detail: "to swap." },
        { action: "Gold", detail: "is in place; teal belongs elsewhere." },
        { action: "Finish in par swaps", detail: "for a bonus. Swaps are limited." },
        { action: "Par", detail: "is the fewest swaps that solve the board, shown beside your swaps (gold while you are within it).", helpOnly: true },
        { action: "The budget", detail: `is ${SW6_SPARE_SWAPS} more than par on Normal (the level says); running out ends the round.`, helpOnly: true },
        { action: "Or tap one tile", detail: "then the other.", helpOnly: true },
        { action: "Teal tiles", detail: "belong elsewhere in a word through them; grey tiles fit neither word. A letter shows teal only as often as it is still needed.", helpOnly: true },
        // D1 (27 Nov 2026): what each level changes, for the "?" help (help text only).
        { action: "Levels:", detail: "Easy has fewer tiles out of place and plenty of spare swaps, 120 seconds; Hard three loops of words, 30 tiles on a bigger board and 8 spare swaps, 110 seconds; Expert six 7-letter words, 33 tiles and 6 spare swaps, 110 seconds.", helpOnly: true },
      ],
      score: preStandardPinned() ? parBonusHelp("swapword", SWAP_PAR_BONUS_TOPUP, "swaps", "par swaps (the fewest that solve the board)") : WORD_STANDARD_HELP.swapword,
    },
    lightup: {
      goal: "Place bulbs so every white square is lit.",
      how: [
        { action: "A bulb lights", detail: "its row and column to a wall." },
        { action: "Bulbs", detail: "must never light each other." },
        { action: "A wall’s number", detail: "is how many bulbs touch it." },
        { action: "Tap a square", detail: "for a bulb; again for a dot, again to clear." },
        { action: "Dots", detail: "are your notes; they never score.", helpOnly: true },
        { action: "Lit squares glow warm;", detail: "near the end the board counts the squares still dark.", helpOnly: true },
        { action: "A wall’s number gets a gold tick", detail: "once it has its bulbs (a 0 once every square beside it is lit or dotted).", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 9 × 6 with most walls numbered; Hard 9 × 11, 120 seconds; Expert 9 × 12 with fewer numbers.", helpOnly: true },
      ],
      score: logicStandardHelp("lightup"),
    },
    tents: {
      goal: "Pitch one tent beside every tree.",
      how: [
        { action: "Tap a cell", detail: "for a tent; again for grass." },
        { action: "Tents never touch,", detail: "even diagonally." },
        { action: "Signposts", detail: "give each row’s and column’s tents." },
        { action: "A tent with no tree beside it", detail: "shows a red ring; every tent needs its own tree next to it (not diagonally).", helpOnly: true },
        { action: "Tap a third time", detail: "to clear the cell.", helpOnly: true },
        { action: "A signpost turns gold", detail: "when its row or column has all its tents.", helpOnly: true },
        { action: "A ? sign", detail: "hides that row’s or column’s count; work it out from the rest.", helpOnly: true },
        // D4 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy is 8 × 6 with every count shown; Hard 8 × 11 with half the counts hidden, 120 seconds; Expert 8 × 12, 115 seconds.", helpOnly: true },
      ],
      score: logicStandardHelp("tents"),
    },
    // Who Blows First (Number, blowRev 1, 27 Dec 2026): Easy, Normal, Hard and Expert (levels/number.ts names what each changes).
    blowfirst: {
      goal: "Always cut the bomb that blows next.",
      how: [
        { action: "Every number moves on each beat.", detail: "The plate under it says by how much." },
        { action: "Cut the one with the fewest beats left:", detail: "a big number falling fast can blow before a small one." },
        { action: "Cut late to score:", detail: "a cut on the last beat pays 3, two beats left pays 2, three pays 1." },
        { action: "Two bombs ringed?", detail: "Tap the one that blows first. Your first tap is locked." },
        { action: "Name it before the bar runs out.", detail: "Naming the wrong one, or neither, puts out a lamp and costs 5 nerve points. Neither can be cut until then.", helpOnly: true },
        { action: "Yellow bombs lose the same each beat", detail: "and blow at 0. Orange bombs climb and blow at 100.", helpOnly: true },
        { action: "Green bombs halve", detail: "each beat and blow when they drop under 1 (Hard and Expert).", helpOnly: true },
        { action: "A wrong cut", detail: "puts out one of your five lamps, jams that bomb for a second and costs 5 nerve points.", helpOnly: true },
        { action: "A bomb that blows", detail: "puts out a lamp and costs 5 nerve points too. Lose all five and the run ends.", helpOnly: true },
      ],
      score: blowScoreHelp("{max}" as unknown as number),
    },
    // Snap (Speed, snapRev 2, 22 Dec 2026): Easy, Normal, Hard and Expert (speedLevels.ts rewrites the lines a level changes).
    snap: {
      goal: "Tap when the new card matches the one before.",
      how: [
        { action: "First match the number,", detail: "then the colour, then two cards that add up to ten." },
        { action: "Cards come faster and faster.", detail: "A new rule gets a short pause first." },
        { action: "Only tap a match:", detail: "after a change, pairs that fit the old rule turn up to catch you out." },
        { action: "One tap a card counts.", detail: "Holding a key or tapping the same card again does nothing.", helpOnly: true },
        { action: "The strip under the cards shows each match:", detail: "gold for one you caught, red for one you missed.", helpOnly: true },
      ],
      score: snapScoreHelp("{max}" as unknown as number),
    },
    // Trio (Pattern, trioRev 1, Dec 2026): Easy, Normal, Hard and Expert.
    trio: {
      goal: "Find trios: three tiles where each feature is all the same or all different.",
      how: [
        { action: "Each tile has a shape, a colour, a fill and a count", detail: "(one, two or three marks; Easy always shows one)." },
        { action: "Tap three tiles.", detail: "For a trio, each feature must be the same on all three, or different on all three." },
        prePatternDec22Pinned()
          ? { action: "A wrong pick locks the table", detail: "for 3 s." }
          : { action: "A wrong pick locks the table", detail: "for a second and shows a feature that doesn’t fit. It costs no points." },
        { action: "A found trio is replaced", detail: "with new tiles. Keep going after the goal for extra points." },
        { action: "Undo", detail: "puts back the last tile you picked. Reset puts them all back. Both are free.", helpOnly: true },
        { action: "Hard asks for more trios;", detail: "Expert puts only nine tiles on the table.", helpOnly: true },
      ],
      score: trioScoreHelp("{max}" as unknown as number),
    },
    // Word Thief (Word, thiefRev 1, Dec 2026): the letters drip in on the server's clock.
    wordthief: wordPlayDealt("wordthief") ? THIEF_PLAY_INSTRUCTIONS : {
      goal: "Make words from the letters as they arrive, then grow them into longer ones.",
      how: [
        { action: "Tap letters,", detail: "then Enter, to bank a word of 3 or more letters." },
        { action: "Tap a banked word", detail: "to grow it: add letters and mix them up (CAT → CART → TRACE)." },
        { action: "Longer words", detail: "score more: 3 letters 1, 5 letters 4, 7 letters 9." },
        { action: "A grow must mix the letters:", detail: "adding to the end (TRACE → TRACED) doesn’t count; TRACE → CRATER does.", helpOnly: true },
        { action: "Wrong tries", detail: "cost a point each after the free ones.", helpOnly: true },
        { action: "Everyone gets", detail: "the same letters at the same moments.", helpOnly: true },
      ],
      score: thiefScoreHelp(),
    },
  };
}

/**
 * The goal, how-to lines and score text for every game, `{max}` in the score text filled with the
 * game's round maximum (roundMax.ts), so the "?" help states a raised game's own top.
 */
export const PUZZLE_INSTRUCTIONS: Record<PuzzleType, PuzzleInstructions> = liveRecord(() => {
  const templates = withPaceHelp(withLogicDec22Help(instructionTemplates()));
  for (const type of Object.keys(templates) as PuzzleType[]) templates[type].score = fillMax(templates[type].score, type);
  return templates;
});

/**
 * The round intro's short text (P2, 22 Nov 2026; the polish plan's section 3.5, Joe's decision 7: "Round intro: demo,
 * one-line goal and Ready; How and Score move behind ?"). The intro shows the goal and one how line, at most 15 words
 * together: the game's own goal and first intro line where they fit, else the shorter words below. The full goal, every
 * how line and the score list stay in the "?" help and on the game's page, unchanged.
 */
export const INTRO_SHORT: Partial<Record<PuzzleType, { goal?: string; how?: string }>> = {
  tilegrid: { how: "Tap a tile, then a square." },
  wordhunt: { goal: "Reach the target, then light the tiles.", how: "Drag or tap through touching letters." },
  swapword: { goal: "Swap tiles until every word reads.", how: "Drag a tile onto another." },
  chargebank: { goal: "Bank as much charge as you can in 60 seconds.", how: "Tap Charge on the beat." },
  wordslide: { how: "Swipe a row or column." },
  equation: { how: "Signs go in circles, numbers in squares." },
  reaction: { how: "Ignore amber and the word GOLD." },
  sprint: { goal: "Run 100 metres over the hurdles, fast.", how: "Tap left, right, left, right." },
  numhunt: { how: "Tap the lowest number left." },
  countup: { how: "A shape, a colour, or both." },
  iceslide: { how: "Swipe to slide until something stops you." },
  pipes: { how: "Turn the pipes. The water comes at 35 seconds." },
  flow: { how: "Drag from a marble to its match." },
  blockparty: { goal: "Fill every free square with the pieces.", how: "Drag to fit. Tap to turn, double-tap to flip." },
  tower: { how: "Tap a post to lift its ring, then tap another." },
  tubes: { how: "Tap a flask, then tap where to pour." },
  bomb: { how: "Read the cards, then cut in the right order." },
  gravity: { goal: "Tilt the tray until every marble is in its own cup.", how: "Swipe to tilt. Every marble rolls." },
  chain: { how: "Match shape and colour before the ring empties." },
  clayshoot: { how: "Tap clays to shoot. Swipe down to reload." },
  landing: { goal: "Land each plane on its colour. Never let two touch.", how: "Drag each plane to the runway of its colour." },
  onematch: { goal: "Light the one bomb that sets off all the rest.", how: "Drag the match to a bomb and let go. Its blasts follow its arms." },
  tightfit: { goal: "Turn the crystal to fit the hole in the wall.", how: "Swipe to turn, tap to spin, hold to charge." },
  nonogram: { how: "Tap or drag to fill squares." },
  skyline: { how: "Tap to drop the floor." },
  pinball: { goal: "Light every goal on the table.", how: "Pull down to launch, hold to flip." },
  reactor: { goal: "Keep every gauge in its range and clear the alarms.", how: "Hold a key to move its gauge. Gold pays double." },
  minesweeper: { how: "Tap to reveal; numbers count mines." },
  homerun: { goal: "Score runs in three short innings.", how: dealPinned("homerunPreV7") ? "Pick Contact or Power, then swing." : "Swipe as the ball arrives to swing." },
  freekick: { goal: "Score ten free kicks past the wall and keeper.", how: dealPinned("freekickPreV8") ? "Draw the shot from the ball." : !dealPinned("sportsPreFeel") ? "Draw your shot from the ball to the goal." : "Flick through the ball to shoot." },
  racing: { goal: "Finish two laps before everyone else.", how: "Go when the lights go out. Push up to drive." },
  downhill: { goal: "Ski through the gates to the finish, fast.", how: dealPinned("downhillPreRace") ? "Drag to lean, swipe down to push, hold to tuck." : "Drag to lean, flick down to push, hold down to tuck." },
  slipstream: { goal: "Be first over the line after five laps.", how: "Hold low to sprint, swipe to change lane." },
  goldrush: { goal: "Dig out gems and bring them back to the depot.", how: "Flick and hold to dig; tap TNT to blast rock." },
  stampede: { goal: "Get enough men over all three walls.", how: "Drag to steer. Lift your thumb to fan out." },
  freecell: { goal: "Get all 36 cards home in two minutes.", how: "Tap a card to move it." },
  tripeaks: { how: "Tap one higher or lower. Park one card on Ⅱ." },
  fivehands: dealPinned("fivehandsPreDraft") ? { goal: "Build five poker hands, then pick a column.", how: "Tap a row to place your card." } : { goal: "Fill the grid with poker hands, then pick a column.", how: "Take one of the two cards. Put it in any square." },
  pyramid: { goal: "Clear the pyramid in pairs of 13.", how: "Tap two uncovered cards that add to 13." },
  minigolf: { goal: "Hole all five holes in as few strokes as you can.", how: "Pull back from the ball, then let go." },
  pool: { goal: "Pot your spots or stripes, then the black.", how: "Drag to aim, pull the cue back, push it through." },
  curling: { goal: "Stop your stones nearer the centre than the reds.", how: "Drag to aim, push up to throw, hold to sweep." },
  blockfall: { goal: "Clear rows, and make the rest fall into more.", how: "Drag to move, tap to turn." },
  fragile: { goal: "Fill every globe, then send it through the ring.", how: "Flick globes up. Send the gold ones through the ring." },
  bringdown: { goal: "Bring down every tower in five blocks.", how: "Swipe a tower to topple it into the next." },
  touchdown: { goal: "Land all five pads, slow, level and central.", how: "Left thumb turns. Hold the flame to burn." },
  pastlives: { goal: "Collect every cell, and dodge your own past lives.", how: "Drag to run. Don’t touch a ghost." },
  sender: { goal: "Send the ships’ own missiles back to them.", how: dealPinned("senderPreVolley") ? "Hold to catch, lift to let go." : "Hold to catch. Blink to throw one, lift to throw all." },
  swallow: { goal: "Eat your way up until you can swallow the sun.", how: "Drag to steer. Eat smaller worlds, fly round bigger ones." },
  flail: { goal: "Throw the spiked ball through all six waves and call it home.", how: "Circle to swing, let go to throw, touch to call it home." },
  outpost: { goal: "Hold the base through six waves.", how: "Tap a spot, then pick a tower." },
  cross: { goal: "Deliver five cargoes before time runs out.", how: "Swipe to hop. Board a ship to take its cargo." },
  ricochet: { goal: "Climb the temple. First to the summit wins.", how: "Tap to leap. Tap mid-air to flip higher." },
  shikaku: { how: "Drag corner to corner." },
  lightup: { how: "A lamp lights its row and column." },
  wavefront: { goal: "Beat the waves and the mothership.", how: "Drag to move; firing is automatic." },
  breaker: { goal: "Clear the wall before time is up.", how: "Drag the paddle; tap to launch." },
  burst: { goal: "Clear five waves of atoms.", how: "Hold low to move, tap high to fire." },
  bastion: { goal: "Hold the wall against five waves of tanks.", how: "Drag to aim; lift to fire." },
  nightshift: { goal: "Take the gold from three floors and reach the van.", how: "Tap a tile to walk there; keep out of the light." },
  flip: { goal: "Get out of the cave in 90 seconds.", how: "Tap a surface to leap to it. Hold his own to slide." },
  swing: { how: "Hold to catch, drag down to pull, lift to fly." },
  // Ball Tracker btRev 11 (the Logic puzzle, comebacks build 2): the arcade run's short lines went with it.
  balltrack: { how: "Tap paddles, then press Go." },
  wordsearch: { goal: "Find every hidden word and read the leftover message.", how: "Drag in a straight line through a word." },
  strikeout: { goal: "Work out five long words before your strikes run out.", how: "Tap a word, then a letter." },
  tendrop: { how: "Tap falling tiles to reach the target." },
  numpyramid: { goal: "Make each brick the sum of the two below it.", how: "Drag a stone into an empty brick." },
  trail: { goal: "Draw one path through every square and match each count.", how: "Tap next to the path’s end, or drag from it." },
  fences: { how: "Tap an edge to draw a line." },
  queens: { goal: "Give every row, column and region its crowns.", how: "Tap twice for a crown; crowns never touch." },
  commonground: { goal: "Find the one picture both cards share.", how: "Tap the picture that is on both cards." },
  fillomino: { goal: "Fill the grid so each number is the size of its region.", how: "Pick a number, then tap or drag through squares." },
  bridges: { goal: "Link all islands in one network and match every reef.", how: "Drag from island to island to build a bridge." },
  kakuro: { goal: "Make every run add up to its clue.", how: "Tap a square, then a number." },
  cups: { goal: "Follow the charge under the cups.", how: "Watch the charge, then tap its cup." },
  snap: { how: "Number, then colour, then two that make ten." },
  trio: { goal: "Find three tiles that make a trio.", how: "Each feature all the same, or all different." },
  wordthief: { how: "Tap letters, then Enter. Tap a word to grow it." },
  roundtrip: { goal: "Draw one loop through every town, as short as you can.", how: "Drag from Start; the pen rides above your thumb." },
  truecolours: { goal: "Grab the one right object for each card.", how: "True colour? Tap it. None? Tap the odd one out." },
  codebreaker: CODEBREAKER_PROBES_INTRO_SHORT,
  blueprint: { goal: "Stack cubes to match every shadow.", how: "Tap a square to add a cube. Match, then use fewer." },
  untangle: { goal: "Move the beads until no two threads cross.", how: "Drag a bead; its threads follow." },
  balance: { how: "Tap a weight, then a hole on any scale." },
  bintoss: { how: "Tap an object, then flick the ball at it." },
  bubble: { goal: "Cut the coral roots to free the treasure.", how: "Drag and release to shoot. Tap the next bubble to swap." },
  bullseye: { how: "Drag the dot to gold. Lift on green." },
  divide: { how: "Swipe to steer. Loop back to your land." },
  onebolt: { how: "Draw a line through the robots. Let go to strike." },
  allrounder: { goal: "Make your best mark in five events.", how: "Tap, hold, slide, circle, pull: one each." },
  hitme: { how: "Flick cards to a gun. Tap to fire at 12–21." },
  flood: { how: "Tap paints to spread colour from both corners." },
  inkbridge: { goal: "Draw a bridge and throw the coin into the pot.", how: "Draw a line, drop the coin, pull and let go." },
  laser: { how: "Place mirrors, then tap Fire." },
  letterwheel: { how: "Drag across the letters and let go." },
  matchup: { how: "Swap two gems to line up three of a colour." },
  puckrush: { goal: "Score past the keeper bot.", how: "Slide the stick to strike the puck." },
  push: { how: "Tap to walk. Swipe to push a crate." },
  rings: { how: "Tap a ring. Hold an arrow to look, let go to turn." },
  rummy: { how: "Draw a card, then throw one away." },
  safe: { how: "Tap a clue with a key on it to open it." },
  storm: { how: "Drag anywhere to move your spark." },
  swerve: { how: "Left thumb points the nose. Hold your right for the engine, lift it to drift." },
  tents: { how: "Tap a square for a tent, again for grass." },
  tilt: { how: "Drag the dial to lean the table." },
  unblock: { how: "Slide the cars. Match each colour to its gate." },
  vertigo: { how: "Slide to steer, tap to hop, swipe in the air to spin." },
  whack: { how: "Tap gophers in the Now hat." },
  wordsmith: { how: "Tap letters, then Enter. Use the centre letter." },
  // 19 Dec 2026 (new-games batch): the two longest intro texts, which took the demo box under its 47 % of the screen
  // (moments-intro-check); the full goal and every how line stay in the "?" help and on the game's page.
  alleyroll: { goal: "Roll nine balls up the lane into the cups.", how: "Swipe up; a curve adds spin." },
  circuit: { goal: "Wire the pulse, split it and close loops.", how: "Tap a tile to turn it." },
};
