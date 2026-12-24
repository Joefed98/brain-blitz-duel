/**
 * How a page arrives (the page motion kit, 24 Dec 2026; presentation only). The root route installs it once.
 *
 * It listens to the app's history, works out the move (moves.ts) and, when the next page's content column is put in the
 * document, names the move on it (`data-motion`, motion.css) before that frame is painted. So no screen is edited, only the
 * arriving column moves (the tab bar and the background stay still), nothing waits for it, and a tap lands from the first
 * frame. The page before still leaves in one frame: holding it on screen needs a view transition, which takes no taps.
 *
 * A game screen's column is never touched, and neither is a change the game tile's flight is drawing (html[data-vt]).
 */
import { motionOn } from "./motionOn";
import { pageMove, placeOf, type PageMove } from "./moves";

interface AppHistory {
  location: { pathname: string; search: string; state: unknown };
  subscribe: (fn: () => void) => () => void;
}

/** A page that takes longer than this to arrive simply appears. */
const WAIT_MS = 8000;
/** After a page has arrived: a loading screen replaced within this carries its move on to what replaces it. */
const CARRY_MS = 250;
const COLUMN = "[data-shell-column]";
const column = () => document.querySelector<HTMLElement>(COLUMN);
/** What makes one column a different page: Games and a game's page share the element. */
const marks = (el: HTMLElement | null) => `${el?.dataset["shellColumn"]}|${el?.dataset["appPage"]}`;

/** Names the move on the column; `since` ms of it have been seen already, on the loading screen it replaces. */
function play(el: HTMLElement, move: PageMove, since: number): void {
  if (el.dataset["motion"] === move) {
    // The same move again on the same element: taken off and read back, so it starts again.
    delete el.dataset["motion"];
    void el.offsetWidth;
  }
  el.style.animationDelay = since > 0 ? `-${Math.round(since)}ms` : "";
  el.dataset["motion"] = move;
  // Over: marked done rather than taken off, so the page's own older fade ([data-page-enter]) does not start after it.
  const over = (e: AnimationEvent) => {
    if (e.target !== el || !e.animationName.startsWith("motion-")) return;
    el.removeEventListener("animationend", over);
    el.dataset["motion"] = "done";
    el.style.animationDelay = "";
  };
  el.addEventListener("animationend", over);
}

export function installPageMotion(history: AppHistory): () => void {
  let here = placeOf(history.location);
  let disarm: () => void = () => undefined;

  const arm = (move: PageMove) => {
    disarm();
    let shown = column();
    let was = marks(shown);
    let began = 0;
    const watcher = new MutationObserver(() => {
      const now = column();
      if (!now || (now === shown && marks(now) === was)) return;
      if (
        now.dataset["shellColumn"] !== "page" ||
        document.documentElement.hasAttribute("data-vt")
      ) {
        disarm();
        return;
      }
      shown = now;
      was = marks(now);
      const at = performance.now();
      if (began === 0) {
        began = at;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => disarm(), CARRY_MS);
      }
      play(now, move, at - began);
    });
    watcher.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-app-page", "data-shell-column"],
    });
    let timer = window.setTimeout(() => disarm(), WAIT_MS);
    disarm = () => {
      watcher.disconnect();
      window.clearTimeout(timer);
      disarm = () => undefined;
    };
  };

  const stop = history.subscribe(() => {
    const next = placeOf(history.location);
    const move = pageMove(here, next);
    here = next;
    if (!move) return;
    if (motionOn()) arm(move);
    else disarm();
  });
  return () => {
    stop();
    disarm();
  };
}
