/**
 * Mastery (30 Dec 2026; docs/rated/story.md): five stars a game, the average of its last ten Ranked scores, and the next
 * goal in words. The career page's Games tab, a game's own page, and the line under a game in the match report.
 */
import { useState, type CSSProperties } from "react";

import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { CareerFigure, GameArt, Move, PlateDisc, useShortScreen } from "@/components/career/CareerParts";
import { Button, SectionHeader } from "@/design/components";
import type { TierId } from "@/lib/data/ratings";
import { ACTIVE_PUZZLE_TYPES } from "@/lib/duel/catalogue";
import { ratingText } from "@/lib/rated/tierDisplay";
import { placeText } from "@/lib/rated/career";
import { AVERAGE_FROM, AVERAGE_OF, averageText, ENOUGH_PLAYERS, friendPlace, gameName, gameNote, isMaster, nextStar, reportNote, starsOf, topText, type GameMastery, type NextStar } from "@/lib/rated/story";

import { colourOf, Ladder, Stars, StoryFoot, StoryPage, StoryName } from "./StoryParts";

/** Games in the list before "All". */
export const LISTED = 9;

export function MasteryRow({ game, onOpen }: { game: GameMastery; onOpen: (type: string) => void }) {
  const note = gameNote(game);
  return (
    <li data-story-game={game.type}>
      <button type="button" className="press" data-full={isMaster(game) ? "" : undefined} onClick={() => onOpen(game.type)}>
        <GameArt type={game.type} size={42} />
        <span className="sy-list-text">
          <FitText className="sy-list-name">{gameName(game.type)}</FitText>
          <Stars earned={game.earned} />
        </span>
        <span className="sy-list-at">
          {game.average === null ? null : <b>{averageText(game.average)}</b>}
          {note ? <small>{note}</small> : null}
        </span>
      </button>
    </li>
  );
}

const unplayed = (type: string): GameMastery => ({ type, earned: [], open: [], ranked: false, masterWins: 0, count: 0, average: null, move: null, scores: [], top: null, friends: [] });

/** The Games tab: three figures and every game played, the furthest first; "All" adds the ones still to play. */
export function MasteryTab({ games, gameCount, onGame }: { games: readonly GameMastery[]; gameCount: number; onGame: (type: string) => void }) {
  const [all, setAll] = useState(false);
  const have = new Set(games.map((g) => g.type));
  const rows = all ? [...games, ...ACTIVE_PUZZLE_TYPES.filter((t) => !have.has(t)).map(unplayed)] : games.slice(0, LISTED);
  return (
    <>
      <div className="cr-figs" data-figures="3">
        <CareerFigure name="masters" tone="purple" value={String(games.filter(isMaster).length)} label="Masters" />
        <CareerFigure name="stars" tone="gold" value={String(games.reduce((n, g) => n + starsOf(g), 0))} label="Stars" />
        <CareerFigure name="games" tone="win" value={String(games.length)} label="Games played" />
      </div>
      <section aria-label="Your games" className="cr-section">
        <SectionHeader title={all ? "All games" : "Your games"} right={all ? null : <MoreLink onClick={() => setAll(true)} data-story-more="games">{`All ${gameCount}`}</MoreLink>} />
        {rows.length ? (
          <ul className="cr-rows sy-list jz-lit" data-story-list={rows.length}>
            {rows.map((g) => (
              <MasteryRow key={g.type} game={g} onOpen={onGame} />
            ))}
          </ul>
        ) : (
          <p className="cr-note jz-lit">Score 175 in a game, in Practice or Ranked, for its first star.</p>
        )}
      </section>
    </>
  );
}

/** The career overview's three: the nearest a new star, so there is something to go for. */
export function MasterySection({ games, onGame, onAll }: { games: readonly GameMastery[]; onGame: (type: string) => void; onAll: () => void }) {
  if (!games.length) return null;
  const near = [...games].sort((a, b) => Number(isMaster(a)) - Number(isMaster(b)) || starsOf(b) - starsOf(a) || (b.average ?? -1) - (a.average ?? -1)).slice(0, 3);
  return (
    <section aria-label="Mastery" className="cr-section" data-story-section="mastery">
      <SectionHeader title="Mastery" right={<MoreLink onClick={onAll} data-story-more="mastery">All games</MoreLink>} />
      <ul className="cr-rows sy-list jz-lit">
        {near.map((g) => (
          <MasteryRow key={g.type} game={g} onOpen={onGame} />
        ))}
      </ul>
    </section>
  );
}

const W = 334;
const STEP = 33.6;
/** The last ten scores as bars, the average across them; with ten, the oldest is hollow: it is the one that drops out. */
function LastTen({ game, height }: { game: GameMastery; height: number }) {
  const { scores, average } = game;
  // From 140, or lower where a score is: every bar holds its own number.
  const lo = Math.min(140, ...scores.map((s) => s - 10));
  const y = (s: number) => height - 4 - ((Math.max(lo, s) - lo) / (200 - lo)) * (height - 8);
  const full = game.ranked && scores.length === AVERAGE_OF;
  return (
    <svg className="sy-chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`Your last ${scores.length} scores, the oldest first: ${scores.join(", ")}`} style={{ "--g": colourOf(game.type) } as CSSProperties}>
      {scores.map((s, i) => {
        const out = full && i === 0;
        return (
          <g key={i}>
            <rect x={i * STEP + 2.75} width="25.5" y={y(s)} height={Math.max(18, height - 4 - y(s))} rx="4" className="sy-bar" data-out={out ? "" : undefined} data-dim={out || i === scores.length - 1 ? undefined : ""} />
            <text x={i * STEP + 15.5} y={height - 10} textAnchor="middle" data-in="">
              {s}
            </text>
          </g>
        );
      })}
      {average === null ? null : <line x1="0" x2={W} y1={y(average)} y2={y(average)} className="sy-mean" />}
    </svg>
  );
}

