/** The dev server and the browser behind live-rally-screen-check and its compare sheets (live-rally-harness.tsx). Not a check. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Browser, BrowserContext, Page } from "playwright";
import type { PuzzleData } from "../src/lib/duel/types";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import type { RallyScene } from "./live-rally-harness";
import { harnessEdge, harnessPage } from "./safe-area-server";
import { liveHostsPlugin } from "./live-hosts/plugin";
import { openThemeScreen, room } from "./theme-screens";

export const RALLY_KEY = "rallylive@1";
/** The app's Rally puzzle dealt live, as the deal stamps it. */
export const liveRally = (seed: number): PuzzleData => {
  const plain = { type: "rally", seed, level: "normal", timeLimitMs: 63_000 } as unknown as PuzzleData;
  return dealOneLive(plain, [[RALLY_KEY], [RALLY_KEY]], { field: true, crowd: false, stages: [RALLY_KEY] });
};

/** `entry`: the page's own script, in scripts/. `also`: more of the build's plugins (the races' switches). */
export async function startBench(entry = "live-rally-harness.tsx", also: import("vite").PluginOption[] = []): Promise<{ origin: string; close(): Promise<void> }> {
  const { createServer } = await import("vite");
  const cacheDir = mkdtempSync(join(tmpdir(), "live-rally-"));
  const page = (path: string, script: string) => ({
    name: `bench${path}`,
    enforce: "pre" as const,
    configureServer(server: import("vite").ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/safe-area.html")) return next();
        res.setHeader("content-type", "text/html");
        res.end(await server.transformIndexHtml(req.url, harnessPage("", script)));
      });
    },
  });
  const log = console.log;
  console.log = () => {};
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    // The switches as in a joulz.uk build with live games in it, by its own plugin: the files are as they are, off.
    plugins: [liveHostsPlugin(true), ...also, page("/safe-area.html", `/scripts/${entry}`), harnessEdge(), (await import("@vitejs/plugin-react")).default(), (await import("@tailwindcss/vite")).default()],
    resolve: { alias: { "@": resolve("src") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify("live-rally") },
    server: { host: "127.0.0.1", port: 0, hmr: false },
    optimizeDeps: { entries: [`scripts/${entry}`] },
    cacheDir,
  });
  await server.listen();
  console.log = log;
  const at = server.httpServer!.address();
  return {
    origin: `http://127.0.0.1:${typeof at === "object" && at ? at.port : 0}`,
    close: async () => {
      await server.close();
      rmSync(cacheDir, { recursive: true, force: true });
    },
  };
}

const look = (avatarId: string, colour: number, cardArt: string, frame: string) => ({ avatarId, colour, gem: null, cardArt, frame, nameColour: null, badges: [], title: "rookie" });
const CARDS = { cards: { p1: { card: look("captain-joulz", 7, "card-art.joulz-navy", "frame.plain"), playerNumber: 42, tier: null }, p2: { card: look("flightpath", 16, "card-art.galaxy", "frame.diamond"), playerNumber: 44, tier: null } }, hiddenOutside: [] };

export async function openRally(browser: Browser, origin: string, scene: RallyScene, size: { w: number; h: number; scale?: number; reducedMotion?: boolean }, opts: { rival?: string; rounds?: number; /** An ordinary round instead. */ puzzle?: PuzzleData; /** Run in the page before anything of its own. */ first?: string } = {}): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const errors: string[] = [];
  const rounds = opts.rounds ?? 3;
  const { context, page } = await openThemeScreen(
    browser,
    origin,
    {
      name: "rally live",
      mode: "room",
      room: () => {
        const r = room("in_progress", "round_title", { arcade: true, arcadeType: "rally", arcadePuzzle: opts.puzzle ?? liveRally(scene.seed), players: 2 })();
        const live = opts.puzzle ?? liveRally(scene.seed);
        r.duel = { ...r.duel, round_count: rounds, current_round: 1, round_order: Array(rounds).fill("rally"), puzzles_public: Array(rounds).fill(live) } as typeof r.duel;
        r.revealed = Array(rounds).fill(live);
        r.players[1]!.display_name = opts.rival ?? "Marlowe";
        return r;
      },
      globals: { __rally: { scene }, __harnessRoomCards: CARDS },
      waitMs: 0,
    },
    { name: `${size.w}x${size.h}`, ...size } as never,
    async (c) => {
      if (opts.first) await c.addInitScript(opts.first);
      c.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
      c.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_|403|404/.test(m.text()) && errors.push(m.text().slice(0, 300)));
    },
  );
  return { context, page, errors };
}
