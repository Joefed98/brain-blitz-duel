/**
 * Bans and picks, the server half (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): the steps of a draft of three or more
 * (groupDraft.ts) and every draft's scouting. Each outcome is decided once, from the stored choices and the room's seed, and
 * written once. Called from startRoomFn and advancePhaseFn (duel.functions.ts); nothing here runs for a room without a draft.
 */
import type { Db } from "@/lib/data/db.server";
import { asJson } from "@/lib/data/db.server";
import { closeRoomLineup, readDraftScout, readRoomDraftChoices, roomDraftNext } from "@/lib/data/roomChoices.server";
import type { DuelRow, PuzzleData, PuzzleType } from "../types";
import { draftSeed } from "./draft.server";
import { SCOUT_MIN_SCORES, type DraftScout } from "./draftScout";
import { groupOpen, groupOutMs, type GroupDraftState } from "./groupDraft";
import { groupBans, groupLineup } from "./rules";

export interface DraftSeat {
  user_id: string;
  player_slot: number;
}

/**
 * The scouting for these players over these built games: one figure a seat and game, or null without enough to say. A read
 * that fails, or is slow, leaves the draft without figures rather than keep the room waiting.
 */
export async function draftScoutFor(client: Db, seats: readonly DraftSeat[], games: readonly PuzzleData[], at: string): Promise<DraftScout | undefined> {
  const levels = Object.fromEntries(games.map((g) => [g.type, String((g as { level?: unknown }).level ?? "normal")]));
  const read = readDraftScout(client, { users: seats.map((s) => s.user_id), games: levels, least: SCOUT_MIN_SCORES, at }).catch(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), SCOUT_WAIT_MS)));
  const got = await Promise.race([read, late]);
  clearTimeout(timer);
  if (!got || got.error || !got.data.length) return undefined;
  return Object.fromEntries(
    seats.map((s) => [String(s.player_slot), games.map((g) => got.data.find((r) => r.user === s.user_id && r.type === g.type)?.average ?? null)]),
  );
}
const SCOUT_WAIT_MS = 1_500;

/** Moves a draft of three or more on from the step it is at. True when this call closed the draft. */
export async function moveGroupDraft(
  client: Db,
  input: { room: Pick<DuelRow, "id" | "round_order">; gameIndex: number; state: GroupDraftState; active: readonly DraftSeat[]; phaseStart: number; at: string },
): Promise<boolean> {
  const { room, state } = input;
  if (state.step === "out") {
    // On its own clock, so the picks begin at the same moment on every phone.
    const at = new Date(input.phaseStart + groupOutMs(state)).toISOString();
    const { error } = await roomDraftNext(client, { roomId: room.id, from: "out", next: asJson({ step: "pick" }), at });
    if (error) throw new Error(`draft picks: ${error.message}`);
    return false;
  }
  if (state.step !== "ban" && state.step !== "pick") return false;
  const { data: rows, error } = await readRoomDraftChoices(client, room.id, input.gameIndex, state.step);
  if (error) throw new Error(`draft choices: ${error.message}`);
  const seed = await draftSeed(client, room.id);
  const slotOf = new Map(input.active.map((p) => [p.user_id, p.player_slot]));
  const choices = rows.flatMap((r) => (slotOf.has(r.user_id) ? [{ slot: slotOf.get(r.user_id)!, game: r.choice as PuzzleType }] : []));
  if (state.step === "ban") {
    const out = groupBans(state.shown, choices.map((c) => c.game), state.bans, seed);
    const tie = out.tie ? { games: out.tie.games, goes: out.tie.games.filter((g) => out.dropped.includes(g)) } : null;
    const { error: moveError } = await roomDraftNext(client, {
      roomId: room.id,
      from: "ban",
      next: asJson({ step: "out", counts: out.counts, out: out.dropped, tie }),
      at: input.at,
    });
    if (moveError) throw new Error(`draft bans: ${moveError.message}`);
    return false;
  }
  const order = (room.round_order ?? []) as unknown as PuzzleType[];
  // The room's own rounds first (dealt with the shown games, never on show), then the drafted ones.
  const drawn = order.slice(state.shown.length).map((game) => ({ game, by: [] as number[], drawn: true as const }));
  const lineup = [...drawn, ...groupLineup(groupOpen(state), choices, state.rounds, seed)];
  const { data: closed, error: closeError } = await closeRoomLineup(client, {
    roomId: room.id,
    from: null,
    keep: lineup.map((r) => order.indexOf(r.game)),
    result: asJson({ step: "done", in: [], lineup }),
    at: input.at,
  });
  if (closeError) throw new Error(`draft close: ${closeError.message}`);
  return closed === true;
}
