/** Every party game with its scripted player, by its live id: what the checks and tools play (play.ts). */
import type { PartySim, PartyState } from "../../src/lib/live/games/party/kit";
import { offBalance, type BalanceState } from "../../src/lib/live/games/party/offBalance";
import { ringOut, type RingState } from "../../src/lib/live/games/party/ringOut";
import { balancePlay, ringPlay } from "./bots";
import type { Play } from "./play";

export interface ScriptedGame {
  game: PartySim<PartyState>;
  play: Play<PartyState>;
  /** One line on how a match went, for tune.ts. */
  tell?(s: PartyState): string;
}
const line = <S extends PartyState>(game: PartySim<S>, play: Play<S>, tell?: (s: S) => string): ScriptedGame => ({ game: game as unknown as PartySim<PartyState>, play: play as unknown as Play<PartyState>, ...(tell ? { tell: (s) => tell(s as unknown as S) } : {}) });

export const GAMES: Readonly<Record<string, ScriptedGame>> = {
  offbalance: line(offBalance, balancePlay, (s: BalanceState) => s.seats.flatMap((p) => (p ? [`${p.time}+${p.place}+${p.tips}`] : [])).join("  ")),
  ringout: line(ringOut, ringPlay, (s: RingState) => s.seats.flatMap((p) => (p ? [`${p.pushes}:${p.points}+${ringOut.parts(s, s.seats.indexOf(p))[1]!.points}+${p.place}`] : [])).join("  ")),
};
