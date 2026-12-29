/**
 * The TV half of the desktop and TV audit (docs/audit-dec24/desktop-tv.md): the /tv route on the safe-area harness.
 *   --what=moments  every room moment for --players=2,6,16 at --sizes=1280x720,1440x900,1920x1080
 *   --what=intro    every active game's intro moment at 1920×1080
 *   --what=replay   the round's scores with the winner's replay, for every active game with a stored run (the latest one
 *                   in scripts/fixtures/replay-runs.json); a puzzle with none uses its Practice demo's or a blank answer
 *   --what=lost     a live round, then the TV's requests failing for 45 s
 * Each shot also reports text under 28 px on the 1920×1080 stage, text cut by its box, and page errors (tv.jsonl).
 *
 *   bun scripts/shots/desktop-tv-games.ts --what=intro --out=<dir> [--part=k/n] [ids…]
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { chromium, type Page } from "playwright";

import { bundledIntroDemo } from "../../src/lib/duel/bundledDemos";
import { ACTIVE_PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { pickIntroDemo, type IntroDemoRow } from "../../src/lib/duel/introDemo.functions";
import { buildTvView } from "../../src/lib/tv/tv.server";
import { tvStageScale } from "../../src/lib/tv/tvLayout";
import { chromiumPath, puzzleFor } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const what = opt("what", "moments") as "moments" | "intro" | "replay" | "lost";
const out = opt("out", "screenshots/desktop-tv-audit");
const [partK, partN] = opt("part", "1/1").split("/").map(Number) as [number, number];
const sizes = opt("sizes", what === "moments" ? "1280x720,1440x900,1920x1080" : "1920x1080").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const counts = opt("players", what === "moments" ? "2,6,16" : "6").split(",").map(Number);
const ids = args.filter((a) => !a.startsWith("--"));
const types = (ids.length ? ids : (ACTIVE_PUZZLE_TYPES as string[])).filter((_, i) => i % partN === partK - 1);
const RUNS = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: Record<string, unknown>; answer: string; score: number | string }[] }).runs;

const NAMES = ["Me", "Ali", "Bartholomew_Smit", "Kit", "Jo", "Priya", "Rowan", "Tamsin", "Bilal", "Nkechi", "Oskar", "Freya", "Dev", "Another long player na", "Lu", "Hana"];
const iso = (ms: number) => new Date(ms).toISOString();
const ROOM = "d0000000-0000-4000-8000-000000000001";
type Spec = { status: string; phase: string; round: number; at: number; show: string; finished?: (slot: number) => number };

function view(s: Spec, startedAt: number, count: number, order: string[]) {
  const names = NAMES.slice(0, count);
  const finished = s.finished ?? (() => s.round);
  const now = Date.now();
  const players = names.map((name, i) => ({
    id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: s.round,
    intro_ready_round: s.round, muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 600_000),
    colour: (i * 3) % 32, icon: null, submitted_round: finished(i + 1),
  }));
  const results: unknown[] = [];
  for (let r = 1; r <= order.length; r++)
    for (let p = 1; p <= count; p++)
      if (r < s.round || (r === s.round && finished(p) >= r))
        results.push({ id: `q${p}-${r}`, duel_id: ROOM, player_slot: p, round_number: r, score: p === 2 && r === s.round ? 183 : 40 + ((p * 37 + r * 53) % 130), is_correct: true, ms_remaining: 9000, extra: null, answer: "", created_at: iso(now) });
  const duel = {
    id: ROOM, room_code: "ZK4P", status: s.status, current_round: s.round, phase: s.phase, phase_started_at: iso(startedAt), round_count: order.length, disbanded_at: null,
    round_order: order, puzzles_public: order.map((t) => puzzleFor(t)), selected_categories: [],
  };
  return buildTvView(duel as never, players as never, results as never, now);
}

const MOMENTS: (Spec & { name: string })[] = [
  { name: "lobby", show: "lobby", status: "waiting", phase: "starting", round: 0, finished: () => 0, at: 1500 },
  { name: "prepare", show: "prepare", status: "in_progress", phase: "starting", round: 1, finished: () => 0, at: 4200 },
  { name: "title", show: "title", status: "in_progress", phase: "round_title", round: 3, finished: () => 2, at: 1400 },
  { name: "intro", show: "intro", status: "in_progress", phase: "intro", round: 3, finished: () => 2, at: 8000 },
  { name: "live", show: "live", status: "in_progress", phase: "puzzle", round: 3, finished: (p) => (p === 2 || p === 5 ? 3 : 2), at: 41_000 },
  { name: "timesup", show: "reveal", status: "in_progress", phase: "reveal", round: 3, at: 1500 },
  { name: "scores", show: "round", status: "in_progress", phase: "result", round: 3, at: 4200 },
  { name: "standings", show: "standings", status: "in_progress", phase: "standings", round: 3, at: 3200 },
  { name: "held", show: "held", status: "in_progress", phase: "result", round: 6, at: 1500 },
  { name: "drumroll", show: "winner", status: "in_progress", phase: "winner_reveal", round: 6, at: 2200 },
  { name: "landed", show: "winner", status: "in_progress", phase: "winner_reveal", round: 6, at: 9600 },
  { name: "podium", show: "podium", status: "finished", phase: "winner_reveal", round: 6, at: 1500 },
];

async function openTv(page: Page, origin: string, first: unknown): Promise<void> {
  await page.addInitScript((v) => {
    const w = window as unknown as Record<string, unknown>;
    w["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "K7MQ3X" } };
    w["__harnessTv"] = v;
    // The room's live channel stood in, as scripts/shots/tv-show-shots.ts: every seat's running score each 400 ms.
    w["__DUELZ_LIVE_OPENER__"] = {
      open(topic: string) {
        let cb: ((m: { payload?: unknown }) => void) | null = null;
        let timer = 0;
        const from = Date.now();
        const ch = {
          on: (_t: string, _f: unknown, fn: (m: { payload?: unknown }) => void) => ((cb = fn), ch),
          subscribe(done?: (s: string) => void) {
            done?.("SUBSCRIBED");
            if (!topic.startsWith("room-live-")) return;
            timer = window.setInterval(() => {
              for (let k = 1; k <= 16; k++) cb?.({ payload: { k: String(k), t: Date.now(), sc: Math.min(200, 20 + k * 7 + Math.round((Date.now() - from) / 1000)) } });
            }, 400);
          },
          send: async () => "ok",
          stop: () => window.clearInterval(timer),
        };
        return ch;
      },
      close: (ch: { stop(): void }) => ch.stop(),
    };
  }, first as never);
  await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
  await page.waitForSelector("[data-tv-screen]", { timeout: 90_000 });
}

const read = (page: Page, scale: number) =>
  page.evaluate((k) => {
    const small: Record<string, number> = {};
    const cut: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? "").trim();
      const el = n.parentElement;
      if (!text || !el || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      // The size on the 1920×1080 stage: the computed size through every transform over it.
      let m = 1;
      const e = el as HTMLElement;
      if (e.offsetWidth) m = e.getBoundingClientRect().width / e.offsetWidth;
      const px = (parseFloat(getComputedStyle(el).fontSize) * m) / k;
      if (px < 27.5) small[text.slice(0, 40)] = Math.round(px * 10) / 10;
      for (let p: HTMLElement | null = e; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX === "visible" && s.overflowY === "visible") continue;
        const b = p.getBoundingClientRect();
        if (r.right > b.right + 2 || r.left < b.left - 2 || r.bottom > b.bottom + 4 || r.top < b.top - 4) cut.push(`${text.slice(0, 40)} (${p.className.toString().slice(0, 40)})`);
        break;
      }
    }
    return { small, cut: [...new Set(cut)].slice(0, 12), canvases: [...document.querySelectorAll("canvas")].map((c) => { const b = c.getBoundingClientRect(); return `${c.width}x${c.height} in ${Math.round(b.width)}x${Math.round(b.height)}`; }), note: document.querySelector("[data-replay-unavailable]")?.textContent ?? null, still: document.querySelector(".tv-intro-still-in")?.innerHTML.length ?? null };
  }, scale);

/** Hands the TV's poll a view, waits for its moment and `at`, then a picture and the readings. */
async function shoot(page: Page, spec: Spec, count: number, order: string[], file: string, errors: string[]): Promise<void> {
  const startedAt = Date.now() - spec.at + 1200;
  await page.evaluate((v) => ((window as unknown as { __harnessTv?: unknown }).__harnessTv = v), view(spec, startedAt, count, order) as never);
  const type = order[spec.round - 1];
  await page.waitForSelector(`[data-tv-show="${spec.show}"]`, { timeout: 15_000 });
  if (what !== "moments") await page.waitForTimeout(2400);
  const wait = startedAt + spec.at - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  await page.waitForTimeout(700);
  const size = page.viewportSize()!;
  await page.screenshot({ path: `${out}/${file}.jpg`, type: "jpeg", quality: 88 });
  appendFileSync(`${out}/tv.jsonl`, `${JSON.stringify({ file, type, moment: spec.show, count, ...(await read(page, tvStageScale(size.width, size.height))), errors: errors.splice(0) })}\n`);
  console.log(file);
}

