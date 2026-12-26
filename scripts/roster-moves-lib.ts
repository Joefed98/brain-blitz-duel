/**
 * The deals roster-moves-check compares (26 Dec 2026, docs/roster-moves-dec26.md): every way rounds are chosen, on fixed
 * seeds. The record was made by this same file on the tree before the roster moves and the kind rule
 * (scripts/roster-moves-record.ts, commit 580bb7eef). `era` names the era to deal in; that tree ignores it, as it had no such era.
 */
import { createHash } from "node:crypto";
import { challengeRoundOrder } from "../src/lib/duel/challenge.server";
import { dailyRoundOrder } from "../src/lib/duel/daily.server";
import { withDealOptions, type DealOptions } from "../src/lib/duel/dealEra";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { MIN_ROUNDS, ROOM_PICKS, ROOM_PRESETS, pickTypes, roundCap, type RoomPick } from "../src/lib/duel/roomSettings";
import { pickRoundOrder } from "../src/lib/duel/selection";
import type { PuzzleCategory, PuzzleType } from "../src/lib/duel/types";
import { FORMAT_GAMES, RATED_CHOICES, RATED_FORMATS, matchSettings } from "../src/lib/rated/matchmaking";

export const PRE_MOVES: DealOptions = { pins: ["preRosterMoves"] };

const CATEGORIES: PuzzleCategory[] = ["word", "number", "speed", "attention", "pattern", "logic", "arcade"];
/** Every non-empty choice from a list, in the list's order. */
export const subsets = <T>(list: readonly T[]): T[][] =>
  Array.from({ length: 2 ** list.length - 1 }, (_, i) => list.filter((_, k) => (i + 1) & (1 << k)));
export const PICK_SETS: RoomPick[][] = subsets(ROOM_PICKS);
const CATEGORY_SETS = subsets(CATEGORIES);

/** Seed n of a group: spread over all 32 bits, as newRoomSeed's are. */
export const seedOf = (n: number): number => Math.imul(n + 1, 0x9e37_79b1) >>> 0;

export type Deals = Map<string, PuzzleType[][]>;

/** Every group's deals in one era. A room's recent rounds are the group's own last three, as a second game in a room has. */
export function allDeals(era: DealOptions | undefined): Deals {
  return withDealOptions(era, () => {
    const out: Deals = new Map();
    let n = 0;
    const group = (name: string, times: number, deal: (seed: number, recent: PuzzleType[][]) => PuzzleType[]) => {
      const rooms = out.get(name) ?? [];
      for (let i = 0; i < times; i++) rooms.push(deal(seedOf(n++), i % 4 === 0 ? [] : rooms.slice(-3).reverse()));
      out.set(name, rooms);
    };
    // Rooms: every set of picks at its fewest, a middling and its most rounds; one pick and the presets at every count.
    for (const picks of PICK_SETS) {
      const cap = roundCap(picks);
      for (const rounds of new Set([Math.min(MIN_ROUNDS, cap), Math.min(6, cap), cap]))
        group(`room, ${picks.length} picks`, 2, (seed, recent) => dealRoomRounds({ picks, rounds }, { seed, recent }).types);
    }
    for (const [name, picks] of [...ROOM_PICKS.map((p) => [p, [p]] as const), ...ROOM_PRESETS.map((p) => [p.id, p.picks] as const)])
      for (let rounds = MIN_ROUNDS; rounds <= roundCap(picks); rounds++)
        group(`room, ${name}`, 24, (seed, recent) => dealRoomRounds({ picks: [...picks], rounds }, { seed, recent }).types);
    // Rooms saved before room settings.
    for (const categories of CATEGORY_SETS) group("room, old settings", 8, (seed, recent) => pickRoundOrder({ categories, seed, recent }));
    for (const kind of ["puzzle", "arcade"] as const) group(`daily, ${kind}`, 730, (seed, recent) => dailyRoundOrder(kind, seed, recent));
    for (const categories of CATEGORY_SETS)
      for (const rounds of [3, 5, 10]) group(`challenge, ${rounds} rounds`, 2, (seed) => challengeRoundOrder(categories, rounds, seed));
    for (const format of RATED_FORMATS)
      for (const choice of RATED_CHOICES)
        group(`match, ${format} (${FORMAT_GAMES[format]})`, 20, (seed) => dealRoomRounds(matchSettings(format, choice), { seed }).types);
    // What the host sheet counts.
    out.set("the picks' games", ROOM_PICKS.map((p) => pickTypes(p)).concat(PICK_SETS.map((ps) => ps.flatMap((p) => pickTypes(p, ps)))));
    return out;
  });
}

export const digest = (rooms: readonly (readonly string[])[]): string =>
  createHash("sha256").update(rooms.map((r) => r.join(",")).join("\n")).digest("hex").slice(0, 24);
export const DEALS_FILE = new URL("./fixtures/roster-moves-deals.json", import.meta.url).pathname;
export interface DealsRecord {
  commit: string;
  groups: Record<string, { rooms: number; sha: string; first: string[] }>;
}
