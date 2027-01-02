/**
 * Low-end performance governor for the arcade stage (16 Oct 2026, presentation only).
 *
 * Every arena (ArcadeArenaSlot: the arcade games and the five engine games on the arcade stage)
 * measures how long each of its frames' own work takes while it is mounted: from the frame's start
 * (the requestAnimationFrame timestamp) to the end of that frame's work on the main thread (a
 * message posted from the frame's callback runs once the frame's callbacks, the game's update and
 * draw, and the browser's rendering of that frame are done). The wait between frames is not work,
 * so a screen capped at 30 Hz (iPhone Low Power Mode, Android battery savers) whose frames finish in
 * a few ms is never slow. The rule (workRunsLong):
 *
 *  - a frame is slow when its work exceeds SLOW_WORK_MS (20 ms: it cannot keep 50 fps);
 *  - ignored: every frame in the first SETTLE_MS (1 s) after the arena mounts, after the page
 *    becomes visible again (visibilitychange, pageshow) and after a step down; any single frame
 *    whose work exceeds STALL_MS (100 ms: a stall, a GC, a cache build); frames while hidden;
 *  - one exception (24 Dec 2026): where the last CRAWL_MS (3 s) was mostly long frames end to end (CRAWL_FRAMES of
 *    them or more, SLOW_SHARE of the frames and of the time itself), that is a phone too slow for the view, not a stall. Until
 *    then the slowest phones never stepped down at all: at 10 frames a second every frame was thrown out as a stall;
 *  - the stage steps down one level when, over the last WINDOW_MS (2 s) of counted frames, at least
 *    SLOW_SHARE (70 %) were slow and at least MIN_FRAMES (20) were counted, and that window covers
 *    a full 2 s of play since judging (re)started.
 *
 *  - level 1: canvases render at a device pixel ratio of at most 1 (arcadeCanvasRatio), and the
 *    shared success layer and the heaviest renderers skip or simplify decorative passes
 *    (arcadeReducedEffects): fewer particles, no additive light glows;
 *  - level 2 (still slow at level 1): canvases render at 0.75 of a CSS pixel as well.
 *
 * It never steps back within a tab session (no flicker between looks; the level is kept in
 * sessionStorage, so the next round starts where the last one ended), and it never switches on
 * when frames finish in time: a phone whose frames take under 20 ms of work (at 30, 60, 90 or
 * 120 Hz) never has a slow frame counted, so on such a phone nothing here changes a single pixel. Nothing here reads or writes a sim, an
 * input, a score or a replay: it only changes how big the canvases' backing stores are and which
 * purely decorative layers are painted.
 *
 * Tests and the profiler can pin a level before the page loads with `window.__duelzEffects`
 * ("full": never reduce; 1 or 2: start at that level). The level shows on <html
 * data-reduced-effects>.
 */

import { arenaFrame, batterySaverOn, cancelArenaFrame, canvasRatio } from "@/lib/battery";

export type ReducedLevel = 0 | 1 | 2;

/** A frame whose own work exceeds this is slow (it cannot keep 50 fps). */
export const SLOW_WORK_MS = 20;
/** A single frame over this is a stall (a GC, a cache build, a dialog), not a slow device: not counted. */
export const STALL_MS = 100;
/** Slow work must persist over this much play before the stage steps down. */
export const WINDOW_MS = 2000;
/** The share of counted frames in the window that must be slow, and the fewest frames counted. */
export const SLOW_SHARE = 0.7;
export const MIN_FRAMES = 20;
/** Slow frames, this many or more, filling most of this long are a crawl, not stalls (longer than any one load or cache build). */
export const CRAWL_FRAMES = 4;
export const CRAWL_MS = 3000;
/** No frame counts for this long after an arena mounts, the page becomes visible again, or a step down. */
export const SETTLE_MS = 1000;

/** One counted frame: when it started (ms) and how long its own work took (ms). */
export interface FrameWork {
  at: number;
  workMs: number;
}

