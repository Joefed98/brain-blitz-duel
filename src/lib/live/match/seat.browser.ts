/**
 * A player taking their seat in a live round: the round's own stamp says which game, the game's rules are loaded, the app is
 * asked for the ticket, and the line opens. No look of its own: a game's screen (screens.ts) draws what the phone knows and
 * gives it the player's input. The caller stops it when the round or the screen goes.
 */
import type { PuzzleData } from "@/lib/duel/types";
import { CrowdPhone } from "../crowd/phone";
import { crowdFieldOf } from "../crowd/round";
import { FieldPhone } from "../field/phone";
import { liveFieldOf } from "../field/round";
import { TICKET_AGAIN, type MatchLine, type MatchLineDeps, type MatchLineState } from "./line";
import { openBrowserMatch } from "./matchLine.browser";

/** Any live game's state: the screen knows its own game's. */
type AnyState = { tick: number };
export type LiveSeat = { line: MatchLine; stop(): void } & ({ kind: "field"; phone: FieldPhone<AnyState> } | { kind: "crowd"; phone: CrowdPhone<AnyState> });

export interface SeatAsk {
  roomId: string;
  round: number;
  puzzle: PuzzleData;
  onState(state: MatchLineState, why: string): void;
  /** The app's ticket and the socket: a check gives its own. */
  ticket?(kind: "field" | "crowd"): Promise<{ ok: true; ticket: string } | { ok: false; message: string }>;
  open?: typeof openBrowserMatch;
}

async function askApp(kind: "field" | "crowd", data: { roomId: string; round: number }) {
  if (kind === "field") return (await import("../field/live.functions")).liveTicketFn({ data });
  return (await import("../crowd/crowd.functions")).crowdTicketFn({ data });
}

/** Null when this build doesn't have the round's game: the caller says so and the player has no seat. */
export async function takeLiveSeat({ roomId, round, puzzle, onState, ticket, open = openBrowserMatch }: SeatAsk): Promise<LiveSeat | null> {
  const [pair, crowd] = [liveFieldOf(puzzle), crowdFieldOf(puzzle)];
  const asks = (kind: "field" | "crowd"): MatchLineDeps["ticket"] => async () => {
    // One that throws (no signal) is asked for again by the line itself, as is the app's own "try again".
    const said = await (ticket ? ticket(kind) : askApp(kind, { roomId, round }));
    return said.ok ? said : { ...said, over: said.message !== TICKET_AGAIN };
  };
  if (pair) {
    const game = (await import("../field/games")).fieldGameFor(pair.id, pair.rev);
    if (!game) return null;
    const phone = new FieldPhone(game);
    const line = open("field", { phone, onState, ticket: asks("field") });
    return { kind: "field", phone, line, stop: line.stop };
  }
  const game = crowd && (await import("../crowd/games")).crowdGameFor(crowd.id, crowd.rev);
  if (!game) return null;
  const phone = new CrowdPhone(game);
  const line = open("crowd", { phone, onState, ticket: asks("crowd") });
  return { kind: "crowd", phone, line, stop: line.stop };
}
