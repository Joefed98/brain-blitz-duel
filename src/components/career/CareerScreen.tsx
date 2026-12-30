/**
 * The career page (25 Dec 2026; Joe's pick A; docs/rated/career.md): your rated history (Overview, Games, Rivals), and
 * another player's public page. Everything drawn is the server's answer (src/lib/rated/career.ts); a part with nothing
 * stored behind it says so or isn't drawn.
 */
import { useId, useState, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { useShownBadges } from "@/components/badges/shownBadges";
import { Button, EmptyState, Icon, SectionHeader, Segmented, SkeletonPage } from "@/design/components";
import { useMyBadges } from "@/lib/badges/badgesApi";
import { BADGE_BY_SLUG, badgeArtUrl } from "@/lib/badges/catalogue";
import type { EarnedBadge } from "@/lib/badges/types";
import { puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { CATEGORY_BOARD_LABEL } from "@/lib/leaderboards/boards";
import {
  CAREER_BEST,
  CAREER_RECENT,
  careerLine,
  lastRunLine,
  placementLines,
  placeText,
  whenLine,
  winRate,
  type Career,
  type CareerAnswer,
  type CareerCategory,
  type CareerMatch,
  type CareerRival,
  type MyCareer,
  type TheirCareer,
} from "@/lib/rated/career";
import { finishKey, type MyStory, type StorySearch } from "@/lib/rated/story";
import { ratingText } from "@/lib/rated/tierDisplay";
import { badgeCountLine, shownBadges } from "@/lib/you/you";

import { MasterySection, MasteryTab } from "@/components/story/Mastery";
import { MomentsSection } from "@/components/story/ReportMoment";
import { BiggestRival } from "@/components/story/Rivals";
import { SeasonsSection } from "@/components/story/SeasonRow";

import { CareerFigure, CareerHead, GameArt, Move, PlacementPips, PlateDisc, PlateName, Rows, useShortScreen, WinMark } from "./CareerParts";
import { CareerRatingBox } from "./CareerRatingBox";

export interface CareerScreenProps {
  answer: CareerAnswer | null;
  nowMs: number;
  onBack: () => void;
  onRetry: () => void;
  /** To a new match; left out while ranked play isn't open to this player. */
  onPlay?: (() => void) | undefined;
  onReport: (matchId: string) => void;
  onCareer: (playerId: string) => void;
  onBadges: () => void;
  /** Ranked story (30 Dec 2026; docs/rated/story.md), where it is open to this player; the page is as it was without it. */
  story?: MyStory | null;
  startOn?: "games" | "rivals";
  onStory?: ((page: StorySearch) => void) | undefined;
}

/** Rivals under the biggest before "All". */
const OTHER_RIVALS = 4;

type Tab = "overview" | "games" | "rivals";
const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "games", label: "Games" },
  { value: "rivals", label: "Rivals" },
];

export function CareerScreen(props: CareerScreenProps) {
  const { answer, onBack } = props;
  if (!answer) return <SkeletonPage label="Loading the career page" rows={6} />;
  if (!answer.ok)
    return (
      <div className="cr-page" data-career="none" data-career-reason={answer.reason}>
        <CareerHead title="Career" onBack={onBack} />
        {answer.reason === "unavailable" ? (
          <EmptyState layout="card" title="Not available" body="This player’s career isn’t available." action={{ label: "Back", onClick: onBack }} />
        ) : (
          <EmptyState
            layout="card"
            tone="alert"
            title="Couldn’t load it"
            body={answer.reason === "busy" ? "That’s a lot of looks at once. Try again in a minute." : "The career page didn’t load. Try again."}
            action={{ label: "Try again", onClick: props.onRetry }}
          />
        )}
      </div>
    );
  const career: Career = answer.career;
  return career.kind === "mine" ? <Mine {...props} career={career} /> : <Theirs {...props} career={career} />;
}

/* ------------------------------------------------------------------ your own */

