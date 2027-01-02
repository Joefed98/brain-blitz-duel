/**
 * The three shelves (26 Dec 2026, docs/roster-moves-dec26.md): a practice only game is playable and never dealt, a retired one
 * is neither (Rummy Rush, out of Ranked first, joined them on 31 Dec 2026). Every way rounds are chosen is dealt on fixed seeds.
 */
import {
  ACTIVE_PUZZLE_TYPES,
  PRACTICE_ONLY_TYPES,
  RANKED_OUT_TYPES,
  RETIRED_TYPES,
  isDealt,
  isPlayable,
  isRanked,
} from "../src/lib/duel/catalogue";
import { challengeRoundOrder } from "../src/lib/duel/challenge.server";
import { dailyRoundOrder } from "../src/lib/duel/daily.server";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { MIN_ROUNDS, ROOM_PICKS, encodeRoomSettings, pickTypes, roundCap, type RoomPick } from "../src/lib/duel/roomSettings";
import { pickRoundOrder } from "../src/lib/duel/selection";
import type { PuzzleCategory, PuzzleType } from "../src/lib/duel/types";
import { RATED_CHOICES, RATED_FORMATS, matchSettings, typeFitsChoice } from "../src/lib/rated/matchmaking";

let failed = 0;
const ok = (cond: boolean, line: string) => {
  if (!cond) failed++;
  console.log(`${cond ? "ok  " : "FAIL"} ${line}`);
};
const names = (types: Iterable<string>) => [...types].map((t) => GAME_DISPLAY_NAMES[t as PuzzleType]).join(", ");
/** Seed n: spread over all 32 bits, as newRoomSeed's are. */
const seedOf = (n: number): number => Math.imul(n + 1, 0x9e37_79b1) >>> 0;
const subsets = <T>(list: readonly T[]): T[][] =>
  Array.from({ length: 2 ** list.length - 1 }, (_, i) => list.filter((_, k) => (i + 1) & (1 << k)));

ok([...PRACTICE_ONLY_TYPES].every((t) => isPlayable(t) && !isDealt(t)), `practice only, playable and not dealt: ${names(PRACTICE_ONLY_TYPES)}`);
ok([...RETIRED_TYPES].every((t) => !isPlayable(t) && !isDealt(t)), `${RETIRED_TYPES.size} retired games are neither`);
ok([...RANKED_OUT_TYPES].every((t) => isDealt(t) && !isRanked(t)), `dealt, but not in Ranked: ${names(RANKED_OUT_TYPES)}`);
ok(!isPlayable("wordslide"), "Slider is retired");
ok(["rummy", "touchdown", "swallow", "bintoss", "freekick", "homerun", "alleyroll", "stampede", "bringdown", "reactor"].every((t) => RETIRED_TYPES.has(t as PuzzleType) && !PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "the ten of 31 Dec 2026 are retired, and not practice only");
ok(["tower", "truecolours"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "Hanoi and True Colours are practice only");
ok(PRACTICE_ONLY_TYPES.has("blowfirst"), "Who Blows First starts as practice only (Joe, 27 Dec 2026)");
// Fragile and Bring It Down (Joe, 27 Dec 2026): new games, practice only for now.
ok(PRACTICE_ONLY_TYPES.has("fragile"), "Fragile is practice only");
ok(["onematch", "tightfit"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "One Match and Tight Fit, new on 27 Dec 2026, start practice only");
ok(["onebolt", "hitme"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "One Bolt and Hit Me are practice only (27 Dec 2026)");
ok(["pastlives", "sender"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "Past Lives and Return to Sender are practice only"); // Joe, 27 Dec 2026
// Joined the shelf when they were added (Joe, 27 Dec 2026).
ok(PRACTICE_ONLY_TYPES.has("flail") && !isRanked("flail"), "Flail is practice only");
ok(isRanked("sprint"), "Hundred Metres is dealt everywhere");

const seen = new Set<PuzzleType>();
let deals = 0;
let offShelf = 0;
let short = 0;
let seed = 0;
const deal = (types: readonly PuzzleType[], rounds?: number) => {
  deals++;
  offShelf += types.filter((t) => !isDealt(t)).length;
  if (rounds !== undefined && (types.length !== rounds || new Set(types).size !== rounds)) short++;
  types.forEach((t) => seen.add(t));
};
for (const picks of subsets<RoomPick>(ROOM_PICKS)) {
  offShelf += picks.flatMap((p) => pickTypes(p, picks)).filter((t) => !isDealt(t)).length;
  for (const joulz of [undefined, true, false]) {
    const cap = roundCap(picks, joulz);
    for (const rounds of new Set([MIN_ROUNDS, Math.min(6, cap), cap]))
      deal(dealRoomRounds({ picks, rounds, ...(joulz === undefined ? {} : { joulz }) }, { seed: seedOf(seed++) }).types, rounds);
  }
}
for (const categories of subsets<PuzzleCategory>(["word", "number", "speed", "attention", "pattern", "logic", "arcade"])) {
  for (let i = 0; i < 8; i++) deal(pickRoundOrder({ categories, seed: seedOf(seed++) }));
  for (const rounds of [3, 5, 10]) deal(challengeRoundOrder(categories, rounds, seedOf(seed++)));
}
for (const kind of ["puzzle", "arcade"] as const) for (let i = 0; i < 730; i++) deal(dailyRoundOrder(kind, seedOf(seed++), []));
const dealtTypes = ACTIVE_PUZZLE_TYPES.filter(isDealt);
ok(offShelf === 0, `${deals} deals, and the picks a host sees, never hold a practice only or retired game (${offShelf})`);
ok(short === 0, `every room has all its rounds and no game twice (${short})`);
ok(dealtTypes.every((t) => seen.has(t)), `all ${dealtTypes.length} dealt games turn up`);

let rummyRanked = 0;
let rummyElsewhere = 0;
let ranked = 0;
for (const format of RATED_FORMATS)
  for (const choice of RATED_CHOICES)
    for (let i = 0; i < 150; i++) {
      const types = dealRoomRounds(matchSettings(format, choice), { seed: seedOf(i) }).types;
      ranked++;
      rummyRanked += types.filter((t) => !isRanked(t)).length;
      if (!types.every((t) => typeFitsChoice(t, choice))) ok(false, `${format} ${choice}: ${types} doesn't fit its own choice`);
      if (dealRoomRounds(matchSettings(format, choice, false), { seed: seedOf(i) }).types.includes("rummy")) rummyElsewhere++;
    }
ok(rummyRanked === 0, `${ranked} ranked matches never deal Rummy Rush (${rummyRanked})`);
ok(rummyElsewhere === 0, `nor do the same draws for a tournament (${rummyElsewhere} matches)`);
ok(RATED_CHOICES.every((c) => !typeFitsChoice("rummy", c)), "a recorded run holding Rummy Rush is no ranked opponent");
ok(!isPlayable("rummy") && !pickTypes("cards").includes("rummy"), "Rummy Rush is retired, and out of a room's Cards & Board");
ok(!encodeRoomSettings({ ...matchSettings("bo3", "mixed") }).some((t) => t.includes("ranked")), "the ranked mark is never stored");
console.log(failed ? `FAIL: ${failed}` : "PASS roster-moves-check");
process.exit(failed ? 1 : 0);
