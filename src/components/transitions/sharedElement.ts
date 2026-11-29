/**
 * The game tile's flight into its game page, and back (Lane D, stage 11, PR 5b; docs/transitions.md). During the swap
 * (screenSwap.ts) the tapped game's tile art, a `data-game-icon` the app already draws, is named `game-art` as the shared
 * element, and so is the game's art in the page's header; the browser then morphs one into the other (position, size, a
 * crossfade of the two images) while the rest of the screen fades. Closing the page flies it back to the tile it came
 * from. No attribute on the tile or the page is needed: GameIcon's own `data-game-icon`, the page's `data-game-page` and
 * the catalogue's `data-practice-game` are enough.
 *
 * The rules, so it never misleads:
 *  - Exactly one element holds the name at a time in each state (two would make the browser drop the whole transition):
 *    the source before the swap, the destination the moment it is in the page (a MutationObserver, which runs before the
 *    browser captures the new state), and every name is removed once the transition is over.
 *  - Opening: the source is the game's tile art in the old screen, preferring the one inside the control that was just
 *    tapped, and only one that is on screen; with none, there is no flight (the fade alone).
 *  - Closing: the source is the page's art, and it flies back only to a tile that was on screen when the page opened (its
 *    place is remembered), so it never flies off to somewhere the player can't see.
 */

export const SHARED_NAME = "game-art";

export interface SharedPlan {
  id: string;
  direction: "open" | "close";
}

type Rect = { left: number; top: number; width: number; height: number };

/** On screen: it has a size and its centre is inside the viewport. */
export function onScreen(rect: Rect, viewport: { width: number; height: number }): boolean {
  if (rect.width < 8 || rect.height < 8) return false;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return cx > 0 && cx < viewport.width && cy > 0 && cy < viewport.height;
}

const q = (id: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/["\\]/g, "\\$&"));
const iconsOf = (root: ParentNode, id: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-game-icon="${q(id)}"]`));

let named: HTMLElement[] = [];
let observer: MutationObserver | null = null;
let lastOpen: { id: string; rect: Rect } | null = null;

function name(el: HTMLElement): void {
  el.style.setProperty("view-transition-name", SHARED_NAME);
  named.push(el);
}

/** Removes every name given and stops watching. */
export function clearShared(): void {
  observer?.disconnect();
  observer = null;
  for (const el of named) el.style.removeProperty("view-transition-name");
  named = [];
}

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/**
 * Names the source now (the old screen is still in the page) and watches for the destination. `tap` is what was just
 * tapped, if known. Returns whether a source was named, for the checks.
 */
export function prepareShared(plan: SharedPlan, tap?: EventTarget | null): { source: boolean } {
  clearShared();
  if (typeof document === "undefined") return { source: false };
  if (plan.direction === "open") {
    const candidates = iconsOf(document, plan.id).filter((el) => !el.closest("[data-game-page]") && onScreen(rectOf(el), viewport()));
    const tapEl = tap && typeof (tap as Element).contains === "function" ? (tap as Element) : null;
    const source = (tapEl && candidates.find((el) => tapEl.contains(el) || el.contains(tapEl))) ?? candidates[0];
    if (!source) {
      lastOpen = null;
      return { source: false };
    }
    lastOpen = { id: plan.id, rect: rectOf(source) };
    name(source);
    watch(() => iconsOf(document, plan.id).find((el) => !!el.closest("[data-game-page]")));
    return { source: true };
  }
  // Closing: fly back only to a tile that was on screen when the page opened.
  const source = iconsOf(document, plan.id).find((el) => !!el.closest("[data-game-page]"));
  if (!source || !lastOpen || lastOpen.id !== plan.id || !onScreen(lastOpen.rect, viewport())) return { source: false };
  name(source);
  watch(() => {
    const tile = document.querySelector(`[data-practice-game="${q(plan.id)}"]`);
    return tile ? iconsOf(tile, plan.id)[0] : undefined;
  });
  return { source: true };
}

/** Names the destination the moment `find` returns it (checked after every change to the page). */
function watch(find: () => HTMLElement | undefined): void {
  if (typeof MutationObserver === "undefined") return;
  observer = new MutationObserver(() => {
    const el = find();
    if (!el || named.includes(el)) return;
    name(el);
    observer?.disconnect();
    observer = null;
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** Checks only: forget the remembered tile. */
export function resetSharedMemory(): void {
  clearShared();
  lastOpen = null;
}
