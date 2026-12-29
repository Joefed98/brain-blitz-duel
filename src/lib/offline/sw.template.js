/* Joulz's service worker (offline practice, 31 Oct 2026). Written by hand; the build (swPlugin.ts) fills in
 * CONFIG with this build's id, its app files, its media files and the pages to keep, and writes the result
 * to /sw.js. It never runs in the dev server.
 *
 *  - App files (JS, CSS, the kept pages, icons, fonts) live in one cache per build, "joulz-app-<build>".
 *    A new build's worker installs beside the old one and waits; the page tells it to take over only when
 *    no run is on screen (serviceWorker.ts), so a run in progress is never interrupted. The newest two
 *    builds' caches are kept, so a page still on the previous build can load its own lazy chunks.
 *  - Media (sounds and music, every folder of game art, tile images, 3D models, the word list) is the same file under
 *    the same name from build to build, so it lives in one shared cache, "joulz-media-v1": a new build only downloads what changed. A
 *    file is "changed" when it is missing or its kept bytes' SHA-256 differs from CONFIG.mediaHash (3 Nov
 *    2026: before that a redrawn tile or a replaced recording kept its old copy for good, since requests
 *    ignore the ?v= hash and install fetched only missing paths).
 *    The sounds once hosted by Lovable (CONFIG.lazyMedia, 7 Nov 2026) are not fetched on install: each is
 *    kept in the media cache once played (the fetch handler), across builds, and dropped when its bytes change.
 *    So are the 3D models, the shop's and tournaments' pictures, what players wear and the sounds only rooms and online-only
 *    games play (24 Dec 2026, assets.ts): kept once a game or screen has used them.
 *    The twelve games of 27 Dec 2026 (CONFIG.gameMedia) too, a whole game at a time: the page says one was opened
 *    (KEEP_GAME, serviceWorker.ts keepOpenedGame) and every file of it is kept, the ones its first round never showed too.
 *  - Kept files are looked up by their plain path, one exact match (24 Dec 2026). The app asks for art as
 *    "picture.webp?v=<the first letters of its hash>"; the kept copy answers when that is this build's file, and with no
 *    signal whatever the page asked. (An `ignoreSearch` match read every key of every cache: about half a second a file.)
 *  - A phone with no room left (24 Dec 2026): a download that runs out of room is undone, not left half stored, the last
 *    whole one stays, and it is not tried again for a day (FULL_RETRY_MS) or until the next build.
 *  - What install downloads (8 Nov 2026, the performance audit's item 2). A worker registered as
 *    "/sw.js?fill=later" (a device that hasn't finished a practice round, or is on Save-Data, a metered or
 *    2G-class connection, Battery saver, or a room: serviceWorker.ts) downloads nothing on install; nor does any
 *    install on Save-Data, a metered or 2G-class connection, or while a room, daily or challenge is open. Either
 *    way it only drops kept media whose bytes changed. The page asks for the download later with a FILL message,
 *    once offline practice may download (packs.ts offlineDownloadAllowed).
 *  - A download takes only what changed (fill()): a file this build lists under the same hash as the last
 *    download (CONFIG.appHash, CONFIG.mediaHash, against MANIFEST_KEY's record) is copied from the cache that
 *    holds it, or kept where it is, not fetched; a content-hashed bundle file already kept by any build is
 *    copied. So a new build fetches its changed chunks and the kept pages. Kept media is hashed on the phone
 *    only when the record doesn't know its bytes (a device from before the record, a file kept once played).
 *  - Navigations go to the network first (a fresh page whenever there is signal), then to the kept page
 *    for that path, then to a small offline page that points to Practice (rooms, tournaments, the daily
 *    and challenges need a connection).
 *  - Server calls, and anything not a GET, are never touched.
 */
const CONFIG = __OFFLINE_CONFIG__;

