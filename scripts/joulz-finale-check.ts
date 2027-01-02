/**
 * joulz-finale-check (25 Dec 2026): the Joulz final round (roomSettings.ts `joulz`, roomDeal.ts, arcadeGroups.ts).
 *
 *  1. The old dealing: rooms saved before the switch (every stored form, each level, with and without the host's last
 *     room), the Daily, ranked matches, tournaments and the category each game is rated in are exactly what the commit
 *     before the change gave (digests recorded there: joulz-finale-old-deals.ts). The `roomPreJoulzFinal` pin deals a
 *     new room that way too.
 *  2. The new rule, over every preset, single pick and mix, every round count to the cap and many seeds. On with any
 *     arcade pick: the last round is always a Joulz game and no earlier round is; the earlier rounds are the deal of
 *     one round fewer with the switch off. Off, or puzzles only: never a Joulz game; puzzles only deals what a room
 *     before the switch does. Every Joulz game gets its turn, the same seed gives the same room, and the host's last
 *     final game rests.
 *  3. A one-round room: only the Joulz game; and settings still hold 3 rounds at least.
 *  4. Every level: the built puzzles (buildRoomPuzzles, what the server stores) end on a Joulz game, with none before.
 *  5. The switch's storage: on for a new room, kept from the host's last room, kept when an older phone doesn't send it,
 *     absent from a room saved before it, and refused when it isn't on or off.
 *
 *   bun scripts/joulz-finale-check.ts
 *
 * The room settings sheet's switch is joulz-finale-sheet-check.tsx (its own process: the sheet must load with a DOM).
 */
import { readFileSync } from "node:fs";

import { arcadeGroupOf, isJoulzGame } from "../src/lib/duel/arcadeGroups";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { buildRoomPuzzles } from "../src/lib/duel/generate.server";
import { dealRoomRounds, dealWithJoulz } from "../src/lib/duel/roomDeal";
import {
  DEFAULT_SETTINGS,
  JOULZ_FINAL_TOKEN,
  JOULZ_OFF_TOKEN,
  MIN_ROUNDS,
  PUZZLE_PICKS,
  ROOM_PICKS,
  ROOM_PRESETS,
  encodeRoomSettings,
  isArcadePick,
  joulzFinalTypes,
  readRoomSettings,
  roundCap,
  validateRoomSettings,
  type RoomPick,
  type RoomSettings,
} from "../src/lib/duel/roomSettings";
import { changeRoomSettings, rememberedSettings } from "../src/lib/duel/roomSettings.server";
import type { PuzzleType } from "../src/lib/duel/types";
import { LEVELS } from "../src/lib/levels/levels";
import { matchSettings } from "../src/lib/rated/matchmaking";
import { OLD_ROOMS, oldDeals } from "./joulz-finale-old-deals";

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (ok) return;
  failures.push(message);
  if (failures.length <= 30) console.log(`FAIL ${message}`);
};

/* ------------------------------------------------------------------ 1. the old dealing */
const recorded = JSON.parse(readFileSync("scripts/fixtures/joulz-finale-old-deals.json", "utf8")) as Record<string, string>;
// On the games of that day: Hit Me, Past Lives, Return to Sender and Flail are dealt since 2 Jan 2027 (room-games-jan2-check).
for (const [what, digest] of Object.entries(withDealOptions({ pins: ["roomPreJan2Games"] }, oldDeals))) check(digest === recorded[what], `${what}: exactly as before the Joulz final round (${digest.slice(0, 12)}, recorded ${recorded[what]?.slice(0, 12)})`);
for (const stored of OLD_ROOMS) check(!("joulz" in readRoomSettings(stored).settings), `${stored.join()}: a room from before the switch has none`);
for (let seed = 1; seed <= 300; seed++) {
  const settings: RoomSettings = { picks: ["word", "action", "strategy"], rounds: 9 };
  const pinned = withDealOptions({ pins: ["roomPreJoulzFinal"] }, () => dealRoomRounds({ ...settings, joulz: true }, { seed }));
  check(pinned.types.join() === dealRoomRounds(settings, { seed }).types.join(), `seed ${seed}: the roomPreJoulzFinal pin deals a new room the old way`);
}

