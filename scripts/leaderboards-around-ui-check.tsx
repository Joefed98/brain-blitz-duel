/**
 * leaderboards-around-ui-check (Stage 7, PR 1, 1 Dec 2026; happy-dom, a few seconds): the rating board screen opened on
 * you, against a stand-in for the server functions (setLeaderboardFunctionsForChecks). The rules (window, gap, ties,
 * privacy) are leaderboards-around-check's (PostgreSQL); here the screen shows exactly what the server sent.
 *
 *  1. Friends first: the chips read Friends, Country, Global; an account opens on Friends, a guest on Global.
 *  2. The board opened on you: the small top 3, 11 slim rows (46 px, your own 58 px with the gap "13 to pass 8th"), each
 *     player's stage 6 chip disc, a hidden player as "Hidden player" with a plain disc and nothing to open, a tap opening a visible player's card,
 *     the tier emblem beside a placed player's name, one call per board (cards included).
 *  3. "Top of the board": today's full-card podium and pages of 50, then "Back to you".
 *  4. With no row of your own (or no opened-on-you read) the board opens at the top.
 *  5. Friends, starting small: with few friends, you and an "Add friends" panel that goes to the Friends screen; with
 *     none, the empty board and the panel; the scope never changes on its own.
 *  6. The styles: tokens only, 46 px rows, the gold edge on your row, the text never under the caption size.
 *  7. Category boards (PR 4): the band in the category's token, #1's card heading it once, a hidden #1 with no card.
 *
 *   bun scripts/leaderboards-around-ui-check.tsx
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
const row = (rank: number, value: number, name: string | null, extra: Row = {}): Row => ({
  rank,
  value,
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
  row(4, 1340, "Marmalade_Moth"),
  row(5, 1322, "Pixel_Pilot"),
  row(6, 1301, null),
  row(7, 1295, "Quintessential_1"),
  row(8, 1290, "Sasha_Kovalenko"),
  row(9, 1278, ME, { isMe: true }),
  row(10, 1261, "Kestrel_9"),
  row(11, 1244, "Thunderstruck_22"),
  row(11, 1244, "Mo"),
  row(13, 1205, "Tilly_B"),
  row(14, 1199, "Fen"),
];
const top3 = () => [row(1, 1412, "Halcyon", { card: card("frame.gold") }), row(2, 1388, null), row(3, 1351, "Juniper")];
type Mode = { aroundMissing?: boolean; noMe?: boolean; friends?: number };
let mode: Mode = {};
const calls: { fn: string; data: Record<string, unknown> }[] = [];
const fullPage = (data: Record<string, unknown>) => ({
  ready: true,
  rows: [row(1, 1412, "Halcyon", { card: card("frame.gold") }), row(2, 1388, null), row(3, 1351, "Juniper"), ...Array.from({ length: 47 }, (_, i) => row(4 + i, 1340 - i, `Fill_${i}`))],
  me: mode.noMe ? null : row(9, 1278, ME, { isMe: true }),
  total: data["scope"] === "friends" ? (mode.friends ?? 14) : 4812,
  country: "GB",
});
const functions = {
  ratingBoardFn: (async ({ data }: { data: Record<string, unknown> }) => {
    calls.push({ fn: "rating", data });
    if (data["scope"] === "friends" && mode.friends === 0) return { ok: true, page: { ready: true, rows: [], me: null, total: 0, country: "GB" } };
    return { ok: true, page: fullPage(data) };
  }) as never,
  aroundBoardFn: (async ({ data }: { data: Record<string, unknown> }) => {
    calls.push({ fn: "around", data });
    if (mode.noMe) return { ok: true, page: { ready: true, rows: fullPage(data).rows.slice(0, 11), top: top3(), me: null, gap: null, total: 4812, country: "GB" } };
    if (data["scope"] === "friends" && mode.friends !== undefined) {
      const rows =
        mode.friends === 1
          ? [row(1, 1278, ME, { isMe: true })]
          : [row(1, 1388, "Rowan_K", { isFriend: true }), row(2, 1278, ME, { isMe: true }), row(3, 1230, "Mo", { isFriend: true })].slice(0, Math.max(mode.friends, 0));
      const me = rows.find((r) => r["isMe"]) ?? null;
      return { ok: true, page: { ready: true, rows, top: rows.slice(0, 3), me, gap: me && me["rank"] !== 1 ? { points: 111, rank: 1 } : null, total: rows.length, country: "GB" } };
    }
    return { ok: true, page: { ready: true, rows: neighbourhood(), top: top3(), me: row(9, 1278, ME, { isMe: true }), gap: { points: 13, rank: 8 }, total: data["scope"] === "friends" ? 14 : 4812, country: "GB" } };
  }) as never,
};
const install = () => {
  const { aroundBoardFn, ...rest } = functions;
  setLeaderboardFunctionsForChecks(mode.aroundMissing ? rest : { ...rest, aroundBoardFn });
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
const screen = (props: Record<string, unknown> = {}) => React.createElement(screens.RatingBoardsScreen, { onBack: () => {}, isAccount: true, ...props });

/* ------------------------------------------------------------------ 1. Friends first */
{
  mode = {};
  install();
  calls.length = 0;
  let root = await mount(screen());
  check($$("[data-scope]").map((c) => c.getAttribute("data-scope")).join() === "friends,country,global", "the chips read Friends, Country, Global");
  check(calls[0]?.fn === "around" && calls[0].data["scope"] === "friends" && calls[0].data["board"] === "joulz" && calls[0].data["period"] === "season", "an account opens on Friends, opened on you");
  check($('[data-scope="friends"]')?.getAttribute("aria-pressed") === "true" && $$('[data-scope][aria-pressed="true"]').length === 1, "the Friends chip is the selected one");
  root.unmount();
  calls.length = 0;
  root = await mount(screen({ isAccount: false }));
  check(calls[0]?.fn === "around" && calls[0].data["scope"] === "global", "a guest opens on Global");
  root.unmount();
}

