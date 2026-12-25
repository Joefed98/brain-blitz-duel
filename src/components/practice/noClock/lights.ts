/**
 * The lights coming up (Joe's signed sheet r2-nc-2, 25 Dec 2026): on the press of "No clock", pale light spreads from the
 * silver button over the page in about half a second. A picture of the page in its pale colours (components/games/
 * no-clock-page.css) lies over the real one and is let in through a growing soft-edged circle, so nothing on the page moves
 * or is drawn again. Plain DOM, as the start hold is; it stays up, fully pale, until the round's own screen has drawn.
 */
import { copyScreen, screenOf, settle, swallowInput } from "@/components/moments/screenHold";

/** The light's journey from the button to the far corner. */
export const LIGHTS_SPREAD_MS = 520;
/** The soft edge outside the circle (no-clock-page.css), which must have left the screen too. */
const SOFT_EDGE = 90;

export interface Lights {
  /** The whole screen is pale. */
  up: Promise<void>;
  /** Takes the picture away (the round's screen is under it). Safe to call twice. */
  release: () => void;
}

export function spreadLights(button: HTMLElement): Lights | null {
  const source = screenOf(button);
  if (!source || typeof requestAnimationFrame !== "function") return null;
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  button.dataset["pressed"] = "";
  const copy = copyScreen(source);
  const el = document.createElement("div");
  el.className = "nc-spread";
  el.setAttribute("data-no-clock-spread", "");
  el.setAttribute("aria-hidden", "true");
  const page = document.createElement("div");
  page.className = "nc-spread-page";
  const ring = document.createElement("i");
  ring.className = "nc-spread-ring";
  page.appendChild(copy);
  el.append(page, ring);
  el.style.setProperty("--nc-x", `${x}px`);
  el.style.setProperty("--nc-y", `${y}px`);
  el.style.setProperty("--nc-r", "0px");
  document.body.appendChild(el);
  page.scrollTop = window.scrollY;
  settle(copy, source);
  const letIn = swallowInput();
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  let frame = 0;
  let arrived: () => void = () => undefined;
  const up = new Promise<void>((resolve) => (arrived = resolve));
  const full = () => {
    el.dataset["full"] = "";
    arrived();
  };
  let from: number | null = null;
  const step = (now: number) => {
    from ??= now;
    const t = Math.min(1, (now - from) / LIGHTS_SPREAD_MS);
    // Slow out of the button, quickest across the page.
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    el.style.setProperty("--nc-r", `${Math.round(eased * (far + SOFT_EDGE))}px`);
    if (t < 1) frame = requestAnimationFrame(step);
    else full();
  };
  frame = requestAnimationFrame(step);
  // A page in the background gets no frames: the light is up when its time has passed all the same.
  const timer = window.setTimeout(full, LIGHTS_SPREAD_MS + 400);
  return {
    up,
    release: () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      letIn();
      delete button.dataset["pressed"];
      el.remove();
      arrived();
    },
  };
}
