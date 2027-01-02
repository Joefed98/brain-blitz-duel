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

/**
 * Public folders that are media: the same file under the same name from build to build, so one shared cache holds each
 * once and a new build fetches only what changed. Every folder of game and screen art is here (24 Dec 2026; before that
 * the newer art was kept with each build's code, a whole copy per build). A new art folder goes here too
 * (offline-art-check lists any public folder that isn't).
 */
export const MEDIA_DIRS = [
  "sounds",
  "tiles",
  "wordfall",
  "identity",
  "3d",
  "action",
  "art",
  "attention",
  "captain",
  "cards-board",
  "cosmetics",
  "guides",
  "home",
  "intro",
  "logic-art",
  "looks",
  "nav",
  "number",
  "onematch",
  "orbit",
  "outpost",
  "pattern-art",
  "profile-art",
  "pull",
  "retro",
  "rooms",
  "settings-art",
  "shop",
  "shop-art",
  "speed-art",
  "sports",
  "strategy",
  "tightfit",
  "tournaments-art",
  "welcome",
  "word-art",
] as const;

/**
 * Media folders kept only once used, never fetched on install (S5 step 2, 28 Nov 2026): the identity art's Blender
 * renders (public/identity/, several MB across every avatar, finish and gem). A phone keeps the ones it has shown.
 * 24 Dec 2026, the same way: the 3D models (8.7 MB; a 3D game not opened yet plays offline on its own 2D drawing, as it
 * does on any phone without 3D), the pictures of the shop and tournaments, which need a connection, the Captain
 * of a room's last moment (1.1 MB), and Letterfall's words (the Games list fetches them when that game can be played; it is retired).
 * 25 Dec 2026: the first-time welcome's pictures, which only a brand new phone ever shows.
 * 2 Jan 2027: the intro guides (public/guides/, about 10 KB a game), fetched as a game's intro opens; with no signal a game
 * not met yet shows the intro's own text and demo.
 */
export const LAZY_MEDIA_DIRS = ["identity", "wordfall", "3d", "shop", "tournaments-art", "captain", "welcome", "guides"] as const;

/**
 * Folders inside a lazy one that are fetched on install all the same: Captain Joulz's two renders (public/identity/captain/,
 * about 32 KB), which the offline screen, the empty states and the not-found and error screens draw. They moved into
 * public/identity/ with the other renders (29 Nov 2026, identity art PR C); lazy with the rest, a phone that had never shown
 * one had no picture on the offline screen, the one place that must work with no signal.
 * And the running Captain (public/identity/captain-rig/, 38 KB), whom Roofbound's 2D drawing runs (24 Dec 2026).
 */
export const EAGER_MEDIA_DIRS = ["identity/captain", "identity/captain-rig"] as const;

/**
 * What players buy or win and wear (card arts, frames, name colours, reactions, celebrations, finishes, tile styles,
 * accessories, Apex's paints and the balls for Crazy Golf and Top Bins): kept once shown. The rest of public/cosmetics/ is
 * the games' own 2D art (Crazy Golf's course, Apex's city), which an offline game needs, so it stays in the download.
 */
const WORN_ART = /^\/cosmetics\/redrawn\/(?:(?:card|frame|nc|emote|cel|fin|se|acc|tile)\d*[.-]|racing\.paint-|game-skin\.)/;

/**
 * Game music kept once played, as most games' music already is (lazyMediaPaths, swPlugin.ts): the ten tracks of 27 Dec 2026
 * are 8.4 MB, more than the offline budget has left. A game not opened yet plays offline without its music.
 * Ringer's (alleyroll, 2 Jan 2027): the game is retired, so nobody can open it; the track stays for its stored rounds.
 */
const PLAYED_MUSIC = /^\/sounds\/music_(?:storm|chargebank|touchdown|outpost|downhill|slipstream|swerve|vertigo|puckrush|goldrush|alleyroll)\.mp3$/;

/**
 * The twelve games that arrived practice only on 27 Dec 2026 (Joe; One Match is dealt since 1 Jan 2027): none of their pictures, music or sounds is downloaded ahead; all of a
 * game's are kept the first time it is opened (the worker's KEEP_GAME, sw.template.js). One not opened yet plays offline on
 * its drawn shapes. All-Rounder, practice only too, joined them on 2 Jan 2027. Its small tile stays in the download, so the Games list has no gap. New files need no line here: a game's
 * pictures live in a folder named by its id, its sounds and music in `<id>.…` and `music_<id>`.
 */
export const KEPT_ONCE_OPENED = [
  "blowfirst", "stampede", "fragile", "bringdown", "onebolt", "hitme",
  "onematch", "tightfit", "pastlives", "sender", "swallow", "flail",
  "allrounder",
] as const;
const OPENED = KEPT_ONCE_OPENED.join("|");
const OPENED_GAME = new RegExp(`^/(?:(?:[\\w-]+/)?(${OPENED})/|sounds/(?:music_)?(${OPENED})[._])`);

/** The game above whose own file `path` is, or null. */
export function openedGameOf(path: string): string | null {
  const own = OPENED_GAME.exec(path);
  return own ? (own[1] ?? own[2] ?? null) : null;
}

/** Whether `path` is kept only once used: in a lazy folder and not in an eager one, worn art, a track or a game's file above. */
export function isLazyMedia(path: string): boolean {
  const inDir = (dir: string) => path.startsWith(`/${dir}/`);
  return WORN_ART.test(path) || PLAYED_MUSIC.test(path) || openedGameOf(path) !== null || (LAZY_MEDIA_DIRS.some(inDir) && !EAGER_MEDIA_DIRS.some(inDir));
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
  // The home-screen icons only the phone's own system draws, when the app is added (25 Dec 2026); no screen of ours does.
  if (/^\/app-icon-\w+-(?:180|maskable-512)\.png$/.test(path)) return false;
  // The game pages' posters (stage 10 PR 10.9, 5 Dec 2026; 1.8 MB): never in the download. With no signal a game's
  // page shows its tile's picture (kept with the tiles) in the poster's place (PosterArt).
  if (path.startsWith("/posters/")) return false;
  // The larger tiles (25 Dec 2026): for a sharp screen with a signal; the 208 px ones in /tiles/ are kept (sw.template.js largeTile).
  if (path.startsWith("/tiles-416/")) return false;
  // The computer's framed game screen (24 Dec 2026; lib/deskFrame/): its frames and world pictures are fetched for the game being
  // played, on a computer only, never downloaded ahead.
  if (path.startsWith("/desk-frame/")) return false;
  // Earlier intro pictures no screen asks for any more (2 Jan 2027): Coral Pop's and Rainbow Bridge's before today's.
  if (/^\/intro\/(?:bubble-v15|inkbridge-v(?:18|20))\.webp$/.test(path)) return false;
  if (/\.txt$/.test(path) && !path.startsWith("/wordfall/")) return false;
  return true;
}
