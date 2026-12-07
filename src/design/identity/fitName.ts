import { useEffect, useLayoutEffect, type RefObject } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The smallest a fitted name is drawn (Joe's floor for names, as on the game tiles: never under 10 px). */
export const FIT_NAME_MIN_PX = 10;

/**
 * A player's name drawn whole, never cut with "…" (Joe's rule, 4 Dec 2026; King of the Hill's rows and king's card
 * first), in the tiles' order (stage 12 T1): at its design size when it fits; else, first, `drop` (a tier emblem
 * beside it) is put away, as a tight nameplate drops its emblem; then its font is cut, in em, just enough to fit, down to
 * FIT_NAME_MIN_PX; and only past that it takes two lines at that size (`data-fit-lines="2"`, broken anywhere: a
 * username has no spaces). Measured before paint, again when the box's width changes and when the fonts arrive, so no
 * frame shows a cut name. Display only.
 */
export function useFitName(
  box: RefObject<HTMLElement | null>,
  text: RefObject<HTMLElement | null>,
  key: unknown,
  drop?: RefObject<HTMLElement | null>,
) {
  useIsoLayoutEffect(() => {
    const el = box.current;
    const inner = text.current;
    if (!el || !inner) return;
    const fit = () => {
      if (!el.isConnected) return;
      inner.style.removeProperty("font-size");
      el.style.removeProperty("min-width");
      el.style.removeProperty("max-width");
      delete el.dataset["fitLines"];
      delete el.dataset["fitted"];
      el.removeAttribute("data-wrap-ok");
      const extra = drop?.current ?? null;
      if (extra) extra.style.removeProperty("display");
      const avail = () => {
        const style = getComputedStyle(el);
        return el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      };
      const need = () => inner.getBoundingClientRect().width;
      if (!(avail() > 0) || !(need() > avail() + 0.5)) return;
      if (extra) {
        extra.style.display = "none";
        if (!(need() > avail() + 0.5)) return;
      }
      const basePx = parseFloat(getComputedStyle(inner).fontSize) || 16;
      const minScale = Math.min(1, FIT_NAME_MIN_PX / basePx);
      let scale = 1;
      for (let pass = 0; pass < 3; pass++) {
        const width = need();
        const room = avail();
        if (!(width > room + 0.5)) break;
        scale = Math.max(minScale, Math.floor(scale * ((room - 1) / width) * 100) / 100);
        inner.style.fontSize = `${scale}em`;
        if (scale === minScale) break;
      }
      el.dataset["fitted"] = String(scale);
      // Still too wide at the floor: two lines at the floor's size (never three: 16 characters at 10 px). The box keeps
      // the width it has now: once its text may wrap, a flex row would otherwise shrink it to a single letter.
      if (need() > avail() + 0.5) {
        const width = `${el.getBoundingClientRect().width}px`;
        el.style.minWidth = width;
        el.style.maxWidth = width;
        el.dataset["fitLines"] = "2";
        el.setAttribute("data-wrap-ok", "");
      }
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit()).catch(() => {});
    if (typeof ResizeObserver === "undefined")
      return () => {
        live = false;
      };
    const watched = el.parentElement ?? el;
    let width = watched.clientWidth;
    let frame = 0;
    const watch = new ResizeObserver(() => {
      const w = watched.clientWidth;
      if (w === width) return;
      width = w;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    watch.observe(watched);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [key]);
}
