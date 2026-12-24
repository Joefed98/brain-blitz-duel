/** The shared-field games the server can run (a ticket naming anything else is refused). Stage 1 has one. */
import type { FieldGame } from "./game";
import { rallyLiveGame } from "./rallyLive";

/** Any field game, its state opaque to the server and the wire. */
export type AnyFieldGame = FieldGame<{ tick: number }>;

const GAMES: readonly AnyFieldGame[] = [rallyLiveGame as unknown as AnyFieldGame];

export function fieldGameFor(id: string, rev: number): AnyFieldGame | null {
  return GAMES.find((g) => g.id === id && g.rev === rev) ?? null;
}

/** What GET /live/field/supported answers: `<id>@<rev>`. */
export const FIELD_SUPPORTED: readonly string[] = GAMES.map((g) => `${g.id}@${g.rev}`);
