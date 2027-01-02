/**
 * Outpost round plumbing on outpostRev 3 (the older stamps: outpost.ts): the phone sends its builds, upgrades, sales, Go and
 * bridge with the sim tick each applied on; the server replays them with the STORED seed and level and keeps its own score.
 */
import { VY_LEVELS, VY_WAVES, vyCheckpoint, vyGameFor, vyParts, type VyCheckpoint, type VyLevel, type VyState } from "@/lib/arcade/outpostValleys";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export const VY_CHECKPOINT_INTERVAL = 120;
export const VY_CHECKPOINT_KEYS = ["tick", "coins", "ended", "checksum"] as const;
export const vyLevelOf = (level: unknown): VyLevel => (VY_LEVELS.includes(level as VyLevel) ? (level as VyLevel) : "normal");

const runs = new Map<VyLevel, ReturnType<typeof makeArcadeRun<VyState, VyCheckpoint>>>();
function runFor(level: VyLevel) {
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<VyState, VyCheckpoint>({ tag: "outpost", game: vyGameFor(level), checkpoint: vyCheckpoint, keys: VY_CHECKPOINT_KEYS, interval: VY_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}
export const encodeValleysRun = runFor("normal").encode;
export const decodeValleysRun = runFor("normal").decode;

export interface ValleysResult extends FlatReplay<VyState, VyCheckpoint> {
  /** Waves seen off; waves that lost the base nothing; waves started early and held clean. */
  held: number;
  waves: number;
  clean: number;
  earlyHeld: number;
  health: number;
  coins: number;
  raises: number;
  upgrades: number;
  built: number;
  /** The last wave seen off with the base standing. */
  finished: boolean;
  parts: StdPart[];
}

/** The single place an outpostRev 3 score is worked out. `observe` (display only): each state the replay steps to. */
export function replayValleysRun(seed: number, raw: string, level?: unknown, observe?: (state: VyState) => void): ValleysResult {
  const r = runFor(vyLevelOf(level)).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r, held: s.out.length, waves: VY_WAVES, clean: s.out.filter((w) => !w[1]).length, earlyHeld: s.out.filter((w) => w[0] > 0 && !w[1]).length,
    health: s.hp, coins: s.coins, raises: s.raises, upgrades: s.ups, built: s.built, finished: s.ended === 1, parts: vyParts(s),
  };
}
