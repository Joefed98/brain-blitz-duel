import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Text that is never cut with "…" (Joe's rule, 4 Dec 2026: a name or title shrinks to fit or takes two lines). It draws
 * at its own size; when that is wider than its box it steps down a pixel at a time to `min`, and if it still doesn't fit
 * it wraps onto a second line at `min`. Measured before paint and again when the box changes size.
 */
export function FitText({
  children,
  min = 12,
  className = "",
  as: Tag = "span",
  ...rest
}: {
  children: ReactNode;
  /** The smallest size it shrinks to, in px, before it wraps. */
  min?: number;
  className?: string;
  as?: "span" | "p" | "h1";
} & Record<`data-${string}`, string | undefined>) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      el.style.whiteSpace = "nowrap";
      const natural = parseFloat(getComputedStyle(el).fontSize) || 16;
      let size = natural;
      while (el.scrollWidth > el.clientWidth + 0.5 && size > min) {
        size = Math.max(min, size - 1);
        el.style.fontSize = `${size}px`;
      }
      // Still too wide at the smallest size: two lines.
      if (el.scrollWidth > el.clientWidth + 0.5) el.style.whiteSpace = "normal";
      el.dataset["fit"] = size < natural ? String(size) : "";
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [children, min]);
  return (
    <Tag ref={ref as never} className={`jz-fit ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
