/**
 * Comebacks build frames (18 Dec 2026, Joe's review of the comebacks build): real played runs of Ringer, Swish, Flightpath
 * and Swerve in the app, for the 390 × 844 sheets beside their signed galleries (docs/mockups/comebacks-build-1/). A design
 * tool, not a check.
 *
 * Each run opens the game from Practice at the asked level (the device's level choice, `duelz-levels:v1`), reads the dealt
 * seed from the practice deal's response, computes the game's oracle input log for that seed in Node (the same logs the
 * game's own check proves reach 200 through the server's replay) and hands it to the page through the dev-only audit hook
 * (src/lib/arcade/auditInput.ts), so the stage records and grades an ordinary run. The page's clock is faked: once the
 * stage is up it is paused and stepped to each frame's time, so the frames land where they are asked for, with the app's
 * own header (its live score) and controls. The run then plays on to its AnswerReveal, which is shot too: a played run's
 * reveal, never an idle one. 3D views are on (the full tier), as on a capable phone.
 *
 *   bun scripts/shots/comebacks-frames.ts <game> [--level=normal] [--input=oracle|idle|short:<n>|crash]
 *       [--at=name:ms|name:last±ms|name:ev<k>±ms,…] [--reveal] [--size=390x844] [--url=http://127.0.0.1:5191] [--out=.shots/comebacks]
 *
 * --at times are ms from the stage's start (the sim's tick × 1000 / 60, near enough), `last±<ms>` from the input log's last
 * event (win frames whatever the dealt seed) or `ev<k>±<ms>` from its event k (0-based; an arrow in flight). The stage
 * starts its run a little before the clock is paused, so the sim runs up to a couple of seconds ahead of these times:
 * shoot a window of frames and pick.
 * --input: `oracle` (the perfect run), `idle` (no input), `short:<n>` (the oracle's first n throws, balls or arrows, then
 * nothing), `crash` (Swerve: the oracle's ticks with the steering held still, so the ship flies into the field).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { gameDisplayName } from "../../src/lib/duel/gameNames";
import type { PuzzleType } from "../../src/lib/duel/types";
import { flight10OracleRun } from "../flight10-oracle";
import { ringer3OracleEvents } from "../ringer3-oracle";
import { swerve2OracleRun } from "../swerve2-oracle";
import { swOracleRun } from "../swish10-oracle";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const flag = (name: string) => args.includes(`--${name}`);
const game = args.find((a) => !a.startsWith("--")) as PuzzleType | undefined;
const LEVEL = opt("level") ?? "normal";
const INPUT = opt("input") ?? "oracle";
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const OUT = opt("out") ?? ".shots/comebacks";
const [W, H] = (opt("size") ?? "390x844").split("x").map(Number) as [number, number];
/** Frames: `name:ms` from the stage's start, `name:last±ms` from the run's last input, `name:ev<k>±ms` from input k. */
const AT_RAW = (opt("at") ?? "")
  .split(",")
  .filter(Boolean)
  .map((s) => {
    const [name, when] = s.split(":");
    const rel = /^(last|ev(\d+))([+-])(\d+)$/.exec(when!);
    return { name: name!, ev: rel ? (rel[1] === "last" ? -1 : Number(rel[2])) : null, ms: rel ? Number(rel[4]) * (rel[3] === "-" ? -1 : 1) : Number(when) };
  });
const CHROMIUM = process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium";

/** The oracle's log for a dealt seed (the perfect run each game's own check proves). */
function oracle(type: string, seed: number, level: string, rev?: number): ArcadeInputEvent[] {
  if (type === "alleyroll") return ringer3OracleEvents(seed, level as never) ?? [];
  if (type === "bintoss") return swOracleRun(seed, level as never).events;
  if (type === "bullseye") return flight10OracleRun(seed, level as never).events;
  if (type === "swerve") return swerve2OracleRun(seed, level as never, rev).events;
  throw new Error(`no oracle for ${type}`);
}

function inputFor(type: string, seed: number, level: string, rev?: number): ArcadeInputEvent[] {
  if (INPUT === "idle") return [];
  const all = oracle(type, seed, level, rev);
  if (INPUT === "oracle") return all;
  if (INPUT === "crash") return all.map((e) => ({ ...e, a: 0, b: 0, c: 0 }));
  if (INPUT.startsWith("short:")) {
    // The first n shots: Swish and Ringer throw once per event; Flightpath's arrows are a draw (k 1) then a release (k 2).
    const n = Number(INPUT.slice(6));
    if (type === "bullseye") {
      let releases = 0;
      return all.filter((e) => (e.k === 2 ? ++releases <= n : releases < n));
    }
    return all.slice(0, n);
  }
  throw new Error(`unknown --input=${INPUT}`);
}

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

