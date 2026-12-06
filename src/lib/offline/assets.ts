/**
 * What the offline service worker keeps (offline practice, 31 Oct 2026). Dependency free: read by the build
 * (swPlugin.ts, through vite.config.ts) as well as by the app.
 */

/** The pages kept for opening with no signal; any other address offline gets the worker's offline page. */
export const OFFLINE_PAGES = ["/", "/practice", "/profile", "/tournaments"] as const;

/**
 * The Google-hosted fonts the root route asks for (kept by the worker on a best-effort basis): Press Start 2P only,
 * for the Retro games' art. Every other screen is Archivo, self-hosted (design foundation F3, 6 Nov 2026: other
 * faces no longer loaded).
 */
export const GOOGLE_FONTS_CSS = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";

/** Public files that are media: the same file under the same name from build to build (one shared cache). */
export const MEDIA_DIRS = ["sounds", "tiles", "wordfall", "identity"] as const;

/**
 * Media folders kept only once used, never fetched on install (S5 step 2, 28 Nov 2026): the identity art's Blender
 * renders (public/identity/, several MB across every avatar, finish and gem). A phone keeps the ones it has shown.
 */
export const LAZY_MEDIA_DIRS = ["identity"] as const;

/** Public files never kept: the link preview image and licence texts are not used by the app itself. */
export function keepPublicFile(path: string): boolean {
  if (path === "/og-image.png" || path === "/robots.txt") return false;
  // The iPhone launch screens (APP_SPLASHES): iOS reads them when the app is added to the home screen.
  if (path.startsWith("/splash/")) return false;
  // The game pages' posters (stage 10 PR 10.9, 5 Dec 2026; 1.8 MB): never in the download. With no signal a game's
  // page shows its tile's picture (kept with the tiles) in the poster's place (PosterArt).
  if (path.startsWith("/posters/")) return false;
  if (/\.txt$/.test(path) && !path.startsWith("/wordfall/")) return false;
  return true;
}
