/**
 * A still of the screen that is about to go, laid over the app until the next one has something to show (the practice and
 * countdown flow fixes, 24 Dec 2026; display only). Two places use it: "Making a puzzle" over an intro that is still being
 * drawn (routes/practice.tsx), and the countdown over a play screen that has not drawn its first frame (startGate.ts).
 *
 * It is a picture: plain cloned elements and copied canvases, read by nobody, and while it is up it takes every tap and key,
 * so nothing reaches the screen under it before the player can see that screen. Plain DOM like GO's layer: no React, no
 * frame loop of its own.
 */

/** The root element of every screen (PhoneShell). */
const SCREEN = "[data-particle-shape]";
const SWALLOWED = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend", "keydown", "keyup"] as const;

export interface ScreenHold {
  el: HTMLElement;
  /** Takes the still away and lets taps and keys through again. Safe to call twice. */
  release: () => void;
}

/** The screen `from` is part of. */
export function screenOf(from: Element | null | undefined): HTMLElement | null {
  return from?.closest<HTMLElement>(SCREEN) ?? null;
}

/** The screen on show now: the app's own, never a still or the picture behind the 3-2-1. */
export function screenOnShow(): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>(SCREEN)].find((e) => !e.closest("[data-start-hold],[data-countdown-preview]")) ?? null;
}

/** Entrances and other one-off animations at their end; an endless one (the loading mark) at the point the player saw it. */
export function settle(copy: HTMLElement, source: HTMLElement): void {
  if (typeof copy.getAnimations !== "function") return;
  const running = source.getAnimations({ subtree: true });
  for (const a of copy.getAnimations({ subtree: true })) {
    try {
      if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
      else {
        const name = (a as CSSAnimation).animationName;
        const same = name ? running.find((r) => (r as CSSAnimation).animationName === name) : undefined;
        if (same) a.currentTime = same.currentTime;
      }
    } catch {
      /* one already gone: its resting look stands */
    }
  }
}

/** A picture of a screen: cloned elements and copied canvases, inert. Put it on the page, then `settle` it. */
export function copyScreen(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement;
  const from = source.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((to, i) => {
    const canvas = from[i];
    if (canvas && canvas.width && canvas.height) to.getContext("2d")?.drawImage(canvas, 0, 0);
  });
  // Nothing in a picture is found, focused or announced.
  copy.querySelectorAll("[id]").forEach((n) => {
    if (!n.closest("svg")) n.removeAttribute("id");
  });
  copy.setAttribute("inert", "");
  return copy;
}

/** Every tap and key goes nowhere until the returned function is called. */
export function swallowInput(): () => void {
  const swallow = (e: Event) => {
    e.stopImmediatePropagation();
    if (e.type.startsWith("key") && !(e as KeyboardEvent).metaKey && !(e as KeyboardEvent).ctrlKey) e.preventDefault();
  };
  for (const type of SWALLOWED) window.addEventListener(type, swallow, { capture: true, passive: false });
  return () => {
    for (const type of SWALLOWED) window.removeEventListener(type, swallow, { capture: true });
  };
}

export function holdScreen(source: HTMLElement, what: "loader" | "intro"): ScreenHold {
  const box = source.getBoundingClientRect();
  const copy = copyScreen(source);
  const el = document.createElement("div");
  el.className = "start-hold";
  el.setAttribute("data-start-hold", what);
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${box.left}px`;
  el.style.top = `${box.top}px`;
  el.style.width = `${box.width}px`;
  el.style.height = `${box.height}px`;
  el.appendChild(copy);
  document.body.appendChild(el);
  settle(copy, source);
  const listen = swallowInput();
  let up = true;
  return {
    el,
    release: () => {
      if (!up) return;
      up = false;
      listen();
      el.remove();
    },
  };
}
