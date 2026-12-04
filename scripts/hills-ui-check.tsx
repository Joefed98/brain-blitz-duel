/**
 * hills-ui-check (Stage 7, PR 6, 4 Dec 2026; happy-dom, a few seconds): King of the Hill's screens against a stand-in
 * for the server functions (setHillFunctionsForChecks). The rules (who counts, the order, privacy) are hills-check's
 * (PostgreSQL); here the screens show exactly what the server sent.
 *
 *  1. A tile's king: one king, never "and others", the avatar with a small crown and no name (Joe, 4 Dec 2026: no name
 *     is ever cut, and 16 characters can't fit a tile); your own ringed; a hidden king a plain disc; the description
 *     names the king; the catalogue draws one only on games with a king.
 *  2. A game's hill: Expert, this week's hill deal and when it ends, the rule, the king's card with "1st · 196 · 0:48",
 *     the top 5 with times, your best when it's outside the top 5, the tie-break once, the play button; a hidden king
 *     with no card and nothing to open; an empty hill; a failed read.
 *  3. A hill run's line, at the top of the game's hill after Back: crowned, counted with the place, the first try's
 *     rule, the week over, a guest's run that would have taken the hill (Save opens the save-your-progress sheet), and
 *     nothing for a guest's run that wouldn't.
 *  4. Wiring: the game page draws the panel only for a game with a hill, with the last hill run's line; the hill's Play
 *     deals the hill; Play again plays the hill again only on arcade hills; nothing hill-related on the reveal (Joe, 4 Dec
 *     2026: nothing there may make the board smaller); names in the rows and on the king's card fit, never "…" (the
 *     shrinking itself is measured by no-wrap-check in Chromium on 16-character names at 375 px); the styles are tokens
 *     only, with no motion.
 *
 *   bun scripts/hills-ui-check.tsx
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
const { setHillFunctionsForChecks } = await import("../src/lib/leaderboards/hillsApi");
const hills = await import("../src/components/leaderboards/Hills");
const { hillPageFixture, hillKingsFixture } = await import("./hills-fixture");
const { HILL_TEXT } = await import("../src/lib/leaderboards/hills");

const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
const click = async (el: HTMLElement | null) => act(async () => void el?.click());
const settle = async (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const text = (sel = "body") => (document.querySelector(sel)?.textContent ?? "").replace(/\s+/g, " ").trim();

async function mount(ui: React.ReactElement) {
  document.body.innerHTML = "";
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  await act(async () => root.render(ui));
  await settle(60);
  return root;
}

type Mode = { page?: ReturnType<typeof hillPageFixture> | null; fail?: boolean };
let mode: Mode = {};
const calls: string[] = [];
setHillFunctionsForChecks({
  hillBoardFn: (async ({ data }: { data: { game: string } }) => {
    calls.push(`board:${data.game}`);
    if (mode.fail) return { ok: false, reason: "error", message: "We couldn’t load the hill. Try again in a moment." };
    return { ok: true, page: mode.page ?? hillPageFixture(data.game, { empty: true }) };
  }) as never,
  hillKingsFn: (async () => ({ ok: true, week: "2026-11-30", kings: hillKingsFixture() })) as never,
});

/* ------------------------------------------------------------------ 1. a tile's king */
{
  const kings = hillKingsFixture();
  const mine = kings.find((k) => k.row.isMe)!;
  const hidden = kings.find((k) => k.row.hidden)!;
  const named = kings.find((k) => !k.row.isMe && !k.row.hidden)!;
  let root = await mount(React.createElement(hills.HillKingPill, { row: named.row }));
  check($$("[data-hill-king]").length === 1 && $("[data-hill-king]")?.getAttribute("data-hill-king") === "player", "one king");
  check(!/other/i.test(text()), "never \"and others\"");
  check(text("[data-hill-king]") === "" && !$("[data-hill-king] [data-ellipsis]"), `no name on the tile (${text("[data-hill-king]")})`);
  check(!!$("[data-hill-king] [data-row-chip='card']"), "the king's avatar");
  check(!!$("[data-hill-king] .hl-king-crown [data-jz='level-crown']"), "a small crown on it");
  root.unmount();
  root = await mount(React.createElement(hills.HillKingPill, { row: mine.row }));
  check($("[data-hill-king]")?.getAttribute("data-hill-king") === "you" && text("[data-hill-king]") === "", "your own: ringed, no name");
  root.unmount();
  root = await mount(React.createElement(hills.HillKingPill, { row: hidden.row }));
  check($("[data-hill-king]")?.getAttribute("data-hill-king") === "hidden" && text("[data-hill-king]") === "" && !!$("[data-hidden-disc]"), "a hidden king: a plain disc");
  root.unmount();
  check(hills.hillKingWords(named.row) === `King of the Hill this week: ${named.row.name}` && hills.hillKingWords(mine.row) === "King of the Hill this week: you", "the tile's description names the king");

  const { GamesCatalogue } = await import("../src/components/games/GamesCatalogue");
  const map = new Map(kings.map((k) => [k.game, k.row]));
  root = await mount(
    React.createElement(GamesCatalogue, {
      progress: null,
      query: "",
      onQuery: () => {},
      searchOpen: false,
      view: "all",
      onView: () => {},
      hidden: [],
      tileStyle: null,
      onOpen: () => {},
      kings: map,
    }),
  );
  const withKing = $$("[data-hill-king-of]").map((el) => el.getAttribute("data-hill-king-of"));
  check(withKing.length === new Set(kings.map((k) => k.game)).size && withKing.every((g) => map.has(g!)), `the catalogue draws a pill only on games with a king (${withKing.join(",")})`);
  check($$("[data-practice-game]").every((tile) => tile.querySelectorAll("[data-hill-king]").length <= 1), "never more than one king a tile");
  root.unmount();
}