/* ------------------------------------------------------------------ 2. the board opened on you */
{
  mode = {};
  install();
  calls.length = 0;
  const root = await mount(screen({ initial: { scope: "global" } }));
  const rows = $$("[data-board-around] li");
  check(rows.length === 11, `11 rows round you (${rows.length})`);
  const me = $("[data-board-around] li[data-me]");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7: the card band on every board row).
  check(!!me && rows.indexOf(me) === 5 && me.textContent?.includes(ME) === true && !!me.querySelector("[data-you-tag]"), "you in the middle, named, with the band's You tag");
  check($("[data-board-gap]")?.textContent === "13 to pass 8th" && !$("[data-board-around] [data-board-gap]"), "the gap to the next place, over the rows");
  check($$("[data-board-gap]").length === 1, "one gap line");
  const hidden = rows[2]!;
  check(hidden.hasAttribute("data-hidden-player") && hidden.textContent?.includes("Hidden player") === true && !!hidden.querySelector("[data-hidden-disc]") && !hidden.querySelector("[data-open-card]") && hidden.textContent?.includes("1,301") === true && !hidden.querySelector("[data-row-tier]"), "a hidden player: Hidden player, a plain disc, the rating kept, no tier, nothing to open");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7: the card band on every board row).
  check(!!rows[0]?.querySelector('[data-row-band] [data-card-size="band"] [data-card-avatar]') && rows[0]?.querySelector("[data-card-size='band'] [data-card-tier]")?.getAttribute("data-card-tier") === "volt", "a placed player's card band (stage 6's PlayerBand: art, frame, the avatar ringed in its metal) and tier emblem");
  check(!!hidden.querySelector('[data-card-size="disc"][data-tone="neutral"] .jzcard-hidden-disc') && !hidden.querySelector("[data-card-avatar]"), "a hidden player's chip is stage 6's plain neutral disc, no avatar");
  check(!!rows[7]?.querySelector("[data-shared]") && !!rows[8]?.querySelector("[data-shared]"), "a shared place is marked on both rows");
  check(rows.every((r) => !r.querySelector("[data-card-strip]")), "slim rows: no full nameplate strip");
  const top = $$("[data-board-top3] > li");
  check(top.length === 3 && top[1]?.hasAttribute("data-hidden-player") === true && !top[1]?.querySelector("[data-open-card]") && !!top[0]?.querySelector('[data-medal="1"]'), "the small top 3: medals, a hidden player opens nothing");
  check($("[data-board-meta]")?.textContent === "4,812 players" && $("[data-period]")?.textContent === "This season", `the line over the board (${$("[data-board-meta]")?.textContent})`);
  check(!$("[data-board-podium]") && !$("[data-board-list]"), "no full podium or top list while opened on you");
  await click(rows[0]?.querySelector("[data-open-card]") as HTMLElement);
  await settle();
  check(!!$("[data-card-sheet] [data-player-card]") && $("[data-card-sheet]")?.textContent?.includes("Marmalade_Moth") === true, "a tap opens the player's full card");
  await click($("[aria-label='Close card']"));
  await settle(400);
  await click(top[0]?.querySelector("[data-open-card]") as HTMLElement);
  await settle();
  check(!!$('[data-card-sheet] [data-player-card][data-frame="frame.gold"]'), "a tap on the top 3 opens that card too");
  await click($("[aria-label='Close card']"));
  await settle(400);
  check(calls.length === 1 && calls[0]?.fn === "around", `one call for the board, cards included (${calls.map((c) => c.fn).join(", ")})`);

  /* ---------------------------------------------------------------- 3. Top of the board and back */
  await click($('[data-board-view="top"]'));
  await settle();
  check(calls.some((c) => c.fn === "rating" && c.data["scope"] === "global" && !c.data["offset"]) && $$("[data-board-podium] > li").length === 3, "Top of the board: the full-card podium");
  check($$("[data-leaderboards-screen] > [data-board-list] > ol:first-child > li").length === 50 && !!$("[data-board-more]"), "and the top page of 50, with Show more");
  check(!$("[data-board-around]"), "the neighbourhood is gone in the top view");
  await click($('[data-board-view="you"]'));
  await settle();
  check(!!$("[data-board-around]") && calls.filter((c) => c.fn === "around").length === 2, "Back to you opens on you again");
  await click($('[data-board-view="top"]'));
  await settle();
  await click($('[data-scope="country"]'));
  await settle();
  check(!!$("[data-board-around]") && calls.at(-1)?.fn === "around" && calls.at(-1)?.data["scope"] === "country", "a new scope opens on you again");
  await click($('[data-board="arcade"]'));
  await settle();
  check(calls.at(-1)?.fn === "around" && calls.at(-1)?.data["board"] === "arcade", "a new board opens on you");
  root.unmount();
}

