import { directionOf, useGameKeys } from "@/lib/desktop";
import { onArrowControlChange, readArrowControl, setArrowControl } from "@/lib/arrowControl";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { ArcadeControlButton, usePressSafeElement } from "./ArcadeControlButton";
import { Button } from "@/components/ui/button";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { pointsBetween, TAP_SLIP_PX } from "./touch";

/**
 * The shared grid drag-and-snap behaviour used by Unblock and Block Party.
 * Pointer events, so a finger and a mouse behave the same; the dragged piece
 * lifts above the pointer with a soft shadow, a legal drop snaps with the
 * standard pop (no haptic: haptics are for main moments only, src/lib/haptics.ts),
 * an illegal drop shakes and returns.
 */

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const listener = () => setReduced(query.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);
  return reduced;
}

/**
 * Reads an indexed hit from the actual interactive element under a pointer.
 * Scattered-node games use this instead of estimating a hit from their parent.
 */
export function pointerElementIndex(element: HTMLElement | null): number | null {
  if (!element || element.style.pointerEvents === "none") return null;
  const raw = element.dataset["pointerIndex"];
  if (raw === undefined) return null;
  const index = Number.parseInt(raw, 10);
  return Number.isInteger(index) && index >= 0 ? index : null;
}

/* -------------------------------------------------------------------------- */
/*  Shared pointer-to-cell mapping — every grid game uses this and nothing     */
/*  else, so a tap always lands on the square under the finger.                */
/* -------------------------------------------------------------------------- */

export interface GridGeometry {
  /** Content-box size in layout pixels (padding removed, CSS scale removed). */
  width: number;
  height: number;
  cellW: number;
  cellH: number;
  gapX: number;
  gapY: number;
  /** Pointer position inside the content box, in layout pixels. */
  x: number;
  y: number;
}

