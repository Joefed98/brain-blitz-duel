/**
 * In-progress puzzle input lives here, outside the React tree, in a bucket
 * keyed by room + round. Room updates arriving mid-round (another player's
 * answer, a ready flag, a heartbeat) re-render the screen but can never wipe
 * what a player has typed, placed or tapped.
 *
 * Reloads (19 Oct 2026, room flow only; nothing here grades): the room page marks its live puzzle
 * round with `persistStageState(stateKey)`. That round's bucket is then also written to localStorage
 * on every change (`duelz.roomStage.v1:<stateKey>`, with the time it was written), and a reloaded
 * page (or iOS relaunching an evicted home-screen app) fills the bucket back from storage before the
 * stage first reads it, so the stage continues the same board and its first draft is the restored
 * draft (roomDraft.ts), which the next action then extends. Values go through a tagged encoding that
 * keeps Set, Map, arrays (undefined entries included), plain objects, NaN, ±Infinity and -0; a value
 * that cannot round-trip (a function, a class instance, a DOM node, a cycle) is not stored for that
 * name, so after a reload that name starts from the stage's initial value. Only one round is kept:
 * marking a round drops every other round's entry, and an entry older than STAGE_STATE_TTL_MS is
 * never restored. Practice, intro demos and arcade runs never mark a round, so they never persist.
 * stage-state-reload-check proves it.
 */

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

import { DRAFT_TTL_MS, type DraftStorage } from "./roomDraft";

const buckets = new Map<string, Map<string, unknown>>();
/** What a board shows that is no input of its round (useShownState): here only to be read by a watcher's stream, never stored. */
const shown = new Map<string, Map<string, unknown>>();
/** The same on the watcher's side: what the player's board shows, by the watcher's key. */
const mirrored = new Map<string, Map<string, unknown>>();

export const STAGE_STATE_PREFIX = "duelz.roomStage.v1:";
/** A stored bucket older than this is never restored (the draft keeper's limit). */
export const STAGE_STATE_TTL_MS = DRAFT_TTL_MS;

export interface StageStatePersistence {
  storage?: () => DraftStorage | null;
  clock?: () => number;
}

function browserStorage(): DraftStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

let persisted: {
  key: string;
  storage: () => DraftStorage | null;
  clock: () => number;
  /** Whether this key's bucket came back from storage (checks). */
  restored: boolean;
} = { key: "", storage: browserStorage, clock: () => Date.now(), restored: false };

/* ------------------------------------------------------------------ encoding */

class Unsupported extends Error {}

const TAG = "$t";

function encodeValue(value: unknown, seen: Set<object>): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (value === undefined) return { [TAG]: "u" };
  if (typeof value === "number") {
    if (Number.isNaN(value)) return { [TAG]: "n", v: "NaN" };
    if (value === Infinity) return { [TAG]: "n", v: "Infinity" };
    if (value === -Infinity) return { [TAG]: "n", v: "-Infinity" };
    if (Object.is(value, -0)) return { [TAG]: "n", v: "-0" };
    return value;
  }
  if (typeof value !== "object") throw new Unsupported(typeof value);
  if (seen.has(value)) throw new Unsupported("cycle");
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const out: unknown[] = [];
      for (let i = 0; i < value.length; i++) out.push(encodeValue(value[i], seen));
      return out;
    }
    if (value instanceof Set) return { [TAG]: "set", v: [...value].map((entry) => encodeValue(entry, seen)) };
    if (value instanceof Map) {
      return { [TAG]: "map", v: [...value].map(([k, v]) => [encodeValue(k, seen), encodeValue(v, seen)]) };
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) throw new Unsupported("instance");
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = encodeValue(v, seen);
    // A plain object that itself has a "$t" key is wrapped, so it is never read as a tag.
    return TAG in out ? { [TAG]: "o", v: out } : out;
  } finally {
    seen.delete(value);
  }
}

function decodeValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(decodeValue);
  const record = value as Record<string, unknown>;
  if (TAG in record) {
    const v = record["v"];
    switch (record[TAG]) {
      case "u":
        return undefined;
      case "n":
        return v === "NaN" ? NaN : v === "Infinity" ? Infinity : v === "-Infinity" ? -Infinity : -0;
      case "set":
        return new Set((v as unknown[]).map(decodeValue));
      case "map":
        return new Map((v as [unknown, unknown][]).map(([k, x]) => [decodeValue(k), decodeValue(x)]));
      case "o": {
        const out: Record<string, unknown> = {};
        for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = decodeValue(x);
        return out;
      }
      default:
        throw new Error("unknown tag");
    }
  }
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(record)) out[k] = decodeValue(x);
  return out;
}

/** The tagged JSON form of one stage value, or null when it cannot round-trip (exported for checks). */
export function encodeStageValue(value: unknown): string | null {
  try {
    return JSON.stringify(encodeValue(value, new Set()));
  } catch {
    return null;
  }
}