function Mine({ career, nowMs, onBack, onPlay, onReport, onCareer, onBadges, story, onStory, startOn }: CareerScreenProps & { career: MyCareer }) {
  const [tab, setTab] = useState<Tab>(startOn ?? "overview");
  const [all, setAll] = useState(false);
  const [allRivals, setAllRivals] = useState(false);
  const placing = career.rating === null;
  const shown = all ? career.matches : career.matches.slice(0, CAREER_RECENT);
  const more = career.matches.length > CAREER_RECENT;
  const mine = onStory ? (story ?? null) : null;
  const biggest = mine?.rival ?? null;
  const others = biggest ? career.rivals.filter((r) => !r.playerId || r.playerId !== biggest.playerId) : career.rivals;
  const go = (next: Tab) => {
    setTab(next);
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  };
  return (
    <div className={`cr-page${mine ? " sy-tinted sy-tint" : ""}`} data-tier={mine ? (career.tier?.tier ?? "spark") : undefined} data-career="mine" data-career-state={placing ? "placing" : career.points.length ? "placed" : "new-season"} data-career-tab={tab}>
      {mine ? <div aria-hidden="true" className="sy-ground" /> : null}
      <CareerHead title="Career" right={career.season} onBack={onBack} />
      <Segmented options={TABS} value={tab} onChange={go} label="Career" className="cr-seg" />

      {tab === "overview" ? (
        <>
          <div className="cr-figs">
            <CareerRatingBox rating={career.rating} tier={career.tier} season={career.season} />
            <CareerFigure name="peak" tone={career.peak === null ? "none" : "cyan"} value={career.peak === null ? "–" : ratingText(career.peak)} label="Peak" />
            {placing ? (
              <CareerFigure name="won" tone="win" value={String(career.wins)} label="Won" />
            ) : (
              <CareerFigure name="win-rate" tone="win" value={winRate(career.wins, career.played)} label="Win rate" spoken={`Win rate ${winRate(career.wins, career.played)}, ${career.wins} of ${career.played}`} />
            )}
            <CareerFigure name="matches" tone="purple" value={ratingText(career.played)} label="Matches" />
          </div>
          {placing ? <Placement career={career} onPlay={onPlay} /> : career.points.length ? <RatingPanel career={career} /> : <NewSeason onPlay={onPlay} />}
          {mine && onStory ? (
            <>
              <SeasonsSection
                season={mine.season}
                finishes={mine.finishes}
                onNow={() => onStory({ season: "now" })}
                onFinish={(f) => onStory({ season: finishKey(f) })}
                onAll={() => onStory({ season: "all" })}
              />
              <MasterySection games={mine.games} onGame={(game) => onStory({ game })} onAll={() => go("games")} />
              <MomentsSection moments={mine.moments} onOpen={(moment) => onStory({ moment })} onAll={() => onStory({ moments: true })} />
            </>
          ) : null}
          {career.best.length && !placing ? (
            <Section title="Best scores" more={<MoreLink onClick={() => go("games")} label="Best scores, all games" data-career-more="games">Games</MoreLink>}>
              <Best best={career.best.slice(0, CAREER_BEST)} />
            </Section>
          ) : null}
          {career.matches.length ? (
            <Section
              title="Recent matches"
              more={
                more && !all ? (
                  <MoreLink onClick={() => setAll(true)} data-career-more="matches">
                    {career.listed > career.matches.length ? `Last ${career.matches.length}` : `All ${career.matches.length}`}
                  </MoreLink>
                ) : null
              }
            >
              <Rows data-career-matches={shown.length}>
                {shown.map((m) => (
                  <MatchRow key={m.id} match={m} nowMs={nowMs} changes={!placing} onReport={onReport} />
                ))}
              </Rows>
            </Section>
          ) : null}
          <MyBadges onOpen={onBadges} />
        </>
      ) : tab === "games" ? (
        <>
          {mine && onStory ? <MasteryTab games={mine.games} gameCount={mine.gameCount} onGame={(game) => onStory({ game })} /> : null}
          <GamesTab career={career} />
        </>
      ) : (
        <>
        {biggest ? <BiggestRival record={biggest} onOpen={biggest.playerId ? () => onCareer(biggest.playerId!) : undefined} /> : null}
        {others.length || !biggest ? (
        <Section
          title={biggest ? "Other rivals" : "Head to head"}
          more={
            biggest && others.length > OTHER_RIVALS && !allRivals ? (
              <MoreLink onClick={() => setAllRivals(true)} data-career-more="rivals">
                All {others.length}
              </MoreLink>
            ) : null
          }
        >
          {others.length ? (
            <Rows data-career-rivals={others.length}>
              {(biggest && !allRivals ? others.slice(0, OTHER_RIVALS) : others).map((r, i) => (
                <RivalRow key={r.playerId ?? i} rival={r} mine={career.colour} onCareer={onCareer} short={!!biggest} />
              ))}
            </Rows>
          ) : (
            <Note>Players you meet in ranked matches show here, with your record against each.</Note>
          )}
        </Section>
        ) : null}
        </>
      )}
    </div>
  );
}

