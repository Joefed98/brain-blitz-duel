/**
 * Skid's effects (the Pattern overhaul stage 2, 15 Nov 2026; docs/design/game-fx/README.md). Presentation only: each
 * observes what the stage already decided (where the ball came to rest, a slide that went nowhere, ice that broke, a
 * portal passed, a fall, one slide from the exit) and animates that piece's own art layer (pointer-events none, inside
 * its cell). Nothing here reads or writes a slide, the answer, the clock or the grade, and nothing waits on an
 * animation: the next slide is taken as soon as the ball has stopped, whatever is still playing.
 *
 * Transform and opacity only (Web Animations), through the effects kit where it has the moment (the stop's settle is
 * the kit's drop, the near exit its nearMiss) and in the kit's variant otherwise: reduced motion is a 120 ms crossfade
 * to the new state (no movement), lite shorter and smaller, the rest as designed. Sounds are Skid's own slots (fired by
 * the stage), so every kit call here is silent.
 */
import { gameFx, gameFxVariant, type GameFxVariant } from "@/lib/fx/kit";
import type { SlideDir } from "@/lib/duel/types";

/** The variant every Skid effect plays in (the kit's rule: reduced motion first). */
export function iceFxVariant(): GameFxVariant {
  return gameFxVariant("slide");
}

/** The longest any Skid effect runs (the kit's rule: at most 900 ms a physical action). */
export const ICE_FX_MAX_MS = 450;
/** The bump's nudge toward the wall, in px (Joe: 2–3 px). */
export const ICE_BUMP_PX = { full: 3, lite: 2 } as const;

const REDUCED: Keyframe[] = [{ opacity: 0.55 }, { opacity: 1 }];
const REDUCED_MS = 120;

const running = new WeakMap<Element, Animation>();
function play(el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | undefined {
  const node = el as HTMLElement | null | undefined;
  if (!node || typeof node.animate !== "function") return undefined;
  running.get(node)?.cancel();
  try {
    const animation = node.animate(frames, options);
    running.set(node, animation);
    return animation;
  } catch {
    return undefined;
  }
}
const crossfade = (el: Element | null | undefined) => play(el, REDUCED, { duration: REDUCED_MS, easing: "linear" });

const NUDGE: Record<string, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

/** The ball came to rest against what stopped it: the kit's drop (a small squash as it settles). */
export function iceSettle(ballArt: Element | null | undefined): Animation | undefined {
  return gameFx("drop", ballArt, { silent: true });
}

/** A slide straight into a wall: a 2–3 px nudge toward it and back (the slide went nowhere). */
export function iceBump(ballArt: Element | null | undefined, dir: SlideDir): Animation | undefined {
  const variant = iceFxVariant();
  if (variant === "reduced") return crossfade(ballArt);
  const [dx, dy] = NUDGE[dir] ?? [0, 0];
  const px = variant === "full" ? ICE_BUMP_PX.full : ICE_BUMP_PX.lite;
  return play(
    ballArt,
    [
      { transform: "translate(0, 0)" },
      { transform: `translate(${dx * px}px, ${dy * px}px)`, offset: 0.35 },
      { transform: "translate(0, 0)" },
    ],
    { duration: variant === "full" ? 150 : 100, easing: "cubic-bezier(.3,.8,.4,1)" },
  );
}

/** Thin ice giving way: the hole opens out of the cracked sheet. */
export function iceCrack(brokenArt: Element | null | undefined): Animation | undefined {
  const variant = iceFxVariant();
  if (variant === "reduced") return crossfade(brokenArt);
  return play(
    brokenArt,
    [
      { transform: "scale(0.35) rotate(-6deg)", opacity: 0.4 },
      { transform: "scale(1.06) rotate(2deg)", opacity: 1, offset: 0.7 },
      { transform: "scale(1) rotate(0deg)", opacity: 1 },
    ],
    { duration: variant === "full" ? 260 : 160, easing: "cubic-bezier(.2,.9,.3,1)" },
  );
}

/** A portal passed: both ends flare (the ring swells, its coloured light blooms and fades). */
export function icePortalFlare(ring: Element | null | undefined, glow: Element | null | undefined): void {
  const variant = iceFxVariant();
  if (variant === "reduced") {
    crossfade(ring);
    return;
  }
  const ms = variant === "full" ? 450 : 260;
  play(ring, [{ transform: "scale(1)" }, { transform: `scale(${variant === "full" ? 1.16 : 1.08})`, offset: 0.3 }, { transform: "scale(1)" }], { duration: ms, easing: "ease-out" });
  play(glow, [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 0.9, transform: "scale(1.15)", offset: 0.3 }, { opacity: 0, transform: "scale(1.3)" }], { duration: ms, easing: "ease-out" });
}

