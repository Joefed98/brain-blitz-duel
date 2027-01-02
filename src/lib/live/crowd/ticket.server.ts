/**
 * A room's match on one field: its terms, and its tickets (docs/live/server-plan.md section 12). The terms are worked out
 * once, when the round's play opens (../attempt/), so all come out the same. A player asks for their own; a TV gets one
 * that opens no seat, and none at all in a dark last round.
 */
import type { Db } from "@/lib/data/db.server";
import { readLiveAttempt } from "@/lib/data/live.server";
import { readPlayers } from "@/lib/data/players.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import { gameIndexOf } from "@/lib/duel/betaRecord.server";
import { puzzleDurationMs } from "@/lib/duel/catalogue";
import { roomKnockout } from "@/lib/duel/roomFormats/knockout";
import { mergePuzzle } from "@/lib/duel/secrets";
import type { DuelPlayerRow, DuelRow, PuzzleData } from "@/lib/duel/types";
import { puzzleLevel } from "@/lib/levels/levels";
import type { CrowdManifest } from "../attempt/round";
import { lookingOnDark } from "../lastRound";
import { TICKET_AGAIN } from "../match/line";
import { liveRulesOf } from "../match/rules";
import { CROWD_SEATS } from "./game";
import { crowdAppGameFor, type CrowdAppLookup } from "./games.server";
import { signCrowdTicket } from "./protocol";
import { crowdFieldOf } from "./round";

export type CrowdTicketAnswer = { ok: true; ticket: string } | { ok: false; message: string };

/** The terms of the room's match in `round`, or why there can't be one: everybody in the room when it opens. `match`: a rated or tournament room; `rated`: a rated one. */
export function crowdManifest(room: DuelRow, players: readonly DuelPlayerRow[], puzzle: PuzzleData, round: number, start: number, match: boolean, games: CrowdAppLookup = crowdAppGameFor, rated = false): CrowdManifest | string {
  const stamp = crowdFieldOf(puzzle);
  const dealt = stamp && games(stamp.id, stamp.rev)?.deal(puzzle);
  const out = roomKnockout(room);
  const slots = players.filter((p) => p.status !== "left" && !out?.has(p.player_slot)).map((p) => p.player_slot).filter((slot) => slot >= 1 && slot <= CROWD_SEATS).sort((a, b) => a - b);
  if (!stamp || !dealt || !slots.length) return "This round isn’t played together.";
  return { kind: "crowd", game: stamp.id, rev: stamp.rev, seed: dealt.seed, slots, ranked: match, ...(rated ? { rated } : {}), dark: lookingOnDark(room, round, room.round_count ?? 0, match), t0: start, setup: { level: puzzleLevel(puzzle), deal: dealt.deal, ...liveRulesOf(stamp) } };
}

/** `who`: a signed-in player's account, or a TV whose code the caller has checked. `match`: a rated or tournament room. */
export async function crowdTicketFor(client: Db, who: { userId: string } | "tv", roomId: string, round: number, { secret, match, now, games = crowdAppGameFor }: { secret: string; match: boolean; now: number; games?: CrowdAppLookup }): Promise<CrowdTicketAnswer> {
  const no = (message: string): CrowdTicketAnswer => ({ ok: false, message });
  const [{ data: room, error }, { data: players }, { data: secrets }] = await Promise.all([readRoom(client, roomId), readPlayers(client, roomId), readPrivatePuzzles(client, roomId)]);
  if (error || !room || !players || !secrets) return no(TICKET_AGAIN);
  const me = who === "tv" ? null : players.find((p) => p.user_id === who.userId && p.status !== "left");
  if (me === undefined) return no("You are not part of this room.");
  const pub = room.puzzles_public[round - 1];
  const start = Date.parse(room.phase_started_at ?? "");
  if (!pub || room.disbanded_at || room.status !== "in_progress" || room.current_round !== round || room.phase !== "puzzle" || !Number.isFinite(start)) return no("That round is over.");
  const puzzle = mergePuzzle(pub, secrets[round - 1]);
  const gi = gameIndexOf(room);
  const { data: attempt, error: unread } = await readLiveAttempt(client, { duel_id: room.id, game_index: gi, round_number: round });
  if (unread) return no(TICKET_AGAIN);
  if (attempt && attempt.state !== "open") return no("That round is over.");
  const terms = attempt ? attempt.manifest : crowdManifest(room, players, puzzle, round, start, match, games);
  if (typeof terms === "string") return no(terms);
  if (terms.kind !== "crowd") return no("This round isn’t played together.");
  if (me && !terms.slots.includes(me.player_slot)) return no("This round started without you.");
  if (!me && terms.dark) return no("The last round isn’t shown until the winner is.");
  const until = attempt && { joinBy: Date.parse(attempt.join_by), playBy: Date.parse(attempt.play_by) };
  const ticket = await signCrowdTicket(
    {
      kind: "crowd", room: room.id, gi, round, game: terms.game, rev: terms.rev, seed: terms.seed, ...terms.setup, t0: terms.t0,
      role: me ? "player" : "tv", slot: me?.player_slot ?? 0, slots: terms.slots, dark: terms.dark, exp: until ? until.playBy : Math.max(now, start) + puzzleDurationMs(puzzle), ...(until ?? {}), ...(terms.rated && terms.setup.rules ? { ranked: true } : {}),
    },
    secret,
  );
  return { ok: true, ticket };
}
