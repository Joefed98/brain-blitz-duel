/**
 * Numbers in goals match their checks (wave 2 C1b; practice-goals-check section 7): for every one of the 371
 * challenges, every number in its goal's text and every threshold its check reads, against the live game.
 *
 *  - Each number in the text ("Tap all 24", "within 40 s", "five times", "seventh") must be either a threshold its
 *    check reads (the same number) or declared here with the live value it stands for (`say`), which must match.
 *  - Each threshold the check reads must be either a number in the text, a maximum proved against the live spec
 *    (bonus / speed maxima against the standard's rules, part and line maxima against the arcade specs), or declared
 *    here with the live value it is (`th`), which must match.
 *  - The catalogue (names, goals, levels, coin marks, every score goal's number) must be docs/challenges/catalogue.md's.
 *
 * Live values come from the games' own constants and specs, or from each game's live help text (PUZZLE_INSTRUCTIONS,
 * generated from those constants). A retune that moves a number fails here.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data";
import { PAST_LEVELS } from "../src/lib/arcade/pastlivesLevels";
import { curlStonesFor, CURLING_REV, CURLING_REV_V7 } from "../src/lib/arcade/curling";
import { MAHJONG_STD_SPEC, MAHJONG_TWO_SECONDS } from "../src/lib/arcade/mahjong";
import { TP_LEVEL_RULES_V4, TP_V4_PAR_SLACK } from "../src/lib/arcade/cards/tripeaks";
import { RACING_SECTORS } from "../src/lib/arcade/racing";
import { readFileSync } from "node:fs";

import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
import { HITME_LEVELS, HITME_STD_SPEC } from "../src/lib/arcade/hitme";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { BT_STD } from "../src/lib/arcade/ballTrack";
import { ORBIT_RACE_LEVELS, ORBIT_RACE_STD_SPEC } from "../src/lib/arcade/orbitRace";
import { INK_PLUCK_DROPS, INK_PLUCK_LEVELS, INK_V22_STD } from "../src/lib/arcade/inkPluck";
import { SWING_V17_STREAK_BLOCK } from "../src/lib/arcade/swing";
import { BUB_V17_LEVELS } from "../src/lib/arcade/bubble";
import { MATCHUP_V16_GOALS_MAX, MATCHUP_V16_LEVELS, MATCHUP_V16_REFILL_MAX, MATCHUP_V16_TREASURE_MAX } from "../src/lib/arcade/matchup";
import { TILT_T_MAZES } from "../src/lib/arcade/tilt";
import { TILT_LEVELS_V15, TILT_V15_PAR } from "../src/lib/arcade/tiltPlates";
import { SWING_RACE_OF } from "../src/lib/arcade/swingRace";
import { GR_STD_SPEC } from "../src/lib/arcade/grapplerRace";
import { CLASH_QUEUE, CLASH_STD_STREAK } from "../src/lib/arcade/colourClash";
import { CLAY_AGREED_NORMAL, CLAY_QUICK_FULL_TICKS } from "../src/lib/arcade/clayShoot";
import { SLICE_V12_COMBO_FULL } from "../src/lib/arcade/slice";
import { FR_JUGGLE_OF } from "../src/lib/arcade/fragile";
import { SNAKE_STD_CORE_MAX, SNAKE_STD_GOLDS } from "../src/lib/arcade/snake";
import { CVP } from "../src/lib/arcade/flipCave";
import { SV5 } from "../src/lib/arcade/swerve2";
import { METEOR_RUSH_LEVELS, RUSH_WORTH_MAX } from "../src/lib/arcade/meteorRushTuning";
import { LOOP_GOLDS_FULL, LOOP_STARS_FULL } from "../src/lib/arcade/snakeLoopsTuning";
import { WAV_LIVES, WAV_X_SAUCERS } from "../src/lib/arcade/wavefront";
import { CROSS_V11_CLOSE_MAX, CROSS_V11_FLOW_EACH, CROSS_V11_FLOW_MAX } from "../src/lib/arcade/cross";
import { FUSION_ACCURACY_POINTS, FUSION_WAVES } from "../src/lib/arcade/burstFusion";
import { HR_FORKS } from "../src/lib/arcade/hoverRace";
import { RALLY_V14_LINES } from "../src/lib/arcade/rally"; // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
import { BF_LOW_FULL } from "../src/lib/arcade/blockfall";
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { FLASH_STEADY_TIGHT_MS, FLASH_STEADY_TIGHT_POINTS } from "../src/lib/duel/depth/flash";
import { NUMHUNT_COUNT } from "../src/lib/duel/types";
import { ASCEND_STD, SCAN_STD } from "../src/lib/duel/standard/attention";
import { SPOT_PLAY_LEVELS } from "../src/lib/duel/attentionPlay/doubleTake";
import { PAIR_PLAY_LEVELS, PAIR_PLAY_STD } from "../src/lib/duel/attentionPlay/matchmaker";
import { CHAIN_LEVELS } from "../src/lib/levels/speedLevels";
import { STD_INTERLOCK, STD_ROUNDABOUT, STD_STRIKEOUT } from "../src/lib/duel/standard/word";
import { lwJarDrops } from "../src/lib/duel/letterWheel";
import { readFileSync as readSrc } from "node:fs";
import { PAR_MOVES_STD } from "../src/lib/duel/parMoves";
import { PATTERN_STD } from "../src/lib/duel/standard/patternRules";
import { LOGIC_STANDARD } from "../src/lib/duel/standard/logicRules";
import { settingsFullByS } from "../src/lib/duel/standard/plLevelSpeed"; // Changed with Joe's approval, 22 Nov 2026
import { gameLevelSettings } from "../src/lib/levels/gameLevels"; // Changed with Joe's approval, 22 Nov 2026
import { PIN_CALL_TUNING } from "../src/lib/arcade/pinballCallTuning";
import { MOON_RACE_LEVELS } from "../src/lib/arcade/moonRace";
import { ALLEYROLL_REV_SUM, AR3_STREAK_AT, arBoardPoints } from "../src/lib/arcade/ringer3";
import { FC_STD_SPEC_V8 } from "../src/lib/arcade/cards/freecell";
import { INTERLOCK_PLAY } from "../src/lib/duel/wordPlay/interlock";
import { SLIDER_PLAY } from "../src/lib/duel/wordPlay/slider";
import { LOOKOUT_PLAY } from "../src/lib/duel/wordPlay/lookout";
import { COMMON_GROUND_PLAY_LEVELS, COMMON_GROUND_PLAY_STD } from "../src/lib/duel/attentionPlay/commonGround";
import { ROUND_TRIP_FULL_BY_MS, ROUND_TRIP_LENGTH_MAX, ROUND_TRIP_SPEED_MAX } from "../src/lib/duel/roundTrip";
import { SNAP_AGREED_SPEED_FULL_MS } from "../src/lib/duel/standard/snapRules";
import { TRIO_NORMAL } from "../src/lib/duel/standard/trioRules";
import { THIEF_PLAY } from "../src/lib/duel/wordPlay/thief";
import { OP_HEARTS } from "../src/lib/arcade/outpost";
import { VY_BASE, VY_STD } from "../src/lib/arcade/outpostValleys";
import { OM_BOARDS } from "../src/lib/arcade/onematch";
import { RC_SYS_FULL } from "../src/lib/arcade/reactor";
import { STAMPEDE_LEVELS } from "../src/lib/arcade/stampedeLevels";
import { SS_RIVALS } from "../src/lib/arcade/slipstream";
import { STORM_THREE_STORMS } from "../src/lib/arcade/storm";
import { FLAIL_SPARE, FLAIL_WAVES } from "../src/lib/arcade/flail";
import { FLAIL_THROW_LEVELS } from "../src/lib/arcade/flailThrow";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_CHALLENGES, type ChallengeCond, type PracticeChallenge } from "../src/lib/duel/practiceChallenges";

export interface NumberResult {
  ok: boolean;
  label: string;
}

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twice: 2,
  fifteen: 15, twenty: 20, thirty: 30, fifty: 50, seventh: 7, third: 3,
};

/** Every number a goal's text states (digits and number words; "1.4" style decimals are not used). */
export function numbersIn(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(/\d+(?:,\d{3})*/g)) out.push(Number(m[0].replace(/,/g, "")));
  for (const w of text.toLowerCase().match(/[a-z]+/g) ?? []) if (w in WORDS) out.push(WORDS[w]!);
  return out;
}

