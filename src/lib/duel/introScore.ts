import { attentionPlayDealt } from "./attentionPlay/pin";
import { BOMB_PLAY_INTRO } from "./attentionPlay/bombDefusal";
import { COMMON_GROUND_PLAY_INTRO } from "./attentionPlay/commonGround";
import { cupsPlayIntro } from "./attentionPlay/threeCups";
import { SPOT_PLAY_INTRO } from "./attentionPlay/doubleTake";
import { MAZE_PLAY_INTRO } from "./attentionPlay/labyrinth";
import { PAIR_PLAY_INTRO } from "./attentionPlay/matchmaker";
import { preWordRedesignPinned } from "./wordRedesign";
import { bandsIntro } from "./puzzleBandsText";
import { logicStandardIntro } from "./standard/logicText";
import { gridStandardIntro } from "./standard/gridText";
import { roundMaxFor } from "./roundMax";
import { wordSearchBonusIntro } from "./wordSearchText";
import { letterWheelJarIntro } from "./letterWheelText";
import { CODEWORD_STRETCH, TILEGRID_STRETCH_TOPUP, stretchIntro, strikeoutDepthIntro } from "./depth/stretchShapes";
import { parBonusIntro } from "./parBonusText";
import { SWAPWORD_PLAY_INTRO } from "./wordPlay/swapword";
import { THIEF_PLAY_INTRO } from "./wordPlay/thief";
import { NUCLEUS_PLAY_INTRO } from "./wordPlay/nucleus";
import { FORAGE_PLAY_INTRO } from "./wordPlay/forage";
import { INTERLOCK_PLAY_INTRO } from "./wordPlay/interlock";
import { STRIKEOUT_PLAY_INTRO } from "./wordPlay/strikeout";
import { LOOKOUT_PLAY_INTRO } from "./wordPlay/lookout";
import { puzzlesALive } from "./puzzlesA";
import { LOOKOUT_CLUES_INTRO } from "./wordPlay/lookoutClues";
import { ROUNDABOUT_PLAY_INTRO } from "./wordPlay/roundabout";
import { wordPlayDealt } from "./wordPlay/stamps";
import { WORD_STANDARD_INTRO } from "./standard/word";
import { preStandardPinned } from "./standard/stamps";
import { thiefScoreLine } from "./standard/wordThiefRules";
import { PAR_MOVES_MAZE_INTRO, STANDARD_ATTENTION_INTRO } from "./standard/attentionTexts";
import { parMovesDealt } from "./parMoves";
import { CUPS_INTRO_SCORE } from "./standard/cupsRules";
import { BANGON_DEPTH_INTRO, FLASH_DEPTH_INTRO } from "./depth/speedTexts";
import { PAR_MOVES_PATTERN_INTRO, PARTIAL_PATTERN_INTRO, PATTERN_STD_INTRO, PIPES_TWO_WAY_INTRO, PUSH_DEC14_INTRO } from "./standard/patternText";
import { preNov7Pinned } from "./speedPipesNov7";
import { prePatternNov15Pinned } from "./patternNov15";
import { prePatternDec14Pinned } from "./patternDec14";
import { blockPatternIntro } from "./standard/patternText"; // tessellate (Pattern overhaul)
import { partialCreditDealt } from "./partialCredit";
import { standardNumberIntro } from "./standard/numberText";
import { SPRINT_INTRO } from "./standard/sprintRules";
import { ballTrackLogicIntro } from "./standard/ballTrackText";
import { PATTERN_DEC22_INTRO } from "./standard/patternDec22Text";
import { PIPES_B_INTRO, pipesPushBLive, PUSH_B_INTRO } from "./puzzlesB/pipesPushText";
import { prePatternDec22Pinned } from "./patternDec22";
import { ringsGearIntro } from "./standard/ringsGearText";
import { dealPinned } from "./dealEra";
import { dealsAgreed } from "./agreed/deals";
import { QUEENS_AGREED_INTRO } from "./agreed/queens";
import { BALLTRACK_AGREED_INTRO } from "./agreed/ballTrack";
import { FLOOD_AGREED_INTRO } from "./agreed/flood";
import { LOOPLINE_AGREED_INTRO } from "./agreed/loopline";
import { POTIONS_AGREED_INTRO } from "./agreed/potions";
import { REGIONS_AGREED_INTRO } from "./agreed/regions";
import { TOWER_AGREED_INTRO } from "./agreed/tower";
import { fillMax, liveRecord } from "./roundMax";
import { withLogicDec22Intro } from "./logicDec22/text";
import type { PuzzleType } from "./types";
import { CODEBREAKER_INTRO_SCORE } from "./standard/codebreakerRules";
import { BLUEPRINT_INTRO_SCORE } from "./standard/blueprintRules";
import { UNTANGLE_INTRO_SCORE } from "./standard/untangleRules";

