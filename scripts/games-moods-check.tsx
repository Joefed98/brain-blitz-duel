/**
 * games-moods-check (stage 10 PR 10.3, 4 Dec 2026; docs/stage10-tab-pages/README.md): the Games page's moods, Game of
 * the week and All by category.
 *
 *   1. The moods (src/lib/games/moods.ts): eight, each active game in exactly one, no retired or unknown game, each
 *      mood holding only the families its line names (so a new game goes in its family's mood).
 *   2. Game of the week (src/lib/games/gameOfTheWeek.ts): the UK week from Monday 00:00 (a Sunday 23:30 UTC in
 *      British Summer Time is already Monday's week), the same game every day of a week, the same on every call,
 *      only playable games, the pool honoured, and every game in turn over the years; the game of the day is never
 *      the week's game, and differs from its old pick only on the days that pick was the week's game.
 *   3. The personal shelves (src/lib/games/personalShelves.ts): Close to a star is a best of 150 to 174 on a level
 *      without its star, nearest first; Not tried yet waits for a first counted play, then samples one game a mood in
 *      turn, never a played game; both hold at most ten.
 *   4. The page (happy-dom, GamesCatalogue): Shelves draws the game of the week as the hero, the personal shelves
 *      only with something to show, then the eight moods in order, every live game on exactly one mood shelf (a
 *      personal shelf's tile named for its shelf, so each game keeps one tile named exactly it), no "…" anywhere;
 *      All draws the Puzzles | Arcade switch with the counts the sides list (51 | 32 today, as the registry's), each
 *      side every one of its games once under its category or group in the catalogue's order, the side remembered;
 *      a mood's "All n" opens All on its first game's side at its family.
 *
 *   bun scripts/games-moods-check.tsx
 */
import { readFileSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES, PUZZLE_REGISTRY, PUZZLE_TYPES, isPlayable, isRetired } from "../src/lib/duel/catalogue";
import { shiftDayKey, ukDayKey } from "../src/lib/duel/daily";
import { gameOfTheDay } from "../src/lib/duel/gameOfTheDay";
import { practiceSideCounts, rememberPracticeSide, PRACTICE_SIDE_KEY } from "../src/lib/duel/practiceSide";
import type { PuzzleType } from "../src/lib/duel/types";
import { catalogueGames, gameTag, homeShelves, shelfSide } from "../src/components/games/gameMeta";
import { fnv1a, gameOfTheWeek, gameOfTheWeekAt, ukWeekKey } from "../src/lib/games/gameOfTheWeek";
import { MOODS, moodOf } from "../src/lib/games/moods";
import { CLOSE_FROM, PERSONAL_SHELF_MAX, closeToStar, notTriedYet } from "../src/lib/games/personalShelves";
import type { PracticeProgressView } from "../src/lib/practice/progress";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const sorted = (list: readonly string[]) => JSON.stringify([...list].sort());

// ------------------------------------------------------------------ 1. the moods
{
  check(MOODS.length === 8, `eight moods (${MOODS.length})`);
  check(new Set(MOODS.map((m) => m.id)).size === MOODS.length && new Set(MOODS.map((m) => m.title)).size === MOODS.length, "each mood has its own id and title");
  const listed = MOODS.flatMap((m) => m.games);
  const twice = listed.filter((t, i) => listed.indexOf(t) !== i);
  check(twice.length === 0, `no game is in two moods${twice.length ? `: ${twice.join(", ")}` : ""}`);
  const missing = ACTIVE_PUZZLE_TYPES.filter((t) => !listed.includes(t));
  check(missing.length === 0, `every active game is in a mood (${ACTIVE_PUZZLE_TYPES.length})${missing.length ? `: not ${missing.join(", ")}` : ""}`);
  const unknown = listed.filter((t) => !(PUZZLE_TYPES as readonly string[]).includes(t));
  check(unknown.length === 0, `every mood game is a real game${unknown.length ? `: not ${unknown.join(", ")}` : ""}`);
  const retired = listed.filter((t) => isRetired(t) || !isPlayable(t));
  check(retired.length === 0, `no retired game is in a mood${retired.length ? `: ${retired.join(", ")}` : ""}`);
  check(MOODS.every((m) => m.games.length > 0 && m.title.trim() !== "" && m.line.trim() !== ""), "every mood has a title, a line and games");
  // Each mood holds the families its line names (moods.ts: a new game goes in its family's mood).
  const FAMILIES: Record<string, string[]> = {
    warmup: ["speed", "attention"],
    think: ["logic"],
    numbers: ["number"],
    shapes: ["pattern"],
    words: ["word"],
    reflex: ["retro", "action", "joulz"],
    steady: ["cards", "strategy", "joulz"],
    gamenight: ["sports"],
  };
  for (const mood of MOODS) {
    const off = mood.games.filter((t) => !(FAMILIES[mood.id] ?? []).includes(gameTag(t).id));
    check(off.length === 0, `${mood.title} holds only ${(FAMILIES[mood.id] ?? []).join(" and ")} games${off.length ? `: not ${off.join(", ")}` : ""}`);
  }
  const counts = MOODS.map((m) => m.games.filter((t) => ACTIVE_PUZZLE_TYPES.includes(t)).length);
  check(counts.reduce((a, b) => a + b, 0) === ACTIVE_PUZZLE_TYPES.length, `the moods hold ${ACTIVE_PUZZLE_TYPES.length} games between them (${counts.join(" + ")})`);
  check(moodOf("numhunt")?.id === "warmup" && moodOf("pool")?.id === "gamenight", "moodOf finds a game's mood");
}

