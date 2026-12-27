/**
 * hills-ui-check (Stage 7, PR 6, 4 Dec 2026; happy-dom, a few seconds): King of the Hill's screens against a stand-in
 * for the server functions (setHillFunctionsForChecks). The rules (who counts, the order, privacy) are hills-check's
 * (PostgreSQL); here the screens show exactly what the server sent.
 *
 *  Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
 *  1. No king on the Games tiles (Joe, 4 Dec 2026, for anyone): the catalogue draws no king on any tile, the tile's
 *     description doesn't name one, and the Games tab doesn't read the kings.
 *  2. A game's hill: Expert, this week's hill deal and when it ends, the rule, then its board: the king's row leads it
 *     (their card band, a crown and "King of the Hill", 196, 0:48), then 2nd to 5th with times, your best when it's
 *     outside the top 5, the tie-break once, the play button; a hidden king a plain disc, "Hidden player", nothing to
 *     open; an empty hill; a failed read.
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

/* ------------------------------------------------------------------ 1. no king on the Games tiles */
// Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
{
  const { GamesCatalogue } = await import("../src/components/games/GamesCatalogue");
  const root = await mount(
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
    }),
  );
  check($$("[data-practice-game]").length > 50 && !$("[data-hill-king], [data-hill-king-of], [data-hill-crown]"), "no king on any Games tile");
  root.unmount();
  const fs = await import("node:fs");
  const practice = fs.readFileSync("src/routes/practice.tsx", "utf8");
  const catalogue = fs.readFileSync("src/components/games/GamesCatalogue.tsx", "utf8");
  check(!/HillKingPill|hillKingWords|useHillKings|hillKings/.test(practice + catalogue) && !("HillKingPill" in hills), "the Games tab neither reads the kings nor names one in a tile's description");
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
  const rows = $$("[data-hill-panel] > [data-board-around] li");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
  const kingRow = rows[0];
  check(!!kingRow?.matches("[data-board-row='1'][data-has-card]") && !!kingRow.querySelector("[data-card-size='band']") && !!kingRow.querySelector("[data-hill-crown] [data-jz='level-crown']") && /King of the Hill/.test(kingRow.textContent ?? "") && /196/.test(kingRow.textContent ?? "") && /0:48/.test(kingRow.textContent ?? ""), "the king's row leads the board: their card band, a crown, \"King of the Hill\", 196, 0:48");
  check(rows.length === 5 && /0:48/.test(rows[0]?.textContent ?? "") && /0:53/.test(rows[1]?.textContent ?? ""), "the top 5 with their times");
  check(!!$("[data-board-colh]") && /Time/.test(text("[data-board-colh]")), "headed Place, Player, Score, Time");
  check(!!$("[data-hill-yours] li[data-me]") && /1:11/.test(text("[data-hill-yours]")), "your best, outside the top 5, under it");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7: the card band on every board row).
  const named = $$("[data-hill-panel] li .lb-slim-text, [data-hill-panel] li [data-card-name]");
  check(named.length === 6 && named.every((el) => (el.hasAttribute("data-fit-name") || el.classList.contains("jzcard-fit")) && !el.hasAttribute("data-ellipsis")), "every row's name fits (shrinks), never \"…\"");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
  // Changed with Joe's approval, 4 Dec 2026 (stage 7: the card band on every board row).
  const kingName = kingRow?.querySelector("[data-card-name]");
  check(!!kingName && !kingName.hasAttribute("data-ellipsis") && /WarMachineMMXXVI/.test(kingName.textContent ?? ""), "the king's row fits its name (16 characters), never \"…\"");
  check(!$("[data-hill-run]"), "no run line before a hill run");
  check((text("[data-hill-panel]").match(/Ties go to the faster finish/g) ?? []).length === 1, "the tie-break written out once");
  await click($("[data-hill-play]"));
  check(played === 1 && text("[data-hill-play]") === "Play this week’s hill deal", "the play button plays the hill");
  await click(kingRow?.querySelector("[data-open-card]") as HTMLElement | null);
  check(!!$("[data-card-sheet] [data-player-card]"), "the king's card opens from their row");
  root.unmount();

  mode = { page: hillPageFixture("pool", { hiddenKing: true, meInside: true }) };
  root = await mount(React.createElement(hills.HillPanel, { game: "pool", onPlay: () => {} }));
  check(text("[data-hill-rule-line]") === HILL_TEXT.rule.best, "an arcade game: unlimited tries, your best run counts");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
  const king = $("[data-hill-panel] > [data-board-around] li");
  check(!!king?.matches("[data-board-row='1'][data-hidden-player]") && !!king.querySelector("[data-hidden-disc]") && /Hidden player/.test(king.textContent ?? "") && !!king.querySelector("[data-hill-crown]") && !king.querySelector("[data-player-card]") && !king.querySelector("[data-open-card]"), "a hidden king leads the board: a plain disc, Hidden player, the crown, nothing to open");
  check(!$("[data-hill-yours]") && !!$("[data-hill-panel] li[data-me]"), "you inside the top 5: no separate best");
  root.unmount();

  mode = { page: { ...hillPageFixture("tubes"), tried: true } };
  root = await mount(React.createElement(hills.HillPanel, { game: "tubes", onPlay: () => {} }));
  check(text("[data-hill-rule-line]") === HILL_TEXT.used && !!$("[data-hill-play]"), "the try used: the page says so, and the deal can still be played for practice");
  root.unmount();

  mode = { page: hillPageFixture("tilt", { empty: true }) };
  root = await mount(React.createElement(hills.HillPanel, { game: "tilt", onPlay: () => {} }));
  check(text("[data-hill-empty]") === HILL_TEXT.none && !$("[data-hill-crown]") && !!$("[data-hill-play]"), "an empty hill: nobody yet, and the play button");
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

