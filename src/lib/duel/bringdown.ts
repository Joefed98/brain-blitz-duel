/**
 * Bring It Down's round plumbing (bringdownRev 1, Strategy, 27 Dec 2026; docs/arcade-standard/bringdown.md): the phone
 * sends the finger's log (its place and whether it is down, on the tick applied); the server replays it on the STORED seed
 * (one from the level's proved deal, bringdownDeal.server.ts) at the stored level and keeps its own score (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  BD_CHECKPOINT_INTERVAL, BD_CHECKPOINT_KEYS, BRINGDOWN_REV, bringdownCheckpoint, bringdownGameFor, bringdownLevelOf, bringdownStdParts, bringdownTotal, bringdownWon,
  type BringdownCheckpoint, type BringdownState,
} from "@/lib/arcade/bringdown";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import type { BringdownPuzzleData } from "./types";

export type { BringdownPuzzleData } from "./types";
export { BRINGDOWN_TIME_MS } from "./types";

/** A stored puzzle read as Bring It Down's, or null. */
export function bringdownDealOf(puzzle: unknown): BringdownPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "bringdown" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || p["bringdownRev"] !== BRINGDOWN_REV) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as BringdownPuzzleData;
}

const runs = new Map<Level, ReturnType<typeof makeArcadeRun<BringdownState, BringdownCheckpoint>>>();
function runFor(levelName?: Level | null) {
  const level = bringdownLevelOf(levelName);
  let r = runs.get(level);
  if (!r) {
    r = makeArcadeRun<BringdownState, BringdownCheckpoint>({ tag: "bringdown", game: bringdownGameFor(level), checkpoint: bringdownCheckpoint, keys: BD_CHECKPOINT_KEYS, interval: BD_CHECKPOINT_INTERVAL });
    runs.set(level, r);
  }
  return r;
}

export const encodeBringdownRun = runFor("normal").encode;
export const decodeBringdownRun = runFor("normal").decode;

export interface BringdownResult extends FlatReplay<BringdownState, BringdownCheckpoint> {
  won: boolean;
  /** 1 every tower down, 2 the last block left standing, 3 the clock. */
  why: number;
  towers: number;
  down: number;
  /** Blocks one charge took whole. */
  oneCharge: number;
  homesHit: number;
  /** Charges planted. */
  charges: number;
  /** The longest chain. */
  best: number;
  parts: StdPart[];
}

/** The single place a Bring It Down score is worked out. */
export function replayBringdownRun(seed: number, raw: string, level?: Level | null, observe?: (state: BringdownState) => void): BringdownResult {
  const r = runFor(level).replay(seed, raw, observe);
  const s = r.state;
  return { ...r, won: bringdownWon(s), why: s.ended, towers: bringdownTotal(s.level), down: s.down, oneCharge: s.ones, homesHit: s.homes, charges: s.spent, best: s.best, parts: bringdownStdParts(s) };
}
