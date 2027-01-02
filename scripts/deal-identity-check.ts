/**
 * B4 (docs/audit-nov-2026/architecture.md): what a game deals is decided in one place, generate.server.ts
 * `generatePuzzle` (its base stamps, then DEAL_LAYERS in order), with every check's era switch in dealEra.ts and the
 * dealt signature in dealSignature.ts. Proves:
 *   1. every game deals exactly what main dealt before the move (scripts/fixtures/deal-identity.json.gz, recorded on
 *      main 318fd42 by scripts/deal-identity-record.ts): 6 seeds banked and live with nothing pinned, then each of the
 *      23 old pinX switches on its own, three pins together and two pinned score revisions on 2 seeds, and 16 whole
 *      rooms (buildRoomPuzzles: round order, stamps, each round in its context), all digested with key order kept;
 *   2. explicit DealOptions (`generatePuzzle(type, context, { pins })`, `withDealOptions`) deal exactly what the old
 *      pin did, and leave nothing pinned after, even on a throw;
 *   3. the dealt signature: dealtSignature(type) and LIVE_DEAL are each game's live stamps (the deal with nothing
 *      pinned, on three seeds), and no pin is left on.
 * Whole run ~6 min; CI runs it in four parts (`--part=k/4`, ~90 s each).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { FIXTURE, PIN_VARIANTS, POST_RECORDING_PINS, SEEDS, TYPES, dealDigest, roomDigests, variantDigests, type DealIdentity } from "./deal-identity-lib";
import { DEAL_PIN_NAMES, activeDealPins, setDealPin, withDealOptions, type DealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { LIVE_DEAL, dealtSignature, parseSignature, stampSignature } from "../src/lib/duel/dealSignature";
import { currentPracticeStamp } from "../src/lib/duel/practiceStamps";
import { DEAL_LAYERS, generatePuzzle } from "../src/lib/duel/generate.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { withSeededRandom } from "../src/lib/duel/random";

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string) {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
}

const fixture = JSON.parse(gunzipSync(readFileSync(FIXTURE)).toString()) as DealIdentity;

/** The explicit options standing for each old pin (the score-revision pins and the combined one included). */
const OPTIONS_FOR: Record<string, DealOptions> = {
  ...Object.fromEntries(DEAL_PIN_NAMES.map((p) => [p, { pins: [p] }])),
  "preStandard+preTopup+preDepth": { pins: ["preStandard", "preTopup", "preDepth"] },
  scoreRev1: { puzzleScoreRev: 1 },
  scoreRev2: { puzzleScoreRev: 2 },
};

type Task = { name: string; run: () => void };
const tasks: Task[] = [];

// 1. Identity with main, one task per variant.
for (const [name, pin] of [["live", null] as const, ...Object.entries(PIN_VARIANTS)]) {
  tasks.push({
    name: `deals ${name}`,
    run: () => {
      const got: Record<string, string> = {};
      variantDigests(name, pin, pin ? SEEDS.pinSeeds : SEEDS.liveSeeds, got);
      const keys = Object.keys(fixture.deals).filter((k) => k.startsWith(`${name}|`));
      const diffs = keys.filter((k) => got[k] !== fixture.deals[k]);
      for (const k of diffs.slice(0, 8)) console.log(`  differs: ${k}`);
      ok(keys.length === TYPES.length * 2 * (pin ? SEEDS.pinSeeds : SEEDS.liveSeeds).length && Object.keys(got).length === keys.length, `${name}: ${keys.length} deals recorded, ${Object.keys(got).length} dealt`);
      ok(diffs.length === 0, `${name}: every deal identical to main (${diffs.length} differ)`);
      ok(activeDealPins().length === 0, `${name}: nothing left pinned (${activeDealPins().join(", ")})`);
    },
  });
}
tasks.push({
  name: "rooms",
  run: () => {
    const got = roomDigests(SEEDS.roomSeeds);
    const diffs = Object.keys(fixture.rooms).filter((k) => got[k] !== fixture.rooms[k]);
    ok(Object.keys(fixture.rooms).length === SEEDS.roomSeeds.length && diffs.length === 0, `rooms: ${SEEDS.roomSeeds.length} whole rooms identical to main (${diffs.length} differ)`);
  },
});