function number(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Measures the grid at the moment of the event — never a cached size — and puts
 * the pointer into the grid's own content-box coordinates, undoing any CSS
 * scale and the element's padding.
 */
export function gridGeometry(
  element: HTMLElement | null,
  clientX: number,
  clientY: number,
  cols: number,
  rows: number,
): GridGeometry | null {
  if (!element || cols <= 0 || rows <= 0) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const style = window.getComputedStyle(element);
  // A CSS transform scales the rect but not the computed padding or gap.
  const scaleX = element.offsetWidth ? rect.width / element.offsetWidth : 1;
  const scaleY = element.offsetHeight ? rect.height / element.offsetHeight : 1;
  const padLeft = number(style.paddingLeft);
  const padTop = number(style.paddingTop);
  const padRight = number(style.paddingRight);
  const padBottom = number(style.paddingBottom);
  const borderLeft = number(style.borderLeftWidth);
  const borderTop = number(style.borderTopWidth);
  const width = element.clientWidth - padLeft - padRight;
  const height = element.clientHeight - padTop - padBottom;
  if (width <= 0 || height <= 0) return null;

  const gapX = cols > 1 ? number(style.columnGap) : 0;
  const gapY = rows > 1 ? number(style.rowGap) : 0;
  return {
    width,
    height,
    cellW: (width - gapX * (cols - 1)) / cols,
    cellH: (height - gapY * (rows - 1)) / rows,
    gapX,
    gapY,
    x: (clientX - rect.left) / (scaleX || 1) - borderLeft - padLeft,
    y: (clientY - rect.top) / (scaleY || 1) - borderTop - padTop,
  };
}

/** The live size of one cell, measured from the grid element itself. */
export function gridCellSize(
  element: HTMLElement | null,
  cols: number,
  rows: number,
): { cellW: number; cellH: number } | null {
  const geometry = gridGeometry(element, 0, 0, cols, rows);
  return geometry ? { cellW: geometry.cellW, cellH: geometry.cellH } : null;
}

export interface GridMetrics {
  /** Content-box size of the grid in layout pixels. */
  width: number;
  height: number;
  cellW: number;
  cellH: number;
  gapX: number;
  gapY: number;
  /** Where the grid's content box starts inside the element. */
  offsetX: number;
  offsetY: number;
}

/**
 * The grid's own measurements, taken on mount and again whenever it resizes.
 * Anything drawn over a grid — a path overlay, a beam — reads its cell centres
 * from here, never from pointer coordinates.
 */
export function useGridMetrics(
  ref: React.RefObject<HTMLElement | null>,
  cols: number,
  rows: number,
): GridMetrics | null {
  const [metrics, setMetrics] = useState<GridMetrics | null>(null);

  useBeforePaint(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const geometry = gridGeometry(element, 0, 0, cols, rows);
      if (!geometry) return;
      const style = window.getComputedStyle(element);
      const next: GridMetrics = {
        width: geometry.width,
        height: geometry.height,
        cellW: geometry.cellW,
        cellH: geometry.cellH,
        gapX: geometry.gapX,
        gapY: geometry.gapY,
        offsetX: number(style.paddingLeft) + number(style.borderLeftWidth),
        offsetY: number(style.paddingTop) + number(style.borderTopWidth),
      };
      setMetrics((current) =>
        current &&
        current.width === next.width &&
        current.height === next.height &&
        current.cellW === next.cellW &&
        current.cellH === next.cellH
          ? current
          : next,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref, cols, rows]);

  return metrics;
}

/** The pixel centre of a cell, from the grid's measured geometry. */
export function gridCellCentre(
  metrics: GridMetrics,
  cell: number,
  cols: number,
): { x: number; y: number } {
  const col = cell % cols;
  const row = Math.floor(cell / cols);
  return {
    x: metrics.offsetX + col * (metrics.cellW + metrics.gapX) + metrics.cellW / 2,
    y: metrics.offsetY + row * (metrics.cellH + metrics.gapY) + metrics.cellH / 2,
  };
}

/** Nearest cell centre at release, measured from the live grid; never snaps beyond half a cell. */
export function nearestGridCellAt(
  element: HTMLElement | null,
  clientX: number,
  clientY: number,
  cols: number,
  rows: number,
): number | null {
  const g = gridGeometry(element, clientX, clientY, cols, rows);
  if (!g) return null;
  let nearest: number | null = null;
  let best = Infinity;
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const dx = g.x - (col * (g.cellW + g.gapX) + g.cellW / 2);
    const dy = g.y - (row * (g.cellH + g.gapY) + g.cellH / 2);
    const distance = Math.hypot(dx, dy);
    if (Math.abs(dx) <= g.cellW / 2 && Math.abs(dy) <= g.cellH / 2 && distance < best) {
      nearest = row * cols + col;
      best = distance;
    }
  }
  return nearest;
}

/** Which track the position falls in: the containing cell, or the nearer one when in a gap. */
function trackAt(position: number, cell: number, gap: number, count: number): number | null {
  const pitch = cell + gap;
  if (position < -cell * 0.35 || position > count * pitch - gap + cell * 0.35) return null;
  const index = Math.floor(position / pitch);
  const inside = position - index * pitch;
  // Past the cell means the pointer is in the gap: take whichever centre is nearer.
  const chosen = inside <= cell + gap / 2 ? index : index + 1;
  return Math.max(0, Math.min(count - 1, chosen));
}

/** The column and row under the pointer, or null when it is off the grid. */
export function gridColRowAt(
  element: HTMLElement | null,
  clientX: number,
  clientY: number,
  cols: number,
  rows: number,
): { col: number; row: number } | null {
  const geometry = gridGeometry(element, clientX, clientY, cols, rows);
  if (!geometry) return null;
  const col = trackAt(geometry.x, geometry.cellW, geometry.gapX, cols);
  const row = trackAt(geometry.y, geometry.cellH, geometry.gapY, rows);
  if (col === null || row === null) return null;
  return { col, row };
}