/** The value back from `encodeStageValue` (exported for checks). */
export function decodeStageValue(text: string): unknown {
  return decodeValue(JSON.parse(text));
}

/* ------------------------------------------------------------------ storage */

function writeBucket(stateKey: string, bucket: Map<string, unknown>): void {
  try {
    const store = persisted.storage();
    if (!store) return;
    const values: Record<string, unknown> = {};
    for (const [name, value] of bucket) {
      try {
        values[name] = encodeValue(value, new Set());
      } catch {
        // Can't round-trip: this name starts from the stage's initial value after a reload.
      }
    }
    store.setItem(STAGE_STATE_PREFIX + stateKey, JSON.stringify({ at: persisted.clock(), values }));
  } catch {
    // Storage full or blocked: the inputs still stand in memory.
  }
}

function readBucket(stateKey: string): Map<string, unknown> | null {
  try {
    const raw = persisted.storage()?.getItem(STAGE_STATE_PREFIX + stateKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; values?: unknown };
    if (typeof parsed.at !== "number" || !parsed.values || typeof parsed.values !== "object") return null;
    if (persisted.clock() - parsed.at > STAGE_STATE_TTL_MS) return null;
    const bucket = new Map<string, unknown>();
    for (const [name, value] of Object.entries(parsed.values as Record<string, unknown>)) {
      try {
        bucket.set(name, decodeValue(value));
      } catch {
        // A corrupt value: that name starts from the stage's initial value.
      }
    }
    return bucket.size ? bucket : null;
  } catch {
    return null;
  }
}

function pruneStored(keepStateKey: string): void {
  try {
    const store = persisted.storage();
    if (!store) return;
    const drop: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key?.startsWith(STAGE_STATE_PREFIX) && key !== STAGE_STATE_PREFIX + keepStateKey) drop.push(key);
    }
    for (const key of drop) store.removeItem(key);
  } catch {
    // Nothing to tidy.
  }
}

/**
 * Marks the room's live puzzle round ("" for none): its stage inputs are kept on the device and,
 * after a reload, restored before the stage first reads them. Every other round's stored inputs are
 * dropped. Call it during render, before the stage renders; repeated calls with the same key do nothing.
 */
export function persistStageState(stateKey: string, options: StageStatePersistence = {}): void {
  const storage = options.storage ?? browserStorage;
  const clock = options.clock ?? (() => Date.now());
  if (persisted.key === stateKey && !options.storage && !options.clock) return;
  persisted = { key: stateKey, storage, clock, restored: false };
  pruneStored(stateKey);
}

/** Whether the round's stage inputs came back from storage (checks). */
export function stageStateRestored(stateKey: string): boolean {
  return persisted.key === stateKey && persisted.restored;
}

/* ------------------------------------------------------------------ buckets */

function bucketFor(stateKey: string): Map<string, unknown> {
  const found = buckets.get(stateKey);
  if (found) return found;
  const stored = stateKey && persisted.key === stateKey ? readBucket(stateKey) : null;
  if (stored) persisted.restored = true;
  const made = stored ?? new Map<string, unknown>();
  buckets.set(stateKey, made);
  return made;
}

/** Forgets one round's inputs — used when a room ends or practice restarts. */
export function clearStageState(stateKey: string): void {
  buckets.delete(stateKey);
  shown.delete(stateKey);
  mirrored.delete(stateKey);
}

/**
 * One round's inputs as text and back (the staged intro demos, src/lib/demo/staged.ts): a demo's clip starts from the
 * board a recorded round had reached, exactly as a reload restores one. A value that can't round-trip is left out.
 */
export function captureStageState(stateKey: string): string {
  const values: Record<string, unknown> = {};
  for (const [name, value] of buckets.get(stateKey) ?? []) {
    try {
      values[name] = encodeValue(value, new Set());
    } catch {
      // Starts from the stage's initial value, as after a reload.
    }
  }
  return JSON.stringify(values);
}

export function fillStageState(stateKey: string, text: string, each: (value: unknown) => unknown = (v) => v): void {
  const bucket = new Map<string, unknown>();
  for (const [name, value] of Object.entries(JSON.parse(text) as Record<string, unknown>)) {
    // A value kept under a name that holds the round's own start (Triads' claims) moves with it.
    bucket.set(name.replace(/\d{13}/g, (ms) => String(each(Number(ms)))), each(decodeValue(value)));
  }
  buckets.set(stateKey, bucket);
}

/**
 * Watching a player's puzzle (2 Jan 2027, src/lib/live/look/): their phone reads its own board's inputs, one tagged text a name, and
 * the watcher's copy of the board, under a key of its own, is brought up to them. A value that can't round-trip is left out.
 */
