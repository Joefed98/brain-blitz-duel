/**
 * Review pictures of bans and picks in rooms (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md; a tool, not a check): every phone screen of
 * scripts/screens/room-draft.ts at 375x667 and 390x844, and the room's TV at 1280x720 (each view built by the server's own
 * buildTvView from the same fixture drafts), one sheet each.
 *
 *   bun scripts/shots/room-draft-shots.ts [--out=<dir>] [--only=<name>] [--tv | --phones] [--width=375] [--light]
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

import type { DraftRoomState } from "../../src/lib/duel/roomFormats/draft";
import type { GroupDraftState } from "../../src/lib/duel/roomFormats/groupDraft";
import { buildTvView } from "../../src/lib/tv/tv.server";
import { chromiumPath } from "../arcade-viewport-lib";
import { DEVICE_INIT } from "../device-emulation";
import { startSafeAreaServer } from "../safe-area-server";
import { ROOM_DRAFT_SCREENS } from "../screens/room-draft";
import { duelState, groupState } from "../screens/room-draft-fixture";
import { openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/room-draft-jan2";
const ONLY = args.find((a) => a.startsWith("--only="))?.slice(7);
const LIGHT = args.includes("--light");
const file = (name: string) => name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
mkdirSync(OUT, { recursive: true });

/** Three pages at a time, in order; one that fails is named and left out. */
async function inPool<T>(items: readonly T[], draw: (item: T) => Promise<{ label: string; png: Buffer }>): Promise<{ label: string; png: Buffer }[]> {
  const out: ({ label: string; png: Buffer } | null)[] = items.map(() => null);
  let next = 0;
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let i = next++; i < items.length; i = next++)
        out[i] = await draw(items[i]!).catch((err: Error) => {
          console.log(`  FAIL ${(items[i] as { name: string }).name}: ${err.message.split("\n")[0]}`);
          return null;
        });
    }),
  );
  return out.filter((f) => f !== null);
}

async function sheet(frames: { label: string; png: Buffer }[], perRow: number, width: number, to: string): Promise<void> {
  if (!frames.length) return;
  const imgs = await Promise.all(frames.map((f) => loadImage(f.png)));
  const [gap, label] = [20, 34];
  const height = (width * imgs[0]!.height) / imgs[0]!.width;
  const rows = Math.ceil(imgs.length / perRow);
  const c = createCanvas(gap + perRow * (width + gap), Math.round(gap + rows * (height + label + gap)));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#04060C";
  ctx.fillRect(0, 0, c.width, c.height);
  imgs.forEach((img, i) => {
    const [x, y] = [gap + (i % perRow) * (width + gap), gap + Math.floor(i / perRow) * (height + label + gap)];
    ctx.fillStyle = "#EEF2FF";
    ctx.font = "600 17px sans-serif";
    ctx.fillText(frames[i]!.label, x, y + 22);
    ctx.drawImage(img, x, y + label, width, height);
  });
  writeFileSync(`${OUT}/${to}`, c.toBuffer("image/jpeg", 88));
}

