/**
 * Seasons (30 Dec 2026; docs/rated/story.md): the season as it runs with what is still to play for, the story that plays
 * once when it ends, and the finish card it opens to from then on. Every figure is a stored one.
 */
import { useEffect, useId, useState } from "react";

import { FitText } from "@/components/app/FitText";
import { MoreLink } from "@/components/app/MoreLink";
import { PlateDisc, PlacementPips, useShortScreen, WinMark } from "@/components/career/CareerParts";
import { Button, SectionHeader } from "@/design/components";
import { nameplateName } from "@/design/identity/nameplate";
import { countWord } from "@/lib/rated/career";
import {
  climbWords,
  leftText,
  momentTitle,
  momentWhen,
  seasonGoals,
  seasonTarget,
  sinceText,
  storyPages,
  wonTheMatch,
  type SeasonFinish,
  type SeasonNow,
  type StoryPage as Page,
} from "@/lib/rated/story";
import { climbChart } from "@/lib/rated/storyChart";
import { ratingText } from "@/lib/rated/tierDisplay";
import { tierFor } from "@/lib/rated/tiers";

import { MomentShot } from "./MomentArt";
import { Cabinet, shownSeasons, type CabinetProps } from "./SeasonRow";
import { DivisionLights, Emb, EmblemDial, Faces, StoryFoot, StoryPage, StoryName } from "./StoryParts";

const W = 358;
function Climb({ season, nowMs, height }: { season: SeasonNow; nowMs: number; height: number }) {
  const id = `sy${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const c = climbChart(season, nowMs, W, height);
  if (!c) return null;
  const { placed, best, end } = c;
  return (
    <svg className="sy-chart sy-climb" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`Your rating this season: placed at ${ratingText(placed.rating)}, now ${ratingText(end.rating)}, best ${ratingText(best.rating)}`}>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop className="sy-area-top" />
          <stop offset="1" className="sy-area-end" />
        </linearGradient>
      </defs>
      {c.steps.map((s) => (
        <g key={s.label}>
          <line x1="0" x2={W} y1={s.y} y2={s.y} />
          <text x="10" y={s.y - 6}>
            {s.label}
          </text>
        </g>
      ))}
      {c.area ? <path d={c.area} fill={`url(#${id})`} /> : null}
      {c.path ? <path d={c.path} className="sy-climb-line" /> : null}
      {season.points.length > 1 ? (
        <>
          <circle cx={placed.x} cy={placed.y} r="5" />
          <text x={placed.x + (placed.y + 21 > height - 30 ? 10 : 2)} y={Math.min(height - 30, placed.y + 21)} data-point="">{`Placed ${ratingText(placed.rating)}`}</text>
        </>
      ) : null}
      {best.x === end.x ? null : (
        <>
          <circle cx={best.x} cy={best.y} r="5" />
          <text x={best.x + (best.x > 110 ? -8 : 8)} y={best.y - 9} textAnchor={best.x > 110 ? "end" : "start"} data-point="">{`Best ${ratingText(best.rating)}`}</text>
        </>
      )}
      <circle cx={end.x} cy={end.y} r="6.5" data-now="" />
      {c.weeks.map((w) => (
        <text key={w.n} x={w.x} y={height - 7} textAnchor="middle" data-point={w.now ? "" : undefined}>
          {w.n === 1 ? "Week 1" : w.n}
        </text>
      ))}
    </svg>
  );
}

