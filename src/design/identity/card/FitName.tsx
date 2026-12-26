/**
 * A player's name that is never cut (Joe, 4 Dec 2026: no "…" anywhere; names up to 16 characters shrink or take two
 * lines). Measured before the first paint: the name at its stylesheet size if it fits on one line; else the size that
 * fits, down to `min`; else, where `twoLines`, two lines (broken anywhere, a username has no spaces) at the largest
 * size two lines hold, never under `twoLineMin`. `onLines` tells the card how many lines the name took, so a mini
 * card can drop a line under it to make room.
 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function FitName({
  text,
  min = 13,
  twoLines = true,
  twoLineMin = 12,
  maxHeight,
  className,
  style,
  onLines,
  roomOf = "self",
  breaks = "anywhere",
  ...rest
}: {
  text: string;
  /** The smallest one-line size, px. */
  min?: number | undefined;
  /** Whether the name may take two lines (else it only shrinks). */
  twoLines?: boolean | undefined;
  /** The smallest two-line size, px. */
  twoLineMin?: number | undefined;
  /** The height two lines may take, px (a mini card's row); none: no limit. */
  maxHeight?: number | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  /** 3 means the name does not fit even on two lines at `twoLineMin`: the card makes more room (a mini card drops its avatar). */
  onLines?: ((lines: 1 | 2 | 3) => void) | undefined;
  /** Where the room is measured: the name's own box, or the nearest ancestor marked `data-fit-room` (a name sized to
   *  its own text, as on the card band). */
  roomOf?: "self" | "marked" | undefined;
  /** Where two lines may break: anywhere (a username has no spaces), or only at a natural point (`nameBreakParts`:
   *  after "_", at a lower-to-upper case change, between letters and digits); with no such point the name keeps one
   *  line and reports 3, so the band makes room (it drops its avatar) instead of breaking a word (Joe, 5 Dec 2026). */
  breaks?: "anywhere" | "natural" | undefined;
} & Record<`data-${string}`, string | undefined>) {
  const shown = useMemo<ReactNode>(
    () => (breaks === "natural" ? nameBreakParts(text).map((part, i) => <Fragment key={i}>{i > 0 ? <wbr /> : null}{part}</Fragment>) : text),
    [text, breaks],
  );
  const ref = useRef<HTMLSpanElement | null>(null);
  const linesRef = useRef<1 | 2 | 3>(1);
  const report = useRef(onLines);
  report.current = onLines;
  useIsoLayoutEffect(() => {
    const el = ref.current;
    const win = el?.ownerDocument.defaultView;
    if (!el || !win) return;
    // A card drawn smaller (or larger) by a transform is measured at its own size: the drawn width over the layout one.
    const drawn = () => {
      const k = el.offsetWidth > 0 ? el.getBoundingClientRect().width / el.offsetWidth : 1;
      return Math.abs(k - 1) < 0.03 || !(k > 0) ? 1 : k;
    };
    const textWidth = () => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width / drawn();
    };
    const roomEl = roomOf === "marked" ? (el.parentElement?.closest<HTMLElement>("[data-fit-room]") ?? null) : null;
    const room = () => (roomEl ? roomEl.clientWidth - 1 : el.getBoundingClientRect().width / drawn() - 1);
    const fits = () => textWidth() <= room();
    const setLines = (n: 1 | 2 | 3) => {
      if (n >= 2) el.setAttribute("data-name-lines", "2");
      else el.removeAttribute("data-name-lines");
      // Two lines are allowed for a name (Joe, 4 Dec 2026): no-wrap-check passes them (data-wrap-ok); three never are.
      if (n === 2) el.setAttribute("data-wrap-ok", "");
      else el.removeAttribute("data-wrap-ok");
      // A change is reported, and "does not fit" every time (the card may have made room and must hear it again).
      if (linesRef.current !== n || n === 3) {
        linesRef.current = n;
        report.current?.(n);
      }
    };
    const fit = () => {
      el.style.fontSize = "";
      el.removeAttribute("data-name-lines");
      el.removeAttribute("data-wrap-ok");
      const base = parseFloat(win.getComputedStyle(el).fontSize) || 16;
      if (room() <= 0 || fits()) return setLines(1);
      let size = Math.floor(((base * room()) / textWidth()) * 4) / 4;
      if (size >= min) {
        el.style.fontSize = `${size}px`;
        while (!fits() && size > min) {
          size -= 0.25;
          el.style.fontSize = `${size}px`;
        }
        if (fits()) return setLines(1);
      }
      if (!twoLines) {
        el.style.fontSize = `${min}px`;
        return setLines(1);
      }
      // A name over 16 characters (none the app accepts today: usernames and guest names stop at 16; only older stored
      // names and check fixtures) may go to 10 px rather than take a third line.
      const floor = Array.from(text).length > 16 ? Math.min(twoLineMin, 10) : twoLineMin;
      // Two lines: the text's one-line width at the base size, halved, against the room (a little spare for the break).
      el.style.fontSize = "";
      const wide = textWidth();
      size = Math.min(base, Math.floor(((base * room() * 2 * 0.92) / wide) * 4) / 4);
      el.setAttribute("data-name-lines", "2");
      // Two lines at line-height 1 (card.css) must fit the height the card gives them.
      if (maxHeight) size = Math.min(size, Math.floor((maxHeight / 2) * 4) / 4);
      size = Math.max(floor, size);
      el.style.fontSize = `${size}px`;
      const over = () => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 2 || el.scrollWidth > el.clientWidth + 1;
      };
      // Where the break leaves a third line, step down to the floor before giving up.
      while (over() && size > floor) {
        size = Math.max(floor, size - 0.5);
        el.style.fontSize = `${size}px`;
      }
      setLines(over() ? 3 : 2);
    };
    fit();
    const watched = roomEl ?? el.parentElement;
    let width = watched?.clientWidth ?? 0;
    let frame = 0;
    const observer = typeof win.ResizeObserver === "function" ? new win.ResizeObserver(() => {
      const w = watched?.clientWidth ?? 0;
      if (w === width) return;
      width = w;
      win.cancelAnimationFrame(frame);
      frame = win.requestAnimationFrame(fit);
    }) : null;
    if (observer && watched) observer.observe(watched);
    let live = true;
    void el.ownerDocument.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
      observer?.disconnect();
      if (frame) win.cancelAnimationFrame(frame);
    };
    // A look that arrives after the card (its name colour, a heavier weight) is measured again.
  }, [text, min, twoLines, twoLineMin, maxHeight, roomOf, className, style?.fontWeight]);
  return (
    <span ref={ref} className={`jzcard-fit${className ? ` ${className}` : ""}`} data-breaks={breaks === "natural" ? "natural" : undefined} style={style} {...rest}>
      {shown}
    </span>
  );
}

/**
 * A username cut where a second line may start (Joe, 5 Dec 2026: no mid-word breaks, at most two lines): of the natural
 * points (after "_", where a lower-case letter meets a capital, where letters meet digits), the one nearest the middle,
 * so "WarMachineMMXXVI" is "WarMachine|MMXXVI" and "MegaVoltage_2026" is "MegaVoltage_|2026". A name with no such point
 * is one piece (it shrinks, and the band makes room rather than break it).
 */
export function nameBreakParts(text: string): string[] {
  const chars = Array.from(text);
  let best = -1;
  for (let i = 1; i < chars.length; i++) {
    const c = chars[i]!;
    const prev = chars[i - 1]!;
    const natural =
      prev === "_" ||
      (/\p{Ll}/u.test(prev) && /\p{Lu}/u.test(c)) ||
      (/\p{L}/u.test(prev) && /\p{N}/u.test(c)) ||
      (/\p{N}/u.test(prev) && /\p{L}/u.test(c));
    if (natural && (best < 0 || Math.abs(chars.length / 2 - i) <= Math.abs(chars.length / 2 - best))) best = i;
  }
  return best < 0 ? [text] : [chars.slice(0, best).join(""), chars.slice(best).join("")];
}
