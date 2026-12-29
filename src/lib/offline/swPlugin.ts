/**
 * The build step that writes /sw.js (offline practice, 31 Oct 2026). Node only: imported by vite.config.ts,
 * never by the app. On the client build it fills the hand-written worker (sw.template.js) with this build's
 * id (so every Publish is a new worker and a new app cache), every file the client bundle wrote, the public
 * files (app files and media apart) and the pages to keep. Nothing here runs in the dev server, which has
 * no worker.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { GOOGLE_FONTS_CSS, KEPT_ONCE_OPENED, MEDIA_DIRS, OFFLINE_PAGES, isLazyMedia, keepPublicFile, openedGameOf } from "./assets";
import { SOUND_MANIFEST } from "../fx/manifest";
import { NEW_GAME_SOUND_FILES } from "../fx/newGameSounds";
import { KEPT_UNUSED_URLS } from "../fx/keptUnusedSounds";
import { RETIRED_TYPES } from "../duel/catalogue";
import { ONLINE_ONLY_TYPES } from "./offlineStatus";
import { soundBatchRows } from "./soundBatches";

interface BundleLike {
  [fileName: string]: unknown;
}

/** A bundle entry's bytes (a chunk's code or an asset's source), or null. */
function bundleBytes(entry: unknown): string | Uint8Array | null {
  const e = entry as { code?: unknown; source?: unknown } | null;
  if (typeof e?.code === "string") return e.code;
  if (typeof e?.source === "string" || e?.source instanceof Uint8Array) return e.source;
  return null;
}

const sha256 = (bytes: string | Uint8Array) => createHash("sha256").update(bytes).digest("hex");

