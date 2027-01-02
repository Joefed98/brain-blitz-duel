/**
 * Live rounds in Ranked, the server's half (docs/rated/live-ranked.md): who is let in, what their phones said, and the deal.
 * Asked once, as the match is made and before anything is stored: its games are already drawn, and a live round is the very
 * same puzzle with a stamp. **Any doubt deals the ordinary round**, and neither player is told: a doubt is never an error.
 */
import type { Db } from "@/lib/data/db.server";
import { readRankedDoor, readRankedPlayers, writeRankedWord } from "@/lib/data/live.server";
import type { PuzzleData } from "@/lib/duel/types";
import { playedToWin } from "../field/round";
import { dealOneLive } from "./deal.server";
import { LIVE_GAME_NAME, LIVE_WORD_MS } from "./dealing";
import { rankedDealing } from "./rankedGames";

const why = (error: unknown): string => (error instanceof Error ? error.message : "unknown");

/** Both doors are open: Ranked's own, and the one every live round needs (its ticket is refused without it). */
async function open(client: Db): Promise<boolean> {
  const { data, error } = await readRankedDoor(client);
  return !error && !!data?.open && data.ranked;
}

/** Whether this account's phone should say what it can play live. Most accounts cost one small read, and none while it is off. Never throws. */
export async function rankedLetIn(client: Db, userId: string): Promise<boolean> {
  if (!rankedDealing()) return false;
  try {
    const { data, error } = await readRankedPlayers(client, [userId]);
    return !error && !!data?.length && (await open(client));
  } catch {
    return false;
  }
}

/** Keeps what a searcher's phone says it can play. Never throws: a word that isn't kept is an ordinary match. */
export async function noteRankedWord(client: Db, userId: string, games: readonly string[], now: number): Promise<void> {
  const dealing = rankedDealing();
  if (!dealing) return;
  try {
    const { error } = await writeRankedWord(client, userId, [...new Set(games)].filter((g) => LIVE_GAME_NAME.test(g) && dealing.stages.includes(g)), new Date(now).toISOString());
    if (error) console.warn(`[live] a ranked phone's word was not kept: ${error.message}`);
  } catch (error) {
    console.warn(`[live] a ranked phone's word was not kept: ${why(error)}`);
  }
}

/** A two-player ranked match's games as they are to be stored. Never throws: what can't be read deals them as they are. */
export async function dealRankedLive(client: Db, users: readonly string[], puzzles: PuzzleData[], now: number): Promise<PuzzleData[]> {
  const dealing = rankedDealing();
  if (!dealing || users.length !== 2) return puzzles;
  try {
    const { data, error } = await readRankedPlayers(client, users);
    if (error || !data) return puzzles;
    const phones = users.map((user) => data.find((row) => row.user_id === user && row.seen_at !== null && now - Date.parse(row.seen_at) < LIVE_WORD_MS)?.games ?? null);
    if (phones.some((word) => !word?.length) || !(await open(client))) return puzzles;
    return puzzles.map((puzzle) => playedToWin(dealOneLive(puzzle, phones, dealing)));
  } catch (error) {
    console.warn(`[live] a ranked match dealt as ordinary rounds: ${why(error)}`);
    return puzzles;
  }
}