/** The intro demos recorded in the repo (scripts/fixtures/*-demos.json), standing in for the saved rows. */
const DEMOS: IntroDemoRow[] = [];
const collect = (v: unknown): void => {
  if (!v || typeof v !== "object") return;
  const row = v as Partial<IntroDemoRow>;
  if (typeof row.game_type === "string" && row.puzzle && row.input_log) DEMOS.push(row as IntroDemoRow);
  else Object.values(v).forEach(collect);
};
if (what === "intro") for (const f of readdirSync("scripts/fixtures").filter((n) => /-demos.*\.json$/.test(n))) collect(JSON.parse(readFileSync(`scripts/fixtures/${f}`, "utf8")));
/** The demo the server would send: a saved row that plays on today's stamp, else the one bundled with the app. */
const demoFor = (type: string) => DEMOS.filter((d) => d.game_type === type).map((d) => pickIntroDemo(type, d, null)).find(Boolean) ?? pickIntroDemo(type, null, bundledIntroDemo(type));

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-tv-games-${what}-${partK}`, buildId: "desktop-tv-games" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
const FIRST: Spec = { status: "waiting", phase: "starting", round: 0, finished: () => 0, at: 0, show: "lobby" };
const SIX = ["breaker", "hover", "rally", "tilt", "snake", "orbit"];
async function page1(size: [number, number], order: string[], count: number) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
  await context.addInitScript(DEVICE_INIT);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  await openTv(page, server.origin, view(FIRST, Date.now(), count, order));
  return { context, page, errors };
}
const setReplay = (page: Page, type: string, round: number) => {
  const run = RUNS.filter((r) => r.type === type).at(-1);
  return page.evaluate((r) => ((window as unknown as { __harnessTvReplay?: unknown }).__harnessTvReplay = r), {
    round, puzzle: run?.puzzle ?? puzzleFor(type), winner: { slot: 2, name: "Ali", score: 183, isCorrect: true, answer: run?.answer ?? "0", extra: null, reactionAvgMs: null, msRemaining: 0 }, runnerUp: 130, answered: 6,
  } as never);
};
try {
  if (what === "moments") {
    const jobs = sizes.flatMap((size) => counts.map((count) => ({ size, count }))).filter((_, i) => i % partN === partK - 1);
    await Promise.all([0, 1, 2].map(async (w) => {
      for (const { size, count } of jobs.filter((_, i) => i % 3 === w)) {
        const { context, page, errors } = await page1(size, SIX, count);
        await setReplay(page, "rally", 3);
        for (const m of MOMENTS) await shoot(page, m, count, SIX, `tv-${m.name}-${count}p-${size.join("x")}`, errors).catch((e) => console.log(`FAILED ${m.name} ${count} ${size}: ${String(e).slice(0, 200)}`));
        await context.close();
      }
    }));
  } else if (what === "lost") {
    const { page, errors } = await page1(sizes[0]!, SIX, counts[0]!);
    const live = MOMENTS.find((m) => m.name === "live")!;
    await shoot(page, live, counts[0]!, SIX, "tv-lost-before", errors);
    await page.evaluate(() => ((window as unknown as { __harnessTvFail?: boolean }).__harnessTvFail = true));
    await page.waitForTimeout(45_000);
    await page.screenshot({ path: `${out}/tv-lost-45s.jpg`, type: "jpeg", quality: 88 });
  } else {
    await Promise.all([0, 1, 2].map(async (w) => {
      const { context, page, errors } = await page1(sizes[0]!, SIX, counts[0]!);
      for (const type of types.filter((_, i) => i % 3 === w)) {
        // Rounds alternate, so a replay already shown is never taken for the next game's.
        const round = 1 + (types.indexOf(type) % 6);
        const order = SIX.map((t, i) => (i === round - 1 ? type : t));
        const spec: Spec = what === "intro"
          ? { status: "in_progress", phase: "intro", round, finished: () => round - 1, at: 6000, show: "intro" }
          : { status: "in_progress", phase: "result", round: Math.min(5, round), at: 5200, show: "round" };
        const at = Math.min(5, round);
        const ord = what === "intro" ? order : SIX.map((t, i) => (i === at - 1 ? type : t));
        try {
          if (what === "replay") {
            await setReplay(page, type, at);
            await page.evaluate((v) => ((window as unknown as { __harnessTv?: unknown }).__harnessTv = v), view({ status: "in_progress", phase: "puzzle", round: at, finished: () => at - 1, at: 9000, show: "live" }, Date.now() - 9000, counts[0]!, ord) as never);
            await page.waitForSelector('[data-tv-show="live"]', { timeout: 15_000 });
          }
          if (what === "intro")
            await page.evaluate(([t, d]) => {
              const h = (window as unknown as { __harness: { demos?: Record<string, unknown> } }).__harness;
              (h.demos ??= {})[t as string] = d;
            }, [type, demoFor(type)] as [string, unknown]);
          await shoot(page, spec, counts[0]!, ord, `tv-${what}-${type}`, errors);
          if (what === "intro") console.log(`  picture: ${await page.evaluate(() => document.querySelector("[data-tv-picture]")?.getAttribute("data-tv-picture") ?? "still")}`);
        } catch (e) {
          console.log(`FAILED ${type}: ${String(e).slice(0, 200)}`);
        }
      }
      await context.close();
    }));
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