/** The cell index under the pointer, using the grid's live measurements. */
export function gridCellAt(
  element: HTMLElement | null,
  clientX: number,
  clientY: number,
  cols: number,
  rows: number,
): number | null {
  const at = gridColRowAt(element, clientX, clientY, cols, rows);
  return at === null ? null : at.row * cols + at.col;
}

/**
 * Nearest adjacent cell centre for path drawing. A small corner dead-zone
 * prevents a diagonal gesture from jumping sideways when it only grazes a
 * corner; non-adjacent cells are never returned.
 */
export function adjacentGridCellAt(
  element: HTMLElement | null,
  clientX: number,
  clientY: number,
  cols: number,
  rows: number,
  from: number,
  orthogonalOnly = false,
): number | null {
  const geometry = gridGeometry(element, clientX, clientY, cols, rows);
  if (!geometry) return null;
  const fromCol = from % cols;
  const fromRow = Math.floor(from / cols);
  let best: { cell: number; distance: number } | null = null;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      if (orthogonalOnly && dr !== 0 && dc !== 0) continue;
      const col = fromCol + dc;
      const row = fromRow + dr;
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
      const cx = col * (geometry.cellW + geometry.gapX) + geometry.cellW / 2;
      const cy = row * (geometry.cellH + geometry.gapY) + geometry.cellH / 2;
      const distance = Math.hypot(geometry.x - cx, geometry.y - cy);
      if (!best || distance < best.distance) best = { cell: row * cols + col, distance };
    }
  }
  if (!best) return null;
  const radius = Math.min(geometry.cellW, geometry.cellH) * 0.68;
  return best.distance <= radius ? best.cell : null;
}

/**
 * The one pointer handler every grid game uses: a tap or a drag reports the cell
 * under the finger, the pointer is captured so a drag never scrolls or drops,
 * and the same mapping serves the first touch and every move after it.
 */
export function useGridPointer(options: {
  cols: number;
  rows: number;
  onCell: ((cell: number) => void) | undefined;
  onRelease?: (() => void) | undefined;
  /** The phone took the touch (a call, the home swipe): nothing was let go of. Left out, it counts as a release. */
  onCancel?: (() => void) | undefined;
  /** Every square the finger passed is reported, not only those it was on as the phone looked: for lines and paint. */
  through?: boolean;
}): {
  ref: React.RefObject<HTMLDivElement | null>;
  handlers: {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => void;
    style: React.CSSProperties;
  };
} {
  const { cols, rows, onCell, onRelease, onCancel, through = false } = options;
  const ref = useRef<HTMLDivElement | null>(null);
  // One finger plays at a time (2 Jan 2027, the fault hunt: a second one joined the first's stroke, and either's lift ended it).
  // A new finger takes over from one still on the square it landed on (two quick thumbs); a stroke under way is never broken.
  const down = useRef<{ id: number; cell: number | null; left: boolean; x: number; y: number } | null>(null);

  const report = useCallback(
    (clientX: number, clientY: number) => {
      if (!onCell) return;
      const cell = gridCellAt(ref.current, clientX, clientY, cols, rows);
      if (cell === null) return;
      const at = down.current;
      if (at && at.cell === null) at.cell = cell;
      else if (at && at.cell !== cell) at.left = true;
      onCell(cell);
    },
    [cols, rows, onCell],
  );

  const finish = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (down.current?.id !== event.pointerId) return;
      down.current = null;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // The capture may already be gone; that is fine.
      }
      if (event.type === "pointercancel" && onCancel) onCancel();
      else onRelease?.();
    },
    [onRelease, onCancel],
  );

  return {
    ref,
    handlers: {
      style: { touchAction: "none", overscrollBehavior: "none" },
      onPointerDown: (event) => {
        if (!onCell) return;
        event.preventDefault();
        if (down.current) {
          if (down.current.left) return;
          onRelease?.();
        }
        down.current = { id: event.pointerId, cell: null, left: false, x: event.clientX, y: event.clientY };
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety; the move handler still works without it.
        }
        report(event.clientX, event.clientY);
      },
      onPointerMove: (event) => {
        const at = down.current;
        if (at?.id !== event.pointerId) return;
        const box = through ? ref.current?.getBoundingClientRect() : null;
        const path = box ? pointsBetween(at, { x: event.clientX, y: event.clientY }, Math.min(box.width / cols, box.height / rows) / 3) : [{ x: event.clientX, y: event.clientY }];
        [at.x, at.y] = [event.clientX, event.clientY];
        for (const point of path) report(point.x, point.y);
      },
      onPointerUp: finish,
      onPointerCancel: finish,
    },
  };
}

