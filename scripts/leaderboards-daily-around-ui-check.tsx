/**
 * leaderboards-daily-around-ui-check (Stage 7, PR 2, 3 Dec 2026; happy-dom, a few seconds): the Daily board screen
 * opened on you, against a stand-in for the server functions (setLeaderboardFunctionsForChecks). The rules (window, gap,
 * ties, privacy, yesterday's 24 hours) are leaderboards-daily-around-check's (PostgreSQL); here the screen shows exactly
 * what the server sent.
 *
 *  1. The chips read Friends, Top 100, Around you; a placed player's board opens on Around you.
 *  2. Opened on you: the small top 3, "1,412th of 7,318 · top 20%" with the day's status, the column heading Place,
 *     Player, Score, Time over 11 slim rows each with its time used, your row with the gap "4 to pass 1,410th", a
 *     hidden player with no name and nothing to open, a tap opening a visible player's card; one call per board.
 *  3. Yesterday's winner on its chip with the date and score; "joint winners" naming each; a hidden winner as "Hidden
 *     player" opening nothing; no strip when the server sends none.
 *  4. No counted row of your own (or no opened-on-you read): the board opens on the top 100, under the same column
 *     heading, with score then time in their columns; a chosen "Around you" with no row says so, and never switches.
 *  5. A new kind or day opens on you again; Friends keeps its own list under the heading; a guest gets the account card.
 *  6. The styles: tokens only, no text under the caption size, no animation.
 *
 *   bun scripts/leaderboards-daily-around-ui-check.tsx
 */

