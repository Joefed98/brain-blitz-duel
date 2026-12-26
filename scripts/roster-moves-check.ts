/**
 * The three shelves and the kind rule (26 Dec 2026, docs/roster-moves-dec26.md):
 *  1. rooms dealt before: in the era before the moves, every deal is the one recorded on the tree before them;
 *  2. the shelves: a practice only game is playable and never dealt, a retired one is neither, Rummy Rush is dealt but never in Ranked;
 *  3. the kinds: every dealt game has exactly one, and no live deal puts two of a kind back to back.
 */
import { readFileSync } from "node:fs";
import {
  ACTIVE_PUZZLE_TYPES,
  PRACTICE_ONLY_TYPES,
  RANKED_OUT_TYPES,
  RETIRED_TYPES,
  isDealt,
  isPlayable,
  isRanked,
} from "../src/lib/duel/catalogue";
import { activeDealPins } from "../src/lib/duel/dealEra";
import { GAME_KINDS, gameKindOf, kindRepeats, type GameKind } from "../src/lib/duel/gameKinds";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { MIN_ROUNDS, ROOM_PICKS, ROOM_PRESETS, encodeRoomSettings, pickTypes, roundCap } from "../src/lib/duel/roomSettings";
import type { PuzzleType } from "../src/lib/duel/types";
import { RATED_CHOICES, RATED_FORMATS, matchSettings, typeFitsChoice } from "../src/lib/rated/matchmaking";
import { DEALS_FILE, PRE_MOVES, allDeals, digest, seedOf, type DealsRecord } from "./roster-moves-lib";

let failed = 0;
const ok = (cond: boolean, line: string) => {
  if (!cond) failed++;
  console.log(`${cond ? "ok  " : "FAIL"} ${line}`);
};
const names = (types: Iterable<string>) => [...types].map((t) => GAME_DISPLAY_NAMES[t as PuzzleType]).join(", ");

// 1. Rooms dealt before.
const record = JSON.parse(readFileSync(DEALS_FILE, "utf8")) as DealsRecord;
const before = allDeals(PRE_MOVES);
const live = allDeals(undefined);
ok(activeDealPins().length === 0, "nothing stays pinned after a deal in another era");
ok([...before.keys()].join() === Object.keys(record.groups).join(), `the same ${before.size} groups as the record`);
let same = 0;
for (const [name, was] of Object.entries(record.groups)) {
  const rooms = before.get(name) ?? [];
  if (rooms.length === was.rooms && digest(rooms) === was.sha) same += rooms.length;
  else ok(false, `${name}: deals differ from ${record.commit} (first room was ${was.first}, now ${rooms[0]})`);
}
const recorded = Object.values(record.groups).reduce((n, g) => n + g.rooms, 0);
ok(same === recorded, `before the moves: ${same} of ${recorded} deals are the ones recorded on ${record.commit}`);

// 2. The shelves.
ok([...PRACTICE_ONLY_TYPES].every((t) => isPlayable(t) && !isDealt(t)), `practice only, playable and not dealt: ${names(PRACTICE_ONLY_TYPES)}`);
ok([...RETIRED_TYPES].every((t) => !isPlayable(t) && !isDealt(t)), `${RETIRED_TYPES.size} retired games are neither`);
ok([...RANKED_OUT_TYPES].every((t) => isDealt(t) && !isRanked(t)), `dealt, but not in Ranked: ${names(RANKED_OUT_TYPES)}`);
ok(!isPlayable("wordslide"), "Slider is retired");
ok(["tower", "alleyroll", "truecolours"].every((t) => PRACTICE_ONLY_TYPES.has(t as PuzzleType)), "Hanoi, Ringer and True Colours are practice only");
ok(isRanked("sprint"), "Hundred Metres is dealt everywhere");