function Standing({ game }: { game: GameMastery }) {
  const top = topText(game.top);
  const place = friendPlace(game);
  const cells: [string, string][] = [
    ...(top && game.top ? [[top, `${placeText(game.top.place).replace(/\d+/, (n) => ratingText(Number(n)))} of ${ratingText(game.top.players)}`] as [string, string]] : []),
    ...(place ? [[placeText(place), "among friends"] as [string, string]] : []),
    ...(!top && game.top ? [[`${game.top.players} of ${ENOUGH_PLAYERS}`, "players for a Top %"] as [string, string]] : []),
  ];
  return (
    <div className="cr-panel sy-avg jz-lit" data-story-average={game.average ?? ""}>
      <div className="sy-avg-n">
        <small>Average</small>
        {game.average === null ? (
          <b>
            {game.count} of {AVERAGE_FROM}
          </b>
        ) : (
          <span>
            <b>{averageText(game.average)}</b>
            {game.move === null ? null : <Move value={game.move} />}
          </span>
        )}
      </div>
      {game.average === null ? (
        <div>
          <small>scores for an average</small>
        </div>
      ) : (
        cells.map(([a, b]) => (
          <div key={b}>
            <b>{a}</b>
            <small>{b}</small>
          </div>
        ))
      )}
    </div>
  );
}

export interface GamePageProps {
  game: GameMastery;
  tier: TierId | null;
  onBack: () => void;
  onAll: () => void;
  /** To Ranked, or to a Practice level. */
  onPlay: (next: NextStar | null) => void;
}
/** For a game that left Ranked (rankedRoster.ts): nothing here asks for a score it can no longer give. */
const LEFT_RANKED = "Not in Ranked right now. What you earned stays yours.";
const LEVEL_WORD = { easy: "Easy", normal: "Normal", hard: "Hard" } as const;
/** A game's own page: the next goal first, then the ladder, the average with the score that drops out next, and friends. */
export function GamePage({ game, tier, onBack, onAll, onPlay }: GamePageProps) {
  const short = useShortScreen();
  const next = nextStar(game);
  const friends = game.friends.length > 1;
  const height = friends ? (short ? 66 : (next?.title.length ?? 0) > 18 ? 78 : 96) : short ? 130 : 210;
  const ranked = next ? next.level === null : game.ranked;
  return (
    <StoryPage
      tier={tier}
      at="50% 14%"
      name="game"
      title={gameName(game.type)}
      aside={<GameArt type={game.type} size={36} />}
      onBack={onBack}
      foot={
        <StoryFoot two>
          <Button variant="secondary" size={52} block onClick={onAll} data-story-all>
            All games
          </Button>
          <Button variant="gold" size={52} block onClick={() => onPlay(next)} data-story-play>
            {next?.level ? `Play ${LEVEL_WORD[next.level]}` : ranked ? "Play Ranked" : "Play"}
          </Button>
        </StoryFoot>
      }
    >
      <div className="sy-goal" data-story-goal={next?.step ?? "done"}>
        <h1 data-wrap-ok="">{next ? next.title : isMaster(game) ? "You’re a Master" : game.ranked ? "Every star earned" : "Every Practice star earned"}</h1>
        <p>{next ? next.how : !game.ranked ? LEFT_RANKED : game.average === null ? "Five Ranked scores make an average" : "Your average is what’s left to raise"}</p>
      </div>
      <div className="cr-panel sy-panel jz-lit">
        <Ladder game={game} next={next?.step ?? null} part={next?.part ?? 0} />
      </div>
      {game.ranked || game.average !== null ? <Standing game={game} /> : null}
      {game.scores.length ? (
        <div className="cr-panel sy-panel sy-tens jz-lit">
          <div className="cr-chart-head">
            <h2>{game.scores.length === AVERAGE_OF ? "Last ten scores" : `Last ${game.scores.length} scores`}</h2>
            <small>Ranked</small>
          </div>
          <LastTen game={game} height={height} />
          {!game.ranked ? (
            next ? <p className="sy-drop">{LEFT_RANKED}</p> : null
          ) : game.scores.length === AVERAGE_OF ? (
            <p className="sy-drop">
              <b>{game.scores[0]} drops out next.</b> Beat it to lift your average.
            </p>
          ) : null}
        </div>
      ) : null}
      {friends ? (
        <section aria-label="Friends" className="cr-section">
          <SectionHeader title="Friends" />
          <ul className="cr-rows sy-friends jz-lit" data-story-friends={game.friends.length}>
            {game.friends.map((f, i) => (
              <li key={i} data-me={f.me ? "" : undefined}>
                <em data-p={i + 1}>{i + 1}</em>
                <PlateDisc player={f.them} size={34} />
                <StoryName player={f.them} />
                <Stars earned={f.earned} />
                <b>{f.average === null ? "–" : averageText(f.average)}</b>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </StoryPage>
  );
}

/** Under a game in the match report: its stars, a new one named with what comes next, else where its average stands. */
export function ReportStars({ game, fresh }: { game: GameMastery; fresh: boolean }) {
  const note = reportNote(game, fresh);
  return (
    <span className="sy-under" data-story-under={starsOf(game)}>
      <Stars earned={game.earned} fresh={fresh} />
      {note ? <span data-new={fresh ? "" : undefined}>{note}</span> : null}
    </span>
  );
}