/** A hole: the ball spins down into it and is gone (the span carries the cell's translate(-50%, -50%)). */
export function iceFall(ball: Element | null | undefined): Animation | undefined {
  const variant = iceFxVariant();
  if (variant === "reduced") return play(ball, [{ opacity: 1 }, { opacity: 0 }], { duration: REDUCED_MS, easing: "linear", fill: "forwards" });
  return play(
    ball,
    [
      { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 1 },
      { transform: "translate(-50%, -50%) scale(0.15) rotate(160deg)", opacity: 0 },
    ],
    { duration: variant === "full" ? 400 : 240, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" },
  );
}

/** One slide from the exit at par: the kit's near miss on the exit plate (two soft pulses). */
export function iceNearExit(exitArt: Element | null | undefined): Animation | undefined {
  return gameFx("nearMiss", exitArt, { silent: true });
}

/* ------------------------------------------------------------------ the round's finish on the board
 * The Pattern redesign (14 Dec 2026; Joe's signed-off gallery, PR 720, round 3): Skid's own in-world finishes, played by
 * the puzzle frame (useBoardFinish) on a layer of their own over the rink, never on a cell, the board or a control.
 * WIN: the last slide replays into the gold exit, leaving a gold skate mark; the ball sinks into the exit, which flares.
 * LOSS (the buzzer): the last slide replays along a dotted red line, ghosts behind it, a dotted red ring where it ended.
 * Every piece ends visible (the ball resting in the exit, the line and ring held). Reduced motion: one short fade to that
 * end state, no movement. Display only: nothing here reads or writes a slide, the clock or the grade. */

export interface IceFinishPoint {
  x: number;
  y: number;
}

export interface IceFinishPlan {
  kind: "win" | "loss";
  /** The replayed slide's squares' centres (px, in the layer), its start first; one point: nothing to replay. */
  points: IceFinishPoint[];
  /** The exit's centre (px, in the layer). */
  exit: IceFinishPoint;
  /** One square's size (px). */
  cell: number;
  /** The slide ended in a hole (the loss): the ball is drawn sinking there. */
  fell: boolean;
  /** How long the finish runs (ms). */
  ms: number;
  reduced: boolean;
  /** The ball's sprite. */
  ballSrc: string;
}

const SVG_NS = "http://www.w3.org/2000/svg";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function place(node: HTMLElement, at: IceFinishPoint, size: number): void {
  node.style.left = `${at.x - size / 2}px`;
  node.style.top = `${at.y - size / 2}px`;
  node.style.width = `${size}px`;
  node.style.height = `${size}px`;
}

/** The replayed slide's timing: the share of the finish the slide takes (the rest is the arrival). */
const SLIDE_SHARE = { win: 0.5, loss: 0.62 } as const;

/**
 * Plays Skid's finish in `layer` (emptied first). Returns the element the win's sparks rise from (the flare), if any.
 */
export function iceBoardFinish(layer: HTMLElement | null | undefined, plan: IceFinishPlan): HTMLElement | null {
  if (!layer || typeof document === "undefined") return null;
  layer.replaceChildren();
  layer.setAttribute("data-ice-finish-layer", plan.kind);
  const { points, cell, reduced, ms } = plan;
  const start = points[0] ?? plan.exit;
  const end = points[points.length - 1] ?? start;
  const moving = points.length > 1 && !reduced;
  const slideMs = Math.round(ms * SLIDE_SHARE[plan.kind]);
  const fade = (node: Element, delay = 0) =>
    play(node, [{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 240 : 180, delay: reduced ? 0 : delay, easing: "linear", fill: "backwards" });

  // The slide's line: a gold skate mark into the exit (win), or the dotted red line it took (loss).
  if (points.length > 1) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "ice-finish-line");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    const line = document.createElementNS(SVG_NS, "polyline");
    line.setAttribute("points", points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    line.setAttribute("stroke-width", String(Math.max(2, cell * (plan.kind === "win" ? 0.16 : 0.08))));
    if (plan.kind === "loss") line.setAttribute("stroke-dasharray", `${(cell * 0.16).toFixed(1)} ${(cell * 0.16).toFixed(1)}`);
    svg.appendChild(line);
    layer.appendChild(svg);
    fade(svg, plan.kind === "win" ? slideMs * 0.5 : 0);
  }

  // The loss: three ghosts along the line behind the ball.
  if (plan.kind === "loss" && points.length > 1) {
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      const i = Math.min(points.length - 1, Math.round(t * (points.length - 1)));
      const ghost = el("span", "ice-finish-ghost");
      ghost.style.setProperty("--ghost", String(0.14 + k * 0.08));
      place(ghost, points[i]!, cell * 0.56);
      layer.appendChild(ghost);
      fade(ghost, (slideMs * t) | 0);
    }
  }

  // The win: the exit flares (a gold ring of light swelling out and settling as a glow round the plate).
  let flare: HTMLElement | null = null;
  if (plan.kind === "win") {
    flare = el("span", "ice-finish-flare");
    place(flare, plan.exit, cell * 1.1);
    layer.appendChild(flare);
    if (reduced) fade(flare);
    else
      play(
        flare,
        [
          { opacity: 0, transform: "scale(0.5)" },
          { opacity: 1, transform: "scale(1.9)", offset: 0.45 },
          { opacity: 1, transform: "scale(1.15)" },
        ],
        { duration: ms - slideMs, delay: slideMs, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" },
      );
  }

  // The ball: it slides the last slide again, square by square, then sinks into the exit (win) or a hole (loss).
  const ball = el("span", "ice-finish-ball");
  const img = el("img", "ice-art");
  img.src = plan.ballSrc;
  img.alt = "";
  img.draggable = false;
  ball.appendChild(img);
  place(ball, start, cell);
  layer.appendChild(ball);
  const sinks = plan.kind === "win" || plan.fell;
  const rest = `translate(${(end.x - start.x).toFixed(1)}px, ${(end.y - start.y).toFixed(1)}px)${sinks ? " scale(0.62)" : ""}`;
  if (!moving) {
    ball.style.transform = rest;
    fade(ball);
  } else {
    const frames: Keyframe[] = points.map((p, i) => ({
      transform: `translate(${(p.x - start.x).toFixed(1)}px, ${(p.y - start.y).toFixed(1)}px)`,
      offset: (i / (points.length - 1)) * SLIDE_SHARE[plan.kind],
    }));
    frames.push({ transform: rest, offset: 1 });
    play(ball, frames, { duration: ms, easing: "linear", fill: "forwards" });
  }

  // The loss: a dotted red ring where the slide ended.
  if (plan.kind === "loss") {
    const ring = el("span", "ice-finish-ring");
    place(ring, end, cell * 0.96);
    layer.appendChild(ring);
    if (reduced) fade(ring);
    else play(ring, [{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)" }], { duration: Math.max(120, ms - slideMs), delay: moving ? slideMs : 0, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
  }
  return flare;
}
