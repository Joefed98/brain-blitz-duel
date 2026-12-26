/**
 * Tickets for a room's match on one field (docs/live/server-plan.md section 12). Everything in one is read from what is
 * stored, never from the asker, so all come out with the same terms. A player asks for their own; a TV gets one that opens
 * no seat, and none at all in a dark last round.
 */
import type { Db } from "@/lib/data/db.server";
import { readPlayers } from "@/lib/data/players.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { puzzleDurationMs } from "@/lib/duel/catalogue";
import { mergePuzzle } from "@/lib/duel/secrets";
import { puzzleLevel } from "@/lib/levels/levels";
import { lookingOnDark } from "../lastRound";
import { CROWD_SEATS } from "./game";
import { crowdAppGameFor, type CrowdAppLookup } from "./games.server";
import { signCrowdTicket } from "./protocol";
import { crowdFieldOf } from "./round";

export type CrowdTicketAnswer = { ok: true; ticket: string } | { ok: false; message: string };

/** `who`: a signed-in player's account, or a TV whose code the caller has checked. `match`: a rated or tournament room. */
export async function crowdTicketFor(client: Db, who: { userId: string } | "tv", roomId: string, round: number, { secret, match, now, games = crowdAppGameFor }: { secret: string; match: boolean; now: number; games?: CrowdAppLookup }): Promise<CrowdTicketAnswer> {
  const no = (message: string): CrowdTicketAnswer => ({ ok: false, message });
  const [{ data: room, error }, { data: players }, { data: secrets }] = await Promise.all([readRoom(client, roomId), readPlayers(client, roomId), readPrivatePuzzles(client, roomId)]);
  if (error || !room || !players || !secrets) return no("Something went wrong. Try again.");
  const here = players.filter((p) => p.status !== "left");
  const me = who === "tv" ? null : here.find((p) => p.user_id === who.userId);
  if (me === undefined) return no("You are not part of this room.");
  const pub = room.puzzles_public[round - 1];
  const start = Date.parse(room.phase_started_at ?? "");
  if (!pub || room.disbanded_at || room.status !== "in_progress" || room.current_round !== round || room.phase !== "puzzle" || !Number.isFinite(start)) return no("That round is over.");
  const puzzle = mergePuzzle(pub, secrets[round - 1]);
  const stamp = crowdFieldOf(puzzle);
  const app = stamp && games(stamp.id, stamp.rev);
  const dealt = app?.deal(puzzle);
  const slots = here.map((p) => p.player_slot).filter((slot) => slot >= 1 && slot <= CROWD_SEATS).sort((a, b) => a - b);
  if (!stamp || !dealt || !slots.length) return no("This round isn’t played together.");
  const dark = lookingOnDark(room, round, room.round_count ?? 0, match);
  if (!me && dark) return no("The last round isn’t shown until the winner is.");
  const ticket = await signCrowdTicket(
    {
      kind: "crowd", room: room.id, gi: gameIndexOf(room), round, game: stamp.id, rev: stamp.rev, ...dealt, level: puzzleLevel(puzzle), t0: start,
      role: me ? "player" : "tv", slot: me?.player_slot ?? 0, slots, dark, exp: Math.max(now, start) + puzzleDurationMs(puzzle),
    },
    secret,
  );
  return { ok: true, ticket };
}
