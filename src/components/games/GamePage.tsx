import { earnedStar } from "@/design/components/Stars";
import { FitText } from "@/components/app/FitText";
import { lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { GameMotif } from "@/design/components/GameMotif";
// The help sheet and the round load on their own (speed fix F1): the page itself carries neither.
import { loadPracticeRound } from "@/components/practice/practiceRound";
import { LevelIntro } from "@/components/levels/LevelIntro";
import { Button, Icon, LevelCrown, LevelMark, Stars } from "@/design/components";
import type { ServerChallenges } from "@/lib/challenges/challengesClient";
import { isRanked } from "@/lib/duel/catalogue";
import { preloadGame } from "@/lib/duel/gameLoader";
import type { PuzzleType } from "@/lib/duel/types";
import { levelsOf, resolveLevel } from "@/lib/levels/gameLevels";
import { levelAbout } from "@/lib/levels/levelAbout";
import { LEVEL_LABEL, NORMAL, storedLevelKey, type Level } from "@/lib/levels/levels";
import { leverWords } from "@/lib/levels/leverPicture";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import { STAR_SCORE } from "@/lib/practice/progressRules";
import { motifColour } from "@/lib/gameFrame/motif";
import { bestOf, levelStarsOf, starCountOf, type PracticeProgressView } from "@/lib/practice/progress";

import "./no-clock-page.css";
import { ChallengeRows, useChallengeJoules, useChallengeStates } from "./ChallengeRows";

const loadHelp = () => import("@/components/duel/PuzzleInstructions");
const PuzzleHelp = lazy(() => loadHelp().then((m) => ({ default: m.PuzzleHelp })));

/** After the page has settled, fetch what Play and "?" will need, so neither waits on it (speed fix F1). */
function useWarmRound(noClock: boolean): void {
  useEffect(() => {
    const warm = () => {
      void loadPracticeRound().catch(() => {});
      void loadHelp().catch(() => {});
      if (noClock) void import("@/components/practice/noClock/NoClockRound").catch(() => {});
    };
    const idle = (window as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
    const cancelIdle = (window as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    if (idle && cancelIdle) {
      const id = idle(warm, { timeout: 2500 });
      return () => cancelIdle(id);
    }
    const timer = window.setTimeout(warm, 1200);
    return () => window.clearTimeout(timer);
  }, [noClock]);
}
import { gameGuide, gameSeconds, gameTag } from "./gameMeta";
import { PosterArt } from "./PosterArt";

/**
 * Stage 10 PR 10.9 (5 Dec 2026; docs/stage10-tab-pages/README.md item 3 and the gallery's game page): the page is a
 * poster. The game's stage 12 art large at the top, edge to edge (PosterArt: its poster render, the tile's art drawn
 * bigger by the same rig), Back and "?" over it, the motif, family and seconds, and the name over the fade; then, on a
 * light wash of the game's family colour (its motif colour) under the art: the goal, Best and Stars, the four levels as
 * pips (each with its star, or Expert's crown), the level's line in words (no picture: the poster carries the art;
 * Joe, 6 Dec 2026), "How to play" and "Challenges n / m"; and one gold Play pinned at the bottom of the screen. The art is the page's shared element
 * (`data-game-icon`), so the tile flies into the poster. The UK top 3 is left out until per-game boards.
 *
 * Before the poster: a game's page (P2, 22 Nov 2026; Joe, 20 Nov: the level picker's L1 and L2 combined, mockups
 * docs/polish-plan-final/direction/pages/gamepage-mixed-phone.webp and levels-e-desktop.webp), opened from a catalogue
 * tile, the hero, Home's Jump back in or the Challenges page (gamePageHref). At most 40 words:
 *
 * - the header: Back, the game's tile, its name, family and seconds, and "?" (the help sheet);
 * - the goal in one line;
 * - the player's current level shown large: its picture from the lever-picture slot (src/lib/levels/leverPicture.tsx),
 *   the level mark, the lever in a few words, "The ranked game" on Normal, and the best and star (a crown on Expert);
 * - the game's levels as a compact row to tap, each with its small picture, the level mark, the best and the star;
 *   tapping one makes it the large one and remembers it for this game (the device's per-game choice, levelChoice.ts;
 *   a new player starts on Normal, or the catalogue's older stored level);
 * - one gold Play of 60 px ("Play Normal"), which starts the round straight into its intro's 3-2-1 (the first time a player
 *   plays the game, on the full intro first: lib/games/met.ts);
 * - "How to play" (the help sheet) and "Challenges n / m" (this game's challenges, opened in place) as two small buttons.
 *
 * While the page is open the game's code is fetched.
 */
export function GamePage({
  type,
  name,
  progress,
  server,
  account,
  notice,
  onNoticeRetry = null,
  mark,
  level: chosen = NORMAL,
  onLevel,
  onPlay,
  onIntro,
  onNoClock,
  onBack,
  hill,
  options,
}: {
  type: PuzzleType;
  name: string;
  progress: PracticeProgressView | null;
  server: ServerChallenges | null;
  account: boolean;
  /** A line about this game now (offline: "No Tilt games are saved…"). */
  notice: string | null;
  /** A failed deal's Try again (journeys B4); null for a notice that has nothing to retry. */
  onNoticeRetry?: (() => void) | null;
  /** Offline marks on the tags (Online only, None saved). */
  mark: ReactNode;
  /** The player's level choice for this game (before the game's own offer). */
  level?: Level;
  onLevel?: (level: Level) => void;
  onPlay: () => void;
  /** Plays it from its intro again (the goal, then Ready, then the 3-2-1): in How to play, once the game has been met (lib/games/met.ts). */
  onIntro?: (() => void) | undefined;
  /** Plays it with no clock and no score (practice/noClock): given only for a puzzle that offers it. The button pressed, for the light. */
  onNoClock?: ((button: HTMLElement) => void) | undefined;
  onBack: () => void;
  /** King of the Hill (Stage 7 PR 6): the game's hill this week, at the bottom of the page (only for a game with a hill). */
  hill?: ReactNode;
  /** A choice of this game's own, under its levels (Tempo's track). */
  options?: ReactNode;
}) {
  useEffect(() => {
    preloadGame(type);
  }, [type]);
  const tag = gameTag(type);
  const levels = levelsOf(type);
  const level = resolveLevel(type, chosen);
  const best = bestOf(progress, type, storedLevelKey(level));
  const guide = gameGuide(type, level);
  const challenges = useChallengeStates(server, type);
  const joules = useChallengeJoules();
  const done = challenges.filter((c) => c.status === "done").length;
  const [helpOpen, setHelpOpen] = useState(false);
  useWarmRound(onNoClock !== undefined);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const headingId = `game-page-${type}`;
  const words = leverWords(type, level);
  const line = levelAbout(type, level) ? "about" : speedLevelLine(type, level) ? "line" : null;
  const stars = levelStarsOf(progress, type);
  const starred = (["easy", "classic", "hard"] as const).filter((k) => stars[k]).map((k) => (k === "classic" ? "Normal" : k === "easy" ? "Easy" : "Hard"));
  return (
    <article
      aria-labelledby={headingId}
      data-game-page={type}
      data-cat={tag.id}
      className="gm-page gm-poster-page"
      style={{ "--gm-wash": motifColour(type) } as CSSProperties}
    >
      {/* Back and "?" over the art, outside it: app chrome, so they keep the pressed sink (the art is data-skin-off). */}
      <div className="gm-poster-bar" data-game-page-poster-bar="">
        <button type="button" onClick={onBack} aria-label="Back to Games" data-game-page-back className="gm-page-back gm-poster-button press">
          <Icon name="back" size={24} />
        </button>
        <button type="button" onClick={() => setHelpOpen(true)} aria-label={`How to play ${name}`} data-game-page-help className="gm-page-q gm-poster-button press">
          ?
        </button>
      </div>
      {/* The game's own art: a dark photograph in either theme (data-skin-off takes the dark tokens in the light theme). */}
      <header className="gm-poster" data-game-page-poster="" data-skin-off="">
        <PosterArt type={type} />
        <span className="gm-poster-shade" aria-hidden="true" />
        {/* Frame B (25 Dec 2026), as on the game's tile: the plate in its category's colour, the stars in its tab, the motif at its right. */}
        <div className="gm-poster-plate" style={{ "--tile-cat": motifColour(type) } as CSSProperties}>
          <span className="gm-poster-tab" aria-hidden="true">
            <Stars levels={stars} label={false} />
          </span>
          <div className="gm-poster-copy">
            {/* Never cut (Joe's no-"…" rule, 4 Dec 2026): shrinks to 11 px, then takes two lines. */}
            <FitText min={11} className="gm-poster-fam">
              <span data-game-tag={tag.id}>{tag.label}</span>
              {", "}
              <span data-game-seconds={gameSeconds(type, level)}>{gameSeconds(type, level)}{"\u00a0"}seconds</span>
              {mark ? <span className="gm-tag-mark">{mark}</span> : null}
            </FitText>
            <FitText as="h1" id={headingId} min={22} className="gm-poster-name" data-wrap-ok="">
              {name}
            </FitText>
          </div>
          <GameMotif type={type} size={40} data-game-page-motif="" className="gm-poster-motif" />
        </div>
      </header>
      <div className="gm-poster-body">
        {guide.goal ? <p className="gm-page-goal">{guide.goal}</p> : null}
        {notice ? (
          <p role="status" data-practice-notice className="gm-page-notice">
            {notice}
            {onNoticeRetry ? (
              <span className="mt-2 block">
                <Button variant="secondary" size={44} onClick={onNoticeRetry} data-practice-notice-retry>
                  Try again
                </Button>
              </span>
            ) : null}
          </p>
        ) : null}
        <div className="gm-poster-stats">
          <div data-game-best={best ?? undefined} data-none={best === null || undefined}>
            <span className="gm-poster-stat-label">Best</span>
            <b className="gm-poster-stat-value">{best ?? "–"}</b>
            <span className="gm-poster-stat-label">on {LEVEL_LABEL[level]}</span>
          </div>
          <div data-game-page-stars={starCountOf(progress, type)}>
            <span className="gm-poster-stat-label">Stars</span>
            <Stars levels={stars} size="m" className="gm-poster-stars" />
            <span className="gm-poster-stat-label">{starred.length ? starred.join(" and ") : "175 on a level"}</span>
          </div>
        </div>
        {levels.length > 1 && onLevel ? (
          <>
            <div role="radiogroup" aria-label={`${name} difficulty`} data-game-page-levels="" className="gm-poster-pips">
              {levels.map((l) => {
                const b = bestOf(progress, type, storedLevelKey(l));
                return (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={l === level}
                    aria-label={`${LEVEL_LABEL[l]}${b !== null ? `, best ${b}` : ""}`}
                    data-level-option={l}
                    onClick={() => onLevel(l)}
                    className="gm-poster-pip press"
                  >
                    <i className="gm-poster-pip-bar" aria-hidden="true" />
                    <span className="gm-poster-pip-name">{LEVEL_LABEL[l]}</span>
                    <span className="gm-poster-pip-result" aria-hidden="true">
                      <LevelResult level={l} best={b} />
                    </span>
                  </button>
                );
              })}
            </div>
            <LevelIntro />
          </>
        ) : null}
        <section aria-label={`${LEVEL_LABEL[level]} level`} data-game-page-level={level} className="gm-poster-level">
          <span className="gm-poster-level-text">
            <span className="gm-poster-level-name">
              <LevelMark level={level} label />
              {level === chosen && levels.length > 1 ? <span className="gm-page-now-yours"> · Your level</span> : null}
              {level === NORMAL && isRanked(type) ? <span className="gm-page-now-yours"> · The ranked game</span> : null}
            </span>
            {words ? (
              <span
                className="gm-page-lever"
                data-game-page-level-about={line === "about" ? level : undefined}
                data-game-page-level-line={line === "line" ? level : undefined}
                data-wrap-ok=""
              >
                {words}
              </span>
            ) : null}
          </span>
          <span className="sr-only">{`${starCountOf(progress, type)} of 3 stars`}</span>
        </section>
        {options}
        {level !== chosen ? (
          <p data-game-page-level-note className="gm-page-level-note">
            {name} has no {LEVEL_LABEL[chosen]} level yet, so it plays Normal.
          </p>
        ) : null}
        <div className="gm-page-more">
          <Button variant="secondary" size={52} onClick={() => setHelpOpen(true)} data-game-page-how="">
            How to play
          </Button>
          <Button
            variant="secondary"
            size={52}
            onClick={() => setChallengesOpen((open) => !open)}
            aria-expanded={challengesOpen}
            disabled={challenges.length === 0}
            data-game-page-challenges-toggle=""
          >
            Challenges {done} / {challenges.length}
          </Button>
        </div>
        {challengesOpen && challenges.length > 0 ? (
          <section aria-labelledby={`${headingId}-challenges`} data-game-page-challenges className="gm-page-section">
            <div className="gm-section-head">
              <h2 id={`${headingId}-challenges`} className="gm-section-title">
                Challenges
              </h2>
              <span data-challenges-done={done} className="gm-section-meta">
                {done} of {challenges.length} done
              </span>
            </div>
            <ChallengeRows states={challenges} joules={joules} account={account} label={`${name} challenges`} />
          </section>
        ) : null}
      </div>
      {/* One gold Play, pinned at the bottom of the screen (above the tab bar where one is drawn). */}
      <div className="gm-page-play gm-poster-play">
        {onNoClock ? (
          // Two buttons, always both: gold plays timed for a score, silver plays with no clock (Joe, 25 Dec 2026).
          <div className="nc-duo" data-no-clock-duo="">
            <Button variant="gold" size={60} block onClick={onPlay} data-game-page-play={type} aria-describedby={`${headingId}-timed`}>
              {levels.length > 1 ? `Play ${LEVEL_LABEL[level]}` : "Play"}
            </Button>
            <button type="button" className="nc-silver" onClick={(e) => onNoClock(e.currentTarget)} data-game-page-no-clock={type} aria-describedby={`${headingId}-untimed`}>
              No clock
            </button>
            <FitText as="p" id={`${headingId}-timed`} className="nc-duo-note">
              {gameSeconds(type, level)} seconds, for a score
            </FitText>
            <FitText as="p" id={`${headingId}-untimed`} className="nc-duo-note">
              No score
            </FitText>
          </div>
        ) : (
          <Button variant="gold" size={60} block onClick={onPlay} data-game-page-play={type}>
            {levels.length > 1 ? `Play ${LEVEL_LABEL[level]}` : "Play"}
          </Button>
        )}
      </div>
      {hill}
      {helpOpen ? (
        <div className="gm-page-help">
          <Suspense fallback={null}>
            <PuzzleHelp
              type={type}
              open
              onClose={() => setHelpOpen(false)}
              level={level === NORMAL ? null : level}
              action={
                onIntro ? (
                  <Button variant="secondary" size={48} block onClick={onIntro} data-game-page-intro={type}>
                    Play from the intro
                  </Button>
                ) : null
              }
            />
          </Suspense>
        </div>
      ) : null}
    </article>
  );
}

/** A level's star (175 or more on Easy, Normal or Hard) or, on Expert, its crown. */
function LevelResult({ level, best }: { level: Level; best: number | null }) {
  const on = best !== null && best >= STAR_SCORE;
  if (level === "expert") return <LevelCrown on={on} size={16} />;
  return <span data-level-star={on ? "on" : "off"} className="gm-level-star" style={on ? earnedStar : undefined} />;
}
