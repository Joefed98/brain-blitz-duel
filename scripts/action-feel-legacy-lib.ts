/**
 * The eight action-feel games' runs on the stamps dealt before 30 Dec 2026 (tool code), for action-feel-legacy-record (run once,
 * on the code as it stood on main) and action-feel-legacy-check (run on this code): each run's stored string, its server
 * score, whether the server flagged it, and a digest of the state it ends in.
 */
import { createHash } from "node:crypto";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { valleyCheckpoint, VALLEY_CHECKPOINT_INTERVAL } from "../src/lib/arcade/bastionValley";
import { chargebankCheckpointOf } from "../src/lib/arcade/chargebank2";
import { CB_CHECKPOINT_INTERVAL } from "../src/lib/arcade/chargebank";
import { flipCheckpoint, FLIP_CHECKPOINT_INTERVAL } from "../src/lib/arcade/flip";
import { inkCheckpoint, INK_CHECKPOINT_INTERVAL } from "../src/lib/arcade/inkBridge";
import { oneboltCheckpoint, OB_CHECKPOINT_INTERVAL } from "../src/lib/arcade/onebolt";
import { swallowCheckpoint, SWALLOW_CHECKPOINT_INTERVAL } from "../src/lib/arcade/swallow";
import { swingCheckpoint, SWING_CHECKPOINT_INTERVAL } from "../src/lib/arcade/swing";
import { encodeBastionValleyRun } from "../src/lib/duel/bastion";
import { encodeChargebankRun } from "../src/lib/duel/chargebank";
import { encodeFlipRun } from "../src/lib/duel/flip";
import { encodeInkBridgeRun } from "../src/lib/duel/inkBridge";
import { encodeOneboltRun } from "../src/lib/duel/onebolt";
import { encodeSwallowRun } from "../src/lib/duel/swallow";
import { encodeSwingRun } from "../src/lib/duel/swing";
import type { PuzzleData } from "../src/lib/duel/types";
import { replayGameFor } from "../src/lib/replay/steppers";
import { asPhone, graded, type ActionLevel } from "./action-gameplay-lib";
import { MOON_PHONE } from "./action-feel-legacy-moon";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PHONES: Record<string, { checkpoint: any; interval: number; encode: any }> = {
  swallow: { checkpoint: swallowCheckpoint, interval: SWALLOW_CHECKPOINT_INTERVAL, encode: encodeSwallowRun },
  onebolt: { checkpoint: oneboltCheckpoint, interval: OB_CHECKPOINT_INTERVAL, encode: encodeOneboltRun },
  chargebank: { checkpoint: chargebankCheckpointOf, interval: CB_CHECKPOINT_INTERVAL, encode: encodeChargebankRun },
  ricochet: MOON_PHONE,
  bastion: { checkpoint: valleyCheckpoint, interval: VALLEY_CHECKPOINT_INTERVAL, encode: encodeBastionValleyRun },
  swing: { checkpoint: swingCheckpoint, interval: SWING_CHECKPOINT_INTERVAL, encode: encodeSwingRun },
  flip: { checkpoint: flipCheckpoint, interval: FLIP_CHECKPOINT_INTERVAL, encode: encodeFlipRun },
  inkbridge: { checkpoint: inkCheckpoint, interval: INK_CHECKPOINT_INTERVAL, encode: encodeInkBridgeRun },
};
export const LEGACY_LEVELS: readonly ActionLevel[] = ["easy", "normal", "hard", "expert"];
/** Each game's stamp field and the stamps recorded, today's (as main stood) last. */
export const LEGACY_REVS: Readonly<Record<string, { field: string; revs: readonly number[] }>> = {
  swallow: { field: "swallowRev", revs: [1] },
  onebolt: { field: "boltRev", revs: [1] },
  chargebank: { field: "bankRev", revs: [1, 2] },
  ricochet: { field: "ricoRev", revs: [9, 10] },
  bastion: { field: "bastionRev", revs: [8] },
  swing: { field: "swingRev", revs: [20, 21, 22] },
  flip: { field: "flipRev", revs: [15, 16, 17] },
  inkbridge: { field: "inkRev", revs: [18, 19, 20] },
};
export const legacyPuzzle = (type: string, rev: number, seed: number, level: ActionLevel): PuzzleData =>
  ({ type, seed, [LEGACY_REVS[type]!.field]: rev, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;

export interface LegacyRun { type: string; rev: number; level: ActionLevel; seed: number; kind: string; raw: string; score: number; flagged: boolean; end: string }
export const digest = (state: unknown): string => createHash("sha256").update(JSON.stringify(state)).digest("hex").slice(0, 24);

/** A log played as a phone plays it on the code that is running: the string it sends, and what the server makes of it. */
export function legacyRun(type: string, rev: number, level: ActionLevel, seed: number, kind: string, events: readonly ArcadeInputEvent[]): LegacyRun {
  const puzzle = legacyPuzzle(type, rev, seed, level);
  const game = replayGameFor(puzzle)!;
  const { raw, state } = asPhone({ game, ...PHONES[type]! } as any, seed, events);
  const g = graded(puzzle, raw);
  return { type, rev, level, seed, kind, raw, score: g.score, flagged: g.flagged, end: digest(state) };
}
