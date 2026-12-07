/**
 * Names that always show whole (Joe's rule, 6 Dec 2026: no "…" anywhere on a format room's screens): every element
 * matching `selector` inside `ref` is drawn on one line at its own size if it fits, else shrunk (a quarter pixel at a
 * time, never under FIT_MIN_PX), else drawn on two lines at FIT_MIN_PX (`data-fit-wrap`; its CSS lets it wrap).
 * The root carries `data-fit-names`; its CSS turns the names' ellipsis off (polish-layout/room-formats.css).
 * Measured before the first paint and again when the box's width changes or the font arrives (as FrameName does).
 */
import { useEffect, useLayoutEffect, type RefObject } from "react";

export const FIT_MIN_PX = 10;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function textWidth(el: HTMLElement): number {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width;
}

/** Fits one element: its own size, else smaller, else two lines. */
export function fitName(el: HTMLElement): void {
  el.style.fontSize = "";
  el.removeAttribute("data-fit-wrap");
  el.removeAttribute("data-wrap-ok");
  const base = parseFloat(getComputedStyle(el).fontSize) || 16;
  // The names sit in boxes as wide as their text when there's room (flex items), so "fits" is the text no wider than
  // its box, with half a pixel for rounding; a clipped name's text is wider than its box.
  const room = el.getBoundingClientRect().width;
  if (room <= 0) return;
  const fits = () => textWidth(el) <= el.getBoundingClientRect().width + 0.5;
  if (fits()) return;
  let size = Math.floor(((base * (room - 0.5)) / textWidth(el)) * 4) / 4;
  if (size >= FIT_MIN_PX) {
    el.style.fontSize = `${size}px`;
    while (!fits() && size > FIT_MIN_PX) {
      size -= 0.25;
      el.style.fontSize = `${size}px`;
    }
    if (fits()) return;
  }
  el.style.fontSize = `${FIT_MIN_PX}px`;
  el.setAttribute("data-fit-wrap", "");
  // A two-line name is meant (no-wrap-check leaves [data-wrap-ok] alone).
  el.setAttribute("data-wrap-ok", "");
}

/** Fits every `selector` match inside `ref` (see the file's note); `key` re-fits when the content changes. */
export function useFitNames(ref: RefObject<HTMLElement | null>, selector: string, key: unknown): void {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const fitAll = () => root.querySelectorAll<HTMLElement>(selector).forEach(fitName);
    fitAll();
    let width = root.clientWidth;
    let frame = 0;
    const resize = new ResizeObserver(() => {
      if (root.clientWidth === width) return;
      width = root.clientWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fitAll);
    });
    resize.observe(root);
    let live = true;
    document.fonts?.ready.then(() => live && fitAll()).catch(() => {});
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [ref, selector, key]);
}
