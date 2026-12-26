/**
 * The stage kit of the tile photographs (tile-photos.ts; 25 Dec 2026): a tile is a poster of the game, so its real pieces
 * may be set out for the picture before the shutter. This is page code, put in before the app loads as `window.__stage`; a
 * spec's `stage` (tile-scenes/photoSpecs.ts) calls it once the moment is held. It only moves, scales and hides what the game
 * itself drew, in the browser that takes the picture; nothing is drawn, and nothing in the app changes.
 */
export interface Stage {
  /** Elements for a selector (or the elements given). */
  all(what: string | Element | Element[]): HTMLElement[];
  /** Takes elements off the picture, keeping their room. */
  hide(what: string | Element | Element[]): void;
  /** Hides every element whose own text matches the whole pattern. */
  hideText(pattern: string): void;
  /**
   * Sets elements down, as one group, so that the group's box starts at x, y and is w wide (screen CSS px). The pieces stay
   * live DOM, so they are drawn again at their new size, sharp. `part` (left, top, right, bottom as shares) shows only that
   * window of one element, and x, y, w are then the window's.
   */
  put(what: string | Element | Element[], x: number, y: number, w: number, part?: [number, number, number, number]): void;
  /**
   * The same for part of a game drawn on a 2D canvas (its cards, its board): the window l, t, r, b (screen CSS px) of the
   * canvas, at x, y and w wide. It is the game's own pixels, moved; the canvas itself stays behind as the table.
   */
  lift(canvas: string, window: [number, number, number, number], x: number, y: number, w: number, radius?: number): HTMLElement;
  /** Writes CSS on elements, over the game's own. */
  css(what: string | Element | Element[], css: Record<string, string>): void;
}

export const STAGE_KIT = `window.__stage = (() => {
  const all = (w) => typeof w === "string" ? [...document.querySelectorAll(w)] : [].concat(w);
  const style = (el, css) => { for (const [k, v] of Object.entries(css)) el.style.setProperty(k, v, "important"); };
  const free = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p);
    if (c.overflow !== "visible" || c.contain !== "none") style(p, { overflow: "visible", contain: "none" }); } };
  return {
    all,
    hide: (w) => all(w).forEach((el) => style(el, { visibility: "hidden" })),
    hideText: (re) => { const r = new RegExp("^(?:" + re + ")$"); for (const el of document.querySelectorAll("body *")) if (r.test((el.innerText ?? el.textContent ?? "").trim())) style(el, { visibility: "hidden" }); },
    lift: (sel, [l, t, r, b], x, y, width, radius = 0) => { const from = all(sel)[0], box = from.getBoundingClientRect(), k = from.width / box.width;
      const to = document.createElement("canvas"); to.width = Math.round((r - l) * k); to.height = Math.round((b - t) * k);
      to.getContext("2d").drawImage(from, (l - box.left) * k, (t - box.top) * k, to.width, to.height, 0, 0, to.width, to.height);
      Object.assign(to.style, { position: "fixed", left: x + "px", top: y + "px", width: width + "px", zIndex: "50", borderRadius: radius + "px" }); document.body.append(to); return to; },
    css: (w, c) => all(w).forEach((el) => style(el, c)),
    put: (w, x, y, width, part) => { const els = all(w); if (!els.length) throw new Error("nothing to put: " + w);
      els.forEach(free);
      const b = els.map((el) => el.getBoundingClientRect());
      if (part) { const [r] = b, [pl, pt, pr, pb] = part, k = width / ((pr - pl) * r.width); style(els[0], { "clip-path": "inset(" + [pt, 1 - pr, 1 - pb, pl].map((v) => v * 100 + "%").join(" ") + ")" }); x -= pl * r.width * k; y -= pt * r.height * k; width = r.width * k; }
      const l = Math.min(...b.map((r) => r.left)), t = Math.min(...b.map((r) => r.top)), k = width / (Math.max(...b.map((r) => r.right)) - l);
      els.forEach((el, i) => { const c = getComputedStyle(el);
        style(el, { transition: "none", animation: "none", "transform-origin": "0 0", "z-index": c.zIndex === "auto" ? "5" : c.zIndex, ...(c.position === "static" ? { position: "relative" } : {}) });
        style(el, { scale: String(k), translate: "0px 0px" }); const big = el.getBoundingClientRect();
        // A piece of an SVG moves in its drawing's own units: one trial step measures them.
        style(el, { translate: "100px 0px" }); const unit = (el.getBoundingClientRect().left - big.left) / 100 || 1;
        style(el, { translate: (x + (b[i].left - l) * k - big.left) / unit + "px " + (y + (b[i].top - t) * k - big.top) / unit + "px" }); }); },
  };
})();`;