const APP_CACHE = `joulz-app-${CONFIG.version}`;
const MEDIA_CACHE = "joulz-media-v1";
const FONT_CACHE = "joulz-fonts-v1";
const APP_PREFIX = "joulz-app-";
/** How long a navigation waits for the network before the kept page is used (a weak signal underground); with no kept
 * page it goes on waiting, since a slow answer is not "offline". */
const NAV_TIMEOUT_MS = 4000;
const MEDIA_PREFIXES = CONFIG.mediaDirs.map((dir) => `/${dir}/`);
/** How long after running out of room a build's download is tried again. */
const FULL_RETRY_MS = 24 * 60 * 60 * 1000;
/** The last download's record (in the media cache): what each kept file's bytes are, and where the app files are. */
const MANIFEST_KEY = "/__joulz-manifest";
/** Screens a download never competes with (a live round's sends and its realtime socket). */
const ROOM_PATHS = ["/duel", "/daily", "/challenge"];
const SLOW_CONNECTIONS = ["slow-2g", "2g"];
/** How long a download waits for the Google-hosted font (best effort). */
const FONT_TIMEOUT_MS = 10000;
/** A bundle file named by its content (Vite's "[name]-[hash].ext"): the same name is the same bytes. */
const IMMUTABLE = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.[A-Za-z0-9]+$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // Every app file and kept page must be stored, or this build isn't installed (the browser tries again later). With
      // no room for them it installs without the download, as a deferred one: the app still moves to the new build.
      if (!(await fillDeferred()) && !ranOutOfRoom(await readManifest()) && (await fill(true)) !== NO_ROOM) return;
      // Nothing downloaded now; a kept copy whose bytes changed is dropped, so its next use fetches the new one.
      await dropStaleMedia();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // The newest two builds' app caches stay (a page still on the previous build loads its own chunks).
      const keep = await rememberBuild();
      // …and the last downloaded build's, so a build that deferred its download still opens offline on it.
      const filled = (await readManifest()).filled;
      if (filled && typeof filled.appCache === "string") keep.push(filled.appCache);
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith(APP_PREFIX) && !keep.includes(n)).map((n) => caches.delete(n)));
      // Media this build no longer lists (a removed sound) is dropped; a played lazy file is kept.
      const media = await caches.open(MEDIA_CACHE);
      const listed = new Set([...CONFIG.media, ...(CONFIG.lazyMedia || []), BUILD_KEY, MANIFEST_KEY]);
      await Promise.all(
        (await media.keys()).filter((r) => !listed.has(new URL(r.url).pathname)).map((r) => media.delete(r)),
      );
      // Speed fix F11 (Dec 2026): the page's own request starts while the worker is still waking, instead of after it.
      const preload = self.registration && self.registration.navigationPreload;
      if (preload) await preload.enable().catch(() => {});
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") void self.skipWaiting();
  if (data.type === "VERSION" && event.ports && event.ports[0]) event.ports[0].postMessage({ version: CONFIG.version });
  if (data.type === "KEEP_GAME") {
    const work = keepGame(data.game);
    if (typeof event.waitUntil === "function") event.waitUntil(work);
  }
  if (data.type === "FILL") {
    // The page's go-ahead for the download (serviceWorker.ts requestWorkerFill): this build's files, only what changed.
    const port = event.ports && event.ports[0];
    // Not while a newer build's worker installs or waits: this outgoing build's download would overwrite the new
    // one's record, and the running FILL holds the waiting worker's activation (serviceWorker.ts requestWorkerFill).
    const reg = self.registration;
    if (reg && (reg.installing || reg.waiting)) {
      if (port) port.postMessage({ type: "FILL_LATER" });
      return;
    }
    const work = fillOnce().then(
      (complete) => port && port.postMessage({ type: "FILLED", complete }),
      () => port && port.postMessage({ type: "FILLED", complete: false }),
    );
    if (typeof event.waitUntil === "function") event.waitUntil(work);
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/")) return;
    if (url.pathname === "/sw.js") return;
    if (url.pathname.startsWith(LARGE_TILES)) {
      event.respondWith(largeTile(request, url));
      return;
    }
    if (request.mode === "navigate") {
      event.respondWith(navigation(request, url, event.preloadResponse));
      return;
    }
    if (MEDIA_PREFIXES.some((p) => url.pathname.startsWith(p))) {
      event.respondWith(media(request, url));
      return;
    }
    event.respondWith(cacheFirst(request, APP_CACHE));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(cacheFirst(request, FONT_CACHE));
  }
});

