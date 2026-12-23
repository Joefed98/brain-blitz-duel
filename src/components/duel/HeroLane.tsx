import { useLayoutEffect, useRef } from "react";

/**
 * The Captain's reserved lane in a reveal's score band (3 Nov 2026): the celebration hero runs or dances in it, never
 * over the breakdown, the chart or a button (CelebrationLayer reads its box when he starts).
 *
 * Since 19 Dec 2026 (Joe's review of #767: on the practice reveals he stood over "First go at this one") the lane keeps
 * clear of the band's words too: it stays out of the band's flow (so it adds no height and the board
 * keeps its size), but is the biggest clear box right of the arc that no word, pill or icon of the word column reaches into
 * (beside the stars, under a short last line). Where no box is 42 px tall and 48 px wide it is empty and no hero is
 * drawn (the whole hero or none, laneOf). It only writes the lane's own style, never React state, so it can't feed a render loop.
 *
 * On the score strip (#760's reveal, signed Dec 2026) the same fit runs over the strip's row: the number and the words are
 * the marks, the lane stops where its own CSS `right` puts it (short of Breakdown), and its height is at most the CSS height
 * (56 px). Where no 42 × 48 px box is clear of the number, the words and the buttons the lane is empty and no hero is drawn.
 */
/** Main's lane height, and the least that still draws him at HERO_LANE_MIN_H (celebrationCanvas: (h - 4) / 1.25 >= 30). */
const LANE_MAX_H = 64;
const LANE_MIN_H = 42;
/** Room for him standing (laneOf needs 40). */
const LANE_MIN_W = 48;
const LANE_PAD = 8;

function blockers(side: Element): DOMRect[] {
  const out: DOMRect[] = [];
  const shown = (el: Element | null) =>
    !!el && (typeof el.checkVisibility !== "function" || el.checkVisibility({ visibilityProperty: true }));
  const walk = document.createTreeWalker(side, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent?.trim() || !shown(node.parentElement)) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push(r);
  }
  // Pills, chips and icons: their whole box, not just their letters.
  for (const el of side.querySelectorAll("*")) {
    if (!shown(el)) continue;
    const isGraphic = el instanceof SVGSVGElement || el instanceof HTMLImageElement || el instanceof HTMLCanvasElement;
    let boxed = isGraphic;
    if (!boxed && el instanceof HTMLElement) {
      const cs = getComputedStyle(el);
      const clear = cs.backgroundColor === "transparent" || cs.backgroundColor.replace(/\s/g, "").endsWith(",0)");
      boxed = !clear || cs.backgroundImage !== "none" || parseFloat(cs.borderTopWidth) > 0;
    }
    if (!boxed) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 1 && r.height > 1 && r.width < side.getBoundingClientRect().width - 1) out.push(r);
  }
  return out;
}

/** The part of the band that holds its words: the old band's column, or the strip's row. */
const WORDS = ":scope > [data-reveal-band-side], :scope > .reveal-strip-row";

function fitLane(spot: HTMLElement, band: HTMLElement, maxH: number, rightInset: number): void {
  const side = band.querySelector(WORDS);
  if (!side) return;
  const box = band.getBoundingClientRect();
  const sideBox = side.getBoundingClientRect();
  // The lane's right edge is where its CSS puts it (the strip stops short of Breakdown): marks past it are not in its way.
  const laneRight = box.right - rightInset;
  const marks = blockers(side).filter((r) => r.left < laneRight - 0.5);
  // The biggest clear box in the band right of the arc: each left edge a mark's right (or the column's left), each
  // height a gap between the marks that reach past it. The tallest wins (capped at the lane's 64 px), then the widest.
  let best: { left: number; top: number; h: number; w: number } | null = null;
  for (const left of [sideBox.left, ...marks.map((r) => r.right + LANE_PAD)]) {
    const w = laneRight - left;
    if (w < LANE_MIN_W) continue;
    const cover = marks
      .filter((r) => r.right + LANE_PAD > left + 0.5)
      .map((r) => [r.top, r.bottom] as const)
      .sort((a, b) => a[0] - b[0]);
    let y = box.top;
    const gaps: [number, number][] = [];
    for (const [a, b] of cover) {
      if (a > y) gaps.push([y, a]);
      y = Math.max(y, b);
    }
    if (box.bottom > y) gaps.push([y, box.bottom]);
    for (const [a, b] of gaps) {
      const h = Math.min(maxH, b - a);
      if (h < LANE_MIN_H) continue;
      if (!best || h > best.h + 0.5 || (Math.abs(h - best.h) <= 0.5 && w > best.w)) best = { left, top: b - h, h, w };
    }
  }
  if (!best) {
    spot.style.height = "0px";
    return;
  }
  spot.style.left = `${Math.round(best.left - box.left)}px`;
  spot.style.top = `${Math.round(best.top - box.top)}px`;
  spot.style.bottom = "auto";
  spot.style.height = `${Math.floor(best.h)}px`;
}

export function HeroLane() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const spot = ref.current;
    const band = spot?.parentElement;
    if (!spot || !band) return;
    let frame = 0;
    // The lane's own CSS: the tallest it may be and how far short of the band's right edge it stops (the strip's Breakdown).
    const css = getComputedStyle(spot);
    const maxH = Math.min(LANE_MAX_H, parseFloat(css.height) || LANE_MAX_H);
    const rightInset = parseFloat(css.right) || 0;
    const fit = () => fitLane(spot, band, maxH, rightInset);
    const later = () => {
      if (!frame) frame = requestAnimationFrame(() => ((frame = 0), fit()));
    };
    fit();
    const side = band.querySelector(WORDS);
    const sizes = new ResizeObserver(later);
    sizes.observe(band);
    if (side) sizes.observe(side);
    const words = new MutationObserver(later);
    if (side) words.observe(side, { subtree: true, childList: true, characterData: true, attributes: true });
    return () => {
      sizes.disconnect();
      words.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={ref} data-hero-spot="" aria-hidden="true" className="reveal-hero-spot reveal-band-hero" />;
}