// 2. Explicit options deal exactly what the old pins did.
// Changed with Joe's approval, 13 Nov 2026: minesPreLogic is newer than main's recording and every deal here already
// pins it (deal-identity-lib.ts dealDigest), so it has no recorded variant of its own.
// Changed with Joe's approval, 15 Nov 2026 (routine consequence of the game review fixes' Brimful measureRev 4): the
// same for preGameReviewNov15 (POST_RECORDING_PINS).
const optionNames = Object.keys(OPTIONS_FOR).filter((name) => !(POST_RECORDING_PINS as readonly string[]).includes(name));
for (let half = 0; half < 2; half++) {
  tasks.push({
    name: `options ${half + 1}/2`,
    run: () => {
      for (const name of optionNames.filter((_, i) => i % 2 === half)) {
        const seed = SEEDS.pinSeeds[0]!;
        let diffs = 0;
        for (const type of TYPES) {
          if (dealDigest(type, seed, true, OPTIONS_FOR[name]) !== fixture.deals[`${name}|${type}|${seed}|b`]) diffs++;
        }
        ok(diffs === 0, `options ${name}: every game deals as the old pin did (${diffs} differ)`);
        ok(activeDealPins().length === 0, `options ${name}: nothing pinned after the call`);
      }
    },
  });
}
tasks.push({
  name: "options rules",
  run: () => {
    // Options replace what is pinned for the call, then restore it.
    const prev = setDealPin("preStandard", true);
    const inner = withDealOptions({ pins: ["preTopup"] }, () => activeDealPins().join(","));
    ok(inner === "preTopup", `options pin exactly their eras (${inner})`);
    ok(activeDealPins().join(",") === "preStandard", "the check's own pin is back after the call");
    setDealPin("preStandard", prev);
    try {
      withDealOptions({ pins: ["preDepth"], puzzleScoreRev: 1 }, () => {
        throw new Error("boom");
      });
    } catch {
      /* expected */
    }
    ok(activeDealPins().length === 0, "nothing left pinned after a throw");
    ok(withDealOptions(undefined, () => 7) === 7 && withDealOptions({}, () => 8) === 8, "no options run as they are");
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the 15 Nov 2026 layers: notesFree and the game
    // review fixes' gameReviewNov15).
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Number overhaul): numberOverhaul last.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul): its patternNov15 layer.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Word overhaul): its layer, wordOverhaul, last.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Attention overhaul): attentionOverhaul.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Speed overhaul's speedOverhaul layer).
    // Changed with Joe's approval, 16 Nov 2026 (routine: puzzle train combine).
    // Changed with Joe's approval, 22 Nov 2026 (D2): its layers pyramidPartial and ballparkBullseyes.
    // Changed with Joe's approval, 22 Nov 2026 (routine consequence of D4's Topsy-Turvy gravityRev 9): its layer, topsyLine, last.
    // Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): its layers d3Speed and d3Maze, last.
    ok(DEAL_LAYERS.map((l) => l.name).join(" ") === "standard pipesPlaced puzzleNotes parMoves operatorGaps partialCredit wordNov7 notesFree gameReviewNov15 logicOverhaul1 logic2 numberOverhaul patternNov15 wordOverhaul attentionOverhaul speedOverhaul pyramidPartial ballparkBullseyes topsyLine d3Speed tenfallAgreed whackAgreed clayAgreed d3Maze wordStar attentionRedesign patternDec14 numberRedesign wordRedesign regionsGiven towerScatter floodWide killerSudoku ringsGears patternDec22 logicDeadline logicDec22 puzzlesB", "the layers in their order"); // Changed under Joe's rule of 24 Dec 2026 (the layers added since; the older ones in their order) // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's)
    const names = new Set<DealPin>(DEAL_PIN_NAMES);
    // Changed with Joe's approval, 13 Nov 2026: Minefield's minesPreLogic is the 24th era switch.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the 15 Nov 2026 era switches preNotesFree and
    // preGameReviewNov15): 26.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul): preLogicOverhaul1, 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul): preLogic2 is the 27th.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Number overhaul): preNumberOverhaul is the 27th.
    // Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): the levels' check-only pins
    // preBalanceLevels, preMeasureLevels, preCheckoutLevels and preKakuroLevels make 31.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul): prePatternNov15, 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Word overhaul's era switch preWordOverhaul): 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Attention overhaul): 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Speed overhaul's preSpeedOverhaul): 27.
    // Changed with Joe's approval, 16 Nov 2026 (routine: puzzle train combine): main's 26 plus the trains' 11 make 37.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): preRetro, 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): orbitPreGrace (orbitRev 15), 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): flipPreGrace (flipRev 13) and
    // skylinePreLives (skylineRev 11), 29.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): ricoPreBig (ricoRev 4), 30.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): swingPreBig (swingRev 18), 31.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): orbitPreBig (orbitRev 16), 32.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): bastionPreLevels (bastionRev 4), 33.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul: bubblePreFast, inkPreHills and
    // Gemstone's matchupPreIce2): 29.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Crazy Golf overhaul's minigolfPreCourse): 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Home Run and Top Bins overhaul's era switch
    // sportsPreOverhaul, stage 1 approved at 72b7b38f): 27.
    // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Sports overhaul): racingPreCircuits, 27.
    // Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): preRetro, the Action overhaul's seven,
    // the Strategy overhaul's three, Crazy Golf's minigolfPreCourse, Home Run / Top Bins' sportsPreOverhaul and the
    // Sports overhaul's racingPreCircuits, 40.
    // Changed with Joe's approval, 16 Nov 2026 (routine: arcade train combine): the puzzle train's 37 and the arcade
    // train's 14 more (40 less main's 26) make 51.
    // Changed with Joe's approval, 22 Nov 2026 (D2): the era switches prePyramidPartial and preBallparkBullseyes.
    // Changed with Joe's approval, 22 Nov 2026 (routine consequence of D4's Topsy-Turvy gravityRev 9): preTopsyLine after D2's two, 54.
    // Changed with Joe's approval, 22 Nov 2026 (D3, re-applied after D2 and D4): the era switches preD3Speed and preD3Maze, 56.
    // Changed with Joe's approval, 22 Nov 2026 (D2's two pins: 53) and 23 Nov 2026 (routine consequence of D5's five stamps:
    // ricoPreMid, burstPreSmall, wavPreWide, skylinePreCount and orbitPreLost). The era count is shared with D1–D4 and D6;
    // whichever merges later re-applies it (re-applied on main, 26 Nov 2026: 53 + 5 = 58).
    // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): swingPreLadder, 59.
    // Changed with Joe's approval, 26 Nov 2026, second set (D5's bastionPreLadder, beatPreLanes, blockfallPreLevels, hoverPreFit, snakePreLadder and rallyPreLadder): 65.
    // Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's brkRev 13, pinRev 9 and flipRev 14): breakerPreLadder, pinballPreLadder and flipPreLadder, 68.
    // Changed with Joe's approval, 27 Nov 2026 (re-applied against main at the 27 Nov merge: main's 57, then D5's fifteen pins): 72.
    // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): fivehandsPre128, poolPreFifth and tiltPreThree.
    // Changed with Joe's approval, 23 Nov 2026 (D6: freecellPrePar98, tripeaksPreEase, racingPreFive and d6PreLevels).
    // Changed with Joe's approval, 23 Nov 2026 (D6: pyramidPreSpeed22). D2's and D6's switches together (Joe, 23 Nov 2026:
    // the era count is shared and whichever merges later re-applies it), 61.
    // Changed with Joe's approval, 27 Nov 2026 (D6: matchupPreD6), 62.
    // Changed with Joe's approval, 26 Nov 2026 (re-applied against main at the 27 Nov merge: D1's after D2's, D4's and D3's); D6's nine (23 and 27 Nov 2026) re-applied on top at D6's merge of main, 27 Nov 2026, 66.
    // Changed with Joe's approval, 27 Nov 2026 (D6: balltrackPreD6, inkPreD6, minigolfPreD6), 69.
    // Changed with Joe's approval, 27 Nov 2026 (D6's twelve re-applied on top of D5's at D6's merge of main after #485): 72 + 12 = 84.
    // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): breakerPreOvercharge, 85.
    // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15): matchupPreOvercharge, 86.
    // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13): skylinePreOvercharge, 87.
    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps): snakePreOvercharge, blockfallPreOvercharge, hoverPreOvercharge, burstPreOvercharge, wavPreOvercharge, 92.
    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps): pinballPreOvercharge, rallyPreOvercharge, beatPreOvercharge, crossPreOvercharge, 96.
    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): ricoPreOvercharge, bastionPreOvercharge, orbitPreOvercharge, bubblePreOvercharge, balltrackPreOvercharge, 101.
    // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongPreOvercharge, tripeaksPreOvercharge, pyramidPreOvercharge, clayPreOvercharge, whackPreOvercharge, 106.
    ok(names.size === 259, `259 era switches (${names.size})`); // 258 before preLevelPace2 (2 Jan 2027, routine consequence of paceRev 2). 257 before vertigoPreLevels (2 Jan 2027, routine consequence of vertigoRev 5). 255 before hoverPreLevels and swervePreLevels (2 Jan 2027, routine consequence of hoverRev 18 and swerveRev 8). 253 before arcadePreDifficulty and downhillPreLevels (2 Jan 2027, routine consequence of the arcade difficulty pass and downhillRev 6). 252 before preLevelPace (2 Jan 2027, routine consequence of paceRev 1). 251 before roomPreDraft (2 Jan 2027, routine consequence of bans and picks in rooms). 250 before roomPreJan2Games (2 Jan 2027, rooms deal four more games). 249 before swervePreSight (2 Jan 2027, routine consequence of swerveRev 7). 248 before bubblePreShots (2 Jan 2027, routine consequence of bubbleRev 17). 247 before outpostPreValleys (2 Jan 2027, routine consequence of outpostRev 3). 246 before swingPreForest (2 Jan 2027, routine consequence of swingRev 24). 245 before skylinePreThrow (1 Jan 2027, routine consequence of skylineRev 16). 244 before slipstreamPreDive (2 Jan 2027, routine consequence of slipstreamRev 3). 237 before circuitPreSplit (1 Jan 2027). 237 before chargebankPreCatch (1 Jan 2027, routine consequence of bankRev 4). Changed 1 Jan 2027 (routine consequence of inkRev 22): 237 before inkPrePluck. 237 before senderPreVolley (1 Jan 2027, senderRev 3, approved with the build). 237 before flailPreThrow (1 Jan 2027, routine consequence of flailRev 3). 238 since 1 Jan 2027: flipPreRace (Roofbound, flipRev 19; was 237). 232 before downhillPreRace (31 Dec 2026). Changed 31 Dec 2026 (routine consequence of hoverRev 17: hoverPreSkim; was 232). Changed under Joe's rule of 24 Dec 2026 (was 106; 215 before swingPreHero, ricoPreHero and clayPreBody; 218 before orbitPreCraft; 219 before #970's roomPreJoulzFinal; 220 before #989; 221 before #990; 222 before #991; 228 before #992; 232 before swervePreRace; 232 before vertigoPreRoll; 236 before snakePreRush; 237 before dividePreCage, 1 Jan 2027)
  },
});