function Section({ title, more, children }: { title: string; more?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="cr-section">
      <SectionHeader title={title} right={more} />
      {children}
    </section>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="cr-note jz-lit" data-career-note>
    {children}
  </p>
);

function FindMatch({ onPlay }: { onPlay?: (() => void) | undefined }) {
  return onPlay ? (
    <Button variant="gold" size={44} block onClick={onPlay} data-career-play>
      Find a match
    </Button>
  ) : null;
}

const PIP = { win: "won", loss: "lost", draw: "drawn" } as const;

function Placement({ career, onPlay }: { career: MyCareer; onPlay?: (() => void) | undefined }) {
  const { placement } = career;
  const lines = placementLines(placement);
  // A match the server holds no result for is still a match played.
  const pips = Array.from({ length: placement.played }, (_, i) => {
    const r = placement.results.find((x) => x.n === i + 1);
    return r ? PIP[r.result] : ("played" as const);
  });
  return (
    <div className="cr-panel cr-placement jz-lit" data-career-placement={`${placement.played}/${placement.of}`}>
      <h2>{lines.title}</h2>
      <p>{lines.body}</p>
      <PlacementPips results={pips} of={placement.of} />
      <FindMatch onPlay={onPlay} />
    </div>
  );
}

function NewSeason({ onPlay }: { onPlay?: (() => void) | undefined }) {
  return (
    <div className="cr-panel cr-placement jz-lit" data-career-new-season>
      <h2>No matches yet this season</h2>
      <p>Your rating carries over. Your chart starts with your next match.</p>
      <FindMatch onPlay={onPlay} />
    </div>
  );
}

function RatingPanel({ career }: { career: MyCareer }) {
  return (
    <div className="cr-panel cr-chart jz-lit" data-career-chart={career.points.length}>
      <div className="cr-chart-head">
        <h2>Joulz Rating</h2>
        {career.week !== null ? (
          <span className="cr-week" data-career-week={career.week}>
            <Move value={career.week} />
            <small>this week</small>
          </span>
        ) : null}
      </div>
      <Chart points={career.points} season={career.season} />
      {career.points.length === 1 ? <p className="cr-chart-note">Your line starts here. Each ranked match adds to it.</p> : null}
    </div>
  );
}

const W = 334;
function Chart({ points, season }: { points: readonly number[]; season: string | null }) {
  const id = `cr${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const h = useShortScreen() ? 130 : 168;
  const line = careerLine(points, W, h);
  const end = line.points[line.points.length - 1]!;
  const peak = line.peak === null ? null : line.points[line.peak]!;
  const first = line.points[0]!;
  // The peak's words sit left of its dot, or right of it near the start.
  const left = peak ? peak.x > 90 : true;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={`Joulz Rating after each match${season ? `, ${season}` : ""}: ${ratingText(first.rating)} to ${ratingText(end.rating)}`}>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop className="cr-area-top" />
          <stop offset="1" className="cr-area-end" />
        </linearGradient>
      </defs>
      {line.steps.map((s) => (
        <g key={s.label}>
          <line x1="0" x2={W - 56} y1={s.y} y2={s.y} className="cr-step" />
          <text x={W} y={s.y + 4} textAnchor="end">
            {s.label}
          </text>
        </g>
      ))}
      {line.area ? <path d={line.area} fill={`url(#${id})`} /> : null}
      {line.points.length > 1 ? <path d={line.path} className="cr-line" /> : null}
      {peak ? (
        <>
          <circle cx={peak.x} cy={peak.y} r="5" className="cr-peak-dot" />
          <text x={peak.x + (left ? -9 : 9)} y={Math.max(11, peak.y + 4)} textAnchor={left ? "end" : "start"} className="cr-peak-text">
            {`Peak ${ratingText(peak.rating)}`}
          </text>
        </>
      ) : null}
      <circle cx={end.x} cy={end.y} r="5.5" className="cr-end-dot" />
    </svg>
  );
}

function Best({ best }: { best: readonly { type: string; score: number }[] }) {
  return (
    <ul className="cr-best" data-career-best={best.length}>
      {best.map((b) => (
        <li key={b.type} data-career-best-game={b.type}>
          <GameArt type={b.type} />
          <b>{Math.round(b.score)}</b>
          <FitText className="cr-best-name">{puzzleName(b.type as PuzzleType)}</FitText>
        </li>
      ))}
    </ul>
  );
}

function MatchRow({ match, nowMs, changes, onReport }: { match: CareerMatch; nowMs: number; changes: boolean; onReport: (id: string) => void }) {
  const result = match.result === "win" ? "won" : match.result === "loss" ? "lost" : "level";
  const when = whenLine(match.atMs, nowMs);
  const body = (
    <>
      <WinMark result={result} />
      {match.them ? (
        <PlateDisc player={match.them} size={36} />
      ) : (
        <span className="cr-group" aria-hidden="true">
          <Icon name="friends" size={22} />
        </span>
      )}
      <span className="cr-match-who">
        {match.them ? <PlateName player={match.them} /> : <span className="cr-name">{match.players} players</span>}
        <FitText as="small">{match.recorded ? `${when}, recorded run` : when}</FitText>
      </span>
      <b className="cr-match-score">{match.players !== null ? (match.place ? placeText(match.place) : "") : match.score ? `${match.score.mine}–${match.score.theirs}` : ""}</b>
      {changes ? match.change === null ? <span aria-hidden="true" /> : <Move value={match.change} /> : null}
    </>
  );
  const data = { "data-career-match": match.id, "data-changes": changes ? "" : undefined };
  return (
    <li>
      {match.report ? (
        <button type="button" className="cr-match press" onClick={() => onReport(match.id)} {...data}>
          {body}
        </button>
      ) : (
        <div className="cr-match" {...data}>
          {body}
        </div>
      )}
    </li>
  );
}

const playerColour = (colour: number | null, fallback: string): string => (colour === null ? fallback : `var(--jz-player-${colour})`);

/** `short`: the biggest rival's page (docs/rated/story.md) says "Won the last four". */
function RivalRow({ rival, mine, onCareer, short = false }: { short?: boolean; rival: CareerRival; mine: number | null; onCareer: (playerId: string) => void }) {
  const theirs = rival.them.kind === "card" ? rival.them.card.colour : rival.them.kind === "plain" ? rival.them.colour : null;
  const decided = rival.wins + rival.losses;
  const body = (
    <>
      <PlateDisc player={rival.them} size={40} />
      <span className="cr-rival-text">
        <span className="cr-rival-head">
          <PlateName player={rival.them} />
          <b aria-label={`You ${rival.wins}, them ${rival.losses}`}>
            <em>{rival.wins}</em>–{rival.losses}
          </b>
        </span>
        <span className="cr-rival-bar" aria-hidden="true" data-level={decided ? undefined : ""}>
          <i style={{ width: `${decided ? (rival.wins / decided) * 100 : 50}%` }} />
        </span>
        <small>{short ? lastRunLine(rival.latest).replace(/^You (\w)/, (_, c: string) => c.toUpperCase()).replace(/^They won/, "Lost") : lastRunLine(rival.latest)}</small>
      </span>
    </>
  );
  const style = { "--mine": playerColour(mine, "var(--jz-cyan)"), "--theirs": playerColour(theirs, "var(--jz-text-3)") } as CSSProperties;
  const id = rival.playerId;
  return (
    <li>
      {id ? (
        <button type="button" className="cr-rival press" style={style} onClick={() => onCareer(id)} data-career-rival={`${rival.wins}-${rival.losses}`}>
          {body}
        </button>
      ) : (
        <div className="cr-rival" style={style} data-career-rival={`${rival.wins}-${rival.losses}`}>
          {body}
        </div>
      )}
    </li>
  );
}

function Categories({ categories }: { categories: readonly CareerCategory[] }) {
  // The bars start 170 under the lowest rating and leave a little room past the highest, over 420 points at least.
  const lo = Math.min(...categories.map((c) => c.rating)) - 170;
  const span = Math.max(420, Math.max(...categories.map((c) => c.rating)) + 40 - lo);
  return (
    <ul className="cr-cats jz-lit" data-career-categories={categories.length}>
      {categories.map((c) => (
        <li key={c.category} style={{ "--c": `var(--category-${c.category})` } as CSSProperties} data-career-category={c.category}>
          <FitText>{CATEGORY_BOARD_LABEL[c.category]}</FitText>
          <span className="cr-cat-bar" aria-hidden="true">
            <i style={{ width: `${((c.rating - lo) / span) * 100}%` }} />
          </span>
          <b>{ratingText(c.rating)}</b>
        </li>
      ))}
    </ul>
  );
}

function GamesTab({ career }: { career: MyCareer }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <Section title="Rating by category">
        {career.categories.length ? <Categories categories={career.categories} /> : <Note>{career.rating === null ? "Your category ratings show once you’re placed." : "No category ratings yet. Each ranked game adds to one."}</Note>}
      </Section>
      <Section
        title="Best scores"
        more={
          career.best.length > CAREER_BEST && !all ? (
            <MoreLink onClick={() => setAll(true)} data-career-more="best">
              All {career.best.length}
            </MoreLink>
          ) : null
        }
      >
        {career.best.length ? <Best best={all ? career.best : career.best.slice(0, CAREER_BEST)} /> : <Note>Your best score in each game you play ranked shows here.</Note>}
      </Section>
    </>
  );
}

