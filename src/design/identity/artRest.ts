/**
 * Card art light at rest (Joe, 7 Dec 2026; battery-check's idle screens): a card art's own light (the live arts'
 * cross-fades, flickers and currents, all endless CSS animations) plays a short pass when the card comes into view,
 * again each time it scrolls back into view and when it is tapped, then holds still where it is. Where the player is
 * looking at one card to choose or buy it (Shop's try-on, Customise) the light loops as before (`live`). Battery saver
 * and reduced motion keep the art fully still, as before (the art's own rules).
 *
 * The art's svg carries `data-art-rest` while it rests, and card.css pauses every animation inside it there. Until the
 * page's script runs nothing rests (server-rendered markup animates as it always did), and a browser without an
 * IntersectionObserver plays one pass on arrival.
 */
import { useLayoutEffect, type RefObject } from "react";

/** How long a pass runs before the art holds still (ms). */
export const ART_PASS_MS = 1800;

export function useArtRest(ref: RefObject<Element | null>, live = false): void {
  useLayoutEffect(() => {
    const art = ref.current;
    if (!art || live) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const rest = () => art.setAttribute("data-art-rest", "");
    const pass = () => {
      art.removeAttribute("data-art-rest");
      clearTimeout(timer);
      timer = setTimeout(rest, ART_PASS_MS);
    };
    const card = art.closest(".pcard, .jzcard") ?? art;
    card.addEventListener("pointerdown", pass, { passive: true });
    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "function") {
      let inView = false;
      io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !inView) pass();
          else if (!entry.isIntersecting && inView) {
            clearTimeout(timer);
            rest();
          }
          inView = entry.isIntersecting;
        }
      });
      io.observe(art);
    } else pass();
    return () => {
      io?.disconnect();
      card.removeEventListener("pointerdown", pass);
      clearTimeout(timer);
      art.removeAttribute("data-art-rest");
    };
  }, [ref, live]);
}
