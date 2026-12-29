/**
 * The desktop pass's keyboard probe (24 Dec 2026, docs/audit-dec24/desktop-tv.md). A tool, not a check: every active game's live round in a
 * room at 1440×900 with a mouse, each key pressed once with real key events. For each key: whether the game took it (the key's
 * default was prevented) and how much of the stage's DOM changed in the next 90 ms beyond what changes by itself. The listed keys
 * (desktopKeys.ts) the game does not take, and the keys it takes that are not listed, are printed for a person to read.
 *
 *   bun scripts/shots/desktop-keys-probe.ts [--part=k/n] [--out=<file.jsonl>] [--workers=2] [game ids…]
 */
import { appendFileSync, existsSync } from "node:fs";

import { DESKTOP_KEYS } from "../../src/lib/desktopKeys";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/registry";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, partOf, room, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/desktop-keys.jsonl";
const ids = args.filter((a) => !a.startsWith("--"));
const types = partOf(ids.length ? ids : [...ACTIVE_PUZZLE_TYPES], args);
const KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", ..."abcdefghijklmnopqrstuvwxyz", ..."1234567890", "Shift", "Tab", "Backspace", "-", "+", "Escape", "Enter"];

/** The keys a label names, as KeyboardEvent.key values. */
export function keysOf(label: string): string[] {
  const found = new Set<string>();
  const words: [RegExp, string][] = [[/←/, "ArrowLeft"], [/→/, "ArrowRight"], [/↑/, "ArrowUp"], [/↓/, "ArrowDown"], [/Space/, " "], [/Enter/, "Enter"], [/Backspace/, "Backspace"], [/Esc/, "Escape"], [/Shift/, "Shift"], [/Tab/, "Tab"]];
  for (const [re, key] of words) if (re.test(label)) found.add(key);
  if (/arrows?/i.test(label)) for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) found.add(k);
  if (/A–Z/.test(label)) for (const k of "abcdefghijklmnopqrstuvwxyz") found.add(k);
  const range = /(\d)–(\d)/.exec(label);
  if (range) for (let n = Number(range[1]); n <= Number(range[2]); n++) found.add(String(n));
  for (const token of label.replace(/Space|Enter|Backspace|Esc|Shift|Tab|Hold|hold|Mouse.*|Click.*|Drag.*|Swipe.*|Digits/g, " ").split(/[^A-Za-z0-9]+/))
    if (/^([A-Z0-9]|[A-Z]{3,}|\d{4,})$/.test(token) || token === "WASD") for (const c of token) found.add(c.toLowerCase());
  return [...found];
}

const viewport: ThemeViewport = { name: "1440x900", w: 1440, h: 900, desktop: true };
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-desktop-keys-${(opt("part") ?? "1").replace("/", "-")}`, buildId: "desktop-keys" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const jobs = [...types];
async function work() {
  for (let type = jobs.shift(); type; type = jobs.shift()) {
    try {
      const { context, page } = await openThemeScreen(browser, server.origin, { name: type, mode: "room", plain: true, room: room("in_progress", "puzzle", { players: 2, arcade: true, arcadeType: type, rounds: 3 }), waitMs: 4200 }, viewport);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
      await page.evaluate(() => {
        const w = window as unknown as { __k: { prevented: boolean; dom: number; last: KeyboardEvent | null } };
        w.__k = { prevented: false, dom: 0, last: null };
        window.addEventListener("keydown", (e) => (w.__k.last = e), true);
        const stage = document.querySelector("[data-game-stage]");
        if (stage) new MutationObserver((l) => (w.__k.dom += l.length)).observe(stage, { subtree: true, childList: true, attributes: true, characterData: true });
      });
      const probe = async (key: string | null) => {
        await page.evaluate(() => { const k = (window as unknown as { __k: { dom: number; last: null } }).__k; k.dom = 0; k.last = null; });
        if (key) await page.keyboard.down(key);
        await page.waitForTimeout(60);
        if (key) await page.keyboard.up(key);
        await page.waitForTimeout(30);
        return page.evaluate(() => { const k = (window as unknown as { __k: { dom: number; last: KeyboardEvent | null } }).__k; return { p: k.last?.defaultPrevented ?? false, d: k.dom }; });
      };
      const idle = Math.max((await probe(null)).d, (await probe(null)).d, (await probe(null)).d);
      const took: string[] = [];
      const moved: string[] = [];
      for (const key of KEYS) {
        const r = await probe(key);
        if (r.p) took.push(key);
        if (r.d > idle + 1) moved.push(key);
      }
      const listed = (DESKTOP_KEYS[type as never] as readonly (readonly [string, string])[] | undefined)?.flatMap(([k]) => keysOf(k)) ?? [];
      const dead = listed.filter((k) => !took.includes(k) && !moved.includes(k));
      const unlisted = took.filter((k) => !listed.includes(k) && k !== "Tab");
      appendFileSync(out, `${JSON.stringify({ type, idle, listed, took, moved, dead, unlisted, errors })}\n`);
      console.log(`${type}: dead [${dead.join(" ")}] unlisted [${unlisted.join(" ")}]${errors.length ? ` ERR ${errors[0]}` : ""}`);
      await context.close();
    } catch (error) {
      console.log(`FAILED ${type}: ${(error as Error).message.slice(0, 200)}`);
    }
  }
}
try {
  await Promise.all(Array.from({ length: Number(opt("workers") ?? 2) }, work));
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