let level: ReducedLevel = 0;
let pinned = false;
/** Arenas mounted now (watchArcadeFrames); the screen clock slows only while one is live. */
let arenas = 0;
const listeners = new Set<(level: ReducedLevel) => void>();

const STORE_KEY = "duelz-reduced-effects";

function readPin(): void {
  if (pinned || typeof window === "undefined") return;
  pinned = true;
  const pin = (window as { __duelzEffects?: unknown }).__duelzEffects;
  if (pin === 1 || pin === 2) setLevel(pin);
  else if (pin !== "full") {
    let kept: string | null = null;
    try {
      kept = window.sessionStorage.getItem(STORE_KEY);
    } catch {
      /* storage blocked: start at full effects */
    }
    if (kept === "1" || kept === "2") setLevel(Number(kept) as ReducedLevel);
  }
}

function setLevel(next: ReducedLevel): void {
  if (next === level) return;
  level = next;
  if (typeof document !== "undefined") {
    if (level) document.documentElement.dataset["reducedEffects"] = String(level);
    else delete document.documentElement.dataset["reducedEffects"];
  }
  for (const fn of listeners) fn(level);
}

/** The current reduced-effects level (0: full effects). */
export function arcadeReducedLevel(): ReducedLevel {
  readPin();
  return level;
}

/**
 * True once frames have run long, or with the battery saver on (lib/battery.ts: fewer particles, glows
 * and bloom, at the full pixel ratio): skip or simplify purely decorative passes.
 */
export function arcadeReducedEffects(): boolean {
  return arcadeReducedLevel() > 0 || batterySaverOn();
}

/**
 * The device pixel ratio an arcade-stage canvas renders at: the screen's, capped at 2 as before;
 * at most 1 in reduced effects, and 0.75 at level 2.
 */
export function arcadeCanvasRatio(): number {
  const ratio = canvasRatio();
  const l = arcadeReducedLevel();
  return l === 0 ? ratio : l === 1 ? Math.min(ratio, 1) : Math.min(ratio, 1) * 0.75;
}