async function navigation(request, url, preloaded) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  // The navigation preload's response when the browser made one (F11; the same request, started earlier), else the
  // network as before.
  const network = preloaded ? Promise.resolve(preloaded).then((early) => early || fetch(request)) : fetch(request);
  try {
    const response = await withTimeout(network, NAV_TIMEOUT_MS);
    if (response) return response;
  } catch {
    /* no signal, or a slow one: the kept page below */
  }
  const kept = CONFIG.pages.includes(path) ? await keptPage(path) : null;
  if (kept) return kept;
  try {
    // Nothing kept to show: a slow answer is still an answer, so wait for it (a failed one has already failed).
    const late = await network;
    if (late) return late;
  } catch {
    /* no signal */
  }
  return offlinePage(path);
}

/** The kept page for a path: this build's, else (its download still to come) the last downloaded build's, else any. */
async function keptPage(path) {
  const own = await (await caches.open(APP_CACHE)).match(path);
  if (own) return own;
  const filled = (await readManifest()).filled;
  if (filled && filled.appCache && (await caches.keys()).includes(filled.appCache)) {
    const last = await (await caches.open(filled.appCache)).match(path);
    if (last) return last;
  }
  return caches.match(path);
}

/** An app file: this build's kept copy, else the network; a copy kept by another build when it is the same bytes (a
 * file named by its content) or when there is no signal. */
async function cacheFirst(request, cacheName) {
  const url = new URL(request.url);
  const own = await (await caches.open(cacheName)).match(request);
  if (own) return own;
  if (IMMUTABLE.test(url.pathname)) {
    const same = await caches.match(request);
    if (same) return same;
  }
  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    const kept = (await caches.match(request)) || (url.origin === self.location.origin && (await caches.match(url.pathname)));
    if (kept) return kept;
    throw error;
  }
  // Same-origin app files are kept by path: one with a query string is served but not kept (the cache stays bounded).
  const keep = cacheName !== APP_CACHE || url.search === "";
  if (keep && response && (response.ok || response.type === "opaque")) {
    const copy = response.clone();
    void caches.open(cacheName).then((cache) => cache.put(request, copy)).catch(() => {});
  }
  return response;
}

/**
 * Media, kept by its plain path. The page's ?v= is the start of the file's hash: when it is this build's (or the page
 * names none) the kept copy answers; when it isn't (a page of another build) the network does, and the kept copy only
 * with no signal or a file the server no longer has.
 */
async function media(request, url) {
  const path = url.pathname;
  const cache = await caches.open(MEDIA_CACHE);
  const kept = await cache.match(path);
  const asked = url.searchParams.get("v");
  const hash = (CONFIG.mediaHash || {})[path];
  if (kept && (!asked || !hash || hash.startsWith(asked))) return kept;
  let response = null;
  let failure = null;
  try {
    response = await fetch(request);
  } catch (error) {
    failure = error;
  }
  if (!response || !response.ok) {
    // caches.match: a build from before 24 Dec 2026 kept its art with its app files.
    const any = kept || (await caches.match(path));
    if (any) return any;
    if (failure) throw failure;
    return response;
  }
  if (!kept) {
    const copy = response.clone();
    void cache.put(path, copy).catch(() => {});
  }
  return response;
}

/** A game opened with a signal: each of its files not kept yet (CONFIG.gameMedia: the games no download fetches ahead). */
async function keepGame(game) {
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const missing = [];
    for (const path of (CONFIG.gameMedia || {})[game] || []) if (!(await cache.match(path))) missing.push(path);
    if (missing.length > 0) await addAll(cache, missing, false);
  } catch {
    /* no room, or no store: each file is still kept as it is shown */
  }
}

