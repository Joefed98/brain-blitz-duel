import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { Button, GameTile, Icon, Input, SectionHeader, Segmented, softBreaks } from "@/design/components";
import { PUZZLE_REGISTRY } from "@/lib/duel/catalogue";
import { readPracticeSide, rememberPracticeSide, type PracticeSide } from "@/lib/duel/practiceSide";
import type { PuzzleType } from "@/lib/duel/types";
import { gameOfTheWeekAt } from "@/lib/games/gameOfTheWeek";
import { MOODS } from "@/lib/games/moods";
import { closeToStar, nearestStar, notTriedYet } from "@/lib/games/personalShelves";
import { levelStarsOf, starCountOf, type PracticeProgressView } from "@/lib/practice/progress";
import { STAR_SCORE } from "@/lib/practice/progressRules";

import { catalogueGames, gameTag, homeShelves, shelfSide, type Shelf } from "./gameMeta";
import type { GamesView } from "./gamesView";

/**
 * The Games catalogue, the Games tab (Joe, 24 Dec 2026: the platform Final's Games page). One switch at the top,
 * Puzzles | Arcade with each side's game count (remembered as duelz-practice-side:v1), over three views:
 *
 *   - the front (`shelves`): the game of the week (gameOfTheWeek.ts), then for the chosen side the two personal shelves,
 *     Close to a star and Not tried yet (personalShelves.ts, hidden when empty), each three across with See all, then a
 *     pill for each category (or arcade group) and for each mood (moods.ts).
 *   - All (`all`): every game of the side in the three-across grid (five on a computer) under its category or group.
 *   - One list (`list:<id>`): a mood's or a personal shelf's games in the same grid.
 *
 * Every picture is the app's own tile art (GameTile). The star total and the search button sit in the page
 * header (CatalogueHeaderTools); a search filters by the game's name. Retired games appear nowhere (catalogueGames).
 */

export function CatalogueHeaderTools({
  stars,
  total,
  searchOpen,
  onSearch,
}: {
  stars: number;
  total: number;
  searchOpen: boolean;
  onSearch: () => void;
}) {
  return (
    <span className="gm-head-tools">
      <span data-practice-stars={stars} className="gm-star-total">
        <Icon name="star" size={18} className="gm-star-icon" />
        <span>
          <span className="gm-star-earned">{stars}</span> / {total}
          <span className="sr-only"> stars</span>
        </span>
      </span>
      <Button
        variant="icon"
        onClick={onSearch}
        aria-label="Search games"
        aria-expanded={searchOpen}
        aria-controls="games-search"
        data-games-search-toggle=""
      >
        <Icon name="search" size={22} />
      </Button>
    </span>
  );
}