const ROOM = "d0000000-0000-4000-8000-000000000001";
const NAMES = ["Maya", "Ali", "Sam", "Kit", "Jo", "Priya", "Rowan", "Tamsin", "Bilal", "Nkechi", "Oskar", "Freya", "Dev", "Bartholomew_Smit", "Lu", "Hana"];
function tvView(phase: string, draft: DraftRoomState | GroupDraftState, count: number, atMs: number) {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const games = "group" in draft ? (draft.lineup?.map((l) => l.game) ?? draft.shown) : draft.decider ? [...draft.picked, draft.decider] : draft.pool;
  const players = NAMES.slice(0, count).map((name, i) => ({
    id: `p${i + 1}`, duel_id: ROOM, player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: 0, intro_ready_round: 0,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(now), status: "active", joined_at: iso(now - 600_000), colour: (i * 3) % 32, icon: null, submitted_round: 0,
  }));
  const duel = {
    id: ROOM, room_code: "ZK4P", status: "in_progress", current_round: 1, phase, phase_started_at: iso(now - atMs), round_count: games.length, disbanded_at: null, format_state: { draft },
    round_order: games, puzzles_public: [], selected_categories: ["word", "pattern", "logic", "retro", "action", "rounds:6", "groups:2", "extra:draft"],
  };
  return buildTvView(duel as never, players as never, [], now);
}
const TV: { name: string; view: () => unknown }[] = [
  { name: "tv, two, a ban", view: () => tvView("draft", duelState("ban"), 2, 1_000) },
  { name: "tv, two, a pick", view: () => tvView("draft", duelState("pick"), 2, 1_000) },
  { name: "tv, two, the line-up", view: () => tvView("draft_reveal", duelState("done"), 2, 60_000) },
  { name: "tv, sixteen, everyone bans", view: () => tvView("draft", groupState("ban", 16), 16, 1_000) },
  { name: "tv, sixteen, the bans are in", view: () => tvView("draft", groupState("out", 16), 16, 60_000) },
  { name: "tv, sixteen, everyone picks", view: () => tvView("draft", groupState("pick", 16), 16, 1_000) },
  { name: "tv, sixteen, the line-up", view: () => tvView("draft_reveal", groupState("done", 16), 16, 60_000) },
  { name: "tv, sixteen, twelve rounds", view: () => tvView("draft_reveal", groupState("done", 16, { drawn: 6 }), 16, 60_000) },
  { name: "tv, three, no averages yet", view: () => tvView("draft", groupState("ban", 3, { noScout: true, locked: 1 }), 3, 1_000) },
];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-room-draft-shots", buildId: "room-draft-shots" });
const browser = await chromium.launch({ executablePath: chromiumPath() });
try {
  if (!args.includes("--tv"))
    for (const [w, h] of ([[375, 667], [390, 844]] as const).filter(([x]) => !args.some((a) => a.startsWith("--width=")) || args.includes(`--width=${x}`))) {
      const screens = ROOM_DRAFT_SCREENS().filter((x) => !ONLY || x.name.includes(ONLY));
      const frames = await inPool(screens, async (s) => {
        const label = s.name.replace("room draft: ", "");
        const { context, page } = await openThemeScreen(browser, server.origin, s, { name: `${w}x${h}`, w, h, scale: 2 }, async (c) => {
          if (LIGHT) await c.addInitScript(() => localStorage.setItem("duelz-theme", "light"));
        });
        const png = await page.screenshot();
        writeFileSync(`${OUT}/${w}x${h}-${file(label)}.png`, png);
        await context.close();
        return { label, png };
      });
      await sheet(frames, 5, 375, `sheet-${w}x${h}.jpg`);
      console.log(`  ${frames.length} phone screens at ${w}x${h}`);
    }
  if (!args.includes("--phones")) {
    const frames = await inPool(TV.filter((x) => !ONLY || x.name.includes(ONLY)), async (t) => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
      await context.addInitScript(DEVICE_INIT);
      await context.addInitScript((v) => {
        const w = window as unknown as Record<string, unknown>;
        w["__harness"] = { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "K7MQ3X" } };
        w["__harnessTv"] = v;
      }, t.view() as never);
      const page = await context.newPage();
      await page.goto(`${server.origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
      // A fresh view once the page is up, so the clock shows the step's first seconds.
      await page.evaluate((v) => ((window as unknown as { __harnessTv?: unknown }).__harnessTv = v), t.view() as never);
      await page.waitForSelector('[data-tv-moment="draft"]', { timeout: 30_000 });
      await page.waitForTimeout(2_200);
      const png = await page.screenshot();
      writeFileSync(`${OUT}/${file(t.name)}-1280x720.png`, png);
      await context.close();
      return { label: t.name, png };
    });
    await sheet(frames, 2, 900, "sheet-tv-1280x720.jpg");
    console.log(`  ${frames.length} TV frames at 1280x720`);
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