/* ------------------------------------------------------------------ 3b. the one try (Joe, 27 Dec 2026) */
{
  const { hillShown, noteHillShown } = await import("../src/lib/leaderboards/hillShown");
  noteHillShown("sudoku", "2026-12-21");
  noteHillShown("tubes", "2026-12-21");
  check(hillShown("sudoku", "2026-12-21") && hillShown("tubes", "2026-12-21") && !hillShown("kakuro", "2026-12-21"), "the phone remembers which of this week's deals it has shown");
  check(!hillShown("sudoku", "2026-12-28"), "and starts again with the week");
  const { accountNow, setAccount } = await import("../src/lib/account/accountApi");
  mode = { page: hillPageFixture("tubes") };
  const guestRun = { counted: false, reason: "guest" as const, wouldTake: true };
  const root = await mount(React.createElement(hills.HillPanel, { game: "tubes", onPlay: () => {}, lastRun: guestRun }));
  const reads = calls.length;
  check(accountNow().kind !== "account" && !!$("[data-hill-run='guest']"), "a guest's run offers to save their progress");
  await act(async () => setAccount({ kind: "account", userId: "00000000-0000-4000-8000-000000000001", username: "Saved", colour: 1, playerNumber: 1, founding: false, country: null } as never, "saved@example.test"));
  await settle(60);
  check(calls.length === reads + 1 && !$("[data-hill-run='guest']"), "once it is saved the hill is read again, with their run on it, and the offer goes");
  root.unmount();
}

/* ------------------------------------------------------------------ 4. wiring and styles */
{
  const fs = await import("node:fs");
  const practice = fs.readFileSync("src/routes/practice.tsx", "utf8");
  check(/hill=\{\s*hasHill\(pageType\) \? \(\s*<HillPanel\s+game=\{pageType\}\s+lastRun=\{lastHill\?\.game === pageType \? lastHill\.outcome : null\}\s+onPlay=\{\(\) => void load\(pageType, true, HILL_LEVEL, true\)\}\s*\/>\s*\) : null\s*\}/.test(practice), "the game page draws the panel only for a game with a hill, with the last run's line; its Play deals the hill");
  check(/if \(hill\) setLastHill\(\{ game: \(rest as Graded\)\.puzzle\.type, outcome: hill \}\)/.test(practice) && /setLastHill\(null\)/.test(practice), "a graded hill run's outcome is kept for its page, cleared when the page closes");
  check(/\{ hill: true \}/.test(practice) && /hillRun\.current/.test(practice), "a hill run asks for the hill deal");
  check(/startClock\.current = \(\) => \{[\s\S]{0,700}noteHillShown\(type, ukWeekKey\(Date\.now\(\)\)\);\s*setStartedAt/.test(practice) && /hillDeal && hillShown\(next, ukWeekKey\(Date\.now\(\)\)\) \? \{ shown: true \}/.test(practice), "a one-try deal is noted as shown when its clock starts, and the phone says so when it asks for it again");
  check(/hillRun\.current && hillRule\(type\) === "best" \? load\(type, true, HILL_LEVEL, true\) : load\(type, true\)/.test(practice), "Play again plays the hill again only on arcade hills");
  const revealBlock = practice.slice(practice.indexOf('if (stage === "reveal" && graded)'), practice.indexOf("const clockActive = clockStart"));
  // Changed 24 Dec 2026 (Joe's standing rule): Five Hands' "same deal" button (fiveHandsRev 5, 22 Dec 2026) names the hill run
  // only to stay off it, so that one condition is allowed too (with #932's "no offline result still waiting" in it, 25 Dec 2026); the reveal's part ends where the live round's clock line starts
  // (before: at "const StageComponent", which practice.tsx no longer has).
  check(revealBlock.length > 100 && !/[Hh]ill/.test(revealBlock.replace('hillRun.current && hillRule(type) === "best" ? load(type, true, HILL_LEVEL, true) : load(type, true)', "").replace("SAME_DEAL_TYPES.has(type) && waitingRun === null && !hillRun.current", "")), "nothing hill-related on the reveal but Play again and the same-deal button staying off a hill run");
  // Changed with Joe's approval, 4 Dec 2026 (stage 7 PR 6: King of the Hill off the tiles).
  const gamePage = fs.readFileSync("src/components/games/GamePage.tsx", "utf8");
  check(gamePage.indexOf("{hill}") > gamePage.indexOf("data-game-page-challenges className") && gamePage.indexOf("{hill}") > gamePage.indexOf("data-game-page-play="), "the hill sits at the bottom of the game's page, after Play and the challenges");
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
