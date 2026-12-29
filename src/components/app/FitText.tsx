import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Text that is never cut with "…" (Joe's rule, 4 Dec 2026: a name, word or title shrinks to fit, to 10 px at the least,
 * then takes two lines). It draws at its own size; when that is wider than its box it steps down a pixel at a time to
 * `min`, and if it still doesn't fit it wraps onto a second line at `min` (`data-fit-wrap`, a little tighter: the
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
    if (!el) return;
    // Back to its own size (a name colour's inline size, else its class's) on one line (.jz-fit's nowrap), then fit.
    if (typeof getComputedStyle === "undefined") return; // no layout to measure (a check's bare DOM)
    // Inline style is written only while it is shrunk, so text that fits carries none.
    el.style.removeProperty("font-size");
    if (style?.fontSize !== undefined) el.style.fontSize = String(style.fontSize);
    delete el.dataset["fitWrap"];
    delete el.dataset["fitTight"];
    const natural = parseFloat(getComputedStyle(el).fontSize) || 16;
    let size = natural;
    // Too wide at its own size: marked before it shrinks, so a class may tighten its letter-spacing while fitting
    // (`[data-fit-tight]`, the game page's tag line) and the sizes below are measured on the tighter line.
    if (el.scrollWidth > el.clientWidth + 0.5) el.dataset["fitTight"] = "";
    while (el.scrollWidth > el.clientWidth + 0.5 && size > floor) {
      size = Math.max(floor, size - 1);
      el.style.fontSize = `${size}px`;
    }
    // Still too wide at the smallest size: two lines (.jz-fit[data-fit-wrap]).
    if (el.scrollWidth > el.clientWidth + 0.5) el.dataset["fitWrap"] = "";
    if (el.getAttribute("style") === "") el.removeAttribute("style");
    if (size < natural) el.dataset["fit"] = String(size);
    else delete el.dataset["fit"];
    last.current = { text: el.textContent ?? "", width: el.clientWidth };
  };
  // Every render: refit only when the text (or the box's width) changed.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.textContent === last.current.text && el.clientWidth === last.current.width) return;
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