export interface DragInfo<T> {
  item: T;
  /** Pixels moved since the drag began. */
  dx: number;
  dy: number;
  /** Current pointer position, in client coordinates. */
  x: number;
  y: number;
}

export interface DragSnap<T> {
  drag: DragInfo<T> | null;
  /** The item currently shaking after an illegal drop. */
  rejected: T | null;
  /** Bumps on every legal snap, so a piece can replay the pop. */
  snapped: number;
  /** Attach to a draggable element's onPointerDown. */
  start: (item: T) => (event: React.PointerEvent) => void;
  cancel: () => void;
}

export function useDragSnap<T>(options: {
  /** Return true when the drop is legal. */
  onDrop: (info: DragInfo<T>) => boolean;
  onStart?: (item: T) => void;
  onMove?: (info: DragInfo<T>) => void;
  /** Turned off mid-drag (the round ended with a piece in hand), the drag ends there: nothing is dropped, `onAbandon` tidies. */
  disabled?: boolean;
  onAbandon?: (item: T) => void;
}): DragSnap<T> {
  const { onDrop, onStart, onMove, disabled, onAbandon } = options;
  const [drag, setDrag] = useState<DragInfo<T> | null>(null);
  const [rejected, setRejected] = useState<T | null>(null);
  const [snapped, setSnapped] = useState(0);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const live = useRef<DragInfo<T> | null>(null);
  /** The finger holding the piece: another one neither moves it nor drops it (2 Jan 2027). */
  const finger = useRef<number | null>(null);
  const finishNow = useRef<(() => void) | null>(null);

  const cancel = useCallback(() => {
    origin.current = null;
    live.current = null;
    setDrag(null);
  }, []);

  // A piece let go after the answer went in would change the board the finish plays over.
  const abandon = useRef(onAbandon);
  abandon.current = onAbandon;
  useEffect(() => {
    const item = live.current;
    if (!disabled || !item) return;
    cancel();
    abandon.current?.(item.item);
  }, [disabled, cancel]);

  const start = useCallback(
    (item: T) => (event: React.PointerEvent) => {
      if (disabled) return;
      event.preventDefault();
      // Two quick thumbs: a piece only just touched is let go of for the next one; a piece on the move keeps the board.
      if (live.current) {
        if (Math.hypot(live.current.dx, live.current.dy) > TAP_SLIP_PX) return;
        finishNow.current?.();
      }
      finger.current = event.pointerId;
      origin.current = { x: event.clientX, y: event.clientY };
      const info: DragInfo<T> = { item, dx: 0, dy: 0, x: event.clientX, y: event.clientY };
      live.current = info;
      setDrag(info);
      setRejected(null);
      onStart?.(item);
    },
    [disabled, onStart],
  );

  useEffect(() => {
    if (!drag) return;

    const move = (event: PointerEvent) => {
      const from = origin.current;
      const current = live.current;
      if (!from || !current || event.pointerId !== finger.current) return;
      const info: DragInfo<T> = {
        item: current.item,
        dx: event.clientX - from.x,
        dy: event.clientY - from.y,
        x: event.clientX,
        y: event.clientY,
      };
      live.current = info;
      setDrag(info);
      onMove?.(info);
    };

    const finish = () => {
      const info = live.current;
      origin.current = null;
      live.current = null;
      setDrag(null);
      if (!info) return;
      if (onDrop(info)) {
        setSnapped((value) => value + 1);
      } else {
        setRejected(info.item);
        setTimeout(() => setRejected(null), 320);
      }
    };

    finishNow.current = finish;
    const lift = (event: PointerEvent) => {
      if (event.pointerId === finger.current) finish();
    };
    // The phone took the touch: the piece goes back where it was, never dropped where the finger happened to be.
    const lost = (event: PointerEvent) => {
      const item = live.current;
      if (event.pointerId !== finger.current || !item) return;
      cancel();
      abandon.current?.(item.item);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lost);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lost);
    };
    // The listeners read the live drag through refs, so this only needs to run
    // when a drag starts or ends.
  }, [drag !== null, onDrop, onMove]); // eslint-disable-line react-hooks/exhaustive-deps

  return { drag, rejected, snapped, start, cancel };
}