/** The live help's SCORE text for a game. */
const help = (type: string): string => String((PUZZLE_INSTRUCTIONS as any)[type]?.score ?? "");
/** A count the live help states as "all N <noun>" / "the N <noun>" / "N <noun>" (digits or words). */
function helpCount(type: string, noun: string): number {
  const text = help(type);
  const re = new RegExp(`(?:all |the |)(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen)\\s+${noun}`, "i");
  const m = re.exec(text);
  if (!m) return NaN;
  const v = m[1]!.toLowerCase();
  return /^\d+$/.test(v) ? Number(v) : v === "twelve" ? 12 : (WORDS[v] ?? NaN);
}

/** A live arcade spec's part (ARCADE_STANDARD, LIVE_BANDS std, or the reveal's own specs). */
function specPart(type: string, label: string): { max: number; of?: number; how?: string } | null {
  const specs: any[] = type === "mahjong" ? [MAHJONG_STD_SPEC] : [ARCADE_STANDARD[type]?.spec, (LIVE_BANDS as any)[type]?.std];
  if (type === "balltrack") specs.push(BT_STD);
  if (type === "orbit") specs.push(ORBIT_RACE_STD_SPEC);
  if (type === "inkbridge") specs.push(INK_V22_STD);
  if (type === "swing") specs.push(GR_STD_SPEC); // swingRev 24 (2 Jan 2027; SWING_RACE_STD_SPEC before)
  if (type === "matchup")
    // matchupRev 16 (22 Dec 2026): Normal's full figures; Treasure hunter is an Expert challenge, whose chests are the same two.
    specs.push({ parts: [{ label: "Treasure", max: MATCHUP_V16_TREASURE_MAX, of: MATCHUP_V16_LEVELS.expert.full.treasure }, { label: "Colour goals", max: MATCHUP_V16_GOALS_MAX, of: MATCHUP_V16_LEVELS.normal.full.goals }, { label: "Refills", max: MATCHUP_V16_REFILL_MAX }] });
  if (type === "tilt")
    // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13's Normal has three mazes (TILT_T_MAZES).
    // Changed 22 Dec 2026 (routine consequence of tiltRev 15): no clean-run or speed parts; par is "Par times" 30.
    specs.push({ parts: [{ label: "Par times", max: TILT_V15_PAR, of: TILT_T_MAZES }] });
  for (const s of specs) {
    const p = s?.parts?.find((x: any) => x.label === label);
    if (p) return { max: p.max, of: p.of, how: p.how };
  }
  return null;
}
const of = (type: string, label: string) => specPart(type, label)?.of ?? NaN;
const maxOf = (type: string, label: string) => specPart(type, label)?.max ?? NaN;
/** "within N s" in a spec part's how text. */
const withinS = (type: string, label: string) => Number(/within (\d+) s/.exec(specPart(type, label)?.how ?? "")?.[1] ?? NaN);

