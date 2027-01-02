import { useRef, type PointerEvent as ReactPointerEvent } from "react";

import { pointsBetween, TAP_SLIP_PX } from "./touch";

/** Where letter `i` of `n` stands on a wheel, in percent of its box. */
export function wheelPos(i: number, n: number, radius = 36): [number, number] {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return [50 + radius * Math.cos(a), 50 + radius * Math.sin(a)];
}

/**
 * Roundabout's wheel input (moved whole out of letterWheel.tsx, Dec 2026, so both looks share it): drag through letters or
 * tap them in sequence. Every hit is worked out in percent of the wheel's own drawn box.
 */
export function useWheelTrace({ letters, order, disabled, onPath, onRelease, onCancel, onTap, radius = 36, press = 12 }: {
  letters: string;
  order?: readonly number[] | undefined;
  disabled?: boolean | undefined;
  onPath?: ((path: number[]) => void) | undefined;
  onRelease?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  onTap?: ((index: number) => void) | undefined;
  /** How far the letters stand from the middle, and how far from a letter's middle a press still takes it (percent). */
  radius?: number;
  press?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const live = useRef<number[]>([]);
  /** The finger on the wheel, where it landed and where it was last read. */
  const finger = useRef<{ id: number; x: number; y: number; at: { x: number; y: number } } | null>(null);
  const dragging = useRef(false);
  /** The press has taken a second letter: a trace, no longer a tap. */
  const reached = useRef(false);
  const n = letters.length;
  const displayed = order ?? Array.from({ length: n }, (_, i) => i);
  const position = (index: number) => wheelPos(displayed.indexOf(index), n, radius);

  /** Letter under a point: the whole tile (radius 12 % unless the look's discs are bigger) for a press, a slightly smaller core while dragging so a chord past a neighbour does not pick it up. */
  const hit = (x: number, y: number, radius = press): number | null => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return null;
    const px = ((x - box.left) / box.width) * 100;
    const py = ((y - box.top) / box.height) * 100;
    for (let i = 0; i < n; i++) {
      const [cx, cy] = position(i);
      if ((px - cx) ** 2 + (py - cy) ** 2 < radius ** 2) return i;
    }
    return null;
  };
  const visit = (i: number | null) => {
    if (i === null) return;
    const p = live.current;
    if (p.at(-1) === i) return;
    if (p.at(-2) === i) live.current = p.slice(0, -1);
    else if (!p.includes(i)) live.current = [...p, i];
    else return;
    if (live.current.length > 1) reached.current = true;
    onPath?.(live.current);
  };
  /** Outside the wheel's round face (a little slack at the rim). */
  const outside = (x: number, y: number): boolean => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || !box.width) return false;
    const dx = (x - box.left) / box.width - 0.5;
    const dy = (y - box.top) / box.height - 0.5;
    return dx * dx + dy * dy > 0.54 * 0.54;
  };
  const end = (e: { pointerId: number; clientX: number; clientY: number; type: string }) => {
    if (finger.current?.id !== e.pointerId) return;
    if (dragging.current && live.current.length && (e.type === "pointercancel" || outside(e.clientX, e.clientY))) onCancel?.();
    else if (reached.current) onRelease?.();
    else if (e.type !== "pointercancel") tap();
    letGo();
  };
  /** A press that took one letter only is a tap on it, however far the thumb slid. */
  const tap = () => {
    const i = live.current[0];
    if (i !== undefined) onTap?.(i);
  };
  const letGo = () => {
    finger.current = null;
    live.current = [];
    dragging.current = false;
    reached.current = false;
  };

  const handlers = {
    // Two quick thumbs: the first one's tap counts as the second lands, on a letter or on the hub's Submit.
    onPointerDownCapture: (e: ReactPointerEvent<HTMLElement>) => {
      if (!finger.current || finger.current.id === e.pointerId || reached.current) return;
      tap();
      letGo();
    },
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      // A word being traced keeps the wheel.
      if (disabled || (finger.current && finger.current.id !== e.pointerId)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      letGo();
      const at = { x: e.clientX, y: e.clientY };
      finger.current = { id: e.pointerId, ...at, at };
      const i = hit(e.clientX, e.clientY);
      live.current = i === null ? [] : [i];
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const f = finger.current;
      if (f?.id !== e.pointerId) return;
      const to = { x: e.clientX, y: e.clientY };
      if (!dragging.current && Math.hypot(to.x - f.x, to.y - f.y) > TAP_SLIP_PX) {
        dragging.current = true;
        if (live.current.length) onPath?.([...live.current]);
      }
      // Every letter on the way: a quick flick's readings jump whole letters.
      if (dragging.current) for (const p of pointsBetween(f.at, to, (ref.current?.getBoundingClientRect().width ?? 0) / 20)) visit(hit(p.x, p.y, 10));
      f.at = to;
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
  return { ref, position, handlers };
}