/** Style for the piece under the finger: lifted, shadowed and above the grid. */
export function liftStyle(dx: number, dy: number, reducedMotion: boolean): React.CSSProperties {
  return {
    transform: `translate3d(${dx}px, ${dy - (reducedMotion ? 0 : 6)}px, 0) scale(${reducedMotion ? 1 : 1.06})`,
    boxShadow: reducedMotion ? undefined : "0 12px 22px rgba(0,0,0,0.45)",
    zIndex: 40,
    touchAction: "none",
    overscrollBehavior: "none",
    pointerEvents: "none",
  };
}

/** The dashed outline showing where a dragged piece will land. */
export function GhostOutline({ style }: { style: React.CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute rounded-lg border-2 border-dashed border-primary/70 bg-primary/10"
      style={style}
    />
  );
}

/**
 * The shared swipe behaviour used by Ice Slide and Push: one flick anywhere on
 * the board resolves to up, down, left or right once it clears the threshold.
 */
export function useSwipe(
  onSwipe: (dir: "U" | "D" | "L" | "R") => void,
  options: { disabled?: boolean; threshold?: number } = {},
): { onPointerDown: (event: React.PointerEvent) => void } {
  const { disabled = false, threshold = 24 } = options;
  const from = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  /** The newest finger swipes; an older one still resting on the board never gives its swipe a direction. */
  const finger = useRef<number | null>(null);
  const handler = useRef(onSwipe);
  handler.current = onSwipe;

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (disabled) return;
      from.current = { x: event.clientX, y: event.clientY };
      fired.current = false;
      const id = event.pointerId;
      finger.current = id;
      // Capture the pointer so a flick never scrolls the page or drops mid-way.
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; the window listeners still finish the swipe.
      }

      const move = (moveEvent: PointerEvent) => {
        const origin = from.current;
        if (!origin || fired.current || finger.current !== id || moveEvent.pointerId !== id) return;
        const dx = moveEvent.clientX - origin.x;
        const dy = moveEvent.clientY - origin.y;
        if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
        fired.current = true;
        if (Math.abs(dx) > Math.abs(dy)) handler.current(dx > 0 ? "R" : "L");
        else handler.current(dy > 0 ? "D" : "U");
      };
      const finish = (endEvent: PointerEvent) => {
        if (endEvent.pointerId !== id) return;
        if (finger.current === id) from.current = null;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
      };
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
    },
    [disabled, threshold],
  );

  return { onPointerDown };
}

/** Intro demos force the control mode the demo was recorded with (true = joystick). */
export const ArrowModeOverride = createContext<boolean | null>(null);

/**
 * The four arrow buttons in a compact row, within thumb reach. With `repeatMs` the
 * direction keeps firing while the button is held down.
 */
