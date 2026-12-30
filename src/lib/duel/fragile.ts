/**
 * Fragile's round plumbing (fragileRev 1, Speed, 27 Dec 2026; docs/arcade-standard/fragile.md): the phone sends the
 * finger's log (its place and whether it is down, on the tick applied); the server replays it on the STORED seed (one
 * from the level's proved deal, fragileDeal.server.ts) at the stored level and keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { FR_CHECKPOINT_INTERVAL, FR_CHECKPOINT_KEYS, FRAGILE_REV, fragileCheckpoint, fragileGameFor, fragileLevelOf, fragileStdParts, fragileWon, type FragileCheckpoint, type FragileState } from "@/lib/arcade/fragile";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { FragilePuzzleData } from "./types";

export type { FragilePuzzleData } from "./types";
export { FRAGILE_TIME_MS } from "./types";

/** A stored puzzle read as Fragile's, or null. */
export function fragileDealOf(puzzle: unknown): FragilePuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "fragile" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || p["fragileRev"] !== FRAGILE_REV) return null;
  if (p["fragileInputRev"] !== undefined && p["fragileInputRev"] !== 1) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as FragilePuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<FragileState, FragileCheckpoint>>>();
function runFor(levelName?: Level | null) {
  const level = fragileLevelOf(levelName);
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<FragileState, FragileCheckpoint>({ tag: "fragile", game: fragileGameFor(level), checkpoint: fragileCheckpoint, keys: FR_CHECKPOINT_KEYS, interval: FR_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}

export const encodeFragileRun = runFor("normal").encode;
export const decodeFragileRun = runFor("normal").decode;

export interface FragileResult extends FlatReplay<FragileState, FragileCheckpoint> {
  won: boolean;
  /** 1 every globe is in or gone, 2 the clock. */
  why: number;
  globes: number;
  banked: number;
  broken: number;
  /** Globes banked that had earned their mark, and the most up at once. */
  juggled: number;
  most: number;
  parts: StdPart[];
}

/** The single place a Fragile score is worked out. */
export function replayFragileRun(seed: number, raw: string, level?: Level | null, observe?: (state: FragileState) => void): FragileResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, won: fragileWon(s), why: s.ended, globes: s.rack.length, banked: s.banked, broken: s.smashed, juggled: s.juggled, most: s.most, parts: fragileStdParts(s) };
}
