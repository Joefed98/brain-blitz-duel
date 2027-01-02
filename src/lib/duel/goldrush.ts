/**
 * Gold Rush's round plumbing (goldrushRev 1, Retro, Dec 2026; docs/arcade-standard/goldrush.md): the phone sends its
 * move log; the server replays it on the STORED seed (one from the level's proved deal, goldrushDeal.server.ts) at the
 * stored level and keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  goldrushCheckpoint, goldrushFullValue, goldrushGameFor, goldrushLevelOf, goldrushStdParts, GR_CHECKPOINT_INTERVAL, GR_CHECKPOINT_KEYS, GOLDRUSH_REV,
  type GoldrushCheckpoint, type GoldrushState,
} from "@/lib/arcade/goldrush";
import { GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT, GOLDRUSH_REV_SIZE } from "@/lib/arcade/goldrush2";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { GoldrushPuzzleData } from "./types";
import type { GoldrushPuzzleData } from "./types";

export { GOLDRUSH_TIME_MS } from "./types";

/** A stored puzzle read as Gold Rush's (goldrushRev 1, or 2 to 4: the depot cave, src/lib/duel/goldrush2.ts), or null. */
export function goldrushDealOf(puzzle: unknown): GoldrushPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "goldrush" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["goldrushRev"] !== GOLDRUSH_REV && p["goldrushRev"] !== GOLDRUSH_REV_DEPOT && p["goldrushRev"] !== GOLDRUSH_REV_DEEP && p["goldrushRev"] !== GOLDRUSH_REV_SIZE)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as GoldrushPuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<GoldrushState, GoldrushCheckpoint>>>();
function runFor(level?: Level | null) {
  const key = goldrushLevelOf(level);
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<GoldrushState, GoldrushCheckpoint>({ tag: "goldrush", game: goldrushGameFor(key), checkpoint: goldrushCheckpoint, keys: GR_CHECKPOINT_KEYS, interval: GR_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeGoldrushRun = runFor("normal").encode;
export const decodeGoldrushRun = runFor("normal").decode;

export interface GoldrushResult extends FlatReplay<GoldrushState, GoldrushCheckpoint> {
  escaped: boolean;
  /** 1 crushed, 2 out of lives, 3 the lamp went out, 4 the clock (0 on an escape). */
  why: number;
  gemsOut: number;
  valueOut: number;
  fullValue: number;
  pack: number;
  reached: number;
  lives: number;
  lampLeft: number;
  propsUsed: number;
  blasts: number;
  parts: StdPart[];
}

/** The single place a Gold Rush score is worked out. */
export function replayGoldrushRun(seed: number, raw: string, level?: Level | null, observe?: (state: GoldrushState) => void): GoldrushResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return {
    ...r,
    escaped: s.ended === 1,
    why: s.why,
    gemsOut: s.ended === 1 ? s.banked : 0,
    valueOut: s.ended === 1 ? s.bankedValue : 0,
    fullValue: goldrushFullValue(s.lv),
    pack: s.pack,
    reached: s.reached,
    lives: s.lives,
    lampLeft: s.ended === 1 ? s.lampLeft : 0,
    propsUsed: s.propsUsed,
    blasts: s.blasts,
    parts: goldrushStdParts(s) ?? [],
  };
}
