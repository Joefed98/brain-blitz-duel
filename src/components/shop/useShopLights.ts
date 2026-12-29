import { useEffect, type RefObject } from "react";

/**
 * The Shop's light on its items (Joe, 24 Dec 2026): each `.shop-lit-art` plays its sweep and its slow glow when it comes
 * into view, and again each time it scrolls back. Both are finite (shop-shine.css), so a page left open rests; Reduce
 * Motion and Battery saver keep every item still. `key` changes when the page draws other items.
 */
export function useShopLights(ref: RefObject<HTMLElement | null>, key: string): void {
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute("data-shine", entry.isIntersecting);
      },
      { threshold: 0.35 },
    );
    for (const art of root.querySelectorAll(".shop-lit-art")) io.observe(art);
    return () => io.disconnect();
  }, [ref, key]);
}
