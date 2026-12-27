/**
 * How a page arrives and the one before it leaves (the page motion kit, 24 Dec 2026; whole-page moves 26 Dec 2026;
 * presentation only). The root route installs it once.
 *
 * It listens to the app's history, works out the move (moves.ts, by the table in routeMoves.ts) and, when the next page's
 * content column is put in the document, names the move on it before that frame is painted. No screen is edited.
 *
 * The page before is gone from React by then. Its own nodes are put back for the length of the move, in a layer that takes
 * no taps, is hidden from screen readers and is thrown away at the end (motion.css, `[data-motion-ghost]`). A view
 * transition would do this for us, but it takes no taps while it runs.
 *
 * Nothing waits for a move: a page change starts when it always did, and a finger that comes down during a move ends it at
 * once, so the tap lands on the page where it is drawn.
 *
 * Where a whole-page move is not right (the rail's wide layouts, a round just left, a phone the app has found slow) the
 * arriving page makes the small move of 24 Dec instead. A game screen's column is never touched, and neither is a change the game tile's flight is drawing
 * (html[data-vt]).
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
/** A move is over by now, whatever the browser reported. */
const OVER_MS = 400;
const COLUMN = "[data-shell-column]";
const GHOST = "data-motion-ghost";
const column = () =>
  [...document.querySelectorAll<HTMLElement>(COLUMN)].find((el) => !el.closest(`[${GHOST}]`)) ??
  null;
/** What makes one column a different page: Games and a game's page share the element. */
const marks = (el: HTMLElement | null) => `${el?.dataset["shellColumn"]}|${el?.dataset["appPage"]}`;
const flying = () => document.documentElement.hasAttribute("data-vt");
/** The small move that stands in for a whole-page one. */
const SMALL: Record<PageMove, string> = {
  right: "fade",
  left: "fade",
  forward: "forward",
  back: "back",
  up: "forward",
  down: "back",
};

/** A computer and a sideways tablet draw the rail beside the page: it stays put, so nothing crosses the whole screen. */
const railed = (el: HTMLElement) => el.closest("[data-layout='desktop'], [data-nav-rail]") !== null;

/** A phone too slow for the full effects (lib/fx/lowEnd.ts): drawing the page left again would hold back the new one. */
const slow = () => document.documentElement.hasAttribute("data-reduced-effects");

/** The top of the tree an element is in: once React has taken a page out, the page itself. */
function topOf(el: HTMLElement): HTMLElement {
  let top = el;
  while (top.parentElement) top = top.parentElement;
  return top;
}

/** The page's shell: the column's parent, which holds its background and the tab bar. */
const shellOf = (el: HTMLElement) => el.parentElement ?? el;

/** A part of the page left that is off the screen, and its size. */
interface Away {
  el: HTMLElement;
  size: string;
}
/** How far outside the screen a part must be to count as off it: the page may be scrolled a little more before it goes. */
const AWAY_PX = 400;
/**
 * The parts of a page that are off the screen. The page left is drawn once more, so these become empty boxes of their own
 * size: on a slow phone, drawing all of a long page again would hold back the new page's first frame.
 */
function partsAway(el: HTMLElement, depth = 0, list: Away[] = []): Away[] {
  for (const part of el.children) {
    if (!(part instanceof HTMLElement)) continue;
    const box = part.getBoundingClientRect();
    if (box.height === 0) continue;
    if (box.bottom < -AWAY_PX || box.top > window.innerHeight + AWAY_PX)
      list.push({ el: part, size: `${box.width}px ${box.height}px` });
    else if (depth < 5 && box.height > window.innerHeight) partsAway(part, depth + 1, list);
  }
  return list;
}

/** A copy of a page whose element the next page will use again (a game's page and Games), its canvases' pictures with it. */
function copyOf(page: HTMLElement, away: Away[]): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  if (away.length) {
    const all = [...page.querySelectorAll<HTMLElement>("*")];
    const twins = copy.querySelectorAll<HTMLElement>("*");
    for (const part of away) part.el = twins[all.indexOf(part.el)] ?? part.el;
  }
  const drawn = page.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    try {
      canvas.getContext("2d")?.drawImage(drawn[i]!, 0, 0);
    } catch {
      /* an empty canvas has no picture to copy */
    }
  });
  return copy;
}

/** The page just left, back on the screen where it was. */
function putGhost(page: HTMLElement, move: PageMove, away: Away[]): HTMLElement {
  const old = page.matches(COLUMN) ? page : page.querySelector<HTMLElement>(COLUMN);
  if (old) shellOf(old).setAttribute("data-motion-left", move);
  for (const { el, size } of away) {
    el.style.setProperty("contain-intrinsic-size", size);
    el.style.setProperty("content-visibility", "hidden");
  }
  const ghost = document.createElement("div");
  ghost.setAttribute(GHOST, move);
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  const mover = document.createElement("div");
  const scroller = document.createElement("div");
  mover.append(scroller);
  scroller.append(page);
  ghost.append(mover);
  document.body.append(ghost);
  return ghost;
}