// ------------------------------------------------------------------ 2. Game of the week, and the day's game
{
  check(ukWeekKey("2026-10-26") === "2026-10-26" && ukWeekKey("2026-11-01") === "2026-10-26" && ukWeekKey("2026-11-02") === "2026-11-02", "the week starts on Monday (Mon 26 Oct to Sun 1 Nov 2026)");
  check(ukWeekKey("2027-01-01") === "2026-12-28", "a week across the new year keeps its Monday");
  // Sunday 29 Mar 2026 23:30 UTC is Monday 00:30 in British Summer Time: already the new week.
  check(ukWeekKey(ukDayKey(Date.UTC(2026, 2, 29, 23, 30))) === "2026-03-30", "Sunday 23:30 UTC in summer time is Monday's week in the UK");
  check(ukWeekKey(ukDayKey(Date.UTC(2026, 0, 4, 23, 30))) === "2025-12-29", "Sunday 23:30 UTC in winter is still Sunday's week");
  const monday = "2026-10-26";
  const pick = gameOfTheWeek(monday);
  check(pick !== null && isPlayable(pick) && !isRetired(pick), `the week's game is a playable game (${pick})`);
  check(gameOfTheWeek(monday) === pick, "the same game on every call");
  const days = Array.from({ length: 7 }, (_, i) => shiftDayKey(monday, i));
  check(days.every((d) => gameOfTheWeek(ukWeekKey(d)) === pick), "the same game every day of the week");
  const at = gameOfTheWeekAt(Date.UTC(2026, 9, 29, 12));
  check(at === pick, "gameOfTheWeekAt reads the UK week of the moment");
  const pool = ACTIVE_PUZZLE_TYPES.filter((t) => t !== pick);
  check(gameOfTheWeek(monday, pool) !== pick && pool.includes(gameOfTheWeek(monday, pool)!), "a pool without the week's game picks from the pool");
  const seen = new Set<string>();
  const weeks = 52 * 12;
  let changes = 0;
  let last: string | null = null;
  for (let w = 0; w < weeks; w++) {
    const g = gameOfTheWeek(shiftDayKey("2026-01-05", 7 * w))!;
    seen.add(g);
    if (last !== null && g !== last) changes++;
    last = g;
  }
  check(seen.size === ACTIVE_PUZZLE_TYPES.length, `every game is the game of the week in turn over twelve years (${seen.size} of ${ACTIVE_PUZZLE_TYPES.length})`);
  check(changes > weeks * 0.9, `the game changes from week to week (${changes} of ${weeks - 1})`);

  // The day's game: never the week's; otherwise the old pick (the lowest score over the pool, FNV-1a of day:type).
  const oldPick = (day: string, list: readonly PuzzleType[], skip?: PuzzleType | null): PuzzleType | null => {
    let best: PuzzleType | null = null;
    let bestScore = Infinity;
    for (const type of list) {
      if (!isPlayable(type) || type === skip) continue;
      const score = fnv1a(`${day}:${type}`);
      if (score < bestScore || (score === bestScore && best !== null && type < best)) {
        best = type;
        bestScore = score;
      }
    }
    return best;
  };
  let same = 0;
  let moved = 0;
  let wrong = 0;
  let clash = 0;
  for (let i = 0; i < 3 * 365; i++) {
    const day = shiftDayKey("2026-01-01", i);
    const week = gameOfTheWeek(ukWeekKey(day));
    const today = gameOfTheDay(day);
    if (today === week) clash++;
    const before = oldPick(day, ACTIVE_PUZZLE_TYPES);
    if (before !== week) {
      if (today === before) same++;
      else wrong++;
    } else if (today === oldPick(day, ACTIVE_PUZZLE_TYPES, week)) moved++;
    else wrong++;
  }
  check(clash === 0, `over three years the game of the day is never the game of the week (${clash})`);
  check(wrong === 0 && same > 0, `the day keeps its old pick unless that was the week's game, then takes the next lowest (${same} kept, ${moved} moved, ${wrong} wrong)`);
  // The fixed clock the page screens draw on (Mon 26 Oct 2026): Home's Featured game is unchanged.
  // Proposed for review, 14 Dec 2026: retiring Operator and Brimful makes the fixed day's old pick the week's game.
  check(gameOfTheDay("2026-10-26") === oldPick("2026-10-26", ACTIVE_PUZZLE_TYPES, gameOfTheWeek(ukWeekKey("2026-10-26"))), "on the screens' fixed day the game of the day follows the rule");
  const pooled = ACTIVE_PUZZLE_TYPES.slice(0, 20);
  let pooledClash = 0;
  for (let i = 0; i < 365; i++) {
    const day = shiftDayKey("2026-01-01", i);
    if (gameOfTheDay(day, pooled) === gameOfTheWeek(ukWeekKey(day), pooled)) pooledClash++;
  }
  check(pooledClash === 0, "with a pool, the day skips the week's game from the same pool");
}

