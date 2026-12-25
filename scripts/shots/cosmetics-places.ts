/**
 * The cosmetics audit's pictures (24 Dec 2026, docs/audit-dec24/cosmetics.md): the audit's test account
 * (cosmetics-places-lib.ts) on every screen a bought item should show, at 375 x 667 and 390 x 844, through the screen
 * harness. A tool, not a check.
 *
 *   bun scripts/shots/cosmetics-places.ts [--out=<dir>] [--tag=before] [--only=lobby,podium] [--sizes=375x667,390x844] [--list]
 */
import { existsSync, mkdirSync } from "node:fs";
import type { Page } from "playwright";

import { dailyFixture } from "../daily-fixture";
import { startSafeAreaServer } from "../safe-area-server";
import { passFixture } from "../pass-fixture";
import { YOU_BADGES, YOU_PROGRESS } from "../screens/you-fixture";
import { shopS10Fixture } from "../screens/shop-s10-fixture";
import { ACCOUNT_FIXTURE, CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, TOURNAMENTS_OPEN, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import { nameplateLook } from "../../src/design/identity/nameplate";
import { buildTvView } from "../../src/lib/tv/tv.server";
import { puzzleFor } from "../arcade-viewport-lib";
import { COSMETICS, NAMES, ROOM_CARDS, slotsOf, TV_CARDS, WORN } from "./cosmetics-places-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? "screenshots/cosmetics-places";
const TAG = arg("tag") ?? "before";
const ONLY = arg("only")?.split(",");

type Room = ReturnType<ReturnType<typeof room>>;
type Shot = ThemeScreen & { id: string; tv?: true; also?: { id: string; at: number }[] };

const named = (make: () => Room) => () => {
  const r = make();
  r.players = r.players.map((p, i) => ({ ...p, display_name: NAMES[i] ?? p.display_name, colour: WORN[i]?.colour ?? 0, icon: null })) as never;
  return r;
};
const inRoom = { mode: "room" as const, globals: { __harnessRoomCards: ROOM_CARDS, __harnessCosmetics: COSMETICS } };
const scores = (slot: number, round: number) => 196 - slot * 9 - round;
const six = (status: "waiting" | "in_progress" | "finished", phase: string, more: Record<string, unknown> = {}, count = 6) => named(room(status, phase, { players: count, rounds: status === "waiting" ? 1 : 3, scores, ...more }));

const me = WORN[0]!;
const account = { ...ACCOUNT_FIXTURE, username: NAMES[0], playerNumber: 40, colour: me.colour };
const mine = {
  __harnessNavAccount: account,
  __harnessCustomise: { account, catalogue: [], owned: [], slots: slotsOf(me) },
  __harnessProfile: { badges: YOU_BADGES, progress: YOU_PROGRESS },
  ...TOURNAMENTS_OPEN,
  __harnessTrophies: [
    { eventId: "arena:2026-10-24:2000", kind: "arena", medal: "gold", title: "Evening Arena, 1st", place: 1, awardedAt: 3 },
    { eventId: "score_attack:2026-10-25", kind: "score_attack", medal: "silver", title: "Score Attack, 2nd", place: 2, awardedAt: 2 },
  ],
};
const look = (seat: string) => nameplateLook(ROOM_CARDS.cards[seat]!.card!);
const ratedLooks = { me: look("p1"), them: look("p2") };
const rated = (screen: string): Shot => ({ id: `rated-${screen}`, name: `rated ${screen}`, mode: "rated", plain: true, globals: { __harnessRated: { screen }, __harnessRatedLooks: ratedLooks }, waitMs: 3200 });
const to = (selector: string) => async (page: Page) => {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};

const NOW = Date.UTC(2026, 11, 24, 20, 15, 0);
const iso = (ms: number) => new Date(ms).toISOString();
function tvView(status: string, phase: string, round: number) {
  const types = ["breaker", "hover", "rally", "tilt", "snake", "orbit"];
  const players = NAMES.map((name, i) => ({
    id: `p${i + 1}`, duel_id: "d", player_slot: i + 1, display_name: name, user_id: `u${i + 1}`, public_id: `x${i + 1}`, ready_round: round, intro_ready_round: round,
    muted_by_host: false, last_reaction_at: null, last_seen_at: iso(NOW), status: "active", joined_at: iso(NOW - 600_000), colour: WORN[i]!.colour, icon: null, submitted_round: round,
  }));
  const results = Array.from({ length: round }, (_, r) => players.map((p) => ({ id: `q${p.player_slot}-${r}`, duel_id: "d", player_slot: p.player_slot, round_number: r + 1, score: scores(p.player_slot, r), is_correct: true, ms_remaining: 9000, extra: null, submitted_at: iso(NOW), answer: "" }))).flat();
  const duel = { id: "d", room_code: "ZK4P", status, current_round: round, phase, phase_started_at: iso(NOW - 34_000), round_count: 6, disbanded_at: null, round_order: types, puzzles_public: types.map((t) => puzzleFor(t)), selected_categories: [] };
  return buildTvView(duel as never, players as never, results as never, NOW);
}
const tv = (id: string, status: string, phase: string, round: number, waitMs = 2000): Shot => {
  const view = tvView(status, phase, round);
  return { id: `tv-${id}`, name: `tv ${id}`, mode: "tv" as never, plain: true, tv: true, search: { code: "K7MQ3X" }, globals: { __harnessTv: view, __harnessTvCards: TV_CARDS, __harnessNow: view && "serverNowMs" in view ? view.serverNowMs : NOW }, waitMs };
};

export const SHOTS: Shot[] = [
  { id: "home", name: "home", mode: "home", daily: () => dailyFixture().after, globals: mine, waitMs: 1200 },
  { id: "you", name: "you", mode: "profile", globals: mine, waitMs: 1500 },
  { id: "you-badges", name: "you badges", mode: "profile", globals: mine, waitMs: 900, go: to("[data-you-badges]") },
  { id: "you-trophies", name: "you trophies", mode: "profile", globals: mine, waitMs: 900, go: to("[data-trophy-cabinet], [data-trophy-shelf]") },
  { id: "customise", name: "customise", mode: "customise", plain: true, globals: mine, waitMs: 1200 },
  { id: "games", name: "games", mode: "practice", globals: mine, waitMs: 1500 },
  { id: "lobby", name: "lobby", ...inRoom, room: six("waiting", "starting"), waitMs: 1500 },
  { id: "answer-reveal", name: "answer reveal", ...inRoom, room: six("in_progress", "result", { revealParts: true }), waitMs: 1600, also: [{ id: "round-results", at: 9000 }] },
  { id: "reveal-duel", name: "reveal duel", ...inRoom, room: six("in_progress", "result", { revealParts: true }, 2), waitMs: 1600, also: [{ id: "round-results-duel", at: 9000 }] },
  { id: "standings", name: "standings", ...inRoom, room: six("in_progress", "standings"), waitMs: 2800 },
  { id: "winner", name: "winner", ...inRoom, room: six("in_progress", "winner_reveal", { finalRound: true }), waitMs: 2500, also: [{ id: "winner-late", at: 4000 }] },
  { id: "podium", name: "podium", ...inRoom, room: six("finished", "result"), waitMs: 600, also: [{ id: "podium-rest", at: 4500 }] },
  // Each win celebration alone, a second into its three.
  ...["confetti-pop", "fireworks", "gold-rush", "power-surge", "shockwave", "spotlight"].map((c): Shot => ({
    id: `celebration-${c}`, name: `celebration ${c}`, mode: "room", waitMs: 500, room: six("finished", "result", {}, 2),
    globals: { ...inRoom.globals, __harnessCosmetics: [{ ...COSMETICS[0]!, celebration: `celebration.${c}`, entrance: null }] },
  })),
  // Sixteen in the room: the compact rows.
  { id: "lobby-16", name: "lobby of 16", ...inRoom, room: six("waiting", "starting", {}, 16), waitMs: 1500 },
  { id: "standings-16", name: "standings of 16", ...inRoom, room: six("in_progress", "standings", {}, 16), waitMs: 2800 },
  { id: "final-duel", name: "final duel", ...inRoom, room: six("finished", "result", {}, 2), waitMs: 600, also: [{ id: "final-duel-rest", at: 4500 }] },
  {
    id: "card-sheet", name: "card sheet", ...inRoom, room: six("in_progress", "standings"), waitMs: 1200,
    go: async (page) => {
      await page.waitForTimeout(2000);
      await page.locator("[data-open-card]").nth(2).click();
      await page.locator("[data-card-sheet]").waitFor({ timeout: 10_000 });
    },
  },
  ...["vs-live", "vs-recorded", "header", "match-header", "result-won", "result-promoted", "result-demoted", "reveal"].map(rated),
  { id: "shop", name: "shop", mode: "shop" as never, plain: true, globals: { __harnessShop: shopS10Fixture({ slots: slotsOf(me) }), __DUELZ_SHOP_TAB__: true }, waitMs: 1500 },
  // Where an item shows, said before it is bought (25 Dec 2026): a card back's try-on sheet, the pass's world themes.
  { id: "shop-card-back", name: "shop card back", mode: "shop" as never, plain: true, globals: { __harnessShop: shopS10Fixture({ slots: slotsOf(me) }), __DUELZ_SHOP_TAB__: true }, waitMs: 1500,
    go: async (page: Page) => {
      await page.locator("[data-shop-shelf='backs'] [data-shop-shelf-item='card-back.royal-damask']").click();
      await page.locator("[data-shop-shows-in]").first().waitFor({ timeout: 10_000 });
      await page.waitForTimeout(700);
    } },
  { id: "pass-world-themes", name: "pass world themes", mode: "pass", plain: true, globals: { __harnessPass: passFixture({ withdrawn: new Set() }) }, waitMs: 800, go: to("[data-pass-level='50']") },
  tv("lobby", "waiting", "starting", 0),
  tv("results", "in_progress", "result", 3),
  tv("standings", "in_progress", "standings", 3),
  tv("winner", "in_progress", "winner_reveal", 6, 4500),
  tv("finished", "finished", "result", 6, 4500),
];

if (import.meta.main) {
  if (process.argv.includes("--list")) {
    console.log(SHOTS.map((s) => s.id).join(" "));
    process.exit(0);
  }
  mkdirSync(OUT, { recursive: true });
  const phones: ThemeViewport[] = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => ({ name: s, w: Number(s.split("x")[0]), h: Number(s.split("x")[1]), scale: 2 }));
  const id = `cosmetics-places-${process.pid}`;
  const server = await startSafeAreaServer({ cacheDir: `node_modules/.vite-${id}`, buildId: id });
  fixThemeClock();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
  try {
    for (const shot of SHOTS.filter((s) => !ONLY || ONLY.includes(s.id)))
      for (const size of shot.tv ? [{ name: "1920x1080", w: 1920, h: 1080, scale: 1, desktop: true } as ThemeViewport] : phones) {
        try {
          const { context, page } = await openThemeScreen(browser, server.origin, shot, size);
          const file = (name: string) => `${OUT}/${name}-${size.name}-${TAG}.png`;
          await page.screenshot({ path: file(shot.id) });
          for (const more of shot.also ?? []) {
            await page.waitForTimeout(more.at);
            await page.screenshot({ path: file(more.id) });
          }
          await context.close();
          console.log(`${shot.id} ${size.name}`);
        } catch (error) {
          console.log(`FAILED ${shot.id} ${size.name}: ${String((error as Error).message).split("\n")[0]}`);
        }
      }
  } finally {
    await browser.close();
    await server.close();
  }
  process.exit(0);
}