export function GamesCatalogue({
  progress,
  query,
  onQuery,
  searchOpen,
  view,
  onView,
  hidden,
  tileStyle,
  onOpen,
  onPlay,
  before,
  after,
  tileExtra,
}: {
  progress: PracticeProgressView | null;
  query: string;
  onQuery: (q: string) => void;
  searchOpen: boolean;
  /** The front, All or one list. */
  view: GamesView;
  onView: (view: GamesView) => void;
  /** Games held back for this player (Joulz Plus early access). */
  hidden: readonly string[];
  tileStyle: string | null;
  onOpen: (type: PuzzleType) => void;
  /** The hero's Play: the game of the day's round, straight in. Left out, the hero's Play opens its page. */
  onPlay?: (type: PuzzleType) => void;
  /** Notes drawn above the switch (the refresh note, offline install, a notice). */
  before?: ReactNode;
  /** Sections after the games (offline runs, the footer). */
  after?: ReactNode;
  /**
   * Drawn inside each tile's wrapper after the tile: the offline mark or pending clock (a small badge) and the best,
   * read as the tile's description (its element's id is tileDescriptionId).
   */
  tileExtra?: (type: PuzzleType) => ReactNode;
}) {
  // A shelf only with a game this player can play: held-back games (Plus early access) are left out of every shelf,
  // the grid, the search and the hero alike.
  const families = useMemo(
    () =>
      homeShelves()
        .map((shelf) => ({ ...shelf, games: shelf.games.filter((t) => !hidden.includes(t)) }))
        .filter((shelf) => shelf.games.length > 0),
    [hidden],
  );
  const all = useMemo(() => catalogueGames().filter((t) => !hidden.includes(t)), [hidden]);
  // The moods, then (none today) a shelf for a playable game no mood holds, so every game is on one shelf.
  const moods = useMemo((): MoodShelf[] => {
    const shown = new Set(all);
    const out: MoodShelf[] = MOODS.map((mood) => ({ id: mood.id, label: mood.title, line: mood.line, games: mood.games.filter((t) => shown.has(t)) }));
    const placed = new Set(MOODS.flatMap((mood) => mood.games));
    out.push({ id: "more", label: "More games", line: "New on Joulz", games: all.filter((t) => !placed.has(t)) });
    return out.filter((shelf) => shelf.games.length > 0);
  }, [all]);
  // The side (Puzzles | Arcade), remembered on the device; read after the first render.
  const [side, setSide] = useState<PracticeSide>("puzzles");
  useEffect(() => setSide(readPracticeSide()), []);
  const chooseSide = (next: PracticeSide) => {
    setSide(next);
    rememberPracticeSide(next);
    // One list belongs to its side: the switch goes back to the front of the other.
    if (listId !== null && next !== side) onView("shelves");
  };
  const sideCount = (which: PracticeSide) => families.filter((f) => shelfSide(f.id) === which).reduce((n, f) => n + f.games.length, 0);
  const sideFamilies = families.filter((f) => shelfSide(f.id) === side);
  const onSide = (type: PuzzleType) => shelfSide(gameTag(type).id) === side;
  const personal = useMemo((): MoodShelf[] => {
    const games = all.filter((type) => shelfSide(gameTag(type).id) === side);
    return [
      { id: "close", label: "Close to a star", line: "Your best is 150 to 174", games: closeToStar(progress, games) },
      { id: "untried", label: "Not tried yet", line: "Games you haven’t played", games: notTriedYet(progress, games) },
    ].filter((shelf) => shelf.games.length > 0);
  }, [progress, all, side]);
  const sideMoods = moods.filter((mood) => mood.games.some(onSide));
  const listId = view.startsWith("list:") ? view.slice("list:".length) : null;
  const list = listId === null ? null : ([...personal, ...moods].find((shelf) => shelf.id === listId) ?? null);
  const q = query.trim().toLowerCase();
  const found = q === "" ? [] : all.filter((type) => gameName(type).toLowerCase().includes(q));
  // The hero: this week's game among every playable game (the front only, no search).
  const [today] = useState(() => Date.now());
  const hero = view !== "all" && list === null && q === "" ? gameOfTheWeekAt(today, all) : null;
  const searchRef = useRef<HTMLInputElement>(null);
  // Another view starts at the top of the page.
  const topRef = useRef<HTMLDivElement>(null);
  const openView = (next: GamesView) => {
    onView(next);
    topRef.current?.closest("[data-app-page]")?.scrollIntoView({ block: "start" });
  };
  // A category's pill opens All scrolled to its group.
  const [jumpTo, setJumpTo] = useState<string | null>(null);
  useEffect(() => {
    if (view !== "all" || !jumpTo) return;
    const group = document.querySelector<HTMLElement>(`[data-games-group="${jumpTo}"]`);
    setJumpTo(null);
    if (group) holdInView(group);
  }, [view, jumpTo, side]);
  const openAllAt = (family: string) => {
    setJumpTo(family);
    onView("all");
  };
  // Marked once the page answers taps (hydrated): browser checks wait for it before pressing a tile.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const tile = (type: PuzzleType) => (
    <CatalogueTile key={type} type={type} progress={progress} tileStyle={tileStyle} onOpen={onOpen} tileExtra={tileExtra} />
  );
  return (
    <div ref={topRef} className="gm-catalogue" data-games-catalogue data-games-view={view} data-hydrated={hydrated ? "" : undefined}>
      {before}
      {searchOpen ? (
        <div className="gm-search">
          <Input
            ref={searchRef}
            id="games-search"
            search
            size={44}
            autoFocus
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search games"
            aria-label="Search games"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      ) : null}
      {q === "" ? (
        <div data-games-chips="">
          <Segmented
            label="Puzzles or arcade games"
            value={side}
            onChange={chooseSide}
            className="gm-side"
            data={{ "data-games-side": side }}
            options={(["puzzles", "arcade"] as const).map((id) => ({
              value: id,
              label: `${id === "puzzles" ? "Puzzles" : "Arcade"} · ${sideCount(id)}`,
              data: { "data-games-side-option": id },
            }))}
          />
        </div>
      ) : null}
      {q !== "" ? (
        <section aria-label="Search results" className="gm-group">
          <div className="gm-grid gm-grid-all" data-games-grid="search">
            {found.map(tile)}
          </div>
          {found.length === 0 ? (
            <p data-games-empty className="gm-empty">
              No games match “{query.trim()}”
            </p>
          ) : null}
        </section>
      ) : list ? (
        <section aria-labelledby={`games-list-${list.id}`} data-games-list={list.id} className="gm-group">
          <BackToGames onBack={() => openView("shelves")} />
          <SectionHeader id={`games-list-${list.id}`} title={list.label} right={<span className="gm-shelf-count">{list.games.length}</span>} />
          <p className="gm-shelf-line">{list.line}</p>
          <div className="gm-grid gm-grid-all" data-games-grid={list.id}>
            {list.games.map(tile)}
          </div>
        </section>
      ) : view === "all" ? (
        <>
          <BackToGames onBack={() => openView("shelves")} />
          {sideFamilies.map((shelf) => (
            <section key={shelf.id} aria-labelledby={`games-group-${shelf.id}`} data-games-group={shelf.id} className="gm-group">
              <div className="gm-shelf-head">
                <h2 id={`games-group-${shelf.id}`} className="gm-shelf-title">
                  <span aria-hidden="true" data-cat={shelf.id} className="gm-dot" />
                  {shelf.label}
                </h2>
                <span className="gm-shelf-count">{shelf.games.length}</span>
              </div>
              <div className="gm-grid gm-grid-all" data-games-grid={shelf.id}>
                {shelf.games.map(tile)}
              </div>
            </section>
          ))}
        </>
      ) : (
        <>
          {hero ? <HeroCard type={hero} progress={progress} onOpen={onOpen} onPlay={onPlay} /> : null}
          {personal.map((shelf) => (
            <section key={shelf.id} aria-label={shelf.label} data-games-personal={shelf.id} className="jz-page-section">
              <SectionHeader
                title={shelf.label}
                right={
                  shelf.games.length > FRONT_MAX ? (
                    <MoreLink label={`See all, ${shelf.label}`} onClick={() => openView(`list:${shelf.id}`)} data-games-see-all={shelf.id}>
                      See all
                    </MoreLink>
                  ) : null
                }
              />
              <ul className="hp-recent" data-games-grid={shelf.id}>
                {shelf.games.slice(0, FRONT_MAX).map((type) => (
                  <FrontCard
                    key={type}
                    type={type}
                    shelf={shelf}
                    progress={progress}
                    line={shelf.id === "close" ? `${STAR_SCORE - (nearestStar(progress, type) ?? STAR_SCORE)} to go` : gameTag(type).label}
                    tileStyle={tileStyle}
                    onOpen={onOpen}
                  />
                ))}
              </ul>
            </section>
          ))}
          <section aria-label={side === "puzzles" ? "Browse by category" : "Browse by group"} className="jz-page-section">
            <SectionHeader
              title={side === "puzzles" ? "Browse by category" : "Browse by group"}
              right={
                <MoreLink label={`All ${sideCount(side)} ${side === "puzzles" ? "puzzles" : "arcade games"}`} onClick={() => openView("all")} data-games-all={side}>
                  All {sideCount(side)}
                </MoreLink>
              }
            />
            <div className="gm-pills" data-games-pills="category">
              {sideFamilies.map((family) => (
                <button key={family.id} type="button" className="gm-pill jz-lit press" data-lit="own" data-cat={family.id} data-games-category={family.id} onClick={() => openAllAt(family.id)}>
                  <FitText className="gm-pill-text">{`${family.label} · ${family.games.length}`}</FitText>
                  <Icon name="chevron-right" size={18} />
                </button>
              ))}
            </div>
          </section>
          <section aria-label="Browse by mood" className="jz-page-section">
            <SectionHeader title="Browse by mood" />
            <div className="gm-pills" data-games-pills="mood">
              {sideMoods.map((mood) => (
                <button key={mood.id} type="button" className="gm-pill jz-lit press" data-lit="own" data-cat={gameTag(mood.games[0]!).id} data-games-shelf={mood.id} onClick={() => openView(`list:${mood.id}`)}>
                  <FitText className="gm-pill-text">{mood.label}</FitText>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      {after}
    </div>
  );
}

/** How long the list keeps a category in place after its pill was tapped. */
const HOLD_IN_VIEW_MS = 900;
/**
 * Brings a category to the top of the screen and keeps it there while the new, longer list settles (30 Dec 2026). One scroll
 * in the same breath as the list appearing isn't enough on a phone: Safari can clamp it to the short page it replaces, or lose
 * it to a scroll still slowing down, which left the list at its top. Lets go at the first touch, wheel or key.
 */
function holdInView(group: HTMLElement): void {
  const until = performance.now() + HOLD_IN_VIEW_MS;
  let released = false;
  const letGo = () => void (released = true);
  const signs = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
  for (const sign of signs) window.addEventListener(sign, letGo, { passive: true, capture: true });
  const want = parseFloat(getComputedStyle(group).scrollMarginTop) || 0;
  const place = () => {
    if (!released && group.isConnected && performance.now() < until) {
      // Not there yet, or moved since: put (back). A late category stops where the page ends.
      const off = group.getBoundingClientRect().top - want;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      if (off < -1 || (off > 1 && !atEnd)) group.scrollIntoView({ block: "start", behavior: "auto" });
      requestAnimationFrame(place);
      return;
    }
    for (const sign of signs) window.removeEventListener(sign, letGo, { capture: true });
  };
  group.scrollIntoView({ block: "start", behavior: "auto" });
  place();
}

/** How many games a personal shelf shows on the front: one row, all of it on the screen. */
const FRONT_MAX = 3;

/** A mood or a personal shelf (Close to a star, Not tried yet). */
interface MoodShelf extends Shelf {
  /** One line under the title: what is in it. */
  line: string;
}

/** Back to the tab's front from All or one list. */
function BackToGames({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} data-games-back="" className="jz-more-link gm-back press">
      <Icon name="back" size={18} />
      <span>Back to Games</span>
    </button>
  );
}

/** A personal shelf's card on the front: the game's tile and one line under it. */
function FrontCard({ type, shelf, line, progress, tileStyle, onOpen }: { type: PuzzleType; shelf: MoodShelf; line: string; progress: PracticeProgressView | null; tileStyle: string | null; onOpen: (type: PuzzleType) => void }) {
  const name = gameName(type);
  return (
    <li data-practice-game={type} data-personal-game={type}>
      <button type="button" onClick={() => onOpen(type)} aria-label={`${name}, ${shelf.label.toLowerCase()}, ${line}`} className="hp-recent-game press">
        <GameTile
          type={type}
          size="card"
          name={
            // Two lines where a name needs them (Joe's tile rule), as on the Games tab's tiles.
            <span aria-hidden="true" data-wrap-ok="">
              {name}
            </span>
          }
          stars={levelStarsOf(progress, type)}
          tileStyle={tileStyle}
        />
        <FitText className="hp-recent-line">{line}</FitText>
      </button>
    </li>
  );
}

/**
 * A game's tile: one button named exactly the game, its stars, the offline mark and best as its description.
 */
function CatalogueTile({
  type,
  progress,
  tileStyle,
  onOpen,
  tileExtra,
}: {
  type: PuzzleType;
  progress: PracticeProgressView | null;
  tileStyle: string | null;
  onOpen: (type: PuzzleType) => void;
  tileExtra?: ((type: PuzzleType) => ReactNode) | undefined;
}) {
  const nameOf = gameName;
  return (
    <div
      data-practice-game={type}
      data-stars={starCountOf(progress, type)}
      className="gm-tile-wrap"
    >
      <GameTile
        type={type}
        size="card"
        name={
          <span aria-hidden="true" data-wrap-ok="">
            {nameOf(type)}
          </span>
        }
        stars={levelStarsOf(progress, type)}
        tileStyle={tileStyle}
        onClick={() => onOpen(type)}
        aria-label={nameOf(type)}
        aria-describedby={tileDescriptionId(type)}
        className="gm-tile"
      />
      {tileExtra ? tileExtra(type) : null}
    </div>
  );
}

/** The id of the element each tile is described by (its best and stars). */
export function tileDescriptionId(type: string): string {
  return `practice-best-${type}`;
}

/**
 * The hero: the game of the week, lit in its family's colour: the name and category, its tile beside them, and a full-width
 * gold "Play Hanoi" (its round, straight in). The card itself opens the game's page.
 */
function HeroCard({ type, progress, onOpen, onPlay }: { type: PuzzleType; progress: PracticeProgressView | null; onOpen: (type: PuzzleType) => void; onPlay?: ((type: PuzzleType) => void) | undefined }) {
  const tag = gameTag(type);
  const name = gameName(type);
  return (
    <div data-games-hero={type} data-practice-game={type} data-cat={tag.id} data-lit="own" className="gm-hero jz-lit">
      <button type="button" onClick={() => onOpen(type)} aria-label={`${name}, game of the week`} className="gm-hero-open press">
        <span className="gm-hero-text">
          <span className="gm-hero-kicker">Game of the week</span>
          {/* A long one-word name breaks with a hyphen rather than running under the tile (Joe's review of T1). */}
          <span className="gm-hero-name" data-wrap-ok="">
            {softBreaks(name)}
          </span>
          {/* One game for both sides of the switch, so it says which it is of, and is ruled off from the side's own (games.css;
              the whole-app audit's finding 11, 26 Dec 2026: a Logic game's bare "Play" headed the Arcade tab). */}
          <FitText className="gm-hero-family">{`${tag.label} ${shelfSide(tag.id) === "arcade" ? "arcade" : "puzzle"}`}</FitText>
        </span>
        <span aria-hidden="true" className="gm-hero-art">
          <GameTile
            type={type}
            size="card"
            name={
              // Two lines where a name needs them (Joe's tile rule), as on the Games tab's tiles.
              <span aria-hidden="true" data-wrap-ok="">
                {name}
              </span>
            }
            stars={levelStarsOf(progress, type)}
          />
        </span>
      </button>
      <Button variant="gold" size={52} block onClick={() => (onPlay ? onPlay(type) : onOpen(type))} data-games-hero-play={type} className="gm-hero-play">
        <FitText className="gm-hero-play-text">{`Play ${name}`}</FitText>
        <Icon name="play" size={20} />
      </Button>
    </div>
  );
}

/** A game's display name (gameNames through the registry's name). */
function gameName(type: PuzzleType): string {
  return PUZZLE_REGISTRY[type].name;
}
