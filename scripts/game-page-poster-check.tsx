/**
 * game-page-poster-check (stage 10 PR 10.9, 5 Dec 2026; happy-dom, ~5 s, no browser): a game's page as a poster.
 *
 *  1. The poster: every active game's page draws its art at the top as the page's shared element (`data-game-icon`,
 *     the transitions' flight target) from its poster render, or, for a game without one, its tile's art; its motif,
 *     family and seconds and its name over the fade, all a game's own art (data-skin-off: dark in either theme); Back
 *     and "?" over the art from just before it, outside data-skin-off, so they keep the pressed sink.
 *  2. The wash: the page carries the game's family colour (its motif colour) as `--gm-wash`, which the part under the
 *     art is washed in.
 *  3. The levels: a game with levels shows exactly its levels as pips (one checked, the player's), each with its star
 *     (or Expert's crown) lit only from 175 on that level; Best is the current level's; Stars are the game's by level;
 *     a game with Normal alone shows no pips.
 *  4. The level's line in words only (no lever picture: the poster carries the art; Joe, 6 Dec 2026).
 *     One gold Play (the page's only gold button), pinned; every page part keeps the attributes other checks read.
 *  5. No "…" anywhere on any page.
 *  6. Posters aren't kept offline: one that can't load gives way to the tile's picture, which is.
 *
 *   bun scripts/game-page-poster-check.tsx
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
const win = new Window({ url: "https://joulz.uk/practice", width: 390, height: 844 });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "KeyboardEvent", "PointerEvent", "MouseEvent", "HTMLButtonElement", "HTMLAnchorElement", "SVGElement", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "sessionStorage", "MutationObserver", "CustomEvent", "location", "history", "scrollTo", "DOMParser"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  const bind = typeof value === "function" && !/^[A-Z]/.test(key);
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
Object.defineProperty(win.navigator, "webdriver", { configurable: true, value: true });
(globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
(win as unknown as { ResizeObserver: unknown }).ResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const consoleErrors: string[] = [];
console.error = (...args: unknown[]) => {
  const text = args.map(String).join(" ");
  if (!/not wrapped in act|ReactDOMTestUtils|useLayoutEffect does nothing/.test(text)) consoleErrors.push(text.slice(0, 300));
};

const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { GamePage } = await import("../src/components/games/GamePage");
const { posterUrl } = await import("../src/components/games/PosterArt");
const { tileSceneUrl } = await import("../src/components/app/GameIcon");
const { PUZZLE_CATALOGUE, isPlayable } = await import("../src/lib/duel/catalogue");
const { motifColour } = await import("../src/lib/gameFrame/motif");
const { levelsOf } = await import("../src/lib/levels/gameLevels");
const { LEVEL_LABEL } = await import("../src/lib/levels/levels");
import type { PuzzleType } from "../src/lib/duel/types";

const ACTIVE = (Object.keys(PUZZLE_CATALOGUE) as PuzzleType[]).filter((t) => isPlayable(t));
const $ = (sel: string) => document.querySelector(sel) as unknown as HTMLElement | null;
const $$ = (sel: string) => [...document.querySelectorAll(sel)] as unknown as HTMLElement[];
const settle = async (ms = 20) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

let root: ReturnType<typeof createRoot> | null = null;
async function draw(type: PuzzleType, opts: { progress?: unknown; level?: string } = {}) {
  root?.unmount();
  document.body.innerHTML = "";
  const host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host as unknown as Element);
  await act(async () =>
    root!.render(
      React.createElement(GamePage, {
        type,
        name: PUZZLE_CATALOGUE[type]!.name,
        progress: (opts.progress ?? null) as never,
        server: null,
        account: true,
        notice: null,
        mark: null,
        level: (opts.level ?? "normal") as never,
        onLevel: () => {},
        onPlay: () => {},
        onBack: () => {},
      }),
    ),
  );
  await settle();
}

check(ACTIVE.length >= 80, `the active games (${ACTIVE.length})`);
let withPoster = 0;
let bad = 0;
for (const type of ACTIVE) {
  await draw(type);
  const page = $(`[data-game-page='${type}']`);
  const poster = $("[data-game-page-poster]");
  const art = poster?.querySelector(`[data-game-icon='${type}']`) as HTMLElement | null;
  const img = art?.querySelector("img");
  const src = img?.getAttribute("src") ?? "";
  const expect = posterUrl(type) ?? tileSceneUrl(type);
  if (posterUrl(type)) withPoster++;
  const name = poster?.querySelector("h1")?.textContent ?? "";
  const problems: string[] = [];
  if (!page || !poster || !art) problems.push("no poster art with data-game-icon");
  if (!expect || src !== expect) problems.push(`art ${src || "none"} (expected ${expect})`);
  if ($$(`[data-game-icon='${type}']`).length !== 1) problems.push("the shared element is not unique");
  if (name !== PUZZLE_CATALOGUE[type]!.name) problems.push(`name "${name}"`);
  if (!poster?.querySelector("[data-game-page-motif]") || !poster?.querySelector("[data-game-tag]") || !poster?.querySelector("[data-game-seconds]")) problems.push("motif, family or seconds missing from the poster");
  const bar = $("[data-game-page-poster-bar]");
  if (!bar?.querySelector("[data-game-page-back]") || !bar?.querySelector("[data-game-page-help]") || bar.nextElementSibling !== poster) problems.push("Back or ? not over the art");
  if (!poster?.hasAttribute("data-skin-off") || bar?.closest("[data-skin-off]")) problems.push("the art is not data-skin-off, or the buttons are inside it");
  if (page?.style.getPropertyValue("--gm-wash") !== motifColour(type)) problems.push(`wash ${page?.style.getPropertyValue("--gm-wash")}`);
  const levels = levelsOf(type);
  const pips = $$("[data-game-page-levels] [data-level-option]").map((p) => p.getAttribute("data-level-option"));
  if (levels.length > 1 ? pips.join() !== levels.join() : pips.length !== 0) problems.push(`pips ${pips.join()} (levels ${levels.join()})`);
  const gold = $$("[data-variant='gold']");
  if (gold.length !== 1 || !gold[0]!.matches(`[data-game-page-play='${type}']`) || !gold[0]!.closest(".gm-poster-play")) problems.push(`gold buttons ${gold.length}, Play pinned ${!!gold[0]?.closest(".gm-poster-play")}`);
  for (const attr of ["data-game-page-level", "data-game-page-how", "data-game-page-challenges-toggle"]) if (!$(`[${attr}]`)) problems.push(`${attr} missing`);
  if ($("[data-game-page-level] [data-lever-picture]")) problems.push("a level picture in the level line (the poster carries the art)");
  if (/…|\.\.\./.test(page?.textContent ?? "")) problems.push("a “…”");
  if (problems.length) {
    bad++;
    check(false, `${type}: ${problems.join("; ")}`);
  }
}
check(bad === 0, `every active game's page is a poster (${ACTIVE.length - bad} of ${ACTIVE.length})`);
check(withPoster === ACTIVE.length, `every active game has its poster render (${withPoster} of ${ACTIVE.length}); the others show their tile`);

// No signal: posters aren't kept offline, so one that fails to load gives way to the tile's picture (kept).
{
  const { keepPublicFile } = await import("../src/lib/offline/assets");
  const type = ACTIVE.find((t) => posterUrl(t) && tileSceneUrl(t))!;
  await draw(type);
  const img = () => document.querySelector("[data-game-page-poster] [data-game-icon] img") as unknown as HTMLImageElement | null;
  await act(async () => void img()?.dispatchEvent(new win.Event("error") as unknown as Event));
  await settle();
  const art = $("[data-game-page-poster] [data-game-icon]");
  check(art?.getAttribute("data-poster") === "tile" && img()?.getAttribute("src") === tileSceneUrl(type), `${type}: a poster that can't load shows the tile's picture`);
  check(!keepPublicFile(posterUrl(type)!.split("?")[0]!) && keepPublicFile(tileSceneUrl(type)!.split("?")[0]!), "posters stay out of the offline download, tiles stay in it");
}

// The levels: stars and crowns from the stored best on each level, Best on the current level.
const levelled = ACTIVE.find((t) => levelsOf(t).length === 4)!;
const progress = {
  games: { [levelled]: { easy: { best: 182, star: true }, classic: { best: 176, star: true }, hard: { best: 150, star: false }, expert: { best: 190, star: true } } },
  stars: 2,
  gems: [],
  noteSeen: true,
  freshStartAt: null,
};
await draw(levelled, { progress, level: "hard" });
check($("[data-level-option='hard']")?.getAttribute("aria-checked") === "true", `${levelled}: the player's level is the checked pip`);
const lit = (l: string) => {
  const pip = $(`[data-level-option='${l}']`);
  return !!pip?.querySelector("[data-level-star='on'], [data-jz='level-crown'][data-on]");
};
check(lit("easy") && lit("normal") && !lit("hard") && lit("expert"), `${levelled}: each pip's star (or Expert's crown) lit only from 175 on that level`);
check($("[data-game-best]")?.getAttribute("data-game-best") === "150" && /on Hard/.test($("[data-game-best]")?.textContent ?? ""), `${levelled}: Best is the current level's (Hard, 150)`);
check($("[data-game-page-stars]")?.getAttribute("data-game-page-stars") === "2" && /Easy and Normal/.test($("[data-game-page-stars]")?.textContent ?? ""), `${levelled}: Stars, Easy and Normal`);
check($("[data-game-page-level]")?.getAttribute("data-game-page-level") === "hard" && ($("[data-game-page-play]")?.textContent ?? "").includes(`Play ${LEVEL_LABEL.hard}`), `${levelled}: the level line and Play say Hard`);
const single = ACTIVE.find((t) => levelsOf(t).length === 1);
if (single) {
  await draw(single);
  check(!$("[data-game-page-levels]") && $("[data-game-page-play]")?.textContent === "Play", `${single}: Normal alone, no pips, "Play"`);
}

check(consoleErrors.length === 0, `no errors (${consoleErrors.slice(0, 2).join(" | ")})`);
root?.unmount();

console.log(`game-page-poster-check: ${checks - failures.length} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: every game's page is a poster: its art as the shared element, the family wash, the levels as pips and one gold Play.");
process.exit(0);
