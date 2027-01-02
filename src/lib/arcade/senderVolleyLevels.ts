/**
 * Return to Sender's levels on senderRev 3 as plain data (1 Jan 2027; docs/arcade-standard/sender.md, "Rev 3"). No import of game
 * code, so the level pictures and the help read them without loading the sim. senderRev 1 and 2 keep senderLevels.ts.
 */
import type { Level } from "@/lib/levels/levels";

export interface VolleyLevel {
  /** A falling missile, 1/256 px a tick (a heavy's is four fifths of it). */
  speed: number;
  /** How long the well holds, ticks, from the first catch. */
  hold: number;
  /** How far off its own ship a line may point and still be turned onto it, 1/65536 of a turn (182 is a degree). */
  assist: number;
  /** The line turns gold when the missile would go home. */
  gold: boolean;
  /** The line's length, px. */
  line: number;
  /** How far a ship drifts either side, px, and how long there and back takes, ticks. */
  sway: number;
  period: number;
  /** A second, quicker swing on top of the drift, 1/256 of it; and how far a ship bobs, px. */
  weave: number;
  bob: number;
  /** How untidy a volley is where it comes down, px. */
  spread: number;
  /** Ticks from one volley being dealt with to the next, and the longest a wave waits whatever you do. */
  gap: number;
  cap: number;
  /** Heavies carry two steel plates. */
  armour: boolean;
  /** Its own missiles the flagship takes, which is also how many it fires at once. */
  plates: number;
  /** Ships in each wave before the flagship, and how many of them in all are twins and heavies. */
  waves: readonly number[];
  twins: number;
  heavies: number;
  /** Full houses that pay the whole part. */
  full: number;
}

export const VOLLEY_LEVELS: Readonly<Record<Level, VolleyLevel>> = {
  easy: {
    speed: 448, hold: 480, assist: 2367, gold: true, line: 120, sway: 20, period: 420, weave: 0, bob: 0, spread: 16, gap: 36, cap: 900,
    armour: false, plates: 3, waves: [2, 3, 3, 3, 3], twins: 3, heavies: 2, full: 2,
  },
  normal: {
    speed: 525, hold: 430, assist: 1820, gold: true, line: 92, sway: 32, period: 360, weave: 51, bob: 0, spread: 26, gap: 24, cap: 520,
    armour: true, plates: 3, waves: [2, 3, 3, 4, 4], twins: 4, heavies: 4, full: 2,
  },
  hard: {
    speed: 614, hold: 390, assist: 1365, gold: false, line: 74, sway: 44, period: 320, weave: 90, bob: 6, spread: 36, gap: 22, cap: 430,
    armour: true, plates: 4, waves: [3, 3, 4, 4, 4], twins: 5, heavies: 6, full: 2,
  },
  expert: {
    speed: 691, hold: 370, assist: 1092, gold: false, line: 56, sway: 56, period: 290, weave: 128, bob: 10, spread: 46, gap: 18, cap: 390,
    armour: true, plates: 4, waves: [3, 4, 4, 4, 4], twins: 6, heavies: 7, full: 2,
  },
};
/** Ships in a level's whole run, the flagship counted. */
export const volleyShips = (o: VolleyLevel): number => o.waves.reduce((n, w) => n + w, 1);
