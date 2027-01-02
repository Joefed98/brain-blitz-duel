/**
 * The live games with an attack (src/lib/live/games/kit/attack.ts), each with scripted players, for live-attack-kit-check: it plays
 * whole matches of each and holds them to the kit's rules. A game that uses the kit adds itself to the end of `ATTACK_USERS`; the
 * check fails for one that doesn't. Not a check itself.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { FieldGame } from "../src/lib/live/field/game";
import { blockzoneTradeGame } from "../src/lib/live/games/blockzone/trade";
import { ATTACK, type AttackLane, type AttackRules } from "../src/lib/live/games/kit/attack";
import { BOT_SHARP, BOT_STEADY, BotThumb } from "./live-blockzone-bot";

export interface AttackUser<S extends { tick: number }> {
  /** The game's folder in src/lib/live/games. */
  folder: string;
  game: FieldGame<S>;
  rules: AttackRules;
  lanes(s: S): readonly AttackLane[];
  /** This seat's run has ended there and then (topped out, sunk). */
  out(s: S, seat: number): boolean;
  /** A scripted player that attacks: its press on `tick`, from what it can see. */
  player(seat: number, seed: number): (s: S, tick: number) => ArcadeInputEvent | null;
  /** Seeds whose matches have hits answered, hits landed and hits waiting for their rest. */
  seeds: readonly number[];
}

export const attackUser = <S extends { tick: number }>(u: AttackUser<S>): AttackUser<{ tick: number }> => u as unknown as AttackUser<{ tick: number }>;

export const ATTACK_USERS: readonly AttackUser<{ tick: number }>[] = [
  attackUser({
    folder: "blockzone", game: blockzoneTradeGame, rules: ATTACK, seeds: [1, 2, 3, 4, 5, 6],
    lanes: (s) => s.seats.map((p) => p.lane),
    out: (s, seat) => s.seats[seat as 0 | 1].well.ended === 2,
    player(seat, seed) {
      const thumb = new BotThumb(seed * 31 + seat, seat ? BOT_STEADY : BOT_SHARP);
      return (s, tick) => {
        const p = thumb.press(s.seats[seat as 0 | 1].well, tick);
        return p && { t: tick, k: p.k, a: p.a, b: 0, c: 0, d: 0 };
      };
    },
  }),
];