/* ------------------------------------------------------------------ 2. a game's hill */
{
  mode = { page: hillPageFixture("tubes") };
  let played = 0;
  let root = await mount(React.createElement(hills.HillPanel, { game: "tubes", onPlay: () => void played++ }));
  check(calls.includes("board:tubes"), "one read for the game's hill");
  check(text(".hl-title") === "King of the Hill" && !!$("[data-hill-panel] [data-jz='level-mark']") && /Expert/.test(text(".hl-head")), "King of the Hill, Expert");
  check(/^This week’s hill deal · ends in \d+ (d|h|min)/.test(text("[data-hill-sub]")), `this week's hill deal and when it ends (${text("[data-hill-sub]")})`);
  check(text("[data-hill-rule-line]") === HILL_TEXT.rule.first, "a puzzle: your first try counts");
  check(!!$("[data-hill-king-card] [data-player-card]") && text("[data-hill-king-caption]") === "1st · 196 · 0:48", `the king's card, "1st · 196 · 0:48" (${text("[data-hill-king-caption]")})`);
  const rows = $$("[data-hill-panel] > [data-board-around] li");
  check(rows.length === 5 && /0:48/.test(rows[0]?.textContent ?? "") && /0:53/.test(rows[1]?.textContent ?? ""), "the top 5 with their times");
  check(!!$("[data-board-colh]") && /Time/.test(text("[data-board-colh]")), "headed Place, Player, Score, Time");
  check(!!$("[data-hill-yours] li[data-me]") && /1:11/.test(text("[data-hill-yours]")), "your best, outside the top 5, under it");
  const named = $$("[data-hill-panel] li .lb-slim-text");
  check(named.length === 6 && named.every((el) => el.hasAttribute("data-fit-name") && !el.hasAttribute("data-ellipsis")), "every row's name fits (shrinks), never \"…\"");
  const cardName = $("[data-hill-king-card] [data-card-name]");
  check(!!cardName?.hasAttribute("data-fit-name") && !cardName.hasAttribute("data-ellipsis") && /WarMachineMMXXVI/.test(cardName.textContent ?? ""), "the king's card fits its name (16 characters), never \"…\"");
  check(!$("[data-hill-run]"), "no run line before a hill run");
  check((text("[data-hill-panel]").match(/Ties go to the faster finish/g) ?? []).length === 1, "the tie-break written out once");
  await click($("[data-hill-play]"));
  check(played === 1 && text("[data-hill-play]") === "Play this week’s hill deal", "the play button plays the hill");
  await click($("[data-hill-king-card] [data-open-card]"));
  check(!!$("[data-card-sheet] [data-player-card]"), "the king's card opens");
  root.unmount();

  mode = { page: hillPageFixture("pool", { hiddenKing: true, meInside: true }) };
  root = await mount(React.createElement(hills.HillPanel, { game: "pool", onPlay: () => {} }));
  check(text("[data-hill-rule-line]") === HILL_TEXT.rule.best, "an arcade game: unlimited tries, your best run counts");
  const king = $("[data-hill-king-card]");
  check(!!king?.hasAttribute("data-hidden-player") && /Hidden player/.test(king.textContent ?? "") && !king.querySelector("[data-player-card]") && !king.querySelector("[data-open-card]"), "a hidden king: Hidden player, no card, nothing to open");
  check(!$("[data-hill-yours]") && !!$("[data-hill-panel] li[data-me]"), "you inside the top 5: no separate best");
  root.unmount();

  mode = { page: hillPageFixture("tilt", { empty: true }) };
  root = await mount(React.createElement(hills.HillPanel, { game: "tilt", onPlay: () => {} }));
  check(text("[data-hill-empty]") === HILL_TEXT.none && !$("[data-hill-king-card]") && !!$("[data-hill-play]"), "an empty hill: nobody yet, and the play button");
  root.unmount();

  mode = { fail: true };
  root = await mount(React.createElement(hills.HillPanel, { game: "tilt", onPlay: () => {} }));
  check(/couldn’t load the hill/.test(text("[data-hill-panel]")) && !!$("[data-hill-play]"), "a failed read says so and still offers the hill");
  root.unmount();
}