/** Kept media whose bytes no longer match this build's hash (each kept copy hashed on the phone). */
async function staleMedia(cache, paths) {
  const stale = new Set();
  const hashes = CONFIG.mediaHash || {};
  for (const path of paths) {
    const want = hashes[path];
    if (!want) continue;
    try {
      const hit = await cache.match(path);
      if (!hit) {
        stale.add(path);
        continue;
      }
      const digest = await crypto.subtle.digest("SHA-256", await hit.arrayBuffer());
      const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      if (hex !== want) stale.add(path);
    } catch {
      stale.add(path);
    }
  }
  return stale;
}

/** What fill() gives when the phone ran out of room for the app's files. */
const NO_ROOM = "no-room";
const isNoRoom = (error) => !!error && (error.name === "QuotaExceededError" || /quota/i.test(String(error)));
/** Whether this build's download ran out of room in the last day. */
function ranOutOfRoom(manifest) {
  const full = manifest.full;
  return !!full && full.version === CONFIG.version && Date.now() - full.at < FULL_RETRY_MS;
}

/**
 * How the download asks the network for a file (speed fix F8, Dec 2026). It used `cache: "reload"` for everything,
 * so the code and sounds the page had just fetched came down a second time. A built file under /assets/ is named by
 * its content hash and never changes, so the browser's own copy is taken as it is; anything else is checked with the
 * server first ("no-cache": a 304 serves the browser's copy, a changed file comes down whole).
 */
function downloadCacheMode(path) {
  return path.startsWith("/assets/") ? "default" : "no-cache";
}

/**
 * Fetches and stores each path (8 at a time); the paths that failed, with `noRoom` when the phone ran out of room (the
 * rest is then not fetched: nothing more could be stored). Throws when `required` and any failed.
 */
