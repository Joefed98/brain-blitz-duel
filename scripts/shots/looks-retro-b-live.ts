/**
 * The signed Retro looks in the app itself: the practice screen of the check harness, played by a real input log through
 * the dev audit hook (auditInput.ts), with stills at set seconds and one short clip of play. A tool, not a check.
 *
 *   bun scripts/shots/looks-retro-b-live.ts <game> --out=<dir> [--scene=<name>] [--size=390x844]
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

export interface LiveScene {
  name: string;
  puzzle: Record<string, unknown>;
  events: unknown[];
  /** Keys pressed for real, in place of `events`: when (seconds), which way, which key. */
  keys?: [number, "down" | "up", string][];
  /** Seconds after the stage shows. */
  shots: number[];
  /** The clip's first and last second. */
  clip?: [number, number];
}

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const GAME = args.find((a) => !a.startsWith("--")) ?? "beat";
const OUT = opt("out") ?? `.shots/looks-retro-b/${GAME}/live`;
const SIZES = (opt("size") ? [opt("size")!] : ["390x844", "375x667"]).map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const { live } = (await import(`./looks-retro-b/${GAME}.live`)) as { live: () => Promise<LiveScene[]> };
const scenes = (await live()).filter((s) => !opt("scene") || s.name === opt("scene"));
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-looks-retro-b", buildId: "looks-retro-b" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
await Promise.all(
  scenes.flatMap((scene) =>
    SIZES.map(async ([w, h], index) => {
      const pub = splitPuzzle(scene.puzzle as never).pub ?? scene.puzzle;
      const { context, page } = await openThemeScreen(
        browser,
        server.origin,
        {
          name: GAME,
          mode: "practice",
          search: { page: GAME },
          plain: true,
          go: async (p) => {
            await p.locator("[data-game-page-play]").first().click({ timeout: 60_000 });
            await p.mouse.move(1, 1);
            await p.locator("[data-game-stage]").waitFor({ timeout: 60_000 });
          },
        },
        { name: `${w}x${h}`, w, h, scale: 2 },
        async (ctx) => {
          await ctx.addInitScript((ev) => {
            (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev };
          }, scene.events);
          await ctx.addInitScript(
            ([g, p]) => {
              let held: { puzzles?: Record<string, unknown> } | undefined;
              Object.defineProperty(window, "__harness", {
                configurable: true,
                get: () => held,
                set: (v) => {
                  held = v;
                  if (held?.puzzles) held.puzzles[g as string] = p;
                },
              });
            },
            [GAME, pub] as const,
          );
        },
      );
      page.on("pageerror", (e) => console.log(`${scene.name} ${w}x${h} page error: ${e.message}`));
      const start = Date.now();
      const at = async (s: number) => {
        const wait = s * 1000 - (Date.now() - start);
        if (wait > 0) await page.waitForTimeout(wait);
      };
      const typed = (async () => {
        for (const [s, way, key] of scene.keys ?? []) {
          await at(s);
          await page.keyboard[way](key);
        }
      })().catch(() => {});
      for (const s of scene.shots) {
        await at(s);
        await page.screenshot({ path: join(OUT, `${scene.name}-${s}s-${w}x${h}.png`) });
      }
      if (scene.clip && index === 0) {
        await at(scene.clip[0]);
        const dir = join(OUT, `frames-${scene.name}`);
        mkdirSync(dir, { recursive: true });
        const cdp = await context.newCDPSession(page);
        const times: number[] = [];
        let on = true;
        cdp.on("Page.screencastFrame", (f) => {
          if (!on) return;
          writeFileSync(join(dir, `${String(times.length).padStart(5, "0")}.jpg`), Buffer.from(f.data, "base64"));
          times.push(f.metadata.timestamp ?? 0);
          void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId });
        });
        await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: w, maxHeight: h });
        await at(scene.clip[1]);
        on = false;
        await cdp.send("Page.stopScreencast");
        writeFileSync(join(dir, "list.txt"), times.map((t, i) => `file '${String(i).padStart(5, "0")}.jpg'\nduration ${Math.max(0.01, (times[i + 1] ?? t + 0.03) - t).toFixed(4)}`).join("\n"));
        const made = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-i", join(dir, "list.txt"), "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-r", "30", "-pix_fmt", "yuv420p", join(OUT, `${scene.name}-clip.mp4`)], { encoding: "utf8" });
        console.log(`${scene.name}: ${times.length} frames in ${(scene.clip[1] - scene.clip[0]).toFixed(1)} s ${made.stderr ?? ""}`);
        rmSync(dir, { recursive: true, force: true });
      }
      void typed;
      await context.close();
    }),
  ),
);
await browser.close();
await server.close();
console.log(OUT);
process.exit(0);