// ------------------------------------------------------------------ 3. the personal shelves
const levelEntry = (best: number, star = false) => ({ best, star, starScore: star ? best : null });
const progressOf = (games: PracticeProgressView["games"]): PracticeProgressView => ({ games, stars: 0, gems: [], noteSeen: true, freshStartAt: null });
{
  const all = catalogueGames();
  check(closeToStar(null, all).length === 0 && notTriedYet(null, all).length === 0, "no progress: both personal shelves are empty");
  check(notTriedYet(progressOf({}), all).length === 0, "a player with no counted play has no Not tried yet shelf");
  const p = progressOf({
    sudoku: { classic: levelEntry(168) },
    pool: { easy: levelEntry(174), classic: levelEntry(120) },
    freecell: { hard: levelEntry(150) },
    breaker: { classic: levelEntry(149) },
    skyline: { classic: levelEntry(175, true) },
    tubes: { classic: levelEntry(160, true) },
    kakuro: { classic: levelEntry(190, true), hard: levelEntry(155) },
  });
  const close = closeToStar(p, all);
  check(JSON.stringify(close) === JSON.stringify(["pool", "sudoku", "kakuro", "freecell"]), `Close to a star: a best of ${CLOSE_FROM} to 174 on a level without its star, nearest first (${close.join(",")})`);
  check(!close.includes("breaker") && !close.includes("skyline") && !close.includes("tubes"), "149, a starred 175 and a starred level are not close");
  const many = progressOf(Object.fromEntries(all.slice(0, 30).map((t, i) => [t, { classic: levelEntry(150 + (i % 25)) }])));
  check(closeToStar(many, all).length === PERSONAL_SHELF_MAX, `Close to a star holds at most ${PERSONAL_SHELF_MAX}`);
  const untried = notTriedYet(p, all);
  check(untried.length === PERSONAL_SHELF_MAX && untried.every((t) => !p.games[t]), `Not tried yet: ${PERSONAL_SHELF_MAX} games, none played (${untried.join(",")})`);
  const moodsIn = untried.slice(0, MOODS.length).map((t) => moodOf(t)?.id);
  check(JSON.stringify(moodsIn) === JSON.stringify(MOODS.map((m) => m.id)), `Not tried yet takes one game from each mood in turn (${moodsIn.join(",")})`);
  const allButTwo = progressOf(Object.fromEntries(all.slice(2).map((t) => [t, { classic: levelEntry(100) }])));
  check(sorted(notTriedYet(allButTwo, all)) === sorted(all.slice(0, 2)), "with two games left untried, the shelf holds those two");
  check(notTriedYet(allButTwo, all.slice(1)).every((t) => t !== all[0]), "a game not offered (held back) is never on it");
}