export function ArrowPad({
  onPress,
  disabled = false,
  repeatMs,
  stickRepeatMs = 180,
  directions = ["L", "U", "D", "R"],
  expanded = false,
  modeSwitch = true,
  menuSwitch = false,
  arrowGlyphs = false,
}: {
  onPress: (dir: "U" | "D" | "L" | "R") => void;
  /** Arrows (← ↑ ↓ →) in place of the triangles: Labyrinth's gallery row (the Attention redesign). Default unchanged. */
  arrowGlyphs?: boolean;
  disabled?: boolean;
  repeatMs?: number | undefined;
  /** The joystick's own repeat (Labyrinth mazeRev 8 gives both controls one pace). Default unchanged. */
  stickRepeatMs?: number;
  directions?: readonly ("U" | "D" | "L" | "R")[];
  expanded?: boolean;
  /**
   * false (Pattern overhaul, 15 Nov 2026: Skid, Heave, Topsy-Turvy): no switch beside the pad; the arrows / joystick
   * choice is the game menu's and Settings → Game controls' (lib/arrowControl.ts), and the pad takes the full row.
   */
  modeSwitch?: boolean;
  /** The switch lives in the game menu and Settings (directionControls.ts MENU_DIRECTION_GAMES): none beside the pad. */
  menuSwitch?: boolean;
}) {
  // Either flag moves the switch off the pad (Pattern's modeSwitch={false}, Attention's menuSwitch; puzzle train combine).
  const padSwitch = modeSwitch && !menuSwitch;
  const press = useRef(onPress);
  press.current = onPress;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [joystick, setJoystick] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const stickOrigin = useRef<{ x: number; y: number } | null>(null);
  const stickElement = useRef<HTMLDivElement>(null);
  const stickLatched = useRef(false);
  const stickDirection = useRef<"U" | "D" | "L" | "R" | null>(null);
  usePressSafeElement(stickElement);

  const forcedJoystick = useContext(ArrowModeOverride);
  useEffect(() => {
    if (forcedJoystick !== null) {
      setJoystick(forcedJoystick);
      return;
    }
    setJoystick(readArrowControl() === "joystick");
    // The game menu and Settings change it while a round is open (lib/arrowControl.ts; directionControls.ts is the
    // same store).
    return onArrowControlChange((value) => setMode(value === "joystick", false));
  }, [forcedJoystick]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = useCallback(() => {
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  const setMode = useCallback((next: boolean, store = true) => {
    stop();
    stickOrigin.current = null;
    stickLatched.current = false;
    stickDirection.current = null;
    setKnob({ x: 0, y: 0 });
    setJoystick(next);
    if (!store) return;
    setArrowControl(next ? "joystick" : "arrows");
  }, [stop]);

  const start = useCallback(
    (dir: "U" | "D" | "L" | "R") => {
      if (disabled) return;
      press.current(dir);
      if (!repeatMs) return;
      stop();
      timer.current = setInterval(() => press.current(dir), repeatMs);
    },
    [disabled, repeatMs, stop],
  );

  // Desktop keys: the arrows (WASD) press these same buttons, held for as long as the key is.
  const keyDir = useRef<"U" | "D" | "L" | "R" | null>(null);
  useGameKeys((kind, key, event) => {
    const named = directionOf(key);
    if (!named) return false;
    const dir = ({ up: "U", down: "D", left: "L", right: "R" } as const)[named];
    if (!directions.includes(dir)) return false;
    if (kind === "down") {
      if (!event.repeat && !disabled) {
        keyDir.current = dir;
        start(dir);
      }
    } else if (keyDir.current === dir) {
      keyDir.current = null;
      stop();
    }
    return true;
  });

  // Puzzle polish (3 Nov 2026, display only): the Button's default variant brings `hover:bg-primary/90`, and a touch
  // screen keeps :hover on the last button tapped, so one arrow stayed gold after a press. Every arrow is the same
  // card until it is pressed (`active:` tint only).
  const button = (dir: "U" | "D" | "L" | "R", glyph: string, label: string) => (
    <ArcadeControlButton
      key={dir}
      type="button"
      disabled={disabled}
      onPressStart={() => start(dir)}
      onPressEnd={stop}
      aria-label={label}
      className={`flex min-w-11 flex-1 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-xl text-foreground shadow-none transition-colors select-none touch-none hover:bg-card active:bg-primary/20 disabled:opacity-40 ${expanded ? "h-[68px]" : "h-11"}`}
    >{glyph}</ArcadeControlButton>
  );

  const moveStick = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const origin = stickOrigin.current;
    if (!origin || disabled) return;
    const rawX = event.clientX - origin.x;
    const rawY = event.clientY - origin.y;
    const distance = Math.hypot(rawX, rawY);
    // The knob's drawn travel grows with the larger stick; the 18px direction threshold below is unchanged.
    const travel = expanded ? 22 : 18;
    const visualScale = distance > travel ? travel / distance : 1;
    setKnob({ x: rawX * visualScale, y: rawY * visualScale });
    if (distance <= 18) {
      stickLatched.current = false;
      stickDirection.current = null;
      stop();
      return;
    }
    const direction: "U" | "D" | "L" | "R" = Math.abs(rawX) > Math.abs(rawY)
      ? rawX > 0 ? "R" : "L"
      : rawY > 0 ? "D" : "U";
    if (stickLatched.current && (!repeatMs || stickDirection.current === direction)) return;
    stickLatched.current = true;
    stickDirection.current = direction;
    stop();
    press.current(direction);
    if (repeatMs) timer.current = setInterval(() => press.current(direction), stickRepeatMs);
  }, [disabled, expanded, repeatMs, stickRepeatMs, stop]);

  const releaseStick = useCallback(() => {
    stickOrigin.current = null;
    stickLatched.current = false;
    stickDirection.current = null;
    setKnob({ x: 0, y: 0 });
    stop();
  }, [stop]);

  return (
    <div data-game-controls="arrows" data-arrow-mode={joystick ? "joystick" : "arrows"} className={`grid w-full shrink-0 ${padSwitch ? "grid-cols-[minmax(0,1fr)_44px]" : "grid-cols-1"} items-center gap-3 px-2 pb-1 pt-3 ${expanded ? "h-[84px]" : "h-[60px]"}`}>
      {joystick ? (
        <div
          ref={stickElement}
          role="application"
          aria-label="Directional joystick"
          className={`relative justify-self-center touch-none rounded-full border border-border bg-card ${expanded ? "h-[76px] w-[76px]" : "h-[52px] w-[52px]"}`}
          style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" }}
          onPointerDown={(event) => {
            if (disabled) return;
            event.preventDefault();
            const rect = event.currentTarget.getBoundingClientRect();
            stickOrigin.current = { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
            try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
            moveStick(event);
          }}
          onPointerMove={moveStick}
          onPointerUp={releaseStick}
          onPointerCancel={releaseStick}
        >
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-primary transition-transform duration-75 ${expanded ? "h-9 w-9" : "h-7 w-7"}`}
            style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
          />
        </div>
      ) : (
        <div className="flex min-w-0 w-full items-center gap-3">
          {directions.includes("L") ? button("L", arrowGlyphs ? "←" : "◀", "Left") : null}
          {directions.includes("U") ? button("U", arrowGlyphs ? "↑" : "▲", "Up") : null}
          {directions.includes("D") ? button("D", arrowGlyphs ? "↓" : "▼", "Down") : null}
          {directions.includes("R") ? button("R", arrowGlyphs ? "→" : "▶", "Right") : null}
        </div>
      )}
      {padSwitch ? <Button
        type="button"
        variant="ghost"
        role="switch"
        aria-checked={joystick}
        aria-label="Joystick"
        title="Joystick"
        onClick={() => setMode(!joystick)}
        className={`h-11 w-11 shrink-0 rounded-lg border p-0 ${joystick ? "border-primary bg-primary/20 text-primary" : "border-border bg-card text-muted-foreground"}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 7v9M6 20h12l-2-4H8z" /><circle cx="12" cy="5" r="3" /></svg>
      </Button> : null}
    </div>
  );
}
