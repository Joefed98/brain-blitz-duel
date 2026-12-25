/**
 * What rooms saved before the Joulz final round (25 Dec 2026), the Daily, ranked matches and tournaments deal, as digests: the
 * shared half of joulz-finale-check. It uses only what the code before the change had, so the fixture
 * (scripts/fixtures/joulz-finale-old-deals.json) was recorded by running this file on the commit before it:
 *
 *   bun scripts/joulz-finale-old-deals.ts <file to write>
 *
 * A game registered, retired or moved between groups later changes these deals, as it does every deal: re-record it then,
 * from the commit before that change's own.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { matchSettings } from "../src/lib/rated/matchmaking";
import { featuredPick, scoreAttackRounds } from "../src/lib/tournaments/rules";
import { poolAndCategory } from "../src/lib/rated/ratingsAdapter.server";
import { gameCategory } from "../src/lib/rated/match";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import { dailyRoundOrder } from "../src/lib/duel/daily.server";
import { pickRoundOrder } from "../src/lib/duel/selection";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { ROOM_PICKS, pickTypes, readRoomSettings, type RoomPick } from "../src/lib/duel/roomSettings";

const ALL = [...ROOM_PICKS];
const MIXED: RoomPick[] = ["word", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"];

/** Rooms as they are stored: after the Strategy split, before it, at each level, and from before room settings. */
export const OLD_ROOMS: readonly (readonly string[])[] = [
  ...[3, 6, 9, 12].flatMap((n) => [
    [...MIXED, `rounds:${n}`, "groups:2"],
    ["retro", "sports", "cards", "action", "strategy", `rounds:${n}`, "groups:2"],
    [...ALL, `rounds:${n}`, "groups:2"],
    ["action", `rounds:${n}`, "groups:2"],
    ["action", "strategy", `rounds:${n}`, "groups:2"],
    ["word", "strategy", `rounds:${n}`, "groups:2"],
    ["word", "number", "speed", "attention", "pattern", "logic", `rounds:${n}`, "groups:2"],
    ["action", `rounds:${n}`],
    ["word", "retro", "action", `rounds:${n}`],
  ]),
  ["strategy", "rounds:6", "groups:2"],
  ...["easy", "hard", "expert"].map((l) => ["action", "logic", "rounds:6", "groups:2", `level:${l}`]),
];
const LEGACY = [["arcade"], ["logic", "pattern", "speed", "attention", "word", "arcade"], ["logic", "pattern", "speed", "attention", "word", "number", "arcade"]] as const;
const SEEDS = 150;

export interface OldDeals {
  rooms: string;
  legacy: string;
  daily: string;
  ranked: string;
  tournaments: string;
  ratingCategories: string;
}

export function oldDeals(): OldDeals {
  const digest = (feed: (add: (line: string) => void) => void) => {
    const hash = createHash("sha256");
    feed((line) => void hash.update(`${line}\n`));
    return hash.digest("hex");
  };
  const seedOf = (s: number) => (s * 7_368_787 + 11) >>> 0;
  return {
    rooms: digest((add) => {
      for (const stored of OLD_ROOMS) {
        const { settings } = readRoomSettings(stored);
        add(`${stored.join()} reads ${settings.picks.join()} x${settings.rounds}`);
        let last: readonly string[] = [];
        for (let s = 0; s < SEEDS; s++) {
          // Every third deal follows the host's last room (the recent rule).
          const deal = dealRoomRounds(settings, { seed: seedOf(s), ...(s % 3 === 2 ? { recent: [last as never] } : {}) });
          add(`${deal.picks.join()}|${deal.types.join()}`);
          last = deal.types;
        }
      }
    }),
    legacy: digest((add) => {
      for (const stored of LEGACY) for (let s = 0; s < SEEDS; s++) add(pickRoundOrder({ categories: [...stored], seed: seedOf(s) }).join());
    }),
    daily: digest((add) => {
      for (const kind of ["puzzle", "arcade"] as const) for (let s = 0; s < SEEDS; s++) add(dailyRoundOrder(kind, seedOf(s), []).join());
    }),
    ranked: digest((add) => {
      for (const choice of ["mixed", "puzzles", "arcade", ...ALL] as const)
        for (const format of ["bo3", "bo5", "bo7"] as const)
          for (let s = 0; s < SEEDS; s++) add(dealRoomRounds(matchSettings(format, choice), { seed: seedOf(s) }).types.join());
    }),
    tournaments: digest((add) => {
      for (let d = 1; d <= 28; d++) {
        const pick = featuredPick(`2026-12-${String(d).padStart(2, "0")}`);
        add(`${pick} ${scoreAttackRounds(pick)}`);
      }
      for (const pick of ALL)
        for (let s = 0; s < SEEDS; s++) add(dealRoomRounds({ picks: [pick], rounds: scoreAttackRounds(pick) }, { seed: seedOf(s) }).types.join());
    }),
    ratingCategories: digest((add) => {
      for (const p of ALL) add(`${p}: ${pickTypes(p).join()}`);
      for (const t of ACTIVE_PUZZLE_TYPES) add(`${t} ${gameCategory(t)} ${poolAndCategory(t)?.category}`);
    }),
  };
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) throw new Error("say which file to write");
  writeFileSync(out, `${JSON.stringify({ note: "Recorded on 9aeb52df0, the commit before the Joulz final round (25 Dec 2026)", ...oldDeals() }, null, 2)}\n`);
}
