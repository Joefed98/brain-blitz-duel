/**
 * One line of text that always shows whole (Joe, 6 Dec 2026: no "…" on the format rooms' screens): its own size if it
 * fits, else shrunk down to 10 px, else two lines (fitName in src/lib/fitNames.ts). For game names and labels on the
 * veto, underdog and draft tiles; lists of player names use useFitNames on their root.
 */
import { useEffect, useLayoutEffect, useRef } from "react";

import { fitName } from "@/lib/fitNames";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function FitText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    fitName(el);
    const host = el.parentElement;
    let width = host?.clientWidth ?? 0;
    let frame = 0;
    const resize = new ResizeObserver(() => {
      if ((host?.clientWidth ?? 0) === width) return;
      width = host?.clientWidth ?? 0;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitName(el));
    });
    if (host) resize.observe(host);
    let live = true;
    document.fonts?.ready.then(() => live && fitName(el)).catch(() => {});
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [text]);
  return (
    <span ref={ref} className={className} data-fit>
      {text}
    </span>
  );
}
