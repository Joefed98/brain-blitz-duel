import { useEffect, useEffectEvent, useRef, useState, type MouseEvent, type PointerEvent } from "react";

interface Grip {
  id: number;
  from: number;
  pressed: number;
  lifted: number | null;
  board: DOMRect;
  x: number;
  y: number;
  active: boolean;
  face: HTMLElement;
}

/** Map the actual pointer-up, even if a fast swipe skipped its last pointer-move. */
function over(g: Grip, x: number, y: number, gold: number) {
  const b = g.board;
  const w = b.width / 4;
  const dx = Math.abs(x - g.x);
  const up = g.y - y;
  if (x < b.left - 12 || x > b.right + 12 || y < b.top - 12 || y > b.bottom + 12) return -1;
  // A deliberate upward stroke on the source is a shortcut, never a diagonal drag past a neighbour.
  if (g.pressed === g.from && up >= 48 && dx < Math.min(w / 3, up / 2)) return gold;
  return Math.max(0, Math.min(3, Math.floor((x - b.left) / w)));
}

/** Tap targets stay native buttons. Only a stroke takes ownership of the click. */
export function useTowerDrag({
  enabled, lifted, gold, occupied, hold, restore, drop, empty,
}: {
  enabled: boolean;
  lifted: number | null;
  gold: number;
  occupied: (peg: number) => boolean;
  hold: (peg: number) => void;
  restore: (peg: number | null) => void;
  drop: (from: number, to: number) => void;
  empty: (peg: number) => void;
}) {
  const grip = useRef<Grip | null>(null);
  const stroke = useRef(false);
  const [aim, setAim] = useState<number | null>(null);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!enabled || !e.isPrimary || e.button !== 0 || grip.current) return;
    stroke.current = false;
    const button = (e.target as Element).closest<HTMLElement>("[data-tower-post]");
    if (!button) return;
    const board = button.parentElement!.getBoundingClientRect();
    const pressed = Number(button.dataset["towerPost"]);
    const from = lifted ?? pressed;
    grip.current = { id: e.pointerId, pressed, from, lifted, x: e.clientX, y: e.clientY, board, active: false, face: e.currentTarget };
    // The staged intro implements the same capture API on its scaled copy of the play screen.
    try {
      button.setPointerCapture?.(e.pointerId);
    } catch (error) {
      if (e.isTrusted) throw error;
    }
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || !enabled || g.id !== e.pointerId) return;
    if (!g.active) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9) return;
      g.active = true;
      stroke.current = true;
      if (!occupied(g.from)) return;
      if (g.lifted === null) hold(g.from);
    }
    if (!occupied(g.from)) return;
    const target = over(g, e.clientX, e.clientY, gold);
    const w = g.board.width / 4;
    const index = target < 0 ? g.from : target;
    g.face.style.setProperty("--tw-slide", (index - g.from) * w + "px");
    setAim(target);
  };

  const clear = () => {
    grip.current?.face.style.removeProperty("--tw-slide");
    grip.current = null;
    setAim(null);
  };

  // Some browsers switch windows without delivering the final pointer event.
  const abandon = useEffectEvent(() => {
    const g = grip.current;
    if (!g) return;
    if (g.active) restore(g.lifted);
    clear();
  });
  useEffect(() => {
    if (!enabled) return;
    const blur = () => abandon();
    window.addEventListener("blur", blur);
    return () => window.removeEventListener("blur", blur);
  }, [enabled]);

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    move(e);
    const to = over(g, e.clientX, e.clientY, gold);
    if (enabled && g.active) {
      if (!occupied(g.from)) empty(g.from);
      else if (to < 0 || to === g.from) restore(g.lifted);
      else drop(g.from, to);
    }
    clear();
  };

  const cancel = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.active) restore(g.lifted);
    clear();
  };

  const click = (e: MouseEvent<HTMLDivElement>) => {
    // A compatibility click follows a captured drag. Do not consume keyboard or assistive clicks.
    if (!stroke.current || e.detail === 0) return;
    stroke.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    aim,
    clear,
    handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: cancel, onLostPointerCapture: cancel, onClickCapture: click },
  };
}