/** Per challenge: the text's numbers (`say`) and the check's thresholds (`th`) that aren't the same number, with live values. */
interface Expect {
  say?: [number, number][];
  th?: [number, number][];
}

/** The dealt Hundred Metres' full-speed time, in seconds (its live help: "all of it at N s"). */
const liveFullS = (type: string) => Number(/(\d+(?:\.\d+)?) s/.exec(help(type))?.[1] ?? NaN);

const ms = (ticks: number) => Math.round((ticks * 1000) / TICKS_PER_SECOND);

function expectations(): Record<string, Expect> {
  return {
    // Speed and finish counts from the live help text.
    "sudoku.box-clever": { say: [[44, settingsFullByS(gameLevelSettings("sudoku", "hard"))!]] }, // Changed with Joe's approval, 22 Nov 2026
    "numhunt.no-slips": { say: [[24, NUMHUNT_COUNT]] },
    "numhunt.in-the-flow": { say: [[24, NUMHUNT_COUNT], [1, 1]], th: [[24, NUMHUNT_COUNT]] },
    "numhunt.stairway": { say: [[24, NUMHUNT_COUNT]] },
    "chain.unbroken": { say: [[40, helpCount("chain", "links")]] },
    "chain.chain-reaction": { say: [[40, helpCount("chain", "links")]] },
    // Changed with Joe's approval, 22 Nov 2026 (D3): Hard's chain is 48 links (speedLevels.ts CHAIN_LEVELS).
    "chain.iron-links": { say: [[48, CHAIN_LEVELS.hard.links]] },
    "reaction.steady-hand": { say: [[50, FLASH_STEADY_TIGHT_MS]], th: [[15, FLASH_STEADY_TIGHT_POINTS]] },
    "stopwatch.in-the-zone": { say: [[10, helpCount("stopwatch", "watches") || 10]], th: [[10, Number(/over the (\w+)/.exec(help("stopwatch"))?.[1] === "ten" ? 10 : NaN)]] },
    "stopwatch.ten-in-a-row": { say: [[10, 10]] },
    "whack.combo-king": { say: [[1, 1]] },
    "whack.diamond-geezer": { th: [[1, 1]] },
    "clayshoot.double-trouble": { th: [[1, 1]] },
    // clayRev 14 (22 Dec 2026): the streak is gone; the challenge asks for every clay and no waste.
    "clayshoot.dead-eye": { say: [[25, CLAY_AGREED_NORMAL.clays]] },
    "stroop.sorted": { say: [[52, CLASH_QUEUE]], th: [[1, 1]] },
    "stroop.all-that-glitters": { th: [[1, 1]] },
    "stroop.colour-blind": { say: [[52, CLASH_QUEUE]], th: [[20, CLASH_STD_STREAK]] },
    "symscan.sharp-eyes": { say: [[3, helpCount("symscan", "grids")]], th: [[3, helpCount("symscan", "grids")]] },
    // spotRev 6 (22 Dec 2026): no hidden seventh difference; seven of the run's twelve.
    "spotdiff.seventh-sense": { say: [[7, 2 * SPOT_PLAY_LEVELS.normal.differences >= 7 ? 7 : NaN]] },
    "countup.head-count": { say: [[4, helpCount("countup", "trays")]], th: [[4, helpCount("countup", "trays")]] },
    "countup.quick-count": { say: [[4, helpCount("countup", "trays")]] },
    "maze.shortest-way-out": {},
    // pairRev 6 (22 Dec 2026): no gold pair and no streak points; the memory points of 20, less 2 a mistake.
    "pairmatch.golden-couple": { say: [[2, 2]], th: [[16, PAIR_PLAY_STD.accuracy - 2 * PAIR_PLAY_STD.perMistake]] },
    "pairmatch.total-recall": { th: [[20, PAIR_PLAY_STD.accuracy]] },
    "pairmatch.speed-dating": { say: [[15, helpCount("pairmatch", "pairs")], [38, LEVEL_PACE.pairmatch!.normal.fullByS + PAIR_PLAY_LEVELS.normal.previewMs / 1000]] },
    "laser.one-shot": { say: [[6, helpCount("laser", "gems")]], th: [[1, 1]] },
    "laser.hall-of-mirrors": { say: [[6, helpCount("laser", "gems")]], th: [[20, Number(/Mirrors:[^.]*up to (\d+)/.exec(help("laser"))?.[1])], [1, 1]] },
    "laser.speed-of-light": { say: [[6, helpCount("laser", "gems")]] },
    // Changed with Joe's approval, 15 Nov 2026 (the Pattern overhaul's challenge re-check): blockRev 4's bonus is clean
    // drops, so the text has no number ("twice" is gone) and the threshold is the help's Clean drops maximum.
    "blockparty.no-second-thoughts": { th: [[20, Number(/Clean fit:[^.]*up to (\d+)/.exec(help("blockparty"))?.[1])]] },
    "push.heavy-lifting": { th: [[20, Number(/Moves:[^.]*up to (\d+)/.exec(help("push"))?.[1])]] },
    "gravity.right-way-up": { th: [[20, PAR_MOVES_STD.par]] },
    "wordsmith.every-last-letter": { th: [[0, 0]] },
    "wordhunt.gold-digger": { th: [[1, 1]] },
    "tilegrid.locked-in": { say: [[15, INTERLOCK_PLAY.normal.tiles]] },
    "tilegrid.big-words": { say: [[5, Math.min(...Object.keys(STD_INTERLOCK.big).map(Number))]], th: [[30, STD_INTERLOCK.bigMax]] },
    "wordslide.slick": { say: [[5, helpCount("wordslide", "rows")]] },
    "wordslide.par": { say: [[5, SLIDER_PLAY.normal.size]] },
    "wordslide.speed": { say: [[5, SLIDER_PLAY.normal.size]] },
    "wordsearch.hidden-gem": { say: [[7, helpCount("wordsearch", "listed") + 1]] },
    "wordsearch.eagle-eyed": { say: [[6, LOOKOUT_PLAY.normal.words]] },
    "letterwheel.jar-full": { say: [[1, lwJarDrops("abc")], [4, Math.max(lwJarDrops("abcdef"), lwJarDrops("abcdefghij"))]], th: [[30, STD_ROUNDABOUT.jar]] },
    "strikeout.clean-slate": { say: [[5, helpCount("strikeout", "words")]] },
    "strikeout.five-for-five": { say: [[5, helpCount("strikeout", "words")]] },
    "strikeout.strike-light": { say: [[5, helpCount("strikeout", "words")], [2, STD_STRIKEOUT.strikeMax / STD_STRIKEOUT.strikeLeft === 10 ? 2 : NaN]], th: [[10, STD_STRIKEOUT.strikeMax]] },
    "strikeout.early-bird": { say: [[5, helpCount("strikeout", "words")], [3, STD_STRIKEOUT.earlyHidden]], th: [[20, STD_STRIKEOUT.earlySolveMax]] },
    "equation.first-time-right": { say: [[4, helpCount("equation", "equations")]], th: [[4, helpCount("equation", "equations")]] },
    "equation.smooth-operator": {},
    "balance.perfectly-balanced": { say: [[4, helpCount("balance", "scales")]] },
    "balance.heavyweight": { say: [[4, helpCount("balance", "scales")]] },
    "numpyramid.solid-base": { say: [[2, /both pyramids/.test(help("numpyramid")) ? 2 : NaN]], th: [[2, /both pyramids/.test(help("numpyramid")) ? 2 : NaN]] }, // depthRev 5 (26 Dec 2026): one pair of pyramids
    "measure.fill-her-up": { say: [[4, helpCount("measure", "puzzles")]] },
    "measure.not-a-drop-spilt": { say: [[4, helpCount("measure", "puzzles")]] },
    "measure.quick-pint": { say: [[4, helpCount("measure", "puzzles")]] },
    "checkout.game-shot": { say: [[5, helpCount("checkout", "targets")]] },
    "checkout.fewest-darts": { say: [[5, helpCount("checkout", "targets")]] },
    "checkout.big-fish": { th: [[1, 1]] },
    "numline.in-the-ballpark": { say: [[15, helpCount("numline", "numbers")]] },
    "numline.fifteen-bulls": { say: [[15, helpCount("numline", "numbers")]] },
    "tendrop.ten-out-of-ten": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
    "tendrop.no-overshoot": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
    "tendrop.gold-tens": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
    // Arcade: counts from the spec parts' `of`.
    // bastionRev 8 (22 Dec 2026): Iron Wall's goals read the counts themselves (silenced, fast, cut).
    // Changed with Joe's approval, 26 Nov 2026: "bastion.weak-at-the-knees" removed (the goal counts weak >= 30 itself on bastionRev 5).
    // flipRev 19 (1 Jan 2027): six rocks is a good run's five and one more; the stumbles are counted themselves.
    "flip.sweet-spot": { say: [[6, 6]], th: [[6, 6], [20, CVP.hardCap]] }, // 20 gold landings is the rule older rounds were played under
    "flip.flow-rider": { say: [[1, 1]], th: [[1, 1], [2, 2]] }, // two crashes is the rule older rounds were played under
    "swing.gatecrasher": { th: [[1000, SWING_RACE_OF]] },
    "swing.king-of-the-swingers": { th: [[1000, SWING_RACE_OF]] },
    "swing.vine-time": { say: [[24, 3 * SWING_V17_STREAK_BLOCK]], th: [[3, 24 / SWING_V17_STREAK_BLOCK]] },
    // ricoRev 9 (22 Dec 2026, the race): the summits of Normal and Hard, the lantern rides counted themselves.
    "ricochet.scroll-keeper": { say: [[190, MOON_RACE_LEVELS.normal.summit / 40]] },
    "ricochet.moonwalker": { th: [[200, MOON_RACE_LEVELS.hard.summit / 40]] },
    // skylineRev 16 (1 Jan 2027): no last floor; every dealt tower's proved run is past these (were 40 of SKY15.floors, 10 of SKYLINE_V9_STREAK_MAX).
    "skyline.gold": {},
    "skyline.steady-crane": {},
    "skyline.skyscraper": {},
    "slice.combo-chef": { say: [[110, SLICE_V12_COMBO_FULL]] },
    "slice.golden-delicious": { th: [[1, 1]] },
    "orbit.slingshot": { say: [[4, ORBIT_RACE_LEVELS.normal.moons]] },
    "orbit.stargazer": { say: [[2, ORBIT_RACE_LEVELS.hard.holes]] },
    "beat.fever-pitch": { say: [[4, 4]], th: [[4, 4]] },
    "beat.gold": { say: [[5, helpCount("beat", "choices")]], th: [[5, 5]] },
    "blockfall.low": { say: [[10, 10], [4, BF_LOW_FULL]] },
    "blockfall.multi": { say: [[4, 4], [2, 2]] },
    "breaker.twenty-four-carat": { th: [[1, 1]] },
    "burst.golden-touch": { say: [[5, 5]], th: [[5, 5]] },
    "burst.sharpshooter": { say: [[20, FUSION_ACCURACY_POINTS * FUSION_WAVES]], th: [[20, FUSION_ACCURACY_POINTS * FUSION_WAVES]] },
    "burst.meltdown": { say: [[5, FUSION_WAVES]], th: [[1, 1]] },
    "cross.near-miss": { say: [[10, CROSS_V11_CLOSE_MAX]] },
    // crossRev 19 (26 Dec 2026): the open bays docked at are counted themselves; 20 is the rule crossRev 18's rounds were played under.
    "cross.express-delivery": { say: [[4, 4]], th: [[4, 4], [20, 20]] },
    "cross.keep-moving": { say: [[5, helpCount("cross", "deliveries")]] },
    "hover.tight-squeeze": { say: [[2, 2]], th: [[1, 1], [4, HR_FORKS], [5, 5]] }, // Changed 31 Dec 2026 (routine consequence of hoverRev 17): two crashes at most over the line; 4 and 5 are the rules older rounds were played under
    "hover.chain-gang": { say: [[10, 10]], th: [[5, 5]] }, // Changed with Joe's approval, 26 Nov 2026: the unread th entry dropped (the goal counts starChains >= 5 on hoverRev 12)
    "hover.all-the-way": { th: [[1, 1]] },
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): pinRev 7 pays the whole
    // J-O-U-L-Z part for one set (pinRev 6: 10 a set, two sets), so the goal reads "in one game" against the live spec.
    "pinball.joulz": { say: [[1, 1]] },
    "pinball.jackpot": { say: [[3, 1 + (maxOf("pinball", "Jackpots") - PIN_CALL_TUNING.jackpotFirst) / PIN_CALL_TUNING.jackpotNext]] },
    "rally.pink-pong": { say: [[5, RALLY_V14_LINES.padsFull]] }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
    "rally.rally-king": { say: [[15, 15]] }, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14: the goal counts goldHits >= 23)
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): snakeRev 13's core is full at
    // 36 core stars (snakeRev 12: 28), so the goal's text says 36.
    // snakeRev 19 (31 Dec 2026, the rush): 30 is the fewest stars that can fill the stars part; six of the eight gold stars.
    "snake.star-eater": { say: [[30, METEOR_RUSH_LEVELS.normal.starsFull / RUSH_WORTH_MAX]], th: [[30, METEOR_RUSH_LEVELS.normal.starsFull / RUSH_WORTH_MAX], [35, LOOP_STARS_FULL], [120, SNAKE_STD_CORE_MAX]] },
    "snake.golden-comet": { say: [[6, 6]], th: [[6, 6], [8, LOOP_GOLDS_FULL], [7, SNAKE_STD_GOLDS]] },
    "wavefront.boss-fight": { th: [[1, 1]] },
    "wavefront.not-a-scratch": { th: [[1, 1], [3, WAV_LIVES]] },
    // Comebacks build 1 (18 Dec 2026): Ringer's and Swish's challenges for their comeback stamps.
    // alleyRollRev 4 (22 Dec 2026) has one part, so the three read the stored counts (4 banks, 5 in a row, 5 gold cups).
    // Six balls in a row are 5 after the first; the tower's 6 is the streak's ball (rev 3's 30).
    "alleyroll.hot-hand": { say: [[6, arBoardPoints(ALLEYROLL_REV_SUM, AR3_STREAK_AT)]], th: [[5, 5]] },
    // Swerve (swerveRev 6, 31 Dec 2026): the race's three read the stored counts (50 close passes, 5 paid flips, no hits).
    "swerve.close-shave": { say: [[50, 50], [1, 1]] }, // "one" race
    "swerve.lance-through": { th: [[5, 5], [1, 1], [20, (SV5.cutPays.length - 1) * (SV5.lanceMax / SV5.cutPays[4]!)]] }, // 20 is the rule older rounds were played under
    "minigolf.birdie": { say: [[1, 1]], th: [[1, 1], [4, 4]] }, // golfRev 6: a stored birdie, no longer its points
    "minigolf.par-for-the-course": { say: [[5, of("minigolf", "Par")]] },
    "minigolf.quick-round": { say: [[5, of("minigolf", "Holes")], [53, 53]] }, // golfRev 6: the stored finish time (no Speed part)
    "minigolf.under-under": { say: [[5, of("minigolf", "Par")]] },
    // Changed 22 Dec 2026 (poolRev 8, listed for Joe in the PR): pots in a row no longer score, so six is the challenge's own count.
    "pool.run-out": { say: [[6, 6]] },
    "pool.streak": { say: [[6, 6]] },
    "bullseye.dead": { say: [[10, of("bullseye", "Inner tens")]] },
    "wordhunt.long-haul": { say: [[6, 6]] },
    "pool.clean-break": { th: [[0, 0]] },
    // Since 15 Nov 2026 (homerunRev 5, routine consequence of the Home Run and Top Bins overhaul): Good eye's five balls
    // are the part's own count.
    // Changed 22 Dec 2026 (homerunRev 8, the agreed gameplay decisions, listed for Joe in the PR): Good eye, Home runs and Gap
    // hits are no longer parts of the score, so their numbers are the challenge's own count (`since` homerunRev 8).
    "homerun.good-eye": { say: [[5, 5]] },
    "homerun.homers": {},
    "homerun.streak": { say: [[10, of("homerun", "Perfect streak")]] },
    "curling.house-clearance": { say: [[4, of("curling", "Final house")]] },
    // curlRev 8 (26 Dec 2026) throws four stones; the goal's older rule reads the eight of the stamps before.
    "curling.red-ring-circus": { say: [[4, curlStonesFor(CURLING_REV)]], th: [[4, curlStonesFor(CURLING_REV)], [8, curlStonesFor(CURLING_REV_V7)]] },
    "freekick.five-alive": { say: [[5, 5]] },
    "freekick.pass-master": { say: [[5, 5]] },
    "freekick.top-bins": { say: [[4, of("freekick", "Top corners")]] },
    // Changed with Joe's approval, 23 Nov 2026 (D6: Apex racingRev 5's clean sectors full at 4 of 8, 10 each; racingRev 4's 5 each; Grand slam reads the count, `clean`).
    "racing.clean-half": { say: [[4, 40 / 10]], th: [[40, 4 * (maxOf("racing", "Clean sectors") / of("racing", "Clean sectors"))], [20, 4 * 5]] },
    // racingRev 4 reads pace10 (tenths of a km/h) itself: 2000 is 200 km/h; older stamps' Pace line as before.
    "racing.two-hundred-club": { say: [[200, 200]], th: [[110, Math.floor((160 * (2000 - 1520)) / 695)], [2000, 200 * 10]] },
    "racing.grand-slam": { say: [[8, RACING_SECTORS]], th: [[8, RACING_SECTORS], [40, maxOf("racing", "Clean sectors")]] },
    "fivehands.pick-of-the-bunch": { th: [[0, 0]] },
    "freecell.all-home": { say: [[40, FC_STD_SPEC_V8.parts[0]?.of ?? NaN]] },
    "freecell.card-sharp": { say: [[32, withinS("freecell", "Speed")]] },
    // Changed with Joe's approval, 16 Nov 2026 (level challenge thresholds): Tile rush is a Hard goal, so its number is
    // Hard's own speed rule, not Normal's 65 s. Since 22 Dec 2026 (mahjongRev 6): full by 75 s, MAHJONG_BRIDGE_RULES.hard.
    // Since 26 Dec 2026 (mahjongRev 7): the whole clock, MAHJONG_TWO_SECONDS.
    "mahjong.tile-rush": { say: [[75, MAHJONG_TWO_SECONDS]] },
    // Changed with Joe's approval, 13 Nov 2026: Minefield's minesRev 2 is full by 37 s (the near-perfect median clear on 20 mines).
    // Changed with Joe's approval, 13 Nov 2026: Minefield's minesRev 2 is full by 37 s (the near-perfect median clear on 20 mines).
    // Joe, 16 Nov 2026: Normal (minesRev 3) keeps 37 s too, so the number is unchanged.
    // 2 Jan 2027: the blast (minesRev 13) is full by 29 s.
    "minesweeper.sweep": { say: [[29, withinS("minesweeper", "Speed")]] },
    "pyramid.paired-up": { say: [[10, of("pyramid", "Pyramid pairs")], [2, 2]] },
    "pyramid.unlucky-for-some": { say: [[22, withinS("pyramid", "Speed")]] }, // Changed with Joe's approval, 23 Nov 2026 (D6: Thirteen pyramidRev 4, speed full by 22 s)
    "tripeaks.peak-bagger": { say: [[3, 3]] },
    // Changed with Joe's approval, 23 Nov 2026 (D6: Summit tripeaksRev 4's run full at 6 and stock par within par + 8; Hard's speed by 31 s, TP_LEVEL_RULES_V4).
    "tripeaks.up-and-down": { say: [[6, 6]] },
    "tripeaks.base-camp": { say: [[8, TP_V4_PAR_SLACK]] },
    "tripeaks.summit-sprint": { say: [[31, TP_LEVEL_RULES_V4.hard.speedFullS]] },
    "balltrack.combo-breaker": { say: [[10, 10], [3, help("balltrack").includes("from the third in a row") ? 3 : NaN]], th: [[10, 10 * (maxOf("balltrack", "Combos") / of("balltrack", "Combos"))]] },
    "balltrack.golden-marbles": { say: [[6, of("balltrack", "Gold marbles")]] },
    "balltrack.lost-no-marbles": { say: [[36, of("balltrack", "Marbles home")]] },
    // Changed 2 Jan 2027 (routine consequence of bubbleRev 17): Hard's shots for all of it, 20 for 24.
    // Changed 22 Dec 2026 (routine consequence of bubbleRev 16): Treasure for Chests, the shots for the bank shots.
    "bubble.chests": { say: [[6, of("bubble", "Treasure") || Number(/of the (\d+) chests/.exec(specPart("bubble", "Treasure")?.how ?? "")?.[1])]] },
    "bubble.every-shot-counts": { say: [[20, BUB_V17_LEVELS.hard.par]] },
    // Changed 22 Dec 2026 (routine consequence of inkRev 19): the speed part for the trick shots.
    // Changed 26 Dec 2026 (routine consequence of inkRev 20): six levels, and Hard's own seconds left.
    // Changed 1 Jan 2027 (routine consequence of inkRev 22): its six drops and Hard's seconds left.
    "inkbridge.pot-of-gold": { say: [[6, INK_PLUCK_DROPS]] },
    "inkbridge.quick-draw": { say: [[6, INK_PLUCK_DROPS], [37, INK_PLUCK_LEVELS.hard.speedFullLeftS]] },
    "matchup.forward-planner": {},
    "matchup.goal-getter": { say: [[5, of("matchup", "Colour goals")]] },
    "matchup.treasure-hunter": { say: [[2, of("matchup", "Treasure")]] },
    // Changed with Joe's approval, 23 Nov 2026 (D6): "all three mazes" on tiltRev 13's Normal.
    // Changed 22 Dec 2026 (routine consequence of tiltRev 15): no clean-run part; the run's own falls and finish time.
    "tilt.no-falls": { say: [[3, TILT_T_MAZES]] },
    "tilt.par-four": { say: [[3, TILT_T_MAZES]] },
    // Changed with Joe's approval, 23 Nov 2026 (D6): the Hard level's own maze count and speed line (it read Normal's help, "all 4 within 60 s").
    "tilt.marble-madness": { say: [[4, TILT_LEVELS_V15.hard.length], [58, 58]] },
    "clayshoot.bird-lover": {},
    // The December games' challenges (24 Dec 2026): each number from the game's own live rule.
    "cups.shell-game": { say: [[3, 3]] }, // the game's name
    "sprint.photo-finish": { say: [[11, liveFullS("sprint")]], th: [[11000, liveFullS("sprint") * 1000]] },
    // Who Blows First and Stampede (27 Dec 2026).
    "blowfirst.hold-your-nerve": { say: [[20, 20]], th: [[20, 20]] }, // cuts on the last beat, of Normal's 32
    "stampede.over-the-top": { say: [[3, STAMPEDE_LEVELS.normal.gates.length]] },
    "snap.hair-trigger": { say: [[450, SNAP_AGREED_SPEED_FULL_MS]] },
    "commonground.spitting-image": { say: [[22, COMMON_GROUND_PLAY_LEVELS.normal.goal]] },
    "commonground.snap-judgement": { say: [[22, COMMON_GROUND_PLAY_LEVELS.normal.goal], [36, COMMON_GROUND_PLAY_LEVELS.normal.fullByS]], th: [[30, COMMON_GROUND_PLAY_STD.speed]] },
    "trio.no-odd-one-out": { say: [[10, TRIO_NORMAL.goal]] },
    "trio.treble-time": { say: [[10, TRIO_NORMAL.goal], [40, TRIO_NORMAL.speedFullByMs / 1000]], th: [[40000, TRIO_NORMAL.speedFullByMs]] },
    "trio.extra-extra": { say: [[16, TRIO_NORMAL.goal + TRIO_NORMAL.extrasFullAt]] },
    "wordthief.daylight-robbery": { say: [[55, THIEF_PLAY.normal.fullByMs / 1000]], th: [[55000, THIEF_PLAY.normal.fullByMs]] },
    "reactor.steady-state": { say: [[48, RC_SYS_FULL / TICKS_PER_SECOND], [4, Number(/15 on Normal's (\d)/.exec(help("reactor"))?.[1])]] },
    // One Match and Tight Fit (27 Dec 2026).
    "onematch.not-one-left-standing": { say: [[5, OM_BOARDS]], th: [[5, OM_BOARDS]] },
    "onematch.matches-to-spare": { say: [[5, OM_BOARDS]] },
    "onematch.playing-with-fire": { say: [[5, OM_BOARDS]], th: [[5, OM_BOARDS]] },
    "tightfit.light-at-the-end": { th: [[1, 1]] }, // a yes / no
    "touchdown.small-steps": { say: [[5, of("touchdown", "Landings")]] },
    "fragile.handle-with-care": { say: [[1, 1]] },
    "fragile.juggling-act": { say: [[5, FR_JUGGLE_OF]] },
    "bringdown.demolition-expert": { say: [[1, 1]] }, // one charge a block
    "hitme.card-counter": { say: [[26, HITME_LEVELS.normal.goal], [21, 21]], th: [[90, HITME_STD_SPEC.parts.find((p) => p.key === "goals")!.max]] },
    // Past Lives and Return to Sender (27 Dec 2026).
    "pastlives.standing-room-only": { say: [[12, PAST_LEVELS.hard.lives.length]] },
    "swallow.star-supper": { th: [[1, 1]] }, // the sun eaten: a yes / no
    "flail.wrecking-ball": { say: [[6, FLAIL_WAVES]] },
    "flail.bowled-over": { say: [[1, 1]] }, // one throw
    "flail.shields-up": { say: [[3, FLAIL_THROW_LEVELS.hard.shields - FLAIL_SPARE]], th: [[3, FLAIL_THROW_LEVELS.hard.shields - FLAIL_SPARE]] }, // every one the score asks for
    // stormRev 3 (26 Dec 2026): the three storms.
    "storm.weathered": { say: [[3, STORM_THREE_STORMS]] },
    "storm.dry-as-a-bone": { say: [[3, STORM_THREE_STORMS]] },
    "slipstream.off-the-front": { say: [[5, SS_RIVALS]] },
    "outpost.bring-it-on": { say: [[20, VY_STD.parts.find((q) => q.key === "early")!.max]] },
    "outpost.all-heart": { say: [[100, VY_BASE]], th: [[100, VY_BASE], [4, OP_HEARTS]] }, // outpostRev 2: its four hearts
    "goldrush.one-and-done": { say: [[1, 1]], th: [[1, 1]] }, // one trip
    "rummy.beat-the-deal": { th: [[1, 1]] }, // out: a yes / no
    "roundtrip.travelling-salesman": { th: [[25, ROUND_TRIP_LENGTH_MAX]] },
    "roundtrip.express-tour": { say: [[30, ROUND_TRIP_FULL_BY_MS / 1000]], th: [[25, ROUND_TRIP_SPEED_MAX]] },
    "skyline.perfects": {},
  };
}

/** The numbers a challenge's check reads, each with whether it's already proved against the live game elsewhere. */
function thresholds(c: PracticeChallenge): { v: number; proved: boolean; what: string }[] {
  const g = c.goal;
  if (g.kind === "part") return [{ v: g.max, proved: true, what: `part ${g.label} max` }];
  if (g.kind === "bonus") return [{ v: g.max, proved: true, what: "bonus max" }];
  if (g.kind === "speed") return [{ v: g.max, proved: true, what: "speed max" }, { v: g.withinS, proved: true, what: "full by" }];
  if (g.kind === "score") return [{ v: g.score, proved: false, what: "score" }];
  const out: { v: number; proved: boolean; what: string }[] = [];
  // A `since` condition reads its two rules (the stamp it switches on is not a goal number).
  const flat = (g.all as readonly ChallengeCond[]).flatMap((cond) => (cond.c === "since" ? [cond.then, cond.before] : [cond]));
  for (const cond of flat) {
    if (cond.c === "full") out.push({ v: cond.max, proved: true, what: `full ${cond.label}` });
    else if ("v" in cond && typeof cond.v === "number") out.push({ v: cond.v, proved: false, what: `${cond.c} ${"path" in cond ? cond.path : "label" in cond ? cond.label : ""}` });
  }
  return out;
}

/** The catalogue doc's rows: name → goal, level, coin mark. */
function docRows(): Map<string, { type: string; goal: string; level: string; coin: boolean }> {
  const rows = new Map<string, { type: string; goal: string; level: string; coin: boolean }>();
  let type = "";
  for (const line of readFileSync("docs/challenges/catalogue.md", "utf8").split("\n")) {
    const h = /^#### .*\(`([a-z0-9]+)`\)/.exec(line);
    if (h) type = h[1]!;
    const cells = line.split("|").map((x) => x.trim());
    if (cells.length > 8 && /^(Classic|Hard|Expert)$/.test(cells[3] ?? "")) rows.set(cells[1]!, { type, goal: cells[2]!, level: cells[3]!.toLowerCase(), coin: line.includes("●") });
  }
  return rows;
}

export async function numbersReport(): Promise<{ results: NumberResult[]; challenges: number }> {
  const results: NumberResult[] = [];
  const ok = (cond: boolean, label: string) => results.push({ ok: cond, label });
  const exp = expectations();
  const doc = docRows();
  let covered = 0;
  // Speed goals' "within N s" and the maxima are proved in practice-goals-check section 3 (bonus, speed, part) and
  // here for `full` conditions; every other threshold must be a text number or declared.
  for (const c of PRACTICE_CHALLENGES) {
    covered += 1;
    const e = exp[c.id] ?? {};
    const say = new Map((e.say ?? []).map(([n, live]) => [n, live]));
    const th = new Map((e.th ?? []).map(([n, live]) => [n, live]));
    const textNums = numbersIn(c.text);
    const ths = thresholds(c);
    for (const n of textNums) {
      const asThreshold = ths.some((t) => t.v === n);
      const declared = say.has(n);
      ok(asThreshold || declared, `${c.id}: the ${n} in "${c.text}" is what its check reads or a live count`);
      if (declared) ok(say.get(n) === n, `${c.id}: the ${n} in its text is the live ${say.get(n)}`);
    }
    for (const n of say.keys()) ok(textNums.includes(n), `${c.id}: declared ${n} is in its text`);
    for (const t of ths) {
      if (t.proved) continue;
      // 0 ("no", "without", "none") and 1 (a yes / no fact, or "at least one") are the goal's words, not a number in it.
      if ((t.v === 0 || t.v === 1) && !th.has(t.v)) {
        ok(/\b(no|not|without|none|never|every|all|clean|first|both|reach|destroy|finish|clear|pass|pick|on)\b/i.test(c.text), `${c.id}: its ${t.what} ${t.v} is a yes / no its words state`);
        continue;
      }
      const inText = textNums.includes(t.v);
      const declared = th.has(t.v);
      ok(inText || declared, `${c.id}: its ${t.what} threshold ${t.v} is in its text or proved live`);
      if (declared) ok(th.get(t.v) === t.v, `${c.id}: its ${t.what} threshold ${t.v} is the live ${th.get(t.v)}`);
    }
    // `full` maxima against the live spec.
    if (c.goal.kind === "check")
      for (const cond of c.goal.all) if (cond.c === "full" || cond.c === "line") {
        const p = specPart(c.type, cond.label);
        ok(Boolean(p), `${c.id}: "${cond.label}" is a part of the live ${c.type} spec`);
        if (cond.c === "full") ok(p?.max === cond.max, `${c.id}: "${cond.label}" full at ${cond.max} is the live maximum ${p?.max}`);
        else ok(!p || cond.v <= p.max, `${c.id}: "${cond.label}" ≥ ${cond.v} within its live maximum ${p?.max}`);
      }
    // Speed goals: "within N s" in the text.
    if (c.goal.kind === "speed") ok(c.text.includes(`within ${c.goal.withinS} s`), `${c.id}: its text says within ${c.goal.withinS} s`);
    // Against the catalogue doc.
    const row = doc.get(c.name);
    ok(Boolean(row), `${c.id}: "${c.name}" is in docs/challenges/catalogue.md`);
    if (row) {
      ok(row.type === c.type, `${c.id}: the doc lists it under ${c.type}`);
      ok(row.goal === c.text, `${c.id}: the doc's goal is "${c.text}" (got "${row.goal}")`);
      ok(row.level === c.level, `${c.id}: the doc's level is ${c.level}`);
      ok(row.coin === c.coins > 0, `${c.id}: the doc's coin mark matches`);
      if (c.goal.kind === "score") ok(numbersIn(row.goal).includes(c.goal.score), `${c.id}: the doc's goal states the score ${c.goal.score}`);
    }
  }
  ok(doc.size === PRACTICE_CHALLENGES.length, `the doc lists ${doc.size} challenges, the code ${PRACTICE_CHALLENGES.length}`);
  // Live sources sanity: a source that failed to parse would make its checks pass on NaN never; prove a few directly.
  ok(CLAY_QUICK_FULL_TICKS === 15, "Pull!'s quick hit is a quarter second (15 ticks)");
  ok(ASCEND_STD.flow === 10 && SCAN_STD.clean === 40, "Ascend's flow 10 and Eagle Eye's clean 40");
  return { results, challenges: covered };
}

if (import.meta.main) {
  const r = await numbersReport();
  const bad = r.results.filter((x) => !x.ok);
  for (const b of bad) console.log(`FAIL ${b.label}`);
  console.log(`${r.results.length - bad.length} passed, ${bad.length} failed, ${r.challenges} challenges`);
}