/* ------------------------------------------------------------------ 2. the new rule */
const joulzGames = joulzFinalTypes();
check(joulzGames.length > 0 && joulzGames.every((t) => arcadeGroupOf(t) === "joulz"), `the final round draws from the Joulz group (${joulzGames.join(", ")})`);
const SETS: RoomPick[][] = [
  ...ROOM_PRESETS.map((p) => [...p.picks]),
  ...ROOM_PICKS.map((p) => [p]),
  [...ROOM_PICKS],
  ["word", "action"],
  ["logic", "strategy"],
  ["action", "strategy"],
  ["speed", "sports"],
];
const SEEDS = 200;
let deals = 0;
const finals = new Map<string, number>();
for (const picks of SETS) {
  const arcade = picks.some(isArcadePick);
  for (let rounds = MIN_ROUNDS; rounds <= roundCap(picks, true); rounds++) {
    for (let s = 0; s < SEEDS; s++) {
      const seed = (s * 15_485_863 + rounds * 7919) >>> 0;
      const tag = `${picks.join("+")} x${rounds} seed ${seed}`;
      const on = dealRoomRounds({ picks, rounds, joulz: true }, { seed });
      deals++;
      check(on.types.length === rounds && on.picks.length === rounds, `${tag}: ${on.types.length} rounds dealt`);
      check(new Set(on.types).size === rounds, `${tag}: a game twice in one room`);
      check(!on.types.slice(0, -1).some(isJoulzGame), `${tag}: a Joulz game before the last round (${on.types.join()})`);
      check(isJoulzGame(on.types[rounds - 1]!) === arcade, `${tag}: the last round is ${on.types[rounds - 1]}`);
      if (arcade) finals.set(on.types[rounds - 1]!, (finals.get(on.types[rounds - 1]!) ?? 0) + 1);
      check(dealRoomRounds({ picks, rounds, joulz: true }, { seed }).types.join() === on.types.join(), `${tag}: the same seed dealt differently`);
      if (arcade && rounds > MIN_ROUNDS) {
        const shorter = dealRoomRounds({ picks, rounds: rounds - 1, joulz: false }, { seed }).types;
        check(shorter.join() === on.types.slice(0, -1).join(), `${tag}: the rounds before the final are the ordinary deal of ${rounds - 1}`);
      }
      if (rounds <= roundCap(picks, false)) {
        const off = dealRoomRounds({ picks, rounds, joulz: false }, { seed });
        deals++;
        check(off.types.length === rounds && !off.types.some(isJoulzGame), `${tag}: off, and a Joulz game was dealt (${off.types.join()})`);
        if (!arcade) {
          const before = dealRoomRounds({ picks, rounds }, { seed }).types.join();
          check(off.types.join() === before && on.types.join() === before, `${tag}: a puzzles-only room deals as it always did`);
        }
      }
    }
  }
}
const total = [...finals.values()].reduce((a, b) => a + b, 0);
for (const t of joulzGames) check((finals.get(t) ?? 0) > (total / joulzGames.length) * 0.8, `${t}: a fair share of the final rounds (${finals.get(t) ?? 0} of ${total})`);
for (let seed = 1; seed <= 300; seed++) {
  const last = dealRoomRounds({ picks: ["action"], rounds: 3, joulz: true }, { seed }).types;
  const next = dealRoomRounds({ picks: ["action"], rounds: 3, joulz: true }, { seed: seed + 5000, recent: [last] }).types;
  check(next[2] !== last[2], `seed ${seed}: the host's next room ends on another Joulz game`);
}
for (const choice of ["mixed", "puzzles", "arcade"] as const) check(!("joulz" in matchSettings("bo3", choice)), `a ranked ${choice} match has no Joulz switch`);

