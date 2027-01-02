/**
 * bun scripts/others-review/touch.ts <type> [--level=normal] [--deal=0] [--nosave] : real fingers (Chrome's own touch events) on a puzzle's running
 * board, and what the board did about each. hands.ts does this for arcade games by reading the sim's log; a puzzle has no log, so each try reads the
 * board before and after with a probe. The gestures: touches/<type>.ts, default export `async (t: Touch) => void`. Needs the dev server on 5190.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { dealFor, save, type Level } from "../ranked-review/lib";
import { launch, openRound } from "../ranked-review/look";

export interface Touch {
  page: Page;
  /** The whole dealt puzzle, answers included. */
  puzzle: any;
  /** The middle of the nth match of a selector (page px), moved by dx, dy. */
  at(selector: string, n?: number, dx?: number, dy?: number): Promise<{ x: number; y: number }>;
  tap(p: { x: number; y: number }, holdMs?: number): Promise<void>;
  /** A finger down at the first point, through the others over `ms`, then up. */
  drag(points: { x: number; y: number }[], ms: number): Promise<void>;
  /** Any number of fingers (an empty list lifts them all). */
  fingers(kind: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number; id: number }[]): Promise<void>;
  wait(ms: number): Promise<void>;
  /** What the board shows now, or what `probe` (run in the page) returns. */
  read(probe?: () => unknown): Promise<string>;
  /** Runs the gesture and prints what the probe said before and after; `want` is what should have happened, in words. */
  try(name: string, want: string, gesture: () => Promise<void>, probe?: () => unknown, settleMs?: number): Promise<{ before: string; after: string }>;
  note(line: string): void;
}
const rest = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
/** The board's text, labels, classes and data in one line: enough to see that something changed. */
const BOARD = () => [...document.querySelectorAll<HTMLElement>("[data-game-stage] *")].map((e) => `${e.getAttribute("aria-label") ?? ""}|${e.getAttribute("aria-pressed") ?? ""}|${e.getAttribute("class") ?? ""}|${e.childElementCount ? "" : (e.textContent ?? "")}|${e.getAttribute("fill") ?? ""}`).join("\n");

if (import.meta.main && !process.env["RR_SLOT"]) {
  process.exit(await Bun.spawn([join(import.meta.dir, "../ranked-review/slot.sh"), "browser", "2", "bun", import.meta.path, ...process.argv.slice(2)], { stdout: "inherit", stderr: "inherit" }).exited);
} else if (import.meta.main) {
  const args = process.argv.slice(2), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const type = args.find((a) => !a.startsWith("--"))!, level = (opt("level") ?? "normal") as Level, puzzle = dealFor(type, level, Number(opt("deal") ?? 0));
  const browser = await launch(), o = await openRound(browser, type, puzzle, level, [390, 844], 1), { page, cdp } = o, lines: string[] = [];
  await page.getByRole("button", { name: /^Ready/ }).first().click();
  await page.locator("[data-game-stage]").first().waitFor();
  await rest(1200);
  const send = (kind: string, pts: any[]) => cdp.send("Input.dispatchTouchEvent", { type: kind as never, touchPoints: pts }).then(() => undefined);
  const short = (s: string) => (s.length > 70 ? `${Bun.hash(s).toString(36).slice(0, 7)}` : s);
  const t: Touch = {
    page, puzzle,
    at: async (sel, n = 0, dx = 0, dy = 0) => { const b = await page.locator(sel).nth(n).boundingBox(); if (!b) throw new Error(`nothing at ${sel} ${n}`); return { x: b.x + b.width / 2 + dx, y: b.y + b.height / 2 + dy }; },
    tap: async (p, hold = 50) => { await send("touchStart", [{ ...p, id: 1 }]); await rest(hold); await send("touchEnd", []); },
    drag: async (pts, ms) => {
      await send("touchStart", [{ ...pts[0]!, id: 1 }]);
      const steps = Math.max(1, Math.round(ms / 16));
      for (let i = 1; i <= steps; i++) {
        const at = (i / steps) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(at)), u = at - j, a = pts[j]!, b = pts[j + 1]!;
        await send("touchMove", [{ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, id: 1 }]);
        await rest(14);
      }
      await send("touchEnd", []);
    },
    fingers: send,
    wait: rest,
    read: async (probe) => JSON.stringify(await page.evaluate(probe ?? BOARD)),
    try: async (name, want, gesture, probe, settle = 350) => {
      const before = await t.read(probe);
      await gesture();
      await rest(settle);
      const after = await t.read(probe);
      t.note(`${name}: ${before === after ? "NOTHING CHANGED" : probe ? `${short(before)} -> ${short(after)}` : "the board changed"} (wanted: ${want})`);
      return { before, after };
    },
    note: (l) => { lines.push(l); console.log(l); },
  };
  const file = join(import.meta.dir, "touches", `${type}.ts`);
  if (existsSync(file)) await (await import(file)).default(t);
  else console.log(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-game-stage] button, [data-game-stage] [role=button], [data-game-stage] [data-cell]")].slice(0, 40).map((e) => e.outerHTML.slice(0, 160)).join("\n")));
  if (o.faults.length) lines.push(...o.faults);
  if (!args.includes("--nosave") && lines.length) save(type, "hands", lines);
  await browser.close();
  process.exit(0);
}
