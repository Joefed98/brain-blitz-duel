/**
 * The arcade playthrough's controls pass (docs/audit-dec24/playthrough-arcade.md). A tool, not a check.
 *
 *   bun scripts/audit/playthrough/controls.ts <ids…|all> --url=<dev server> --out=<dir> [--sizes=375x667,390x844] [--three]
 *
 * Real touches (CDP) on a real practice round in real time: a tap, a hold and a drag each way on the play area, then a press of
 * every button the stage shows. After each it reads the stage's own input log (src/lib/live/follow/log.ts) and the button's
 * face. A control that is covered, under 44 px, under the home bar, or that neither logs nor changes anything is listed.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { appendFileSync, mkdirSync } from "node:fs";

import { chromium } from "playwright";

import { practiceGameUrl } from "../../practice-side-lib";
import { STRONG_TYPES } from "./runs";

const args = process.argv.slice(2);
const opt = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const URL_ = opt("url", "http://127.0.0.1:5191");
const OUT = opt("out", ".shots/controls");
const SIZES = opt("sizes", "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const THREE = args.includes("--three");
const named = args.filter((a) => !a.startsWith("--"));
const GAMES = named[0] === "all" ? STRONG_TYPES : named;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

/** The gesture a game asks for where a touch in the middle is not one: from and to, as shares of the screen (a tap when equal). */
const OWN: Record<string, [string, number, number, number, number][]> = {
  bintoss: [["throw the ball", 0.5, 0.77, 0.5, 0.45]],
  curling: [["throw the stone", 0.5, 0.875, 0.5, 0.45]],
  fivehands: [["play the front card", 0.17, 0.86, 0.1, 0.3]],
  freekick: [["flick through the ball", 0.5, 0.76, 0.6, 0.45]],
  reactor: [["Coolant", 0.18, 0.765, 0.18, 0.765], ["Rods", 0.5, 0.765, 0.5, 0.765], ["Vent", 0.82, 0.765, 0.82, 0.765]],
  pool: [["pull the cue on the dial", 0.88, 0.95, 0.88, 0.7], ["aim along the cloth", 0.4, 0.7, 0.6, 0.4]],
  hover: [["swipe the energy bar", 0.3, 0.955, 0.8, 0.955]],
};

