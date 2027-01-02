/**
 * The tale of the tape (signed Dec 2026; docs/rated/tape.md). Server only, read only: for one of a ranked 1v1's own two
 * players, both players' season figures and how they have met. Ratings and tiers are the match's own, already on both phones.
 *
 * What it may say about the other player: two live opponents see each other's, for the match they are about to play. A block
 * either way says nothing of them. A recorded run's owner isn't there, so theirs shows only where the rest of the app would
 * show them outside a room (readHiddenOutside).
 */
import type { Db } from "@/lib/data/db.server";
import { readHiddenOutside } from "@/lib/data/plates.server";
import { readRatedMatch, readMatchPlayers } from "@/lib/data/rated.server";
import { readPairRecord } from "@/lib/data/career.server";
import { readRivalBlocked } from "@/lib/data/rivals.server";
import { readTape, type StoredTapeSide } from "@/lib/data/tape.server";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";
import { orThrow } from "@/lib/duel/dbError";

import { RIVAL_MEETINGS } from "./story";
import { TAPE_MET_SHOWN, type Tape, type TapeSide } from "./tape";

const NOTHING: TapeSide = { record: null, best: null, last: [] };
const sideOf = (s: StoredTapeSide): TapeSide => ({
  record: { wins: s.wins, losses: s.losses, draws: s.draws },
  best: s.best && isRegisteredType(s.best.type) ? { type: s.best.type, score: Math.round(s.best.score) } : null,
  last: [...s.last].reverse(),
});

export async function matchTape(client: Db, userId: string, matchId: string, nowMs: number): Promise<Tape | null> {
  const [match, players] = await Promise.all([readRatedMatch(client, matchId).then((r) => orThrow(r, "tape: match")), readMatchPlayers(client, matchId).then((r) => orThrow(r, "tape: players"))]);
  const recorded = match?.kind === "recorded";
  const other = recorded ? match.recorded_owner : players.find((p) => p.user_id !== userId)?.user_id;
  if (!match || !players.some((p) => p.user_id === userId) || players.length !== (recorded ? 1 : 2)) return null;
  const [stored, blocked, hidden] = await Promise.all([
    readTape(client, userId, other ?? userId, nowMs).then((r) => orThrow(r, "tape")),
    other ? readRivalBlocked(client, userId, [other]).then((r) => orThrow(r, "tape: blocks")) : new Set<string>(),
    other && recorded ? readHiddenOutside(client, [other]).then((r) => orThrow(r, "tape: hidden")) : [],
  ]);
  const shown = !!other && !blocked.has(other) && ![...hidden].includes(other);
  const count = (r: string) => stored.met.filter((x) => x === r).length;
  return {
    season: stored.me.season,
    me: sideOf(stored.me),
    them: shown ? sideOf(stored.them) : NOTHING,
    met: recorded || !shown ? null : { wins: count("win"), losses: count("loss"), latest: stored.met.slice(0, TAPE_MET_SHOWN).reverse() },
  };
}

/**
 * Whether a live pair gets the tape before their match: everyone but rivals, whose own signed page (docs/rated/story.md)
 * stands there instead. A failed read says no: the match then opens on Prepare to Duel, as it always has.
 */
export async function tapeForPair(client: Db, a: string, b: string): Promise<boolean> {
  const { data, error } = await readPairRecord(client, a, b);
  return !error && (data?.played ?? 0) < RIVAL_MEETINGS;
}