export function installPageMotion(history: AppHistory): () => void {
  let here = placeOf(history.location);
  let disarm: () => void = () => undefined;
  let ghost: HTMLElement | null = null;
  let moving: HTMLElement | null = null;
  let overTimer = 0;

  /** Ends the move in hand, if there is one: the page is in place and the one before it is gone. */
  const end = () => {
    window.clearTimeout(overTimer);
    ghost?.remove();
    ghost = null;
    if (!moving) return;
    // Marked done rather than taken off, so the page's own older fade ([data-page-enter]) does not start after it.
    moving.dataset["motion"] = "done";
    moving.style.removeProperty("--motion-lag");
    shellOf(moving).removeAttribute("data-motion-page");
    moving = null;
  };

  /** Names the move on the column; `since` ms of it have been seen already, on the loading screen it replaces. */
  const play = (el: HTMLElement, move: PageMove, since: number) => {
    const name = ghost ? move : SMALL[move];
    if (el.dataset["motion"] === name) {
      // The same move again on the same element: taken off and read back, so it starts again.
      delete el.dataset["motion"];
      void el.offsetWidth;
    }
    moving = el;
    el.style.setProperty("--motion-lag", since > 0 ? `-${Math.round(since)}ms` : "0ms");
    if (ghost) shellOf(el).setAttribute("data-motion-page", move);
    el.dataset["motion"] = name;
    // The page is the entrance: the lists that came with it are simply there.
    for (const list of el.querySelectorAll("[data-moment-enter]"))
      list.setAttribute("data-motion-with", "");
    window.clearTimeout(overTimer);
    overTimer = window.setTimeout(end, OVER_MS - since);
  };

  const arm = (move: PageMove, same: boolean) => {
    disarm();
    end();
    let shown = column();
    let was = marks(shown);
    let began = 0;
    const whole =
      shown !== null &&
      shown.dataset["shellColumn"] === "page" &&
      !railed(shown) &&
      !slow() &&
      !flying();
    // Where the page is scrolled to as it goes: the next one may have put the screen back to its top already.
    let scrolled = window.scrollY;
    const onScroll = () => {
      if (began === 0 && column() === shown) scrolled = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const away = whole ? partsAway(shown!) : [];
    let copy = whole && same ? copyOf(shellOf(shown!), away) : null;
    const watcher = new MutationObserver((changes) => {
      if (ghost && changes.every((c) => c.target === document.body)) return;
      const now = column();
      if (!now) return;
      // A page opened inside its own route may keep the element: its first change of content is the page arriving.
      const inside =
        same &&
        began === 0 &&
        changes.some((c) => c.type === "childList" && now.contains(c.target));
      if (now === shown && marks(now) === was && !inside) return;
      if (now.dataset["shellColumn"] !== "page" || flying()) {
        disarm();
        end();
        return;
      }
      const left = shown;
      shown = now;
      was = marks(now);
      const at = performance.now();
      if (began === 0) {
        began = at;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => disarm(), CARRY_MS);
        const page = left && !left.isConnected ? topOf(left) : copy;
        if (whole && page && !railed(now)) ghost = putGhost(page, move, away);
        copy = null;
      }
      play(now, move, at - began);
      // Last, once everything is named: it has the browser lay the page left out.
      if (began === at && ghost && scrolled > 0)
        ghost.firstElementChild!.firstElementChild!.scrollTop = scrolled;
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
      window.removeEventListener("scroll", onScroll);
      disarm = () => undefined;
    };
  };

  // The phone drew its own way back (a swipe from the edge): the page is already there, so it does not move again.
  let drawn = false;
  const onPop = (event: PopStateEvent) => {
    drawn = event.hasUAVisualTransition === true;
  };
  const onDown = () => {
    if (moving) end();
  };
  const onOver = (event: AnimationEvent) => {
    const ours =
      event.target === moving || (ghost !== null && event.target === ghost.firstElementChild);
    if (ours && event.animationName.startsWith("motion-")) end();
  };
  window.addEventListener("popstate", onPop, true);
  document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
  document.addEventListener("animationend", onOver, true);

  const stop = history.subscribe(() => {
    const next = placeOf(history.location);
    const move = pageMove(here, next);
    const same = here.path === next.path;
    const own = here.moment || next.moment;
    const already = drawn;
    here = next;
    drawn = false;
    if (move && !already && motionOn()) arm(move, same);
    else if (move || own || already) disarm();
  });
  return () => {
    stop();
    disarm();
    end();
    window.removeEventListener("popstate", onPop, true);
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("animationend", onOver, true);
  };
}
