/**
 * What the offline service worker keeps (offline practice, 31 Oct 2026). Dependency free: read by the build
 * (swPlugin.ts, through vite.config.ts) as well as by the app.
 */

/** The pages kept for opening with no signal; any other address offline gets the worker's offline page. */
export const OFFLINE_PAGES = ["/", "/practice", "/profile", "/tournaments"] as const;

/**
 * The Google-hosted fonts stylesheet the worker kept for the Retro games' Press Start 2P. Since speed fix F16 (Dec 2026)
 * that face is self-hosted with the game art's fonts (src/lib/arcade/gameArtFonts.css, public/fonts) and the root
 * route no longer asks Google for anything, so the worker keeps none (an empty value: its Google step does nothing).
 */
export const GOOGLE_FONTS_CSS = "";

/** Public files that are media: the same file under the same name from build to build (one shared cache). */
export const MEDIA_DIRS = ["sounds", "tiles", "wordfall", "identity"] as const;

/**
 * Media folders kept only once used, never fetched on install (S5 step 2, 28 Nov 2026): the identity art's Blender
 * renders (public/identity/, several MB across every avatar, finish and gem). A phone keeps the ones it has shown.
 */
export const LAZY_MEDIA_DIRS = ["identity"] as const;

/**
 * Folders inside a lazy one that are fetched on install all the same: Captain Joulz's two renders (public/identity/captain/,
 * about 32 KB), which the offline screen, the empty states and the not-found and error screens draw. They moved into
 * public/identity/ with the other renders (29 Nov 2026, identity art PR C); lazy with the rest, a phone that had never shown
 * one had no picture on the offline screen, the one place that must work with no signal.
 */
export const EAGER_MEDIA_DIRS = ["identity/captain"] as const;

/** Whether `path` is kept only once used: in a lazy folder and not in an eager one. */
export function isLazyMedia(path: string): boolean {
  const inDir = (dir: string) => path.startsWith(`/${dir}/`);
  return LAZY_MEDIA_DIRS.some(inDir) && !EAGER_MEDIA_DIRS.some(inDir);
}

/**
 * Whether the worker downloads `path` on install (an app file or media not lazy, and a public file it keeps), by its
 * pathname: what a screen may show on a phone's first offline visit.
 */
export function keptOnInstall(path: string): boolean {
  const name = path.split("?")[0]!;
  return keepPublicFile(name) && !isLazyMedia(name);
}

/** Public files never kept: the link preview image and licence texts are not used by the app itself. */
export function keepPublicFile(path: string): boolean {
  if (path === "/og-image.png" || path === "/robots.txt") return false;
  // The iPhone launch screens (APP_SPLASHES): iOS reads them when the app is added to the home screen.
  if (path.startsWith("/splash/")) return false;
  // The game pages' posters (stage 10 PR 10.9, 5 Dec 2026; 1.8 MB): never in the download. With no signal a game's
  // page shows its tile's picture (kept with the tiles) in the poster's place (PosterArt).
  if (path.startsWith("/posters/")) return false;
  // The larger tiles (25 Dec 2026): for a sharp screen with a signal; the 208 px ones in /tiles/ are kept (sw.template.js largeTile).
  if (path.startsWith("/tiles-416/")) return false;
  // The computer's framed game screen (24 Dec 2026; lib/deskFrame/): its frames and world pictures are fetched for the game being
  // played, on a computer only, never downloaded ahead.
  if (path.startsWith("/desk-frame/")) return false;
  if (/\.txt$/.test(path) && !path.startsWith("/wordfall/")) return false;
  return true;
}