/* ------------------------------------------------------------------ 4. opening at the top */
{
  mode = { noMe: true };
  install();
  calls.length = 0;
  let root = await mount(screen({ initial: { scope: "global" } }));
  check(!$("[data-board-around]") && $$("[data-board-podium] > li").length === 3 && calls.some((c) => c.fn === "rating"), "no row of your own: the board opens at the top");
  check(!$('[data-board-view="you"]'), "and offers no Back to you");
  root.unmount();
  mode = { aroundMissing: true };
  install();
  calls.length = 0;
  root = await mount(screen({ initial: { scope: "global" } }));
  check(!$("[data-board-around]") && $$("[data-board-podium] > li").length === 3, "no opened-on-you read (a server without the migration): the board opens at the top");
  root.unmount();
}

/* ------------------------------------------------------------------ 5. Friends, starting small */
{
  mode = { friends: 3 };
  install();
  calls.length = 0;
  let added = 0;
  let root = await mount(screen({ onAddFriends: () => void added++ }));
  check($$("[data-board-around] li").length === 3 && !!$("[data-board-add-friends]") && text().includes("Bring your friends"), "three of you: the board and the Add friends panel");
  await click($("[data-board-add-friends-go]"));
  check(added === 1, "Add friends goes to the Friends screen");
  check($('[data-scope="friends"]') !== null && calls.every((c) => c.data["scope"] === "friends"), "the scope stays Friends");
  root.unmount();
  mode = { friends: 1 };
  install();
  calls.length = 0;
  root = await mount(screen({ onAddFriends: () => {} }));
  check($$("[data-board-around] li").length === 1 && $("[data-board-around] li[data-me]") !== null && !!$("[data-board-add-friends]") && !$("[data-board-gap]"), "no friends: just you, the panel, and no gap at 1st");
  check(calls.every((c) => c.data["scope"] === "friends"), "the scope never switches on its own");
  root.unmount();
  mode = { friends: 0 };
  install();
  calls.length = 0;
  root = await mount(screen({ onAddFriends: () => {} }));
  check(text().includes("No ratings yet") && !!$("[data-board-add-friends]") && calls.every((c) => c.data["scope"] === "friends"), "no friends and no rating: the empty board and the panel, still on Friends");
  root.unmount();
  mode = {};
  install();
  root = await mount(screen());
  check(!$("[data-board-add-friends]"), "with plenty of friends, no panel");
  root.unmount();
}