async function addAll(cache, paths, required) {
  const queue = paths.slice();
  const failures = [];
  const failed = new Set();
  failed.noRoom = false;
  const worker = async () => {
    while (queue.length > 0) {
      const path = queue.shift();
      try {
        const response = await fetch(new Request(path, { cache: downloadCacheMode(path), credentials: "same-origin" }));
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        await cache.put(path, response);
      } catch (error) {
        failures.push(String(error));
        failed.add(path);
        if (isNoRoom(error)) {
          failed.noRoom = true;
          for (const left of queue.splice(0)) failed.add(left);
        }
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  if (required && failures.length > 0 && !failed.noRoom) throw new Error(`offline install: ${failures.slice(0, 3).join(", ")}`);
  return failed;
}

/** Whether this install downloads nothing now (the page sends FILL later): see the header. */
async function fillDeferred() {
  const search = String((self.location && self.location.search) || "");
  if (/(?:^|[?&])fill=later(?:&|$)/.test(search)) return true;
  try {
    const connection = self.navigator && self.navigator.connection;
    if (
      connection &&
      (connection.saveData === true || connection.metered === true || SLOW_CONNECTIONS.includes(String(connection.effectiveType || "")))
    )
      return true;
  } catch {
    /* no Network Information API: download */
  }
  try {
    if (self.clients && typeof self.clients.matchAll === "function") {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const inRoom = open.some((client) => {
        const path = new URL(client.url).pathname;
        return ROOM_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
      });
      if (inRoom) return true;
    }
  } catch {
    /* can't tell: download */
  }
  return false;
}

async function readManifest() {
  try {
    const hit = await (await caches.open(MEDIA_CACHE)).match(MANIFEST_KEY);
    const value = hit ? JSON.parse(await hit.text()) : null;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

/** Writes the record; false when it couldn't be (the next download hashes what it can't look up). */
async function writeManifest(manifest) {
  try {
    await (await caches.open(MEDIA_CACHE)).put(MANIFEST_KEY, new Response(JSON.stringify(manifest)));
    return true;
  } catch {
    return false;
  }
}

/**
 * Which kept media is out of date: a kept copy whose recorded bytes (the manifest) differ from this build's hash;
 * one the record doesn't know is hashed here (the only hashing on the phone).
 */
async function mediaState(media, manifest) {
  const hashes = CONFIG.mediaHash || {};
  const known = manifest.media && typeof manifest.media === "object" ? manifest.media : {};
  const have = new Set((await media.keys()).map((r) => new URL(r.url).pathname));
  const lazy = CONFIG.lazyMedia || [];
  const unknownKept = [...CONFIG.media, ...lazy].filter((p) => have.has(p) && hashes[p] && !(p in known));
  const staleUnknown = await staleMedia(media, unknownKept);
  const isStale = (p) => !!hashes[p] && (p in known ? known[p] !== hashes[p] : staleUnknown.has(p));
  return { hashes, known, have, lazy, isStale };
}

/** Drops every kept media copy whose bytes changed (no download) and records the rest. */
async function dropStaleMedia() {
  const manifest = await readManifest();
  const media = await caches.open(MEDIA_CACHE);
  const { hashes, have, lazy, isStale } = await mediaState(media, manifest);
  const record = {};
  for (const path of [...CONFIG.media, ...lazy]) {
    if (!have.has(path) || !hashes[path]) continue;
    if (isStale(path)) await media.delete(path);
    else record[path] = hashes[path];
  }
  await writeManifest({ ...manifest, media: record });
}

/** A copy of `path` from any app cache (a content-named bundle file is the same bytes in every build). */
async function matchAnyApp(path) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(APP_PREFIX)) continue;
    const hit = await (await caches.open(name)).match(path);
    if (hit) return hit;
  }
  return null;
}

/**
 * This build's download, only what changed: app files (required on install) and media, then the record. True
 * when everything was stored; NO_ROOM when the app's files didn't fit (what was stored of them is dropped again, and the
 * record still points at the last whole download).
 */
async function fill(required) {
  const manifest = await readManifest();
  try {
    return await download(required, manifest);
  } catch (error) {
    if (!isNoRoom(error)) throw error;
    const now = await readManifest();
    const whole = now.filled && now.filled.appCache === APP_CACHE;
    if (!whole) await caches.delete(APP_CACHE);
    await writeManifest({ ...now, full: { version: CONFIG.version, at: Date.now() } });
    return NO_ROOM;
  }
}

async function download(required, manifest) {
  const prev = manifest.filled && typeof manifest.filled === "object" ? manifest.filled : null;
  const appHash = CONFIG.appHash || {};
  const app = await caches.open(APP_CACHE);
  const names = await caches.keys();
  const prevApp = prev && prev.appCache && names.includes(prev.appCache) ? await caches.open(prev.appCache) : null;
  const prevHashes = (prev && prev.app) || {};
  const storedApp = {};
  const fetchApp = [];
  for (const path of CONFIG.app) {
    const hash = appHash[path];
    if (hash && prevHashes[path] === hash && prevApp) {
      if (prev.appCache === APP_CACHE && (await app.match(path))) {
        storedApp[path] = hash;
        continue;
      }
      const hit = await prevApp.match(path);
      if (hit) {
        await app.put(path, hit);
        storedApp[path] = hash;
        continue;
      }
    }
    if (IMMUTABLE.test(path)) {
      const hit = await matchAnyApp(path);
      if (hit) {
        await app.put(path, hit);
        if (hash) storedApp[path] = hash;
        continue;
      }
    }
    fetchApp.push(path);
  }
  // The kept pages name this build's files: always fetched. With an earlier build's whole download still here they wait
  // until every file they name has come, so what opens with no signal is always a whole build.
  const noRoom = () => Object.assign(new Error("offline download: quota"), { name: "QuotaExceededError" });
  const failedApp = await addAll(app, fetchApp, required);
  if (failedApp.noRoom) throw noRoom();
  const fillsGap = !prevApp || prev.appCache === APP_CACHE;
  const failedPages = failedApp.size === 0 || fillsGap ? await addAll(app, CONFIG.pages, required) : new Set(CONFIG.pages);
  if (failedPages.noRoom) throw noRoom();
  for (const path of fetchApp) if (!failedApp.has(path) && appHash[path]) storedApp[path] = appHash[path];

  // Without this build's pages the last whole download is still the one to open with no signal.
  const opens = failedPages.size === 0 || !prevApp;
  const filledWith = (complete) => (opens ? { version: CONFIG.version, appCache: APP_CACHE, app: storedApp, complete } : prev);
  // The app is here: said before the art, which may take the last of the phone's room.
  if (!(await writeManifest({ ...manifest, filled: filledWith(false) }))) throw noRoom();

  // Media is shared between builds: only what's missing or changed is fetched.
  const media = await caches.open(MEDIA_CACHE);
  const { hashes, known, have, lazy, isStale } = await mediaState(media, manifest);
  const fetchMedia = [];
  let noMediaRoom = false;
  for (const path of CONFIG.media) {
    if (have.has(path) && !isStale(path)) continue;
    // Art a build from before 24 Dec 2026 kept with its app files is moved here, not fetched again.
    const moved = prevApp && hashes[path] && prevHashes[path] === hashes[path] ? await prevApp.match(path) : null;
    if (!moved) {
      fetchMedia.push(path);
      continue;
    }
    try {
      await media.put(path, moved);
    } catch (error) {
      if (!isNoRoom(error)) throw error;
      noMediaRoom = true;
      fetchMedia.push(path);
    }
  }
  // Pictures, then sounds, then music: on a phone short of room the pictures are what a game needs most.
  const last = (path) => (path.startsWith("/sounds/music_") ? 2 : path.startsWith("/sounds/") ? 1 : 0);
  fetchMedia.sort((a, b) => last(a) - last(b));
  const failedMedia = noMediaRoom ? new Set(fetchMedia) : await addAll(media, fetchMedia, false);
  if (failedMedia.noRoom) noMediaRoom = true;
  // Media kept only once played (CONFIG.lazyMedia) is never fetched here; a kept copy whose bytes changed is
  // dropped, so the next play fetches the new one.
  const record = {};
  for (const path of CONFIG.media) {
    if (!hashes[path]) continue;
    if (failedMedia.has(path)) {
      // Still the old bytes where they were known; otherwise unknown (hashed next time).
      if (have.has(path) && path in known) record[path] = known[path];
      continue;
    }
    record[path] = hashes[path];
  }
  for (const path of lazy) {
    if (!have.has(path) || !hashes[path]) continue;
    if (isStale(path)) await media.delete(path);
    else record[path] = hashes[path];
  }
  // Best effort and bounded: a font host that doesn't answer never holds the download's record back.
  await withTimeout(cacheGoogleFonts(), FONT_TIMEOUT_MS).catch(() => {});
  const complete = failedApp.size === 0 && failedPages.size === 0 && failedMedia.size === 0;
  const full = noMediaRoom ? { full: { version: CONFIG.version, at: Date.now() } } : {};
  const stored = fetchMedia.filter((p) => !failedMedia.has(p));
  // Full to the brim: the last few sounds make way for the record (it is what stops the same download being tried again).
  while (!(await writeManifest({ media: record, filled: filledWith(complete), ...full })) && stored.length > 0) {
    for (const path of stored.splice(-10)) {
      await media.delete(path);
      delete record[path];
    }
  }
  return complete;
}

let filling = null;
/** One download at a time; nothing to do when this build's download already completed. */
function fillOnce() {
  if (!filling) {
    filling = (async () => {
      const manifest = await readManifest();
      const done = manifest.filled && manifest.filled.version === CONFIG.version && manifest.filled.complete === true;
      if (done) return true;
      return ranOutOfRoom(manifest) ? false : (await fill(false)) === true;
    })().finally(() => {
      filling = null;
    });
  }
  return filling;
}

/** The Google-hosted font families the page asks for (best effort; the self-hosted fonts are app files). */
async function cacheGoogleFonts() {
  if (!CONFIG.googleFonts) return;
  try {
    const cache = await caches.open(FONT_CACHE);
    const css = await fetch(CONFIG.googleFonts, { mode: "cors" });
    if (!css.ok) return;
    const text = await css.clone().text();
    await cache.put(CONFIG.googleFonts, css);
    const files = Array.from(text.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g), (m) => m[1]);
    await Promise.all(
      files.map(async (file) => {
        const response = await fetch(file, { mode: "cors" });
        if (response.ok) await cache.put(file, response);
      }),
    );
  } catch {
    /* the fonts fall back to the system's; nothing else depends on them */
  }
}

const BUILD_KEY = "/__joulz-builds";
/** Adds this build to the list of activated builds (oldest first) and returns the last two. */
async function rememberBuild() {
  let builds = [];
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const hit = await cache.match(BUILD_KEY);
    builds = hit ? JSON.parse(await hit.text()) : [];
    if (!Array.isArray(builds)) builds = [];
    builds = builds.filter((n) => n !== APP_CACHE).concat(APP_CACHE).slice(-2);
    await cache.put(BUILD_KEY, new Response(JSON.stringify(builds)));
  } catch {
    builds = [APP_CACHE];
  }
  return builds;
}

