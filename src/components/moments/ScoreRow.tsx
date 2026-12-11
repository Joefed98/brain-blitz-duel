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

/**
 * Keep the chips on ONE line (Joe, 29 Nov 2026: no second line on any size). When they do not fit, chips drop their word
 * label and keep the icon and the number, the SMALLEST parts first (the largest keep their word longest: they matter most; Joe, 29 Nov 2026), one at a time until the line fits; the full wording stays
 * in the "?" help and is still read to a screen reader (the `sr-only` text is never dropped). Done on the DOM in a layout
 * effect (before paint), re-run when the row's width changes; React never owns `data-bare`, so a re-render does not undo it.
 */
export function fitOneLine(list: HTMLElement): number {
  const chips = [...list.querySelectorAll<HTMLElement>(".score-chip")];
  chips.forEach((c) => c.removeAttribute("data-bare"));
  const amountOf = (c: HTMLElement) => Number(c.querySelector(".score-chip-amount")?.textContent ?? 0);
  // Smallest first; of equal amounts the later one in the text goes first (the earlier keeps its word).
  const order = chips.map((c, i) => ({ c, i, a: amountOf(c) })).sort((x, y) => x.a - y.a || y.i - x.i);
  let dropped = 0;
  while (dropped < order.length && list.scrollWidth > list.clientWidth + 0.5) {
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
