/**
 * The room a late panel is going to take (2 Jan 2027, the fault hunt). A panel that waits for the server (the ladder on
 * Compete, the ratings on You, Happening now) came up after the page did and pushed everything under it down, often as a
 * thumb was on its way. The phone remembers how tall each was last time and keeps that much room until the answer is in.
 * A phone that has never shown a panel keeps none, and a panel that is no longer there is forgotten.
 */
import { useEffect, useState } from "react";

const KEY = "jz-kept-room:v1";
/** Room is never kept longer than this: with no answer the page closes up as it always did. */
export const KEPT_ROOM_MS = 5000;

function readAll(): Record<string, number> {
  try {
    const all: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return all && typeof all === "object" ? (all as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function roomKept(id: string): number | null {
  if (typeof window === "undefined") return null;
  const px = readAll()[id];
  return typeof px === "number" && px > 0 && px < 2000 ? px : null;
}

export function keepRoom(id: string, px: number | null): void {
  try {
    const all = readAll();
    if (px === null) delete all[id];
    else all[id] = Math.round(px);
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: no room is kept */
  }
}

/** The height to keep for the panel at `selector` while its answer is on its way; null once it is in (or none is known). */
export function useKeptRoom(id: string, selector: string, waiting: boolean): number | null {
  const [px] = useState(() => roomKept(id));
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (waiting) {
      const timer = window.setTimeout(() => setLate(true), KEPT_ROOM_MS);
      return () => window.clearTimeout(timer);
    }
    const panel = document.querySelector(selector);
    if (!panel || typeof ResizeObserver !== "function") {
      if (!panel) keepRoom(id, null);
      return undefined;
    }
    const sizes = new ResizeObserver(() => {
      const { height } = panel.getBoundingClientRect();
      if (height > 0) keepRoom(id, height);
    });
    sizes.observe(panel);
    return () => sizes.disconnect();
  }, [id, selector, waiting]);
  return waiting && !late ? px : null;
}