/** The larger tiles (25 Dec 2026): never kept; the kept 208 px tile stands in with no signal or a slow one. */
const LARGE_TILES = "/tiles-416/";
const LARGE_TILE_TIMEOUT_MS = 2500;
/** A larger tile from the network, else the kept 208 px one (the page draws either at the same size). */
async function largeTile(request, url) {
  const network = fetch(request);
  try {
    const response = await withTimeout(network, LARGE_TILE_TIMEOUT_MS);
    if (response && response.ok) return response;
  } catch {
    /* no signal, or a slow one: the kept tile below */
  }
  const kept = await caches.match(url.pathname.replace(LARGE_TILES, "/tiles/"), { ignoreSearch: true });
  return kept || network;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function offlinePage(path) {
  // Practice itself with no kept page (a phone that has not finished a practice round yet): a button to Practice would
  // open this same page again (journeys B17), so it says what to do and offers to try again instead.
  const onPractice = path === "/practice";
  const lines = onPractice
    ? "<h1>You’re offline</h1><p>Practice games are saved on this phone after you have played one with a signal. Connect, and this page comes back by itself.</p><a href=\"/practice\" data-offline-retry>Try again</a>"
    : "<h1>You’re offline</h1><p>Rooms, tournaments, the daily and challenges need a connection. Practice still works.</p><a href=\"/practice\" data-offline-practice>Go to Practice</a>";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0B0B0F"><title>Joulz – offline</title><style>
@font-face{font-family:Archivo;src:url("/fonts/archivo-var-latin.woff2") format("woff2");font-weight:100 900;font-display:swap}
html,body{margin:0;height:100%;background:#07070A;color:#F5F5F7;font-family:Archivo,system-ui,-apple-system,sans-serif}
main{box-sizing:border-box;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:calc(env(safe-area-inset-top) + 24px) 24px calc(env(safe-area-inset-bottom) + 24px);text-align:center}
h1{margin:0;font-size:26px;font-weight:800}p{margin:0;max-width:300px;font-size:15px;line-height:1.4;color:#BDBDCC}
a{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 28px;border-radius:14px;background:linear-gradient(180deg,#F7D77E,#E2B23F);color:#151006;font-weight:800;font-size:16px;text-decoration:none}
</style></head><body><main data-offline-page>${lines}</main><script>(function(){function back(){fetch("/sw.js",{method:"HEAD",cache:"no-store"}).then(function(r){if(r.ok)location.reload()}).catch(function(){})}addEventListener("online",back);setInterval(function(){if(navigator.onLine!==false&&document.visibilityState==="visible")back()},5000)})()</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