const dealtTypes = ACTIVE_PUZZLE_TYPES.filter(isDealt);
const seen = new Set<PuzzleType>();
let offShelf = 0;
let clashes = 0;
let deals = 0;
let shorter = 0;
for (const [name, rooms] of live) {
  const pools = name === "the picks' games";
  for (const types of rooms) {
    offShelf += types.filter((t) => !isDealt(t)).length;
    if (pools) continue;
    types.forEach((t) => seen.add(t));
    deals++;
    clashes += kindRepeats(types);
  }
}
ok(offShelf === 0, `no live deal, and no pick a host sees, holds a practice only or retired game (${offShelf})`);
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
      clashes += kindRepeats(types);
      if (!types.every((t) => typeFitsChoice(t, choice))) ok(false, `${format} ${choice}: ${types} doesn't fit its own choice`);
      if (dealRoomRounds(matchSettings(format, choice, false), { seed: seedOf(i) }).types.includes("rummy")) rummyElsewhere++;
    }
ok(rummyRanked === 0, `${ranked} ranked matches never deal Rummy Rush (${rummyRanked})`);
ok(rummyElsewhere > 0, `the same draws for a tournament do (${rummyElsewhere} matches)`);
ok(RATED_CHOICES.every((c) => !typeFitsChoice("rummy", c)), "a recorded run holding Rummy Rush is no ranked opponent");
ok(pickTypes("cards").includes("rummy"), "a room's Cards & Board still holds Rummy Rush");
ok(!encodeRoomSettings({ ...matchSettings("bo3", "mixed") }).some((t) => t.includes("ranked")), "the ranked mark is never stored");

// 3. The kinds.
const listed = (Object.keys(GAME_KINDS) as GameKind[]).flatMap((k) => [...GAME_KINDS[k].games] as PuzzleType[]);
ok(new Set(listed).size === listed.length, "no game has two kinds");
const none = dealtTypes.filter((t) => gameKindOf(t) === null);
ok(none.length === 0, `every dealt game has a kind${none.length ? `: not ${none}` : ""}`);
const extra = listed.filter((t) => !isDealt(t));
ok(extra.length === 0, `only dealt games have one${extra.length ? `: not ${extra}` : ""}`);
const page = readFileSync("docs/roster-moves-dec26.md", "utf8");
const missing = (Object.keys(GAME_KINDS) as GameKind[]).filter(
  (k) => !page.includes(`| ${GAME_KINDS[k].label} | ${[...GAME_KINDS[k].games].map((t) => GAME_DISPLAY_NAMES[t as PuzzleType]).join(", ")} |`),
);
ok(missing.length === 0, `the page's table is the one dealt${missing.length ? `: differs at ${missing}` : ""}`);

// One pick is the hardest room to keep apart, above all when the same players play it again (its last games are avoided):
// every pick and preset, at every round count, played over and over.
for (const [name, picks] of [...ROOM_PICKS.map((p) => [p, [p]] as const), ...ROOM_PRESETS.map((p) => [p.id, p.picks] as const)]) {
  let bad = 0;
  let rooms = 0;
  for (let rounds = MIN_ROUNDS; rounds <= roundCap(picks); rounds++) {
    let recent: PuzzleType[][] = [];
    for (let i = 0; i < 250; i++) {
      const types = dealRoomRounds({ picks: [...picks], rounds }, { seed: seedOf(i * 13 + rounds), recent }).types;
      recent = i % 5 === 4 ? [] : [types, ...recent].slice(0, 3);
      rooms++;
      bad += kindRepeats(types);
      if (types.length !== rounds || new Set(types).size !== types.length) shorter++;
    }
  }
  clashes += bad;
  ok(bad === 0, `${name}: ${rooms} rooms of ${MIN_ROUNDS} to ${roundCap(picks)} rounds, two of a kind back to back ${bad} times`);
}
ok(shorter === 0, "every room has all its rounds and no game twice");
ok(clashes === 0, `${deals} live deals of every sort: two of a kind back to back ${clashes} times`);
console.log(failed ? `FAIL: ${failed}` : "PASS roster-moves-check");
process.exit(failed ? 1 : 0);
