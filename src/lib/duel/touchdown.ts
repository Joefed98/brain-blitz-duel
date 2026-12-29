/**
 * Touchdown's round plumbing (touchdownRev 1 and 2, Retro, Dec 2026; docs/arcade-standard/touchdown.md): the phone sends its
 * control log (the slider's step and the thrust bit, on the tick applied); the server replays it on the STORED seed
 * (one from the level's proved deal, touchdownDeal.server.ts) at the stored level and keeps its own score
 * (makeArcadeRun).
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import {
  touchdownCheckpoint, touchdownGameFor, touchdownLevelOf, touchdownPerfects, touchdownRevOf, touchdownStdParts, touchdownTenths, TD_CHECKPOINT_INTERVAL, TD_CHECKPOINT_KEYS,
  TOUCHDOWN_REV, TOUCHDOWN_REV2, type TouchdownCheckpoint, type TouchdownRev, type TouchdownState,
} from "@/lib/arcade/touchdown";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";

export type { TouchdownPuzzleData } from "./types";
import type { TouchdownPuzzleData } from "./types";

export { TOUCHDOWN_TIME_MS } from "./types";

/** A stored puzzle read as Touchdown's, or null. */
export function touchdownDealOf(puzzle: unknown): TouchdownPuzzleData | null {
  if (!puzzle || typeof puzzle !== "object") return null;
  const p = puzzle as Record<string, unknown>;
  if (p["type"] !== "touchdown" || typeof p["seed"] !== "number" || !Number.isInteger(p["seed"]) || (p["touchdownRev"] !== TOUCHDOWN_REV && p["touchdownRev"] !== TOUCHDOWN_REV2)) return null;
  const level = p["level"];
  if (level !== undefined && !(typeof level === "string" && (LEVELS as readonly string[]).includes(level))) return null;
  return p as unknown as TouchdownPuzzleData;
}

const runs = new Map<string, ReturnType<typeof makeArcadeRun<TouchdownState, TouchdownCheckpoint>>>();
function runFor(level?: Level | null, rev: TouchdownRev = 1) {
  const key = `${touchdownLevelOf(level)}/${rev}`;
  let r = runs.get(key);
  if (!r) {
    r = makeArcadeRun<TouchdownState, TouchdownCheckpoint>({ tag: "touchdown", game: touchdownGameFor(level, rev), checkpoint: touchdownCheckpoint, keys: TD_CHECKPOINT_KEYS, interval: TD_CHECKPOINT_INTERVAL });
    runs.set(key, r);
  }
  return r;
}

export const encodeTouchdownRun = runFor("normal").encode;
export const decodeTouchdownRun = runFor("normal").decode;

export interface TouchdownResult extends FlatReplay<TouchdownState, TouchdownCheckpoint> {
  /** Every pad landed. */
  landedAll: boolean;
  /** 0 every pad landed, 1 crashed, 2 the tank ran dry, 3 the clock. */
  why: number;
  pads: number;
  landed: number;
  /** The last landing's readouts (tenths of the fall readout, whole degrees, px off the centre), or null. */
  lastVy: number | null;
  lastTilt: number | null;
  lastOff: number | null;
  /** Fuel left across the landings, as a share of every tank (percent). */
  fuelPct: number;
  /** The crash's fall readout (tenths) and lean (whole degrees); 0 without a crash. */
  crashVy: number;
  crashTilt: number;
  parts: StdPart[];
  /** touchdownRev 2: perfect landings, crashes, and the fuel burnt as a percentage of one tank. */
  perfects: number;
  crashes: number;
  burntPct: number;
}

/** The single place a Touchdown score is worked out. */
export function replayTouchdownRun(seed: number, raw: string, level?: Level | null, observe?: (state: TouchdownState) => void, rev?: number | null): TouchdownResult {
  const r = runFor(level, touchdownRevOf(rev)).replay(seed, raw, observe);
  const s = r.state;
  const last = s.landings.at(-1) ?? null;
  const fuel = s.landings.reduce((a, l) => a + l.fuel, 0);
  return {
    ...r,
    landedAll: s.ended === 1,
    why: s.why,
    pads: s.lv.pads,
    landed: s.landings.length,
    lastVy: last ? touchdownTenths(last.vy) : null,
    lastTilt: last ? Math.round(Math.abs(last.tilt) / 4) : null,
    lastOff: last ? Math.round(Math.abs(last.off) / 256) : null,
    fuelPct: Math.floor((fuel * 100) / (s.lv.tank * s.lv.pads)),
    crashVy: s.why === 1 || (s.why === 2 && s.crashVy) ? touchdownTenths(s.crashVy) : 0,
    crashTilt: s.crashAng ? Math.round(Math.abs(s.crashAng) / 4) : 0,
    parts: touchdownStdParts(s) ?? [],
    perfects: touchdownPerfects(s.landings),
    crashes: s.crashes,
    burntPct: Math.round((s.used * 100) / s.lv.tank),
  };
}
