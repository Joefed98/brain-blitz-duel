/**
 * The play screen's last picture, kept for the answer reveal (30 Dec 2026; display only). As a run ends, the canvases the
 * player was looking at (the 2D world, the 3D view under it) are copied once into one small canvas, so the reveal can show
 * the game exactly as it was left, 3D included. One picture is held at a time, in memory only: nothing is stored or sent,
 * and nothing here is read by a sim or a score. A phone with no picture (a reload into the reveal) draws the stored run
 * again instead (RunScene).
 */
import { canvasRatio } from "@/lib/battery";

export interface PlayPicture {
  canvas: HTMLCanvasElement;
  /** The picture's size on the play screen, CSS px. */
  width: number;
  height: number;
}

let kept: { key: string; picture: PlayPicture } | null = null;

const keyOf = (type: string, seed: unknown): string => `${type}:${String(seed)}`;

/** The picture of this round's play, or null when this phone holds none. */
export function playPicture(type: string, seed: unknown): PlayPicture | null {
  return kept?.key === keyOf(type, seed) ? kept.picture : null;
}

/**
 * Whether a canvas holds a drawing now. A 3D canvas keeps its drawing only until the browser shows it, so a copy taken too
 * late is clear, and one taken before the view's first pass is a single flat colour.
 */
function drewSomething(source: HTMLCanvasElement): boolean {
  const probe = document.createElement("canvas");
  probe.width = 12;
  probe.height = 12;
  const ctx = probe.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(source, 0, 0, 12, 12);
  const px = ctx.getImageData(0, 0, 12, 12).data;
  const seen = new Set<number>();
  for (let i = 0; i < px.length; i += 4) if ((px[i + 3] ?? 0) > 0) seen.add(((px[i] ?? 0) >> 3) * 4096 + ((px[i + 1] ?? 0) >> 3) * 64 + ((px[i + 2] ?? 0) >> 3));
  return seen.size > 3;
}

const isThree = (el: HTMLCanvasElement): boolean => el.dataset["threeView"] !== undefined || el.hasAttribute("data-arena-3d");

/** Copies the play screen's canvases, back to front, or answers null when a 3D one can't be read this frame. */
function copyPlay(): PlayPicture | null {
  const play = document.querySelector<HTMLElement>("[data-arcade-play]");
  const board = play?.querySelector<HTMLCanvasElement>("canvas.puzzle-board");
  if (!play || !board) return null;
  const screen = play.getBoundingClientRect();
  const shown = [...play.querySelectorAll<HTMLCanvasElement>("canvas")].filter((el) => {
    if (el.width < 2 || el.height < 2 || el.hasAttribute("data-arena-hud")) return false;
    if (el !== board && !isThree(el)) return false;
    return getComputedStyle(el).visibility !== "hidden";
  });
  const three = shown.find(isThree);
  // A game that sizes its canvas again as the round ends leaves it clear until its next draw: wait for that.
  if (!drewSomething(three ?? board)) return null;
  // The world's own box, out to the 3D view's sides where that runs wider, never past the screen.
  const world = board.getBoundingClientRect();
  const wide = three?.getBoundingClientRect() ?? world;
  const left = Math.max(screen.left, Math.min(world.left, wide.left));
  const right = Math.min(screen.right, Math.max(world.right, wide.right));
  const top = Math.max(screen.top, Math.min(world.top, wide.top));
  const bottom = Math.min(screen.bottom, Math.max(world.bottom, wide.bottom));
  const width = Math.round(right - left);
  const height = Math.round(bottom - top);
  if (width < 40 || height < 40) return null;
  const ratio = Math.min(2, canvasRatio());
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  // The arena's still scene stands behind a game drawn on a clear canvas (Coral Pop's sea).
  const scene = [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-arena-scene]")].filter((el) => el.width > 1 && el.height > 1 && getComputedStyle(el).visibility !== "hidden");
  for (const el of [...scene, ...(three ? [three, ...shown.filter((c) => c !== three)] : shown)]) {
    const r = el.getBoundingClientRect();
    ctx.drawImage(el, r.left - left, r.top - top, r.width, r.height);
  }
  return { canvas, width, height };
}

// WebGL can discard its buffer before a clock expiry is delivered. The
// mounted stage can still paint the same state with its normal 2D renderer.
let fallback: { key: string; paint: () => PlayPicture } | null = null;

export function registerEndPicture(type: string, seed: number, paint: () => PlayPicture) {
  const entry = { key: keyOf(type, seed), paint };
  fallback = entry;
  return () => {
    if (fallback === entry) fallback = null;
  };
}

/** A direct reveal can unmount play before the next animation frame. */
export function keepLastFrame(type: string, seed: unknown): void {
  const key = keyOf(type, seed);
  try {
    const picture = copyPlay() ?? (fallback?.key === key ? fallback.paint() : null);
    if (picture) kept = { key, picture };
  } catch {
    // RunScene can still replay the submitted answer.
  }
}

/** How many frames to wait for a 3D view that skipped one (Battery saver draws every other frame) or a canvas not drawn yet. */
const TRIES = 30;

/**
 * Keeps the picture `afterMs` from now, in the frame the game has just drawn. Returns the way out. Never throws into the
 * round: a picture that can't be taken leaves the reveal to draw the stored run.
 */
export function keepPlayPicture(type: string, seed: unknown, afterMs = 0): () => void {
  let frame = 0;
  let tries = 0;
  const take = () => {
    try {
      const picture = copyPlay();
      if (picture) {
        kept = { key: keyOf(type, seed), picture };
        return;
      }
    } catch {
      return;
    }
    if (++tries < TRIES) next(0);
  };
  // Asked for from a timer, after the game has asked for its own next frame, so this runs once the game has drawn.
  let timer = 0;
  const next = (ms: number) => {
    timer = window.setTimeout(() => {
      frame = requestAnimationFrame(take);
    }, ms);
  };
  next(Math.max(0, afterMs));
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}
