import { useEffect, type RefObject } from "react";

import { hintFor } from "@/lib/gameFrame/desktopButtons";

import "./desktop-buttons.css";

/**
 * Key hints on a computer (stage 2a PR 5, 29 Nov 2026; lib/gameFrame/desktopButtons.ts). While `on` (a computer, the keys on, a game
 * that keeps its pad), each on-screen button inside a `data-game-controls` row that has a key is marked `data-key-hint="<key>"` (an
 * attribute with no look of its own) and a small badge is drawn for it in ONE layer laid over the game region, never on the button:
 * a game draws its labels with its own `::before` / `::after`, children and text, and a badge on the button would replace them
 * (Box Six's Pencil and Clear read "P" and "⌫" in the first version, Joe, 30 Nov 2026). The layer takes no taps, adds nothing to any
 * button and follows the buttons as the stage re-renders, resizes or scrolls; it is removed when `on` ends or the game unmounts.
 */
export function applyKeyHints(root: ParentNode, type: string | undefined): number {
  let count = 0;
  for (const row of root.querySelectorAll<HTMLElement>("[data-game-controls]")) {
    const name = row.getAttribute("data-game-controls") ?? "";
    // A row is usually a wrapper; in a few games (Eagle Eye, Forage, Safe Cracker's Try) the attribute is on the button itself.
    const buttons = row.matches("button, [role=button]") ? [row] : [...row.querySelectorAll<HTMLElement>("button, [role=button]")];
    buttons.forEach((button, index) => {
      const text = (button.textContent ?? "").trim() || button.getAttribute("aria-label") || "";
      // A button that names its own key (Colour Flood's second row) says it; the rest are hinted by the game's table.
      const key = button.getAttribute("data-own-key") ?? hintFor(type, text, name, index);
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

/** Draws one badge per hinted button into `layer`, at the button's top-right corner (positions in the region's own pixels). */
export function syncBadges(root: HTMLElement, layer: HTMLElement): number {
  const buttons = [...root.querySelectorAll<HTMLElement>("[data-key-hint]")].filter((b) => !layer.contains(b));
  if (!buttons.length) {
    if (layer.childElementCount) layer.replaceChildren();
    return 0;
  }
  // Reading a key after writing the previous badge can force a layout for every button.
  const base = root.getBoundingClientRect();
  const boxes = buttons.map((button) => button.getBoundingClientRect());
  while (layer.childElementCount > buttons.length) layer.lastElementChild?.remove();
  while (layer.childElementCount < buttons.length) {
    const badge = layer.ownerDocument.createElement("span");
    badge.setAttribute("data-key-badge", "");
    badge.setAttribute("aria-hidden", "true");
    layer.appendChild(badge);
  }
  buttons.forEach((button, i) => {
    const badge = layer.children[i] as HTMLElement;
    const rect = boxes[i]!;
    const key = button.getAttribute("data-key-hint") ?? "";
    if (badge.textContent !== key) badge.textContent = key;
    badge.style.setProperty("--badge-x", `${Math.round(rect.right - base.left)}px`);
    badge.style.setProperty("--badge-y", `${Math.round(rect.top - base.top)}px`);
    const hidden = rect.width === 0 || rect.height === 0;
    if (badge.hidden !== hidden) badge.hidden = hidden;
  });
  return buttons.length;
}

export function useKeyHints(region: RefObject<HTMLElement | null>, type: string | undefined, on: boolean): void {
  useEffect(() => {
    const root = region.current;
    if (!root || !on) return;
    const layer = root.ownerDocument.createElement("div");
    layer.setAttribute("data-key-hints", "");
    layer.setAttribute("aria-hidden", "true");
    root.appendChild(layer);
    const run = (records?: MutationRecord[]) => {
      // Our own badges are children of the layer: a change there is never a reason to look again.
      if (records && records.every((r) => layer.contains(r.target))) return;
      applyKeyHints(root, type);
      syncBadges(root, layer);
    };
    run();
    const observer = new MutationObserver(run);
    observer.observe(root, { childList: true, subtree: true });
    const again = () => void run();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(again);
    resize?.observe(root);
    window.addEventListener("resize", again);
    root.addEventListener("scroll", again, true);
    root.addEventListener("transitionend", again, true);
    return () => {
      observer.disconnect();
      resize?.disconnect();
      window.removeEventListener("resize", again);
      root.removeEventListener("scroll", again, true);
      root.removeEventListener("transitionend", again, true);
      clearKeyHints(root);
      layer.remove();
    };
  }, [region, type, on]);
}