// ------------------------------------------------------------------ 4. the page (happy-dom)
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/practice", width: 390, height: 844 });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "HTMLInputElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser", "InputEvent", "Image", "HTMLCanvasElement"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    const bind = typeof value === "function" && !/^[A-Z]/.test(key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const scrolled: string[] = [];
  (win.HTMLElement.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = function (this: HTMLElement) {
    scrolled.push(this.getAttribute("data-games-group") ?? "");
  };
  console.error = () => {};
  console.warn = () => {};
  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { GamesCatalogue } = await import("../src/components/games/GamesCatalogue");

  const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
  const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
  const settle = async (ms = 30) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
  const attrs = (sel: string, name: string) => $$(sel).map((el) => el.getAttribute(name) ?? "");

  let setViewOut: (v: "shelves" | "all") => void = () => {};
  async function draw(progress: PracticeProgressView | null, start: "shelves" | "all" = "shelves") {
    document.body.innerHTML = "";
    const host = document.createElement("div");
    document.body.appendChild(host);
    function Page() {
      const [view, setView] = React.useState<"shelves" | "all">(start);
      setViewOut = setView;
      return React.createElement(GamesCatalogue, { progress, query: "", onQuery: () => {}, searchOpen: false, view, onView: setView, hidden: [], tileStyle: null, onOpen: () => {} });
    }
    const root = createRoot(host as unknown as Element);
    await act(async () => root.render(React.createElement(Page)));
    await settle(60);
    return root;
  }
  const noEllipsis = (where: string) => check(!/…|\.\.\./.test(document.body.textContent ?? ""), `${where}: no "…" in the page's text`);

  // Shelves, a new player.
  localStorage.clear();
  let root = await draw(null);
  const week = gameOfTheWeekAt(Date.now(), catalogueGames());
  check($("[data-games-hero]")?.getAttribute("data-games-hero") === week, `the hero is this week's game (${week})`);
  check(/Game of the week/.test($("[data-games-hero]")?.textContent ?? "") && !/Game of the day/.test(document.body.textContent ?? ""), "the hero says Game of the week");
  // The whole-app audit's finding 11 (26 Dec 2026): a Logic game's bare "Play" headed the Arcade tab.
  const weekSide = PUZZLE_REGISTRY[week].category === "arcade" ? "arcade" : "puzzle";
  check(($("[data-games-hero-play]")?.textContent ?? "").trim() === `Play ${PUZZLE_REGISTRY[week].name}`, "the hero's button names the game it plays");
  check(($(".gm-hero-family")?.textContent ?? "").endsWith(` ${weekSide}`), "the hero says whether it is a puzzle or an arcade game");
  check(/\.gm-hero \+ \.jz-page-section \{[^}]*border-top: 1px solid/.test(readFileSync("src/polish-layout/games.css", "utf8")), "the hero is ruled off from the chosen side's own shelves");
  check($("[data-games-hero]")?.getAttribute("data-games-hero") !== gameOfTheDay(ukDayKey(Date.now()), catalogueGames()), "the hero is never the game of the day");
  check($$("[data-games-personal]").length === 0, "a new player sees no personal shelves");
  // The front (24 Dec 2026, the platform Final): the switch, a pill per category and per mood; a mood opens its own list.
  const sideMoods = (side: "puzzles" | "arcade") => MOODS.filter((m) => m.games.some((t) => (PUZZLE_REGISTRY[t].category === "arcade") === (side === "arcade")));
  for (const side of ["arcade", "puzzles"] as const) {
    await act(async () => void $(`[data-games-side-option="${side}"]`)?.click());
    await settle(30);
    check(JSON.stringify(attrs("[data-games-shelf]", "data-games-shelf")) === JSON.stringify(sideMoods(side).map((m) => m.id)), `${side}: the moods holding its games, in order (${attrs("[data-games-shelf]", "data-games-shelf").join(",")})`);
    const families = homeShelves().filter((f) => shelfSide(f.id) === side);
    check(JSON.stringify(attrs("[data-games-category]", "data-games-category")) === JSON.stringify(families.map((f) => f.id)), `${side}: a pill for each ${side === "puzzles" ? "category" : "group"}, in order`);
    check(families.every((f) => ($(`[data-games-category="${f.id}"]`)?.textContent ?? "").trim() === `${f.label} · ${f.games.length}`), `${side}: each pill says its name and its count`);
    check(($("[data-games-all]")?.textContent ?? "").trim().startsWith(`All ${practiceSideCounts()[side]}`), `${side}: "All n" says the side's count`);
  }
  check(new Set([...sideMoods("puzzles"), ...sideMoods("arcade")]).size === MOODS.length, "the eight moods between the two sides");
  noEllipsis("The front");
  const inLists: string[] = [];
  for (const mood of MOODS) {
    if (!sideMoods("puzzles").includes(mood)) await act(async () => void $('[data-games-side-option="arcade"]')?.click());
    check(($(`[data-games-shelf="${mood.id}"]`)?.textContent ?? "").trim() === mood.title, `${mood.title}: its pill is named`);
    await act(async () => void $(`[data-games-shelf="${mood.id}"]`)?.click());
    await settle(30);
    const games = attrs(`[data-games-list="${mood.id}"] [data-practice-game]`, "data-practice-game");
    inLists.push(...games);
    check(sorted(games) === sorted(mood.games), `${mood.title}: its list holds exactly its games`);
    check(($(`[data-games-list="${mood.id}"] .gm-shelf-line`)?.textContent ?? "") === mood.line, `${mood.title}: its list shows its line`);
    noEllipsis(mood.title);
    await act(async () => void $("[data-games-back]")?.click());
    await settle(30);
    check($("[data-games-list]") === null && $("[data-games-shelf]") !== null, `${mood.title}: Back to Games shows the front`);
    await act(async () => void $('[data-games-side-option="puzzles"]')?.click());
  }
  check(inLists.length === new Set(inLists).size && sorted(inLists) === sorted(ACTIVE_PUZZLE_TYPES), `every live game is in exactly one mood (${inLists.length})`);

  // A category's pill: All, on its side, at its group.
  await act(async () => void $('[data-games-side-option="arcade"]')?.click());
  scrolled.length = 0;
  await act(async () => void $('[data-games-category="cards"]')?.click());
  await settle(60);
  check($("[data-games-view]")?.getAttribute("data-games-view") === "all", "a category's pill opens All");
  check($("[data-games-side]")?.getAttribute("data-games-side") === "arcade" && scrolled.includes("cards"), `Cards & Board's pill opens the Arcade side at Cards & Board (${scrolled.join(",")})`);
  check(localStorage.getItem(PRACTICE_SIDE_KEY) === "arcade", "the side is remembered on this device");
  root.unmount();

  // All, each side.
  const counts = practiceSideCounts();
  for (const side of ["puzzles", "arcade"] as const) {
    rememberPracticeSide(side); // the side as this device last chose it (practiceSide.ts keeps it in memory too)
    root = await draw(null, "all");
    check($("[data-games-side]")?.getAttribute("data-games-side") === side, `All opens on the remembered side (${side})`);
    const options = $$("[data-games-side-option]").map((el) => (el.textContent ?? "").trim());
    check(JSON.stringify(options) === JSON.stringify([`Puzzles · ${counts.puzzles}`, `Arcade · ${counts.arcade}`]), `the switch reads ${options.join(" | ")} (the registry's ${counts.puzzles} | ${counts.arcade})`);
    const want = homeShelves().filter((f) => shelfSide(f.id) === side);
    check(JSON.stringify(attrs("[data-games-group]", "data-games-group")) === JSON.stringify(want.map((f) => f.id)), `${side}: every ${side === "puzzles" ? "category" : "group"} in order (${attrs("[data-games-group]", "data-games-group").join(",")})`);
    check(want.every((f) => JSON.stringify(attrs(`[data-games-group="${f.id}"] [data-practice-game]`, "data-practice-game")) === JSON.stringify(f.games)), `${side}: each heading lists exactly its games, in the catalogue's order`);
    const listed = attrs("[data-practice-game]", "data-practice-game");
    const sideGames = ACTIVE_PUZZLE_TYPES.filter((t) => (PUZZLE_REGISTRY[t].category === "arcade") === (side === "arcade"));
    check(listed.length === new Set(listed).size && sorted(listed) === sorted(sideGames), `${side}: every one of its ${sideGames.length} games once`);
    check(want.every((f) => ($(`[data-games-group="${f.id}"] .gm-shelf-count`)?.textContent ?? "") === String(f.games.length)), `${side}: each heading says how many games it holds`);
    noEllipsis(`All, ${side}`);
    // The other side, by the switch.
    const other = side === "puzzles" ? "arcade" : "puzzles";
    await act(async () => void $(`[data-games-side-option="${other}"]`)?.click());
    await settle(30);
    check($("[data-games-side]")?.getAttribute("data-games-side") === other && localStorage.getItem(PRACTICE_SIDE_KEY) === other, `the switch shows ${other} and remembers it`);
    await act(async () => setViewOut("shelves"));
    await settle(30);
    check($$("[data-games-shelf]").length === sideMoods(other).length && $$("[data-games-group]").length === 0, "back to the front: the side's moods, no long list");
    root.unmount();
  }

  // A player part-way through: the personal shelves, above the moods, each game still one exactly-named tile.
  const p = progressOf({
    sudoku: { classic: levelEntry(168) },
    pool: { easy: levelEntry(174) },
    freecell: { hard: levelEntry(152) },
    breaker: { classic: levelEntry(190, true) },
  });
  rememberPracticeSide("puzzles");
  root = await draw(p);
  check(JSON.stringify(attrs("[data-games-personal]", "data-games-personal")) === JSON.stringify(["close", "untried"]), "Close to a star, then Not tried yet");
  const order = ["[data-games-hero]", '[data-games-personal="close"]', '[data-games-personal="untried"]', "[data-games-shelf]"].map((sel) => {
    const el = $(sel);
    return el ? $$("[data-games-hero], [data-games-personal], [data-games-shelf]").indexOf(el) : -1;
  });
  check(order.every((n, i) => n === i), `the hero, the personal shelves, then the moods (${order.join(",")})`);
  check(JSON.stringify(attrs('[data-games-personal="close"] [data-personal-game]', "data-personal-game")) === JSON.stringify(["sudoku"]), "Close to a star, Puzzles: the side's games");
  check(($('[data-personal-game="sudoku"] .hp-recent-line')?.textContent ?? "") === "7 to go", "Close to a star says how far the star is");
  const untried = attrs('[data-games-personal="untried"] [data-personal-game]', "data-personal-game");
  check(untried.length === 3 && !untried.some((t) => ["sudoku", "pool", "freecell", "breaker"].includes(t)), "Not tried yet shows three games not played");
  check($('[data-games-see-all="untried"]') !== null, "Not tried yet: See all opens the rest");
  check($('[data-personal-game="sudoku"] button')?.getAttribute("aria-label") === `${PUZZLE_REGISTRY.sudoku.name}, close to a star, 7 to go`, "a game on a personal shelf is named for its shelf");
  await act(async () => void $('[data-games-side-option="arcade"]')?.click());
  await settle(30);
  check(JSON.stringify(attrs('[data-games-personal="close"] [data-personal-game]', "data-personal-game")) === JSON.stringify(["pool", "freecell"]), "Close to a star, Arcade: the nearest first");
  noEllipsis("Shelves with personal shelves");
  // With the personal shelves shown, each mood's list still holds its games, and a game's own tile is named exactly it.
  const moodTiles: string[] = [];
  const listed = new Set<string>();
  let exact = 0;
  for (const side of ["puzzles", "arcade"]) {
    await act(async () => void $(`[data-games-side-option="${side}"]`)?.click());
    for (const id of attrs("[data-games-shelf]", "data-games-shelf")) {
      if (listed.has(id)) continue; // a mood with games on both sides is read once
      listed.add(id);
      await act(async () => void $(`[data-games-shelf="${id}"]`)?.click());
      await settle(30);
      moodTiles.push(...attrs("[data-practice-game]", "data-practice-game"));
      exact += $$("button").filter((b) => b.getAttribute("aria-label") === PUZZLE_REGISTRY.sudoku.name).length;
      await act(async () => void $("[data-games-back]")?.click());
      await settle(30);
    }
  }
  check(exact === 1, `a game on a personal shelf keeps one tile named exactly it (${exact})`);
  check(sorted(moodTiles) === sorted(ACTIVE_PUZZLE_TYPES), "the moods still hold every live game once");
  root.unmount();
}

console.log(`games-moods-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
process.exit(0);
