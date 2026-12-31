/**
 * Films the races' scenes on each game's real screen (31 Dec 2026): mounts the real stage, holds its sim, and lets a scene lay the course
 * out and set the run's own state for every frame. Frames go to .shots/race-shots/<game>/<scene>/; compose.ts joins them.
 *   bun …/races/_rig/shoot.ts <game> <scene,scene|all> [--at=0.5,1.2] [--fps=20] [--port=6410]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
const [game, which] = [process.argv[2]!, process.argv[3]!], arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const HERE = "docs/design/mockups-dec-2026/races", fps = Number(arg("fps") ?? 20), at = arg("at")?.split(",").map(Number), OUT = join(".shots/race-shots", game);
const puzzle = (await import(resolve("scripts/shots/examples.ts"))).exampleFor(game);
const { THREE_ENGINE_GAMES } = await import(resolve("src/config/threeConfig.ts"));
const three = THREE_ENGINE_GAMES.includes(game);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(arg("scale") ?? 1), hasTouch: true, isMobile: true })).newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 400)));
  if (process.argv.includes("--log")) page.on("console", (m) => console.log("page:", m.text().slice(0, 300)));
  await page.addInitScript(({ type, puzzle, three, course }) => {
    const w = window as any;
    w.__course = course; w.__rig = { type, puzzle, runMs: 90_000, best: 0 }; w.__duelzEffects = "full"; w.__DUELZ_DESK_FRAME__ = false;
    if (three) (w.__DUELZ_3D__ = [type]), (w.__DUELZ_3D_FULL__ = true);
    const raf = w.requestAnimationFrame.bind(w), now = performance.now.bind(performance), date = Date.now.bind(Date), d0 = date();
    let held = false, clock = 0, queue: [number, FrameRequestCallback][] = [], n = 1e6;
    performance.now = () => (held ? clock : now()); Date.now = () => (held ? d0 + clock : date());
    w.requestAnimationFrame = (cb: FrameRequestCallback) => { if (!held) return raf((t: number) => (held ? queue.push([0, cb]) : cb(t))); queue.push([++n, cb]); return n; };
    const cancel = w.cancelAnimationFrame.bind(w); w.cancelAnimationFrame = (id: number) => { queue = queue.filter((q) => q[0] !== id); cancel(id); };
    w.__take = () => { clock = now(); held = true; }; w.__pump = (ms: number) => { clock += ms; const q = queue; queue = []; for (const [, cb] of q) cb(clock); };
    w.__mechHooks = {}; try { localStorage.setItem("duelz-arrow-control", "arrows"); } catch { /* none */ }
  }, { type: game, puzzle, three, course: { level: arg("level") ?? "normal", take: arg("take")?.split(",").map(Number) ?? null } });
  await page.goto(`http://127.0.0.1:${arg("port") ?? 6410}/rig.html`);
  await page.waitForFunction(() => (window as any).__mech?.ready(), undefined, { timeout: 120_000, polling: 200 });
  if (three) await page.waitForFunction(() => document.querySelector("[data-three-shown]") !== null, undefined, { timeout: 90_000 }).catch(() => console.log("no 3D view"));
  await page.evaluate(() => document.fonts.ready.then(() => Promise.all(["400 12px 'Press Start 2P'", "800 14px Archivo"].map((f) => document.fonts.load(f)))));
  await page.waitForTimeout(600);
  await page.evaluate(() => { const w = window as any; w.__take(); w.__mech.start(); });
  const url = `/${HERE}/${game}/scenes.ts`, ids: string[] = which === "all" ? await page.evaluate((u) => (window as any).__mech.scenes(u), url) : which.split(",");
  for (const id of ids) {
    const t0 = Date.now(), info = await page.evaluate(([u, i]) => (window as any).__mech.scene(u, i), [url, id] as const), k = await page.evaluate(() => (window as any).__mech.tickAt(0));
    await page.evaluate((k) => { const w = window as any; const s = structuredClone(w.__mech.state()); s.tick = k; w.__mech.give([[k, s]]); }, k);
    const draw = (t: number, ms: number) => page.evaluate(([t, k, ms]) => { const w = window as any; w.__mech.place(t, k); w.__rigTick?.(); w.__pump(ms); w.__mech.art(); return w.__say ?? {}; }, [t, k, ms] as const);
    const times = at ?? Array.from({ length: Math.round(info.secs * fps) }, (_, i) => i / fps), dir = join(OUT, at ? "look" : id), says: any[] = [];
    if (!at) rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    // The header's numbers and the camera arrive before the first picture.
    for (let i = 0; i < 12; i++) (await draw(times[0]!, 50), await page.waitForTimeout(12));
    for (const [i, t] of times.entries()) {
      if (at) for (let b = info.settle; b > 0; b--) await draw(t - b / 20, 50);
      says.push(await draw(t, at ? 16 : 1000 / fps));
      if (at && i === 0) await page.waitForTimeout(100);
      await page.screenshot({ path: join(dir, at ? `${id}-${i}.jpg` : `f${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 92 });
    }
    if (!at) writeFileSync(join(dir, "say.json"), JSON.stringify({ fps, says }));
    console.log(id, times.length, "frames", `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} finally { await browser.close(); }
