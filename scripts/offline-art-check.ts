/**
 * offline-art-check (24 Dec 2026): the offline worker and the game art. The real worker's text runs against an in-memory
 * Cache Storage, as offline-delta-check does.
 *
 *  1. Art asked for with ?v= is answered by the kept copy, and with no signal whatever the page asked.
 *  2. Every public folder is either shared media or on the short list that is not, so no art is kept once per build.
 *  3. Heavy art that needs opening first (3D models) or a connection (the shop, what players wear, tournaments, room sounds) is not
 *     in the first download; the sounds and pictures practice plays are, the
 *     games' own 2D art among them.
 *  4. Art kept with an older build's app files is moved, not fetched again.
 *  5. A slow page is waited for when nothing is kept; the newest build's kept page opens with no signal.
 *  6. A phone with no room: nothing half stored, the last whole download stays, and it isn't tried again at once.
 *  7. Practice goes back to the list, and asks for the new version, when a game's code can't come.
 *  8. A model that didn't download doesn't turn 3D off.
 *  9. The twelve Practice only games of 27 Dec 2026: nothing of theirs but the small tile is in the download, and opening one
 *     keeps every file of it, and only of it.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

import { PUZZLE_TYPES, isRetired } from "../src/lib/duel/catalogue";
import { KEPT_ONCE_OPENED, LAZY_MEDIA_DIRS, MEDIA_DIRS, isLazyMedia, keepPublicFile, openedGameOf } from "../src/lib/offline/assets";
import { ONLINE_ONLY_TYPES } from "../src/lib/offline/offlineStatus";
import { offlineWorkerSource, onlineOnlySounds } from "../src/lib/offline/swPlugin";
import { isLoadFailure } from "../src/lib/three/gate";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
}
const sha = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
const ORIGIN = "https://joulz.test";
const keyOf = (r: string | Request) => {
  const url = new URL(typeof r === "string" ? r : r.url, ORIGIN);
  return url.pathname + url.search;
};

/** One phone: its caches (with a limit on how many files fit), and the server it talks to. */
function phone() {
  const stores = new Map<string, Map<string, string>>();
  const state = { room: Infinity, offline: false, slowMs: 0 };
  const server = new Map<string, string>();
  const fetched: string[] = [];
  const count = () => [...stores.values()].reduce((n, s) => n + s.size, 0);
  const cacheOf = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      match: async (r: string | Request) => (store.has(keyOf(r)) ? new Response(store.get(keyOf(r))) : undefined),
      put: async (r: string | Request, res: Response) => {
        const key = keyOf(r);
        const body = await res.text();
        if (!store.has(key) && count() >= state.room) throw new DOMException("Quota exceeded.", "QuotaExceededError");
        store.set(key, body);
      },
      keys: async () => [...store.keys()].map((k) => new Request(ORIGIN + k)),
      delete: async (r: string | Request) => store.delete(keyOf(r)),
    };
  };
  const caches = {
    open: async (name: string) => cacheOf(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (r: string | Request) => {
      for (const name of stores.keys()) {
        const hit = await cacheOf(name).match(r);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const fetcher = async (r: string | Request) => {
    if (state.offline) throw new TypeError("Failed to fetch");
    if (state.slowMs) await new Promise((done) => setTimeout(done, state.slowMs));
    const path = keyOf(r).split("?")[0]!;
    fetched.push(path);
    const body = server.get(path);
    return body === undefined ? new Response("", { status: 404 }) : new Response(body);
  };
  class SiteRequest extends Request {
    constructor(input: string | Request, init?: RequestInit) {
      super(typeof input === "string" ? new URL(input, ORIGIN).href : input, init);
    }
  }
  const boot = (version: string, opts: { search?: string; asApp?: string[]; navTimeout?: number } = {}) => {
    const handlers = new Map<string, (event: unknown) => void>();
    const paths = [...server.keys()].filter((p) => !PAGES.includes(p));
    let src = offlineWorkerSource({
      version,
      bundleFiles: paths.filter((p) => p.startsWith("/assets/")).map((p) => p.slice(1)),
      publicFiles: paths.filter((p) => !p.startsWith("/assets/")),
      mediaHashes: Object.fromEntries(paths.map((p) => [p, sha(server.get(p)!)])),
      appHashes: Object.fromEntries(paths.map((p) => [p, sha(server.get(p)!)])),
    });
    if (opts.navTimeout) src = src.replace(/const NAV_TIMEOUT_MS = \d+;/, `const NAV_TIMEOUT_MS = ${opts.navTimeout};`);
    const self = {
      addEventListener: (type: string, fn: (event: unknown) => void) => handlers.set(type, fn),
      location: { origin: ORIGIN, search: opts.search ?? "" },
      navigator: {},
      clients: { claim: async () => {}, matchAll: async () => [] },
      skipWaiting: async () => {},
    };
    new Function("self", "caches", "fetch", "Request", "Response", "crypto", "URL", src)(self, caches, fetcher, SiteRequest, Response, globalThis.crypto, URL);
    const run = async (type: string, extra: Record<string, unknown> = {}) => {
      let work: Promise<unknown> = Promise.resolve();
      handlers.get(type)!({ waitUntil: (p: Promise<unknown>) => (work = p), respondWith: (p: Promise<unknown>) => (work = p), ...extra });
      return work;
    };
    const get = async (path: string, mode = "no-cors") => {
      const res = (await run("fetch", { request: { method: "GET", url: ORIGIN + path, mode } })) as Response;
      const body = await res.text();
      await new Promise((done) => setTimeout(done, 2));
      return body;
    };
    const fill = () => new Promise<{ complete: boolean }>((resolve) => void run("message", { data: { type: "FILL" }, ports: [{ postMessage: resolve }] }));
    const keep = (game: string) => run("message", { data: { type: "KEEP_GAME", game }, ports: [] });
    const install = async () => {
      await run("install");
      await run("activate");
    };
    return { get, fill, install, keep };
  };
  return { stores, state, server, fetched, boot };
}
const PAGES = ["/", "/practice", "/profile", "/tournaments"];
function site(p: ReturnType<typeof phone>, build: string): void {
  p.server.clear();
  for (const page of PAGES) p.server.set(page, `${page} ${build}`);
  p.server.set("/assets/index-AbCdEf12.js", "code");
  p.server.set("/action/swerve/rock.webp", "rock");
  p.server.set("/strategy/tilt-disc.webp", "disc");
  p.server.set("/3d/flip/cave.glb", "cave");
}
const v = (body: string) => sha(body).slice(0, 10);

// 1. Art asked for with ?v=.
{
  const p = phone();
  site(p, "b1");
  const sw = p.boot("b1");
  await sw.install();
  p.fetched.length = 0;
  check((await sw.get(`/action/swerve/rock.webp?v=${v("rock")}`)) === "rock" && p.fetched.length === 0, "the kept picture answers a request with its ?v=, with nothing fetched");
  check((await sw.get("/action/swerve/rock.webp")) === "rock" && p.fetched.length === 0, "…and one without");
  check((await sw.get("/3d/flip/cave.glb?v=" + v("cave"))) === "cave" && p.fetched.length === 1, "a model comes from the network the first time its game is opened");
  p.fetched.length = 0;
  p.state.offline = true;
  check((await sw.get("/3d/flip/cave.glb?v=" + v("cave"))) === "cave", "…and is kept for offline play after that");
  check((await sw.get("/action/swerve/rock.webp?v=0000000000")) === "rock", "with no signal the kept picture answers whatever ?v= was asked");
  p.state.offline = false;
  p.server.set("/action/swerve/rock.webp", "new rock");
  check((await sw.get("/action/swerve/rock.webp?v=" + v("new rock"))) === "new rock", "a page of a newer build gets the newer picture while the old worker is still there");
  const names = [...p.stores.entries()].filter(([, s]) => [...s.keys()].some((k) => k.startsWith("/action/"))).map(([n]) => n);
  check(names.length === 1 && names[0] === "joulz-media-v1", `a picture is kept in one place (${names.join(", ")})`);
  check(![...p.stores.values()].some((s) => [...s.keys()].some((k) => k.includes("?"))), "nothing is kept under an address with a query");
}

// 2. Every public folder is accounted for.
{
  // Fonts are kept with the app's files; posters, launch screens and a computer's frames are never kept (assets.ts keepPublicFile).
  const notMedia = ["fonts", "posters", "splash", "desk-frame", "tiles-416"]; // Changed 26 Dec 2026 (the game tiles, #913): the larger tiles are never kept.
  check(notMedia.slice(1).every((d) => !keepPublicFile(`/${d}/x.webp`)), "the folders left out are the ones never kept");
  const known = new Set<string>([...MEDIA_DIRS, ...notMedia]);
  for (const d of readdirSync("public", { withFileTypes: true })) if (d.isDirectory()) check(known.has(d.name), `public/${d.name}: add it to MEDIA_DIRS (src/lib/offline/assets.ts), or its art is kept once per build`);
  check(LAZY_MEDIA_DIRS.every((d) => (MEDIA_DIRS as readonly string[]).includes(d)), "every folder kept only once used is a media folder");
}

// 3. What waits until it is used.
{
  check(!keepPublicFile("/app-icon-e-180.png") && !keepPublicFile("/app-icon-e-maskable-512.png") && keepPublicFile("/app-icon-e-512.png") && keepPublicFile("/app-icon-e-192.png"), "the icons only the phone's system draws are never kept; High Rise's flag and the notification's are");
  for (const path of ["/captain/final.webp", "/3d/homerun/homerun.glb", "/cosmetics/redrawn/card-art4.galaxy.webp", "/shop/a.webp", "/tournaments-art/a.webp"]) check(isLazyMedia(path), `${path}: kept only once used`);
  for (const path of ["/action/swerve/rock.webp", "/strategy/tilt-disc.webp", "/sports/swish/kit.webp", "/cosmetics/redrawn/mg.turf.webp", "/identity/captain-rig/run.webp", "/tiles/snake.webp", "/nav/home-1x.webp"]) check(!isLazyMedia(path), `${path}: in the offline download`);
  const online = onlineOnlySounds();
  for (const path of ["/sounds/lobby_loop.mp3", "/sounds/standings_loop.mp3", "/sounds/music_final_round.mp3"]) check(online.includes(path), `${path}: only rooms play it, so it waits`);
  for (const path of ["/sounds/music_reveal.mp3", "/sounds/intro_loop.mp3", "/sounds/music_menu.mp3", "/sounds/room.roundWon.mp3", "/sounds/music_beat.mp3"]) check(!online.includes(path), `${path}: practice plays it, so it is in the offline download`);
  for (const path of ["/sounds/slice.fuse.mp3", "/sounds/moment.shop.coinPack.mp3", "/sounds/moment.rated.placement.mp3"]) check(online.includes(path), `${path}: a retired game's, or a screen's that needs a signal, so it waits`);
  // A file named for a game that can be played offline is never held back.
  const offlineGames = new Set<string>(PUZZLE_TYPES.filter((t) => !ONLINE_ONLY_TYPES.has(t) && !isRetired(t)));
  const held = online.filter((u) => offlineGames.has(/^\/sounds\/([a-z0-9]+)[._]/.exec(u)?.[1] ?? ""));
  check(held.length === 0, `no offline game's own sound waits (${held.join(", ")})`);
}

// 9. The games kept a whole game at a time, once opened.
{
  const p = phone();
  site(p, "b1");
  const own = ["/action/stampede/sky.webp", "/action/stampede/sky-loss.webp", "/sounds/stampede.gate.mp3", "/sounds/music_stampede.mp3"];
  const other = ["/number/blowfirst/cut.webp", "/action/fragile/hall.webp"];
  for (const path of [...own, ...other, "/tiles/stampede.webp"]) p.server.set(path, path);
  const sw = p.boot("b1");
  await sw.install();
  check([...own, ...other].every((x) => isLazyMedia(x) && !p.fetched.includes(x)) && p.fetched.includes("/tiles/stampede.webp"), "none of the twelve games' pictures, music or sounds is downloaded ahead; the small tile is");
  p.fetched.length = 0;
  await sw.keep("stampede");
  check(own.every((x) => p.fetched.includes(x)) && p.fetched.length === own.length, "opening one keeps all of its files, and no other game's");
  p.fetched.length = 0;
  await sw.keep("stampede");
  await sw.keep("nosuchgame");
  check(p.fetched.length === 0, "…once");
  p.state.offline = true;
  check((await sw.get(`${own[1]}?v=${v(own[1]!)}`)) === own[1], "a picture its first round never showed is there with no signal");
  const real = readdirSync("public", { recursive: true, encoding: "utf8" }).map((f) => `/${f.replaceAll("\\", "/")}`);
  for (const game of KEPT_ONCE_OPENED) {
    if (!(PUZZLE_TYPES as readonly string[]).includes(game)) continue;
    check(real.some((f) => /\.\w+$/.test(f) && openedGameOf(f) === game), `${game}: its pictures are in a folder named for it, so they wait`);
  }
}

// 4. The first build with shared art, on a phone whose last build kept it with its app files.
{
  const p = phone();
  site(p, "b2");
  const rock = sha("rock");
  p.stores.set("joulz-app-b1", new Map([["/action/swerve/rock.webp", "rock"], ["/strategy/tilt-disc.webp", "old disc"], ["/practice", "/practice b1"]]));
  p.stores.set("joulz-media-v1", new Map([["/__joulz-manifest", JSON.stringify({ media: {}, filled: { version: "b1", appCache: "joulz-app-b1", app: { "/action/swerve/rock.webp": rock, "/strategy/tilt-disc.webp": sha("old disc") }, complete: true } })]]));
  await p.boot("b2").install();
  const media = p.stores.get("joulz-media-v1")!;
  check(media.get("/action/swerve/rock.webp") === "rock" && !p.fetched.includes("/action/swerve/rock.webp"), "unchanged art is moved to the shared store, not fetched again");
  check(media.get("/strategy/tilt-disc.webp") === "disc" && p.fetched.includes("/strategy/tilt-disc.webp"), "changed art is fetched");
  check(!media.has("/3d/flip/cave.glb") && !p.fetched.includes("/3d/flip/cave.glb"), "a model is not in the download");
}

// 5. Pages.
{
  const p = phone();
  site(p, "b1");
  const later = p.boot("b1", { search: "?fill=later", navTimeout: 20 });
  await later.install();
  p.state.slowMs = 80;
  p.server.set("/duel/ABCD", "the room");
  check((await later.get("/duel/ABCD", "navigate")) === "the room", "a slow page is waited for when nothing is kept, not called offline");
  p.state.slowMs = 0;
  p.state.offline = true;
  check((await later.get("/duel/ABCD", "navigate")).includes("data-offline-page"), "with no signal a room link shows the offline page");
  p.state.offline = false;
  await later.fill();
  p.state.slowMs = 80;
  check((await later.get("/practice", "navigate")) === "/practice b1", "a kept page answers a slow one");
  p.state.slowMs = 0;
  site(p, "b2");
  const next = p.boot("b2", { navTimeout: 20 });
  await next.install();
  p.state.offline = true;
  check((await next.get("/practice", "navigate")) === "/practice b2", "with no signal the newest build's kept page opens, not the one before");
  const page = await next.get("/shop", "navigate");
  check(/addEventListener\("online",back\)/.test(page) && /setInterval\(/.test(page), "the offline page also looks for the signal by itself");
}

// 6. No room.
{
  const p = phone();
  site(p, "b1");
  await p.boot("b1").install();
  const whole = p.stores.get("joulz-app-b1")!.size;
  site(p, "b2");
  p.server.set("/assets/index-ZyXwVu98.js", "new code");
  p.state.room = [...p.stores.values()].reduce((n, s) => n + s.size, 0) + 2;
  const sw = p.boot("b2");
  await sw.install();
  check(!p.stores.has("joulz-app-b2") || p.stores.get("joulz-app-b2")!.size === 0, "a download that doesn't fit leaves nothing half stored");
  check(p.stores.get("joulz-app-b1")?.size === whole, "…and the last whole one stays");
  p.fetched.length = 0;
  check((await sw.fill()).complete === false && p.fetched.length === 0, "…and it isn't fetched again at once");
  p.state.offline = true;
  check((await sw.get("/practice", "navigate")) === "/practice b1", "…so the app still opens with no signal, on the last whole build");
  p.state.offline = false;
  p.state.room = Infinity;
  site(p, "b3");
  await p.boot("b3").install();
  check(p.stores.get("joulz-app-b3")?.get("/practice") === "/practice b3", "the next build tries again");
}

// 6b. Room for the app and some of its art, not all.
{
  const p = phone();
  site(p, "b1");
  for (let i = 0; i < 60; i++) p.server.set(`/sounds/s${i}.mp3`, `sound ${i}`);
  p.state.room = 30;
  const sw = p.boot("b1");
  await sw.install();
  const app = () => p.stores.get("joulz-app-b1")?.size ?? 0;
  const had = app();
  check(had >= 1 + PAGES.length, `the app's files and pages are kept when only the sounds don't fit (${had})`);
  check(!!p.stores.get("joulz-media-v1")?.has("/action/swerve/rock.webp"), "…and the pictures come before the sounds");
  p.fetched.length = 0;
  check((await sw.fill()).complete === false && p.fetched.length === 0, `…the next ask fetches nothing more (${p.fetched.length})`);
  check(app() === had, "…and drops nothing");
  p.state.offline = true;
  check((await sw.get("/practice", "navigate")) === "/practice b1", "…so the app opens with no signal");
}

// 7. Practice when a game's code can't come.
{
  const src = readFileSync("src/routes/practice.tsx", "utf8");
  const at = src.indexOf("const codeGone = ready !== null && (!ready[0] || !ready[1]);");
  const block = src.slice(at, src.indexOf("setStartedAt(", at));
  check(at > 0 && /if \(codeGone\) made = null;/.test(block) && /failedOnline = codeGone \|\|/.test(block) && /if \(codeGone\) void appUpdater\(\)\?\.check/.test(block) && /setStage\("list"\)/.test(block) && /setNoticeRetry\(/.test(block) && /check\(\{ force: true \}\)/.test(block), "a game whose code can't come goes back to the list with Try again, and asks for the new version");
  check(/stage === "list" && isPlayable\("wordfall"\)/.test(src), "Letterfall's words are fetched only when it can be played");
}

// 8. What turns 3D off.
{
  for (const e of [new TypeError("Failed to fetch"), new TypeError("Load failed"), new Error('fetch for "https://joulz.uk/3d/a.glb" responded with 404: '), new Error("no sky"), new Event("error")]) check(isLoadFailure(e), `a missing file is not a broken 3D (${String(e)})`);
  for (const e of [new TypeError("Cannot read properties of null"), new Error("Error creating WebGL context."), new Error("singular camera matrix")]) check(!isLoadFailure(e), `a real 3D failure still turns it off (${String(e)})`);
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL offline-art-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`PASS offline-art-check: ${passes} assertions`);
process.exit(0);
