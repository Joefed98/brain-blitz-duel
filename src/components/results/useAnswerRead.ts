import { useEffect, useState } from "react";
import { pageDrawn } from "@/lib/duel/api";
import { serverNow } from "@/lib/duel/clock";
import { PAGE_WAIT_MS, PACE_ANSWER_MS } from "@/lib/duel/momentTimings";

// Only count a populated frame, after the finish and hand have actually left.
// In particular a staged board can have dimensions while its parent is hidden.
function readable() {
  if (document.hidden || document.querySelector("[data-moment], [data-round-end-box], [data-race-lanes]")) return false;
  const body = document.querySelector<HTMLElement>(
    "[data-answer-reveal]:not([data-reveal-held]) :is(.answer-reveal-content, [data-reveal-picture])",
  );
  if (!body || body.closest("[inert]") || body.querySelector('[data-reveal-waiting], [data-run-scene="pending"]')) return false;
  const content = body.matches("[data-reveal-picture]") ? body.firstElementChild : body.querySelector("[data-reveal-card] > *");
  if (!content?.getClientRects().length) return false;
  const style = getComputedStyle(body);
  return style.visibility === "visible" && Number(style.opacity) >= 0.99;
}

/** The room may give up waiting for a receipt. This screen must not give
 * up looking for the first readable frame. Use a monotonic timer for the
 * local floor so that a server clock correction cannot take time away. */
export function useAnswerRead(key: string, id: string | null, round: number, stamp: string | null, at: number | null) {
  const [read, setRead] = useState<{ key: string; until: number } | null>(null);
  useEffect(() => {
    if (!id || !stamp || at === null) return;
    let frame = 0;
    let retry = 0;
    let cancelled = false;
    const send = () => {
      if (cancelled || document.hidden || serverNow() >= at + PAGE_WAIT_MS) return;
      void pageDrawn(id, round, "reveal", stamp).catch(() => {
        if (!cancelled) retry = window.setTimeout(send, 120);
      });
    };
    const sample = () => {
      if (!readable()) {
        frame = requestAnimationFrame(sample);
        return;
      }
      // Send on the first readable frame. Never put the response, another
      // paint or a retry on the path to showing this phone its own answer.
      send();
      setRead({ key, until: performance.now() + PACE_ANSWER_MS });
    };
    const timer = window.setTimeout(() => { frame = requestAnimationFrame(sample); }, Math.max(0, at - serverNow()));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(retry);
      cancelAnimationFrame(frame);
    };
  }, [key, id, round, stamp, at]);

  useEffect(() => {
    if (!read || !read.until || read.key !== key) return;
    const timer = window.setTimeout(() => setRead({ key, until: 0 }), Math.ceil(read.until - performance.now()) + 1);
    return () => clearTimeout(timer);
  }, [read, key]);
  return read?.key === key ? read.until > 0 : id !== null;
}
