/**
 * The sheet's designed exit when its caller unmounts it (motion audit M1, Dec 2026).
 *
 * Most callers mount a Sheet only while it is open (`{offer ? <SaveProgressOffer /> : null}`), so React removes it
 * in one frame and vaul's `data-state="closed"` exit (200 ms, components.css "Sheet motion") never runs. Rather
 * than touch every caller, the Sheet hands its two nodes here as it unmounts: a still copy of each is put back in
 * the same place, set to `data-state="closed"` so the same CSS slides it down and fades the scrim over
 * --jz-dur-sheet-out, and removed when that ends. The copies take no taps, are hidden from screen readers and carry
 * none of the sheet's markers, so nothing else on the page sees them. Reduce Motion: no copy, the sheet is gone
 * at once (the global rule would jump the animation to its end anyway).
 */
const EXIT_MS = 200;
const KEEP = /^data-(state|skin|vaul-)/;

function ghostOf(node: Element): HTMLElement {
  const copy = node.cloneNode(true) as HTMLElement;
  for (const el of [copy, ...Array.from(copy.querySelectorAll("*"))]) {
    el.removeAttribute("id");
    el.removeAttribute("autofocus");
  }
  for (const name of copy.getAttributeNames()) {
    if (name.startsWith("data-") && !KEEP.test(name)) copy.removeAttribute(name);
  }
  copy.setAttribute("data-state", "closed");
  copy.setAttribute("data-jz-exit", "");
  copy.setAttribute("aria-hidden", "true");
  copy.removeAttribute("role");
  copy.removeAttribute("aria-label");
  copy.setAttribute("inert", "");
  copy.style.pointerEvents = "none";
  copy.style.animationFillMode = "forwards";
  return copy;
}

export function reducedMotionNow(): boolean {
  try {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  } catch {
    return false;
  }
}

/** Put a closing copy of an unmounting sheet and its scrim back; returns the copies (for checks). */
export function playSheetExit(overlay: Element | null, content: Element | null): HTMLElement[] {
  if (typeof document === "undefined" || reducedMotionNow()) return [];
  const made: HTMLElement[] = [];
  for (const node of [overlay, content]) {
    if (!node || !node.isConnected || !node.parentNode) continue;
    const copy = ghostOf(node);
    node.parentNode.insertBefore(copy, node.nextSibling);
    made.push(copy);
  }
  if (made.length === 0) return made;
  const remove = () => {
    for (const copy of made) copy.remove();
  };
  window.setTimeout(remove, EXIT_MS + 80);
  return made;
}
