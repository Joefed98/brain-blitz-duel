import { useLayoutEffect, useRef } from "react";
import { Icon } from "@/design/components";
import { chipsOf, type RowEntry, type ScoreKind } from "./scoreRowParse";

/** The icon each kind of part wears (the Joulz icon set: no new icons). */
const ICON: Record<ScoreKind, "check" | "timer" | "streak" | "rewards" | "star"> = {
  finish: "check",
  speed: "timer",
  streak: "streak",
  main: "rewards",
  bonus: "star",
};

/** The smallest the chips' text is drawn (Joe's rule, 11 Dec 2026: shrink to fit, never under 10 px). */
export const CHIP_MIN_PX = 10;

/**
 * Keep the chips on ONE line, every one with its name (Joe, 11 Dec 2026: shrink the text, never below 10 px, never drop a
 * name, never "…"). The chips' text and icons step down together a pixel at a time (`--chip-size`) from their own size to 10
 * px; if that is not enough the gaps and padding close up (`data-tight`), then the letters narrow along Archivo's width axis
 * (`data-condensed`, the same 10 px), then the icons, which are decoration, go (`data-no-icons`; each chip still says "Name: up to N" to a
 * screen reader). Only past that, a row squeezed far beyond any phone, do chips drop their word label, the SMALLEST parts first, one at a time (they keep icon and number; the full
 * wording stays in the "?" help and is read to a screen reader). Done on the DOM in a layout effect (before paint), re-run when
 * the row's width changes; React never owns `data-bare`, `data-tight`, `data-condensed`, `data-no-icons` or `--chip-size`, so a re-render does not undo them.
 * Returns how many chips lost their word.
 */
export function fitOneLine(list: HTMLElement): number {
  const chips = [...list.querySelectorAll<HTMLElement>(".score-chip")];
  chips.forEach((c) => c.removeAttribute("data-bare"));
  list.removeAttribute("data-tight");
  list.removeAttribute("data-condensed");
  list.removeAttribute("data-no-icons");
  list.style.removeProperty("--chip-size");
  const overflows = () => list.scrollWidth > list.clientWidth + 0.5;
  if (overflows()) {
    const natural = parseFloat(getComputedStyle(chips[0] ?? list).fontSize) || 15;
    for (let size = Math.floor(natural) - 1; size >= CHIP_MIN_PX && overflows(); size--) list.style.setProperty("--chip-size", `${size}px`);
    if (overflows()) list.setAttribute("data-tight", "");
    if (overflows()) list.setAttribute("data-condensed", "");
    if (overflows()) list.setAttribute("data-no-icons", "");
  }
  const amountOf = (c: HTMLElement) => Number(c.querySelector(".score-chip-amount")?.textContent ?? 0);
  // Smallest first; of equal amounts the later one in the text goes first (the earlier keeps its word).
  const order = chips.map((c, i) => ({ c, i, a: amountOf(c) })).sort((x, y) => x.a - y.a || y.i - x.i);
  let dropped = 0;
  while (dropped < order.length && overflows()) {
    order[dropped]!.c.setAttribute("data-bare", "");
    dropped++;
  }
  return dropped;
}

/**
 * The round intro's icon score row (lane B, PR 3, 29 Nov 2026; display only): how you score, as up to four chips (an icon, the
 * part's name, its amount) from the game's own score text (scoreRowParse.ts; the checked data for a Normal round). The icons are
 * decorative: each chip says "Name: up to N" to a screen reader. Where a game has more parts than four the three largest
 * show and the fourth chip is "Other" with the rest, so the chips add up to the total (chipsOf); "?" lists every part.
 */
export function ScoreChips({ entry }: { entry: RowEntry }) {
  const list = useRef<HTMLUListElement>(null);
  const chips = chipsOf(entry);
  const key = chips.map((p) => `${p.short}${p.amount}`).join("|");
  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    fitOneLine(node);
    const watch = new ResizeObserver(() => fitOneLine(node));
    // The room the chips have (their parent's width), not the list itself, whose own size changes as labels drop.
    watch.observe(node.parentElement ?? node);
    return () => watch.disconnect();
  }, [key]);
  if (!chips.length) return null;
  return (
    <ul ref={list} className="score-row-chips" data-score-chips="" aria-label="How you score">
      {chips.map((p) => (
        <li key={p.label} className="score-chip" data-kind={p.kind}>
          <Icon name={ICON[p.kind]} size={18} />
          <span className="sr-only">
            {p.label}: {p.kind === "finish" ? "" : "up to "}
            {p.amount}
          </span>
          <span aria-hidden="true" className="score-chip-label">
            {p.short}
          </span>
          <span aria-hidden="true" className="score-chip-amount">
            {p.amount}
          </span>
        </li>
      ))}
    </ul>
  );
}
