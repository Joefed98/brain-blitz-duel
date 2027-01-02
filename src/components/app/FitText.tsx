import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Line = {
  el: HTMLElement;
  floor: number;
  font: CSSProperties["fontSize"];
  last: { current: { text: string; width: number } };
};

// A pass can mount hundreds of lines in one commit. Reset them together, then
// read a whole round of widths before writing the next sizes. This preserves
// small steps without forcing layout once per step *per line*.
const pending = new Map<HTMLElement, Line>();
// App chrome steps down the type scale (one style, 2 Jan 2027), so two lines that shrink land on the same few sizes;
// a game's own text keeps its pixel steps.
const SCALE = [32, 24, 20, 17, 15, 13, 12, 11, 10];
const inChrome = (el: HTMLElement) => el.closest("[data-skin], [data-skin-off]")?.hasAttribute("data-skin") ?? false;
function fitLines() {
  const lines = Array.from(pending.values()).filter(({ el }) => el.isConnected);
  pending.clear();
  for (const { el, font } of lines) {
    el.style.removeProperty("font-size");
    if (font !== undefined) el.style.fontSize = String(font);
    delete el.dataset["fitWrap"];
    delete el.dataset["fitTight"];
  }
  const measured = lines.map(({ el, floor }) => {
    const natural = parseFloat(getComputedStyle(el).fontSize) || 16;
    return { el, floor, natural, size: natural, chrome: false };
  });
  const over = ({ el }: Line | (typeof measured)[number]) => el.scrollWidth > el.clientWidth + 0.5;
  let shrinking = measured.filter(over);
  for (const line of shrinking) {
    line.el.dataset["fitTight"] = "";
    line.chrome = inChrome(line.el);
  }
  while (shrinking.length) {
    shrinking = shrinking.filter(over);
    for (const line of shrinking) {
      if (line.size <= line.floor) line.el.dataset["fitWrap"] = "";
      else {
        line.size = Math.max(line.floor, (line.chrome ? SCALE.find((step) => step < line.size) : undefined) ?? line.size - 1);
        line.el.style.fontSize = line.size + "px";
      }
    }
    shrinking = shrinking.filter(({ el }) => el.dataset["fitWrap"] === undefined);
  }
  for (const { el, size, natural } of measured) {
    if (el.getAttribute("style") === "") el.removeAttribute("style");
    if (size < natural) el.dataset["fit"] = String(size);
    else delete el.dataset["fit"];
  }
  for (const { el, last } of lines)
    last.current = { text: el.textContent ?? "", width: el.clientWidth };
}

/**
 * Text that is never cut with "…" (Joe's rule, 4 Dec 2026: a name, word or title shrinks to fit, to 10 px at the least,
 * then takes two lines). It draws at its own size; when that is wider than its box it steps down the type scale (a
 * pixel at a time inside a game) to `min`, and if it still doesn't fit it wraps onto a second line at `min` (`data-fit-wrap`, a little tighter: the
 * `.jz-fit` rules in src/design/utilities.css). Measured before paint, again when its text changes and when the box
 * changes width; an unchanged re-render (a clock tick) touches nothing.
 */
export function FitText({
  children,
  min = 10,
  className = "",
  as: Tag = "span",
  style,
  ...rest
}: {
  children: ReactNode;
  /** The smallest size it shrinks to, in px, before it wraps (10 at the least). */
  min?: number;
  className?: string;
  as?: "span" | "p" | "h1" | "h2" | "h3" | "small";
  "aria-live"?: "polite" | "off";
  id?: string;
  style?: CSSProperties | undefined;
} & Record<`data-${string}`, string | undefined>) {
  const ref = useRef<HTMLElement>(null);
  const last = useRef({ text: "", width: -1 });
  const floor = Math.max(10, min);
  const fit = () => {
    const el = ref.current;
    if (!el || typeof getComputedStyle === "undefined") return;
    // Flush after layout effects, before paint. A second commit can replace
    // this measurement, and a detached element must never be fitted.
    if (!pending.size) queueMicrotask(fitLines);
    pending.set(el, { el, floor, font: style?.fontSize, last });
  };
  // Every render: refit only when the text (or the box's width) changed.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      el.textContent === last.current.text &&
      (typeof ResizeObserver !== "undefined" || el.clientWidth === last.current.width)
    )
      return;
    fit();
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // Refit on the next frame, never inside the observer's callback (that would resize what it watches: a
    // "ResizeObserver loop" error).
    // Some environments (test DOMs) have no animation frames: refit on the next tick there instead.
    const hasFrames =
      typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function";
    const later = (run: () => void) =>
      hasFrames ? requestAnimationFrame(run) : (setTimeout(run, 0) as unknown as number);
    const cancel = (id: number) => {
      if (!id) return;
      if (hasFrames) cancelAnimationFrame(id);
      else clearTimeout(id);
    };
    let frame = 0;
    const watch = new ResizeObserver(() => {
      cancel(frame);
      frame = later(() => {
        frame = 0;
        if (el.clientWidth !== last.current.width) fit();
      });
    });
    watch.observe(el);
    return () => {
      cancel(frame);
      watch.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor]);
  return (
    <Tag ref={ref as never} className={`jz-fit ${className}`} style={style} {...rest}>
      {children}
    </Tag>
  );
}
