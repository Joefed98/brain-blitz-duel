/**
 * Motion audit (Dec 2026), section 6 (big moments), report only. Draws the room's moments on the screen harness the
 * checks use (scripts/safe-area-harness.tsx through scripts/theme-screens.ts, a dev server, network stubbed) and films
 * each from the moment the screen mounts, with every animation's computed timing. Not under automation (webdriver
 * false), with the reveal's opening beat allowed. `--skip=<ms>` taps the middle of the screen at that time;
 * `--leave=<ms>` navigates away then. `--reduced`, `--battery`, `--cpu=4`.
 *   bun scripts/audit-dec-2026/motion-moments.ts [names…] [--strips]
 */
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import { animSummary, filmstrip, pixelTimeline, writeJson, type Frame } from "./motion-lib";

const arg = (k: string, d?: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const flag = (k: string) => process.argv.includes(`--${k}`);
const cpu = Number(arg("cpu", "1"));
const skip = arg("skip") ? Number(arg("skip")) : null;
const leave = arg("leave") ? Number(arg("leave")) : null;
const names = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const tag = `${cpu}x${flag("reduced") ? "-reduced" : ""}${flag("battery") ? "-battery" : ""}${skip !== null ? `-skip${skip}` : ""}${leave !== null ? `-leave${leave}` : ""}`;
const VP: ThemeViewport = { name: "390x844", w: 390, h: 844, scale: 2 };

type Room = ReturnType<ReturnType<typeof room>>;
const tweak = (make: () => Room, change: (r: Room) => void) => () => {
  const r = make();
  change(r);
  return r;
};
const myScore = (score: number) => (r: Room) => {
  r.duel.phase = "reveal";
  r.results = r.results.map((row) => (row.player_slot === 1 ? { ...row, score } : row));
};

const MOMENTS: { name: string; screen: ThemeScreen; ms: number; times: number[] }[] = [
  { name: "prepare-2", screen: { name: "prepare", mode: "room", room: room("in_progress", "starting", { rounds: 0 }) }, ms: 7500, times: [0, 300, 900, 1600, 2500, 3500, 4500, 5500, 6200, 7000] },
  { name: "prepare-6", screen: { name: "prepare", mode: "room", room: room("in_progress", "starting", { rounds: 0, players: 6 }) }, ms: 7500, times: [0, 300, 900, 1600, 2500, 3500, 4500, 5500, 6200, 7000] },
  { name: "round-title-2", screen: { name: "title", mode: "room", room: room("in_progress", "round_title", { rounds: 1 }) }, ms: 4500, times: [0, 150, 350, 700, 1100, 1600, 2200, 2800, 3400, 4200] },
  { name: "final-round", screen: { name: "final title", mode: "room", room: room("in_progress", "round_title", { rounds: 6, finalRound: true }) }, ms: 4500, times: [0, 150, 350, 700, 1100, 1600, 2200, 2800, 3400, 4200] },
  { name: "winner-2", screen: { name: "winner", mode: "room", room: room("in_progress", "winner_reveal", { rounds: 6, finalRound: true }) }, ms: 11000, times: [0, 500, 1200, 2200, 3200, 4200, 5200, 6300, 8000, 10500] },
  { name: "winner-6", screen: { name: "winner", mode: "room", room: room("in_progress", "winner_reveal", { rounds: 6, finalRound: true, players: 6 }) }, ms: 12000, times: [0, 600, 1500, 2500, 3500, 5000, 6500, 8200, 9600, 11500] },
  { name: "podium-6", screen: { name: "podium", mode: "room", room: room("finished", "result", { players: 6, rounds: 6 }) }, ms: 6000, times: [0, 200, 500, 900, 1400, 2000, 2800, 3800, 5500] },
  {
    name: "standings-6",
    screen: { name: "standings", mode: "room", room: tweak(room("in_progress", "standings", { players: 6, rounds: 2 }), (r) => { r.results = r.results.map((row) => (row.round_number === 2 ? { ...row, score: 40 + row.player_slot * 30 } : row)); }) },
    ms: 4500,
    times: [0, 200, 500, 800, 1100, 1500, 1900, 2300, 3000, 4000],
  },
  { name: "round-results-6", screen: { name: "result", mode: "room", room: room("in_progress", "result", { players: 6, rounds: 2 }) }, ms: 3500, times: [0, 100, 250, 400, 600, 900, 1300, 2000, 3000] },
  { name: "reveal-120", screen: { name: "reveal", mode: "room", room: tweak(room("in_progress", "result", { players: 4 }), myScore(120)), plain: true }, ms: 6000, times: [0, 200, 500, 900, 1300, 1800, 2400, 3200, 4500, 5800] },
  { name: "reveal-176", screen: { name: "reveal", mode: "room", room: tweak(room("in_progress", "result", { players: 4 }), myScore(176)), plain: true }, ms: 6000, times: [0, 200, 500, 900, 1300, 1800, 2400, 3200, 4500, 5800] },
  { name: "reveal-192-dance", screen: { name: "reveal", mode: "room", room: tweak(room("in_progress", "result", { players: 4 }), myScore(192)), plain: true }, ms: 7000, times: [0, 300, 800, 1400, 2000, 2700, 3400, 4200, 5200, 6800] },
  { name: "reveal-200-lap", screen: { name: "reveal", mode: "room", room: tweak(room("in_progress", "result", { players: 4 }), myScore(200)), plain: true }, ms: 9000, times: [0, 400, 1000, 1700, 2500, 3300, 4200, 5200, 6500, 8500] },
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-motion-audit", buildId: "motion-audit" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const INIT = readFileSync(new URL("./motion-lib.ts", import.meta.url), "utf8").match(/const INIT = `([\s\S]*?)`;\n/)![1];
const initCode = eval("`" + INIT + "`") as string;
const out: unknown[] = [];
// Warm the dev server (its first compile of each screen takes seconds), unmeasured.
for (const m of MOMENTS.filter((x) => !names.length || names.includes(x.name)).slice(0, 2)) {
  const w = await openThemeScreen(browser, server.origin, { ...m.screen, waitMs: 1500 }, VP);
  await w.context.close();
}
try {
  for (const m of MOMENTS.filter((x) => !names.length || names.includes(x.name))) {
    const frames: Frame[] = [];
    let cdpRef: import("playwright").CDPSession | null = null;
    // The harness's page takes ~2.5 s to draw on the dev server: the phase starts then, not when the fixture is made.
    const make = m.screen.room!;
    const shifted = () => {
      const r = make();
      const at = new Date(Date.parse(r.duel.phase_started_at) + 2500).toISOString();
      r.duel.phase_started_at = at;
      r.duel.round_started_at = at;
      return r;
    };
    const { context, page } = await openThemeScreen(browser, server.origin, { ...m.screen, room: shifted, waitMs: 0 }, VP, async (ctx) => {
      await ctx.addInitScript(initCode);
      await ctx.addInitScript(([battery]) => {
        const w = window as unknown as Record<string, unknown>;
        w.__DUELZ_ALLOW_REVEAL_BEAT__ = true;
        w.__DUELZ_ALLOW_TRANSITIONS__ = true;
        if (battery) localStorage.setItem("duelz-battery-saver:v1", "1");
        (window as any).__ml.on = true;
        (window as any).__ml.t0 = 0;
        new MutationObserver((_, obs) => {
          const root = document.getElementById("root");
          if (root && root.querySelector(".screen-background, [data-shell-column]")) {
            (window as any).__rootAt = performance.timeOrigin + performance.now();
            obs.disconnect();
          }
        }).observe(document, { childList: true, subtree: true });
      }, [flag("battery")]);
      if (flag("reduced")) await ctx.addInitScript(() => {});
      ctx.on("page", async (p) => {
        if (flag("reduced")) await p.emulateMedia({ reducedMotion: "reduce" });
        const cdp = await ctx.newCDPSession(p);
        cdpRef = cdp;
        if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        cdp.on("Page.screencastFrame", (e) => {
          frames.push({ t: (e.metadata.timestamp ?? 0) * 1000, data: Buffer.from(e.data, "base64") });
          cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
        });
        for (let i = 0; i < 20; i++) {
          try {
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 75, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
            break;
          } catch {
            await new Promise((r) => setTimeout(r, 50));
          }
        }
      });
    });
    const rootAt: number = await page.evaluate(() => (window as any).__rootAt ?? performance.timeOrigin);
    const already = Date.now() - rootAt;
    if (skip !== null) {
      await page.waitForTimeout(Math.max(0, skip - (Date.now() - rootAt)));
      await page.mouse.click(195, 420);
    }
    if (leave !== null) {
      await page.waitForTimeout(Math.max(0, leave - (Date.now() - rootAt)));
      await page.evaluate(() => history.pushState({}, "", "/"));
      await page.evaluate(() => window.dispatchEvent(new PopStateEvent("popstate")));
    }
    await page.waitForTimeout(Math.max(500, m.ms - (Date.now() - rootAt)));
    if (cdpRef) await (cdpRef as import("playwright").CDPSession).send("Page.stopScreencast").catch(() => {});
    let raw = await page.evaluate(() => {
      const ml = (window as any).__ml;
      const rootRel = ((window as any).__rootAt ?? performance.timeOrigin) - performance.timeOrigin;
      return { anims: Array.from(ml.anims.values()).filter(Boolean).map((a: any) => ({ ...a, at: Math.round(a.at - rootRel) })), shifts: ml.shifts, sounds: (window as any).__soundLog ?? null };
    });
    // Time zero: the first frame the screen is drawn in (not the white page while the dev server loads).
    const { luminance } = await import("./motion-lib");
    let drawnAt = rootAt;
    for (const f of frames) if ((await luminance(f)) < 200) { drawnAt = f.t; break; }
    const rel = frames.map((f) => ({ t: f.t - drawnAt, data: f.data })).filter((f) => f.t > -300);
    raw.anims = (raw.anims as any[]).map((a) => ({ ...a, at: Math.round(a.at - (drawnAt - rootAt)) }));
    const px = await pixelTimeline(rel);
    const timeline = (raw.anims as any[])
      .filter((a) => a.iterations !== Infinity && !String(a.target).includes("pc-sp"))
      .map((a) => `${String(a.at).padStart(6)} ms  ${a.kind.replace("CSS", "")} ${a.name || a.props.join("+")} ${a.duration}ms+${a.delay}ms ${a.easing} on ${String(a.target).slice(0, 70)}${a.pseudo}`)
      .slice(0, 120);
    const r = { moment: m.name, tag, mountedBeforeFilming: already, lastChange: px.lastChange, worstGap: px.worstGap, flashes: px.flashes.slice(0, 6), infinite: animSummary((raw.anims as any[]).filter((a) => a.iterations === Infinity)).slice(0, 8), timeline };
    out.push(r);
    console.log(JSON.stringify({ ...r, timeline: timeline.length }));
    if (flag("strips")) await filmstrip(`.shots/motion/moments/${tag}-${m.name}.webp`, `${m.name} (${tag}; 0 = screen mounted)`, rel, m.times, { width: 120 });
    await context.close();
  }
} finally {
  writeJson(`.shots/motion/moments-${tag}${names.length ? "-" + names.join("+") : ""}.json`, out);
  await browser.close();
  await server.close();
}
process.exit(0);