/* ------------------------------------------------------------------ 3. a one-round room */
for (let seed = 1; seed <= 300; seed++) {
  const one = (picks: RoomPick[], joulz: boolean) => dealWithJoulz({ picks, rounds: 1, joulz }, 1, { seed }).types;
  const on = one([...DEFAULT_SETTINGS.picks], true);
  check(on.length === 1 && isJoulzGame(on[0]!), `one round, seed ${seed}: only the Joulz game (${on.join()})`);
  const off = one([...DEFAULT_SETTINGS.picks], false);
  const puzzles = one([...PUZZLE_PICKS], true);
  check(off.length === 1 && !isJoulzGame(off[0]!) && puzzles.length === 1 && !isJoulzGame(puzzles[0]!), `one round, seed ${seed}: off or puzzles only, never one`);
}
check(!validateRoomSettings({ picks: ["action"], rounds: 1, joulz: true }).ok, "a host can't choose one round");
check(readRoomSettings(["action", "rounds:1", "groups:2", JOULZ_FINAL_TOKEN]).settings.rounds === MIN_ROUNDS, "a stored count of one reads as 3");

/* ------------------------------------------------------------------ 4. every level, as the server builds and stores it */
for (const level of LEVELS)
  for (const joulz of [true, false])
    for (let s = 0; s < 6; s++) {
      const seed = 90_001 + s * 977;
      const { settings } = readRoomSettings(encodeRoomSettings({ picks: ["action", "strategy"], rounds: 4, joulz, level }));
      const { puzzles } = buildRoomPuzzles({ seed, roundOrder: dealRoomRounds(settings, { seed }).types, level: settings.level });
      const types = puzzles.map((p) => p.type as PuzzleType);
      check(types.length === 4 && !types.slice(0, 3).some(isJoulzGame) && isJoulzGame(types[3]!) === joulz, `${level}, ${joulz ? "on" : "off"}, seed ${seed}: built ${types.join()}`);
    }

/* ------------------------------------------------------------------ 5. the switch's storage */
const first = rememberedSettings(undefined);
check(first.includes(JOULZ_FINAL_TOKEN) && readRoomSettings(first).settings.joulz === true, "a host's first room has the Joulz final round on");
check(rememberedSettings(["action", "rounds:6", "groups:2"]).includes(JOULZ_FINAL_TOKEN), "a new room after one from before the switch has it on");
const offRoom = encodeRoomSettings({ picks: ["action"], rounds: 6, joulz: false });
check(offRoom.includes(JOULZ_OFF_TOKEN) && JSON.stringify(rememberedSettings(offRoom)) === JSON.stringify(offRoom), "a host who turned it off keeps it off in the next room");
check(!encodeRoomSettings({ picks: ["action"], rounds: 6 }).some((t) => t.startsWith("joulz")), "settings without the switch store none");
check(!validateRoomSettings({ picks: ["action"], rounds: 6, joulz: "yes" }).ok, "anything but on or off is refused");
const quiet = console.log;
for (const [stored, sent, want] of [
  [offRoom, undefined, false],
  [offRoom, true, true],
  [first, undefined, true],
  [first, false, false],
  [["action", "rounds:6", "groups:2"], undefined, true],
] as const) {
  const row = { id: "r", room_code: "ABCD", host_user_id: "host", status: "waiting", disbanded_at: null, start_claimed_at: null, selected_categories: stored as unknown };
  let patch: Record<string, unknown> | null = null;
  const q = {
    select: () => q,
    update: (p: Record<string, unknown>) => ((patch = p), q),
    eq: () => q,
    is: () => q,
    or: () => q,
    maybeSingle: async () => {
      if (patch) Object.assign(row, patch);
      patch = null;
      return { data: { ...row }, error: null };
    },
  };
  console.log = () => {};
  const result = await changeRoomSettings({ from: () => q } as never, "r", "host", { picks: ["action", "logic"], rounds: 6, ...(sent === undefined ? {} : { joulz: sent }) });
  console.log = quiet;
  check(result.ok && readRoomSettings(row.selected_categories).settings.joulz === want, `the server: a room storing ${stored.join()} sent ${sent ?? "nothing"} is ${want ? "on" : "off"}`);
}

if (failures.length) {
  console.log(`FAIL: ${failures.length} of ${checks} joulz-finale check(s)`);
  process.exit(1);
}
console.log(`PASS: ${checks} checks over ${deals} seeded deals: old rooms, the Daily, ranked and tournaments deal exactly as before; the last round is a Joulz game when it should be and never otherwise`);
process.exit(0);
