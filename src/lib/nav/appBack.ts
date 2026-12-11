/**
 * The app's own Back (journeys fixes, Dec 2026, B7). A page opened from a link has nothing of the app behind it, and the
 * browser's history may hold the page the link was tapped on (or a blank tab); history.back() there leaves the app.
 * The router marks each entry with its place in this app's own history (index 0 = the first page the app showed), so
 * `canGoBack()` says whether an app page is behind this one. If there is, Back goes there; if not, to `fallback`
 * (replacing this page, so the Back after that is the browser's own).
 */
type RouterLike = {
  history?: { back?: () => void; canGoBack?: () => boolean };
  navigate: (options: never) => unknown;
};

/** True when a page of this app is behind the one on screen. */
export function hasAppHistory(router: RouterLike): boolean {
  const history = router.history;
  if (history && typeof history.canGoBack === "function") return history.canGoBack();
  // A history without the router's own marks (a test's stand-in): the browser's own count, as before.
  return typeof window !== "undefined" && window.history.length > 1;
}

/** Back to the page before in the app, else to `fallback` (default Home). */
export function backOrHome(router: RouterLike, fallback: string = "/"): void {
  if (hasAppHistory(router) && router.history?.back) router.history.back();
  else void router.navigate({ to: fallback, replace: true } as never);
}
