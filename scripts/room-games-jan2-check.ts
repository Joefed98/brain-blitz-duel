/**
 * room-games-jan2-check (2 Jan 2027, Joe; docs/roster-moves-dec26.md section 11): Hit Me, Past Lives, Return to Sender and Flail
 * left the practice only shelf, so rooms deal them, and a room made before that deals exactly as it did.
 *
 *  1. New rooms: each of the four turns up in the category it belongs to, about as often as that category's other games, on the
 *     stamp its generator deals today.
 *  2. Rooms made before (every stored form: settings with and without `groups:2`, the Joulz switch and a level, and the older plain
 *     category lists): over many seeds, with and without the host's last room, every deal is the one the old shelves give, which are
 *     put back here to compare. Their round counts, caps and estimated minutes too, and the formats' deals.
 *  3. The era itself: a saved room carries `games:2`, an old one never does, saving or starting a new room from an old one's settings
 *     moves it on, and reading or dealing an old room (even one that throws) leaves nothing pinned for the next.
 *  4. Ranked: none of the four is ever dealt, and every match is the one the old shelves give.
 *
 *   bun scripts/room-games-jan2-check.ts [--dump=<file>] (the old rooms' and Ranked's deals in full, to compare two commits)
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import * as catalogue from "../src/lib/duel/catalogue";
import { normaliseCategories } from "../src/lib/duel/categories";
import * as era from "../src/lib/duel/dealEra";
import { GAME_DISPLAY_NAMES } from "../src/lib/duel/gameNames";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { dealFormat } from "../src/lib/duel/roomFormats/deal";
import type { RoomFormat } from "../src/lib/duel/roomFormats/format";
import * as rooms from "../src/lib/duel/roomSettings";
import { rememberedSettings } from "../src/lib/duel/roomSettings.server";
import { pickRoundOrder } from "../src/lib/duel/selection";
import type { PuzzleCategory, PuzzleType } from "../src/lib/duel/types";
import { RATED_CHOICES, RATED_FORMATS, enoughGames, matchSettings } from "../src/lib/rated/matchmaking";

const { ROOM_PICKS, encodeRoomSettings, readRoomSettings } = rooms;
/** As the room's start deals it (duel.functions.ts); a commit from before the era has no `inRoomsEra`. */
const inRoomsEra: typeof rooms.inRoomsEra = rooms.inRoomsEra ?? ((_s, fn) => fn());