/** Called when the level changes or an arena mounts or unmounts. */
export function onArcadeReducedChange(fn: (level: ReducedLevel) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The practice and room screens' clock tick while reduced effects are on and an arena is live, ms. */
export const SLOW_CLOCK_MS = 250;

/**
 * The tick the practice and room screens' clocks should use for a wanted `ms`: unchanged, except
 * while reduced effects are on and an arena is live, when it is at least SLOW_CLOCK_MS. Those
 * screens re-render on every tick (their timer ring and deadlines); on a slow phone ten re-renders
 * a second cost the arena about a third of its frame time. The timer ring then steps four times a
 * second; the seconds shown and every deadline are read from the same server clock as before.
 */
export function arcadeScreenTickMs(ms: number): number {
  return level > 0 && arenas > 0 ? Math.max(ms, SLOW_CLOCK_MS) : ms;
}

/**
 * The pure decision (exported for checks). `frames` are the frames counted since judging last
 * (re)started, oldest first; `now` the latest frame's start. Stalls (work over STALL_MS) are dropped
 * here too, so callers may pass every frame. True when slow work has persisted for WINDOW_MS.
 */
export function workRunsLong(frames: readonly FrameWork[], now: number): boolean {
  if (crawls(frames, now)) return true;
  // Count in place. Allocating several filtered frame histories every frame costs
  // the most on the devices where this observer is needed.
  let first: number | undefined, recent = 0, slow = 0;
  for (const f of frames) {
    if (f.workMs > STALL_MS) continue;
    first ??= f.at;
    if (f.at > now - WINDOW_MS) {
      recent++;
      if (f.workMs > SLOW_WORK_MS) slow++;
    }
  }
  return first !== undefined && now - first >= WINDOW_MS && recent >= MIN_FRAMES && slow >= SLOW_SHARE * recent;
}

/** Mostly long frames, one after another, for the whole of CRAWL_MS: they fill the time as well as the count. */
function crawls(frames: readonly FrameWork[], now: number): boolean {
  // At less than one frame a second even CRAWL_FRAMES consecutive expensive draws
  // won't fit into the window. Require every one to be a stall, with work occupying
  // the same share of each gap. Paused tabs and cheap, parked frames don't count.
  if (frames.length >= CRAWL_FRAMES && frames[frames.length - CRAWL_FRAMES]!.at < now - CRAWL_MS) {
    const tail = frames.slice(-CRAWL_FRAMES);
    return tail.every((f, i) => {
      const next = tail[i + 1];
      return f.workMs > STALL_MS && (!next || f.workMs >= SLOW_SHARE * (next.at - f.at));
    });
  }
  if (!frames.length || now - frames[0]!.at < CRAWL_MS) return false;
  let recent = 0, slow = 0, busy = 0, stalled = false;
  for (const f of frames) {
    if (f.at < now - CRAWL_MS) continue;
    recent++;
    if (f.workMs > STALL_MS) stalled = true;
    if (f.workMs > SLOW_WORK_MS) {
      slow++;
      // Only count work up to the end of the window.
      busy += Math.min(f.workMs, now - f.at);
    }
  }
  return stalled && slow >= CRAWL_FRAMES && slow >= SLOW_SHARE * recent && busy >= SLOW_SHARE * CRAWL_MS;
}

/** Watches frame work while an arena is mounted; returns the stop function. */
export function watchArcadeFrames(): () => void {
  if (typeof window === "undefined" || typeof requestAnimationFrame === "undefined") return () => {};
  readPin();
  arenas++;
  for (const fn of listeners) fn(level);
  const unmount = () => {
    arenas--;
    for (const fn of listeners) fn(level);
  };
  if (level === 2 || (window as { __duelzEffects?: unknown }).__duelzEffects === "full") return unmount;
  let raf = 0;
  let judgeFrom = performance.now() + SETTLE_MS;
  let frames: FrameWork[] = [];
  const restart = () => {
    frames = [];
    judgeFrom = performance.now() + SETTLE_MS;
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") restart();
    else frames = [];
  };
  // A message posted from the frame's callback runs after the frame's work: its callbacks and the
  // rendering of the frame (MessageChannel tasks are not throttled the way timers are).
  const channel = typeof MessageChannel !== "undefined" ? new MessageChannel() : null;
  const settle = (start: number) => {
    const workMs = performance.now() - start;
    if (level >= 2 || document.visibilityState !== "visible" || start < judgeFrom) return;
    frames.push({ at: start, workMs });
    while (frames.length > CRAWL_FRAMES && frames[0]!.at <= start - WINDOW_MS * 2) frames.shift();
    if (workRunsLong(frames, start)) {
      setLevel((level + 1) as ReducedLevel);
      try {
        window.sessionStorage.setItem(STORE_KEY, String(level));
      } catch {
        /* storage blocked: the level holds for this page only */
      }
      restart();
    }
  };
  if (channel) channel.port1.onmessage = (event: MessageEvent<number>) => settle(event.data);
  // Battery (31 Oct 2026): the watcher's frames follow the arena's (lib/battery.ts arenaFrame): none while
  // hidden, one a second once the run is over or the stage locked, so it never keeps a parked screen awake.
  const frame = (t: number) => {
    // Levels never climb back up. Once at the floor there is no more work to judge.
    if (level === 2) return;
    raf = arenaFrame(frame);
    if (channel) channel.port2.postMessage(t);
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pageshow", restart);
  raf = arenaFrame(frame);
  return () => {
    cancelArenaFrame(frame, raf);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pageshow", restart);
    if (channel) {
      channel.port1.onmessage = null;
      channel.port1.close();
      channel.port2.close();
    }
    unmount();
  };
}