export interface SeasonPageProps {
  season: SeasonNow;
  nowMs: number;
  onBack: () => void;
  onPlay?: (() => void) | undefined;
  onPast?: (() => void) | undefined;
}
/** The season as it runs. */
export function SeasonPage({ season, nowMs, onBack, onPlay }: SeasonPageProps) {
  const short = useShortScreen();
  const goals = seasonGoals(season, nameplateName);
  const left = leftText(season, nowMs);
  const record = `${season.won} won, ${season.lost} lost`;
  return (
    <StoryPage
      tier={season.tier?.tier ?? null}
      at="24% 18%"
      name="season"
      title={season.name}
      right={left}
      onBack={onBack}
      foot={
        onPlay ? (
          <StoryFoot>
            <Button variant="gold" size={52} block onClick={onPlay} data-story-play>
              Find a match
            </Button>
          </StoryFoot>
        ) : null
      }
    >
      {season.rating === null || !season.tier ? (
        <div className="sy-top">
          <Emb tier="spark" size={short ? 124 : 164} />
          <div>
            <h2>Placement</h2>
            <b>
              {season.placement.played} of {season.placement.of}
            </b>
            <p>Your tier shows once you’re placed</p>
          </div>
        </div>
      ) : (
        <div className="sy-top">
          <Emb tier={season.tier.tier} size={short ? 124 : 164} />
          <div>
            <h2>{season.tier.label}</h2>
            <b data-story-rating>{ratingText(season.rating)}</b>
            <p>{season.played ? record : "No matches yet this season"}</p>
          </div>
        </div>
      )}
      {season.rating === null ? (
        <PlacementPips results={Array.from({ length: season.placement.played }, () => "played" as const)} of={season.placement.of} />
      ) : null}
      {season.points.length ? (
        <div className="sy-climb-p jz-lit">
          <Climb season={season} nowMs={nowMs} height={short ? 146 : 236} />
        </div>
      ) : null}
      {goals.length ? (
        <>
          <h2 className="sy-small">Still to play for</h2>
          <ul className="sy-goals jz-lit" data-story-goals={goals.length}>
            {goals.map((g) => (
              <li key={g.kind} data-story-aim={g.kind}>
                {g.kind === "friend" ? <PlateDisc player={g.them} size={42} /> : <Emb tier={g.kind === "tier" ? g.tier : season.tier!.tier} size={46} />}
                <div>
                  <FitText as="h3">{g.title}</FitText>
                  <p>{g.line}</p>
                </div>
                <b>
                  {g.points}
                  <span className="sr-only"> more points</span>
                </b>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </StoryPage>
  );
}

/* ------------------------------------------------------------------ once it is over */

function Bars({ name, at, of }: { name: string; at: number; of: number }) {
  return (
    <>
      <div className="sy-story-bars" aria-hidden="true">
        {Array.from({ length: of }, (_, i) => (
          <i key={i} data-on={i < at ? "" : undefined} />
        ))}
      </div>
      <div className="sy-story-top">
        <span data-one-line="">Your {name}</span>
        <span data-one-line="">
          {at} of {of}
        </span>
      </div>
    </>
  );
}

export interface SeasonFinishProps {
  finish: SeasonFinish;
  me: Parameters<typeof StoryName>[0]["player"];
  onBack: () => void;
  onPast: () => void;
  onShare: () => void;
  /** The share button's word after a copy. */
  shared?: string | null;
  /** The story's own bars, on its last page. */
  bars?: { at: number; of: number };
}
export function SeasonFinishPage({ finish: f, me, onBack, onPast, onShare, shared, bars }: SeasonFinishProps) {
  const short = useShortScreen();
  const since = sinceText(f);
  const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;
  return (
    <StoryPage
      tier={f.tier}
      at="50% 27%"
      name="finish"
      className="sy-finish"
      {...(bars ? {} : { title: f.name, right: "Final", onBack })}
      foot={
        <StoryFoot two>
          <Button variant="secondary" size={52} block onClick={onPast} data-story-past>
            Past seasons
          </Button>
          <Button variant="gold" size={52} block onClick={onShare} data-story-share>
            {shared ?? "Share finish"}
          </Button>
        </StoryFoot>
      }
    >
      {bars ? <Bars name={f.name} at={bars.at} of={bars.of} /> : null}
      <div className="sy-name">
        <StoryName player={me} />
      </div>
      <div className="sy-hero">
        <EmblemDial tier={f.tier} size={short ? 206 : 300} />
        <DivisionLights label={f.label} size={short ? 13 : 16} />
      </div>
      <div className="sy-hero-t">
        <h1 data-long={f.label.length > 10 ? "" : undefined}>{f.label}</h1>
        <p>{`${ratingText(f.rating)} points${f.above === null ? "" : `, above ${f.above}% of players`}`}</p>
      </div>
      <div className="sy-three jz-lit">
        {since === null ? null : (
          <div>
            <b>{since}</b>
            <small>Since placement</small>
          </div>
        )}
        <div>
          <b>
            {f.won}–{f.lost}
          </b>
          <small>Won and lost</small>
        </div>
      </div>
      {f.run || f.rival ? (
        <ul className="sy-facts jz-lit">
          {f.run ? (
            <li>
              <div>
                <h3>Best run</h3>
                {short ? null : <p>Week {f.run.week}</p>}
              </div>
              <b>{wins(f.run.n)}</b>
            </li>
          ) : null}
          {f.rival ? (
            <li>
              <div>
                <h3>Rival</h3>
                <FitText as="p">{nameplateName(f.rival.them)}</FitText>
              </div>
              <b>
                {f.rival.wins}–{f.rival.losses}
              </b>
            </li>
          ) : null}
        </ul>
      ) : null}
    </StoryPage>
  );
}

const PAGE_MS = 6000;
export interface SeasonStoryProps extends Omit<SeasonFinishProps, "bars"> {
  nowMs: number;
  /** Stays on this page and never turns by itself (a check's picture, reduced motion). */
  still?: boolean;
  from?: number;
}
/** A finished season told once: a page turns with a tap, or by itself after six seconds; the last one is the finish card. */
export function SeasonStory({ nowMs, still = false, from = 0, ...rest }: SeasonStoryProps) {
  const { finish: f, me } = rest;
  const pages = storyPages(f);
  const [i, setI] = useState(Math.min(from, pages.length - 1));
  const last = i >= pages.length - 1;
  useEffect(() => {
    if (still || last) return;
    const t = window.setTimeout(() => setI((n) => n + 1), PAGE_MS);
    return () => window.clearTimeout(t);
  }, [i, last, still]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setI((n) => Math.min(pages.length - 1, n + 1));
      if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pages.length]);
  const bars = { at: i + 1, of: pages.length };
  if (last) return <SeasonFinishPage {...rest} bars={bars} />;
  return (
    <StoryPage tier={f.tier} at="50% 38%" name={`story-${pages[i]}`}>
      <Bars name={f.name} {...bars} />
      <Told page={pages[i]!} f={f} me={me} nowMs={nowMs} />
      <div className="sy-turns">
        <button type="button" aria-label="Back a page" disabled={i === 0} onClick={() => setI((n) => Math.max(0, n - 1))} data-story-prev />
        <button type="button" aria-label="Next page" onClick={() => setI((n) => n + 1)} data-story-turn />
      </div>
    </StoryPage>
  );
}

function Told({ page, f, me, nowMs }: { page: Page; f: SeasonFinish; me: SeasonFinishProps["me"]; nowMs: number }) {
  const short = useShortScreen();
  if (page === "climb") {
    const words = climbWords(f);
    const from = f.placedLabel!;
    const step = (label: string, tier: SeasonFinish["tier"], rating: number, size: number) => (
      <div>
        <Emb tier={tier} size={size} />
        <DivisionLights label={label} />
        <b>{ratingText(rating)}</b>
      </div>
    );
    return (
      <div className="sy-told">
        <div className="sy-steps">
          {from === f.label ? null : (
            <>
              {step(from, tierFor(f.placedAt!, null).tier, f.placedAt!, 104)}
              <svg className="sy-chev" viewBox="0 0 12 20" width="16" height="28" aria-hidden="true">
                <path d="m2 2 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3" />
              </svg>
            </>
          )}
          {step(f.label, f.tier, f.rating, 148)}
        </div>
        <h1 data-wrap-ok="">{words.title}</h1>
        <p>{words.body}</p>
      </div>
    );
  }
  if (page === "run" && f.run) {
    const n = f.run.n;
    return (
      <div className="sy-told">
        <div className="sy-run" data-many={n > 9 ? "" : undefined} aria-hidden="true">
          {Array.from({ length: Math.min(n, 25) }, (_, i) => (
            <i key={i}>
              <WinMark result="won" />
            </i>
          ))}
        </div>
        <h1 data-wrap-ok="">{`${countWord(n).replace(/^./, (c) => c.toUpperCase())} wins in a row`}</h1>
        <p>Week {f.run.week}, your longest run this season</p>
      </div>
    );
  }
  if (page === "moment" && f.moment)
    return (
      <div className="sy-told">
        <MomentShot moment={f.moment} height={short ? 270 : 380} />
        <h1 data-wrap-ok="">{momentTitle(f.moment)}</h1>
        <p>{`${momentWhen(f.moment.atMs, nowMs)}${wonTheMatch(f.moment) ? ", and it won the match" : ""}`}</p>
      </div>
    );
  return f.rival ? (
    <div className="sy-told">
      <Faces me={me} them={f.rival.them} size={short ? 84 : 100} wins={f.rival.wins} losses={f.rival.losses} />
      <h1>Your rival</h1>
      <p>You met {f.rival.played} times this season</p>
    </div>
  ) : null;
}

/** Every season, from "All" and a finish's "Past seasons". */
export function PastSeasonsPage({ onBack, tier, ...p }: CabinetProps & { onBack: () => void; tier: SeasonFinish["tier"] | null }) {
  const all = shownSeasons(p.season, p.finishes, p.onNow, p.onFinish);
  return (
    <StoryPage tier={tier} name="past-seasons" title="Seasons" right={all.length === 1 ? "1 season" : `${all.length} seasons`} onBack={onBack}>
      {all.length ? <Cabinet seasons={all} /> : <p className="cr-note jz-lit">Your first season shows here once you’re placed.</p>}
    </StoryPage>
  );
}