export function readStageValues(stateKey: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of buckets.get(stateKey) ?? []) {
    const text = encodeStageValue(value);
    if (text !== null) out[name] = text;
  }
  for (const [name, value] of shown.get(stateKey) ?? []) {
    const text = encodeStageValue(value);
    if (text !== null) out[SHOWN_MARK + name] = text;
  }
  return out;
}

/** Marks a value of useShownState among the inputs on the wire. */
const SHOWN_MARK = "~";

export function patchStageState(stateKey: string, values: Readonly<Record<string, string>>): void {
  const bucket = bucketFor(stateKey);
  let extra = mirrored.get(stateKey);
  if (!extra) mirrored.set(stateKey, (extra = new Map()));
  for (const [name, text] of Object.entries(values)) {
    try {
      if (name.startsWith(SHOWN_MARK)) extra.set(name.slice(SHOWN_MARK.length), decodeStageValue(text));
      else bucket.set(name, decodeStageValue(text));
    } catch {
      // Not one of ours: the board keeps what it had.
    }
  }
}

/**
 * Forgets a round's inputs once its board has gone from the screen, never before: a board still up (the round's finish and
 * its box) reads them, and cleared under it Lightbender showed three fresh shots at the buzzer (the whole-app audit's
 * finding 8, 26 Dec 2026). `onScreen` is the key of the board that is up, "" when none is. Leaving the page keeps them.
 */
export function useClearStageStateAfter(onScreen: string): void {
  const last = useRef("");
  useEffect(() => {
    if (last.current && last.current !== onScreen) clearStageState(last.current);
    last.current = onScreen;
  }, [onScreen]);
}

/** Forgets every round's inputs held in memory (checks: a stand-in for a reload). */
export function clearAllStageStateForReload(): void {
  buckets.clear();
}

/**
 * Like `useState`, but the value belongs to `stateKey` rather than to the
 * component instance, so it survives any re-render or re-mount within a round
 * (and, for the room's marked round, a reload).
 */
export function useStageState<T>(
  stateKey: string,
  name: string,
  initial: () => T,
): readonly [T, (next: T | ((previous: T) => T)) => void] {
  const [, bump] = useState(0);
  const keyRef = useRef(stateKey);
  keyRef.current = stateKey;

  const bucket = bucketFor(stateKey);
  if (!bucket.has(name)) bucket.set(name, initial());
  const value = bucket.get(name) as T;

  const set = useCallback(
    (next: T | ((previous: T) => T)) => {
      const key = keyRef.current;
      const target = bucketFor(key);
      const previous = target.get(name) as T;
      target.set(name, typeof next === "function" ? (next as (previous: T) => T)(previous) : next);
      if (key && persisted.key === key) writeBucket(key, target);
      bump((count) => count + 1);
    },
    [name],
  );

  return [value, set] as const;
}

/**
 * Exactly `useState`, for what a board shows that isn't an input of the round (the square picked up, a path under the finger): it
 * starts afresh with the board and is never stored. Kept here as well so that a watcher's copy of the board (src/lib/live/look/) can
 * show the same: there, the player's value stands in for the copy's own.
 */
export function useShownState<T>(stateKey: string | undefined, name: string, initial: T | (() => T)): readonly [T, Dispatch<SetStateAction<T>>] {
  const [value, set] = useState(initial);
  return [useShownValue(stateKey, name, value), set] as const;
}

/** The same for a value the board works out. */
export function useShownValue<T>(stateKey: string | undefined, name: string, value: T): T {
  useShown(stateKey, name, value);
  const from = stateKey ? mirrored.get(stateKey) : undefined;
  return from?.has(name) ? (from.get(name) as T) : value;
}

function useShown(stateKey: string | undefined, name: string, value: unknown, version?: number): void {
  useEffect(() => {
    if (!stateKey || mirrored.has(stateKey)) return;
    let values = shown.get(stateKey);
    if (!values) shown.set(stateKey, (values = new Map()));
    values.set(name, value);
  }, [stateKey, name, value, version]);
}

/**
 * The same for a board that keeps its plays in a ref beside a version it counts up: on the watcher's copy the ref is brought up to the
 * player's, and the version returned goes up with it.
 */
export function useShownRef<T>(stateKey: string | undefined, name: string, ref: { current: T }, version: number): number {
  useShown(stateKey, name, ref.current, version);
  const last = useRef<{ value: unknown; n: number }>({ value: undefined, n: 0 });
  const from = stateKey ? mirrored.get(stateKey) : undefined;
  if (from?.has(name)) {
    if (from.get(name) !== last.current.value) last.current = { value: from.get(name), n: last.current.n + 1 };
    // At every draw: the board empties its ref as a round begins.
    ref.current = from.get(name) as T;
  }
  return version + last.current.n;
}
