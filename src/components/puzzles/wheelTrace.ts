import { useRef, type PointerEvent as ReactPointerEvent } from "react";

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
  const down = useRef(false);
  const startPoint = useRef<[number, number] | null>(null);
  const startIndex = useRef<number | null>(null);
  const dragging = useRef(false);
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
  const end = (e?: { clientX: number; clientY: number; type?: string }) => {
    if (!down.current) return;
    down.current = false;
    if (e?.type === "pointercancel" || (dragging.current && e && outside(e.clientX, e.clientY))) onCancel?.();
    else if (dragging.current) onRelease?.();
    else if (startIndex.current !== null) onTap?.(startIndex.current);
    live.current = [];
    startPoint.current = null;
    startIndex.current = null;
    dragging.current = false;
  };

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (disabled) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      down.current = true;
      startPoint.current = [e.clientX, e.clientY];
      startIndex.current = hit(e.clientX, e.clientY);
      dragging.current = false;
      live.current = startIndex.current === null ? [] : [startIndex.current];
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (!down.current) return;
      const start = startPoint.current;
      if (!dragging.current && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) >= 8) {
        dragging.current = true;
        onPath?.([...live.current]);
      }
      if (dragging.current) visit(hit(e.clientX, e.clientY, 10));
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
  return { ref, position, handlers };
}
