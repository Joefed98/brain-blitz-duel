import { onArcadeFirstFrame } from "@/lib/arcade/clock";
import { holdScreen, screenOf, screenOnShow, type ScreenHold } from "./screenHold";

/**
 * The start gate (24 Dec 2026; display only): GO, its strike and its haptic happen on the frame the round can be played, never
 * before. As the intro goes, its last picture stays over the play screen (screenHold.ts); when the arena draws its first
 * frame (sim tick 0), or a puzzle's board is on the page, that same frame takes the picture away and releases GO.
 *
 * It only watches. Phases, clocks and sims are not told to wait: a room's round started when the server said, an arcade run
 * starts at its own first frame. Practice, whose clock is the phone's own, starts it here (`whenStarted`).
 */

/** The picture stays at most this long; a slower screen shows its own loading state, and GO still waits for its first frame. */
export const START_HOLD_MAX_MS = 1_500;
/** No first frame by then: the round is let go with no GO. */
export const START_GIVE_UP_MS = 12_000;

const atGo = new Set<() => void>();
/** Something GO does (the word, the strike, the haptic), while a countdown is on screen. Returns its removal. */
export function onGo(fn: () => void): () => void {
  atGo.add(fn);
  return () => void atGo.delete(fn);
}

interface Gate {
  hold: ScreenHold;
  go: (() => void)[];
  started: Set<() => void>;
  stop: () => void;
}
let gate: Gate | null = null;

const liveStage = (): HTMLElement | null => screenOnShow()?.querySelector<HTMLElement>("[data-game-stage]") ?? null;

/** An installed app's play screen is hidden until the phone's geometry has settled (PhoneShell useGeometryHold): no GO over that. */
const settling = (stage: HTMLElement): boolean => stage.closest("[data-geometry-hold]") !== null;

function open(ready: boolean): void {
  const g = gate;
  if (!g) return;
  gate = null;
  g.stop();
  if (ready) {
    // The play screen's fade-in ran under the picture: the arena is at full strength on GO.
    for (const a of screenOnShow()?.getAnimations?.({ subtree: true }) ?? []) if ((a as CSSAnimation).animationName === "round-in") a.finish();
    for (const fn of g.go) fn();
  }
  g.hold.release();
  for (const fn of g.started) fn();
}

function cancel(): void {
  const g = gate;
  gate = null;
  g?.stop();
  g?.hold.release();
  // Whoever still waits is on a screen with nothing to wait for (one that has gone has taken its `fn` away).
  for (const fn of g?.started ?? []) fn();
}

/**
 * The screen `from` is in is being replaced, by a play screen or by something else (then nothing is held). Called while it is
 * still on the page. `arena`: the game runs on the arcade engine, so its first drawn frame is what GO waits for.
 */
export function armStart(from: Element, { arena, counted }: { arena: boolean; counted: boolean }): void {
  if (typeof requestAnimationFrame !== "function") return;
  const source = screenOf(from);
  if (!source) return;
  cancel();
  const since = performance.now();
  let frame = 0;
  let drew = false;
  let seen = 0;
  const offFirst = onArcadeFirstFrame(() => {
    // The frame is drawn in the same callback that reports it, so GO and the arena are painted together.
    if (!arena) return;
    drew = true;
    const stage = liveStage();
    if (stage && !settling(stage)) open(true);
  });
  const g: Gate = {
    hold: holdScreen(source, "intro"),
    go: counted ? [...atGo] : [],
    started: new Set(),
    stop: () => {
      offFirst();
      cancelAnimationFrame(frame);
    },
  };
  gate = g;
  // The page's own update is finished by the next microtask: no play screen there means Back, or a room that moved on.
  queueMicrotask(() => {
    if (gate === g && !liveStage()) cancel();
  });
  const look = () => {
    if (gate !== g) return;
    const stage = liveStage();
    if (!stage) return cancel();
    if (!settling(stage) && !stage.querySelector("[data-game-loading]")) {
      seen++;
      // A board made of elements is on this frame; one drawn on a canvas by an effect gets one frame to draw it.
      if (arena ? drew : seen > (stage.querySelector("canvas") ? 1 : 0)) return open(true);
    }
    const waited = performance.now() - since;
    if (waited > START_GIVE_UP_MS) return open(false);
    if (waited > START_HOLD_MAX_MS) g.hold.release();
    frame = requestAnimationFrame(look);
  };
  frame = requestAnimationFrame(look);
}

/** Calls `fn` once, when the round on screen can be played: at once if nothing is being held. Returns its removal. */
export function whenStarted(fn: () => void): () => void {
  const g = gate;
  if (!g) {
    fn();
    return () => undefined;
  }
  g.started.add(fn);
  return () => void g.started.delete(fn);
}
