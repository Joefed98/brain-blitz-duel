/** Every party game with its scripted player, by its live id: what the checks and tools play (play.ts). */
import type { PartySim, PartyState } from "../../src/lib/live/games/party/kit";
import { offBalance, type BalanceState } from "../../src/lib/live/games/party/offBalance";
import { ringOut, type RingState } from "../../src/lib/live/games/party/ringOut";
import { jumpStart } from "../../src/lib/live/games/party/jumpStart";
import { storm } from "../../src/lib/live/games/party/storm";
import { hotPotato } from "../../src/lib/live/games/party/hotPotato";
import { lastFloor } from "../../src/lib/live/games/party/lastFloor";
import { blastMaze } from "../../src/lib/live/games/party/blastMaze";
import { goingUp } from "../../src/lib/live/games/party/goingUp";
import { spitfire } from "../../src/lib/live/games/party/spitfire";
import { brink } from "../../src/lib/live/games/party/brink";
import { deadStill } from "../../src/lib/live/games/party/deadStill";
import { deflect } from "../../src/lib/live/games/party/deflect";
import { bluff } from "../../src/lib/live/games/party/bluff";
import { decoys } from "../../src/lib/live/games/party/decoys";
import { goldGrab } from "../../src/lib/live/games/party/goldGrab";
import { balancePlay, bluffPlay, decoyPlay, brinkPlay, deflectPlay, floorPlay, goldPlay, jumpPlay, mazePlay, potatoPlay, ringPlay, skyPlay, upPlay, stillPlay, stormPlay } from "./bots";
import type { Play } from "./play";

export interface ScriptedGame {
  game: PartySim<PartyState>;
  play: Play<PartyState>;
  /** Signed as a game of luck: nobody is better at it, so nobody may come out better. */
  luck?: boolean;
  /** One line on how a match went, for tune.ts. */
  tell?(s: PartyState): string;
}
/** A seat's parts, as they are added up. */
const told = <S extends PartyState>(game: PartySim<S>) => (s: S): string => s.seats.flatMap((p, i) => (p ? [game.parts(s, i).map((q) => q.points).join("+")] : [])).join("  ");
const line = <S extends PartyState>(game: PartySim<S>, play: Play<S>, tell: (s: S) => string = told(game)): ScriptedGame => ({ game: game as unknown as PartySim<PartyState>, play: play as unknown as Play<PartyState>, tell: (s) => tell(s as unknown as S) });

export const GAMES: Readonly<Record<string, ScriptedGame>> = {
  offbalance: line(offBalance, balancePlay, (s: BalanceState) => s.seats.flatMap((p) => (p ? [`${p.time}+${p.place}+${p.tips}`] : [])).join("  ")),
  ringout: line(ringOut, ringPlay, (s: RingState) => s.seats.flatMap((p) => (p ? [`${p.pushes}:${p.points}+${ringOut.parts(s, s.seats.indexOf(p))[1]!.points}+${p.place}`] : [])).join("  ")),
  joinstorm: line(storm, stormPlay),
  jumpstart: line(jumpStart, jumpPlay),
  lastfloor: line(lastFloor, floorPlay),
  hotpotato: line(hotPotato, potatoPlay),
  brink: line(brink, brinkPlay),
  goldgrab: line(goldGrab, goldPlay),
  deadstill: line(deadStill, stillPlay),
  deflect: line(deflect, deflectPlay),
  blastmaze: line(blastMaze, mazePlay),
  spitfire: line(spitfire, skyPlay),
  goingup: { ...line(goingUp, upPlay), luck: true },
  bluff: line(bluff, bluffPlay),
  decoys: line(decoys, decoyPlay),
};
