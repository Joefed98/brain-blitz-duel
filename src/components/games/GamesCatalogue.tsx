import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { GameIcon } from "@/components/app/GameIcon";
import { Button, GameTile, Icon, Input, Segmented, Stars, softBreaks } from "@/design/components";
import { PUZZLE_REGISTRY } from "@/lib/duel/catalogue";
import { readPracticeSide, rememberPracticeSide, type PracticeSide } from "@/lib/duel/practiceSide";
import type { PuzzleType } from "@/lib/duel/types";
import { gameOfTheWeekAt } from "@/lib/games/gameOfTheWeek";
import { MOODS } from "@/lib/games/moods";
import { closeToStar, notTriedYet } from "@/lib/games/personalShelves";
import { bestOf, levelStarsOf, starCountOf, type PracticeProgressView } from "@/lib/practice/progress";

import { catalogueGames, gameTag, homeShelves, shelfSide, type Shelf } from "./gameMeta";
import type { GamesView } from "./gamesView";

/**
 * The Games catalogue, the Games tab (P2, 22 Nov 2026; Joe, 20 Nov: "G1 shelves by default, plus one switch to All";
 * mockups docs/polish-plan-final/direction/pages/games-mixed-phone.webp and games-mixed-all-phone.webp). One switch,
 * Shelves · All, remembered on the device (gamesView.ts). The level switch and the "Difficulty levels" panel left the
 * catalogue: a game's level is chosen on its page. The star total and the search button sit in the page header
 * (CatalogueHeaderTools); a search filters by the game's name. Retired games appear nowhere (catalogueGames).
 *
 * Stage 10 PR 10.3 (Joe, 4 Dec 2026; docs/stage10-tab-pages/README.md):
 *   - Shelves: the game of the week as the hero (gameOfTheWeek.ts), then the two personal shelves, Close to a star and
 *     Not tried yet (personalShelves.ts, hidden when empty; the only shelves a game may share with its mood), then the
 *     eight moods (moods.ts), each a sideways-scrolling row of 132 × 164 tiles with "All n" (which opens All at the
 *     family of the mood's first game); on a computer each shelf wraps to at most five across. Every game is on
 *     exactly one mood shelf.
 *   - All: the Puzzles | Arcade switch (the counts are the games each side lists; the side is remembered as
 *     duelz-practice-side:v1), then every game of that side in the three-across grid (five on a computer) under its
 *     category or group, in the catalogue's order.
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
  /** Shelves or All (remembered on the device by the page). */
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
  const personal = useMemo(
    (): MoodShelf[] =>
      [
        { id: "close", label: "Close to a star", line: "Your best is 150 to 174", games: closeToStar(progress, all) },
        { id: "untried", label: "Not tried yet", line: "Games you haven’t played", games: notTriedYet(progress, all) },
      ].filter((shelf) => shelf.games.length > 0),
    [progress, all],
  );
  // All's side (Puzzles | Arcade), remembered on the device; read after the first render, as the view is.
  const [side, setSide] = useState<PracticeSide>("puzzles");
  useEffect(() => setSide(readPracticeSide()), []);
  const chooseSide = (next: PracticeSide) => {
    setSide(next);
    rememberPracticeSide(next);
  };
  const sideCount = (which: PracticeSide) => families.filter((f) => shelfSide(f.id) === which).reduce((n, f) => n + f.games.length, 0);
  const sideFamilies = families.filter((f) => shelfSide(f.id) === side);
  const q = query.trim().toLowerCase();
  const found = q === "" ? [] : all.filter((type) => gameName(type).toLowerCase().includes(q));
  // The hero: this week's game among every playable game (Shelves only, no search).
  const [today] = useState(() => Date.now());
  const hero = view === "shelves" && q === "" ? gameOfTheWeekAt(today, all) : null;
  const searchRef = useRef<HTMLInputElement>(null);
  // "All n" opens All scrolled to a family's group (on its side).
  const [jumpTo, setJumpTo] = useState<string | null>(null);
  useEffect(() => {
    if (view !== "all" || !jumpTo) return;
    document.querySelector(`[data-games-group="${jumpTo}"]`)?.scrollIntoView({ block: "start" });
    setJumpTo(null);
  }, [view, jumpTo, side]);
  const openAllAt = (family: string) => {
    chooseSide(shelfSide(family));
    setJumpTo(family);
    onView("all");
  };
  // Marked once the page answers taps (hydrated): browser checks wait for it before pressing a tile.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const tile = (type: PuzzleType) => (
    <CatalogueTile key={type} type={type} progress={progress} tileStyle={tileStyle} onOpen={onOpen} tileExtra={tileExtra} />
  );
  // A personal shelf's tile: the same tile, named for its shelf, so each game keeps one tile named exactly the game.
  const personalTile = (shelf: MoodShelf) => (type: PuzzleType) => (
    <CatalogueTile key={type} type={type} progress={progress} tileStyle={tileStyle} onOpen={onOpen} personal={shelf} />
  );
  return (
    <div className="gm-catalogue" data-games-catalogue data-games-view={view} data-hydrated={hydrated ? "" : undefined}>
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
      <div className="gm-view-row" data-games-chips="">
        <Segmented
          label="Show games as"
          value={view}
          onChange={onView}
          className="gm-view"
          data={{ "data-games-view-switch": "" }}
          options={(["shelves", "all"] as const).map((id) => ({
            value: id,
            label: id === "shelves" ? "Shelves" : "All",
            data: { "data-games-view-option": id },
          }))}
        />
        <span className="gm-view-count" data-games-count={view === "shelves" ? moods.length : sideFamilies.reduce((n, f) => n + f.games.length, 0)}>
          {view === "shelves" ? `${moods.length} moods` : `${sideFamilies.reduce((n, f) => n + f.games.length, 0)} games`}
        </span>
      </div>
      {view === "all" && q === "" ? (
        <Segmented
          label="Puzzles or arcade games"
          value={side}
          onChange={chooseSide}
          className="gm-side"
          data={{ "data-games-side": side }}
          options={(["puzzles", "arcade"] as const).map((id) => ({
            value: id,
            label: `${id === "puzzles" ? "Puzzles" : "Arcade"} ${sideCount(id)}`,
            data: { "data-games-side-option": id },
          }))}
        />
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
      ) : view === "shelves" ? (
        <>
          {hero ? <HeroCard type={hero} progress={progress} onOpen={onOpen} onPlay={onPlay} /> : null}
          {personal.map((shelf) => (
            <ShelfRow key={shelf.id} shelf={shelf} personal>
              {shelf.games.map(personalTile(shelf))}
            </ShelfRow>
          ))}
          {moods.map((shelf) => (
            <ShelfRow key={shelf.id} shelf={shelf} onAll={() => openAllAt(gameTag(shelf.games[0]!).id)}>
              {shelf.games.map(tile)}
            </ShelfRow>
          ))}
        </>
      ) : (
        sideFamilies.map((shelf) => (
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
        ))
      )}
      {after}
    </div>
  );
}

