/**
 * The games the live match server can judge (Wave 0 PR 1, docs/wave-0/plan.md section 5). Wave 0 has one: Blockzone
 * as rooms deal it today, `blockfallRev 4` (Overcharge) at Normal. Each entry is the game's own sim (the module the
 * phone plays and the grader replays), its checkpoint and its answer encoder, so the live server never has a copy of a
 * rule: a game joins this table, never the other way round.
 *
 * `LIVE_SUPPORTED` is what the live Worker publishes (`/live/supported`, plan 1.3); the main app issues a ticket only for
 * a round whose game and stamp are on it. Pure.
 */
import type { ArcadeGame, ArcadeInputEvent } from "@/lib/arcade/engine";
import { bfCheckpoint, blockfallGameFor, BF_CHECKPOINT_INTERVAL, BLOCKFALL_REV_OVERCHARGE, type BfState } from "@/lib/arcade/blockfall";
import { encodeBlockfallRun } from "@/lib/duel/blockfall";
import type { Level } from "@/lib/levels/levels";

/** The checkpoint shape every live game's answer carries: a tick and a checksum (plus the game's own fields). */
export interface LiveCheckpoint {
  tick: number;
  checksum: number;
}

export interface LiveRunRecord<C extends LiveCheckpoint> {
  seed: number;
  claimedScore: number;
  events: ArcadeInputEvent[];
  endTick: number;
  checkpoints: C[];
}

/** One judgeable game: everything the judge needs, from the game's own modules. */
export interface LiveGameSpec<S = unknown, C extends LiveCheckpoint = LiveCheckpoint> {
  /** `<type>@<rev>` (Normal only in wave 0). */
  key: string;
  type: string;
  rev: number;
  level: Level;
  game: ArcadeGame<S, ArcadeInputEvent | null>;
  checkpoint: (state: S) => C;
  interval: number;
  /** Today's answer string for the run (the format the grader reads). */
  encode: (run: LiveRunRecord<C>) => string;
}

const blockzone: LiveGameSpec<BfState, ReturnType<typeof bfCheckpoint>> = {
  key: `blockfall@${BLOCKFALL_REV_OVERCHARGE}`,
  type: "blockfall",
  rev: BLOCKFALL_REV_OVERCHARGE,
  level: "normal",
  game: blockfallGameFor(BLOCKFALL_REV_OVERCHARGE, "normal"),
  checkpoint: bfCheckpoint,
  interval: BF_CHECKPOINT_INTERVAL,
  encode: (run) => encodeBlockfallRun(run),
};

const TABLE: readonly LiveGameSpec[] = [blockzone as unknown as LiveGameSpec];

/** The games and stamps the live server judges, as `<type>@<rev>`. */
export const LIVE_SUPPORTED: readonly string[] = TABLE.map((spec) => spec.key);

/** The spec for a dealt round, or null when the live server can't judge it (that round is played the old way). */
export function liveGameFor(type: string, rev: number | null | undefined, level: Level | null | undefined): LiveGameSpec | null {
  const lv = level ?? "normal";
  return TABLE.find((spec) => spec.type === type && spec.rev === rev && spec.level === lv) ?? null;
}
