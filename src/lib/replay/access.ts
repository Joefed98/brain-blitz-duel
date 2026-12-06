/**
 * When stored logs and answers may be served for replays. Other players' runs
 * leave the server only once a round has closed for EVERYONE: the reveal phase
 * still accepts a lagging phone's answer (the submit server function takes "puzzle" and
 * "reveal"), so replays wait for the results screen ("result") or later; a room's
 * last round waits for the winner reveal (finalRoundHeld).
 */
import { TOTAL_ROUNDS, type DuelRow } from "@/lib/duel/types";

export const REPLAY_OPEN_PHASES = ["result", "standings", "winner_reveal"] as const;

/**
 * The final round's hold (stage 3 PR 10, 4 Dec 2026): in a room's last round (round >= round_count) other players'
 * results stay closed until the winner reveal (or the room has finished), so no rival's final score is out before it.
 * The same rule as public.duel_round_ended (20261204130000_final_round_results_held.sql). A room without a round count
 * (older test rooms) counts as TOTAL_ROUNDS, the column's default.
 */
export function finalRoundHeld(
  room: Pick<DuelRow, "status" | "phase"> & { round_count?: number | null },
  round: number,
): boolean {
  if (room.status === "finished") return false;
  const last = typeof room.round_count === "number" && room.round_count >= 1 ? room.round_count : TOTAL_ROUNDS;
  return round >= last && room.phase !== "winner_reveal";
}

export function replayRoundClosed(
  room: Pick<DuelRow, "status" | "current_round" | "phase"> & { round_count?: number | null },
  round: number,
): boolean {
  if (!Number.isInteger(round) || round < 1) return false;
  if (room.status === "finished") return true;
  if (room.status !== "in_progress") return false;
  if (finalRoundHeld(room, round)) return false;
  if (room.current_round > round) return true;
  return (
    room.current_round === round && (REPLAY_OPEN_PHASES as readonly string[]).includes(room.phase)
  );
}

/** The whole game's replays (the podium): only once the room has finished. */
export function replayGameClosed(room: Pick<DuelRow, "status">): boolean {
  return room.status === "finished";
}

/** The largest stored answer a replay will carry (the intro demos' allowance). */
export const REPLAY_MAX_ANSWER_CHARS = 400_000;