/**
 * Plain-English SCORE lines for the round intro: at most two short lines on a phone,
 * no scoring terms; the exact formula stays in the "?" help (instructions.ts).
 * intro-score-text-check guards the length and wording. Puzzles follow the Oct
 * 2026 puzzle score shape (puzzleScoreRev.ts): a finish scores 120 plus up to 30.
 */

/** Arcade open-ended. */
const arcadeOpen = (counts: string, penalty?: string) =>
  `Points for ${counts}.${penalty ? ` ${penalty}.` : ""}`;

function introScoreTemplates(): Record<PuzzleType, string> {
  return {
    // Word
    wordsmith: wordPlayDealt("wordsmith") ? NUCLEUS_PLAY_INTRO : "Longer words score more; a bonus for the word using every tile. Up to {max}.",
    wordhunt: wordPlayDealt("wordhunt") ? FORAGE_PLAY_INTRO : preWordRedesignPinned()
      ? "Longer words score more; bonuses for 6+ letters and the gold tile. Up to {max}."
      : "Gold doubles a word. Light every tile for 30 extra points. Up to {max}.",
    // The scoring standard (standard/word.ts); a check that pins the standard off reads the texts of the stamps before it.
    tilegrid: wordPlayDealt("tilegrid") ? INTERLOCK_PLAY_INTRO : preStandardPinned() ? stretchIntro("tilegrid", TILEGRID_STRETCH_TOPUP) : WORD_STANDARD_INTRO.tilegrid,
    wordslide: preStandardPinned() ? parBonusIntro("wordslide", "moves") : WORD_STANDARD_INTRO.wordslide,
    wordsearch: wordPlayDealt("wordsearch") ? (puzzlesALive() ? LOOKOUT_CLUES_INTRO : LOOKOUT_PLAY_INTRO) : preStandardPinned() ? wordSearchBonusIntro() : WORD_STANDARD_INTRO.wordsearch,
    letterwheel: wordPlayDealt("letterwheel") ? ROUNDABOUT_PLAY_INTRO : preStandardPinned() ? letterWheelJarIntro() : WORD_STANDARD_INTRO.letterwheel,
    strikeout: wordPlayDealt("strikeout") ? STRIKEOUT_PLAY_INTRO : preStandardPinned() ? strikeoutDepthIntro() : WORD_STANDARD_INTRO.strikeout,
    codeword: preStandardPinned() ? stretchIntro("codeword", CODEWORD_STRETCH) : WORD_STANDARD_INTRO.codeword,
    swapword: wordPlayDealt("swapword") ? SWAPWORD_PLAY_INTRO : preStandardPinned() ? parBonusIntro("swapword", "swaps") : WORD_STANDARD_INTRO.swapword,
    wordthief: wordPlayDealt("wordthief") ? THIEF_PLAY_INTRO : thiefScoreLine(),
    wordfall: "Longer words score more; Qu counts as two letters. {max} for a big haul of words.",

    // Number
    target: standardNumberIntro("target"),
    equation: standardNumberIntro("equation"),
    balance: standardNumberIntro("balance"),
    numpyramid: standardNumberIntro("numpyramid"),
    trail: standardNumberIntro("trail"),
    measure: standardNumberIntro("measure"),
    // "board" for the brief's "stage": the intro wording check rejects "stage".
    checkout: standardNumberIntro("checkout"),
    // "speed points" for the brief's "speed bonus": the intro wording check rejects "speed bonus".
    numline: standardNumberIntro("numline"),
    kakuro: gridStandardIntro("kakuro"),
    trio: `Find the goal’s trios; bonuses for speed and extra trios. Up to ${roundMaxFor("trio")}.`,
    snap: `Catch the matches; bonuses for quick, clean taps. Up to ${roundMaxFor("snap")}.`,
    blowfirst: `Clear the rack for 150, up to 50 more for late cuts and right calls. Up to ${roundMaxFor("blowfirst")}.`,
    roundtrip: "Close the loop for 150, more for a short loop and a quick close. Up to {max}.",
    // Codebreaker (Dec 2026): standard/codebreakerRules.ts.
    codebreaker: CODEBREAKER_INTRO_SCORE,
    // Blueprint (Dec 2026): standard/blueprintRules.ts.
    blueprint: BLUEPRINT_INTRO_SCORE,
    // Untangle (Dec 2026): standard/untangleRules.ts.
    untangle: UNTANGLE_INTRO_SCORE,
    tendrop: "Hit every target; bonuses for speed and few tiles. Up to {max}.",

    // Attention
    // Depth to 200 (tapRev 5): depth/speedTexts.ts.
    reaction: FLASH_DEPTH_INTRO,
    stopwatch: BANGON_DEPTH_INTRO,
    sprint: SPRINT_INTRO,
    // The scoring standard (27 Oct 2026): standard/attentionTexts.ts.
    numhunt: STANDARD_ATTENTION_INTRO.numhunt,
    chain: STANDARD_ATTENTION_INTRO.chain,
    truecolours: "Grab 18 of the 20 cards right for 150, more for quick, clean grabs. Up to {max}.",
    whack: "Bonk the right hats; a bonus for quick hits; wrong taps cost. Up to {max}.",
    clayshoot: "Hit the clays; bonuses for speed and accuracy; birds and wasted shots cost. Up to {max}.",
    symscan: STANDARD_ATTENTION_INTRO.symscan,
    countup: STANDARD_ATTENTION_INTRO.countup,
    spotdiff: attentionPlayDealt() ? SPOT_PLAY_INTRO : STANDARD_ATTENTION_INTRO.spotdiff,
    pairmatch: attentionPlayDealt() ? PAIR_PLAY_INTRO : STANDARD_ATTENTION_INTRO.pairmatch,
    commonground: attentionPlayDealt() ? COMMON_GROUND_PLAY_INTRO : "Clear pairs; only the full count scores over 130. A bonus for no wrong taps. Up to {max}.",
    // Three Cups (Dec 2026): standard/cupsRules.ts.
    cups: attentionPlayDealt() ? cupsPlayIntro() : CUPS_INTRO_SCORE,
    fragile: "Send every globe through the ring, juggle five of them and break none. Up to {max}.",
    landing: "Land planes for 120, fly the 75 s without a touch for 50, keep clear for 30. Up to {max}.",
    onematch: "Blow bombs for 120, clear whole boards for 40, light early for 40. Up to {max}.",
    tightfit: "Fit walls for 120, waste no turns for 60, go fast for 20. Up to {max}.",
    // The puzzle batch of 3 Nov 2026 (parMoves.ts): no stars, par moves.
    maze: attentionPlayDealt() ? MAZE_PLAY_INTRO : parMovesDealt() ? PAR_MOVES_MAZE_INTRO : STANDARD_ATTENTION_INTRO.maze,
    stroop: STANDARD_ATTENTION_INTRO.stroop,

    // Logic and pattern
    unblock: !prePatternDec22Pinned() ? PATTERN_DEC22_INTRO.unblock : partialCreditDealt() ? PARTIAL_PATTERN_INTRO.unblock : PATTERN_STD_INTRO.unblock,
    lightsout: logicStandardIntro("lightsout"),
    // Pipeline pipesRev 5 (the Pattern overhaul, patternNov15.ts): turns both ways, par in turns.
    pipes: pipesPushBLive() ? PIPES_B_INTRO : !prePatternDec22Pinned() ? PATTERN_DEC22_INTRO.pipes : preNov7Pinned() || prePatternNov15Pinned() ? PATTERN_STD_INTRO.pipes : PIPES_TWO_WAY_INTRO,
    sudoku: logicStandardIntro("sudoku"),
    flow: PATTERN_STD_INTRO.flow,
    iceslide: !prePatternDec22Pinned() ? PATTERN_DEC22_INTRO.iceslide : parMovesDealt() ? PAR_MOVES_PATTERN_INTRO.iceslide : PATTERN_STD_INTRO.iceslide,
    // Heave pushRev 4 (the Pattern redesign, patternDec14.ts): Undo costs a move, so par counts moves.
    push: pipesPushBLive() ? PUSH_B_INTRO : !prePatternDec22Pinned() ? PATTERN_DEC22_INTRO.push : prePatternDec14Pinned() ? PATTERN_STD_INTRO.push : PUSH_DEC14_INTRO,
    laser: prePatternDec22Pinned() ? PATTERN_STD_INTRO.laser : PATTERN_DEC22_INTRO.laser,
    tower: dealsAgreed("tower") ? TOWER_AGREED_INTRO : logicStandardIntro("tower"),
    tubes: dealsAgreed("tubes") ? POTIONS_AGREED_INTRO : logicStandardIntro("tubes"),
    safe: logicStandardIntro("safe"),
    bomb: attentionPlayDealt() ? BOMB_PLAY_INTRO : logicStandardIntro("bomb"),
    gravity: !prePatternDec22Pinned() ? PATTERN_DEC22_INTRO.gravity : parMovesDealt() ? PAR_MOVES_PATTERN_INTRO.gravity : PATTERN_STD_INTRO.gravity,
    nonogram: logicStandardIntro("nonogram"),
    flood: dealsAgreed("flood") ? FLOOD_AGREED_INTRO : logicStandardIntro("flood"),
    tiles: partialCreditDealt() ? PARTIAL_PATTERN_INTRO.tiles : PATTERN_STD_INTRO.tiles,
    rings: !dealPinned("ringsPreGears") ? ringsGearIntro() : partialCreditDealt() ? PARTIAL_PATTERN_INTRO.rings : PATTERN_STD_INTRO.rings,
    blockparty: prePatternDec22Pinned() ? blockPatternIntro() : PATTERN_DEC22_INTRO.blockparty,
    shikaku: logicStandardIntro("shikaku"),
    fences: dealsAgreed("fences") ? LOOPLINE_AGREED_INTRO : gridStandardIntro("fences"),
    fillomino: dealsAgreed("fillomino") ? REGIONS_AGREED_INTRO : gridStandardIntro("fillomino"),
    bridges: gridStandardIntro("bridges"),
    queens: dealsAgreed("queens") ? QUEENS_AGREED_INTRO : gridStandardIntro("queens"),
    lightup: logicStandardIntro("lightup"),
    tents: logicStandardIntro("tents"),
    dig: "Fill the drain with clean water for 100, more if you’re quick and use few digs.",

    // Arcade
    // hoverRev 16 (the flight race) and 17 (the agreed race): the distance, then the time.
    hover: "Cross the finish line for 150, sooner for more. Up to {max}.",
    skyline: "Height is worth 160 and level floors 40: wholly on the roof, or balanced. Up to {max}.",
    bintoss: "Straight in 10, off an object 15, off the one you call 20, off two 25. Up to {max}.",
    bullseye: "An arrow in the 10 pays twice a 9; each X adds 5. Up to {max}.",
    // matchupRev 12 (the arcade scoring standard, six goals and six treasures): gems cleared, then treasure, goals, ice
    // and big lines, each part's maximum. matchupRev 16 (22 Dec 2026): goals, chests, gems and refills.
    matchup: "Clear gems; points for colour goals, treasure chests and planned refills. Up to {max}.",
    // snakeRev 19 (31 Dec 2026, the rush): the two parts.
    snake: "Each star is worth more the faster you reach it; gold stars most of all. Up to {max}.",
    // crossRev 11 (3 Nov 2026): no coins; the no-stop streak; a hit costs 15.
    // crossRev 12 (Nov 2026): the hit that ends the run is free; hits take at most half the rows' points.
    // crossRev 18 (22 Dec 2026): the cargo run.
    // crossRev 19 (26 Dec 2026): the bays that open.
    cross: "Deliver five cargoes, each to a bay while it’s open for more. Up to {max}.",
    breaker: "Every hit pays, charged ones about double; a fast clear adds 50. Up to {max}.",
    rally: "Finishes 130, gold returns 30, setups 20, blue returns 20. Up to {max}.",
    // Cards & Board (30 Oct 2026), on the arcade scoring standard.
    minesweeper: "Uncover safe squares; bonuses for no mines hit and a fast clear. Up to {max}.",
    mahjong: "Clear pairs, with a bonus for a fast clear. Up to {max}.",
    minigolf: dealPinned("minigolfPreAgreed") ? "Hole all five; bonuses for few strokes, birdies and a fast finish. Up to {max}." : "Every hole pays, and more for holing it in few strokes. Up to {max}.",
    pool: dealPinned("poolPreAgreed") ? "Pot your balls; bonuses for the black, pots in a row and speed; fouls cost. Up to {max}." : "Pot your balls, then the black; more for leaving a next pot; fouls cost. Up to {max}.",
    curling: "Every stone by closeness, even a miss. Three nearer than every red at the end. Up to {max}.",
    pinball: "Ramps called and combined, letters, drops, multiball, jackpots. Up to {max}.",
    homerun: dealPinned("homerunPreV7") ? "Score runs; bonuses for home runs, a perfect streak and a good eye. Up to {max}." : dealPinned("homerunPreV8") ? "Score runs; bonuses for home runs, gap hits, a good eye and perfect contact. Up to {max}." : "Every run, hit and walk pays, and so does every out you have left. Up to {max}.",
    freekick: dealPinned("freekickPreV8") ? "Score goals; bonuses for targets, skill shots and five in a row. Up to {max}." : dealPinned("sportsPreGameplay") ? "Score goals; bonuses for top bins, under the wall, passes and five in a row. Up to {max}." : "16 a goal, and 10 more for each of the first four in a top corner. Up to {max}.",
    racing: dealPinned("racingPreAgreed") || dealPinned("racingPreFive") ? "Keep your average speed high; a bonus for each clean sector. Up to {max}." : "Up to 149 for how far you get, 150 for finishing, then up to 50 more for a fast time.",
    // Cards & Board (the arcade scoring standard from their first revision).
    freecell: "Move cards home, every one counts; bonuses for few moves and speed. Up to {max}.",
    tripeaks: "Clear the peaks; bonuses for a long run and for a clear with few stock cards. Up to {max}.",
    pokersquares: "Make poker hands in every line; a bonus for each made hand. Up to {max}.",
    fivehands: "Make poker hands in five rows and pick a column. Finishing quickly adds more. Up to {max}.",
    blockfall: "Clear rows: more at once pays more, and so do rows that fall into place. Up to {max}.",
    storm: dealPinned("arcadePreDifficulty") ? "Lasting pays up to 90, gold up to 90, and taking no hits 20 more. Up to {max}." : "Lasting pays up to 80, gold up to 90. See it out for 30 more, less 6 a hit. Up to {max}.",
    chargebank: "Energy secured, towards the run’s target. Up to {max}.",
    circuit: "Loops count most, then fresh wire, gold terminals and sparks left. Up to {max}.",
    downhill: dealPinned("downhillPreRace") ? "100 for reaching the finish, 60 for clean gates, the rest for your time. Up to {max}." : "Up to 149 for how far you get, 150 for finishing, then up to 50 more for a fast time.",
    slipstream: dealPinned("slipstreamPreAgreed") ? "Beat the five rivals; bonuses for drafting, slingshots and a fast race. Up to {max}." : dealPinned("arcadePreDifficulty") ? "Up to 149 for distance, 150 for finishing, then up to 50 for beating the fastest rival." : "Up to 120 for distance, 30 for finishing, then up to 50 for beating the fastest rival.",
    puckrush: dealPinned("puckrushPreAgreed") ? "Score your goals; bonuses for beating the keeper's read, speed and accuracy. Up to {max}." : "Score ten goals; a saved shot is worth half of one. More for a fast finish. Up to {max}.",
    vertigo: "Score the distance you roll: 150 at the gate, plus up to 50 for a quick finish. Up to {max}.",
    alleyroll: "Every ball scores where it lands: gold cup 24, pocket 20. Up to {max}.",
    goldrush: "A point for every point of gem value you bring back to the depot. Up to {max}.",
    stampede: "Gates, walls, clean passes and men picked up. Up to {max}.",
    bringdown: "Bring down every tower, one charge a block, homes safe, and be quick. Up to {max}.",
    touchdown: "Land all five pads, slow, level and central; then save fuel and time. Up to {max}.",
    onebolt: "Every robot in a blown hall pays; first bolts and time left add more. Up to {max}.",
    hitme: "Shoot down the ships. Most points are for ships a 21 takes, a few for lives. Up to {max}.",
    allrounder: "Five events, 40 points each for your best time, jump or throw. Up to {max}.",
    pastlives: "Cells pay the most; finish the last life for your shields and your time too. Up to {max}.",
    sender: "Send each ship its own missiles; bonuses for full houses and a whole city. Up to {max}.",
    swallow: "Eat worlds, skim six bigger than you, then swallow the sun, fast. Up to {max}.",
    flail: "Wreck every ship; most of it is speed, few throws and big cuts. Up to {max}.",
    divide: "Big cuts pay most; cages, gold beacons, time and lives left add more. Up to {max}.",
    reactor: "Make power, most in the gold; steady systems, clean alarms, no meltdown. Up to {max}.",
    // Changed 2 Jan 2027 (outpostRev 3): the base's health, enemies stopped, coins and early waves.
    outpost: "Keep the base healthy, stop every enemy, save coins and send waves early. Up to {max}.",
    pyramid: "Remove pairs of 13; every card counts, plus a clear, speed and pyramid pairs. Up to {max}.",
    nightshift: "Escape three floors with the gold; bonuses for speed and for never being seen. Up to {max}.",
    golfsol: "Clear the cards; bonuses for a full clear, speed and runs of four. Up to {max}.",
    rummy: "Combine your seven cards; go out in few turns for the bonus. Up to {max}.",
    muggins: "Score with the ends; bonuses for clearing your hand, speed and big plays. Up to {max}.",
    bubble: "Clear the reef; points for treasure chests and for using few shots. Up to {max}.",
    slice: "Slice food; bonuses for combos, gold fruit, bread and dodges; chillies cost. Up to {max}.",
    beat: "Hit notes on the beat; five choices pay up to 6 on Standard, 10 on Advanced. Up to {max}.",
    wavefront: "Five waves 130, gunship 20, mothership 40, speed 10. Up to {max}.",
    flip: "Get out of the cave for 150, and beat the clock for 50 more. Up to {max}.",
    junction: "Points for each car and bus through, ± for ambulances. Last the minute for 10 more.",
    inkbridge: "Pot every coin; points for little ink, clean plucks and finishing fast. Up to {max}.",
    burst: "Clear all five waves; clear speed adds 30, accuracy 10, lives kept 30. Up to {max}.",
    orbit: "Get far to score: 150 at the sun, plus up to 50 for a quick finish. Up to {max}.",
    snip: "Points for fruit fed and leaves; golden apples, few cuts and speed add more. Up to {max}.",
    swing: "Reach the flag for 150, and beat the clock for 50 more. Up to {max}.",
    // tiltRev 11 (3 Nov 2026): no gold stars; par times and a clean run.
    // tiltRev 15 (22 Dec 2026): mazes and par times only.
    tilt: "Finish the mazes; bonus points for beating each maze’s time. Up to {max}.",
    // btRev 11 (comebacks build 2): the Logic puzzle's line; the arcade stamps' behind their pin.
    balltrack: dealPinned("balltrackPreLogic") ? "Get marbles home; bonuses for gold marbles, combos and boosted marbles. Up to {max}." : dealsAgreed("balltrack") ? BALLTRACK_AGREED_INTRO : ballTrackLogicIntro(),
    swerve: "Fly the course for 150, and beat the clock for 50 more. Up to {max}.",
    dual: "The longer both runners survive, the more you score. The full minute is {max}.",
    steady: "Start on {max}. Touching the edge: lose 5.",
    ricochet: "Climb to score: 150 at the summit, plus up to 50 for a quick finish. Up to {max}.",
    rooftop: "The longer you last, the more you score. The full minute is {max}.",
    bastion: "Up to 150 for tank armour destroyed, 50 for the base’s health. Up to {max}.",
    hotfloor: arcadeOpen("each stage you survive"),
  };
}

/**
 * The SCORE lines, `{max}` filled with each game's round maximum (roundMax.ts), so a game raised
 * to 200 states its own top without touching this file.
 */
export const INTRO_SCORE: Record<PuzzleType, string> = liveRecord(() => {
  const templates = withLogicDec22Intro(introScoreTemplates());
  const filled = {} as Record<PuzzleType, string>;
  for (const type of Object.keys(templates) as PuzzleType[]) filled[type] = fillMax(templates[type], type);
  return filled;
});