/* ------------------------------------------------------------------ 6. the styles */
{
  const fs = await import("node:fs");
  const css = fs.readFileSync("src/polish-layout/leaderboards.css", "utf8");
  const stage7 = css.slice(css.indexOf("Stage 7, PR 1"));
  check(/\.lb-slim-in \{[^}]*height: 46px/.test(stage7), "slim rows are 46 px");
  check(/\.lb-slim\[data-me\] \.lb-slim-in \{[^}]*height: 58px/.test(stage7) && /\.lb-slim\[data-me\] \{[^}]*var\(--jz-gold\)/.test(stage7), "your row is 58 px with the gold edge");
  check(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(stage7), "the new styles use tokens only");
  check(!/font-size: (?!var\(--jz-size-(caption|label|body)\))/.test(stage7), "no text smaller than the caption size");
  check(!/animation|@keyframes|sparkle|rainbow/i.test(stage7), "no animation, sparkle or rainbow");
  const list = fs.readFileSync("src/components/leaderboards/BoardList.tsx", "utf8");
  check(/function RowChip\(/.test(list) && (list.match(/<RowChip /g) ?? []).length >= 2 && /<PlayerDisc /.test(list), "one chip function for every slim row and the top 3, drawing stage 6's PlayerDisc");
}

/* ------------------------------------------------------------------ 7. category boards (Stage 7 PR 4, appended 4 Dec 2026) */
{
  mode = {};
  install();
  let root = await mount(screen({ initial: { board: "logic", scope: "global" } }));
  const lead = $('[data-category-lead="logic"]');
  check(!!lead && (lead.getAttribute("style") ?? "").includes("var(--category-logic)"), "a category board's band takes the category's own token (--category-logic)");
  check((lead?.querySelector(".lb-catlead-title")?.textContent ?? "") === "Top Logic players", `the band's title reads "Top Logic players" (${lead?.querySelector(".lb-catlead-title")?.textContent})`);
  check(!!lead?.querySelector('[data-category-first] [data-card-size="band"]') && (lead?.querySelector("[data-category-caption]")?.textContent ?? "") === "1st in Logic" && lead?.querySelector(".lb-value")?.textContent === "1,412", `the #1 player's card band heads it with "1st in Logic" and 1,412 (${lead?.querySelector("[data-category-caption]")?.textContent})`);
  check(!$("[data-board-top3]") && $$("[data-board-around] li").length === 11, "opened on you: the card replaces the small top 3, so #1 shows once");
  await click(lead?.querySelector("[data-category-first] [data-open-card]") as HTMLElement | null);
  check(!!$("[data-card-sheet] [data-player-card]"), "a tap on #1's card opens it");
  root.unmount();
  const realAround = functions.aroundBoardFn as unknown as (a: { data: Record<string, unknown> }) => Promise<{ ok: true; page: { top: Row[] } }>;
  setLeaderboardFunctionsForChecks({
    ...functions,
    aroundBoardFn: (async (a: { data: Record<string, unknown> }) => {
      const answer = await realAround(a);
      return { ...answer, page: { ...answer.page, top: [row(1, 1412, null), ...answer.page.top.slice(1)] } };
    }) as never,
  });
  root = await mount(screen({ initial: { board: "logic", scope: "global" } }));
  const hidden = $("[data-category-first]");
  check(!!hidden && hidden.hasAttribute("data-hidden-player") && (hidden.textContent ?? "").includes("Hidden player") && !hidden.querySelector("[data-player-card]") && !hidden.querySelector("[data-open-card]"), "a hidden #1: \"Hidden player\", no card and nothing to open");
  root.unmount();
  install();
  root = await mount(screen({ initial: { scope: "global" } }));
  check(!$("[data-category-lead]") && !!$("[data-board-top3]"), "the main boards keep the small top 3 and no category band");
  root.unmount();
  mode = { noMe: true };
  install();
  root = await mount(screen({ initial: { board: "sports", scope: "global" } }));
  check(!!$('[data-category-lead="sports"]') && !$("[data-category-first]") && $$("[data-board-podium] > li").length === 3, "the top view: the band's title only, the podium shows #1");
  root.unmount();
  mode = {};
  install();
  root = await mount(React.createElement(screens.CategoryBoards, { isAccount: true, initial: "retro" }));
  const title = $("[data-category-colour]");
  check(title?.getAttribute("data-category-colour") === "retro" && (title.getAttribute("style") ?? "").includes("var(--category-retro)"), "Profile's category boards title takes the category's colour");
  root.unmount();
  const fs = await import("node:fs");
  const css = fs.readFileSync("src/polish-layout/leaderboards.css", "utf8");
  const pr4 = css.slice(css.indexOf("Stage 7, PR 4"));
  check(/\.lb-catlead \{[^}]*var\(--lb-cat\)/.test(pr4) && !/conic-gradient|hue-rotate/.test(pr4), "the band is one colour fading into the page, never a rainbow");
}

console.log(`leaderboards-around-ui-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