/** A Shelves view shelf: a mood or a personal shelf (Close to a star, Not tried yet). */
interface MoodShelf extends Shelf {
  /** One line under the title: what is in it. */
  line: string;
}

/**
 * One shelf: its title and line, and "All n" (a mood) or its count (a personal shelf), over a sideways-scrolling row
 * (five across, wrapping, on a computer).
 */
function ShelfRow({ shelf, onAll, personal, children }: { shelf: MoodShelf; onAll?: () => void; personal?: boolean; children: ReactNode }) {
  return (
    <section
      aria-labelledby={`games-shelf-${shelf.id}`}
      data-games-shelf={personal ? undefined : shelf.id}
      data-games-personal={personal ? shelf.id : undefined}
      className="gm-shelf"
    >
      <div className="gm-shelf-head">
        <div className="gm-shelf-titles">
          <h2 id={`games-shelf-${shelf.id}`} className="gm-shelf-title">
            {shelf.label}
          </h2>
          <p className="gm-shelf-line">{shelf.line}</p>
        </div>
        {onAll ? (
          <button type="button" onClick={onAll} data-games-shelf-all={shelf.id} className="gm-shelf-all press">
            All {shelf.games.length}
            <Icon name="chevron-right" size={18} className="gm-shelf-all-icon" />
            <span className="sr-only"> {shelf.label} games</span>
          </button>
        ) : (
          <span className="gm-shelf-count">{shelf.games.length}</span>
        )}
      </div>
      <div className="gm-grid gm-shelf-row" data-games-grid={shelf.id} data-scroll-x="">
        {children}
      </div>
    </section>
  );
}

/**
 * A game's tile: one button named exactly the game, its stars, the offline mark and best as its description. On a
 * personal shelf (`personal`) the button is named for the shelf too ("Box Six, close to a star") and its wrapper is
 * data-personal-game, so the game's own tile (data-practice-game, on its mood) stays the one tile named exactly it.
 */
function CatalogueTile({
  type,
  progress,
  tileStyle,
  onOpen,
  tileExtra,
  personal,
}: {
  type: PuzzleType;
  progress: PracticeProgressView | null;
  tileStyle: string | null;
  onOpen: (type: PuzzleType) => void;
  tileExtra?: ((type: PuzzleType) => ReactNode) | undefined;
  personal?: MoodShelf;
}) {
  const nameOf = gameName;
  return (
    <div
      data-practice-game={personal ? undefined : type}
      data-personal-game={personal ? type : undefined}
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
        aria-label={personal ? `${nameOf(type)}, ${personal.label.toLowerCase()}` : nameOf(type)}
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
 * The hero: the game of the week (stage 10 PR 10.3), its art on its family's colour, the name, its best and stars
 * (the goal line left with the game of the day: its two-line clamp could cut the goal short), and a gold Play (its round, straight in). The card itself opens the game's page.
 */
function HeroCard({
  type,
  progress,
  onOpen,
  onPlay,
}: {
  type: PuzzleType;
  progress: PracticeProgressView | null;
  onOpen: (type: PuzzleType) => void;
  onPlay?: ((type: PuzzleType) => void) | undefined;
}) {
  const tag = gameTag(type);
  const name = gameName(type);
  const best = bestOf(progress, type);
  return (
    <div data-games-hero={type} data-cat={tag.id} className="gm-hero">
      <button type="button" onClick={() => onOpen(type)} aria-label={`${name}, game of the week`} className="gm-hero-open press">
        <span aria-hidden="true" className="gm-hero-art">
          <GameIcon type={type} size={112} />
        </span>
        <span className="gm-hero-text">
          <span className="gm-hero-kicker">Game of the week</span>
          {/* A long one-word name breaks with a hyphen rather than running under Play (Joe's review of T1). */}
          <span className="gm-hero-name" data-wrap-ok="">
            {softBreaks(name)}
          </span>
          <span className="gm-hero-best">
            {best !== null ? <span>Best {best}</span> : null}
            <Stars levels={levelStarsOf(progress, type)} size="m" label={false} />
          </span>
        </span>
      </button>
      <Button variant="gold" size={48} onClick={() => (onPlay ? onPlay(type) : onOpen(type))} data-games-hero-play={type} className="gm-hero-play">
        Play
      </Button>
    </div>
  );
}

/** A game's display name (gameNames through the registry's name). */
function gameName(type: PuzzleType): string {
  return PUZZLE_REGISTRY[type].name;
}
