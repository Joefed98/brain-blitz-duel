/**
 * How a room's screens change over without an empty or half-filled one between them (speed pass, 24 Dec 2026). Display
 * only: the server alone moves a room and stores its results; this only decides when a phone shows what it was sent.
 */
import type { DuelRow, RoundResultRow } from "./types";

/** The longest the results screen waits, behind the answer reveal, for everyone's scores. */
export const RESULTS_WAIT_MS = 600;

type Room = Pick<DuelRow, "id" | "phase" | "current_round">;

/**
 * Shows the room's news as it comes, with one exception. Everyone's results become readable as the results phase begins:
 * the phone used to open that screen first and read them after, so it said "No answer" for everyone else until they came.
 * They are now read behind the reveal and shown together with the screen: never held longer than `waitMs`, never held for
 * a failed read, and any later news of the room (or a full read of it) goes first.
 */
export function roomHandover<R extends Room>(deps: {
  /** The room on screen now. */
  current: () => R | null;
  show: (room: R) => void;
  read: (roomId: string) => Promise<RoundResultRow[]>;
  /** The rows read; `inTime` when they came before the screen changed, so it need not read them again. */
  results: (rows: RoundResultRow[], room: R, inTime: boolean) => void;
  waitMs?: number;
}): { next: (room: R) => void; stop: () => void } {
  let turn = 0;
  return {
    next(room) {
      const mine = ++turn;
      const was = deps.current();
      if (was?.phase !== "reveal" || room.phase !== "result" || was.current_round !== room.current_round) return deps.show(room);
      let shown = false;
      const show = () => {
        if (shown || mine !== turn) return;
        shown = true;
        // A full read may have moved the room on meanwhile: never back.
        const now = deps.current();
        if (now?.phase === "reveal" && now.current_round === room.current_round) deps.show(room);
      };
      const timer = setTimeout(show, deps.waitMs ?? RESULTS_WAIT_MS);
      void deps.read(room.id).then(
        (rows) => {
          clearTimeout(timer);
          if (mine !== turn) return;
          deps.results(rows, room, !shown);
          show();
        },
        () => {
          clearTimeout(timer);
          show();
        },
      );
    },
    stop() {
      turn++;
    },
  };
}

/**
 * This device's own stored result as its realtime event carries it, so its score shows without waiting for the read the
 * same event asks for (two requests, and up to a second's wait while others' results land). That read still follows and
 * stands. Null for anyone else's row, or when the event left anything out (a long run's log can be too big for one).
 */
export function ownResultFrom(event: Partial<RoundResultRow>, mySlot: number | null): RoundResultRow | null {
  if (mySlot === null || event.player_slot !== mySlot || !event.id) return null;
  if (typeof event.score !== "number" || typeof event.round_number !== "number" || typeof event.is_correct !== "boolean") return null;
  if (event.answer === undefined || event.extra === undefined || event.ms_remaining === undefined) return null;
  return event as RoundResultRow;
}

/** How long the lead phone has to ask for a step before the others do: a little apart, so a full room never asks at once. */
export const stepInMs = (slot: number): number => 1_200 + (((slot % 4) + 4) % 4) * 300;
/** The same at the end of a 3-2-1, which can't wait for a lead that is asleep: only far enough apart that the first usually does it. */
export const goStepInMs = (slot: number): number => 150 + (((slot % 4) + 4) % 4) * 100;