const failures: string[] = [];
let checks = 0;
const check = (ok: boolean, message: string) => {
  checks++;
  if (!ok) {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const { Window } = await import("happy-dom");
const win = new Window({ url: "https://joulz.uk/", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "HTMLInputElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser", "InputEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
console.error = () => {};
console.warn = () => {};

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { setLeaderboardFunctionsForChecks } = await import("../src/lib/leaderboards/leaderboardsApi");
const screens = await import("../src/components/leaderboards/LeaderboardScreens");

const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
const click = async (el: HTMLElement | null) => act(async () => void el?.click());
const settle = async (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const text = () => document.body.textContent ?? "";

/* ------------------------------------------------------------------ the stand-in */
type Row = Record<string, unknown>;
const card = (frame: string) => ({ avatarId: "captain-joulz", colour: 4, gem: null, cardArt: "card-art.bolt-stripes", frame, nameColour: null, badges: [], title: "rookie" });
const row = (rank: number, value: number, name: string | null, timeMs: number, extra: Row = {}): Row => ({
  rank,
  value,
  timeMs,
  isMe: false,
  isFriend: false,
  hidden: name === null,
  deleted: false,
  name,
  colour: name === null ? null : rank % 32,
  playerNumber: name === null ? null : rank,
  ...(name === null ? {} : { card: card("frame.plain"), tier: "volt" }),
  ...extra,
});
const ME = "Alex_Duelz";
const neighbourhood = () => [
  row(1407, 702, "Pixel_Pilot", 238_000),
  row(1408, 700, "Ollie", 280_000),
  row(1409, 699, null, 242_000),
  row(1410, 697, "Brightwater", 211_000),
  row(1410, 697, "Mo", 211_000),
  row(1412, 694, ME, 252_000, { isMe: true }),
  row(1413, 694, "Fen", 259_000),
  row(1414, 690, "Tilly_B", 178_000),
  row(1415, 688, "Sasha_Kovalenko", 284_000),
  row(1416, 687, "Kestrel_9", 301_000),
  row(1417, 680, "Juniper", 1_199_000),
];
const top3 = () => [row(1, 1184, "Halcyon", 252_000, { card: card("frame.gold") }), row(2, 1176, null, 271_000), row(3, 1171, "Juniper", 245_000)];
type Yesterday = { day: string; frozenAt: string; winners: Row[] } | null;
type Mode = { aroundMissing?: boolean; noMe?: boolean; yesterday?: Yesterday };
const YESTERDAY: Yesterday = { day: "2026-11-06", frozenAt: "2026-11-07T00:30:00.000Z", winners: [row(1, 1192, "Juniper", 231_000)] };
let mode: Mode = {};
const calls: { fn: string; data: Record<string, unknown> }[] = [];
const yesterdayOf = () => (mode.yesterday === undefined ? YESTERDAY : mode.yesterday);
const topPage = (data: Record<string, unknown>) => {
  const base = { exists: true, day: data["day"], kind: "daily_puzzle", players: 7318, final: false, open: true, prevDay: "2026-11-06", nextDay: null, yesterday: yesterdayOf() };
  if (data["scope"] === "friends") return { ...base, rows: [row(1, 1176, "Sam", 271_000, { isFriend: true }), row(2, 694, ME, 252_000, { isMe: true })], me: null, meReason: null };
  return {
    ...base,
    rows: [...top3(), ...Array.from({ length: 97 }, (_, i) => row(4 + i, 1100 - i, `Fill_${i}`, 300_000 + i * 1000))],
    me: mode.noMe ? null : row(1412, 694, ME, 252_000, { isMe: true }),
    meReason: mode.noMe ? "not_played" : null,
  };
};
const functions = {
  dailyTopBoardFn: (async ({ data }: { data: Record<string, unknown> }) => {
    calls.push({ fn: "daily", data });
    return { ok: true, page: topPage(data) };
  }) as never,
  dailyAroundBoardFn: (async ({ data }: { data: Record<string, unknown> }) => {
    calls.push({ fn: "around", data });
    const base = { exists: true, day: data["day"], kind: "daily_puzzle", players: 7318, final: false, open: true, prevDay: "2026-11-06", nextDay: null, yesterday: yesterdayOf() };
    if (mode.noMe) return { ok: true, page: { ...base, rows: [], top: top3(), me: null, meReason: "not_played", gap: null } };
    return { ok: true, page: { ...base, rows: neighbourhood(), top: top3(), me: row(1412, 694, ME, 252_000, { isMe: true }), meReason: null, gap: { points: 4, rank: 1410 } } };
  }) as never,
};
const install = () => {
  const { dailyAroundBoardFn, ...rest } = functions;
  setLeaderboardFunctionsForChecks(mode.aroundMissing ? rest : { ...rest, dailyAroundBoardFn });
};

async function mount(ui: React.ReactElement) {
  document.body.innerHTML = "";
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  await act(async () => root.render(ui));
  await settle(60);
  return root;
}
const screen = (props: Record<string, unknown> = {}) =>
  React.createElement(screens.DailyBoardScreen, { onBack: () => {}, isAccount: true, kind: "puzzle", day: "2026-11-07", today: "2026-11-07", ...props });
const heading = () => $$("[data-board-colh] > span").map((s) => s.textContent).join(",");

/* ------------------------------------------------------------------ 1. the chips, opening on you */
{
  mode = {};
  install();
  calls.length = 0;
  const root = await mount(screen());
  check($$("[data-scope]").map((c) => c.getAttribute("data-scope")).join() === "friends,top100,around", "the chips read Friends, Top 100, Around you");
  check($$("[data-scope]").map((c) => c.textContent).join() === "Friends,Top 100,Around you", "in those words");
  check(calls[0]?.fn === "around" && calls[0].data["kind"] === "puzzle" && calls[0].data["day"] === "2026-11-07" && calls.length === 1, "a placed player's board opens on you, one call");
  check($('[data-scope="around"]')?.getAttribute("aria-pressed") === "true" && $$('[data-scope][aria-pressed="true"]').length === 1, "Around you is the selected chip");

  /* -------------------------------------------------------------- 2. opened on you */
  check($$("[data-board-top3] > li").length === 3, "the small top 3");
  check($("[data-board-meta]")?.textContent === "1,412th of 7,318 · top 20%Closes at midnight", `your place, the field and your share, with the day's status (${$("[data-board-meta]")?.textContent})`);
  check(heading() === "Place,Player,Score,Time" && $("[data-board-colh]")?.getAttribute("data-colh") === "slim", `the column heading: Place, Player, Score, Time (${heading()})`);
  const rows = $$("[data-board-around] li");
  check(rows.length === 11 && rows.every((r) => !!r.querySelector(".lb-time")?.textContent), "11 slim rows, each with its time used");
  const mine = $("[data-board-around] li[data-me]");
  check(mine?.querySelector(".lb-value")?.textContent === "694" && mine?.querySelector(".lb-time")?.textContent === "4:12", "your row: score then time");
  const kids = [...(mine?.querySelector(".lb-slim-in")?.children ?? [])].map((c) => (c as HTMLElement).className);
  check(kids.indexOf("lb-value") >= 0 && kids.indexOf("lb-time") === kids.indexOf("lb-value") + 1 && kids.indexOf("lb-time") === kids.length - 1, "the time is the last column, after the score");
  check($("[data-board-gap]")?.textContent === "4 to pass 1,410th", `the gap line (${$("[data-board-gap]")?.textContent})`);
  check(rows.find((r) => r.querySelector(".lb-time")?.textContent === "19:59") !== undefined, "a long time used reads 19:59");
  const hidden = $("[data-board-around] li[data-hidden-player]");
  check(!!hidden && hidden.textContent?.includes("Hidden player") === true && !hidden.querySelector("[data-open-card]") && !!hidden.querySelector(".lb-time"), "a hidden player: no name, nothing to open, time kept");
  check(text().includes("=1,410"), "a shared place shows as =1,410");
  await click($("[data-board-around] [data-open-card]"));
  await settle();
  check(!!$("[data-card-sheet] [data-player-card]"), "a tap opens the player's card");
  check(calls.length === 1, "cards come with the board (no further call)");

  /* -------------------------------------------------------------- 3. yesterday's winner */
  const y = $("[data-daily-yesterday]");
  check(y?.getAttribute("data-daily-yesterday") === "1" && y.textContent?.includes("Yesterday’s winner") === true && y.textContent.includes("Juniper") && y.textContent.includes("1,192") && y.textContent.includes("Fri 6 Nov"), `yesterday's winner, the date and score (${y?.textContent})`);
  check(!!y?.querySelector("[data-row-chip]") && !!y.querySelector("[data-open-card]"), "on their chip, opening their card");
  root.unmount();
}
{
  mode = { yesterday: { ...YESTERDAY!, winners: [row(1, 1192, "Juniper", 231_000), row(1, 1192, "Fen", 231_000)] } };
  install();
  let root = await mount(screen());
  const y = $("[data-daily-yesterday]");
  check(y?.getAttribute("data-daily-yesterday") === "2" && y.textContent?.includes("Yesterday’s joint winners") === true && y.textContent.includes("Juniper and Fen"), `a shared 1st names each winner (${y?.textContent})`);
  // 4 Dec 2026 (Joe): a tap on joint winners opens every winner's card in one sheet.
  await click(y?.querySelector("[data-open-card]") as HTMLElement | null);
  await settle();
  const sheet = $("[data-winners-sheet]");
  const winners = $$("[data-winners-sheet] [data-winner]");
  check(!!sheet && winners.length === 2 && winners.every((w) => !!w.querySelector("[data-player-card]")), `a tap opens both winners' cards in one sheet (${winners.length})`);
  check((sheet?.textContent ?? "").includes("Yesterday’s joint winners") && (sheet?.textContent ?? "").includes("joint 1st · 1,192"), `the sheet's heading and line (${sheet?.textContent?.slice(0, 80)})`);
  check(!$("[data-card-sheet]"), "not the single card sheet");
  root.unmount();
  mode = { yesterday: { ...YESTERDAY!, winners: [row(1, 1192, "Juniper", 231_000), row(1, 1192, null, 231_000), row(1, 1192, "Fen", 231_000)] } };
  install();
  root = await mount(screen());
  await click($("[data-daily-yesterday] [data-open-card]"));
  await settle();
  const three = $$("[data-winners-sheet] [data-winner]");
  check(three.length === 3 && three[1]!.hasAttribute("data-hidden-player") && (three[1]!.textContent ?? "").includes("Hidden player") && !three[1]!.querySelector("[data-player-card]"), "a hidden joint winner: “Hidden player”, no card, in the sheet with the others");
  const { yesterdayNamesShort } = await import("../src/lib/leaderboards/boards");
  const wThree = { ...YESTERDAY!, winners: [row(1, 1192, "Quintessential_1", 1), row(1, 1192, "Fen", 1), row(1, 1192, null, 1)] } as never;
  const wTwo = { ...YESTERDAY!, winners: [row(1, 1192, "Juniper", 1), row(1, 1192, "Fen", 1)] } as never;
  check(yesterdayNamesShort(wThree) === "Quintessential_1 and 2 others" && yesterdayNamesShort(wTwo) === "Juniper and 1 other" && yesterdayNamesShort(YESTERDAY as never) === "Juniper", "the short line: “Quintessential_1 and 2 others”, “and 1 other”, one winner by name");
  root.unmount();
  mode = { yesterday: { ...YESTERDAY!, winners: [row(1, 1192, null, 231_000)] } };
  install();
  root = await mount(screen());
  const h = $("[data-daily-yesterday]");
  check(h?.hasAttribute("data-hidden-player") === true && h.textContent?.includes("Hidden player") === true && !h.querySelector("[data-open-card]"), "a hidden winner: “Hidden player”, nothing to open");
  root.unmount();
  mode = { yesterday: null };
  install();
  root = await mount(screen());
  check(!$("[data-daily-yesterday]"), "no strip when the server sends none");
  root.unmount();
}

/* ------------------------------------------------------------------ 4. no row of your own */
{
  mode = { noMe: true };
  install();
  calls.length = 0;
  let root = await mount(screen());
  check(calls.map((c) => `${c.fn}:${c.data["scope"] ?? ""}`).join() === "around:,daily:top100", `no counted row: it opens on the top 100 (${calls.map((c) => c.fn).join()})`);
  check($('[data-scope="top100"]')?.getAttribute("aria-pressed") === "true" && heading() === "Place,Player,Score,Time" && $("[data-board-colh]")?.getAttribute("data-colh") === "full", "the top 100 under the same column heading");
  const first = $("[data-leaderboards-screen] > [data-board-list] li");
  const kids = [...(first?.querySelector(".lb-row-in")?.children ?? [])].map((c) => (c as HTMLElement).className);
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 3: the top three shown once): the rows start at 4th, after the podium.
  check(kids.indexOf("lb-time") === kids.indexOf("lb-value") + 1 && first?.querySelector(".lb-time")?.textContent === "5:00", "score then time, in their columns");
  check(!!$("[data-daily-yesterday]"), "yesterday's winner on the top 100 too");
  calls.length = 0;
  await click($('[data-scope="around"]'));
  await settle();
  check(calls.length === 1 && calls[0]?.fn === "around" && text().includes("You’re not on this board") && $('[data-scope="around"]')?.getAttribute("aria-pressed") === "true", "Around you chosen with no row: it says so and stays there");
  root.unmount();
  mode = { aroundMissing: true };
  install();
  calls.length = 0;
  root = await mount(screen());
  check(calls.map((c) => c.fn).join() === "daily" && $('[data-scope="top100"]')?.getAttribute("aria-pressed") === "true" && $$("[data-board-podium] > li").length === 3, "no opened-on-you read (a server without the migration): the top 100 as before");
  root.unmount();
}

/* ------------------------------------------------------------------ 5. kinds, days, friends, guests */
{
  mode = {};
  install();
  calls.length = 0;
  let root = await mount(screen());
  await click($('[data-scope="top100"]'));
  await settle();
  calls.length = 0;
  await click($('[data-kind="arcade"]'));
  await settle();
  check(calls[0]?.fn === "around" && calls[0].data["kind"] === "arcade" && $('[data-scope="around"]')?.getAttribute("aria-pressed") === "true", "a new kind opens on you again");
  calls.length = 0;
  await click($("[data-day-prev]"));
  await settle();
  check(calls[0]?.fn === "around" && calls[0].data["day"] === "2026-11-06", "a new day likewise");
  await click($('[data-scope="friends"]'));
  await settle();
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 3: the top three shown once): two friends are both on the podium; no rows, so no column heading.
  check($$("[data-board-podium] > li").length === 2 && $$("[data-leaderboards-screen] > [data-board-list] li").length === 0 && !$("[data-board-colh]"), "Friends: its own top 2, once");
  root.unmount();
  calls.length = 0;
  root = await mount(screen({ isAccount: false }));
  await click($('[data-scope="friends"]'));
  await settle();
  check(text().includes("Friends boards need an account") && !calls.some((c) => c.data["scope"] === "friends"), "a guest's Friends: the account card, no call");
  root.unmount();
}

/* ------------------------------------------------------------------ 6. the styles */
{
  const fs = await import("node:fs");
  const css = fs.readFileSync("src/polish-layout/leaderboards.css", "utf8");
  const pr2 = css.slice(css.indexOf("Stage 7, PR 2"));
  check(pr2.length > 100 && /\.lb-colh/.test(pr2) && /\.lb-yest/.test(pr2), "the PR 2 styles are there");
  check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(pr2), "tokens only");
  check(!/font-size: (?!var\(--jz-size-(caption|label|body)\))/.test(pr2), "no text smaller than the caption size");
  check(!/animation|@keyframes|sparkle|rainbow/i.test(pr2), "no animation, sparkle or rainbow");
}

console.log(`leaderboards-daily-around-ui-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
