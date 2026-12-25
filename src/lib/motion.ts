import { useEffect, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const CONTRAST_QUERY = "(prefers-contrast: more)";

const matches = (query: string): boolean => (typeof window === "undefined" || !window.matchMedia ? false : window.matchMedia(query).matches);

export function prefersReducedMotion(): boolean {
  return matches(QUERY);
}

/* Increase contrast: pieces told apart by colour carry their mark as well, and faint words are drawn at full strength. On
   when the switch in Settings, Appearance is on, or the phone's own Increase Contrast is. Off by default, kept on the
   device; <html data-contrast="more"> carries it to the style sheets. */
export const MORE_CONTRAST_KEY = "duelz-more-contrast:v1";
const contrastListeners = new Set<() => void>();
let chosen: boolean | null = null;

/** The app's own switch (Settings, Appearance). */
function contrastChosen(): boolean {
  if (chosen === null) {
    chosen = false;
    try {
      chosen = typeof window !== "undefined" && window.localStorage.getItem(MORE_CONTRAST_KEY) === "1";
    } catch {
      /* storage blocked: off */
    }
  }
  return chosen;
}

/** The phone's own Increase Contrast. */
export const phoneMoreContrast = (): boolean => matches(CONTRAST_QUERY);

export function prefersMoreContrast(): boolean {
  return contrastChosen() || phoneMoreContrast();
}

function markContrast(): void {
  if (prefersMoreContrast()) document.documentElement.dataset["contrast"] = "more";
  else delete document.documentElement.dataset["contrast"];
  for (const fn of [...contrastListeners]) fn();
}

export function setMoreContrast(on: boolean): void {
  chosen = on;
  try {
    if (on) window.localStorage.setItem(MORE_CONTRAST_KEY, "1");
    else window.localStorage.removeItem(MORE_CONTRAST_KEY);
  } catch {
    /* kept for this visit only */
  }
  markContrast();
}

/** Marks <html> now and follows the phone's own setting (the root component, once). */
export function installContrast(): void {
  markContrast();
  if (!window.matchMedia) return;
  const mq = window.matchMedia(CONTRAST_QUERY);
  if (typeof mq.addEventListener === "function") mq.addEventListener("change", markContrast);
  else mq.addListener?.(markContrast);
}

function onContrastChange(fn: () => void): () => void {
  contrastListeners.add(fn);
  return () => contrastListeners.delete(fn);
}

export const useReducedMotion = (): boolean => useMedia(QUERY);
export const useMoreContrast = (): boolean => useSyncExternalStore(onContrastChange, prefersMoreContrast, () => false);
/** React: whether the phone's own setting has it on (the switch then says so and cannot turn it off). */
export const usePhoneMoreContrast = (): boolean => useSyncExternalStore(onContrastChange, phoneMoreContrast, () => false);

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
