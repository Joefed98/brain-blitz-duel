/**
 * Which of a room's rounds are dealt live (docs/live/server-plan.md section 18). Asked once, as the host starts the room and
 * before anything is stored: the puzzles are already drawn from the room's seed, and a live round is the very same puzzle
 * with a stamp, so every player still gets the same content. **Any doubt deals the ordinary round.**
 *
 * Friendly rooms only (Joe, 30 Dec 2026): never a rated or a tournament match, nor a room with a format. Every game here is
 * also behind its own switch (gate.ts `LIVE_STAGES`): without it there is no stage for it, so its round is the ordinary one.
 */
import { readLivePhones, writeLivePhone } from "@/lib/data/live.server";
import type { Db } from "@/lib/data/db.server";
import type { PuzzleData, StoredPuzzleType } from "@/lib/duel/types";
import { crowdGameFor, CROWD_SUPPORTED } from "../crowd/games";
import { dealtCrowd } from "../crowd/round";
import { fieldGameFor, FIELD_SUPPORTED } from "../field/games";
import { fieldChecksum } from "../field/game";
import { dealtLive } from "../field/round";
import { LIVE_GAME_NAME, LIVE_WORD_MS, liveDealing, type LiveDealing } from "./dealing";
import { doorLetsHostIn } from "./door.server";
import { mayDealLive } from "./gate";
import { LIVE_RULES } from "./rules";

interface LivePlay {
  id: string;
  kind: "field" | "crowd";
  seats: readonly [number, number];
}
/** The live game each game is played as, and how many players it takes. */
const LIVE_DEALS: Partial<Record<StoredPuzzleType, LivePlay>> = {
  rally: { id: "rallylive", kind: "field", seats: [2, 2] },
  puckrush: { id: "puckrushlive", kind: "field", seats: [2, 2] },
  storm: { id: "stormlive", kind: "field", seats: [2, 2] },
  pool: { id: "cueball", kind: "field", seats: [2, 2] },
  curling: { id: "curlchamp", kind: "field", seats: [2, 2] },
  blockfall: { id: "blockzonelive", kind: "field", seats: [2, 2] },
  divide: { id: "dividelive", kind: "field", seats: [2, 2] },
  circuit: { id: "circuitlive", kind: "field", seats: [2, 2] },
  commonground: { id: "commonlive", kind: "field", seats: [2, 2] },
  trio: { id: "triolive", kind: "field", seats: [2, 2] },
  wordthief: { id: "thieflive", kind: "field", seats: [2, 2] },
  sprint: { id: "sprintlive", kind: "crowd", seats: [3, 16] },
  hover: { id: "hoverlive", kind: "crowd", seats: [2, 16] },
  downhill: { id: "downhilllive", kind: "crowd", seats: [2, 16] },
  vertigo: { id: "vertigolive", kind: "crowd", seats: [2, 16] },
  swerve: { id: "swervelive", kind: "crowd", seats: [2, 16] },
  slipstream: { id: "slipstreamlive", kind: "crowd", seats: [2, 16] },
  racing: { id: "apexlive", kind: "crowd", seats: [2, 16] },
  ricochet: { id: "moonlive", kind: "crowd", seats: [2, 16] },
  orbit: { id: "orbitlive", kind: "crowd", seats: [2, 16] },
};
/** The games a bigger room plays as another live game, all at one table (docs/live/versus/room.md). */
const ROOM_DEALS: Partial<Record<StoredPuzzleType, LivePlay>> = {
  commonground: { id: "commonparty", kind: "crowd", seats: [3, 16] },
  trio: { id: "trioparty", kind: "crowd", seats: [3, 16] },
};
const newest = (names: readonly string[], id: string): string | undefined => names.filter((name) => name.startsWith(`${id}@`)).at(-1);

/** Keeps a seat's word, with its heartbeat. */
export async function noteLivePhone(client: Db, roomId: string, slot: number, games: readonly string[], now: number): Promise<void> {
  const dealing = liveDealing();
  if (!dealing) return;
  const { error } = await writeLivePhone(client, roomId, slot, [...new Set(games)].filter((g) => LIVE_GAME_NAME.test(g) && dealing.stages.includes(g)), new Date(now).toISOString());
  if (error) console.warn(`[live] a phone's word was not kept (room ${roomId}): ${error.message}`);
}

/**
 * The live server starts a match from the dealt puzzle's own `seed`. A puzzle that has none (the word, attention and pattern games
 * live) is given one here, from its content, before anything is stored: so it is the room's own, and the same for everybody.
 */
export function withLiveSeed<T extends PuzzleData>(puzzle: T): T {
  if (typeof (puzzle as { seed?: unknown }).seed === "number") return puzzle;
  return { ...puzzle, seed: fieldChecksum([...JSON.stringify(puzzle)].map((ch) => ch.charCodeAt(0))) & 0x3fffffff };
}

/** One puzzle, live if everything it needs is there. `phones`: each player's word, null for one that gave none lately. */
export function dealOneLive(puzzle: PuzzleData, phones: readonly (readonly string[] | null)[], { field, crowd, stages }: LiveDealing): PuzzleData {
  const many = ROOM_DEALS[puzzle.type];
  const plays = many && phones.length >= many.seats[0] ? many : LIVE_DEALS[puzzle.type];
  if (!plays) return puzzle;
  const game = newest(plays.kind === "field" ? FIELD_SUPPORTED : CROWD_SUPPORTED, plays.id);
  if (!game) return puzzle;
  // Each phone names only what the live server told that phone it is running, so what they say is the server's word too.
  const heard = phones.filter((word) => word !== null);
  const support = heard.length ? { on: heard.some((word) => word.length > 0), games: heard.flat() } : null;
  if (!mayDealLive({ game, switches: [plays.kind === "field" ? field : crowd], support, phones, seats: plays.seats, stages }).ok) return puzzle;
  const rev = Number(game.split("@")[1]);
  return plays.kind === "field" ? dealtLive(withLiveSeed(puzzle), fieldGameFor(plays.id, rev)!, LIVE_RULES) : dealtCrowd(plays === many ? withLiveSeed(puzzle) : puzzle, crowdGameFor(plays.id, rev)!, LIVE_RULES);
}

/** The room's rounds as they are to be stored. Never throws: what can't be read deals them as they are. */
export async function dealLiveRounds(client: Db, roomId: string, slots: readonly number[], puzzles: PuzzleData[], now: number, host: string | null = null): Promise<PuzzleData[]> {
  const dealing = liveDealing();
  if (!dealing || !puzzles.some((p) => LIVE_DEALS[p.type])) return puzzles;
  try {
    if (dealing.door && !(await doorLetsHostIn(client, host))) return puzzles;
    const { isMatchRoom } = await import("@/lib/tv/tv.server");
    if (await isMatchRoom(client, roomId)) return puzzles;
    const { data, error } = await readLivePhones(client, roomId);
    if (error || !data) return puzzles;
    const phones = slots.map((slot) => data.find((row) => row.player_slot === slot && now - Date.parse(row.seen_at) < LIVE_WORD_MS)?.games ?? null);
    return puzzles.map((puzzle) => dealOneLive(puzzle, phones, dealing));
  } catch (error) {
    console.warn(`[live] dealt as ordinary rounds (room ${roomId}): ${error instanceof Error ? error.message : "unknown"}`);
    return puzzles;
  }
}