const seedOf = (n: number): number => Math.imul(n + 1, 0x9e37_79b1) >>> 0;
const CATEGORIES: PuzzleCategory[] = ["logic", "pattern", "speed", "attention", "word", "number", "arcade"];
const MIXED = ["word", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"];
const PICKS: readonly (readonly string[])[] = [
  ...ROOM_PICKS.map((p) => [p]),
  MIXED,
  [...ROOM_PICKS],
  ["word", "number", "speed", "attention", "pattern", "logic"],
  ["retro", "sports", "cards", "action", "strategy"],
  ["retro", "action"],
  ["cards", "action"],
  ["retro", "cards"],
  ["word", "retro", "cards", "action"],
  ["logic", "action", "strategy"],
];
/** Every stored form a room made before 2 Jan 2027 can have. */
const OLD_ROOMS: readonly (readonly string[])[] = [
  ...PICKS.flatMap((picks) =>
    [3, 6, 9, 12].flatMap((n) => [
      [...picks, `rounds:${n}`],
      [...picks, `rounds:${n}`, "groups:2"],
      [...picks, `rounds:${n}`, "groups:2", "joulz:final"],
      [...picks, `rounds:${n}`, "groups:2", "joulz:off"],
    ]),
  ),
  ...["easy", "hard", "expert"].map((l) => ["cards", "action", "rounds:6", "groups:2", "joulz:final", `level:${l}`]),
  ["action", "rounds:6", "groups:2", "joulz:off", "party:on"],
  // Before room settings: a plain category list, and none at all.
  ["arcade"],
  ["word", "arcade"],
  [...CATEGORIES],
  ["logic", "pattern", "speed", "attention", "word", "arcade"],
  ["word", "memory", "arcade"],
  [],
];
const FORMATS: RoomFormat[] = [
  { mode: "knockout", extras: [] },
  { mode: "classic", extras: ["veto"] },
  { mode: "classic", extras: ["underdog"] },
] as never;

/** Everything an old room's start and lobby read from it, a line a deal. */
function oldRooms(seeds: number): string[] {
  const out: string[] = [];
  for (const stored of OLD_ROOMS) {
    const read = readRoomSettings(stored);
    const s = read.settings;
    out.push(`${stored.join()} => ${s.picks.join()} x${s.rounds} ${read.legacy} ${read.categories.join()} about ${rooms.estimateRoomMinutes(s)} min`);
    let last: PuzzleType[] = [];
    for (let i = 0; i < seeds; i++) {
      // Every third room follows the host's last one (the recent rule).
      const options = { seed: seedOf(i), ...(i % 3 === 2 ? { recent: [last] } : {}) };
      last = read.legacy
        ? inRoomsEra(s, () => pickRoundOrder({ ...options, categories: normaliseCategories([...stored] as never) }))
        : dealRoomRounds(s, options).types;
      out.push(last.join());
    }
    if (!read.legacy && s.rounds >= 6) for (const f of FORMATS) for (let i = 0; i < 4; i++) out.push(JSON.stringify(dealFormat(s, f, { seed: seedOf(i), players: 5 })));
  }
  return out;
}
/** Every match Ranked can make (a category with too few ranked games for the format is refused: matchmaking.ts `enoughGames`). */
function rankedMatches(seeds: number): string[] {
  const out: string[] = [];
  for (const format of RATED_FORMATS)
    for (const choice of RATED_CHOICES.filter((c) => enoughGames(format, c)))
      for (let i = 0; i < seeds; i++) out.push(`${format} ${choice} ${dealRoomRounds(matchSettings(format, choice), { seed: seedOf(i) }).types.join()}`);
  return out;
}

const dump = process.argv.find((a) => a.startsWith("--dump="))?.slice(7);
if (dump) {
  const lines = [...oldRooms(200), "ranked", ...rankedMatches(300)];
  writeFileSync(dump, `${lines.join("\n")}\n`);
  console.log(`${lines.length} lines, sha256 ${createHash("sha256").update(lines.join("\n")).digest("hex")}`);
  process.exit(0);
}

let checks = 0;
const failures: string[] = [];
const ok = (cond: boolean, line: string) => {
  checks++;
  if (!cond) failures.push(line);
  if (!cond && failures.length <= 30) console.log(`FAIL ${line}`);
};
const { PRACTICE_ONLY_TYPES, ROOM_GAMES_JAN2, isDealt, isPlayable, isRanked } = catalogue;
/** The shelves as they were: the four on practice only again. */
function onOldShelves<T>(fn: () => T): T {
  ROOM_GAMES_JAN2.forEach((t) => PRACTICE_ONLY_TYPES.add(t));
  try {
    return fn();
  } finally {
    ROOM_GAMES_JAN2.forEach((t) => PRACTICE_ONLY_TYPES.delete(t));
  }
}
const same = (now: readonly string[], then: readonly string[], what: string) => {
  const at = now.findIndex((line, i) => line !== then[i]);
  ok(now.length === then.length && at < 0, `${what}: as before${at < 0 ? "" : ` (line ${at}: ${now[at]} was ${then[at]})`}`);
};

/* 1. New rooms */
const HOME = { "Hit Me": "cards", "Past Lives": "action", "Return to Sender": "action", Flail: "retro" } as const;
const ids = Object.keys(GAME_DISPLAY_NAMES) as PuzzleType[];
const four = Object.entries(HOME).map(([name, pick]) => ({ name, pick, type: ids.find((t) => GAME_DISPLAY_NAMES[t] === name)! }));
ok(four.length === ROOM_GAMES_JAN2.size && four.every((g) => ROOM_GAMES_JAN2.has(g.type)), "the four by name are the four in the era");
for (const { name, pick, type } of four) {
  ok(isPlayable(type) && isDealt(type) && !isRanked(type), `${name} is dealt, and not in Ranked`);
  const pool = rooms.roomPickTypes(pick, [pick], true);
  ok(pool.includes(type), `${name} is one of ${rooms.pickLabel(pick)}'s games`);
  const count = new Map<string, number>();
  const DEALS = 3000;
  for (let i = 0; i < DEALS; i++) for (const t of dealRoomRounds({ picks: [pick], rounds: 3, joulz: false }, { seed: seedOf(i) }).types) count.set(t, (count.get(t) ?? 0) + 1);
  const fair = (DEALS * 3) / pool.length;
  ok(Math.abs((count.get(type) ?? 0) - fair) < fair * 0.15, `${name}: dealt as often as its neighbours (${count.get(type) ?? 0}, an even share is ${Math.round(fair)})`);
}
{
  const first = readRoomSettings(rememberedSettings(null)).settings;
  const seen = new Set<string>();
  for (let i = 0; i < 1500; i++) dealRoomRounds(first, { seed: seedOf(i) }).types.forEach((t) => seen.add(t));
  ok(four.every((g) => seen.has(g.type)), "a host's first room, as it is stored, can deal all four");
}

/* 2. Rooms made before */
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 300 : 60;
const now = oldRooms(SEEDS);
same(now, onOldShelves(() => oldRooms(SEEDS)), `${OLD_ROOMS.length} stored forms, ${now.length} lines`);
ok(!now.some((line) => four.some((g) => line.split(/[^a-z0-9]+/).includes(g.type))), "and none of them holds one of the four");

/* 3. The era */
ok(OLD_ROOMS.every((stored) => readRoomSettings(stored).settings.beforeJan2 === true), "every room from before is known as one");
for (const stored of OLD_ROOMS) {
  const next = rememberedSettings(stored);
  ok(next.includes(rooms.GAMES_TOKEN) && !("beforeJan2" in readRoomSettings(next).settings), `the host's next room after ${stored.join() || "an empty list"} is a new one`);
  const read = readRoomSettings(stored);
  ok(!encodeRoomSettings(read.settings).includes(rooms.GAMES_TOKEN), `${stored.join()}: written out again as it is, it is still from before`);
}
const saved = rooms.validateRoomSettings({ picks: ["action"], rounds: 6, beforeJan2: true }, undefined);
ok(saved.ok && !("beforeJan2" in saved.settings) && encodeRoomSettings(saved.settings).includes(rooms.GAMES_TOKEN), "a room saved now is a new one, whatever the phone sends");
ok(era.activeDealPins().length === 0, "nothing is left pinned");
try {
  inRoomsEra({ beforeJan2: true }, () => {
    throw new Error("the deal failed");
  });
} catch {
  /* expected */
}
ok(era.activeDealPins().length === 0 && dealRoomRounds({ picks: ["cards"], rounds: 3 }, { seed: 1 }).types.length === 3, "nor by a deal that throws");
era.withDealOptions({ pins: ["roomPreJoulzFinal"] }, () => {
  inRoomsEra({ beforeJan2: true }, () => ok(era.dealPinned("roomPreJoulzFinal") && era.dealPinned("roomPreJan2Games"), "an old room keeps whatever else is pinned"));
  ok(era.dealPinned("roomPreJoulzFinal") && !era.dealPinned("roomPreJan2Games"), "and puts back only its own");
});

/* 4. Ranked */
const ranked = rankedMatches(SEEDS * 2);
same(ranked, onOldShelves(() => rankedMatches(SEEDS * 2)), `${ranked.length} ranked matches`);
ok(!ranked.some((line) => four.some((g) => line.split(/[ ,]/).includes(g.type))), "and none deals one of the four");

if (failures.length) {
  console.log(`FAIL room-games-jan2-check: ${failures.length} of ${checks}`);
  process.exit(1);
}
console.log(`PASS room-games-jan2-check: ${checks} checks, ${now.length} old-room lines and ${ranked.length} ranked matches as before`);
