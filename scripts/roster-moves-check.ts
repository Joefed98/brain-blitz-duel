/**
 * The three shelves (26 Dec 2026, docs/roster-moves-dec26.md): a practice only game is playable and never dealt, a retired one
 * is neither (Rummy Rush, out of Ranked first, joined them on 31 Dec 2026). Every way rounds are chosen is dealt on fixed seeds.
 *
 * And the Ranked roster (1 Jan 2027, docs/rated/roster-jan1.md): Ranked deals its games and no other, each about as often, with no
 * category twice; the games that left are dealt everywhere else; and a match dealt before the roster is still rated.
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
import { RANKED_ROSTER } from "../src/lib/duel/rankedRoster";
import { pickRoundOrder } from "../src/lib/duel/selection";
import type { PuzzleCategory, PuzzleType } from "../src/lib/duel/types";
import { checkMatch, gameCategory, gamePool } from "../src/lib/rated/match";
import { FORMAT_GAMES, RATED_CHOICES, RATED_FORMATS, RATED_SWITCHES, enoughGames, matchSettings, openOptions, ratedOptionRefusal, typeFitsChoice } from "../src/lib/rated/matchmaking";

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
ok(PRACTICE_ONLY_TYPES.has("tightfit"), "Tight Fit, new on 27 Dec 2026, starts practice only");
ok(isDealt("onematch") && isRanked("onematch"), "One Match is dealt everywhere, Ranked included (Joe, 1 Jan 2027)");
ok(["onebolt", "hitme"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "One Bolt and Hit Me are practice only (27 Dec 2026)");
ok(["pastlives", "sender"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "Past Lives and Return to Sender are practice only"); // Joe, 27 Dec 2026
ok(PRACTICE_ONLY_TYPES.has("allrounder"), "All-Rounder, new on 2 Jan 2027, starts practice only");
// Joined the shelf when they were added (Joe, 27 Dec 2026).
ok(PRACTICE_ONLY_TYPES.has("flail") && !isRanked("flail"), "Flail is practice only");
ok(isDealt("sprint") && !isRanked("sprint"), "Hundred Metres is dealt everywhere but Ranked");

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

/* The Ranked roster */
// Joe's list by name (1 Jan 2027, with Regions for Loopline), so a slip in an id shows.
const JOES = [
  "Roundabout", "Strikeout", "Swapword", "Exact", "Counterweight", "Ballpark", "Ascend", "Bonk", "Labyrinth", "Matchmaker", "Common Ground", "Pipeline",
  "Tessellate", "Trio", "Gridlock", "Crowns", "One Match", "Shikaku", "Colour Flood", "Safe Cracker", "Box Six", "Mosaic", "Minefield", "Regions",
  "Hover", "Breaker", "Rally", "Blockzone", "Pinball", "Meteor", "Wavefront", "Cue Ball", "Curl Champ", "Downhill", "Slipstream", "Puck Rush", "Apex",
  "Free Cell", "Summit", "Grappler", "Moon Climb", "Orbit", "Vertigo", "Swerve", "Gemstone", "Coral Pop", "The Storm", "The Divide", "Circuit Duel",
];
const rankedNow = ACTIVE_PUZZLE_TYPES.filter(isRanked);
ok(rankedNow.map((t) => GAME_DISPLAY_NAMES[t]).sort().join() === [...JOES].sort().join(), `Ranked is Joe's ${JOES.length} games (${rankedNow.length})`);
ok(new Set(RANKED_ROSTER).size === RANKED_ROSTER.length && RANKED_ROSTER.every(isDealt), "the roster names each game once, and every one is dealt");
ok((["wordthief", "fences"] as const).every((t) => isDealt(t) && !isRanked(t)), "Word Thief and Loopline are dealt everywhere but Ranked");
const perCategory = new Map<string, number>();
for (const t of rankedNow) perCategory.set(gameCategory(t)!, (perCategory.get(gameCategory(t)!) ?? 0) + 1);
ok(perCategory.size === 11 && [...perCategory.values()].every((n) => n >= 2), `every rating category keeps games: ${[...perCategory].map(([c, n]) => `${c} ${n}`).join(", ")}`);
RANKED_OUT_TYPES.add("hover");
ok(!isRanked("hover") && isDealt("hover") && !typeFitsChoice("hover", "arcade"), "RANKED_OUT_TYPES still takes a roster game out of Ranked");
RANKED_OUT_TYPES.delete("hover");
ok(isRanked("hover"), "and gives it back");

for (const choice of ["mixed", "puzzles", "arcade"] as const) {
  const times = new Map<PuzzleType, number>();
  let twice = 0;
  for (let i = 0; i < 6000; i++) {
    const { types, picks } = dealRoomRounds(matchSettings("bo3", choice), { seed: seedOf(i) });
    if (types.length !== 3 || new Set(types).size !== 3 || new Set(picks).size !== 3) twice++;
    for (const t of types) times.set(t, (times.get(t) ?? 0) + 1);
  }
  const offered = rankedNow.filter((t) => typeFitsChoice(t, choice));
  const counts = offered.map((t) => times.get(t) ?? 0);
  ok(twice === 0, `${choice}: three games from three categories, every time (${twice})`);
  ok(times.size === offered.length && Math.max(...counts) <= 2 * Math.min(...counts), `${choice}: all ${offered.length} games come up, none more than twice as often as another (${Math.min(...counts)} to ${Math.max(...counts)} of 6000)`);
}
const allOn = { ...RATED_SWITCHES, formats: Object.fromEntries(RATED_FORMATS.map((f) => [f, true])), choices: Object.fromEntries(RATED_CHOICES.map((c) => [c, true])) } as typeof RATED_SWITCHES;
const few = RATED_CHOICES.filter((c) => !enoughGames("bo3", c));
ok(few.join() === "speed,cards" && few.every((c) => ratedOptionRefusal("bo3", c, allOn) !== null && !openOptions(allOn).choices.includes(c)), `a category with too few games for a best of 3 is not offered, even switched on: ${few.join(", ")}`);
ok(RATED_FORMATS.every((f) => RATED_CHOICES.every((c) => {
  const played = Array.from({ length: 60 }, (_, i) => dealRoomRounds(matchSettings(f, c), { seed: seedOf(i) }).types);
  return !enoughGames(f, c) || played.every((types) => types.length === FORMAT_GAMES[f] && new Set(types).size === types.length);
})), "every format and choice with enough games deals all its rounds, no game twice");

// Two players and a match dealt before the roster, on games Ranked has since let go.
const [me, them] = ["00000000-0000-4000-8000-0000000000a1", "00000000-0000-4000-8000-0000000000b2"];
const NOW = 1_798_800_000_000;
const left = ACTIVE_PUZZLE_TYPES.filter((t) => isDealt(t) && !isRanked(t));
const refused = left.filter((t) => {
  const game = { type: t, pool: gamePool(t)!, category: gameCategory(t)!, version: "classic", signature: "x", scores: { [me]: 180, [them]: 120 } };
  try {
    return !checkMatch({
      matchId: "20000000-0000-4000-8000-000000000001", format: { kind: "duel", bestOf: 3 }, choice: gamePool(t)!, finishedAtMs: NOW,
      players: [{ playerId: me, side: "live" }, { playerId: them, side: "live" }], games: [game, game],
    } as never, NOW).ok;
  } catch {
    return true;
  }
});
ok(refused.length === 0, `a match already dealt with any of the ${left.length} games outside the roster is still rated (refused: ${names(refused) || "none"})`);
console.log(failed ? `FAIL: ${failed}` : "PASS roster-moves-check");
process.exit(failed ? 1 : 0);