/* ------------------------------------------------------------------ 3. the run line (on the game's hill) */
{
  mode = { page: hillPageFixture("tubes") };
  const root = await mount(React.createElement(hills.HillPanel, { game: "tubes", onPlay: () => {}, lastRun: { counted: true, king: false, rank: 3 } }));
  const panel = $("[data-hill-panel]");
  const first = panel?.querySelector("[data-hill-run]");
  check(!!first && first === panel?.querySelector(".hl-head")?.nextElementSibling && /3rd/.test(first.textContent ?? ""), "the last hill run's line, at the top of the game's hill");
  root.unmount();
}
{
  const line = async (hill: unknown) => mount(React.createElement(hills.HillRunLine, { hill: hill as never }));
  let root = await line({ counted: true, king: true, crowned: true, rank: 1 });
  check($("[data-hill-run]")?.getAttribute("data-hill-run") === "king" && text("[data-hill-run]") === "You’re King of the Hill", "crowned");
  root.unmount();
  root = await line({ counted: true, king: false, rank: 3 });
  check(text("[data-hill-run]") === "Counted for this week’s hill · 3rd", `counted, with the place (${text("[data-hill-run]")})`);
  root.unmount();
  root = await line({ counted: false, reason: "not_first" });
  check(text("[data-hill-run]") === HILL_TEXT.notFirst, "a second try: only your first counts");
  root.unmount();
  root = await line({ counted: false, reason: "week_over" });
  check(text("[data-hill-run]") === HILL_TEXT.weekOver, "the week over");
  root.unmount();
  root = await line({ counted: false, reason: "guest", wouldTake: true });
  check($("[data-hill-run]")?.getAttribute("data-hill-run") === "guest" && /That beats this week’s king/.test(text("[data-hill-run]")) && /Save your progress to claim the hill/.test(text("[data-hill-run]")), "a guest's run that would have taken the hill");
  await click($("[data-hill-save]"));
  check(!!document.querySelector("[data-save-progress], [data-jz='sheet']"), "Save opens the save-your-progress sheet");
  root.unmount();
  for (const quiet of [{ counted: false, reason: "guest", wouldTake: false }, { counted: false, reason: "flagged" }, { counted: false, reason: "error" }, null]) {
    root = await line(quiet);
    check(!$("[data-hill-run]"), `nothing drawn for ${JSON.stringify(quiet)}`);
    root.unmount();
  }
}

/* ------------------------------------------------------------------ 4. wiring and styles */
{
  const fs = await import("node:fs");
  const practice = fs.readFileSync("src/routes/practice.tsx", "utf8");
  check(/hill=\{\s*hasHill\(pageType\) \? \(\s*<HillPanel\s+game=\{pageType\}\s+lastRun=\{lastHill\?\.game === pageType \? lastHill\.outcome : null\}\s+onPlay=\{\(\) => void load\(pageType, true, HILL_LEVEL, true\)\}\s*\/>\s*\) : null\s*\}/.test(practice), "the game page draws the panel only for a game with a hill, with the last run's line; its Play deals the hill");
  check(/if \(hill\) setLastHill\(\{ game: \(rest as Graded\)\.puzzle\.type, outcome: hill \}\)/.test(practice) && /setLastHill\(null\)/.test(practice), "a graded hill run's outcome is kept for its page, cleared when the page closes");
  check(/\{ hill: true \}/.test(practice) && /hillRun\.current/.test(practice), "a hill run asks for the hill deal");
  check(/hillRun\.current && hillRule\(type\) === "best" \? load\(type, true, HILL_LEVEL, true\) : load\(type, true\)/.test(practice), "Play again plays the hill again only on arcade hills");
  const revealBlock = practice.slice(practice.indexOf('if (stage === "reveal" && graded)'), practice.indexOf("const StageComponent"));
  check(revealBlock.length > 100 && !/[Hh]ill/.test(revealBlock.replace('hillRun.current && hillRule(type) === "best" ? load(type, true, HILL_LEVEL, true) : load(type, true)', "")), "nothing hill-related on the reveal but Play again");
  const reveal = fs.readFileSync("src/components/duel/AnswerReveal.tsx", "utf8");
  check(!/practiceNote|HillRunLine/.test(reveal) && /\{practiceActions \? <PracticeJoules \/> : null\}/.test(reveal), "the reveal is as before (no hill line)");
  const css = fs.readFileSync("src/polish-layout/leaderboards.css", "utf8");
  const hillCss = css.slice(css.indexOf("King of the Hill (Stage 7, PR 6"));
  check(hillCss.length > 100 && !/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(hillCss), "the hill styles use tokens only");
  check(!/font-size: (?!var\(--jz-size-(caption|label|body)\))/.test(hillCss), "no text smaller than the caption size");
  check(!/animation|@keyframes|transition|sparkle|rainbow|glow\b/i.test(hillCss.replace(/no\s+glow or motion/, "")), "no motion, sparkle or glow");
}

setHillFunctionsForChecks(null);
console.log(`hills-ui-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