const READ = `(async () => {
  const { readFollowLog } = await import("/src/lib/live/follow/log.ts");
  const clock = await import("/src/lib/arcade/clock.ts");
  const log = readFollowLog();
  const seen = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === "none" || c.visibility === "hidden" || Number(c.opacity) < 0.1) return false; } return true; };
  const stage = document.querySelector("[data-game-stage]");
  const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const buttons = stage ? [...stage.querySelectorAll("button,[role=button],[role=slider]")].filter((b) => seen(b) && b.getBoundingClientRect().width > 2).map((b) => {
    const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { ...box(b), name: (b.getAttribute("aria-label") || b.textContent || "").trim().slice(0, 50), off: Boolean(b.disabled || b.getAttribute("aria-disabled") === "true"), covered: !(hit && (b === hit || b.contains(hit))) ? (hit ? hit.tagName + "." + String(hit.className.baseVal ?? hit.className).slice(0, 40) : "nothing") : null };
  }) : [];
  const board = document.querySelector("canvas.puzzle-board");
  return { log: log ? (log.events || []).length + (log.taps || []).length : null, last: log && log.events && log.events.at(-1), tick: Math.round((1e7 - clock.arcadeTimeLeft(1e7)) / (1000 / 60)), over: clock.arcadeClockEnded() || Boolean(document.querySelector("[data-round-end-box],[data-reveal-score]")), buttons, board: board && box(board), face: stage ? stage.innerText + [...stage.querySelectorAll("[aria-pressed],[aria-checked],[data-on],[data-selected]")].map((e) => e.outerHTML.slice(0, 200)).join("") : "" };
})()`;

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const game of GAMES)
  for (const [w, h] of SIZES) {
    const rec: any = { game, size: `${w}x${h}`, view: THREE ? "3d" : "2d", did: [], faults: [] };
    const bar = h >= 812 ? 34 : 0;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await ctx.addInitScript(`window.__duelzEffects = "full"; window.__DUELZ_3D__ = ${JSON.stringify(THREE ? [game] : [])}; window.__DUELZ_3D_FULL__ = true; try { localStorage.setItem("duelz-levels:v1", '{"catalogue":"easy","games":{}}'); } catch {}`);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => rec.faults.push(`page error: ${e.message.split("\n")[0]}`));
    const cdp = await ctx.newCDPSession(page);
    const touch = (type: string, x?: number, y?: number) => cdp.send("Input.dispatchTouchEvent" as any, { type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }] } as any);
    const read = () => page.evaluate(READ) as Promise<any>;
    try {
      if (bar) await cdp.send("Emulation.setSafeAreaInsetsOverride" as any, { insets: { top: 47, bottom: bar, left: 0, right: 0, topMax: 47, bottomMax: bar, leftMax: 0, rightMax: 0 } } as any);
      const open = async () => {
        await page.goto(practiceGameUrl(URL_, game as never), { waitUntil: "domcontentloaded" });
        const ready = page.getByRole("button", { name: /^Ready/ }).first();
        await ready.waitFor({ timeout: 120_000 });
        await ready.click();
        await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 40_000 });
        for (let i = 0; i < 60 && (await read()).tick < 20; i++) await wait(150);
      };
      await open();
      const act = async (name: string, go: () => Promise<void>, strict = true) => {
        let a = await read();
        if (a.over) {
          await open();
          a = await read();
        }
        await go();
        // A software-drawn 3D frame can take over a second here: look until something changes, six seconds at most.
        let b = await read();
        for (let i = 0; i < 20 && b.log === a.log && b.face === a.face; i++) {
          await wait(THREE ? 300 : 50);
          b = await read();
        }
        const heard = b.log !== a.log ? `log +${(b.log ?? 0) - (a.log ?? 0)}` : b.face !== a.face ? "face changed" : "";
        rec.did.push(`${name}: ${heard || "nothing"}`);
        if (!heard && strict && !b.over) rec.faults.push(`${name}: nothing happened (tick ${a.tick})`);
        return Boolean(heard);
      };
      const start = await read();
      const { x, y, w: bw, h: bh } = start.board;
      const mid = [x + bw / 2, y + bh / 2] as const;
      const drag = async (dx: number, dy: number, fx: number = mid[0], fy: number = mid[1]) => {
        await touch("touchStart", fx, fy);
        for (let i = 1; i <= 8; i++) {
          await wait(16);
          await touch("touchMove", fx + (dx * i) / 8, fy + (dy * i) / 8);
        }
        await wait(60);
        await touch("touchEnd");
      };
      let any = false;
      any = (await act("tap", async () => { await touch("touchStart", ...mid); await wait(70); await touch("touchEnd"); }, false)) || any;
      any = (await act("hold", async () => { await touch("touchStart", ...mid); await wait(700); await touch("touchEnd"); }, false)) || any;
      for (const [name, dx, dy] of [["drag right", 110, 0], ["drag left", -110, 0], ["drag up", 0, -130], ["drag down", 0, 130]] as const) any = (await act(name, () => drag(dx, dy), false)) || any;
      let own = false;
      for (const [name, fx, fy, tx, ty] of OWN[game] ?? [])
        own = (await act(name, () => (fx === tx && fy === ty ? (async () => { await touch("touchStart", fx * w, fy * h); await wait(70); await touch("touchEnd"); })() : drag((tx - fx) * w, (ty - fy) * h, fx * w, fy * h)), false)) || own;
      if (OWN[game] && !own) rec.faults.push(`${OWN[game]!.map((g) => g[0]).join(", ")}: nothing happened`);
      if (!any && !own && !start.buttons.length) rec.faults.push("no touch on the play area is answered");
      rec.arena = any;
      await page.screenshot({ path: `${OUT}/${game}-${w}-${rec.view}.jpg`, type: "jpeg", quality: 70 });
      const names = new Set<string>();
      for (let pass = 0; pass < 14; pass++) {
        const now = await read();
        if (now.over) {
          await open();
          continue;
        }
        const b = now.buttons.find((q: any) => !names.has(q.name));
        if (!b) break;
        names.add(b.name);
        if (b.covered) rec.faults.push(`button "${b.name}" is covered by ${b.covered}`);
        if (Math.min(b.w, b.h) < 43.5) rec.faults.push(`button "${b.name}" is ${b.w.toFixed(0)}x${b.h.toFixed(0)}`);
        // The repo's own rule (arcade-play-check): a control ends 16 px above the screen's foot, whatever the inset.
        if (b.y + b.h > h - 15) rec.faults.push(`button "${b.name}" ends at ${(b.y + b.h).toFixed(0)} of ${h}`);
        if (b.off) {
          rec.did.push(`button "${b.name}": off`);
          continue;
        }
        await act(`button "${b.name}"`, async () => { await touch("touchStart", b.x + b.w / 2, b.y + b.h / 2); await wait(110); await touch("touchEnd"); });
      }
    } catch (e) {
      rec.faults.push(`tool: ${String((e as Error).message).split("\n")[0]}`);
    }
    appendFileSync(`${OUT}/controls.jsonl`, `${JSON.stringify(rec)}\n`);
    console.log(`${game} ${w} ${rec.view} | ${rec.did.join(" · ")} | ${rec.faults.length ? `!! ${rec.faults.join(" / ")}` : "ok"}`);
    await ctx.close();
  }
await browser.close();
process.exit(0);
