/**
 * The main tabs' code, fetched before it is asked for (speed pass, 24 Dec 2026). A tab's page is its own chunk, and the
 * tab bar's links are plain anchors that go through goToTab, so nothing fetched one until its first tap: that tap then
 * waited for the page's code, file after file. Now, on a main tab:
 *
 * - once the page has been quiet for TAB_PRELOAD_AFTER_MS, the other tabs' code is fetched, one tab at a time, each in an
 *   idle moment, so it never competes with the page on screen;
 * - a finger going down on a tab fetches that tab's code at once (a fast first tap, or a connection too light for the
 *   rest), ahead of the click.
 *
 * Code only: no page is drawn, no server call made. Nothing in the background with Battery saver, Save-Data or a
 * 2G-class connection (lightTopUpBlocked, as the offline packs), and nothing while a room or a round is on screen.
 */
import { TAB_PATHS, type TabPath } from "@/design/components/TabBar";
import { lightTopUpBlocked } from "@/lib/offline/packGrowth";

export const TAB_PRELOAD_AFTER_MS = 1500;

/** The tabs in the order they are fetched: Games is the largest and the likeliest next tap. */
const ORDER: readonly TabPath[] = ["/practice", "/", "/tournaments", "/profile", "/shop"];

interface TabRouter {
  routesByPath: Record<string, unknown>;
  loadRouteChunk: (route: never) => Promise<unknown> | undefined;
}

const asked = new Set<string>();

/** Fetches one tab's code (once; a failed fetch is tried again on the next ask). Never throws. */
export async function preloadTab(router: unknown, path: string): Promise<void> {
  const r = router as TabRouter;
  const route = r.routesByPath?.[path];
  if (!route || asked.has(path)) return;
  asked.add(path);
  try {
    await r.loadRouteChunk(route as never);
  } catch {
    asked.delete(path);
  }
}

const onTab = () => (Object.values(TAB_PATHS) as string[]).includes(window.location.pathname) && document.querySelector(".app-tabbar, .dk-rail-tab") !== null;

/** Runs `job` in the browser's next idle moment (or soon, where it has none to offer). */
function whenIdle(job: () => void): () => void {
  const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback && w.cancelIdleCallback) {
    const id = w.requestIdleCallback(job, { timeout: 4000 });
    return () => w.cancelIdleCallback!(id);
  }
  const id = window.setTimeout(job, 200);
  return () => window.clearTimeout(id);
}

/** Installed once by the app's root. Returns its clean-up. */
export function installTabPreload(router: unknown): () => void {
  let live = true;
  let cancel: () => void = () => {};
  const later = (ms: number) => {
    const timer = window.setTimeout(() => {
      cancel = whenIdle(() => void step());
    }, ms);
    cancel = () => window.clearTimeout(timer);
  };
  const step = async () => {
    if (!live) return;
    const next = ORDER.find((path) => !asked.has(path) && path !== window.location.pathname);
    if (!next) return;
    // A round, a room or a hidden app: look again later. The page on screen is never raced.
    if (!onTab() || document.visibilityState !== "visible" || lightTopUpBlocked()) return later(TAB_PRELOAD_AFTER_MS * 2);
    await preloadTab(router, next);
    if (live) later(100);
  };
  later(TAB_PRELOAD_AFTER_MS);
  const down = (event: Event) => {
    const tab = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[data-tab], a[data-rail-tab]");
    if (tab) void preloadTab(router, tab.pathname);
  };
  document.addEventListener("pointerdown", down, { capture: true, passive: true });
  return () => {
    live = false;
    cancel();
    document.removeEventListener("pointerdown", down, { capture: true });
  };
}