/** The practice deal's puzzle fields from its Seroval body (the object whose keys include "seed"). */
function dealtFields(body: string): Record<string, unknown> | null {
  let found: Record<string, unknown> | null = null;
  const walk = (node: unknown): void => {
    if (found || !node || typeof node !== "object") return;
    const o = node as { p?: { k?: unknown[]; v?: unknown[] } };
    if (o.p && Array.isArray(o.p.k) && Array.isArray(o.p.v) && o.p.k.includes("seed")) {
      found = {};
      o.p.k.forEach((k, i) => ((found as Record<string, unknown>)[String(k)] = (o.p!.v![i] as { s?: unknown })?.s));
      return;
    }
    for (const v of Object.values(node)) walk(v);
  };
  for (const line of body.split("\n")) {
    try {
      walk(JSON.parse(line));
    } catch {
      /* a framed chunk that is not JSON */
    }
  }
  return found;
}

async function main() {
  if (!game) throw new Error("name a game");
  mkdirSync(OUT, { recursive: true });
  const tag = `${game}-${LEVEL}-${INPUT.replace(":", "")}`;
  const browser = await chromium.launch({ executablePath: CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await context.addInitScript(
    ({ type, level }) => {
      const w = window as unknown as Record<string, unknown>;
      w.__DUELZ_3D__ = [type];
      w.__DUELZ_3D_FULL__ = true;
      w.__duelzEffects = "full";
      try {
        localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: "normal", games: { [type]: level } }));
      } catch {
        /* ignore */
      }
    },
    { type: game, level: LEVEL },
  );
  const page: Page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror", String(e.message).split("\n")[0]));
  await page.clock.install();
  let dealt: Record<string, unknown> | null = null;
  await page.route("**/_serverFn/**", async (route) => {
    if (!/practiceGenerate/.test(serverFnName(route.request().url()))) return route.continue();
    const response = await route.fetch({ timeout: 300_000 });
    const body = await response.text();
    dealt = dealtFields(body) ?? dealt;
    return route.fulfill({ response, body });
  });
  await page.goto(`${ORIGIN}/practice?game=${game}`, { waitUntil: "domcontentloaded", timeout: 300_000 });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 300_000 });
  const fields = dealt as Record<string, unknown> | null;
  if (!fields || typeof fields.seed !== "number") throw new Error("no dealt seed read");
  const level = typeof fields.level === "string" ? fields.level : "normal";
  // The dealt stamp (Swerve deals swerveRev 3 since 19 Dec 2026; its oracle flies that field).
  const rev = typeof fields.swerveRev === "number" ? fields.swerveRev : undefined;
  const events = inputFor(game, fields.seed, level, rev);
  console.log(`${gameDisplayName(game)}: seed ${fields.seed}, level ${level}, ${events.length} input events (${INPUT})`);
  await page.evaluate((log) => {
    (window as unknown as { __DUELZ_AUDIT_INPUT__?: unknown }).__DUELZ_AUDIT_INPUT__ = { events: log };
  }, events);
  await page.waitForTimeout(1500);
  await ready.click();
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
  // Freeze the page's clock at the stage's start and step it to each frame.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 20);
  const evMs = (k: number) => Math.round(((events[k < 0 ? events.length - 1 : Math.min(k, events.length - 1)]?.t ?? 0) * 1000) / 60);
  const AT = AT_RAW.map((a) => ({ name: a.name, ms: Math.max(0, a.ev === null ? a.ms : evMs(a.ev) + a.ms) })).sort((a, b) => a.ms - b.ms);
  let at = 0;
  for (const shot of AT) {
    while (at < shot.ms) {
      const step = Math.min(250, shot.ms - at);
      await page.clock.runFor(step);
      at += step;
    }
    await page.waitForTimeout(400);
    const file = join(OUT, `${tag}-${shot.name}.png`);
    await page.screenshot({ path: file });
    console.log(`  ${shot.name} at ${shot.ms} ms → ${file}`);
  }
  if (flag("reveal")) {
    await page.clock.resume();
    const reveal = page.locator("[data-reveal-score], [data-arcade-reveal]").first();
    await reveal.waitFor({ timeout: 240_000 });
    // Past the count-up and its flying figure, so "of 200" reads under the number.
    await page.waitForTimeout(4500);
    const file = join(OUT, `${tag}-reveal.png`);
    await page.screenshot({ path: file });
    const text = await page.locator("[data-reveal-score]").first().innerText().catch(() => "");
    console.log(`  reveal → ${file} (${text.replace(/\s+/g, " ").trim()})`);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