// 3. The dealt signature.
tasks.push({
  name: "signature",
  run: () => {
    let wrong = 0;
    for (const type of TYPES) {
      for (const seed of SEEDS.liveSeeds.slice(0, 3)) {
        const sig = stampSignature(splitPuzzle(withSeededRandom(seed, () => generatePuzzle(type, { unblockRow: null, bankSeed: seed }))).pub);
        if (sig !== dealtSignature(type)) {
          wrong++;
          console.log(`  ${type}: deals "${sig}", signature "${dealtSignature(type)}"`);
        }
      }
      if (currentPracticeStamp(type) !== dealtSignature(type)) wrong++;
      if (stampSignature(LIVE_DEAL[type] ?? {}) !== dealtSignature(type)) wrong++;
    }
    ok(wrong === 0, `every game's dealt signature, practice stamp and LIVE_DEAL agree with its live deal (${wrong} wrong)`);
    ok(Object.keys(LIVE_DEAL).length === TYPES.length, `LIVE_DEAL lists every game (${Object.keys(LIVE_DEAL).length} of ${TYPES.length})`);
    ok(JSON.stringify(parseSignature("aRev=2 speedPar=1")) === '{"aRev":2,"speedPar":1}' && JSON.stringify(parseSignature("")) === "{}", "parseSignature");
    ok(dealtSignature("not-a-game") === "", "an unknown id has no signature");
  },
});

const partArg = process.argv.find((a) => a.startsWith("--part="));
const [k, n] = partArg ? partArg.slice(7).split("/").map(Number) : [1, 1];
const mine = tasks.filter((_, i) => i % n! === k! - 1);
for (const task of mine) {
  const started = Date.now();
  task.run();
  console.log(`  ${task.name}: ${Date.now() - started} ms`);
}

console.log(failures.length ? `FAIL: ${failures.length} of ${checks} checks failed` : `deal-identity-check${partArg ? ` ${k}/${n}` : ""}: ${checks} passed`);
process.exit(failures.length ? 1 : 0);