interface PluginLike {
  name: string;
  apply: "build";
  configResolved(config: { publicDir: string }): void;
  generateBundle(this: { environment?: { name?: string }; emitFile(file: { type: "asset"; fileName: string; source: string }): void }, options: unknown, bundle: BundleLike): void;
  writeBundle(this: { environment?: { name?: string } }, options: { dir?: string }, bundle: BundleLike): void;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: string[] = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/** The worker's text for a build: the template with its config filled in. */
export function offlineWorkerSource(opts: {
  version: string;
  bundleFiles: string[];
  publicFiles: string[];
  /** Each media file's SHA-256 (hex): a kept copy whose bytes differ is fetched again on install. */
  mediaHashes?: Record<string, string>;
  /** Media kept only once played, never fetched on install (lazyMediaPaths: the sounds once on Lovable). */
  lazyMedia?: string[];
  /** Sounds only rooms and online-only games play (onlineOnlySounds): kept once played too. */
  onlineOnly?: string[];
  /**
   * Each app file's SHA-256 (hex, by site path): a later build's download copies a file whose hash is unchanged
   * from the cache that keeps it instead of fetching it (8 Nov 2026).
   */
  appHashes?: Record<string, string>;
}): string {
  const isMedia = (path: string) => MEDIA_DIRS.some((dir) => path.startsWith(`/${dir}/`));
  const publicFiles = opts.publicFiles.filter(keepPublicFile);
  const app = [
    ...opts.bundleFiles.filter((f) => !f.endsWith(".map") && f !== "sw.js").map((f) => `/${f}`),
    ...publicFiles.filter((p) => !isMedia(p)),
  ];
  const lazy = new Set([
    ...(opts.lazyMedia ?? []),
    ...(opts.onlineOnly ?? []),
    ...publicFiles.filter(isLazyMedia),
    // Retired sports tracks stay addressable and cache on first play.
    "/sounds/music_homerun.mp3",
    "/sounds/music_freekick.mp3",
  ]);
  const config = {
    version: opts.version,
    mediaDirs: [...MEDIA_DIRS],
    app: [...new Set(app)].sort(),
    media: publicFiles.filter((p) => isMedia(p) && !lazy.has(p)).sort(),
    lazyMedia: publicFiles.filter((p) => isMedia(p) && lazy.has(p)).sort(),
    gameMedia: Object.fromEntries(
      KEPT_ONCE_OPENED.map((game) => [game, publicFiles.filter((p) => isMedia(p) && openedGameOf(p) === game).sort()] as const).filter(([, files]) => files.length > 0),
    ),
    mediaHash: Object.fromEntries(
      publicFiles.filter(isMedia).sort().flatMap((p) => (opts.mediaHashes?.[p] ? [[p, opts.mediaHashes[p]]] : [])),
    ),
    appHash: Object.fromEntries(
      [...new Set(app)].sort().flatMap((p) => (opts.appHashes?.[p] ? [[p, opts.appHashes[p]]] : [])),
    ),
    pages: [...OFFLINE_PAGES],
    googleFonts: GOOGLE_FONTS_CSS,
  };
  const template = readFileSync(new URL("./sw.template.js", import.meta.url), "utf8");
  // Phone notifications (wave 2 B2): the push and notificationclick listeners, after the offline worker, which is
  // unchanged (they add no install, activate, message or fetch handler).
  const push = readFileSync(new URL("../push/sw.push.js", import.meta.url), "utf8");
  return `${template.replace("__OFFLINE_CONFIG__", JSON.stringify(config))}\n${push}`;
}

/**
 * The sounds and music copied from Lovable's asset store into public/sounds/ (7 Nov 2026, Route B prep;
 * assets-archive/lovable-sounds/sources.json). Served from /__l5e/ they were never part of the install
 * download, only kept once played; they stay that way (about 67 MB, beyond the 60 MB offline budget if all
 * were fetched on install), and the media cache keeps a played one across builds.
 */
export function lazyMediaPaths(
  sourcesFile: string | URL = new URL("../../../assets-archive/lovable-sounds/sources.json", import.meta.url),
): string[] {
  const sources = JSON.parse(readFileSync(sourcesFile, "utf8")) as { keptAs: string }[];
  return sources
    .map((s) => s.keptAs)
    .filter((p) => p.startsWith("public/"))
    .map((p) => p.slice("public".length))
    .sort();
}

/**
 * The music and sound slots only a room, its winner scene or the big screen plays (sound.ts's room and commentary groups),
 * and the moments of a screen that needs a connection (rated, the shop, the pass, tournaments, the Daily's results).
 */
const ROOM_SLOT =
  /^(lobby_loop|standings_loop|podium_loop|music_final_round|music_winner|music_prepare|music_round_title|room\..*|voice\.cm\..*|round\d.*|prepareToDuel|finalRound|gg|roundTaken|roundLost|winnerIs|winner_.*|podium_fanfare|player_joined|voice\.(youWin|draw|tie|newLeader|rematch|photoFinish|cleanSweep)|moment\.(rated|shop|tournament|pass|room|podium|final|daily|round|results)\..*)$/;

/**
 * Sounds that need a connection to be heard at all (24 Dec 2026): every slot that plays the file belongs to rooms, to a
 * game that is online only or to a retired game, which nobody can open. They are kept once played, like the Lovable music, never fetched for offline practice.
 */
export function onlineOnlySounds(): string[] {
  const online = new Map<string, boolean>();
  for (const [slot, { url }] of Object.entries(SOUND_MANIFEST as Record<string, { url: string | null }>)) {
    if (!url?.startsWith("/sounds/")) continue;
    const game = /^([a-z0-9]+)[._]/.exec(slot)?.[1];
    const needsSignal =
      ROOM_SLOT.test(slot) || (!!game && ((ONLINE_ONLY_TYPES as ReadonlySet<string>).has(game) || (RETIRED_TYPES as ReadonlySet<string>).has(game)));
    online.set(url, needsSignal && (online.get(url) ?? true));
  }
  // A placeholder slot of a new game (behind NEW_GAME_SOUNDS) may play a file too: those stay in the download.
  for (const { url } of Object.values(NEW_GAME_SOUND_FILES)) online.set(url, false);
  return [...online].filter(([, only]) => only).map(([url]) => url).sort();
}

/**
 * Joe's sound batches (16 Nov 2026, docs/sound-cues/sounds-batch-*.csv, soundBatches.ts): his recordings are in
 * public/sounds/ before the overhaul PRs wire them. A batch file no manifest slot plays yet (with NEW_GAME_SOUNDS on
 * or off) is left out of the offline worker altogether, so phones don't fetch sounds nothing plays; each joins the
 * download once wired.
 */
export function awaitingWiringPaths(root: string = fileURLToPath(new URL("../../../", import.meta.url))): string[] {
  const wired = new Set<string>([
    ...Object.values(SOUND_MANIFEST as Record<string, { url: string | null }>).flatMap((e) => (e.url ? [e.url] : [])),
    ...Object.values(NEW_GAME_SOUND_FILES).map((f) => f.url),
  ]);
  return [...new Set(soundBatchRows(root).filter((r) => !r.toRecord && !r.source).map((r) => `/sounds/${r.file}`))]
    .filter((url) => !wired.has(url))
    .sort();
}

export function offlineWorkerPlugin(version: string): PluginLike {
  let publicDir = "public";
  let workerInput: Omit<Parameters<typeof offlineWorkerSource>[0], "bundleFiles"> | null = null;
  return {
    name: "joulz-offline-worker",
    apply: "build",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      // Only the phone's bundle: the server build has no worker.
      const env = this.environment?.name;
      if (env && env !== "client") return;
      const unwired = new Set(awaitingWiringPaths());
      // Joe's kept-unused recordings (19 Nov 2026, keptUnusedSounds.ts) stay out of the download too. Changed with Joe's
      // approval, 19 Nov 2026.
      for (const url of KEPT_UNUSED_URLS) unwired.add(url);
      const files = walk(publicDir)
        .map((full) => ({ full, path: `/${relative(publicDir, full).split(sep).join("/")}` }))
        .filter((f) => !unwired.has(f.path));
      const publicFiles = files.map((f) => f.path);
      // Media keeps its name from build to build, so its bytes' hash is what tells a changed file (a
      // redrawn tile, a new recording) from the one a phone already keeps (3 Nov 2026).
      const mediaHashes = Object.fromEntries(
        files
          .filter((f) => MEDIA_DIRS.some((dir) => f.path.startsWith(`/${dir}/`)))
          .map((f) => [f.path, sha256(readFileSync(f.full))]),
      );
      // App files' hashes: the bundle's own bytes, and the public files' (8 Nov 2026: a new build's download
      // fetches only what changed).
      const appHashes: Record<string, string> = {};
      for (const [fileName, entry] of Object.entries(bundle)) {
        const bytes = bundleBytes(entry);
        if (bytes !== null) appHashes[`/${fileName}`] = sha256(bytes);
      }
      for (const f of files) if (!MEDIA_DIRS.some((dir) => f.path.startsWith(`/${dir}/`))) appHashes[f.path] = sha256(readFileSync(f.full));
      workerInput = {
        version,
        publicFiles,
        mediaHashes,
        lazyMedia: lazyMediaPaths(),
        onlineOnly: onlineOnlySounds(),
        appHashes,
      };
      this.emitFile({ type: "asset", fileName: "sw.js", source: offlineWorkerSource({ ...workerInput, bundleFiles: Object.keys(bundle) }) });
    },
    // The worker's app list again from the files actually written (speed fix 1, Nov 2026): Vite drops a
    // CSS-only chunk's empty JS file after this plugin's generateBundle, and once games were their own chunks
    // a few such files (the polish-nov3 sheets) were listed, so every install failed on their 404s.
    writeBundle(options, bundle) {
      const env = this.environment?.name;
      if ((env && env !== "client") || !workerInput || !options.dir) return;
      const dir = options.dir;
      const written = Object.keys(bundle).filter((f) => existsSync(join(dir, f)));
      writeFileSync(join(dir, "sw.js"), offlineWorkerSource({ ...workerInput, bundleFiles: written }));
    },
  };
}