function Badges({ slugs, locked = [], more }: { slugs: readonly string[]; locked?: readonly string[]; more?: ReactNode }) {
  const known = slugs.filter((s) => BADGE_BY_SLUG.has(s));
  if (!known.length) return null;
  return (
    <Section title="Badges" more={more}>
      <ul className="cr-badges jz-lit" data-career-badges={known.length} style={{ "--n": Math.max(3, known.length) } as CSSProperties}>
        {known.map((slug) => (
          <li key={slug} data-locked={locked.includes(slug) ? "" : undefined}>
            <img src={badgeArtUrl(slug)} alt="" width={46} height={46} draggable={false} />
            <span className="cr-badge-name" data-wrap-ok>
              {BADGE_BY_SLUG.get(slug)?.name}
            </span>
            {locked.includes(slug) ? <span className="sr-only">, not earned yet</span> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}

const NO_BADGES: readonly EarnedBadge[] = [];
function MyBadges({ onOpen }: { onOpen: () => void }) {
  const { live, badges } = useMyBadges();
  const all = useShownBadges(badges?.account ? badges.earned : NO_BADGES);
  if (!live || !badges?.account) return null;
  const shown = shownBadges(badges.earned, badges.progress, all).slice(0, 5);
  const count = badgeCountLine(badges.earned, all);
  return (
    <Badges
      slugs={shown.map((b) => b.slug)}
      locked={shown.filter((b) => !b.earned).map((b) => b.slug)}
      more={
        <MoreLink onClick={onOpen} label={`Badges, ${count}. See all`} data-career-more="badges">
          {count}
        </MoreLink>
      }
    />
  );
}

/* ------------------------------------------------------------------ another player's */

function Theirs({ career, onBack, onCareer }: CareerScreenProps & { career: TheirCareer }) {
  const { them, tier, met } = career;
  return (
    <div className="cr-page" data-career="theirs" data-career-state={career.rating === null ? "unrated" : "placed"}>
      <CareerHead title="Career" onBack={onBack} />
      <div className="cr-who">
        <PlateDisc player={them} size={64} />
        <span>
          <PlateName player={them} />
          <small>{tier ? tier.label : "Not placed yet"}</small>
        </span>
      </div>
      <div className="cr-figs" data-figures="3">
        <CareerRatingBox rating={career.rating} tier={tier} season={null} />
        <CareerFigure name="puzzles" tone={career.puzzles === null ? "none" : "cyan"} value={career.puzzles === null ? "–" : ratingText(career.puzzles)} label="Puzzles" />
        <CareerFigure name="arcade" tone={career.arcade === null ? "none" : "purple"} value={career.arcade === null ? "–" : ratingText(career.arcade)} label="Arcade" />
      </div>
      <Section title="Rating by category">
        {career.categories.length ? (
          <Categories categories={career.categories} />
        ) : (
          <Note>{career.rating === null ? "Their ratings show once they’ve played their placement matches." : "No category ratings yet."}</Note>
        )}
      </Section>
      {met ? (
        <Section title="Head to head">
          <Rows data-career-rivals={1}>
            <RivalRow rival={met} mine={career.colour} onCareer={onCareer} />
          </Rows>
        </Section>
      ) : null}
      <Badges slugs={them.kind === "card" ? them.card.badges : []} />
    </div>
  );
}
