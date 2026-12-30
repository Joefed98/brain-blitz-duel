/**
 * Return to Sender's levels as plain data (senderRev 1, 27 Dec 2026; docs/arcade-standard/sender.md). No import of game code,
 * so the levels registry and the level pictures read them without loading the sim.
 */
import type { Level } from "@/lib/levels/levels";

/** A gunship (one missile), a twin (two at once), a heavy (one slow, big missile) and the flagship (three at once). */
export type SenderShipKind = "gun" | "twin" | "heavy" | "flag";

export interface SenderLevel {
  /** A missile's speed as it leaves the ship, 1/256 px a tick (a heavy's is 72% of it). */
  speed: number;
  /** Ticks between a ship's shots, as a share (%) of the ship's own. */
  pace: number;
  /** How long the well holds, ticks. */
  hold: number;
  /** The six waves. */
  waves: readonly (readonly SenderShipKind[])[];
  /** Hits a twin, a heavy and the flagship take from its own missiles (a gunship: one). */
  own: Readonly<Record<SenderShipKind, number>>;
  /** Hits they take from another ship's missile; 0: armoured, only its own missile can hurt it. */
  other: Readonly<Record<SenderShipKind, number>>;
  /** How long a line a missile shows once it is yours, the way it would leave now, px. It always stops well short of a ship. */
  line: number;
  /**
   * senderRev 2: the send-off. A missile let go of on a line that passes its own sender by no more than this is turned onto it,
   * 1/65536 of a turn (182 is a degree).
   */
  sendOff: number;
  /** The most missiles in the air at once. */
  most: number;
}

export const SENDER_LEVELS: Readonly<Record<Level, SenderLevel>> = {
  easy: {
    speed: 435, pace: 125, hold: 220, line: 92, sendOff: 1274, most: 5,
    waves: [["gun"], ["gun", "gun"], ["gun", "twin"], ["twin", "heavy", "gun"], ["gun", "twin", "heavy", "gun"], ["flag"]],
    own: { gun: 1, twin: 1, heavy: 1, flag: 2 }, other: { gun: 1, twin: 2, heavy: 2, flag: 4 },
  },
  normal: {
    speed: 499, pace: 115, hold: 170, line: 66, sendOff: 1274, most: 7,
    waves: [["gun"], ["gun", "gun"], ["gun", "twin"], ["twin", "heavy", "gun"], ["gun", "twin", "heavy", "gun"], ["flag"]],
    own: { gun: 1, twin: 1, heavy: 1, flag: 3 }, other: { gun: 1, twin: 2, heavy: 2, flag: 6 },
  },
  hard: {
    speed: 589, pace: 105, hold: 150, line: 50, sendOff: 1092, most: 8,
    waves: [["gun"], ["gun", "twin"], ["gun", "heavy", "gun"], ["twin", "heavy", "gun"], ["gun", "twin", "heavy", "twin"], ["flag"]],
    own: { gun: 1, twin: 1, heavy: 1, flag: 4 }, other: { gun: 1, twin: 0, heavy: 0, flag: 0 },
  },
  expert: {
    speed: 678, pace: 95, hold: 125, line: 38, sendOff: 1092, most: 9,
    waves: [["gun", "gun"], ["gun", "twin"], ["twin", "heavy", "gun"], ["twin", "heavy", "twin"], ["heavy", "twin", "heavy", "twin"], ["flag"]],
    own: { gun: 1, twin: 2, heavy: 1, flag: 5 }, other: { gun: 0, twin: 0, heavy: 0, flag: 0 },
  },
};
