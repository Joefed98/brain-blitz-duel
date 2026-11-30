import { useEffect, type RefObject } from "react";

import { hintFor } from "@/lib/gameFrame/desktopButtons";

import "./desktop-buttons.css";

/**
 * Key hints on a computer (stage 2a PR 5, 29 Nov 2026; lib/gameFrame/desktopButtons.ts). While `on` (a computer, the keys on, a game
 * that keeps its pad), each on-screen button inside a `data-game-controls` row that has a key gets `data-key-hint="<key>"`, which the
 * CSS draws as a small corner badge. Attributes only: no element is added, moved or resized, so the game's markup, layout and taps are
 * its own. Re-applied as the stage re-renders (a toggled Pencil, a new row); removed when `on` ends or the game unmounts.
 */
export function applyKeyHints(root: ParentNode, type: string | undefined): number {
  let count = 0;
  for (const row of root.querySelectorAll<HTMLElement>("[data-game-controls]")) {
    const name = row.getAttribute("data-game-controls") ?? "";
    // A row is usually a wrapper; in a few games (Eagle Eye, Forage, Safe Cracker's Try) the attribute is on the button itself.
    const buttons = row.matches("button, [role=button]") ? [row] : [...row.querySelectorAll<HTMLElement>("button, [role=button]")];
    buttons.forEach((button, index) => {
      const text = (button.textContent ?? "").trim() || button.getAttribute("aria-label") || "";
      const key = hintFor(type, text, name, index);
      if (key) {
        if (button.getAttribute("data-key-hint") !== key) button.setAttribute("data-key-hint", key);
        count++;
      } else if (button.hasAttribute("data-key-hint")) button.removeAttribute("data-key-hint");
    });
  }
  return count;
}

export function clearKeyHints(root: ParentNode): void {
  for (const el of root.querySelectorAll("[data-key-hint]")) el.removeAttribute("data-key-hint");
}

export function useKeyHints(region: RefObject<HTMLElement | null>, type: string | undefined, on: boolean): void {
  useEffect(() => {
    const root = region.current;
    if (!root || !on) return;
    const run = () => void applyKeyHints(root, type);
    run();
    // The observer already batches a render's changes into one call; setting an attribute is not a child change, so it never re-fires.
    const observer = new MutationObserver(run);
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      clearKeyHints(root);
    };
  }, [region, type, on]);
}
