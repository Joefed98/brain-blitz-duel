import { speedPreRedesignPinned } from "./speedRedesign";
import { speedPreAgreedPinned } from "./speedGameplay";
import { sprintHelp } from "./standard/sprintRules";
import { stdHelp } from "@/lib/arcade/arcadeStandard";
import { FREEKICK_V6_STD_SPEC } from "@/lib/arcade/freekick";
import { HOMERUN_STD_SPEC_V5 } from "@/lib/arcade/homerun";
import { clayQuickWindowText } from "./speedOverhaul";
import { bonkComboText, bonkHitsText, clayQuickHitsText } from "./d3Normal";
import { openBandsLine } from "./puzzleBandsText";
import { killerSudokuHelp, logicStandardHelp } from "./standard/logicText";
import { BALLTRACK_LOGIC_GOAL, BALLTRACK_LOGIC_HOW, ballTrackLogicHelp } from "./standard/ballTrackText";
import { RINGS_GEAR_GOAL, RINGS_GEAR_HOW, ringsGearHelp } from "./standard/ringsGearText";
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
import { MINES_HIT_COST } from "@/lib/arcade/minesweeper";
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
import {
  SKYLINE_V2_BLOCK_POINTS,
  SKYLINE_V2_PERFECT_POINTS,
  SKYLINE_WIND_FROM,
  SKYLINE_V12_LEVEL_RULES,
  SKYLINE_PERFECT_TOL,
  SKYLINE_V11_LIVES,
} from "@/lib/arcade/skyline";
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
  TILT_T_MAZES,
  TILT_X_TWO_FROM,
} from "@/lib/arcade/tilt";
import { TILT_V15_STD } from "@/lib/arcade/tiltPlates";
import { dealPinned } from "./dealEra";
import { dealsAgreed } from "./agreed/deals";
import { codebreakerAgreedInstructions } from "./agreed/codebreaker";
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
import { BUB_V8_CHESTS, BUB_V16_LEVELS } from "@/lib/arcade/bubble";
import {
  MATCHUP_V3_PAR_RAW,
  MATCHUP_V9_FEATURE_MAX,
  MATCHUP_V16_CORE_MAX,
  MATCHUP_V16_GOALS_MAX,
  MATCHUP_V16_LEVELS,
  MATCHUP_V16_REFILL_MAX,
  MATCHUP_V16_TREASURE_MAX,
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
import {
  HOVER_CENTRE_POINTS,
  HOVER_CENTRE_TOP,
  HOVER_CENTRE_TOL,
  HOVER_SKILL_SLACK,
  HOVER_CHAIN_POINTS,
  HOVER_CHAINS,
  HOVER_PICKUPS,
  HOVER_REACHABLE_GATES,
  HOVER_SKILL_MAX,
  HOVER_SKILL_PAY,
  HOVER_STARS,
  HOVER_TIGHT_GATES,
  HOVER_TIGHT_POINTS,
  HOVER_V2_GATES_SCORE,
  HOVER_V2_STARS_SCORE,
  HOVER_STD_CENTRE,
  HOVER_STD_CENTRE_FULL,
  HOVER_STD_CENTRE_ZERO,
  HOVER_STD_CHAIN_SHARE,
  HOVER_STD_CHAIN_WHOLE,
  HOVER_STD_CHAINS,
  HOVER_STD_CORE,
  HOVER_STD_GOLD,
  HOVER_STD_MAX,
  HOVER_STD_TIGHT,
  HOVER_V12_FIT,
} from "@/lib/arcade/hover";
import {
  WAV_BOSS_HP,
  WAV_X_CANNON_HP,
  WAV_X_CORE_DAMAGE,
  WAV_X_CORE_PERIOD,
  WAV_X_SAUCERS,
  WAV_X_SHAPES,
  WAV_X_SHIELD_TICKS,
  WAV_X_SPREAD_VOLLEYS,
  WAV_R11_CARRIERS,
  WAV_STD_LIFE_COST,
  WAVEFRONT_STD,
  WAVEFRONT_STD_KEEP, WAV_RETRO_STD, WAV_V14_HEAVY_HITS, WAV_V16_SAUCERS_FULL, WAV_V16_WEAK_FULL } from "@/lib/arcade/wavefront";
import { INK_FLEX, INK_FLEX_LEVELS, INK_V19_STD } from "@/lib/arcade/inkFlex";
import {
  SNAKE_V9_CAPS,
  SNAKE_V9_COLS,
  SNAKE_V9_ROWS,
  SNAKE_STD_CAPS,
  SNAKE_STD_COMBO_TICKS,
  SNAKE_STD_CORE_MAX,
  SNAKE_STD_GOLDS,
  SNAKE_STD_LANE_POINTS,
  SNAKE_STD_LANE_RIDE,
  SNAKE_STD_WARP_TICKS,
  SNAKE_STD_WARP_POINTS,
  SNAKE_V12_CORE_STARS,
  SNAKE_V13_CORE_STARS,
  SNAKE_V12_GOLD_CORE,
  SNAKE_V16_LINES,
} from "@/lib/arcade/snake";
import { BEAT_V9_CAPS, BEAT_V9_SKILL_PAY } from "@/lib/arcade/beat";
import {
  PIN_MULT_MAX,
  PIN_PTS_BANK,
  PIN_PTS_BUMPER,
  PIN_PTS_SLING,
  PIN_PTS_SPIN,
  PIN_PTS_SPIN_LIT,
  PIN_PTS_TARGET,
} from "@/lib/arcade/pinball";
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
import { P4_PTS_COMBO, P4_PTS_JACKPOT, P4_PTS_JOULZ, P4_PTS_RAMP, P4_PTS_SKILL } from "@/lib/arcade/pinball4";
import {
  BULLSEYE_INNER_BULL_POINTS,
  BULLSEYE_RING_VALUES,
  BULLSEYE_V8_DEAD_CAP,
  BULLSEYE_V8_DEAD_PTS,
  BULLSEYE_V8_STREAK_CAP,
  BULLSEYE_V8_STREAK_STEP,
  BULLSEYE_V9_DEAD_CAP,
} from "@/lib/arcade/bullseye";
import { RALLY_V10_BONUS_COUNT, RALLY_V10_BONUS_PTS, RALLY_V11_BONUS_LIFE, RALLY_V12_PAD_PTS, RALLY_V12_PADS_MAX, RALLY_V12_TARGET_PTS, RALLY_V12_TARGETS_MAX, RALLY_V13_LIVES, RALLY_V13_SPIN_MAX, RALLY_V13_SPIN_PTS, RALLY_V14_EACH, RALLY_V14_EACH_TEXT, RALLY_V14_LINES, RALLY_V16_CORNER_PTS, RALLY_V16_PAD_PTS, RALLY_V16_PLAIN_PTS, RALLY_V16_TARGET_PTS } from "@/lib/arcade/rally";
import {
  BURST_V9_CAPS,
  BURST_V9_CLEAR_MAX,
  BURST_V8_GOLDEN_PTS,
  BURST_V8_GOLDENS,
  BURST_V10_ATOMS,
  BURST_V10_CLEAR_MAX,
  BURST_V10_CLEAR_PER_WAVE,
  BURST_V10_CORE_MAX,
  BURST_V10_GOLDEN_MAX,
  BURST_V10_GOLDEN_PTS,
  BURST_V10_GOLDENS,
  BURST_V10_LIFE_COST,
  BURST_V11_FREE_MISSES,
  BURST_V11_MISS_COST,
  BURST_V10_WAVES,
  BURST_V14_CLEAR_FULL,
  BURST_V14_GOLD_FULL,
} from "@/lib/arcade/burst";
import { liveBandHelp, liveStdHelp } from "@/lib/arcade/liveBands";
import {
  ORBIT_V12_PACE_FROM,
  ORBIT_V12_PACE_FULL,
  ORBIT_V12_SKILL_MAX,
  ORBIT_V12_SKILL_PACED_FROM,
  ORBIT_V12_SKILL_PAY,
  ORBIT_XP_DUST_CAP,
  ORBIT_XP_DUST_FULL,
  ORBIT_XP_FIELDS,
  ORBIT_XP_MOONS,
  ORBIT_XP_MOTES,
  ORBIT_XP_PERFECT_CAP,
  ORBIT_XP_PERFECT_PER,
  ORBIT_XP_SLING_CAP,
  ORBIT_XP_SLING_PTS,
  ORBIT_XP_THREAD_CAP,
  ORBIT_XP_THREAD_PTS,
  ORBIT_XP_TRAILS,
  ORBIT_STD_V18,
  ORBIT_V17_LINES,
  ORBIT_STD_PERFECT_OF,
  ORBIT_FUEL_MAX,
  ORBIT_GRACE_HOLD_TICKS,
} from "@/lib/arcade/orbitRev3";
import { CROSS_FAST_STD } from "@/lib/arcade/cross";
import {
  SWING_V15_CORE,
  SWING_V15_GATES,
  SWING_V15_GEMS,
  SWING_V15_MAX,
  SWING_V15_PAR_POINTS,
  SWING_V15_PICKUP_POINTS,
  SWING_V15_STARS,
  SWING_V16_RUNS,
  SWING_V16_SQUEEZES,
  SWING_V16_RUN_TICKS,
  SWING_V17_CORE,
  SWING_V17_FULL,
  SWING_V17_GATES,
  SWING_V17_GATE_POINTS,
  SWING_V17_MAX,
  SWING_V17_PAR_POINTS,
  SWING_V17_PAR_STRETCHES,
  SWING_V17_SLIDER_TOTAL,
  SWING_V17_STALL,
  SWING_V17_STREAK_BLOCK,
  SWING_V17_STREAK_EACH,
  SWING_V17_STREAK_MAX,
  SWING_V14_GATES,
  SWING_V14_GEMS,
  SWING_V14_PAR_POINTS,
  SWING_V14_PICKUP_POINTS,
  SWING_V14_SECTIONS,
  SWING_V14_STARS,
} from "@/lib/arcade/swing";
import {
  BRK_V10_GOLD_HITS,
  BRK_V9_COLS,
  BRK_V9_COMBO_MAX,
  BRK_V9_COMBO_X2,
  BRK_V9_COMBO_X3,
  BRK_V9_GOLD,
  BRK_V9_GOLD_POINTS,
  BRK_V9_ROWS,
  BRK_V12_ROWS,
  BRK_V9_SKILL_MAX,
  BRK_V9_SKILL_PAY,
  BRK_V11_BRICKS,
  BRK_V11_CLEAR_POINTS,
  BRK_V11_CORE_MAX,
  BRK_V11_GOLD_MAX,
  BRK_V11_MAX,
  BRK_V11_SPEED_MAX,
  BRK_V13_CORE_SHORT,
  BRK_V13_GOLD_EACH,
  BRK_V13_SPEED_FULL_S,
  BRK_RUN_SECONDS,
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
  FLIP_V11_STREAK_FULL,
  FLIP_V13,
  FLIP_V13_CORE_FULL,
  FLIP_V13_CRASH_COST,
  FLIP_V13_SWEETS_FULL,
  FLIP_V14_LEVEL_RULES,
} from "@/lib/arcade/flip";
import { bandCurve, type BandCurve } from "@/lib/arcade/scoreBands";
import { SNIP_X_FEATURE_MAX, SNIP_X_FEED_UNITS, SNIP_X_GOLD_RAW, SNIP_X_LEVELS, SNIP_X_PAR_MARGIN, SNIP_X_PAR_RAW, SNIP_X_PERFECT_RAW, SNIP_X_QUICK_RAW, SNIP_X_RAW_TOP, SNIP_X_SKILL_PAY, SNIP_X_STAR2_RAW, SNIP_X_STAR_UNITS } from "@/lib/arcade/snip";
import { fillMax, liveRecord } from "./roundMax";
import { withLogicDec22Help } from "./logicDec22/text";
import { snapScoreHelp } from "./standard/snapRules";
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
import { ROUNDABOUT_PLAY_INSTRUCTIONS } from "./wordPlay/roundabout";
import { SLIDER_PLAY_INSTRUCTIONS } from "./wordPlay/slider";
import { wordPlayDealt } from "./wordPlay/stamps";
import type { PuzzleType } from "./types";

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
        { action: "Tap a weight,", detail: "then a notch on any scale. Further out counts for more." },
        { action: "Share them out:", detail: "a set that balances one scale can leave another stuck. Every weight must hang (all but one on Expert)." },
        { action: "Moving along a scale", detail: "is free. Moving to another scale, or hanging from the tray, costs a hang." },
        { action: "Tap a hung weight", detail: "to pick it up; tap it again to put it back on the tray." },
        { action: "A 2 on notch 3", detail: "equals a 3 on notch 2. Weight times distance must match on both sides.", helpOnly: true },
        { action: "Grey weights", detail: "are fixed.", helpOnly: true },
        { action: "The two bars", detail: "show the turning force on each side. They match when a scale is level.", helpOnly: true },
        { action: "Hangs are limited", detail: `to the tray and ${BALANCE_SHARED_SPARE_HANGS} more. With none left you can still move weights along their own scale.`, helpOnly: true },
        { action: "Levels:", detail: "Easy is two short scales and four weights; Normal two pairs of scales, five weights a pair; Hard three 10-notch scales sharing seven weights; Expert three scales with no numbers, and one weight that has to stay on the tray.", helpOnly: true },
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
          : { action: "Par bonus:", detail: "hit the target in the fewest steps it can be made in." },
        ...(numberDec22Dealt() ? [{ action: "Look for a factor:", detail: "make a useful number first, then multiply by it. For 686, make 98 and multiply by 7.", helpOnly: true }] : []),
        { action: "Levels:", detail: "Easy is a two-digit target that two or three numbers make; Hard is two targets in a row in 100 s, the second needing all six; Expert three targets in a row in 120 s, the last from small numbers using all six.", helpOnly: true },
        { action: "Tap the chosen sign again", detail: "to drop it. Undo takes a step back. Start again restores the rack.", helpOnly: true },
        { action: "Lock in", detail: "your closest number once you have made a step; it turns gold when it can be used.", helpOnly: true },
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
      goal: "Tap all 24 numbers from smallest to largest.",
      how: [
        // Speed review fixes (15 Nov 2026): tapped numbers stay (gold), and every number moves.
        { action: "Find the smallest", detail: "number not yet tapped and tap it." },
        { action: "Keep going", detail: "until every number is gold." },
        { action: "All the numbers", detail: "move every 15 seconds." },
        ...(speedPreAgreedPinned()
          ? [{ action: "Flow:", detail: "right taps in a row, with no wrong tap, build a bonus." }]
          : [
              { action: "Wrong taps", detail: "cost accuracy points; play carries on." },
              { action: "Just after a shuffle", detail: "the board takes no taps for a third of a second, so a number that moved under your thumb never counts.", helpOnly: true },
            ]),
        { action: "The edge ring", detail: "empties as the next shuffle approaches.", helpOnly: true },
        { action: "Levels:", detail: "Easy 16 numbers from 1 to 16 that never move; Hard 32 numbers in 42 seconds, moving every 10 seconds; Expert 40 numbers from highest to lowest in 55 seconds, moving every 8 seconds.", helpOnly: true },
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
        { action: "Touch a plane and drag", detail: "to draw its path; end it on the runway of its colour and shape." },
        { action: "The line leads your thumb", detail: "by a little, so the plane and the line's end stay in view." },
        { action: "Two planes too close", detail: "get red rings: draw one of them round. If they touch, the run ends." },
        { action: "An amber ring is low fuel:", detail: "land that plane within 25 s and it counts 2; if the ring empties it leaves.", helpOnly: true },
        { action: "Draw a new path", detail: "any time by touching the plane again: send a slow one the long way round to let another in first.", helpOnly: true },
        { action: "One schedule for everyone,", detail: "75 seconds; on Normal 3 runways, up to 6 planes at once, goal 26.", helpOnly: true },
        { action: "Levels:", detail: "Easy 2 runways, up to 4 planes, goal 18, no low fuel; Hard up to 8 planes with fast jets, goal 32; Expert 4 runways, up to 10 planes with two rushes of 7 or more, jets and helicopters that land on the H from any side, goal 38.", helpOnly: true },
      ],
      score: liveStdHelp("landing", "A touch ends the run. Land no plane and you score 0."),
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
      goal: "Run 100 metres over the hurdles as fast as you can.",
      how: [
        { action: "Tap left, right, left…", detail: "a steady beat is faster than mashing." },
        { action: "Swipe up", detail: "in the gold strip before each hurdle to clear it." },
        { action: "Swipe down", detail: "in the last 3 m to dip at the line." },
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
      goal: prePatternDec22Pinned() ? "Slide the gold car out through the exit." : "Bring every marked car to its gate at the same time.",
      how: [
        { action: "Drag a car", detail: "along its own direction." },
        prePatternDec22Pinned() ? { action: "Clear a path", detail: "for the gold car." } : { action: "Match the signs:", detail: "each marked car has a gate with its own sign." },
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
          ? { action: "Levels:", detail: "Easy is the gold car alone on a 6 × 6 lot; Normal two marked cars whose lanes cross; Hard a 7 × 8 lot, 70 seconds; Expert a 7 × 9 lot with three marked cars, 75 seconds.", helpOnly: true }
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
        { action: "Hold any square of a piece:", detail: "the piece lands with that square under your finger.", helpOnly: true },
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
      goal: "Connect every pipe to the source.",
      // pipesRev 5 (the Pattern overhaul, patternNov15.ts): turns both ways, leaks shown live.
      // pipesRev 6 (22 Dec 2026): the water is let in by hand.
      how: !prePatternDec22Pinned()
        ? [
            { action: "Tap a pipe’s right half", detail: "to turn it clockwise, its left half to turn it back." },
            { action: "Tap the source", detail: "to let the water in. It fills one more layer of joined pipes at a time." },
            { action: "Keep turning", detail: "the dry pipes ahead of it; wet pipes lock." },
            { action: "A spill", detail: "at an open end shuts the valve and drains the board. Your turns stay, the clock runs." },
            { action: "Red caps", detail: "are open ends on the pipes joined to the source; the ringed pipes fill next.", helpOnly: true },
            { action: "Opening early", detail: "saves time if you stay ahead of the water; opening last is safer and slower.", helpOnly: true },
            { action: "Undo and Reset", detail: "turn dry pipes back, and every turn back counts. Reset drains the water first.", helpOnly: true },
            { action: "Levels:", detail: "Easy is 5 × 5 with 2 seconds a layer and a 1-second drain; every other level 1 second a layer and a 3-second drain. Hard is 8 × 8 with branches at different depths; Expert 8 × 11, a long trunk with short branches.", helpOnly: true },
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
      score: prePatternDec22Pinned() ? pipesPatternHelp() : PATTERN_DEC22_HELP.pipes,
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
            { action: "Each dashed cage", detail: "adds up to the sum on its tab, no digit twice." },
            { action: "The square’s cage", detail: "turns teal, with its running sum shown.", helpOnly: true },
            { action: "A clash turns red:", detail: "a digit repeated in a row, column, box or cage; a cage past its sum is outlined red.", helpOnly: true },
            { action: "Only one grid", detail: "fits the cages and the given digits.", helpOnly: true },
            { action: "Pencil marks", detail: "are for notes; the pad shows how many of each digit are left.", helpOnly: true },
            { action: "Levels:", detail: "Easy gives 8 digits and small cages, and hides a digit once all six are placed; Normal gives 3; Hard gives 1 and bigger cages; Expert gives none, cages up to 5 squares, and shows clashes only when you press Check. 120 seconds at every level.", helpOnly: true },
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
              : { action: "Drag from a dot", detail: "to its partner; hold on a finished line to cut it (it costs you)." },
            { action: "Fill every square", detail: "with a path; walls block." },
            { action: "A bridge", detail: "takes two lines straight over: one across, one up and down." },
            prePatternDec22Pinned()
              ? { action: "Arrows", detail: "send a line straight through their way, from its bright start ball to its ringed end." }
              : { action: "Arrows", detail: "take a line from its bright start to its ringed end; a short line can block the only way in." },
            { action: "Drag from a loose end", detail: "to carry on (a tap leaves it as it is); Undo takes the last line back, Reset clears the board.", helpOnly: true },
            { action: "Each bead", detail: "has its own symbol, so close colours are easy to tell apart.", helpOnly: true },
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
          : { action: "Swipe or tap an arrow", detail: "to slide until something stops you." },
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
              { action: "Arrow pad or swipe:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
              // Difficulty levels (16 Nov 2026, iceslide.levels.ts): the speed bonus's time differs by level.
              // D4 (22 Nov 2026, Joe): each level's own speed line, from iceslide.levels.ts.
              { action: "Speed by level:", detail: "full within 20 s on Easy, 41 s on Hard and 50 s on Expert (both 100 s clocks).", helpOnly: true },
            ]),
      ],
      score: !prePatternDec22Pinned() ? PATTERN_DEC22_HELP.iceslide : parMovesDealt() ? parMovesPatternHelp("iceslide") : PATTERN_STD_HELP.iceslide,
    },
    push: !prePatternDec22Pinned() ? {
      // pushRev 5 (22 Dec 2026): plates and shutters.
      goal: "Push every crate onto a marked square.",
      how: [
        { action: "Walk into a crate", detail: "to push it; crates can’t be pulled." },
        { action: "The gold crate", detail: "on the gold plate holds a shutter open." },
        { action: "Send crates through", detail: "before you move the gold one." },
        { action: "Finish", detail: "with every crate on a mark; any mark will do." },
        { action: "Swipe or use the arrows", detail: "to walk one square at a time. Walking is free; you push one crate at a time.", helpOnly: true },
        { action: "Shutters", detail: "are floor while their plate is held (green) and a wall when it isn’t (red bars). A dashed line joins each plate to its shutter.", helpOnly: true },
        { action: "A push that would shut one on a crate", detail: "is refused, and what is in the way is ringed: move it first.", helpOnly: true },
        { action: "A crate on a mark", detail: "gets a gold ring, and can be pushed off again to open a way.", helpOnly: true },
        { action: "Moves", detail: "count each push left on the board and each Undo; par is the fewest pushes, shown above the board.", helpOnly: true },
        { action: "Undo", detail: "puts the last step back and counts as a move, so a push you undo costs the same as one you keep. Reset starts the room again and keeps the count.", helpOnly: true },
        { action: "A crate cornered", detail: "off every mark gets an amber ring and a “!”: it can never leave, so undo it.", helpOnly: true },
        { action: "Arrows or swipe:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 3 crates and one guarded mark; Normal 5 and two sections; Hard 6, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose steel plate any crate can hold.", helpOnly: true },
      ],
      score: PATTERN_DEC22_HELP.push,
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
      goal: "Light all six gems with one beam.",
      // laserRev 5 (22 Dec 2026): the glass splitter.
      how: !prePatternDec22Pinned() ? [
        { action: "Drag mirrors and glass", detail: "onto the grid; tap a piece to turn it." },
        { action: "The glass splitter", detail: "lets the beam straight on and sends a copy to one side." },
        { action: "Tap FIRE:", detail: "three shots; a bomb on either branch spoils one." },
        { action: "Use few mirrors:", detail: "par is the fewest; the splitter is free." },
        { action: "The splitter’s arrows", detail: "show the straight way through and the side the copy takes, left or right of the beam; tap it to swap sides.", helpOnly: true },
        { action: "Meet the glass again", detail: "from another side and it splits the beam again.", helpOnly: true },
        { action: "Gem arrows:", detail: "marked gems only light from that direction.", helpOnly: true },
        { action: "Your last shot", detail: "stays drawn on the board until you fire again. Moving, turning and taking pieces back is free; only a shot is spent.", helpOnly: true },
        { action: "Levels:", detail: "Easy has no splitter, one bomb and five shots; Hard sends the straight branch at a bomb unless you turn it; Expert has two shots, no spare mirror, a way back through the glass and 75 seconds.", helpOnly: true },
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
      goal: "Tilt to roll every ball into its own hole, board after board.",
      how: [
        { action: "Swipe or use the arrows", detail: "to tilt the board. Every ball rolls until something stops it." },
        { action: "A ball drops home", detail: "as it rolls over its own colour’s hole, and then blocks the others." },
        { action: "A dashed ring is a switch:", detail: "fill it and the striped wall turns to its dashed outline." },
        { action: "A ring with a solid arrow", detail: "turns the whole tray, and the balls roll down on their own.", helpOnly: true },
        { action: "If a ball is in the way,", detail: "the wall pulses and turns after the first roll that leaves its path clear.", helpOnly: true },
        { action: "Several switches on one roll:", detail: "the wall turns first, then each tray turn in the order of the balls at the top.", helpOnly: true },
        { action: "Fewest tilts", detail: "(par, shown on screen) score a bonus. The balls’ own rolls aren’t counted." },
        { action: "Tilt as often as you like.", detail: "Undo gives the tilt back and Reset gives back the board’s; the clock keeps running.", helpOnly: true },
        { action: "A tilt made in time", detail: "counts with everything it sets off.", helpOnly: true },
        { action: "Arrows or a joystick:", detail: "choose in the game menu (⋮) or Settings → Game controls.", helpOnly: true },
        { action: "Levels:", detail: "Easy is two boards of 3 balls with no switches; Normal three of 6 with a turning wall; Hard three of 7 with tray turns; Expert three of 8 with both.", helpOnly: true },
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
      goal: "Tap 40 charms, following the cycle.",
      how: [
        { action: "Tap the five charms", detail: "at the top in order: shape and colour." },
        { action: "Tap again", detail: "before the gold ring empties." },
        { action: "After link 20,", detail: "go backwards for 5 links." },
        { action: "The lit charm", detail: `in the preview is the one you need next. Each right tap adds a link${speedPreAgreedPinned() ? "; one wrong tap ends the chain" : ""}.`, helpOnly: true },
        ...(speedPreAgreedPinned()
          ? []
          : [{ action: "A break", detail: "– a wrong charm, or a ring that empties – restarts this board from its first charm. Finished boards stay made and the clock keeps running." }]),
        { action: "Keep momentum", detail: "– 3 s for links 1–13, 2.5 s for 14–26, 2 s for 27–40. The first tap is untimed.", helpOnly: true },
        { action: "Every 5 links", detail: "the board reshuffles with five new charms.", helpOnly: true },
        { action: "Reverse:", detail: "a banner warns from link 17; links 21–25 run last to first (the arrows point back).", helpOnly: true },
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
    rings: !dealPinned("ringsPreGears") ? { goal: RINGS_GEAR_GOAL, how: RINGS_GEAR_HOW, score: ringsGearHelp() } : {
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
      goal: "Fly through the barrier gaps.",
      how: [
        { action: "Tap to hover up;", detail: "let go to drop." },
        { action: "Tight gates:", detail: "thread them, centre for more." },
        { action: "Star chains:", detail: "sweep them; shields take a crash." },
        { action: "Touch gold stars", detail: "in tight gaps for a bonus. Later barriers have two gaps, or slide.", helpOnly: true },
        { action: "Hit anything", detail: "and the run ends. Gold stars sit near the edge of a gap, so they are risky.", helpOnly: true },
        // hoverRev 12 (D5, 23 Nov 2026): the parts' fitted full lines (HOVER_V12_FIT).
        { action: `${HOVER_TIGHT_GATES} tight gates:`, detail: `a narrow gold-rimmed second gap on a barrier. Fly through it without touching anything for ${HOVER_STD_TIGHT / HOVER_V12_FIT.tightAt} points, all ${HOVER_STD_TIGHT} for ${HOVER_V12_FIT.tightAt} of them.`, helpOnly: true },
        { action: "The centre line:", detail: `a faint line through each tight gate lights up as you fly along it. Stay within ${HOVER_STD_CENTRE_FULL / 256} px of it across the barrier for the most, less the further you stray, none from ${HOVER_STD_CENTRE_ZERO / 256} px.`, helpOnly: true },
        { action: `${HOVER_CHAINS} star chains:`, detail: `5 to 7 stars on one flap’s arc between two barriers. Each chain pays for its share of stars touched, more for every one of them: all ${HOVER_STD_CHAINS} for ${HOVER_V12_FIT.chainsAt / ((HOVER_STD_CHAIN_SHARE + HOVER_STD_CHAIN_WHOLE))} whole chains.`, helpOnly: true },
        { action: `${HOVER_PICKUPS} shield bubbles`, detail: "sit at the same places for everyone. Touch one for a shield: your next crash breaks it instead and you fly on, untouchable for a moment.", helpOnly: true },
        { action: "Two-gap barriers:", detail: "fly through either gap. Sliding barriers move slowly and steadily up and down.", helpOnly: true },
        { action: "Sky:", detail: "the flight area fills your screen, and gaps sit anywhere from near the top to near the bottom. The faint stars behind are scenery only.", helpOnly: true },
        { action: "Everyone flies", detail: `the same course for sixty seconds: ${HOVER_REACHABLE_GATES} barriers in a clean run (the first a wide warm-up gap) and ${HOVER_STARS} gold stars.`, helpOnly: true },
        // hoverRev 13 (stage 12 O1, 3 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every barrier you pass counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/hover.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy’s gaps are a quarter taller and never slide, and you start with three shields; Hard’s gaps are a quarter narrower; Expert’s are narrower still, with no shield.", helpOnly: true },
      ],
      // hoverRev 10 (the arcade scoring standard): five parts, each with its maximum, adding up to 200; hoverRev 12 (D5): their fitted lines.
      score: scoreList([
        { label: "Barriers", how: HOVER_V12_FIT.coreAt === HOVER_REACHABLE_GATES ? `fly through the ${HOVER_REACHABLE_GATES} barriers, each worth the same` : `every barrier counts the same, all of it at ${HOVER_V12_FIT.coreAt} barriers`, max: HOVER_STD_CORE },
        { label: "Star chains", how: `touch a chain’s stars, more for the whole chain, all of it at ${HOVER_V12_FIT.chainsAt / (HOVER_STD_CHAIN_SHARE + HOVER_STD_CHAIN_WHOLE)} whole chains`, max: HOVER_STD_CHAINS },
        { label: "Gold stars", how: HOVER_STD_GOLD % HOVER_V12_FIT.goldAt === 0 ? `${HOVER_STD_GOLD / HOVER_V12_FIT.goldAt} for each gold star, all of it at ${HOVER_V12_FIT.goldAt}` : `every gold star counts the same, all of it at ${HOVER_V12_FIT.goldAt}`, max: HOVER_STD_GOLD },
        { label: "Tight gates", how: `${HOVER_STD_TIGHT / HOVER_V12_FIT.tightAt} for each tight gate flown through`, max: HOVER_STD_TIGHT },
        { label: "Centre lines", how: "fly a tight gate along its centre line", max: HOVER_STD_CENTRE },
      ], { penalties: ["A crash ends the run"], total: HOVER_STD_MAX }),
    },
    swerve: {
      // Swerve's comeback (swerveRev 2, 18 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 2"): the rock field in 3D.
      goal: "Break teal rocks, collect shards.",
      how: [
        { action: "Drag to steer,", detail: "tap Fire to shoot." },
        { action: "Fly close", detail: "past rocks to charge the Lance." },
        { action: "Touch a rock", detail: "and lose a shield (3)." },
        { action: "Teal rocks break:", detail: "a big one splits in two, a small one shatters. Fly through the shards to collect them.", helpOnly: true },
        { action: "Iron rocks", detail: "never break: dark, with no veins. Dodge them; they stop a bolt and the Lance.", helpOnly: true },
        { action: "Near misses:", detail: "pass a rock inside the thin band round it, without touching, to fill one of the meter’s five segments.", helpOnly: true },
        { action: "The Lance:", detail: "with the meter full, Fire turns gold. One beam straight ahead breaks every teal rock on its line and empties the meter.", helpOnly: true },
        { action: "Relative drag:", detail: "the ship follows your finger’s movement, not its position. On a computer, the arrow keys steer and Space fires.", helpOnly: true },
        { action: "60 seconds", detail: "through the same seeded field for everyone in the room. The run ends early when the last shield goes.", helpOnly: true },
        { action: "Levels:", detail: "Easy is a sparse field with a lock-on sight and a wide band; Normal adds splitting rocks and iron; Hard turning clusters and iron canyons; Expert drifting rocks, a debris storm and a thinner band.", helpOnly: true },
      ],
      score: liveStdHelp("swerve"),
    },
    skyline: {
      goal: "Stack blocks as high as you can.",
      how: [
        { action: "Tap to drop", detail: "the sliding block on the tower." },
        { action: "Perfect drops", detail: "in a row build a streak." },
        { action: "Next block:", detail: "gold, narrow or wide.", helpOnly: true },
        { action: "3 lives:", detail: "a miss costs one; the run goes on." },
        { action: "Lives:", detail: "you have 3 at every level. A block that misses the tower falls away and costs a life; the same block comes again and your streak starts over. Losing the last life ends the run. A tap just after a lost life is ignored, so a double tap can’t cost two.", helpOnly: true },
        { action: "A wide block helps:", detail: "after five drops in a row that aren’t perfect, the next block is a wide one. Centre it and the tower widens again.", helpOnly: true },
        { action: "Next-block preview:", detail: "five gold blocks come in every run, at the same places for everyone; land one to score it. A perfect gold counts double. Narrow is harder and wide easier; both count as a floor like any other.", helpOnly: true },
        // skylineRev 13 (Overcharge, 29 Nov 2026).
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every floor you place counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // skylineRev 12's ladder (D5, 23 Nov 2026): no wind on Easy, from block 8 on Hard and from the first block on Expert.
        { action: `From block ${SKYLINE_WIND_FROM}`, detail: `an arrow shows the wind (none on Easy, from block ${SKYLINE_V12_LEVEL_RULES.hard.windFrom} on Hard, from the first block on Expert).`, helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/skyline.md "Levels (D5, 23 Nov 2026)"): skylineRev 12's block-width ladder.
        {
          action: "Levels:",
          detail: `Easy’s blocks start wider and slide slower, a drop within ${SKYLINE_V12_LEVEL_RULES.easy.tol / 256} px is perfect, there is no wind and a wide block comes after ${SKYLINE_V12_LEVEL_RULES.easy.trimRun} trims in a row; Hard’s blocks start about half as wide, with wind from block ${SKYLINE_V12_LEVEL_RULES.hard.windFrom}; Expert’s start a quarter as wide, with wind from the first block. ${SKYLINE_V12_LEVEL_RULES.easy.lives} lives at every level.`,
          helpOnly: true,
        },
        { action: "Overhang is cut", detail: "so the next block is narrower. Line it up exactly (a perfect drop) and the block grows back a little.", helpOnly: true },
        { action: "Perfect streak:", detail: "your longest run of perfect drops in a row counts, up to 10. A drop that isn’t perfect resets it.", helpOnly: true },
        { action: "Narrow and wide blocks", detail: "are perfect when centred on the top. A centred wide block stays whole, so the tower widens; off-centre, the overhang is cut as usual.", helpOnly: true },
        { action: "Wind:", detail: `once ${SKYLINE_WIND_FROM} blocks are placed (on Normal), a flag flies from the top block. Still flag: no wind. It starts waving about a second before a gust and streams the way the gust blows. Every gust is the same strength and nudges the sliding block that way while it blows.`, helpOnly: true },
        { action: "Taller view, more sky:", detail: "the tower climbs higher before the camera pulls back.", helpOnly: true },
        { action: "Everyone", detail: "gets the same gusts at the same moments.", helpOnly: true },
      ],
      score: liveStdHelp("skyline"),
    },
    bintoss: {
      goal: "Bank trick shots into the bucket.",
      how: [
        { action: "Drag back", detail: "from the ball and let go to throw." },
        { action: "Bank off items", detail: "for points: fan 15, pad 10." },
        { action: "Tap Call", detail: "to call a bank; sink it for a bonus." },
        { action: "Books and crates", detail: "are worth 5; the drag's direction and length set the throw.", helpOnly: true },
        { action: "Glass ×2:", detail: "doubles the bank points before it, but cracks after one bank.", helpOnly: true },
        { action: "A called shot", detail: "is a basket off the item you called (on Expert, a combo: two items in order).", helpOnly: true },
        { action: "The pad", detail: "bounces the ball away faster than it came; the fan pushes it sideways while it is in the wind lines.", helpOnly: true },
        { action: "Ten throws", detail: "in 60 seconds; every set-up is the same for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has one item a throw, no glass and a long aim guide; Hard three items, one moving (a sliding shelf or a swinging fan), and a short guide; Expert puts the bucket on a rolling cart, adds combo calls (two banks in order) and counts bank points only on a called shot.", helpOnly: true },
      ],
      score: liveStdHelp("bintoss"),
    },
    bullseye: {
      // Flightpath's comeback (bullRev 10, 18 Dec 2026; docs/arcade-standard/bullseye.md "bullRev 10"): archery.
      goal: "Shoot arrows into the gold X.",
      how: [
        { action: "Pull down", detail: "to draw; lift to shoot." },
        { action: "Hold still", detail: "at full draw to steady." },
        { action: "Aim off", detail: "for the wind on the flags." },
        { action: "The sight sways", detail: "more the further you draw. A short draw flies slower and lands low.", helpOnly: true },
        { action: "Your breath:", detail: "held still at full draw, the cyan ring runs and the sway drops to a third. When the breath runs out the sway comes back bigger than before, so let go inside it.", helpOnly: true },
        { action: "Move the finger", detail: "to aim: across from where you started, up and down once the draw is full. A move stops the breath.", helpOnly: true },
        { action: "Rings 10 to 1", detail: "from the middle; the X is the small ring inside the 10 (an inner ten).", helpOnly: true },
        { action: "Hoops:", detail: "on some arrows a gold hoop stands in front of the boss on the line to the middle. An arrow through it that still lands on the face is a hoop shot.", helpOnly: true },
        { action: "Calm ends:", detail: "ends 2 to 4 with all three arrows on 8 or better.", helpOnly: true },
        { action: "Twelve arrows", detail: "in four ends of three, 60 seconds; the wind, hoops and moving boss are the same for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has no wind, a still boss and a long breath; Normal a steady wind each end and the boss slides on end 4; Hard the wind changes every arrow and the boss slides on ends 3 and 4; Expert adds gusts in flight, a bobbing boss, a heartbeat in the sway, a short breath and end 4 from 4 m further back.", helpOnly: true },
      ],
      score: liveStdHelp("bullseye"),
    },
    matchup: {
      goal: "Match gems to meet each goal.",
      how: [
        { action: "Swap neighbours", detail: "to make a line of three." },
        { action: "Look above the board:", detail: "those gems fall in next." },
        { action: "Bring chests down:", detail: "clear below, or swap." },
        // matchupRev 16 (planned refills, Stage 1, 22 Dec 2026; docs/gameplay/games/matchup.md).
        { action: "Previews:", detail: "above each column are the next gems to fall into it, the lowest first. Plan a swap so that the gems falling in make lines of their own.", helpOnly: true },
        { action: "Refill gems:", detail: "a gem you could see in a preview before your swap earns a refill point if it falls in and makes a line in that swap’s cascade. One cleared only by a blast doesn’t. After each swap a gold ring shows every preview gem that earned one.", helpOnly: true },
        { action: "Colour goals", detail: "are under the board from the start: clear that many gems of the colour to meet one. Every gem of the colour counts, in a line, a cascade or a blast.", helpOnly: true },
        { action: "The treasure chest", detail: `can’t be matched or blasted. Two ways bring it down: clear gems below it in its column, or swap it with a neighbour gem that then makes a line of three. It is collected at the bottom row; up to ${MATCHUP_V12_TREASURES} come a round, one at a time.`, helpOnly: true },
        { action: "A frozen gem", detail: "can be swapped only when the swap makes a line of three. Ice takes two hits: clear the gem in it and the ice cracks; clear the gem there again and it breaks. It never comes back and earns nothing itself.", helpOnly: true },
        { action: "Stones", detail: "(Hard and Expert) can’t be swapped or matched, and fall in with the gems. Clear a line right beside one, above, below, left or right, to break it.", helpOnly: true },
        { action: "Line of 4: a bomb", detail: "(clears around it). Line of 5: a white four-point star (its row and column). An L or T: a six-point star (both diagonals).", helpOnly: true },
        { action: "An L or T with a line of 5", detail: "makes a jackpot gem: it clears every gem of its colour plus its row and column.", helpOnly: true },
        { action: "Specials", detail: "come only from the shape your own swap makes, never from a cascade. They go off when you swap them or match them, and set each other off.", helpOnly: true },
        { action: "Drag one gem onto its neighbour", detail: "to swap them. Your next swap waits until the board has settled.", helpOnly: true },
        { action: "Ninety seconds", detail: "on the same board for everyone; new gems drop from the same fixed queues. A swap made before time runs out keeps its whole cascade, and a full 200 ends the run.", helpOnly: true },
        { action: "Levels:", detail: `Easy has five colours, 3 preview gems a column, 5 frozen cells and a hint after 3 s; Normal six colours, 3 previews, 10 frozen cells and a hint after 5 s; Hard seven colours (the cyan heart is the seventh), 2 previews, 18 frozen cells, stones and no hint; Expert eight colours (a white pearl too), 2 previews, 18 frozen cells, more stones and no hint.`, helpOnly: true },
      ],
      // matchupRev 16: Normal's figures (MATCHUP_V16_LEVELS.normal.full), each part a straight line, rounded once.
      score: scoreList([
        { label: "Gems", how: `every gem cleared counts the same, all of it at ${MATCHUP_V16_LEVELS.normal.full.gems} gems`, max: MATCHUP_V16_CORE_MAX },
        { label: "Goals", how: `an equal share for each colour goal met, all of it at ${MATCHUP_V16_LEVELS.normal.full.goals} goals`, max: MATCHUP_V16_GOALS_MAX },
        { label: "Treasure", how: `an equal share for each chest brought down, all of it at ${MATCHUP_V16_LEVELS.normal.full.treasure} chests`, max: MATCHUP_V16_TREASURE_MAX },
        { label: "Refills", how: `every preview gem that falls in and makes a line, all of it at ${MATCHUP_V16_LEVELS.normal.full.refills} gems`, max: MATCHUP_V16_REFILL_MAX },
      ], { total: 200 }),
    },
    snake: {
      goal: "Eat the stars; don’t crash.",
      how: [
        { action: "Swipe to turn.", detail: "Off one edge, on at the other." },
        { action: "Red shadow?", detail: "A rock lands there in 2 s." },
        { action: "Gold stars, lanes, wormholes:", detail: "bonus points." },
        { action: "Quick stars build a combo;", detail: "wormholes and violet lanes are quick, risky shortcuts.", helpOnly: true },
        { action: "At 20 stars,", detail: "a meteor shower drops 3 rocks. Duck.", helpOnly: true },
        { action: "Wormholes:", detail: `three pairs of swirling mouths. Go into one and you come straight out of its twin, still heading the same way, so look before you leap. A star eaten within ${SNAKE_STD_WARP_TICKS / 60} s of a trip is a warp star (+${SNAKE_STD_WARP_POINTS}).`, helpOnly: true },
        { action: "Gold comet stars:", detail: `about every 7 s a gold star appears for 5 s and fades. The ${SNAKE_STD_GOLDS} gold stars pay up to ${SNAKE_STD_CAPS.gold} points: each is worth about ${((100 * SNAKE_STD_CAPS.gold) / (SNAKE_STD_GOLDS * SNAKE_V16_LINES.goldPct)).toFixed(1)} the moment it appears, falling evenly to 0 as it fades. Each also counts as ${SNAKE_V12_GOLD_CORE} stars towards your stars. It doesn’t make you longer.`, helpOnly: true },
        { action: "Violet speed lanes:", detail: `one row and two columns. Travelling along one you move faster; every ride of ${SNAKE_STD_LANE_RIDE} squares in a row along a lane scores ${SNAKE_STD_CAPS.lane / SNAKE_V16_LINES.laneFull}.`, helpOnly: true },
        { action: "Combo:", detail: `eat stars within ${SNAKE_STD_COMBO_TICKS / 60} s of each other; from the third in a row each star adds ${SNAKE_STD_CAPS.combo / SNAKE_V16_LINES.comboFull} bonus points.`, helpOnly: true },
        { action: "Rocks hit only your head.", detail: "A rock on your tail does nothing, and your tail passes through rocks. Rocks come in three sizes: one square, two squares side by side or one above the other, and a big 2 × 2 block. Keep your head off every square a rock covers.", helpOnly: true },
        { action: "Rocks start at length 9:", detail: "one more every 4 stars, up to 11. Stars never appear on a rock.", helpOnly: true },
        { action: "The meteor shower", detail: "comes once, when you reach 20 stars: three red shadows, then three rocks land together 2 s later. With the shower, at most 14 rocks.", helpOnly: true },
        { action: "The edges wrap:", detail: "go out through one side and you come back in on the opposite side, in the same row or column. Stars make you longer and faster.", helpOnly: true },
        { action: "Hit your tail or a rock with your head", detail: "and the run ends.", helpOnly: true },
        { action: "Field:", detail: `${SNAKE_V9_COLS} squares across and ${SNAKE_V9_ROWS} down, so stars can be further away.`, helpOnly: true },
        // snakeRev 17 (Overcharge, stage 12 O1, 3 Dec 2026).
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every star you eat counts twice towards your stars (a gold star four times). The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        { action: "Everyone gets", detail: "the same stars, and every rock lands on the same square at the same moment.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/snake.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has no rocks and no meteor shower, with 3 lives; Hard starts with 8 rocks and walls, one more every 3 seconds from 10 seconds in, with 2 lives; Expert starts with 16 rocks and walls, one more every 2 seconds from 5 seconds in, a quicker comet and 1 life.", helpOnly: true },
      ],
      // snakeRev 12 (1 Nov 2026): stars on a straight line to 120, a big gold star counting 2; then four fixed feature parts,
      // 200 in all. snakeRev 13 and 14 (the Retro overhaul): the line is full at 36 stars (was 28). snakeRev 16 (D5's
      // ladder, 23 Nov 2026): the gold stars, combos and lane rides full sooner (SNAKE_V16_LINES).
      score: scoreList([
        { label: "Stars", how: `every star eaten counts, a big gold star counts ${SNAKE_V12_GOLD_CORE}; all of it at ${SNAKE_V16_LINES.fullAt} stars`, max: SNAKE_STD_CORE_MAX },
        { label: "Gold stars", how: "eat a gold star soon after it appears for more", max: SNAKE_STD_CAPS.gold },
        { label: "Combos", how: `${SNAKE_STD_CAPS.combo / SNAKE_V16_LINES.comboFull} for each star from the third eaten within ${SNAKE_STD_COMBO_TICKS / 60} s of the last`, max: SNAKE_STD_CAPS.combo },
        { label: "Lane rides", how: `${SNAKE_STD_CAPS.lane / SNAKE_V16_LINES.laneFull} for every ${SNAKE_STD_LANE_RIDE} squares along a violet lane`, max: SNAKE_STD_CAPS.lane },
        { label: "Warp stars", how: `${SNAKE_STD_WARP_POINTS} for a star eaten within ${SNAKE_STD_WARP_TICKS / 60} s of a wormhole`, max: SNAKE_STD_CAPS.warp },
      ], { penalties: ["A crash ends the run"], total: 200 }),
    },
    cross: {
      goal: "Dock five times before time runs out.",
      how: [
        { action: "Swipe up to hop.", detail: "Dodge the ships and land in a lit bay." },
        { action: "Ride freighters and debris.", detail: "They carry you sideways. Swipe to step off." },
        { action: "Keep moving.", detail: "Link clean crossings. Fast pays only if you dock five times." },
        { action: "Swipe down to go back", detail: "or sideways to line up with a bay. You can only jump onto the dock inside a bay.", helpOnly: true },
        { action: "A hit sends you back", detail: "to the upper purple deck if you reached it, otherwise to the start.", helpOnly: true },
        { action: "Fast docks", detail: "Each trip builds up to 4 pending points. Dock within 8 seconds for 4, then one less per started second. Forced waits are free.", helpOnly: true },
        { action: "Beat the par", detail: "Finish all five to collect Fast. When PAR reaches zero, each started second costs 1 pending Fast point. Par includes four transfers and pauses on respawn.", helpOnly: true },
        { action: "No-stop streak", detail: "Avoid hits and keep each pause to 1.5 seconds or less. The automatic wait between crossings is free.", helpOnly: true },
        { action: "Overcharge", detail: "For 8 seconds each row and crossing counts twice.", helpOnly: true },
        { action: "Levels", detail: "Higher levels pack the ships closer together. Easy gives four lives, Normal and Hard three, Expert two.", helpOnly: true },
      ],
      score: listFromSpec(CROSS_FAST_STD, {
        core: "each row counts once and each dock adds two more units",
        streak: "10 for each no-stop crossing straight after another",
        fast: "up to 4 per trip, paid only at dock five, minus 1 per started second past par",
      }, ["Each hit costs 15 on Normal, but the last one just ends the run", "Hits never take more than half your rows and crossings points"]),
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
    breaker: {
      goal: "Clear the wall; break the gold.",
      how: [
        { action: "Drag the paddle;", detail: "tap to fire a power-up." },
        { action: "Gold:", detail: `${BRK_V10_GOLD_HITS} hits; ${BRK_V13_GOLD_EACH} each (${BRK_V11_GOLD_MAX} for ${BRK_V11_GOLD_MAX / BRK_V13_GOLD_EACH} of the ${BRK_V9_GOLD}).` },
        // brkRev 14 (Overcharge, 29 Nov 2026): the intro keeps three HOW lines, so Overcharge rides on this one.
        { action: "Every brick scores;", detail: "twice in Overcharge." },
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every brick you break counts twice. The edge glows gold as it starts and pulses three times as it ends. A fast clear scores more.", helpOnly: true },
        { action: "Catch power-ups:", detail: "laser, ×3, ×2, Fireball.", helpOnly: true },
        { action: "Keep the ball up", detail: "– it gets faster with bricks and with time. Losing the last ball costs 3 seconds.", helpOnly: true },
        { action: "Cracked bricks take 2 or 3 hits", detail: "– each hit cracks them further.", helpOnly: true },
        { action: "Five power-up bricks drop a capsule; each brick shows its power.", detail: "Tap anywhere to fire a laser or ×3 you’ve caught; any longer touch moves the paddle.", helpOnly: true },
        { action: "Green beam = laser:", detail: "one beam straight up from the paddle that hits the first 4 bricks above it.", helpOnly: true },
        { action: "Silver three arrows = three shots:", detail: "each tap fires an extra ball straight up; it vanishes at the first wall it hits.", helpOnly: true },
        { action: "Bronze balls = multi-ball:", detail: "every ball in play becomes three. There are two per board, in the lower rows.", helpOnly: true },
        { action: "The wall:", detail: `${BRK_V12_ROWS} rows of ${BRK_V9_COLS} bricks, three of them gold, the power-up bricks low in the wall. A strong player can clear it inside the 90 seconds.`, helpOnly: true },
        { action: "Orange flame = Fireball:", detail: "for 2.5 seconds your balls smash straight through bricks without bouncing.", helpOnly: true },
        { action: "Sliding rows:", detail: "one row starts at 30 s and another at 60 s, half a brick each way, slowly and always the same.", helpOnly: true },
        { action: `${BRK_V9_GOLD} gold bricks`, detail: `sit near the top, each behind an armoured brick. Any ${BRK_V10_GOLD_HITS} hits break one: balls, Fireball balls, ×3 shots and the laser all count, and each hit cracks it further.`, helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/breaker.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy is 6 rows of one-hit bricks with a wide paddle and nothing sliding; Hard 11 rows of one-hit bricks, a narrow paddle, two rows sliding from the start and 2 balls; Expert 12 rows, the narrowest paddle and a faster ball, four rows sliding and 2 balls.", helpOnly: true },
      ],
      // brkRev 11 (the arcade scoring standard): four fixed parts that total 200; brkRev 13 (D5, 23 Nov 2026): Normal's lines refitted.
      score: scoreList([
        { label: "Bricks", how: `every brick broken counts the same, the ${BRK_V9_GOLD} gold bricks too, twice in Overcharge, all of it at ${BRK_V9_COLS * BRK_V12_ROWS - BRK_V13_CORE_SHORT} of the ${BRK_V9_COLS * BRK_V12_ROWS}`, max: BRK_V11_CORE_MAX },
        { label: "Clear", how: "break every brick", max: BRK_V11_CLEAR_POINTS },
        { label: "Speed", how: `clear the wall with ${BRK_RUN_SECONDS - BRK_V13_SPEED_FULL_S} seconds left for all of it, falling to 0 at the buzzer`, max: BRK_V11_SPEED_MAX },
        { label: "Gold bricks", how: `${BRK_V13_GOLD_EACH} each (${BRK_V11_GOLD_MAX} for ${BRK_V11_GOLD_MAX / BRK_V13_GOLD_EACH} of the ${BRK_V9_GOLD})`, max: BRK_V11_GOLD_MAX },
      ], { penalties: ["A lost ball costs only time"], total: BRK_V11_MAX }),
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
      score: liveStdHelp("minesweeper", `Each mine hit costs ${MINES_HIT_COST}.`),
    },
    // mahjongRev 6 (22 Dec 2026, docs/gameplay/games/mahjong.md): keystones and bridges, no Shuffle, no Overcharge; the rounds before keep their help.
    mahjong: !(["mahjongPreBridges", "mahjongPreTurtle", "mahjongPreOvercharge", "d6PreLevels"] as const).some((pin) => dealPinned(pin)) ? {
      goal: "Release the bridges and clear every matching pair.",
      how: [
        { action: "Tap two matching tiles", detail: "to take them away." },
        { action: "Only free tiles:", detail: "nothing on top, and open on the left or right. Tap a blocked tile to see what holds it." },
        { action: "A bridge", detail: "holds down the tiles under it. Take the two keystones with its letter to lift it; one pair can lift more than one bridge." },
        { action: "Hold the second tile", detail: "of a pair to see what taking it would free. Let go and nothing is taken; tap to take the pair." },
        { action: "Undo and Reset", detail: "are free and as often as you like; the clock keeps running. There is no Shuffle, so go back if you get stuck." },
        { action: "Keystones", detail: "carry the letters of the bridges they lift, and match only each other. Once a bridge is up, the tiles under it are ordinary tiles.", helpOnly: true },
        { action: "Undo a keystone pair", detail: "and its bridges come back down. A pair counts while it is off the board, so taking it again earns nothing more.", helpOnly: true },
        { action: "Free pairs", detail: "at the top counts the matching pairs you can take right now; at 0, undo and try another way.", helpOnly: true },
        { action: "Every stack can be cleared.", detail: "At the buzzer you keep the points for the pairs you have taken away.", helpOnly: true },
        { action: "Faces:", detail: "dots, bamboo and characters 1–9, the four winds and three dragons; a face matches only itself.", helpOnly: true },
        { action: "Levels:", detail: "Easy has 56 tiles, one short bridge with its keystones open from the start, and free hints. Normal has 72 tiles and one bridge. Hard has 80 tiles and three bridges, the last one’s keystones under the other two. Expert has 88 tiles in 110 seconds and four bridges, each hiding a keystone of the next.", helpOnly: true },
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
    // homerunRev 7 (comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/homerun/design.md). The rev 5 / 6
    // words below stay for a check that pins `homerunPreV7`.
    homerun: !dealPinned("homerunPreV7") ? {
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
      score: liveStdHelp("homerun"),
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
    // words below stay for a check that pins `freekickPreV8`.
    freekick: !dealPinned("freekickPreV8") ? {
      goal: "Score ten free kicks past the wall and the keeper.",
      how: [
        { action: "Draw the shot", detail: "from the ball: the line is the path. Bend it to curl, make it longer to hit it harder." },
        { action: "Direct shot or Short pass:", detail: "choose before each kick. On a pass the ball is squared to a runner; draw the strike as he meets the gold ring." },
        { action: "The keeper reads you:", detail: "he leans toward the side of your last goal (shown above him). Change sides, or go where he can't reach." },
        { action: "Top bins:", detail: "the gold hoop in a top corner. Through the hoop and in is a top bin." },
        { action: "The wall", detail: "jumps on some kicks (rings light under their boots): drive it low and it goes under.", helpOnly: true },
        { action: "Length:", detail: "a line that ends on the grass drops short; one past the bar flies over.", helpOnly: true },
        { action: "The pass", detail: "only counts if you strike as he meets the ring; too early or too late and it skews wide.", helpOnly: true },
        { action: "Levels:", detail: "Easy has a wall of three that never jumps late, a big hoop and a slow keeper who doesn't read; Normal a wall of four and a keeper who leans the way your last goal went; Hard rain (less curl), a wall of five with a late jumper and a keeper who reads your last two kicks; Expert wind, a smaller hoop, a defender closing the runner and a keeper who feints.", helpOnly: true },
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
    racing: {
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
    minigolf: {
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
      score: liveStdHelp("minigolf"),
    },
    pool: {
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
      score: liveStdHelp("pool", "Each foul costs 5."),
    },
    curling: {
      goal: "Beat the red stones to the button with all eight of yours.",
      how: [
        { action: "Slide the stone", detail: "along the start line, then tap the house view, top left, to set the target." },
        { action: "Tap In or Out;", detail: "the faint line shows the stone’s first third for that aim and turn." },
        { action: "Tap or drag the power bar", detail: "on the right to set the weight, then tap Throw. In its gold HOUSE zone the stone stops in the house." },
        { action: "Tap fast on the ice", detail: "while your stone travels to sweep it: it carries a little further and straighter." },
        { action: "The red team throws", detail: "between your stones: its path shows first, then the red slides.", helpOnly: true },
        { action: "Only stones nearer the button", detail: "than every red stone in the house score: knock reds out, or draw in closer than them.", helpOnly: true },
        { action: "The power bar", detail: "keeps its marker where you set it, from stone to stone. Its gold zone changes with your start, target and turn; the mark in it stops on the tee line.", helpOnly: true },
        { action: "Above the zone", detail: "is takeout weight: heavy enough to knock a stone out of the house.", helpOnly: true },
        { action: "The stone curls", detail: "towards the side its turn takes it, more as it slows: the aim line shows only the start of it.", helpOnly: true },
        { action: "Red-handled stones", detail: "start in the house and more are thrown during the end (the level line says how many), the same for everyone.", helpOnly: true },
        { action: "The house view, top left,", detail: "shows exactly where every stone sits, from above. Tap or drag in it to put the target there.", helpOnly: true },
        { action: "Throw turns grey", detail: "while a stone travels and lights up gold when the next one is ready with a weight set.", helpOnly: true },
        { action: "A stone short of the far hog line,", detail: "or through the back or the sides, is out of play.", helpOnly: true },
        // D6 levels (27 Nov 2026), curlRev 5's red team (Dec 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy: 1 red in the house and 2 thrown, further from the button, and the stone’s whole path shown; Normal: 1 in the house and 3 thrown; Hard: 2 and 3, closer; Expert: 2 and 4, the closest, with no HOUSE zone on the power bar and no aim line.", helpOnly: true },
      ],
      score: liveStdHelp("curling"),
    },
    pinball: {
      goal: "Keep the ball in play and rack up table points.",
      how: [
        { action: "Hold left or right", detail: "to flip; any press plunges." },
        { action: "Ramps, J-O-U-L-Z and jackpots", detail: "score bonuses." },
        { action: "Lock 3 balls", detail: "for multiball and a jackpot." },
        { action: "Hold the left or right half", detail: "of the screen to raise that flipper; two thumbs raise both.", helpOnly: true },
        { action: "Three balls, 90 seconds:", detail: "a lost ball comes back on the plunger.", helpOnly: true },
        { action: "Skill shot:", detail: `the power meter in the right-hand lane rises and falls; any press, left or right, launches the ball at that power (it goes by itself if you wait). Soft drops the ball into Z, full power into J. Plunge into the flashing letter for ${P4_PTS_SKILL.toLocaleString("en-GB")}.`, helpOnly: true },
        { action: "J-O-U-L-Z lanes:", detail: `a ball through a lane lights its letter (lit letters stay lit from ball to ball). Each flipper press shifts the lit letters, so line a dark one up under the ball. All five: ${P4_PTS_JOULZ.toLocaleString("en-GB")} table points and a J-O-U-L-Z bonus.`, helpOnly: true },
        { action: "Two ramps:", detail: `roll the ball up a ramp fast enough for ${P4_PTS_RAMP.toLocaleString("en-GB")}. The left ramp drops the ball onto the U lane; the right one brings it back through the spinner. A ramp shot within 4 seconds of the last one is a combo: ${P4_PTS_COMBO.toLocaleString("en-GB")} more and a combo bonus.`, helpOnly: true },
        { action: "Multiball:", detail: `a ramp shot lights the lock; with it lit, each ramp shot sinks the ball in the lock hole and a new one comes up. The third releases all three for 20 seconds with the jackpot lit: the target behind the drop targets, ${P4_PTS_JACKPOT.toLocaleString("en-GB")} a hit from below. A ball lost while another is in play costs nothing.`, helpOnly: true },
        { action: "One table for everyone,", detail: "with no luck in it.", helpOnly: true },
        { action: "Pink pop bumpers:", detail: `${PIN_PTS_BUMPER} a hit, and they kick the ball away.`, helpOnly: true },
        { action: "Orange drop targets:", detail: `${PIN_PTS_TARGET} each. Knock all four down for ${PIN_PTS_BANK.toLocaleString("en-GB")} more and a lit spinner for 15 seconds.`, helpOnly: true },
        { action: "Spinner in the left lane:", detail: `${PIN_PTS_SPIN} a turn, ${PIN_PTS_SPIN_LIT} while lit. A faster ball spins it more.`, helpOnly: true },
        { action: "Yellow slingshots", detail: `kick the ball back across (${PIN_PTS_SLING} each).`, helpOnly: true },
        { action: "A ball between the flippers drains.", detail: "Hold a flipper up to catch the ball on it, then let go and flip again to aim.", helpOnly: true },
        // pinRev 10 (stage 12 O2, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every table point you score counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/pinball.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has longer flippers, 4 balls and a 10-second ball save; Hard shorter flippers and stronger gravity; Expert the shortest flippers, the strongest gravity and 2 balls.", helpOnly: true },
      ],
      score: liveStdHelp("pinball"),
    },
    // Cards & Board (30 Oct 2026): born on the arcade scoring standard; the SCORE text comes from each game's spec.
    freecell: {
      goal: "Get all 40 cards home in few moves, in two minutes.",
      how: [
        { action: "Ace to 10", detail: "in each suit: 40 cards, eight columns of five.", normalOnly: true },
        { action: "Tap a card", detail: "to move it (and the run on it) to its best spot." },
        { action: "Drag a card", detail: "to put it on a particular pile.", helpOnly: true },
        { action: "Build down", detail: "in alternating colours; home piles build up by suit from the Ace." },
        { action: "Undo and Reset", detail: "are the buttons under the columns: Undo takes back the last move (as often as you like), Reset deals the cards back out (it asks first). Each costs one move and your earlier moves still count; the clock runs on." },
        { action: "Four free cells", detail: "each hold one card. Empty cells and columns let you move longer runs at once.", helpOnly: true, normalOnly: true },
        { action: "Hold a run", detail: "to see how many free cells moving it needs. A run moved together is one move.", helpOnly: true },
        { action: "Safe cards fly home by themselves:", detail: "aces and twos, and a card whose lower cards of the other colour are home. They are not counted as moves, and nor is a tap that moves nothing.", helpOnly: true },
        { action: "Hints", detail: "are for Practice only: the Hint button there lights one good move.", helpOnly: true },
        { action: "Par", detail: "is the fewest moves our solver found for this deal.", helpOnly: true },
        { action: "One deal for everyone,", detail: "always solvable.", helpOnly: true },
        // D6 levels (27 Nov 2026): what Easy, Hard and Expert change.
        { action: "Levels:", detail: "Easy deals 32 cards with 5 free cells; Normal 40 cards with 4; Hard 40 cards with 3; Expert 48 cards with 2. Undo and Reset cost the same on every level.", helpOnly: true },
      ],
      score: liveStdHelp("freecell"),
    },
    // tripeaksRev 8 (22 Dec 2026, docs/gameplay/games/tripeaks.md): the park, no Overcharge; the rounds before keep their help.
    tripeaks: !dealPinned("tripeaksPrePark") && !dealPinned("tripeaksPreStock") && !dealPinned("tripeaksPreTable") && !dealPinned("tripeaksPreOvercharge") && tripeaksEaseDealt() ? {
      goal: "Clear the three peaks in long runs, with few stock cards.",
      how: [
        { action: "Tap an uncovered card", detail: "one higher or lower than the discard. Change direction as you like; an Ace goes with a King and a Two." },
        { action: "Tap the stock", detail: "when you are stuck: the next stock card is face up, so you can plan for it. Drawing it ends your run of cards." },
        { action: "Park one card a game:", detail: "press Park a card, then tap any uncovered card (or drag it to the park). Your run carries on, no longer and no shorter." },
        { action: "Play the parked card", detail: "one higher or lower than the discard, like any other. It counts as cleared only once you play it." },
        { action: "Stock par", detail: "at the top is the fewest stock cards this deal can be cleared with. Clear it within par for the full bonus; each card over costs 3 points.", helpOnly: true },
        { action: "Covered cards", detail: "are dimmed, but you can read them; a card opens when both cards over it are gone.", helpOnly: true },
        { action: "No plays left", detail: "ends the run: no card to play, no stock and nothing to park.", helpOnly: true },
        { action: "One deal for everyone,", detail: "always clearable at stock par with a run of ten.", helpOnly: true },
        { action: "Levels:", detail: "Easy gives 90 seconds and 23 stock cards, Normal 60 seconds and 23, Hard 45 seconds and 18, Expert 32 seconds and 14. Playable cards glow on Easy and Normal. The higher the level, the fewer ways through.", helpOnly: true },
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
      goal: "Draft cards into a grid of poker hands, then pick a column to add.",
      how: [
        { action: "Take one of the two cards", detail: "and put it in any empty square. The other goes on the discards." },
        { action: "Each square", detail: "belongs to a row and a column: both light up while your finger is on it." },
        { action: "Then pick a column:", detail: "once the grid is full, tap one column and its hand adds to your rows’ (pick before the buzzer or it counts nothing)." },
        { action: "Drag", detail: "a card straight to a square if you prefer.", helpOnly: true },
        { action: "Hands:", detail: "high card 0, pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50, the same at every level. The Hands button shows this in the game.", helpOnly: true },
        { action: "The next pair", detail: "is always shown, and every card you turn down stays in sight.", helpOnly: true },
        { action: "At the buzzer", detail: "only full rows count: a row short of five cards scores nothing.", helpOnly: true },
        { action: "Same cards, same order,", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy gives 120 seconds and marks the squares that suit your card; Normal 90 seconds, Hard 75 and Expert 60, on decks where the hands pull harder against each other.", helpOnly: true },
      ],
      score: liveStdHelp("fivehands"),
    },
    blockfall: {
      goal: "Clear as many lines as you can in 90 seconds.",
      how: [
        { action: "Drag sideways", detail: "to move the falling piece, tap to turn it." },
        { action: "Drag down", detail: "to make it fall faster; flick down to drop it at once." },
        { action: "Fill a row", detail: "across the well to clear it. Two, three or four rows at once score extra." },
        { action: "Touched down?", detail: "It locks after half a second: slide or turn it into a gap first.", helpOnly: true },
        { action: "A ghost", detail: "shows where the piece will land; the next three show on the right.", helpOnly: true },
        { action: "Speed rises", detail: "every 15 seconds.", helpOnly: true },
        { action: "Stack to the top", detail: "and the run ends early, keeping its score.", helpOnly: true },
        { action: "Keep it low:", detail: "a stack within the bottom four rows at the buzzer scores extra.", helpOnly: true },
        { action: "Same pieces, same order,", detail: "for everyone.", helpOnly: true },
        // blockfallRev 4 (stage 12 O1, 3 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every line you clear counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/blockfall.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy’s pieces fall at two thirds of Normal’s speed, with five pieces shown next and longer before a piece locks; Hard’s fall four times as fast with two shown; Expert’s nearly seven times as fast with one shown.", helpOnly: true },
      ],
      score: liveStdHelp("blockfall"),
    },
    // The Storm (stormRev 2, Joulz, 22 Dec 2026; docs/arcade-standard/storm.md).
    storm: {
      goal: "Outlast the storm for 90 seconds.",
      how: [
        { action: "Drag anywhere", detail: "to move your spark; it follows your finger from a distance." },
        { action: "Every threat warns first:", detail: "lit lanes leave a safe one, a closing ring shows its pocket, a sweep shows its gap." },
        { action: "Three hits", detail: "and you are struck down (four on Easy, two on Expert). Grab the gold cells as they appear." },
        { action: "In a room", detail: "you see the other sparks (they can’t touch you). Whoever lasts longest places highest; last the same time and the score decides.", helpOnly: true },
        { action: "A last-moment dodge", detail: "is shown and heard, but earns no points.", helpOnly: true },
        { action: "The storm rises", detail: "every 18 seconds, five stages in all.", helpOnly: true },
        { action: "The same storm", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy gives 4 hits and longer warnings; Hard brings the lanes, rings and sweeps in sooner with shorter warnings; Expert gives 2 hits and starts them almost at once.", helpOnly: true },
      ],
      score: liveStdHelp("storm"),
    },
    // Charge & Bank (bankRev 2, Joulz, 22 Dec 2026; docs/arcade-standard/chargebank.md).
    chargebank: {
      goal: "Bank as much charge as you can in 60 seconds.",
      how: [
        { action: "Tap CHARGE", detail: "as the ring meets the mark. Hold what you gain and its multiplier climbs to ×6; tap BANK to keep it." },
        { action: "Chevrons pointing in:", detail: "a real surge. It wipes whatever you haven’t banked. Bank after the third light, before it hits, for 25 % extra." },
        { action: "Chevrons pointing out:", detail: "a false alarm. Hold on: nothing is lost." },
        { action: "Only the first tap", detail: "of each ring counts. On the mark earns the full charge, slightly early or late half, anything else nothing.", helpOnly: true },
        { action: "BANK", detail: "locks CHARGE for half a second and starts the multiplier again. The meter leaks a little while you hold.", helpOnly: true },
        { action: "The last surge", detail: "is always real and hits on the buzzer. Anything unbanked then is lost.", helpOnly: true },
        { action: "Same rings, same warnings, same target,", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy has slower rings, wider marks and the warnings named in words; Hard and Expert change pace more, leave shorter gaps between warnings and put a ring right by the banking decision.", helpOnly: true },
      ],
      score: liveStdHelp("chargebank"),
    },
    // Circuit Duel (circuitRev 1, Joulz, 18 Dec 2026; docs/arcade-standard/circuit.md).
    circuit: {
      goal: "Keep the live pulse running through fresh wire for 75 seconds.",
      how: [
        { action: "Tap a tile", detail: "to turn it a quarter. The tile the pulse is heading into is outlined in gold." },
        { action: "Hold OVERDRIVE", detail: "to run the pulse nearly twice as fast. It scores nothing itself: it fits more fresh wire into the time." },
        { action: "A dead end or the edge", detail: "burns out a spark (three on Normal, four on Easy); a new source starts the pulse again." },
        { action: "Used wire", detail: "is replaced a few seconds after the pulse runs through it. Running it again earns nothing, but keeps your streak.", helpOnly: true },
        { action: "The next two tiles", detail: "on the pulse’s route show faintly, with a red mark where it would burn out.", helpOnly: true },
        { action: "The pulse speeds up", detail: "over the run.", helpOnly: true },
        { action: "On a keyboard:", detail: "the arrows pick a tile, Space turns it, and Shift or O holds OVERDRIVE.", helpOnly: true },
        { action: "At the buzzer", detail: "only tiles the pulse has finished count.", helpOnly: true },
        { action: "The same tiles and sources", detail: "for everyone.", helpOnly: true },
        { action: "Fresh wire", detail: "is full at 120 fresh tiles on Normal (101 on Easy, 139 on Hard, 158 on Expert).", helpOnly: true },
        { action: "Levels:", detail: "Easy is slower, with longer countdowns, a fourth spark and more crosses; Hard and Expert are faster, with shorter countdowns, fewer crosses and used wire replaced sooner.", helpOnly: true },
      ],
      score: liveStdHelp("circuit"),
    },
    // The Divide (divideRev 2, Joulz, 22 Dec 2026; docs/arcade-standard/divide.md).
    divide: {
      goal: "Leave your land, loop back and claim the ground you enclose.",
      how: [
        { action: "Swipe anywhere", detail: "to steer your spark; your thumb can rest on the gold strip under the board." },
        { action: "Off your land", detail: "you lay a trail. A spark that touches it cuts it: you lose a life and the land it held." },
        { action: "Back on your land", detail: "the loop closes and the ground you cut off is yours, unless a spark is in it." },
        { action: "Claim the land target", detail: "and enclose the three gold beacons. Three lives, 60 seconds." },
        { action: "Go deep to chain:", detail: "a capture is deep when you get at least three cells clear of your land, corners included, and claim at least 5 % of the field. Close the next deep one within 6 s for ×2, then ×3." },
        { action: "A shallow capture", detail: "still wins its land and any beacon, but never counts for the chain or resets its clock. A cut ends the chain.", helpOnly: true },
        { action: "At the buzzer", detail: "an open trail earns nothing.", helpOnly: true },
        { action: "On a keyboard:", detail: "the arrows steer and Space stops you.", helpOnly: true },
        { action: "A tap", detail: "stops your spark on your own land; you can never turn straight back or cross your own trail.", helpOnly: true },
        { action: "The same field", detail: "for everyone: the sparks run on fixed routes and none aims at you.", helpOnly: true },
        { action: "Levels:", detail: "Easy has one slow spark and a 55 % target; Normal two sparks and 65 %; Hard three sparks that bounce off the walls and 72 %; Expert four faster sparks, 78 % and an edge patrol on your own ground for the last 15 s.", helpOnly: true },
      ],
      score: liveStdHelp("divide"),
    },
    alleyroll: {
      goal: "Roll nine balls up the lane into the turning ring of cups.",
      how: [
        { action: "Swipe up the lane", detail: "to roll: where you start sets the release, the speed is the power, a curve in the swipe puts spin on the ball." },
        { action: "The ring", detail: "of six cups turns on the board: a cup scores 60, the called cup in gold twice that." },
        { action: "Speed lanes", detail: "give the ball a fixed boost when it rolls over them lit." },
        { action: "Bank", detail: "off the top cushion to reach the corner pockets for 100; the tower scores 20 to 50, the ring around it 10." },
        { action: "Hot streak:", detail: "a ball scoring 30 or more straight after another that did.", helpOnly: true },
        { action: "Nine balls", detail: "or 60 seconds, whichever comes first.", helpOnly: true },
        { action: "The same ring, called cups and lanes", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy’s ring turns slowly with wider cups, both lanes always lit and an aim guide; Hard’s ring reverses (warned a second ahead), the lanes pulse and the cups narrow; Expert adds a second ring turning the other way, a brass pin in the lane and one dead cushion panel.", helpOnly: true },
      ],
      score: liveStdHelp("alleyroll"),
    },
    // Downhill (Sports, Dec 2026, downhillRev 1; docs/arcade-standard/downhill.md): lean, the pole push and the tuck.
    downhill: {
      goal: "Ski the slalom through every gate, as fast as you can.",
      how: [
        { action: "Drag left or right", detail: "to lean; let go to run straight. Leaning hard turns fast but costs speed." },
        { action: "Pass between", detail: "each gate's two poles. Clip a pole and you slow down." },
        { action: "Swipe down", detail: "as the rings meet round your boots to push off with your poles: on the beat for a full push. It works only on flat skis, not mid-carve." },
        { action: "Hold your finger still", detail: "to tuck: more speed, but wider turns. Slide to lean and the tuck ends." },
        { action: "Gold flags", detail: "off the line between gates are worth 3 each.", helpOnly: true },
        { action: "Tilt:", detail: "tap TILT to steer by tilting the phone instead.", helpOnly: true },
        { action: "Keys:", detail: "← → lean, ↑ or Space pushes, hold ↓ to tuck.", helpOnly: true },
        { action: "The same course", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy's gates are wider and closer to the line; Hard's and Expert's narrower, swinging further and faster.", helpOnly: true },
      ],
      score: liveStdHelp("downhill"),
    },
    // Slipstream (Sports, Dec 2026, slipstreamRev 1; docs/arcade-standard/slipstream.md): the wheel, the swoop, the cover
    // and the sprint, all gestures (Joe's signed gallery, #725 round 3).
    slipstream: {
      goal: "Three laps against five rivals: beat them all to the line.",
      how: [
        { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
        { action: "Hold anywhere below", detail: "to sprint; let go to stop. It drains your energy, three times slower in a slipstream." },
        { action: "Swipe left or right", detail: "to change lane. When a rival attacks, swipe to his side before the gold ring closes to ride on his wheel." },
        { action: "Swipe up in a bend", detail: "to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop." },
        { action: "Slingshots:", detail: "pass a rival straight out of his slipstream or a swoop.", helpOnly: true },
        { action: "Keys:", detail: "hold Space or ↑ to sprint; ← → change lane, W climbs, S dives.", helpOnly: true },
        { action: "The same rivals", detail: "for everyone: they never react to you.", helpOnly: true },
        { action: "Levels:", detail: "Easy's rivals are slower and your slipstream stronger; Hard's and Expert's attack more, kick from further out and leave a shorter window to cover.", helpOnly: true },
      ],
      score: liveStdHelp("slipstream"),
    },
    puckrush: {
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
      score: liveStdHelp("puckrush"),
    },
    vertigo: {
      goal: "Fly the Dart to the gate without going over the edge.",
      how: [
        { action: "Drag in the strip", detail: "to steer: the Dart follows your thumb." },
        { action: "Tap to hop", detail: "a gap, a sliding platform or a crumbling tile; gems arc over every gap." },
        { action: "Swipe up to boost:", detail: "ride an amber edge strip to fill a cell, then spend it for 1.6 s at ×1.5." },
        { action: "Turns push you wide:", detail: "steer in to hold the inside line, where the gems are.", helpOnly: true },
        { action: "Weak tiles glow amber", detail: "a beat ahead and drop under you: stay on the sound ones or hop.", helpOnly: true },
        { action: "Levels:", detail: "Easy is slow and wide with nothing moving; Normal adds weak tiles and a sliding platform; Hard narrower glass in turns; Expert fastest, tiles in turns and two platforms.", helpOnly: true },
        { action: "The same course", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("vertigo"),
    },
    // Gold Rush (Retro, Dec 2026, goldrushRev 1; docs/arcade-standard/goldrush.md): dig, the tools, the Exit / Deeper choice.
    goldrush: {
      goal: "Dig for gems through three depths, then climb out with them before the lamp dies.",
      how: [
        { action: "Hold the pad", detail: "to move; moving into dirt digs it. Swipe on the cave works too." },
        { action: "Gems", detail: "fill your pack. Take all but one on a depth and the chamber at the bottom opens." },
        { action: "Exit or Deeper:", detail: "at the open chamber, climb the ladder to bank the pack, or take the hatch down where gems are worth more." },
        { action: "Rocks", detail: "shake when you dig out from under them, then fall. Tap Prop before you step off to brace one." },
        { action: "TNT", detail: "clears the 3 × 3 where you move next, rocks and beetles too. One a depth.", helpOnly: true },
        { action: "Beetles", detail: "patrol their tunnels: a touch costs a life. Three lives.", helpOnly: true },
        { action: "Keys:", detail: "arrows or WASD (hold) move, P the prop, T the TNT, E Exit, R Deeper.", helpOnly: true },
        { action: "The same caves", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy's caves are short, with no beetles; Hard's and Expert's deeper, with more rocks and beetles and a quicker lamp.", helpOnly: true },
      ],
      score: liveStdHelp("goldrush"),
    },
    // Touchdown (Retro, Dec 2026, touchdownRev 1; docs/arcade-standard/touchdown.md): lean, thrust, land; the wind; the levels.
    touchdown: {
      goal: "Land the craft on pad after pad: slow, level and on the centre mark, on one tank a pad.",
      how: [
        { action: "Lean", detail: "with the left thumb: slide to lean, let go and the craft levels." },
        { action: "THRUST", detail: "with the right thumb: hold to burn along the craft's nose." },
        { action: "Land", detail: "slow and level with both feet on the pad. Too fast, too tilted or off the pad is a crash." },
        { action: "Wind", detail: "drifts you; a gust's front rolls in with a countdown. Lean into it early." },
        { action: "One tank a pad:", detail: "fuel left at each landing scores. A dry tank or a crash ends the run.", helpOnly: true },
        { action: "The gauges", detail: "turn green, amber or red against this level's limits: fall, drift, tilt and wind.", helpOnly: true },
        { action: "Keys:", detail: "← → or A D lean, Space, ↑ or W thrust (hold).", helpOnly: true },
        { action: "The same pads, wind and gusts", detail: "for everyone.", helpOnly: true },
        { action: "Levels:", detail: "Easy's 4 wide pads in still air; Hard's 6 small pads on a ledge in strong wind; Expert's raised deck slides on a rail between two spires.", helpOnly: true },
      ],
      score: liveStdHelp("touchdown"),
    },
    reactor: {
      goal: "Keep every system in its band and run each emergency sequence.",
      how: [
        { action: "Hold a key", detail: "to move a system: Rods raise power, Coolant cools the heat, Vent lets pressure out." },
        { action: "Each key nudges another:", detail: "Rods heat the core, Coolant and Vent take a little power (from Normal)." },
        { action: "Power in its band", detail: "makes electricity; out of it, nothing." },
        { action: "Peak Demand:", detail: "three 10-second bursts, each announced 5 seconds before; the last runs to the buzzer. Output doubles while power is in the gold stripe and every system is in range." },
        { action: "An alarm", detail: "pushes one gauge out: tap its steps in order before its time runs out. A wrong tap starts it again." },
        { action: "The turbine (Normal up):", detail: "hold Steam to follow the grid's demand; it takes pressure with it." },
        { action: "The reserve (Hard up):", detail: "Coolant drains it; hold Refill to top it up, which costs power." },
        { action: "The backup (Expert):", detail: "it trips twice, which halves Coolant and Refill; hold Start and let go in the green to restart it.", helpOnly: true },
        { action: "Heat at the top", detail: "melts the core and ends the run.", helpOnly: true },
        { action: "The same drift, alarms, demand and bursts", detail: "for everyone.", helpOnly: true },
      ],
      score: liveStdHelp("reactor"),
    },
    outpost: {
      goal: "Hold the outpost through every wave.",
      how: [
        { action: "Tap a socket,", detail: "then a tower in the tray: Bolt (quick, long range), Frost (slows what’s near) or Mortar (blasts packs, can’t reach flyers)." },
        { action: "Tap a glowing tower", detail: "to fire its special when its ring is full: Chain, Freeze or Barrage." },
        { action: "Hold a tower", detail: "from wave 2 to pick one of its two upgrade paths; it’s for good." },
        { action: "Bolt’s paths:", detail: "Arc jumps from its target to three more enemies close by, for packs. Lance goes straight through armour.", helpOnly: true },
        { action: "Frost’s paths:", detail: "Glacier slows more, and its Freeze holds more enemies for longer. Anything Shatter freezes takes double damage and its armour counts for nothing.", helpOnly: true },
        { action: "Mortar’s paths:", detail: "Cluster drops three smaller blasts along the road. Skyburst can hit flyers.", helpOnly: true },
        { action: "The Crossing:", detail: "two roads meet at a junction and run on to the core as one. Cover the junction, or wear enemies down on each road first.", helpOnly: true },
        { action: "The wave strip", detail: "shows the next three waves, so you can choose towers and paths for what’s coming.", helpOnly: true },
        { action: "Send early", detail: "calls the next wave now for 20 coins. It scores only if a good part of the last wave is still on the road (the button says so) and you then destroy every enemy in the wave you called. Four such waves score; you don’t have to call them all.", helpOnly: true },
        { action: "Hearts:", detail: "the core has four. Each enemy that reaches it costs one, and losing the fourth ends the run.", helpOnly: true },
        { action: "Levels:", detail: "Easy is six waves of grunts and runners, one road at a time; Normal eight on both roads, with armour; Hard ten, with flyers that cut across; Expert twelve, with shields and a branch that misses the junction.", helpOnly: true },
        { action: "The same sockets and waves", detail: "for everyone.", helpOnly: true },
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
      goal: "Sneak through three floors: grab each floor’s battery and reach its exit unseen.",
      how: [
        { action: "Tap a tile", detail: "to walk there; you go round walls and crates. Tap yourself to stop." },
        { action: "Keep out of the torch light.", detail: "A guard who sees you sends you back to the floor’s start." },
        { action: "Grab the battery,", detail: "then the exit opens. Three floors." },
        { action: "The view follows you;", detail: "arrows at the edge point to guards, the battery and the exit out of view.", helpOnly: true },
        { action: "Levels:", detail: "Easy has fewer, slower guards with short torches and 120 seconds; Normal 105 seconds; Hard more, quicker guards and 100 seconds; Expert the most guards, the longest, widest torches and 90 seconds.", helpOnly: true },
        { action: "Same floors, same guards,", detail: "for everyone.", helpOnly: true },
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
        { action: "Turn par", detail: "is shown at the top: careful play without seeing the stock has gone out in that many turns on this deal.", helpOnly: true },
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
      // rallyRev 16 (the Retro redesign, 18 Dec 2026; docs/arcade-standard/rally.md "rallyRev 16"): every return placed.
      goal: "Place every return.",
      how: [
        { action: "Drag the paddle.", detail: `A miss costs 1 of ${RALLY_V13_LIVES} lives.` },
        { action: "Place each return:", detail: `corner +${RALLY_V16_CORNER_PTS}, pad +${RALLY_V16_PAD_PTS}, else +${RALLY_V16_PLAIN_PTS}.` },
        { action: "Gold targets +5;", detail: "returns in a row = streak." },
        { action: "Drag to move the paddle", detail: "along the bottom.", helpOnly: true },
        { action: "Every hit", detail: "makes the paddle smaller and the ball faster.", helpOnly: true },
        { action: "Every return scores once,", detail: `where it first gets to at the far end: the striped corner pads (the outer edges of the far quarter of the court) ${RALLY_V16_CORNER_PTS}, a pink pad on the far wall ${RALLY_V16_PAD_PTS}, anywhere else on the far wall ${RALLY_V16_PLAIN_PTS}. The orange ball and the gold balls score the same.`, helpOnly: true },
        { action: "Two pink pads", detail: "sit on the far wall, one in each half. A return that hits one moves it to a new spot in its own half. The spots are the same for everyone in the room.", helpOnly: true },
        { action: `${RALLY_V10_BONUS_COUNT} gold targets a round:`, detail: `each appears at its own moment and spot in the upper court (the same for everyone in the room) and stays about ${RALLY_V11_BONUS_LIFE / 60} seconds, its ring counting down. A ball you have returned that touches it scores ${RALLY_V16_TARGET_PTS} more, but never your run's first return.`, helpOnly: true },
        { action: "A gold ball drops in", detail: "every ten seconds: one more ball to keep in play.", helpOnly: true },
        { action: "Aim with the paddle:", detail: "where the ball meets it sets the angle; swipe the paddle as you hit to spin the return: the ball sets off the way you swiped, then curves back round the other way (swipe left: it goes left, then bends right). The faster the swipe, the bigger the curve: bend it into a corner.", helpOnly: true },
        { action: "From 30 seconds a bumper", detail: "appears mid-court (it blinks a warning first). Balls bounce off it like a mirror, at the same speed.", helpOnly: true },
        { action: "For the last 15 seconds", detail: "a second bumper joins it (from 45 s, with the same blinking warning), always far enough away for a ball to pass between them.", helpOnly: true },
        { action: "Your streak", detail: `counts returns in a row, any ball; any ball you miss starts it again. Your best streak scores.`, helpOnly: true },
        { action: "Miss the orange ball", detail: `and you lose a life: it serves again from mid-court after a second and a half. Lose all ${RALLY_V13_LIVES} and the run is over: you keep what you have scored.`, helpOnly: true },
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every return's points count twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/rally.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy’s paddle is wider, with no bumpers and 4 lives; Hard’s is narrower, with both bumpers from the first serve and 2 lives; Expert’s is the narrowest, with both bumpers, 1 life and the fastest ball.", helpOnly: true },
      ],
      // rallyRev 12 (the arcade scoring standard, docs/arcade-standard/rally.md): gold-ball hits on a straight line, pads and gold targets fixed.
      // rallyRev 13 (the Retro overhaul, 15 Nov 2026): two lives and spin shots. rallyRev 16: placement points and the best streak.
      score: liveStdHelp("rally", `The last miss ends the run.`),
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
    // bubbleRev 16 (coral roots, Stage 1, 22 Dec 2026; docs/gameplay/games/bubble.md).
    bubble: {
      goal: "Cut coral roots to free treasure.",
      how: [
        { action: "Drag to aim;", detail: "drag further for a faster shot." },
        { action: "Pop a root bubble", detail: "and all it holds falls." },
        { action: "Tap the next bubble", detail: "to swap it in." },
        { action: "Three of a colour pop", detail: "when they touch. Bounce shots off the walls to reach round the reef.", helpOnly: true },
        { action: "Coral roots", detail: "on the ceiling hold the reef up. A bubble stays only while touching bubbles join it to a standing root; the rest falls at once. A cut root never grows back, and a shot that sticks where no root holds it falls away.", helpOnly: true },
        { action: "While you aim,", detail: "white rings show the bubbles your shot would pop and gold rings what would fall with them.", helpOnly: true },
        { action: `${BUB_V8_CHESTS} treasure chests`, detail: "sit in the reef. Nothing matches a chest: cut what holds it up so it falls.", helpOnly: true },
        { action: "Swap", detail: "as often as you like while no shot is in the air: tap the next bubble or the loaded one, or press X on a keyboard.", helpOnly: true },
        { action: "Let go to shoot.", detail: "A faster shot follows exactly the same path, only quicker.", helpOnly: true },
        { action: "The reef comes down", detail: "a row after a set number of shots. If it reaches the red line the run ends, and you keep the bubbles and chests you have cleared.", helpOnly: true },
        { action: "Ninety seconds", detail: "on the same reef and the same bubbles for everyone. Clear the reef to finish early; a shot in the air as time runs out still counts.", helpOnly: true },
        { action: "Levels:", detail: `Easy deals three colours, a root for each section, an aim line that shows two bounces and the reef coming down every ${BUB_V16_LEVELS.easy.every} shots; Normal five colours, every ${BUB_V16_LEVELS.normal.every} shots; Hard joins the sections, so one can hold up another, with an aim line to one bounce, every ${BUB_V16_LEVELS.hard.every} shots; Expert six colours (the orange seahorse is the sixth), a section with no root of its own and a short aim line, every ${BUB_V16_LEVELS.expert.every} shots. All the shot points take ${BUB_V16_LEVELS.easy.par} shots on Easy, ${BUB_V16_LEVELS.hard.par} on Hard and ${BUB_V16_LEVELS.expert.par} on Expert.`, helpOnly: true },
      ],
      // bubbleRev 11 (the arcade scoring standard): every part, its maximum and how it pays, 200 in all.
      score: liveStdHelp("bubble"),
    },
    beat: {
      goal: "Tap the notes in time.",
      how: [
        { action: "Tap a lane", detail: "as its note reaches the line." },
        { action: "Hold tails, swipe arrows,", detail: "tap twin dots twice." },
        { action: "Full meter? Tap it:", detail: "fever scores a bonus." },
        { action: "Gold notes and Perfect streaks", detail: "score a bonus; five lanes from 40 s.", helpOnly: true },
        { action: "Tail notes:", detail: "hold, let go at the end.", helpOnly: true },
        { action: "Arrow notes:", detail: "swipe that way on the line.", helpOnly: true },
        { action: "A 75-second song:", detail: "from 40 s, after a short break, the lanes become five (a pink fifth lane), easing in with a few seconds of single notes, and the last section is the busiest.", helpOnly: true },
        { action: "Fever:", detail: "Perfects (and Goods, half as much) fill the meter at the top; a miss empties it. When it flashes TAP FEVER!, tap it to start 8 seconds of fever. Each fever you start earns a fixed bonus.", helpOnly: true },
        { action: "Golden notes:", detail: "hit one dead on – on the very moment it meets the line – for a bonus.", helpOnly: true },
        { action: "Double taps:", detail: "two notes with white dots, close together in one lane. Tap both; both Perfect earns a bonus.", helpOnly: true },
        { action: "Perfect streak:", detail: "the longer your longest run of Perfects, the bigger the bonus (all of it for a run of 70 % of the song’s notes).", helpOnly: true },
        { action: "Closer is better", detail: "– perfect, good, or just OK.", helpOnly: true },
        { action: "A tap with no note", detail: "costs nothing.", helpOnly: true },
        // beatRev 14 (stage 12 O2, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every note you hit counts twice towards your accuracy. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        { action: "Notes with a tail are holds", detail: "– press as the head reaches the line, release as the tail reaches it. Both ends must be Perfect for Perfect, or within Good for Good; otherwise Miss.", helpOnly: true },
        { action: "Swipe notes (from 30 seconds)", detail: "show a left or right arrow. Flick your finger that way in the lane as the note reaches the line. A plain tap won’t hit them, and the wrong way is a miss.", helpOnly: true },
        { action: "Keep a combo going", detail: "to light up the lanes at 10, 25 and 50 – a miss resets it.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/beat.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has three lanes for the whole song, half the off-beats and chords, wider timing and slower notes; Hard five lanes from the first note, busier, tighter and faster; Expert six lanes from the first note, the busiest chart and the fastest notes.", helpOnly: true },
      ],
      score: liveStdHelp("beat"),
    },

    ricochet: {
      goal: "Climb the moonlit temple as high as you can in a minute.",
      how: [
        { action: "Tap", detail: "to leap to the other wall." },
        { action: "Tap again in the air", detail: "for one double jump: extra lift and a short hang, to clear a blade or reach a scroll." },
        { action: "Touch a sky lantern", detail: "in a leap to ride it up; tap the side of the screen to leap off towards that wall." },
        { action: "At the top:", detail: "your height and flow, then lantern rides out of 6 and scrolls out of 3." },
        { action: "Mid-ledges", detail: "hang in the shaft: cling to either side and hop back for quick climbs.", helpOnly: true },
        { action: "Flow:", detail: "leap again before you slide and dodge every hit; each 7 clean leaps in a row scores.", helpOnly: true },
        { action: "Clinging slides you down;", detail: "hold to climb vines. Release, then tap to leap. Jump off ice at once.", helpOnly: true },
        { action: "Katanas and shurikens", detail: "knock you down 3 m and stun you for a second. No game over; your hits are shown on the result.", helpOnly: true },
        { action: "Scrolls", detail: "are rare: three, at the top of double-jump lines.", helpOnly: true },
        { action: "Everyone in a room", detail: "climbs the same tower.", helpOnly: true },
        // ricoRev 6 (stage 12 O3, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every metre you climb counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/ricochet.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has half the blades, slower lanterns and a 2 m knock-down; Hard 1.3 times the blades, more ice and a 3.5 m knock-down; Expert 1.6 times the blades, faster shurikens, mostly ice and four faster lanterns.", helpOnly: true },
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
      goal: "Make the running total hit each target.",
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
          goal: "Shoot all 25 clays without hitting a bird.",
          how: [
            { action: "Tap a clay", detail: "to shoot exactly there." },
            { action: "Two shells:", detail: `swipe down on the gun to reload (${CLAY_RELOAD_TICKS / 60} s), from empty or with one left.` },
            { action: "Read the sign", detail: "beside the shells: how many clays come next, and from which sides. Keep two shells for a pair." },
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
      goal: "Bonk gophers whose hats match the banner.",
      how: [
        { action: "Tap a gopher", detail: "in the banner’s hat colour." },
        speedPreAgreedPinned()
          ? { action: "The rule flips", detail: "3–5 times: watch the banner." }
          : { action: "The colour changes", detail: "3–5 times: the next one is counted down above the banner." },
        { action: "Never tap", detail: "a hedgehog." },
        { action: "Gophers pop up briefly", detail: "– the window shrinks as the run goes on.", helpOnly: true },
        { action: "Hedgehogs cost 5;", detail: "a wrong-colour hat or an empty burrow costs 3.", helpOnly: true },
        // whackRev 6 (stage 12 O4, 4 Dec 2026): Overcharge, once a run.
        ...(speedPreAgreedPinned()
          ? [{ action: "Overcharge:", detail: "once a run, for 8 seconds, every right hit counts twice towards your hits. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true }]
          : [
              // whackRev 8 (the agreed gameplay, 22 Dec 2026).
              { action: "A gopher can stay up", detail: "as the colour changes. Your tap is judged by the banner at that moment, so wait for the change if its hat is next.", helpOnly: true },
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
      goal: "Five waves and two bosses in 90 s.",
      how: [
        { action: "Drag to move;", detail: "you fire on your own." },
        { action: "Shoot glowing carriers;", detail: "catch what they drop." },
        { action: "Hold, then lift:", detail: "a heavy blast." },
        { action: "Bosses:", detail: "hit the cannons and the open core.", helpOnly: true },
        { action: "The charged shot:", detail: `keep your finger down at least a second, then lift it: a heavy blast flies up through ${WAV_V14_HEAVY_HITS} ships, cracks ${WAV_V14_HEAVY_HITS} armour plates at once and does double damage to a boss's cannons and open core. Your ship keeps firing on its own all the while.`, helpOnly: true },
        { action: "Red bolts and divers cost a life:", detail: `you have 3. Each life but your last costs ${WAV_STD_LIFE_COST} points; losing the last just ends the run.`, helpOnly: true },
        { action: "The run lasts 90 seconds.", detail: "Each new wave flies in from the top 2 seconds after you clear one. Don’t let a formation reach your line.", helpOnly: true },
        { action: "From wave 3, ships peel off and dive at you,", detail: "then fly back to their place. Shoot them on the way; one that rams you costs a life.", helpOnly: true },
        { action: "Each wave fills six columns", detail: `with ${WAV_X_SHAPES} ships. Waves 3 and 4 come down more slowly.`, helpOnly: true },
        { action: "From wave 2, an armoured ship", detail: "flies with the fleet and takes 6–12 hits – every hit counts.", helpOnly: true },
        { action: "Power-ups:", detail: `in every wave ${WAV_R11_CARRIERS} ships carry one (they glow green or cyan), the same ships for everyone in a room; shoot one down and its power-up falls from where it was. Spread (green): ${WAV_X_SPREAD_VOLLEYS} volleys with two extra bolts angled out. Shield (cyan): absorbs the next hit (${WAV_X_SHIELD_TICKS / 60} s).`, helpOnly: true },
        { action: "A saucer flies over every 15 seconds:", detail: "shoot it down for points; it drops the purple laser (5 shots that pierce up to 3 enemies).", helpOnly: true },
        { action: "After wave 3 a gunship flies in; after wave 5, the boss.", detail: `The boss comes only once wave 5 is destroyed. Each has two cannons (${WAV_X_CANNON_HP} hits each; a destroyed one stops firing) and a core that opens for half of every ${WAV_X_CORE_PERIOD / 60} s: a hit on the open core counts ${WAV_X_CORE_DAMAGE}. The boss’s bar shows its ${WAV_BOSS_HP} hit points; destroying it ends the run – the sooner after it arrives, the more it scores.`, helpOnly: true },
        { action: "Weak points score:", detail: "each cannon you destroy and each boss whose open core you hit (once is enough) – six in a run.", helpOnly: true },
        // wavRev 17 (stage 12 O1, 3 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every ship, armour hit and wave you clear counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/wavefront.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy fires one bolt at a time, at most 4 in the air, with no divers and 4 lives; Hard fires pairs from the first wave and threes from wave 3, with divers from wave 2; Expert fires threes, then fours, with divers from the first wave and 2 lives.", helpOnly: true },
      ],
      // wavRev 12 (the arcade scoring standard, docs/arcade-standard/wavefront.md): the core and fixed parts, 200 in all.
      // wavRev 13 (Nov 2026, the scoring audit): the life that ends the run is free; lives take at most half the ships' points.
      // wavRev 16 (D5, 23 Nov 2026): the saucers full at 4 of the 5, the cannons and weak points at 5 of the 6 (Normal).
      score: listFromSpec(WAV_RETRO_STD, {
        core: "ships, armour hits, waves and boss damage count, with full credit for destroying the mothership",
        boss: "destroy the boss",
        speed: "destroy it within 20 s of its arrival for all of it, nothing after 40 s",
        saucers: `${30 / WAV_V16_SAUCERS_FULL} for each saucer shot down, and for every saucer still to come when you destroy the boss: ${WAV_V16_SAUCERS_FULL} of the ${WAV_X_SAUCERS} fill it`,
        weak: `${10 / WAV_V16_WEAK_FULL} for each cannon destroyed and each boss whose open core you hit: ${WAV_V16_WEAK_FULL} of the 6 fill it`,
      }, [`Each life lost costs ${WAV_STD_LIFE_COST}, but losing the last just ends the run`, "Lives never take more than half your ships, hits and waves points", "Power-ups score nothing"]),
    },
    // Iron Wall (id bastion; bastionRev 3, 3 Nov 2026; docs/arcade-standard/bastion.md): the tank-defence shooter.
    // bastionRev 4 (15 Nov 2026, the levels): the text describes Normal, the level rooms, rated play and the Daily deal.
    bastion: {
      goal: "Hold the wall against five waves of tanks as the battlefield turns to smoke.",
      how: [
        { action: "Drag anywhere to aim;", detail: "the crosshair floats above your thumb. Lift to fire." },
        { action: "Shells take a moment to land:", detail: "lead a moving tank.", helpOnly: true },
        { action: "Hit the glowing weak spot", detail: "for double damage, while it is open. Far tanks wear a badge: S Scout, M Medium, H Heavy." },
        { action: "Five shells.", detail: "Swipe down to reload early; tap while the needle is in the green for a fast reload." },
        { action: "Three drones drift across the sky:", detail: "lead one a little ahead to shoot it down for a bonus." },
        { action: "Scouts take 1 hit, Mediums 2 and Heavies 4;", detail: "the pips above each tank show what is left, and far off a tank wears its letter badge (S, M or H) above its pips.", helpOnly: true },
        { action: "The battlefield changes as you fight:", detail: "a clear evening for waves 1 and 2, a dusty desert for 3 and 4, then a storm of battle smoke for the last wave. The tanks and the road look the same throughout.", helpOnly: true },
        { action: "Weak spots open and close:", detail: "each glows orange for well over a second, then shuts briefly. A shell on a shut one is a plain hull hit.", helpOnly: true },
        { action: "The last two waves", detail: "are bigger and press harder, and every tank speeds up or slows down once on its way in.", helpOnly: true },
        { action: "A drone", detail: "drifts straight across in about seven seconds; a shell into the sky takes half a second to get there. Drones never hit the base.", helpOnly: true },
        { action: "Small, slow drags", detail: "move the crosshair less than your thumb, for fine aim.", helpOnly: true },
        { action: "Empty, the gun reloads by itself in 2 seconds.", detail: "A tap in the green finishes it in half the time; a tap outside jams it for half a second more. The first time you run dry, the panel reminds you once: swipe down to reload early.", helpOnly: true },
        { action: "A tank that reaches the wall hits the base.", detail: "Four hits and the run ends early (you keep your score).", helpOnly: true },
        { action: "On a computer:", detail: "the mouse aims, click fires, R reloads and Space is the fast-reload tap.", helpOnly: true },
        { action: "Everyone", detail: "faces the same tanks in the same waves, and the same drones.", helpOnly: true },
        // bastionRev 6 (stage 12 O3, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every hit point of armour you destroy counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/bastion.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy sends 4 tanks a wave down three lanes; Hard opens a fourth lane and sends 8; Expert sends 9 down four lanes, fast from the first wave, with a narrower reload zone and the smallest weak spots.", helpOnly: true },
      ],
      score: liveStdHelp("bastion", "Four hits on the base end the run."),
    },
    rooftop: {
      goal: "Survive the rooftops as long as you can.",
      how: [
        { action: "Swipe left or right", detail: "to change lane, up to jump, down to slide." },
        { action: "It keeps getting faster.", detail: "" },
      ],
      score: "The longer you last, the more you score – the full minute is {max}.",
    },
    flip: {
      goal: "Run through the cave and keep your flow streak.",
      how: [
        { action: "Tap to flip across.", detail: "Swipe left or right to run on that wall." },
        { action: "Find the clear wall", detail: "before each row of spikes or lava. Land just before the row for a perfect." },
        { action: "Move again straight after landing", detail: "for a double flip." },
        { action: "Flow:", detail: "each clear row builds your streak. A crash breaks it and costs clean time. Keep running until the minute ends.", helpOnly: true },
        { action: "Levels:", detail: "Rows come closer together as you move up. Each crash costs 5 seconds on Easy, 10 on Normal, 20 on Hard and 25 on Expert.", helpOnly: true },
      ],
      score: listFromSpec(FLIP_V13, {
        // Levels (15 Nov 2026): these are Normal's figures; the "Levels:" line above says what Easy, Hard and Expert change.
        core: `every half second you run counts, less ${FLIP_V13_CRASH_COST / 2} s for each crash; ${FLIP_V13_CORE_FULL / 2} s clean for all of it`,
        sweets: `${60 / FLIP_V13_SWEETS_FULL} for each perfect landing (${FLIP_V13_SWEETS_FULL} for all of it)`,
        doubles: "2.5 for each double flip",
        flow: `your longest run of clear rows (${FLIP_V11_STREAK_FULL} in a row for all of it)`,
      }),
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
    // inkRev 19 (flexible ink, Stage 1, 22 Dec 2026; docs/gameplay/games/inkbridge.md).
    inkbridge: {
      goal: "Roll the coin into the pot.",
      how: [
        { action: "Draw a line,", detail: "then tap RELEASE to drop." },
        { action: "A long line", detail: "bends and bounces the coin." },
        { action: "An anchor", detail: "holds ink stiff where it crosses." },
        { action: "Flexible ink:", detail: `ink is held at both ends of a line and wherever it crosses an anchor. Within ${INK_FLEX.rigid} px of a hold it is stiff and the coin rolls. Further away it gives, and springs the coin back harder; past ${INK_FLEX.full} px it springs all it can. Lines that run on from one another count as one long line.`, helpOnly: true },
        { action: "White dashes", detail: "under your ink show where it will bend, and how deep, before you release. No dashes, no bounce.", helpOnly: true },
        { action: "The birds", detail: "stop the coin. Draw round them, or bounce over them; you can’t draw through one.", helpOnly: true },
        { action: "The pot moves", detail: "between levels, and on some it never stands still: time the release so the coin drops in.", helpOnly: true },
        { action: "Live levels:", detail: "draw one short line, RELEASE, then keep drawing as the coin falls. Faded ink turns solid when you lift your finger; you can’t draw near the coin.", helpOnly: true },
        { action: "Ink par:", detail: "the top of the screen shows the ink this level has taken and its par (“Ink 18 · par 54”). Pot the coin using no more ink than the par for the level’s full ink points; a little over still pays some, twice the par nothing. Undo and Reset give the ink back.", helpOnly: true },
        { action: "A failed drop", detail: "clears your lines: try again until the clock runs out. A coin still falling as time runs out counts if it lands in the pot.", helpOnly: true },
        { action: "The clouds", detail: "are only scenery.", helpOnly: true },
        { action: "Levels:", detail: `Easy has a wide ${INK_FLEX_LEVELS.easy.potW} px pot that never moves, plenty of ink, no live levels and a first bridge marked out between two anchors; Normal a ${INK_FLEX_LEVELS.normal.potW} px pot that moves from level 5 and live levels 9–10; Hard a ${INK_FLEX_LEVELS.hard.potW} px pot, more birds, double bounces, less ink and live levels 8–10; Expert birds that sway, the least ink and live levels 7–10.`, helpOnly: true },
      ],
      score: listFromSpec(INK_V19_STD, Object.fromEntries(INK_V19_STD.parts.map((p) => [p.key, p.how ?? ""]))),
    },

    burst: {
      goal: "Split the atoms. Don’t get hit.",
      how: [
        { action: "Hold bottom left or right to move,", detail: "tap higher up to fire." },
        { action: `${BURST_V10_WAVES} waves:`, detail: "clear each fast for a bonus." },
        { action: "Golden atoms:", detail: `${BURST_V14_GOLD_FULL} pay ${BURST_V10_GOLDEN_MAX}, but they hurt too.` },
        { action: "An atom touching you (golden ones too)", detail: `costs a life (3 lives). Each life but your last costs ${BURST_V10_LIFE_COST} points; losing the last just ends the run.`, helpOnly: true },
        { action: "Hold either bottom corner to walk. Tap above the dashed line to fire.", detail: `A red × marks a beam that reaches the top without a hit. You get one free miss for each atom you pop (at least ${BURST_V11_FREE_MISSES}), then each costs ${BURST_V11_MISS_COST}.`, helpOnly: true },
        { action: "Big atoms split into smaller ones;", detail: "the smallest pop.", helpOnly: true },
        { action: `${BURST_V10_WAVES} waves, ${BURST_V10_ATOMS} atoms:`, detail: `counting every piece the splits make. Clear all ${BURST_V10_WAVES} waves and the run is complete.`, helpOnly: true },
        { action: "Wave-clear bonus:", detail: `each wave you clear earns up to ${BURST_V10_CLEAR_PER_WAVE}: the full ${BURST_V10_CLEAR_PER_WAVE} within its quick time (1 s plus 0.6 s for every atom it holds, splits included), then evenly less, down to 0 at three times that. ${BURST_V14_CLEAR_FULL} of those fill the whole ${BURST_V10_CLEAR_MAX}-point bonus.`, helpOnly: true },
        { action: `${BURST_V10_GOLDENS} golden atoms:`, detail: `one with each wave, a second or two after it appears, at its own spot (the same for everyone in the room). It bounces like the other atoms and fades after about 5 seconds. A shot that reaches one scores ${Math.floor(BURST_V10_GOLDEN_MAX / BURST_V14_GOLD_FULL)}, and ${BURST_V14_GOLD_FULL} fill the ${BURST_V10_GOLDEN_MAX}-point bonus. It hurts like any atom: touching it costs a life.`, helpOnly: true },
        { action: "Power-ups ride on atoms:", detail: "an atom showing a small icon drops that power-up when you split it (the same atoms for everyone). Walk under it to catch it. DOUBLE fires two beams a shot for 8 s; BURST fires three quick short shots a tap for 8 s; FREEZE stops every atom for 3 s. Frozen atoms still hurt if you walk into one. They score nothing themselves.", helpOnly: true },
        // burstRev 15 (stage 12 O1, 3 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every atom you pop counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/burst.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has 42 atoms, one small one first, drawn a quarter bigger, and 4 lives; Hard 103 atoms, two bouncing from the start; Expert 125 atoms, three at once from the start, and 2 lives.", helpOnly: true },
      ],
      // burstRev 10 (the arcade scoring standard, docs/arcade-standard/burst.md): the atoms on a straight line, wave clears, golden atoms, lives.
      // burstRev 11 (the scoring audit, Nov 2026): the last life free, wasted shots cost, never more than half the atom points.
      score: scoreList([
        { label: "Atoms", how: `every atom and split piece popped counts the same (${BURST_V10_ATOMS} in the ${BURST_V10_WAVES} waves)`, max: BURST_V10_CORE_MAX },
        { label: "Wave clears", how: `each wave cleared quickly earns up to ${BURST_V10_CLEAR_PER_WAVE}, and ${BURST_V14_CLEAR_FULL} of those fill it`, max: BURST_V10_CLEAR_MAX },
        { label: "Golden atoms", how: `${Math.floor(BURST_V10_GOLDEN_MAX / BURST_V14_GOLD_FULL)} for one golden atom, all of it for ${BURST_V14_GOLD_FULL}`, max: BURST_V10_GOLDEN_MAX },
      ], { penalties: [`Each life lost before your last costs ${BURST_V10_LIFE_COST}`, `Wasted shots beyond one for each atom popped (at least ${BURST_V11_FREE_MISSES} free) cost ${BURST_V11_MISS_COST} each`, "Lives and wasted shots never take more than half your atom points", "Power-ups score nothing"], total: 200 }),
    },
    orbit: {
      goal: "Fly planet to planet to the sun.",
      how: [
        { action: "Tap to let go;", detail: "any orbit catches you." },
        { action: "Grab stardust;", detail: "sling through moon halos." },
        { action: "Thread rock gaps;", detail: "let go on the first lap.", helpOnly: true },
        { action: "Fuel:", detail: "run dry and you’re back in 3 s." },
        { action: "Checkpoint:", detail: "hold it; a crash returns you there.", helpOnly: true },
        { action: "Black hole:", detail: "fly in, skip 5–6 planets.", helpOnly: true },
        { action: "Top left:", detail: "planets and your checkpoint, then stardust and slingshots.", helpOnly: true },
        { action: "You orbit automatically.", detail: "Tap to let go – you fly straight until an orbit catches you: any planet’s orbit you reach, even one you skip ahead to (the planets you pass count as reached).", helpOnly: true },
        { action: "Fuel (bottom right):", detail: `it drains only while you fly between orbits and fills up again the moment an orbit catches you. A jump at any planet in reach lands with fuel to spare; fly off into empty space and it runs out after about ${Math.round(ORBIT_FUEL_MAX / 6) / 10} s: you go back to your checkpoint, or else to the planet you left, ready again after ${ORBIT_GRACE_HOLD_TICKS / 60} s.`, helpOnly: true },
        { action: "Hold Set Checkpoint once while orbiting.", detail: "Your next crash returns you there at once. Without it, or after using it, a crash sends you back to the planet you left, ready again after a few seconds: the run never ends early. Orbits are belt-safe. On later planets, time arrival and departure through the opening in the outside asteroid ring – it turns once every 12 seconds.", helpOnly: true },
        { action: "Orbits change shape.", detail: "Ovals speed up near the planet. On a figure-eight, let go only on the outer loops – never at the crossing.", helpOnly: true },
        { action: "Black holes:", detail: "about every ten planets a small black hole sits beside one planet. Let go at just the right moment to fly into it and you come out beside a planet 5 or 6 further on and fly into its orbit over about a second; the planets you skip count as reached. A checkpoint you set before the jump still works.", helpOnly: true },
        { action: "Any black hole ahead counts:", detail: "touch one with any part of the rocket on any flight, even from the planet before, and it swallows you; one you have already passed fades out.", helpOnly: true },
        { action: "Stardust:", detail: `${ORBIT_XP_TRAILS} trails of gold motes lie on the best line between some planets. Fly through them to collect them.`, helpOnly: true },
        { action: "Slingshot moons:", detail: `fly through one of the ${ORBIT_XP_MOONS} small moons’ soft halos without touching the moon and it flings you on at one and a half times the speed. Touching the moon is a crash.`, helpOnly: true },
        { action: "Asteroid fields:", detail: `${ORBIT_XP_FIELDS} lines of rocks across some hops. Thread the gap in the middle of the line for a bonus; hitting a rock is a crash.`, helpOnly: true },
        { action: "Perfect orbits:", detail: "let go while the gold arc still shows – during your first lap round the planet – and land in the next orbit.", helpOnly: true },
        // orbitRev 18 (stage 12 O3, 4 Dec 2026): Overcharge, once a run.
        { action: "Overcharge:", detail: "once a run, for 8 seconds, every planet you reach counts twice. The edge glows gold as it starts and pulses three times as it ends.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/orbit.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has no asteroid belts, a bigger tank and automatic checkpoints; Hard a belt round every fourth planet, a smaller tank and one checkpoint; Expert a belt round every third planet from the first, the smallest tank and no checkpoint.", helpOnly: true },
      ],
      // orbitRev 13 (the arcade scoring standard) and 14 (the fuel meter): planets on a straight line to 130, then speed and the features, 200 in all.
      // orbitRev 17 (D5, 23 Nov 2026): the same parts, each feature full at its own line (ORBIT_V17_LINES, Normal's).
      // orbitRev 18 (Overcharge, stage 12 O3): orbitRev 17's parts and words under its own stamp.
      score: listFromSpec(ORBIT_STD_V18, {
        core: "every planet reached counts the same (one you jump past too), all of it at the sun",
        speed: `reach the sun with ${Math.round(ORBIT_V17_LINES.speedFullLeft / 60)} s left for all of it, falling to 0 at the buzzer`,
        dust: `every speck of stardust counts the same, all of it at ${ORBIT_V17_LINES.dustFull} specks`,
        slings: `every slingshot round a moon counts the same, all of it at ${ORBIT_V17_LINES.slingsFull}`,
        fields: "4 for each asteroid field crossed",
        perfect: `every perfect orbit counts the same, all of it at ${ORBIT_V17_LINES.perfectFull}`,
      }, ["Running out of fuel ends the run (or sends you back to your checkpoint)"]),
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
      goal: "Swing the jungle vines to the end.",
      how: [
        { action: "Hold to grab the nearest vine,", detail: "let go to fly." },
        { action: "Swinging vines:", detail: "time the grab as they swing." },
        { action: "Clean grabs in a row", detail: "build a streak." },
        { action: "Most of the course is swinging, vine to vine:", detail: "each grab is a choice. Hold grabs the nearest vine in reach; swing back and forth for more height, swipe up to shorten the rope.", helpOnly: true },
        { action: "Tree platforms:", detail: "kick off, land the next.", helpOnly: true },
        { action: "Squeezes:", detail: "fly the gap between the trunks and rocks, catch the far vine.", helpOnly: true },
        { action: "Swinging vines", detail: `sway back and forth along a short path, so time the grab as well as aim it. A swinging vine stops where you grab it. There are none in the first quarter of the course and more further on (${SWING_V17_SLIDER_TOTAL} in all).`, helpOnly: true },
        { action: "The clean-swing streak:", detail: `every new vine you grab within ${SWING_V17_STALL / 60} seconds of your last grab or landing adds one. A miss, or hanging about longer, starts it again. Every ${SWING_V17_STREAK_BLOCK} in a row pays ${SWING_V17_STREAK_EACH}, up to ${SWING_V17_STREAK_MAX}.`, helpOnly: true },
        { action: `${SWING_V16_RUNS.length} short platform runs`, detail: `are a start platform, one or two vines and a landing platform at a time, ${SWING_V16_SQUEEZES} of them with a squeeze (roof and floor close to a gap).`, helpOnly: true },
        { action: "Miss (into the river, or a squeeze’s trunk or rock)", detail: "and you are back hanging from the last vine you held (on a platform run, back on its start platform). The clock keeps running; gates lit since then are put back.", helpOnly: true },
        { action: "The course is 51 stretches:", detail: "the counter at the top left shows the one you’re on (“Stretch 23 / 51”), and the result says how many you cleared.", helpOnly: true },
        { action: "Par times:", detail: "each stretch has one. Finish it under par for points: the further under, the more.", helpOnly: true },
        { action: "The jungle gets deeper and darker", detail: "the further you swing. The vines, platforms and gates stay just as easy to see.", helpOnly: true },
        { action: "Speed gates", detail: `(${SWING_V17_GATES}) sit on the line between two vines, all in the first two thirds of the course: a well-timed, fast release flies through and lights them.`, helpOnly: true },
        { action: "Over the last quarter a pterodactyl swoops in behind you.", detail: "If it catches you, it is a miss. A marker at the left edge shows how far back it is.", helpOnly: true },
        { action: `The run lasts ${SWING_V16_RUN_TICKS / 60} seconds.`, detail: "Only the fastest reach the end of the course.", helpOnly: true },
        { action: "Everyone", detail: "gets the same course, vines, swinging vines, gates and par times.", helpOnly: true },
        // Levels (D5, 23 Nov 2026; docs/arcade-standard/swing.md "Levels (D5, 23 Nov 2026)"): what each level changes.
        { action: "Levels:", detail: "Easy has no pterodactyl and a gentler course; on Hard and Expert the pterodactyl chases you from the first vine, faster on Expert, and every stretch’s time counts, so the whole course has to be quick. Expert also has a shorter reach and seven platform runs.", helpOnly: true },
      ],
      score: scoreList([
        { label: "Course", how: `every stretch cleared counts by its length, all of it at ${Math.round(SWING_V17_FULL / 10)} % of the way`, max: SWING_V17_CORE },
        { label: "Pars", how: `clear stretches under their par time (the further under, the more)`, max: SWING_V17_PAR_POINTS },
        { label: "Gates", how: `${SWING_V17_GATE_POINTS} for each gate`, max: SWING_V17_GATE_POINTS * SWING_V17_GATES },
        { label: "Clean-swing streak", how: `${SWING_V17_STREAK_EACH} for every ${SWING_V17_STREAK_BLOCK} clean swings in a row`, max: SWING_V17_STREAK_MAX },
      ], { total: SWING_V17_MAX }),
    },
    // tiltRev 15 (22 Dec 2026, pressure plates): the lean, the plates, mazes and par times. A check pinned to tiltRev 12
    // (tiltPreThree) reads its text below.
    tilt: tiltThreeDealt() ? {
      goal: "Roll each marble into its own cup.",
      how: [
        { action: "Drag the pad", detail: "to lean the table." },
        { action: "Keys open gates;", detail: `${TILT_T_MAZES} mazes in 90 seconds.` },
        { action: "Two marbles", detail: "roll at once, each to its cup." },
        { action: "Leaning:", detail: "the further you drag from the pad’s centre, the harder the marbles pull. Let go to level the table. On a computer, hold the arrows or WASD, two at once for a diagonal; short taps lean gently.", helpOnly: true },
        { action: "Keys and gates:", detail: "a gate stays shut until either marble rolls over its key. A gate and its key share a colour.", helpOnly: true },
        { action: "Pressure plates", detail: "(Hard and Expert) are shallow dishes. Rest one marble in the dish and its gate opens; lean gently and it stays put while you guide the other marble. Lean hard and it rolls out, and the gate shuts unless a marble is in the gateway. Once a marble is right through, the gate is locked open for that maze.", helpOnly: true },
        { action: "Black holes:", detail: "a marble that falls in goes back to its start. The clock keeps running.", helpOnly: true },
        { action: "Ice:", detail: "on the faintly frosted cells the marble keeps its speed and slides further, so ease off before a turn or a hole.", helpOnly: true },
        { action: "Cups:", detail: "the blue marble goes in the blue cup, the amber marble in the amber cup. The maze is done when every marble is home. The marbles roll through each other.", helpOnly: true },
        { action: "Par:", detail: "every maze has a par time, the same for everyone. The seconds left to it show top right; get every marble home before it runs out.", helpOnly: true },
        { action: "Levels:", detail: "Easy is three mazes with one marble and keys, no holes or ice; Normal three mazes with ice and holes, the amber marble joining on maze 3; Hard four tighter mazes, two with a pressure plate; Expert four bigger mazes with two marbles, a key gate and a plate gate in each, ice and more holes.", helpOnly: true },
      ],
      score: listFromSpec(TILT_V15_STD, Object.fromEntries(TILT_V15_STD.parts.map((p) => [p.key, p.how ?? ""]))),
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
      goal: "Draw one path from 1 to 36 through every square.",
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
        { action: "Hit zero exactly", detail: "within the darts shown as dots, ending on a double or the inner bull." },
        { action: "The finishing wedge closes:", detail: "it scores nothing for the rest of the round, so plan ahead for the later targets." },
        { action: "Stuck?", detail: "Reset round reopens the board at the first target. Your time and darts still count." },
        { action: "Outer bull = 25,", detail: "inner bull = 50 (a double). Finishing on it closes the bull.", helpOnly: true },
        { action: "Slide to adjust.", detail: "Release outside the board to cancel.", helpOnly: true },
        { action: "Undo dart", detail: "takes back a dart at this target, and it no longer counts. A target checked out is final.", helpOnly: true },
        { action: "Bust:", detail: "below zero, zero without a double, or 1 left. That target starts again; the darts still count.", helpOnly: true },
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
    codebreaker: dealsAgreed("codebreaker") ? codebreakerAgreedInstructions() : codebreakerInstructions(),
    // Blueprint (Dec 2026, blueprintRev 1): blueprintText.ts.
    blueprint: blueprintInstructions(),
    // Untangle (Dec 2026, untangleRev 1): untangleText.ts.
    untangle: untangleInstructions(),
    kakuro: {
      goal: "Fill the white squares so every run adds to its clue.",
      how: [
        { action: "Tap a square", detail: "then a number from 1 to 9." },
        { action: "Each run", detail: "adds to the clue before it; no digit twice in a run." },
        ...(numberDec22Dealt() ? [{ action: "Ringed digits", detail: "have an exact supply. Use every copy; a crossed-out digit isn’t in the grid." }] : []),
        { action: "Use Notes", detail: "to try digits without entering them." },
        ...(numberDec22Dealt() ? [{ action: "A used-up digit", detail: "turns grey. Tap its key to see where yours went; Clear gives the copy back.", helpOnly: true }] : []),
        { action: "After a digit,", detail: "the next empty square in its run is chosen for you.", helpOnly: true },
        { action: "A broken run", detail: "shows its clue in red with a thin red outline.", helpOnly: true },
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
      goal: "True colour on the card? Grab it. If not, grab the odd one out.",
      how: [
        { action: "True colour on the card?", detail: "Grab that object." },
        { action: "None?", detail: "Grab the object whose shape and colour are both missing from the card: there is always exactly one." },
        { action: "A wrong grab", detail: `loses the card and locks you out for ${TC_LOCK_MS / 1000} s, then the next card comes.`, helpOnly: true },
        { action: "A card that runs out", detail: "is lost too. After a lost card, the right object is marked.", helpOnly: true },
        { action: "Pattern badges:", detail: "each colour has its own pattern, on the table and on the card.", helpOnly: true },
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
          { label: "Speed", how: `${TC_REACTION_PER_CARD} a card for a grab by the level's quick time (Normal ${TRUE_COLOURS_LEVEL_RULES.normal.fullByMs / 1000} s), falling to none at the card's end`, max: TC_REACTION_MAX },
          { label: "Accuracy", how: `${TC_AGREED_MISS_COST} less for each wrong grab or card that ran out`, max: TC_AGREED_ACCURACY_MAX },
        ],
        {
          penalties: [`Not finished: right cards less wrong grabs, against the ${TC_AGREED_GOAL}, up to ${STANDARD_UNFINISHED_CAP}`],
          total: "{max}" as unknown as number,
        },
      ),
    },
    numline: {
      goal: "Place each number on the line.",
      how: [
        { action: "Drag the marker,", detail: "then tap Place." },
        { action: "After five marks,", detail: "see how close you were." },
        { action: "Estimate:", detail: "no calculator needed." },
        numberDec22Dealt()
          ? { action: "The dashes", detail: "split the line evenly; the longer one is halfway." }
          : { action: "Bullseyes:", detail: "land within 1.5% of the line for a bonus." },
        { action: "The gold line", detail: "shows where the mark will land.", helpOnly: true },
        { action: "Past an end,", detail: "the marker stops at that end.", helpOnly: true },
        { action: "Placed numbers are locked.", detail: "Five numbers on each of three lines.", helpOnly: true },
        { action: "Numbers include", detail: "fractions, percentages, powers and roots.", helpOnly: true },
        numberDec22Dealt()
          ? { action: "Levels:", detail: "Easy numbers the dash at every tenth; Normal has the same dashes without numbers; Hard has three dashes, harder fractions and a line from −100 to 100; Expert has one dash halfway, a line to 10,000 and 75 s.", helpOnly: true }
          : { action: "Levels:", detail: "Easy marks and numbers every tenth of 0 to 10, 0 to 100 and 0 to 1; Hard has harder fractions, −100 to 100 and 0 to 1,000; Expert opens on 0 to 10,000, then Hard’s fractions and negatives, in 75 s.", helpOnly: true },
      ],
      score: standardNumberHelp("numline"),
    },
    numpyramid: numberDec22Dealt() ? {
      goal: "Each brick is the sum of the two below it, in two linked pyramids.",
      how: [
        { action: "Drag a stone", detail: "from its tray into an empty brick. Tap the smaller pyramid to enlarge it." },
        { action: "A linked brick", detail: "is one stone in both pyramids. What one pyramid tells you about it settles the other." },
        { action: "Press Check", detail: "when every brick is filled. Changing stones is free until then." },
        { action: "The letter on a linked brick", detail: "is the tray its stone comes from. Clearing it in either pyramid puts it back once.", helpOnly: true },
        { action: "Double-tap a placed stone", detail: "to put it back; drag it onto another brick to swap.", helpOnly: true },
        { action: "A failed Check", detail: "marks the sums that don't add up in red. Not every stone in a tray is used.", helpOnly: true },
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
    wordsearch: wordPlayDealt("wordsearch") ? LOOKOUT_PLAY_INSTRUCTIONS : {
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
    // Snap (Speed, snapRev 2, 22 Dec 2026): Easy, Normal, Hard and Expert (speedLevels.ts rewrites the lines a level changes).
    snap: {
      goal: "Tap when the new card matches the one before.",
      how: [
        { action: "First match the number,", detail: "then the colour, then two cards that add up to ten." },
        { action: "Cards come faster and faster.", detail: "A new rule gets a short pause first." },
        { action: "Only tap a match:", detail: "after a change, pairs that fit the old rule turn up to catch you out." },
        { action: "One tap a card counts.", detail: "Holding a key or tapping the same card again does nothing.", helpOnly: true },
        { action: "The bar over the cards", detail: "shows the run: gold for a match you caught, red for one you missed.", helpOnly: true },
      ],
      score: snapScoreHelp("{max}" as unknown as number),
    },
    // Trio (Pattern, trioRev 1, Dec 2026): Easy, Normal, Hard and Expert.
    trio: {
      goal: "Find trios: three cards where each feature is all the same or all different.",
      how: [
        { action: "Each card has a shape, a colour, a fill and a count", detail: "(one, two or three marks; Easy always shows one)." },
        { action: "Pick three cards.", detail: "For a trio, each feature must be the same on all three, or different on all three." },
        prePatternDec22Pinned()
          ? { action: "A wrong pick locks the table", detail: "for 3 s." }
          : { action: "A wrong pick locks the table", detail: "for a second and shows a feature that doesn’t fit. It costs no points." },
        { action: "A found trio is replaced", detail: "with new cards. Keep going after the goal for extra points." },
        { action: "Hard asks for more trios;", detail: "Expert puts only nine cards on the table.", helpOnly: true },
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
  const templates = withLogicDec22Help(instructionTemplates());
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
  tilegrid: { how: "Tap a tile, then a cell." },
  wordslide: { how: "Swipe a row or column." },
  equation: { how: "Signs go in circles, numbers in squares." },
  reaction: { how: "Ignore amber and the word GOLD." },
  sprint: { goal: "Run 100 m over the hurdles, fast.", how: "Tap left, right; swipe up to jump." },
  numhunt: { how: "Find the smallest left and tap it." },
  countup: { how: "A shape, a colour, or both." },
  iceslide: { how: "Swipe or tap arrows to slide." },
  pipes: { how: "Tap to turn. Hold to reverse." },
  flow: { how: "Drag between dots. Follow arrows." },
  blockparty: { how: "Tap to turn. Double-tap to flip." },
  tower: { how: "Tap a post to lift its ring." },
  tubes: { how: "Tap a flask to pour." },
  bomb: { how: "Read every clue, then cut in order." },
  gravity: { goal: "Tilt every ball into its own hole.", how: "Swipe or use the arrows." },
  chain: { how: "Match shape and colour before the ring empties." },
  clayshoot: { how: "Swipe down to reload." },
  landing: { goal: "Land every plane on its own runway.", how: "Drag a plane to the runway of its colour." },
  nonogram: { how: "Tap or drag to fill squares." },
  skyline: { how: "Tap to drop the block." },
  pinball: { goal: "Keep the ball in play and score.", how: "Hold left or right to flip." },
  reactor: { goal: "Keep every system in its band.", how: "Hold a key to move a system." },
  minesweeper: { how: "Tap to reveal; numbers count mines." },
  homerun: { goal: "Score runs before three outs.", how: dealPinned("homerunPreV7") ? "Pick Contact or Power, then swing." : "Swipe the pad to swing into a gap." },
  freekick: { goal: "Score ten free kicks past the keeper.", how: dealPinned("freekickPreV8") ? "Draw the shot from the ball." : "Draw the shot from the ball, or pass and strike." },
  racing: { goal: "Drive two laps fast and clean.", how: "Go when the lights go out." },
  downhill: { goal: "Ski through every gate, fast.", how: "Drag to lean; swipe down to push, hold still to tuck." },
  slipstream: { goal: "Beat five rivals over three laps.", how: "Ride in a wheel; hold below to sprint, swipe to move." },
  goldrush: { goal: "Dig out gems and climb out with them.", how: "Hold the pad to dig; Prop and TNT are your tools." },
  freecell: { goal: "Get all 40 cards home in two minutes.", how: "Tap a card to move it." },
  tripeaks: { how: "Tap a card one higher or lower than the discard." },
  fivehands: dealPinned("fivehandsPreDraft") ? { goal: "Build five poker hands, then pick a column.", how: "Tap a row to place your card." } : { goal: "Draft five poker hands, then pick a column.", how: "Take a card, then tap an empty square." },
  pyramid: { goal: "Clear the pyramid in pairs of 13.", how: "Tap two uncovered cards that add to 13." },
  minigolf: { goal: "Hole all five in few strokes.", how: "Pull back from the ball, then let go." },
  pool: { goal: "Pot your seven, then the black.", how: "Drag to aim; pull back the cue to shoot." },
  curling: { goal: "Beat the red stones to the button.", how: "Set the power, Throw, then tap fast to sweep." },
  blockfall: { goal: "Clear as many lines as you can.", how: "Drag to move, tap to turn." },
  touchdown: { goal: "Land slow, level and central, pad after pad.", how: "Lean with the left thumb; hold THRUST with the right." },
  outpost: { goal: "Hold the outpost through every wave.", how: "Tap a socket, then a tower; tap a glowing one for its special." },
  cross: { goal: "Dock five times before time runs out.", how: "Swipe up to go forward." },
  ricochet: { goal: "Climb the temple as high as you can.", how: "Tap to leap to the other wall." },
  shikaku: { how: "Drag corner to corner." },
  lightup: { how: "A bulb lights its row and column." },
  wavefront: { how: "Drag to move; firing is automatic." },
  bastion: { goal: "Hold the wall against five waves of tanks.", how: "Drag to aim; lift to fire." },
  nightshift: { goal: "Sneak through three floors unseen.", how: "Tap a tile to walk there; keep out of the torch light." },
  flip: { goal: "Run through the cave.", how: "Tap to flip across. Swipe to either side." },
  swing: { how: "Hold to grab, let go to fly." },
  // Ball Tracker btRev 11 (the Logic puzzle, comebacks build 2): the arcade run's short lines went with it.
  balltrack: { how: "Tap paddles, then press Go." },
  wordsearch: { goal: "Find the hidden words in the category." },
  strikeout: { goal: "Work out five long words before your strikes run out.", how: "Tap a word, then a letter." },
  tendrop: { how: "Tap falling tiles to change the total." },
  numpyramid: { goal: "Each cell is the sum of the two below.", how: "Drag a tile into a cell." },
  trail: { goal: "One path from 1 to 36 through every square.", how: "Tap next to the path’s end." },
  fences: { how: "Tap an edge to draw a line." },
  queens: { goal: "One crown in every row, column and region.", how: "Tap twice for a crown; crowns never touch." },
  commonground: { goal: "Tap the one picture on both cards.", how: "A wrong tap locks the cards." },
  fillomino: { goal: "A region of N squares holds the number N.", how: "Pick a number, then tap squares." },
  bridges: { goal: "Give every island its number of bridges.", how: "Drag towards an island to build a bridge." },
  kakuro: { goal: "Make every run add up to its clue.", how: "Tap a square, then a number." },
  cups: { goal: "Follow the charge under the cups.", how: "Tap the cup it is under when they stop." },
  snap: { how: "Number, then colour, then two that make ten." },
  trio: { how: "Each feature all the same, or all different." },
  wordthief: { how: "Tap letters, then Enter. Tap a word to grow it." },
  roundtrip: { goal: "One loop through every town, as short as you can.", how: "Drag from Start; the pen rides above your thumb." },
  truecolours: { goal: "Grab the object in its true colour, else the odd one out.", how: "Tap the object; a wrong grab loses the card." },
  codebreaker: { goal: "Crack the hidden colour code.", how: "Fill a row from the tray, then Check." },
  blueprint: { goal: "Stack cubes to cast every shadow.", how: "Tap a column to add a cube, then Check." },
  untangle: { goal: "Drag the beads until no threads cross.", how: "Drag a bead; its threads follow." },
  // 19 Dec 2026 (new-games batch): the two longest intro texts, which took the demo box under its 47 % of the screen
  // (moments-intro-check); the full goal and every how line stay in the "?" help and on the game's page.
  alleyroll: { goal: "Roll nine balls up the lane into the cups.", how: "Swipe up; a curve adds spin." },
  circuit: { goal: "Keep the pulse in fresh wire for 75 seconds.", how: "Tap a tile to turn it." },
};
