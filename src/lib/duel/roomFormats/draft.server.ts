/**
 * The 1v1 draft, server half (stage 9 PR 5): each step (a player's ban or pick, or the room's seeded fill for a missed
 * turn), the close after the fourth, and the best of three's early stop. Called from castDraftFn and advancePhaseFn
 * (duel.functions.ts); every write goes through the data layer (src/lib/data/roomChoices.server.ts). Nothing here runs
 * for a room without a draft.
 */
import type { Db } from "@/lib/data/db.server";
import { asJson } from "@/lib/data/db.server";
import { readRoomResults } from "@/lib/data/results.server";
import { closeRoomDraft, closeRoomLineup, readFormatPrivate, roomDraftStep } from "@/lib/data/roomChoices.server";
import { orThrow } from "../dbError";
import { placeFactOf, placeSeatsOf } from "../placeRule";
import { roundPlacingsOf } from "../scoring";
import { roomTieRounds } from "../tieBreak";
import { liveSide, roundAhead } from "../roundRank";
import type { DuelRow } from "../types";
import { draftStateOf, draftSteps, type DraftRoomState } from "./draft";
import { DRAFT_STEPS, draftApply, draftGames, draftOpen } from "./rules";

export async function draftSeed(client: Db, roomId: string): Promise<number> {
  const { data, error } = await readFormatPrivate(client, roomId);
  if (error) throw new Error(`draft seed: ${error.message}`);
  return typeof data?.["seed"] === "number" ? (data["seed"] as number) : 0;
}

/**
 * Takes the turn now: the player's open game, or (`choice` null or not open: the 15 s ran out) the room's seeded one.
 * Written once (a second writer for the same turn does nothing); the fourth step closes the draft. True when this call
 * closed it.
 */
export async function takeDraftStep(
  client: Db,
  input: { room: Pick<DuelRow, "id" | "round_order">; state: DraftRoomState; choice: unknown; at: string },
): Promise<boolean> {
  const { room, state } = input;
  const seed = await draftSeed(client, room.id);
  const steps = draftSteps(state);
  let done = state;
  if (steps < DRAFT_STEPS.length) {
    const next = draftApply(state, input.choice, seed);
    const taken = [...next.banned, ...next.picked].find((g) => !state.banned.includes(g) && !state.picked.includes(g));
    const filled = taken !== input.choice;
    done = { ...state, banned: next.banned, picked: next.picked, filled: [...state.filled, filled] };
    const { data: wrote, error } = await roomDraftStep(client, { roomId: room.id, steps, draft: asJson(done), at: input.at });
    if (error) throw new Error(`draft step: ${error.message}`);
    if (wrote !== true) return false;
  }
  if (draftSteps(done) < DRAFT_STEPS.length) return false;
  return closeDraft(client, room, done, seed, input.at);
}

/**
 * Closes the draft: the two picks and the decider (the seed's, from the two left) become the match's three rounds; the
 * decider is round 3's masked Mystery round, revealed by its wheel only if the match needs it. In the signed draft (rev 2) it
 * is drawn and shown as the draft ends.
 */
async function closeDraft(
  client: Db,
  room: Pick<DuelRow, "id" | "round_order">,
  state: DraftRoomState,
  seed: number,
  at: string,
): Promise<boolean> {
  const games = draftGames(state, seed);
  if (!games) return false;
  const order = (room.round_order ?? []) as unknown as string[];
  const keep = games.map((g) => order.indexOf(g));
  if (keep.some((k) => k < 0)) throw new Error("draft close: a kept game is not in the pool");
  if (state.rev === 2) {
    // The signed draft draws the decider in front of both players: three open rounds, no wheel later.
    const { data, error } = await closeRoomLineup(client, {
      roomId: room.id,
      from: draftSteps(state),
      keep,
      result: asJson({ decider: games[2] }),
      at,
    });
    if (error) throw new Error(`draft close: ${error.message}`);
    return data === true;
  }
  // The decider stays the server's until its wheel (only if game 2 leaves the match open): the phones get the two left.
  const left = draftOpen(state);
  const { data, error } = await closeRoomDraft(client, {
    roomId: room.id,
    keep,
    result: asJson({ left }),
    mystery: asJson({ round: 3, wheel: left, decider: true }),
    at,
  });
  if (error) throw new Error(`draft close: ${error.message}`);
  return data === true;
}

/**
 * Whether a draft room's best of three is won once game `round` has its result: one player has won two (a level game
 * counts for nobody, so a drawn game can take it to the decider). False for every other room. A failed read throws: the
 * room waits on its results for the phones' next tick rather than playing a game past a match already won.
 */
export async function draftMatchClinched(
  client: Db,
  room: Pick<DuelRow, "id" | "round_count" | "format_state"> & Partial<Pick<DuelRow, "puzzles_public">>,
  round: number,
): Promise<boolean> {
  const state = draftStateOf(room.format_state);
  const tie = roomTieRounds(room.puzzles_public);
  if (!state || round >= (room.round_count ?? 3)) return false;
  const rows = orThrow(await readRoomResults(client, room.id), "draft match results") ?? [];
  const wins = new Map<number, number>();
  for (let r = 1; r <= round; r++) {
    const [rowA, rowB] = state.seats.map((slot) => rows.find((x) => x.player_slot === slot && x.round_number === r));
    // placeRev 2 (placeRule.ts): a game is won by whoever its points went to; a game both score 0 in goes to nobody.
    if (placeSeatsOf(room.puzzles_public?.[0]) !== undefined) {
      const placed = roundPlacingsOf(rows, state.seats.map((slot) => ({ slot })), r, tie);
      const [one, two] = state.seats.map((slot) => placed.get(slot)!.points);
      if (one !== two) wins.set(state.seats[one! > two! ? 0 : 1]!, (wins.get(state.seats[one! > two! ? 0 : 1]!) ?? 0) + 1);
      continue;
    }
    // A live round goes to its match's winner (roundRank.ts liveSide), whatever either player scored.
    const live = liveSide(rowA?.extra, rowB?.extra);
    if (live) {
      if (live !== "draw") wins.set(state.seats[live === "a" ? 0 : 1]!, (wins.get(state.seats[live === "a" ? 0 : 1]!) ?? 0) + 1);
      continue;
    }
    const [a, b] = [rowA, rowB].map((row) => ({ score: row?.score ?? 0, place: placeFactOf(row?.extra) }));
    // The rounds are placed as the match's own points place them (roundRank.ts roundAhead).
    const lead = roundAhead([a!, b!])(a!, b!);
    if (lead === 0) continue;
    const winner = lead > 0 ? state.seats[0] : state.seats[1];
    wins.set(winner, (wins.get(winner) ?? 0) + 1);
  }
  return [...wins.values()].some((w) => w >= 2);
}
