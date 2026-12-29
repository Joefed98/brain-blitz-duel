/**
 * The play screen shared by six Logic puzzles' December 2026 looks (Lamplighter, Minefield, Mosaic, Crowns, Round Trip,
 * Safe Cracker; docs/build-dec-2026/). Display only: the count straight on the background, the board centred under it, the
 * bottom buttons at their own width, the game's drawn background, and the canvas its finish is drawn on. No rule, answer
 * or input passes through here.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import "./kit.css";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A screen to paint: its size, and where the header ends (px). */
export interface SceneSize {
  w: number;
  h: number;
  head: number;
}
export type ScenePainter = (ctx: CanvasRenderingContext2D, size: SceneSize) => void;

const SCREEN = ":is([data-puzzle-play], [data-arcade-play])";

function sizeCanvas(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D | null {
  const ratio = arcadeCanvasRatio();
  const pw = Math.round(w * ratio);
  const ph = Math.round(h * ratio);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function headerFoot(screen: Element): number {
  const header = screen.querySelector("[data-game-frame-header]");
  return header ? Math.max(0, header.getBoundingClientRect().bottom - screen.getBoundingClientRect().top) : 0;
}

/** The game's background, painted once per size on the screen's own background layer (nothing moves in it). */
export function Scene({ paint }: { paint: ScenePainter }) {
  const [layer, setLayer] = useState<Element | null>(null);
  const from = useRef<HTMLSpanElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useIsoLayoutEffect(() => {
    setLayer(from.current?.closest(SCREEN)?.querySelector(":scope > .screen-background") ?? null);
  }, []);
  useIsoLayoutEffect(() => {
    const el = canvas.current;
    const screen = layer?.closest(SCREEN);
    if (!el || !screen) return;
    let last = "";
    const draw = () => {
      const { width: w, height: h } = screen.getBoundingClientRect();
      const head = headerFoot(screen);
      const key = `${w}x${h}@${head}/${arcadeCanvasRatio()}`;
      if (key === last || w < 1 || h < 1) return;
      last = key;
      const ctx = sizeCanvas(el, w, h);
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      paint(ctx, { w, h, head });
    };
    draw();
    const sizes = new ResizeObserver(draw);
    sizes.observe(screen);
    return () => sizes.disconnect();
  }, [layer, paint]);
  return (
    <>
      <span ref={from} hidden />
      {layer ? createPortal(<canvas ref={canvas} data-lb-scene="" className="lb-scene" aria-hidden="true" />, layer) : null}
    </>
  );
}

/** What a finish is drawn from, each frame. */
export interface FinishFrame {
  /** 0 to 1 through the finish, and the same in ms. */
  p: number;
  ms: number;
  outcome: RoundOutcome;
  /** The whole screen (px), and the header's foot. */
  w: number;
  h: number;
  head: number;
  /** The board's box in the same px. */
  board: { x: number; y: number; w: number; h: number };
}
export type FinishPainter = (ctx: CanvasRenderingContext2D, frame: FinishFrame) => void;

/**
 * The finish's canvas, over the play screen and under the header; it holds the last frame while the box is up. `anchor`: the
 * part of `board` the frame's board box is read from, where the board is not the element itself.
 */
export function FinishLayer({ type, draw, board, anchor }: { type: string; draw: FinishPainter; board: RefObject<HTMLElement | null>; anchor?: string }) {
  const moment = useRoundEnd(type);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const on = moment !== null;
  const latest = useRef(draw);
  latest.current = draw;
  useIsoLayoutEffect(() => {
    const el = canvas.current;
    if (!on || !el) return;
    let frame = 0;
    let done = false;
    const loop = () => {
      const now = roundEndNow(type);
      const screen = el.closest(SCREEN) ?? el.closest("[data-lb]");
      const boardEl = anchor ? board.current?.querySelector(anchor) : board.current;
      if (!now || !screen || !boardEl) return;
      const s = screen.getBoundingClientRect();
      const b = boardEl.getBoundingClientRect();
      const host = el.offsetParent?.getBoundingClientRect() ?? s;
      el.style.left = `${s.left - host.left}px`;
      el.style.top = `${s.top - host.top}px`;
      el.style.width = `${s.width}px`;
      el.style.height = `${s.height}px`;
      const p = now.phase === "finish" ? roundEndProgress(now, performance.now()) : 1;
      const ctx = sizeCanvas(el, s.width, s.height);
      if (!ctx) return;
      ctx.clearRect(0, 0, s.width, s.height);
      const head = headerFoot(screen);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, head, s.width, s.height - head);
      ctx.clip();
      latest.current(ctx, { p, ms: p * (Number.isFinite(now.ms) && now.phase === "finish" ? now.ms : 1), outcome: now.outcome, w: s.width, h: s.height, head, board: { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height } });
      ctx.restore();
      done = p >= 1;
      if (!done) frame = arenaFrame(loop, 5_000);
    };
    loop();
    const again = new ResizeObserver(() => {
      if (done) loop();
    });
    const screen = el.closest(SCREEN);
    if (screen) again.observe(screen);
    return () => {
      again.disconnect();
      cancelArenaFrame(loop, frame);
    };
  }, [on, moment, type, board, anchor]);
  return on ? <canvas ref={canvas} className="lb-finish" data-lb-finish="" aria-hidden="true" /> : null;
}

/** A bottom button at its own width. `tone` "on": the chosen tool (yellow with dark words). */
export function LbButton({ children, onPress, disabled, on, wide, ...rest }: { children: ReactNode; onPress: () => void; disabled?: boolean; on?: boolean; wide?: number; "aria-pressed"?: boolean; "aria-label"?: string } & { [key: `data-${string}`]: string | undefined }) {
  return (
    <button type="button" className="lb-btn" data-puzzle-label="" disabled={disabled} data-on={on ? "" : undefined} style={wide ? { width: wide } : undefined} onClick={onPress} {...rest}>
      {children}
    </button>
  );
}

/**
 * The stage's layout. `count`: the bold white line over the board. `cols` and `rows`: the board's shape, so the square
 * cells are as large as the space allows (`side` px kept clear at each side). `children` is the board, sized by --lb-w.
 */
export function LbStage({
  game,
  count,
  scene,
  finish,
  boardRef,
  cols,
  rows,
  side = 6,
  top = 30,
  controls,
  note,
  fill,
  children,
  rootRef,
  attrs,
  "data-game-controls": dock,
}: {
  game: string;
  count: ReactNode;
  scene: ScenePainter;
  finish?: FinishPainter | undefined;
  boardRef: RefObject<HTMLElement | null>;
  cols: number;
  rows: number;
  side?: number;
  /** Room kept over the board for the count (px from the header's foot). */
  top?: number;
  controls: ReactNode;
  /** What the bottom row is, named by the game itself (the frame and the thumb row's table read it). */
  "data-game-controls": "actions";
  /** One line over the buttons (Crowns' quota). */
  note?: ReactNode;
  /** The game sizes its own board inside the whole space (Mosaic, with its numbers beside the squares). */
  fill?: boolean;
  children: ReactNode;
  rootRef?: RefObject<HTMLDivElement | null>;
  attrs?: Record<`data-${string}`, string | undefined>;
}) {
  const own = useRef<HTMLDivElement | null>(null);
  const root = rootRef ?? own;
  return (
    <div ref={root} data-lb={game} data-logic-stage={game} data-stage-column="2" className="lb-stage" {...attrs}>
      <Scene paint={scene} />
      <div data-game-arena="logic" className="lb-arena" style={{ "--lb-top": `${top}px` } as CSSProperties}>
        <p className="lb-count" data-lb-count="">
          {count}
        </p>
        <div className="lb-space">
          <div className="lb-fit" data-fill={fill ? "" : undefined} style={{ "--lb-cols": cols, "--lb-rows": rows, "--lb-side": `${side}px` } as CSSProperties}>
            {children}
          </div>
        </div>
      </div>
      <div data-game-controls={dock} data-lb-controls="" className="lb-foot">
        {note ? <p className="lb-note">{note}</p> : null}
        <div className="lb-dock">{controls}</div>
      </div>
      {finish ? <FinishLayer type={game} draw={finish} board={boardRef} /> : null}
      {/* Reduced motion before the round-end sequence plays: one still glow on a solve (polish-logic/logic.css). */}
      <span aria-hidden="true" className="logic-calm-glow" />
    </div>
  );
}
