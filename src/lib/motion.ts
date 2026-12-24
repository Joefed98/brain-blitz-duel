import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const CONTRAST_QUERY = "(prefers-contrast: more)";

const matches = (query: string): boolean => (typeof window === "undefined" || !window.matchMedia ? false : window.matchMedia(query).matches);

export function prefersReducedMotion(): boolean {
  return matches(QUERY);
}

/** The phone's own Increase Contrast: pieces told apart by colour carry their mark as well, and faint words are drawn at full strength. */
export function prefersMoreContrast(): boolean {
  return matches(CONTRAST_QUERY);
}

export const useReducedMotion = (): boolean => useMedia(QUERY);
export const useMoreContrast = (): boolean => useMedia(CONTRAST_QUERY);

function useMedia(query: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    setOn(mq.matches);
    const listener = () => setOn(mq.matches);
    // Older Safari (and a copied MediaQueryList) has only addListener.
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", listener);
      return () => mq.removeEventListener("change", listener);
    }
    mq.addListener?.(listener);
    return () => mq.removeListener?.(listener);
  }, [query]);
  return on;
}
